# Trial run (scratch only) for all foes: one Gemini picture per foe holding all its arena frames, side view facing RIGHT.
import base64, json, os, sys, time, urllib.request
S = os.path.dirname(os.path.abspath(__file__))
KEY = json.load(open(os.path.expanduser('~/Work/localAI/keys.json')))['OPENROUTER_API_KEY']
# id: (what it is, its wind-up, its strike, use its current picture as image 1)
FOES = {
 'rat': ('a small brown rat, a four-legged animal on all four legs, bare pink tail', 'crouched low, haunches up, about to spring', 'a quick low dart forward, mouth open, teeth bared', True),
 'giant-rat': ('a giant grey rat the size of a dog, a four-legged animal on all four legs, long bare pink tail', 'crouched low, haunches up, about to spring', 'a quick low dart forward, mouth open, teeth bared', True),
 'risen': ('a risen corpse of a human villager: a thin undead man walking upright and stiffly, a gaunt HUMAN face with sunken dark eye sockets and a slack jaw, pale grey-green skin, wisps of hair, a torn mossy green tunic and ragged trousers, bare feet', 'hunched back, both arms raised, groaning', 'lurching forward, both clawed hands grabbing ahead', False),
 'stray-dog': ('a mangy brown stray dog with red eyes, a four-legged animal on all four legs', 'head low, hackles up, snarling', 'leaping forward, jaws wide open', True),
 'fox': ('a lean orange fox with a bushy tail and black legs, a four-legged animal on all four legs', 'crouched, ears back, ready to pounce', 'pouncing forward through the air, jaws open', True),
 'giant-wolf-spider': ('a giant brown and orange hairy spider as big as a dog, eight legs, green eyes, low to the ground', 'rearing up on its back legs, front legs raised, fangs out', 'pouncing forward, front legs reaching, fangs biting', True),
 'stirge': ('a stirge: a bat-winged bloodsucking flying creature like a giant mosquito, grey body, red long needle proboscis, flying in the air (its wings beat in the walk frames)', 'pulled back in the air, wings high, proboscis aimed', 'diving forward, proboscis stabbing ahead', True),
 'thornreach-dead': ('an undead skeleton warrior with glowing red eyes, walking upright', 'drawing back one bony arm', 'swiping forward with bony claws', True),
 'choir-acolyte': ('a hooded cultist acolyte in a long dark green robe, glowing red eyes in the hood, holding a heavy book', 'raising the heavy book overhead with both hands', 'swinging the heavy book forward and down', True),
 'ash-shade': ('an ash shade: a floating ghost made of dark purple and black smoke and ash, glowing pale eyes, no legs, it drifts', 'swelling up and pulling back', 'surging forward with long smoky claws', True),
 'gate-warden': ('the gate warden: a tall animated suit of grey plate armour with a horned helm and a tattered grey cloak, empty inside, holding a heavy greatsword, walking stiffly', 'raising the greatsword high overhead', 'a heavy overhead chop forward with the greatsword', True),
 'gravecaller': ('a gravecaller: a necromancer in long black hooded robes, a pale face hidden in the hood, thin grey hands', 'drawing back, one hand glowing with green magic', 'thrusting one hand forward, a burst of green magic from the palm', True),
}
def prompt(fid):
    what, wind, hit, ref = FOES[fid]
    lead = ("Image 1 is this creature as it looks in the game now: keep exactly its colours, markings and proportions. Image 2 is the game's hero Rowan: "
            if ref else "Image 1 is the game's hero Rowan: ")
    return ("A sprite sheet for a 16-bit pixel-art fantasy RPG battle: " + what + ", seen exactly from the side, facing RIGHT in every frame. " + lead +
      "draw in his exact style (clean dark outline, flat shading, light from the upper left, the same pixel size). "
      "Draw 7 frames of the SAME creature, the same size in every frame, on the same baseline, in two rows (4 then 3), evenly spaced with wide "
      "empty space between frames, nothing touching: frames 1-4 a walk cycle (one step per frame, legs or wings alternating); frame 5 the "
      "wind-up: " + wind + "; frame 6 the attack: " + hit + "; frame 7 hurt: flinching back, recoiling. "
      "No ground, no ground line, no shadow, no motion lines, no speed lines, no effects around it, no text, no numbers, no borders. "
      "Plain flat solid magenta (#FF00FF) background everywhere.")
def b64(f): return 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
total = 0
for fid in sys.argv[1:]:
    refs = ([f'{S}/refs/{fid}.png'] if FOES[fid][3] else []) + [f'{S}/refs/rowan.png']
    content = [{'type': 'text', 'text': prompt(fid)}] + [{'type': 'image_url', 'image_url': {'url': b64(r)}} for r in refs]
    body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                       'image_config': {'aspect_ratio': '16:9', 'image_size': '2K'}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    t = time.time()
    try: d = json.load(urllib.request.urlopen(req, timeout=400))
    except Exception as x: print(fid, 'ERROR', x, flush=True); continue
    imgs = d['choices'][0]['message'].get('images') or []
    cost = float(d.get('usage', {}).get('cost') or 0); total += cost
    if imgs: open(f'{S}/{fid}-sheet.png', 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    print(fid, 'ok' if imgs else 'NO IMAGE', f'${cost:.3f}', round(time.time() - t, 1), 's', flush=True)
print(f'total ${total:.2f}')
