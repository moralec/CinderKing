# Trial (scratch only): one Gemini picture per foe holding all its arena frames, side view facing left.
import base64, json, os, sys, time, urllib.request
S = os.path.dirname(os.path.abspath(__file__))
KEY = json.load(open(os.path.expanduser('~/Work/localAI/keys.json')))['OPENROUTER_API_KEY']
FOES = {
  'wolf': 'a lean grey wolf, a four-legged animal walking on all four legs',
  'giant-rat': 'a giant grey rat the size of a dog, a four-legged animal on all four legs, long bare pink tail',
  'risen': 'a risen corpse of a villager, a shambling undead man walking upright, rotting grey-brown skin, torn mossy green rags',
}
def prompt(what):
    return ("A sprite sheet for a 16-bit pixel-art fantasy RPG battle: " + what + ", seen exactly from the side, facing LEFT in every frame. "
      "Image 1 is this creature as it looks in the game now: keep exactly its colours, markings and proportions. Image 2 is the game's hero "
      "Rowan: draw in his exact style (clean dark outline, flat shading, light from the upper left, the same pixel size). "
      "Draw ONE row of 7 frames of the SAME creature, the same size in every frame, standing on the same ground line, evenly spaced with "
      "wide empty space between frames, nothing touching: frames 1-4 a walk cycle (legs alternating, one step per frame); frame 5 a "
      "wind-up before an attack (crouched back, tensed, about to spring); frame 6 the attack (lunging forward to the left, jaws or claws "
      "out); frame 7 hurt (flinching back, recoiling). No ground, no shadow, no text, no numbers, no borders. Plain flat solid magenta "
      "(#FF00FF) background everywhere.")
def b64(f): return 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
for fid in sys.argv[1:]:
    content = [{'type': 'text', 'text': prompt(FOES[fid])}, {'type': 'image_url', 'image_url': {'url': b64(f'{S}/refs/{fid}.png')}},
               {'type': 'image_url', 'image_url': {'url': b64(f'{S}/refs/rowan.png')}}]
    body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                       'image_config': {'aspect_ratio': '21:9', 'image_size': '2K'}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    t = time.time(); d = json.load(urllib.request.urlopen(req, timeout=400))
    imgs = d['choices'][0]['message'].get('images') or []
    cost = float(d.get('usage', {}).get('cost') or 0)
    if imgs: open(f'{S}/{fid}-sheet.png', 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    print(fid, 'ok' if imgs else 'NO IMAGE', f'${cost:.3f}', round(time.time() - t, 1), 's', flush=True)
