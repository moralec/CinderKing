#!/usr/bin/env python3
"""paint_look.py OUT.png "PROMPT" REF1.png [REF2.png ...]: one Gemini 3.1 Flash Image call (OpenRouter) with several references (style,
then the place from its map), 4:3; the record (prompt, cost) is appended to cost.jsonl next to this script. 12 Dec: the pictures for a
few important looks (the author: "approve making the pictures for those"; page GVKP2w8yWy4JjEDZd7Zr4m)."""
import base64, json, os, sys, time, urllib.request
out, prompt, refs = sys.argv[1], sys.argv[2], sys.argv[3:]
key = json.load(open(os.path.expanduser('~/Work/localAI/keys.json')))['OPENROUTER_API_KEY']
b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
model = 'google/gemini-3.1-flash-image'
content = [{'type': 'text', 'text': prompt}] + [{'type': 'image_url', 'image_url': {'url': b64(r)}} for r in refs]
body = json.dumps({'model': model, 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                   'image_config': {'aspect_ratio': '4:3'}, 'usage': {'include': True}}).encode()
req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body,
                             headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
t = time.time(); rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'what': os.path.basename(out), 'model': model, 'ref': ','.join(refs), 'prompt': prompt}
try:
    d = json.load(urllib.request.urlopen(req, timeout=300))
    rec['cost_usd'] = float(d.get('usage', {}).get('cost') or 0.0); rec['secs'] = round(time.time() - t, 1)
    imgs = (d.get('choices') or [{}])[0].get('message', {}).get('images') or []
    if imgs:
        open(out, 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1])); rec['file'] = out
    else:
        rec['error'] = 'no image in the reply'
except Exception as e:
    rec['error'] = str(e)[:200]
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cost.jsonl'), 'a').write(json.dumps(rec) + '\n')
print(json.dumps({k: rec.get(k) for k in ('file', 'cost_usd', 'secs', 'error')}))
