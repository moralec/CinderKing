#!/usr/bin/env python3
"""Box cover with the new title. gen.py <id> "<scene>"  (key never printed). Style reference: the old box cover + the Chapter 1 cover."""
import base64, json, sys, time, urllib.request, os
MODEL = "google/gemini-3.1-flash-image"
KEY = json.load(open("/home/moralec/Work/localAI/keys.json"))["OPENROUTER_API_KEY"]
b64 = lambda f: base64.b64encode(open(f,"rb").read()).decode()
refs = [b64("/home/moralec/Work/CinderKing/story/art/cinder-king-cover.png"), b64("/home/moralec/Work/localAI/docs/designs/menus/cover-art/final/ch1.png")]
cid, scene = sys.argv[1], sys.argv[2]
refs += [b64(f) for f in sys.argv[3:]]
prompt = ("The first attached image is the box cover of our pixel-art fantasy RPG; the game has a new name. Paint a NEW box cover in exactly "
  "the same style: the same detailed pixel art, the same painterly lighting, the same muted palette with warm glowing highlights, the same "
  "thin dark ornamental frame. Portrait 2:3. The hero Rowan must look exactly as in the second attached image: young man, short blond hair, "
  "blue-steel armour, round wooden shield on his left arm. Scene: " + scene +
  " At the top, the title ASHES OF ALDERMOOR in the same kind of carved, glowing ember-orange fantasy lettering as the first image's title, "
  "spelled exactly A-S-H-E-S  O-F  A-L-D-E-R-M-O-O-R, on two lines: 'ASHES OF' smaller above 'ALDERMOOR'. No other text, letters, signatures or marks anywhere, the corners clean." + (" The third attached image is an earlier draft of this same cover: keep its composition, ruins, throne, dragon and light, and fix only what this scene describes." if len(sys.argv) > 3 else ""))
body = json.dumps({"model": MODEL, "modalities": ["image","text"],
  "messages": [{"role":"user","content":[{"type":"text","text":prompt}]+[{"type":"image_url","image_url":{"url":"data:image/png;base64,"+r}} for r in refs]}],
  "image_config": {"aspect_ratio":"2:3"}, "usage":{"include":True}}).encode()
req = urllib.request.Request("https://openrouter.ai/api/v1/chat/completions", data=body, headers={"Authorization":"Bearer "+KEY,"Content-Type":"application/json"})
t=time.time(); d=json.load(urllib.request.urlopen(req, timeout=300))
msg=d["choices"][0]["message"]; imgs=msg.get("images") or []
n=1; out=f"{cid}-v{n}.png"
while os.path.exists(out): n+=1; out=f"{cid}-v{n}.png"
if imgs: open(out,"wb").write(base64.b64decode(imgs[0]["image_url"]["url"].split(",",1)[1]))
rec={"id":cid,"file":out if imgs else None,"model":MODEL,"cost_usd":d.get("usage",{}).get("cost"),"secs":round(time.time()-t,1),"prompt":prompt,"ts":time.strftime("%Y-%m-%dT%H:%M:%S")}
if not imgs: rec["text"]=(msg.get("content") or "")[:300]
open("cost.jsonl","a").write(json.dumps(rec)+"\n"); print(rec["file"], rec["cost_usd"], rec["secs"], rec.get("text",""))
