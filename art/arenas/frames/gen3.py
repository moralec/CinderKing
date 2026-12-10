import base64, json, os, sys, time, urllib.request
S = os.path.dirname(os.path.abspath(__file__))
KEY = json.load(open(os.path.expanduser('~/Work/localAI/keys.json')))['OPENROUTER_API_KEY']
STYLE = ("No ground, no ground line, no shadow, no motion lines, no speed lines, no slash trails, no effects, no text, no numbers, no borders. "
         "Plain flat solid magenta (#FF00FF) background everywhere.")
HERO = ("Image 1 is the game's hero Rowan, a young ranger, in all his current poses: draw exactly him (blond hair, dark cloak, teal tunic, brown boots, "
        "the same proportions, clean dark outline, flat shading, light from the upper left, the same pixel size). A sprite sheet for a 16-bit pixel-art "
        "fantasy RPG battle: Rowan seen exactly from the side, facing RIGHT in every frame, the same size in every frame, on the same baseline, evenly "
        "spaced with wide empty space between frames, nothing touching. ")
JOBS = {
 'rowan-a': ([f'{S}/refs/rowan-all.png'], HERO + "He carries a plain short steel sword in his right hand. Draw 7 frames in two rows (4 then 3): frames 1-4 a walk "
   "cycle holding the sword low (one step per frame); frame 5 the wind-up: sword drawn back over his shoulder, weight on the back foot; frame 6 the attack: "
   "a full forward slash, arm extended, the blade level and pointing right, front foot forward; frame 7 hurt: flinching back, recoiling. " + STYLE),
 'rowan-b': ([f'{S}/refs/rowan-all.png'], HERO + "He carries a plain short steel sword. Draw 5 frames in one row: frames 1-3 a forward roll (dodge): crouching "
   "into the roll, curled up in a ball mid-roll, coming out of the roll onto one knee; frame 4 drinking a small red healing potion from a glass flask, "
   "head tipped back, sword lowered; frame 5 standing ready, sword raised in front of him, guard stance. " + STYLE),
 'spider-wind': ([f'{S}/giant-wolf-spider-sheet.png'], "Image 1 is a pixel-art sprite sheet of a giant wolf spider. Draw ONE new frame of exactly this "
   "spider in exactly this style and at exactly the same size as its walk frames (the top row): seen exactly from the SIDE, facing RIGHT, the wind-up "
   "before a pounce: the body tilted up at the front, the two front legs raised high, fangs out, the back legs braced. One single spider only, centred. " + STYLE),
}
total = 0
for job in sys.argv[1:]:
    refs, text = JOBS[job]
    content = [{'type': 'text', 'text': text}] + [{'type': 'image_url', 'image_url': {'url': 'data:image/png;base64,' + base64.b64encode(open(r, 'rb').read()).decode()}} for r in refs]
    body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
        'image_config': {'aspect_ratio': '1:1' if job == 'spider-wind' else '16:9', 'image_size': '2K'}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    t = time.time()
    try: d = json.load(urllib.request.urlopen(req, timeout=400))
    except Exception as x: print(job, 'ERROR', x, flush=True); continue
    imgs = d['choices'][0]['message'].get('images') or []; cost = float(d.get('usage', {}).get('cost') or 0); total += cost
    if imgs: open(f'{S}/{job}-sheet.png', 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    print(job, 'ok' if imgs else 'NO IMAGE', f'${cost:.3f}', round(time.time() - t, 1), 's', flush=True)
print(f'total ${total:.2f}')
