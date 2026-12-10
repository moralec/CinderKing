#!/usr/bin/env python3
"""edit.py <in.png> <out.png> "<instruction>": one targeted edit of a picture (key never printed)."""
import base64, json, sys, time, urllib.request
MODEL = "google/gemini-3.1-flash-image"
KEY = json.load(open("/home/moralec/Work/localAI/keys.json"))["OPENROUTER_API_KEY"]
src, out, ins = sys.argv[1:4]
body = json.dumps({"model": MODEL, "modalities": ["image","text"],
  "messages": [{"role":"user","content":[{"type":"text","text":ins},{"type":"image_url","image_url":{"url":"data:image/png;base64,"+base64.b64encode(open(src,"rb").read()).decode()}}]}],
  "image_config": {"aspect_ratio":"2:3"}, "usage":{"include":True}}).encode()
req = urllib.request.Request("https://openrouter.ai/api/v1/chat/completions", data=body, headers={"Authorization":"Bearer "+KEY,"Content-Type":"application/json"})
t=time.time(); d=json.load(urllib.request.urlopen(req, timeout=300)); msg=d["choices"][0]["message"]; imgs=msg.get("images") or []
if imgs: open(out,"wb").write(base64.b64decode(imgs[0]["image_url"]["url"].split(",",1)[1]))
rec={"id":out,"file":out if imgs else None,"model":MODEL,"cost_usd":d.get("usage",{}).get("cost"),"secs":round(time.time()-t,1),"prompt":ins,"ts":time.strftime("%Y-%m-%dT%H:%M:%S")}
if not imgs: rec["text"]=(msg.get("content") or "")[:300]
open("cost.jsonl","a").write(json.dumps(rec)+"\n"); print(rec["file"], rec["cost_usd"], rec["secs"], rec.get("text",""))
