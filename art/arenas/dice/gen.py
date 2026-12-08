import base64, json, os, sys, time, urllib.request
S = os.path.dirname(os.path.abspath(__file__))
KEY = json.load(open(os.path.expanduser('~/Work/localAI/keys.json')))['OPENROUTER_API_KEY']
TEXT = ("A sprite sheet for a 16-bit pixel-art fantasy RPG: a single twenty-sided die (an icosahedron, d20) made of polished ivory bone with a warm "
 "cream colour, crisp dark brown outline, flat shading in three or four tones, light from the upper left, small bright highlight on the top edge. "
 "Pixel art with large clean pixels, readable at 32 pixels tall. Draw 8 frames of exactly the same die at exactly the same size, evenly spaced "
 "in two rows with wide empty space between frames, nothing touching. Top row, 6 frames: the die tumbling through the air, each frame rotated a "
 "different way so that played in order it spins. Bottom row, 2 frames: the die at rest seen straight on, its large front triangular face pointing "
 "up and facing the viewer, that face completely blank and smooth (it will have a number printed on it later); frame 7 ivory, frame 8 the same "
 "die glowing gold with a thin golden rim of light, for a natural twenty. No numbers, no letters, no text anywhere, no pips. No ground, no shadow, "
 "no motion lines, no borders. Plain flat solid magenta (#FF00FF) background everywhere.")
job = sys.argv[1]
body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': [{'type': 'text', 'text': TEXT}]}],
    'image_config': {'aspect_ratio': '16:9', 'image_size': '2K'}, 'usage': {'include': True}}).encode()
req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
t = time.time(); d = json.load(urllib.request.urlopen(req, timeout=400))
imgs = d['choices'][0]['message'].get('images') or []; cost = float(d.get('usage', {}).get('cost') or 0)
if imgs: open(f'{S}/{job}.png', 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
print(job, 'ok' if imgs else 'NO IMAGE', f'${cost:.3f}', round(time.time() - t, 1), 's')
