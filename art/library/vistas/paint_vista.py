#!/usr/bin/env python3
"""paint_vista.py OUT.png REF.png "PROMPT" [ASPECT]: one Gemini 3.1 Flash Image call (OpenRouter), the reference as style and place;
the record (prompt, cost) is appended to cost.jsonl next to this script. 30 Nov: the storm-night vista (the author: "the crypt from the
distance, with rain and storm lights"; no text; a slow pan)."""
import base64, json, os, sys, time, urllib.request
out, ref, prompt = sys.argv[1:4]
aspect = sys.argv[4] if len(sys.argv) > 4 else '16:9'
key = json.load(open(os.path.expanduser('~/Work/localAI/keys.json')))['OPENROUTER_API_KEY']
b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
model = 'google/gemini-3.1-flash-image'
body = json.dumps({'model': model, 'modalities': ['image', 'text'],
                   'messages': [{'role': 'user', 'content': [{'type': 'text', 'text': prompt}, {'type': 'image_url', 'image_url': {'url': b64(ref)}}]}],
                   'image_config': {'aspect_ratio': aspect}, 'usage': {'include': True}}).encode()
req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body,
                             headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
t = time.time(); rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'what': os.path.basename(out), 'model': model, 'ref': ref, 'prompt': prompt, 'aspect': aspect}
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
