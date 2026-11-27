#!/usr/bin/env python3
"""gen.py <out.png> <prompt.txt> <aspect> <ref.png> [...]: one Gemini 3.1 Flash Image call via OpenRouter (key never printed)."""
import base64, json, os, sys, time, urllib.request
MODEL = "google/gemini-3.1-flash-image"
KEY = json.load(open(os.path.expanduser("~/Work/localAI/keys.json")))["OPENROUTER_API_KEY"]
out, ptxt, aspect, refs = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
prompt = open(ptxt).read().strip()
b64 = lambda p: base64.b64encode(open(p, "rb").read()).decode()
body = json.dumps({"model": MODEL, "modalities": ["image", "text"],
  "messages": [{"role": "user", "content": [{"type": "text", "text": prompt}] + [{"type": "image_url", "image_url": {"url": "data:image/png;base64," + b64(p)}} for p in refs]}],
  "image_config": {"aspect_ratio": aspect}, "usage": {"include": True}}).encode()
req = urllib.request.Request("https://openrouter.ai/api/v1/chat/completions", data=body, headers={"Authorization": "Bearer " + KEY, "Content-Type": "application/json"})
t = time.time(); d = json.load(urllib.request.urlopen(req, timeout=300))
msg = d["choices"][0]["message"]; imgs = msg.get("images") or []
if imgs: open(out, "wb").write(base64.b64decode(imgs[0]["image_url"]["url"].split(",", 1)[1]))
rec = {"file": out if imgs else None, "model": MODEL, "cost_usd": d.get("usage", {}).get("cost"), "secs": round(time.time() - t, 1),
       "refs": refs, "prompt": prompt, "ts": time.strftime("%Y-%m-%dT%H:%M:%S")}
if not imgs: rec["text"] = (msg.get("content") or "")[:300]
open(os.path.expanduser("~/Work/CinderKing/art/library/characters/rowan-painted-src/cost.jsonl"), "a").write(json.dumps(rec) + "\n")
print(rec["file"], rec["cost_usd"], rec["secs"], rec.get("text", ""))
