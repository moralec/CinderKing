#!/usr/bin/env python3
"""paint.py: one Gemini 3.1 Flash Image call (OpenRouter) for the sample game's coast maps, with a hard budget.

    python3 paint.py <out.png> <prompt.txt> <aspect> <ref.png> [<ref.png> ...]

Copied and cut down from art/machine/paint_room.py (call) and localAI docs/designs/map-redesign/topdown/gen_topdown.py: the same
model, the same key file (~/Work/localAI/keys.json, never printed), the same request. Every call is logged to cost.jsonl beside this
script; a call is refused when the logged total plus one call's worst cost (EACH) would pass CAP (the author, 1 Dec: $1.50 hard cap).
"""
import base64, json, os, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
LOG = os.path.join(HERE, 'cost.jsonl')
MODEL = 'google/gemini-3.1-flash-image'
CAP, EACH = 1.50, 0.08
KEYS = os.path.expanduser('~/Work/localAI/keys.json')


def spent():
    if not os.path.exists(LOG): return 0.0
    return sum(float(json.loads(l).get('cost_usd') or 0) for l in open(LOG) if l.strip())


def main():
    out, prompt_file, aspect, *refs = sys.argv[1:]
    total = spent()
    if total + EACH > CAP:
        sys.exit(f'refused: ${total:.4f} spent, one more call could pass the ${CAP:.2f} cap')
    prompt = open(prompt_file).read().strip()
    key = json.load(open(KEYS))['OPENROUTER_API_KEY']
    b64 = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
    content = [{'type': 'text', 'text': prompt}] + [{'type': 'image_url', 'image_url': {'url': b64(r)}} for r in refs]
    body = json.dumps({'model': MODEL, 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
                       'image_config': {'aspect_ratio': aspect}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body,
                                 headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
    t = time.time()
    rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%S'), 'file': os.path.relpath(out, HERE), 'model': MODEL,
           'refs': [os.path.relpath(r, HERE) for r in refs], 'prompt_file': os.path.relpath(prompt_file, HERE), 'cost_usd': 0.0}
    try:
        d = json.load(urllib.request.urlopen(req, timeout=300))
        rec['cost_usd'] = float(d.get('usage', {}).get('cost') or EACH)
        rec['secs'] = round(time.time() - t, 1)
        imgs = (d.get('choices') or [{}])[0].get('message', {}).get('images') or []
        if imgs:
            open(out, 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
        else:
            rec['error'] = 'no image: ' + str((d.get('choices') or [{}])[0].get('message', {}).get('content'))[:200]
    except Exception as e:
        rec['error'] = str(e)[:200]
    with open(LOG, 'a') as f: f.write(json.dumps(rec) + '\n')
    print(json.dumps({k: rec.get(k) for k in ('file', 'cost_usd', 'secs', 'error')}), f'total ${spent():.4f}')
    if rec.get('error'): sys.exit(1)


if __name__ == '__main__':
    main()
