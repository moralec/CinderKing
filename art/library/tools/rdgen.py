#!/usr/bin/env python3
"""rdgen.py <kind> <id> <prompt_style> <w> <h> "<prompt>" [key=value ...] [--out DIR] [--cost]
One Retro Diffusion v2 piece, saved straight into the art library (art/library/<kind>/<id>.png) and listed in index.json.
Extra key=value go into the request (seed=7 remove_bg=true extra_prompt=... tags=a,b areas=brindlemere); cutbg=true cuts a magenta
background from the corners inward; cat_kind=<sizes.json key> and region=<region> are written into the index entry only.
--out DIR: write the piece to DIR/<kind>/<id>.png and its entry to DIR/index-fragment.json instead of the shared library (the map
machine's run folders, DESIGN.md R10/D4); the library receives such pieces only through `art/machine/run.py adopt` after the author.
--cost: the free price check only. The API key is read from agent/keys.json and never printed."""
import base64, json, sys, time, urllib.request, uuid, os
LIB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEY = json.load(open(os.path.join(LIB, "..", "..", "agent", "keys.json")))["RETRODIFFUSION_API_KEY"]
URL = "https://api.retrodiffusion.ai/v2/inferences"
args = sys.argv[1:]; OUT = None
if "--out" in args:
    i = args.index("--out"); OUT = os.path.abspath(args[i + 1]); del args[i:i + 2]
kind, pid, style, w, h, prompt = args[0:6]
opts = {}; tags = []; areas = []; cutbg = False; meta = {}
for a in args[6:]:
    if a == "--cost": continue
    k, v = a.split("=", 1)
    if k == "tags": tags = v.split(","); continue
    if k == "areas": areas = v.split(","); continue
    if k == "cutbg": cutbg = v == "true"; continue
    if k in ("cat_kind", "region"): meta[k] = v; continue
    if v.startswith("@"): v = base64.b64encode(open(v[1:], "rb").read()).decode()
    elif v in ("true", "false"): v = v == "true"
    elif v.isdigit(): v = int(v)
    opts[k] = v
if cutbg: prompt = prompt + ", on a plain flat solid magenta background"
body = dict({"prompt": prompt, "prompt_style": style, "width": int(w), "height": int(h), "num_images": 1}, **opts)
def call(method, url, data=None, idem=None):
    hd = {"X-RD-Token": KEY, "Content-Type": "application/json"}
    if idem: hd["Idempotency-Key"] = idem
    r = urllib.request.Request(url, data=json.dumps(data).encode() if data is not None else None, headers=hd, method=method)
    try: return json.load(urllib.request.urlopen(r, timeout=300))
    except urllib.error.HTTPError as e: print("HTTP", e.code, e.read()[:300].decode(errors="replace")); sys.exit(1)
if "--cost" in sys.argv:
    d = call("POST", URL, dict(body, check_cost=True)); print(pid, d.get("balance_cost")); sys.exit(0)
t = time.time(); a = call("POST", URL, body, str(uuid.uuid4())); tid = a.get("task_id"); d = a
while tid:
    d = call("GET", f"{URL}/tasks/{tid}")
    if d.get("status") in ("pending", "running"): time.sleep(2); continue
    if d.get("status") == "failed": print(pid, "failed", d.get("error")); sys.exit(1)
    d = d.get("result", d); break
imgs = [base64.b64decode(b) for b in (d.get("base64_images") or [])] + [urllib.request.urlopen(u, timeout=120).read() for u in (d.get("output_urls") or [])]
if not imgs: print(pid, "no image"); sys.exit(1)
DEST = OUT or LIB
os.makedirs(os.path.join(DEST, kind), exist_ok=True)
n = 1; rel = f"{kind}/{pid}.png"
while os.path.exists(os.path.join(DEST, rel)): n += 1; rel = f"{kind}/{pid}-{n}.png"
raw = imgs[0]
if raw[:3] == b"GIF": rel = rel[:-3] + "gif"
open(os.path.join(DEST, rel), "wb").write(raw)
if cutbg and rel.endswith(".png"):   # cut the magenta from the corners inward (remove_bg can eat walls: Maren's cottage, 25 Nov)
    import subprocess; f = os.path.join(DEST, rel); W, H = int(w) - 1, int(h) - 1
    if OUT:   # keep the picture as returned, before the cut (the map machine checks that its corners are magenta)
        os.makedirs(os.path.join(DEST, kind, "orig"), exist_ok=True); open(os.path.join(DEST, kind, "orig", os.path.basename(rel)), "wb").write(raw)
    # the shared keyer (art/machine/keyer.py, 27 Nov) in place of a corner flood at fuzz 12%: measures RD's "magenta" (often plum or
    # hot pink), keys by chroma distance, turns shadows painted on it black, despills the rim, keeps 1-bit alpha; then trims
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "machine"))
    import keyer, pix
    pix.save(pix.trim(keyer.finish(keyer.key(pix.load(f)))), f)
cost = a.get("balance_cost") or d.get("balance_cost") or a.get("cost") or d.get("cost")
import fcntl
idx = os.path.join(OUT, "index-fragment.json") if OUT else os.path.join(LIB, "index.json")
with open(idx + ".lock", "w") as lk:
    fcntl.flock(lk, fcntl.LOCK_EX)
    lib = json.load(open(idx)) if os.path.exists(idx) else []
    lib.append({"id": os.path.splitext(os.path.basename(rel))[0], "kind": kind, "file": rel, "w": int(w), "h": int(h),
        "made_by": "Retro Diffusion v2 (" + style + ")", "prompt": prompt, "seed": opts.get("seed"), "cost_usd": cost,
        "date": time.strftime("%Y-%m-%d"), "license": "RD paid model, author's account", "tags": tags, "areas": areas,
        "status": "run piece (not in the library)" if OUT else "new", **meta})
    tmp = idx + ".tmp"; json.dump(lib, open(tmp, "w"), indent=1); os.replace(tmp, idx)
print(pid, rel, cost, round(time.time() - t, 1), "s")
