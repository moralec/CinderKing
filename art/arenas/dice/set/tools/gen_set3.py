"""Paint the 3D layout sheet (sheet3d.png, from render3d.py) as pixel-art dice: python3 gen_set3.py <job> <material photo>.
The 10 Dec set is paint-a.png ($0.10). Then cut3d.py paint-a.png .., face_find.py, colour_num.py."""
import base64, json, os, sys, time, urllib.request
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
KEY = json.load(open(os.path.expanduser('~/Work/localAI/keys.json')))['OPENROUTER_API_KEY']
REF = '/home/moralec/Work/CinderKing/cinderking/assets/arenas/d20.png'
TEXT = ("Repaint the FIRST image (a layout sheet of 24 rendered dice on magenta, 6 rows x 4) as 16-bit pixel art, keeping EVERY die "
 "exactly where it is, at exactly its size, its exact outline, the exact same faces and edges and the exact same angle: only the "
 "painting changes. Paint them as dice made of deep midnight-blue resin swirled with black and a few silver glitter sparkles, like the "
 "dice in the SECOND image, in the pixel-art style of the THIRD image: large clean pixels, a crisp near-black outline, flat shading in "
 "three or four tones with light from the upper left, a small bright highlight on top edges. In the rightmost column (the dice at "
 "rest) the face turned most towards the viewer is a little lighter and completely blank and smooth, with no swirl on it, so a gold "
 "number can be printed in its middle later. No numbers, no letters, no text, no pips anywhere. Keep the flat solid magenta "
 "(#FF00FF) background everywhere, no shadows, no ground, no borders.")
HERE = os.path.dirname(os.path.abspath(__file__))
# the material photo is the author's reference picture (a shop's product photo, not committed): its path is the second argument
REFS = [os.path.join(HERE, '..', 'sheet3d.png'), sys.argv[2], os.path.join(HERE, '..', '..', '..', '..', '..', 'cinderking', 'assets', 'arenas', 'd20.png')]
body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'],
    'messages': [{'role': 'user', 'content': [{'type': 'text', 'text': TEXT}, *[{'type': 'image_url', 'image_url': {'url': ('data:image/png;base64,' if r.endswith('png') else 'data:image/jpeg;base64,') + base64.b64encode(open(r, 'rb').read()).decode()}} for r in REFS]]}],
    'image_config': {'aspect_ratio': '2:3', 'image_size': '2K'}, 'usage': {'include': True}}).encode()
req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
t = time.time(); d = json.load(urllib.request.urlopen(req, timeout=400))
imgs = d['choices'][0]['message'].get('images') or []; cost = float(d.get('usage', {}).get('cost') or 0)
job = sys.argv[1]
if imgs: open(f'{OUT}/{job}.png', 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
open(f'{OUT}/cost.jsonl', 'a').write(json.dumps({'job': job, 'cost': cost, 'secs': round(time.time() - t, 1)}) + '\n')
print(job, 'ok' if imgs else 'NO IMAGE', f'${cost:.3f}', round(time.time() - t, 1), 's')
