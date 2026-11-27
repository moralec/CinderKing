#!/usr/bin/env python3
"""kie.py: image generation through kie.ai (the author's key for the game agent, 26 Nov; in agent/keys.json as KIE_API_KEY, never printed).
Models: nano-banana-pro (Gemini 3 Pro Image; image_input up to 8 URLs; 1K/2K/4K; ~$0.09 at 2K), nano-banana-2, gpt-image-2-image-to-image.
Reference images must be URLs: local files are uploaded first (free; kept 24 h). Results are downloaded at once (kept 14 days there).

  from kie import generate
  generate(prompt, [local pngs], out_png, model='nano-banana-pro', aspect='3:2', resolution='2K') -> record (cost in credits)
"""
import base64, json, os, time, urllib.request

KEY = json.load(open(os.path.expanduser('~/Work/CinderKing/agent/keys.json')))['KIE_API_KEY']
API, UP = 'https://api.kie.ai', 'https://kieai.redpandaai.co'


def _post(url, body):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(req, timeout=120))


def upload(path):
    mime = 'image/png' if path.endswith('.png') else 'image/jpeg'
    d = _post(UP + '/api/file-base64-upload', {'base64Data': f'data:{mime};base64,' + base64.b64encode(open(path, 'rb').read()).decode(),
                                               'uploadPath': 'cinderking', 'fileName': os.path.basename(path)})
    if d.get('code') != 200: raise RuntimeError(f'upload failed: {d.get("code")} {d.get("msg")}')
    return d['data']['downloadUrl']


def generate(prompt, refs, out, model='nano-banana-pro', aspect='3:2', resolution='2K', timeout=600):
    urls = [upload(p) for p in refs]
    field = 'input_urls' if model.startswith('gpt-image') else 'image_input'
    inp = {'prompt': prompt, field: urls, 'aspect_ratio': aspect, 'resolution': resolution}
    if not model.startswith('gpt-image'): inp['output_format'] = 'png'
    d = _post(API + '/api/v1/jobs/createTask', {'model': model, 'input': inp})
    if d.get('code') != 200: raise RuntimeError(f'createTask failed: {d.get("code")} {d.get("msg")}')
    tid, t0, wait = d['data']['taskId'], time.time(), 3
    while time.time() - t0 < timeout:
        time.sleep(wait); wait = min(wait * 1.5, 15)
        req = urllib.request.Request(API + '/api/v1/jobs/recordInfo?taskId=' + tid, headers={'Authorization': 'Bearer ' + KEY})
        r = json.load(urllib.request.urlopen(req, timeout=60))['data']
        if r['state'] == 'success':
            url = json.loads(r['resultJson'])['resultUrls'][0]
            urllib.request.urlretrieve(url, out)
            return {'task': tid, 'model': model, 'credits': r.get('creditsConsumed'), 'secs': round(time.time() - t0), 'file': out}
        if r['state'] == 'fail':
            raise RuntimeError(f'generation failed: {r.get("failCode")} {r.get("failMsg")}')
    raise TimeoutError(tid)
