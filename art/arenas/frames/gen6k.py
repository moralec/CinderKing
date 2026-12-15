# gen6.py's prompts through kie.ai (the author, 15 Dec: "Is it ok if we use a kie.ai instead?", after OpenRouter's Google provider
# refused every image: its own account flagged). Model nano-banana-2 (Gemini 3.1 Flash Image, the model of the 7 Dec foe sheets).
# Run: OUT=<trials dir> python3 gen6k.py wolf fox ...
import os, sys, time
sys.path.insert(0, os.path.expanduser('~/Work/CinderKing/art/machine'))
from kie import generate
import importlib.util
spec = importlib.util.spec_from_file_location('g6', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gen6.py'))
src = open(spec.origin).read().split('\ntotal = 0')[0]   # the prompts only, not gen6's OpenRouter loop
g6 = {'__file__': spec.origin}; exec(compile(src, 'gen6.py', 'exec'), g6)
S = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('OUT', S); MODEL = os.environ.get('MODEL', 'nano-banana-2')
for fid in sys.argv[1:]:
    t = time.time()
    try: r = generate(g6['prompt'](fid), [os.path.join(os.environ.get('SHEETS', os.path.expanduser('~/Work/CinderKing/art/arenas/frames/sheets')), f'{fid}-sheet.png')], f'{OUT}/{fid}-poses.png', model=MODEL, aspect='16:9', resolution='2K')
    except Exception as x: print(fid, 'ERROR', x, flush=True); continue
    print(fid, 'ok', r.get('credits'), 'credits', round(time.time() - t), 's', flush=True)
