# Rowan's fight sheets by weapon kind (the author, 10 Dec: "we do the art for those ... just broad categories"): the blade sheets
# (rowan-a, rowan-b, 7 Dec) redrawn with a mace (blunt: club, mace, light hammer) and a handaxe (axe). Gemini 3.1 Flash Image via
# OpenRouter, the old sheet as the only reference, so the poses, size and layout stay. Run: python3 gen4.py <job> ...
import base64, json, os, sys, time, urllib.request
S = os.path.dirname(os.path.abspath(__file__))
KEY = json.load(open(os.path.expanduser('~/Work/localAI/keys.json')))['OPENROUTER_API_KEY']
WEAPON = {
  'blunt': "a one-handed iron MACE (a short oak haft and a heavy flanged steel head, no blade at all)",
  'axe': "a one-handed HANDAXE (a short hickory haft and a small bearded iron axe head, no blade other than the axe head)",
}
def text(kind, part):
  return ("Image 1 is a pixel-art sprite sheet of the game's hero Rowan holding a short sword, on a flat magenta background. Redraw this EXACT sheet: "
    "the same number of frames, the same layout and spacing, the same poses, the same size, the same colours, the same pixel style and outline, the same "
    f"magenta background. The ONLY change: in every frame where he holds the sword, he holds {WEAPON[kind]} instead, held in the same hand at the same angle "
    "as the sword was. Keep everything else identical. No ground, no shadow, no motion lines, no effects, no text.")
total = 0
for job in sys.argv[1:]:
    kind, part = job.split('-')          # e.g. blunt-a
    ref = f'{S}/sheets/rowan-{part}-sheet.png'
    content = [{'type': 'text', 'text': text(kind, part)}, {'type': 'image_url', 'image_url': {'url': 'data:image/png;base64,' + base64.b64encode(open(ref, 'rb').read()).decode()}}]
    body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
        'image_config': {'aspect_ratio': '16:9', 'image_size': '2K'}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    t = time.time()
    try: d = json.load(urllib.request.urlopen(req, timeout=400))
    except Exception as x: print(job, 'ERROR', x, flush=True); continue
    imgs = d['choices'][0]['message'].get('images') or []; cost = float(d.get('usage', {}).get('cost') or 0); total += cost
    if imgs: open(f'{S}/rowan-{kind}-{part}-sheet.png', 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    print(job, 'ok' if imgs else 'NO IMAGE', f'${cost:.3f}', round(time.time() - t, 1), 's', flush=True)
print(f'total ${total:.2f}')
