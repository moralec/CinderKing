# Rowan's five new fight poses per weapon (fight redesign step 1; the author, 15 Dec: "go with your recommendations and go ahead and
# generate all visuals"; mock-up https://claude.ai/artifact/1Ho6v1vtpeCuQgmeKrDvFJ, "New frames the real build would need"): the big
# overhead raise and the overhead chop and rising back-slash of a natural 20, the overswing of a natural 1, the stumble forward of a
# natural 1 or a swing at the air. Gemini 3.1 Flash Image via OpenRouter, as gen4.py: the weapon's own 7 Dec / 11 Dec sheets as the
# references, so the character, size, outline and colours stay. Run: OUT=<trials dir> python3 gen5.py sword blunt axe
import base64, json, os, sys, time, urllib.request
S = os.path.dirname(os.path.abspath(__file__))
# the blade sheets are local (not in git); the weapon sheets are in sheets/
LOCAL = os.environ.get('SHEETS', os.path.expanduser('~/Work/CinderKing/art/arenas/frames/sheets'))
KEY = json.load(open(os.path.expanduser('~/Work/localAI/keys.json')))['OPENROUTER_API_KEY']
OUT = os.environ.get('OUT', S)
REFS = {
  'sword': [f'{LOCAL}/rowan-a-sheet.png', f'{LOCAL}/rowan-b-sheet.png'],
  'blunt': [f'{S}/sheets/rowan-blunt-a-sheet.png', f'{S}/sheets/rowan-blunt-b-sheet.png'],
  'axe': [f'{S}/sheets/rowan-axe-a-sheet.png', f'{S}/sheets/rowan-axe-b-sheet.png'],
}
WEAPON = {'sword': 'short sword', 'blunt': 'one-handed iron mace (short oak haft, heavy flanged head)', 'axe': 'one-handed handaxe (short hickory haft, small bearded iron head)'}
def text(kind):
  w = WEAPON[kind]
  return ("Images 1 and 2 are pixel-art sprite sheets of the game's hero Rowan holding his " + w + ", on a flat magenta background. "
    "Draw a NEW sheet of the SAME character in the SAME pixel style: the same size per figure as in the references, the same colours, the same dark outline, "
    "the same hair, cloak, tunic and boots, the same " + w + ", the same flat magenta background. Exactly FIVE full-body figures in ONE row, evenly spaced, "
    "each facing RIGHT, each standing on the same ground line, nothing touching:\n"
    "1. BIG OVERHEAD RAISE: both hands gripping the " + w + " lifted straight up high above his head, weapon pointing at the sky, legs braced wide, chest open.\n"
    "2. OVERHEAD CHOP, FINISHED: the moment after 1, the blow has come DOWN: both arms fully stretched forward, the " + w + " held out in front at waist height with its tip pointing forward and DOWN toward the ground ahead, low deep lunge, front knee bent, body leaning forward into the blow.\n"
    "3. RISING BACK-SLASH: the " + w + " swept upward and forward from low to high, arm extended up and forward above shoulder height, weight on the front foot.\n"
    "4. OVERSWING: off balance after a wild missed swing: leaning far forward, the " + w + " pointing down at the ground in front of his feet, cloak flying forward.\n"
    "5. STUMBLE FORWARD: tripping forward one step, one foot lifted behind him, free arm flung out for balance, the " + w + " held low.\n"
    "No ground, no shadow, no motion lines, no effects, no text, no numbers.")
total = 0
for kind in sys.argv[1:]:
    content = [{'type': 'text', 'text': text(kind)}] + [{'type': 'image_url', 'image_url': {'url': 'data:image/png;base64,' + base64.b64encode(open(r, 'rb').read()).decode()}} for r in REFS[kind]]
    body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
        'image_config': {'aspect_ratio': '16:9', 'image_size': '2K'}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    t = time.time()
    try: d = json.load(urllib.request.urlopen(req, timeout=400))
    except Exception as x: print(kind, 'ERROR', x, flush=True); continue
    imgs = d['choices'][0]['message'].get('images') or []; cost = float(d.get('usage', {}).get('cost') or 0); total += cost
    n = 1
    while os.path.exists(f'{OUT}/rowan-{kind}-c{n}-sheet.png'): n += 1
    if imgs: open(f'{OUT}/rowan-{kind}-c{n}-sheet.png', 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    print(kind, f'c{n}', 'ok' if imgs else 'NO IMAGE', f'${cost:.3f}', round(time.time() - t, 1), 's', flush=True)
print(f'total ${total:.2f}')
