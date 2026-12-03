"""tools/voice: the game's spoken files, made from its text (docs/designs/narration/DESIGN.md, approved 3 Dec).

usage: python3 tools/voice/make.py --content cinderking [--check] [--voicebox http://100.118.247.99:9977]

What is spoken (and by whom):
- each person's greeting and short line: the compiled packs' `spoken` ({person: {hello, again}}), in the person's cast.json `voice`;
- each cover's line and chronicle sentences: data/covers.json, in audio.json's `narrator` voice.

A spoken text's id is FNV-1a 32 of "<voice>|<text, spaces collapsed>" as 8 hex digits: the engine works out the same id from what it
is about to show (engine/audio.js voiceId), so an edited line never plays an old reading; it is silent until this tool runs again,
and data-check fails it ("stale voice"). Files: assets/voice/<id>.ogg, mono 48 kbps Vorbis, loudness evened (about -18 dBFS RMS,
peaks under -1.5 dB). Only missing files are made (a model reads the same text a little differently each time). Each new file is
checked by voicebox's speech recogniser; a reading whose words come back different is listed, not hidden.

Writes assets/voice/manifest.json (one row per text: id, voice, text, file, seconds, heard; and the model) and audio.json's
`voices` ({id: file}); a file no row names is removed. --check makes nothing and exits 1 if a text has no file.
Voices: Kokoro-82M (Apache 2.0) in voicebox, the speech service on the Mac Pro (no GPU lease); see assets/voice/CREDITS.md.
"""
import argparse
import glob
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.request

MODEL = "Kokoro-82M (hexgrad), Apache 2.0, through voicebox"


def norm(s):
    return " ".join(str(s).split())


def voice_id(voice, text):
    h = 0x811C9DC5
    for b in f"{voice}|{norm(text)}".encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def texts(content):
    """[(voice, text, what)] the game speaks."""
    cast = json.load(open(os.path.join(content, "data", "cast.json"), encoding="utf-8"))
    audio = json.load(open(os.path.join(content, "data", "audio.json"), encoding="utf-8"))
    covers = json.load(open(os.path.join(content, "data", "covers.json"), encoding="utf-8"))
    out = []
    for f in sorted(glob.glob(os.path.join(content, "data", "story", "*.json"))):
        if os.path.basename(f).startswith("items."):
            continue
        pack = json.load(open(f, encoding="utf-8"))
        for who, d in (pack.get("spoken") or {}).items():
            v = (cast["people"].get(who) or {}).get("voice")
            if not v:
                sys.exit(f"tools/voice: {who} speaks ({os.path.basename(f)} spoken) but has no `voice` in cast.json")
            for k in ("hello", "again"):
                if d.get(k):
                    out.append((v, d[k], f"{who} {k}"))
    nv = audio.get("narrator")
    for c in covers.get("covers", []):
        if not nv:
            break
        out.append((nv, c["line"], f"cover {c['id']} line"))
        for i, s in enumerate(c.get("chronicle") or []):
            out.append((nv, s, f"cover {c['id']} chronicle {i + 1}"))
    return out


def speak(base, voice, text):
    req = urllib.request.Request(base + "/speak", data=json.dumps({"text": text, "voice": voice, "format": "wav"}).encode(),
                                 headers={"content-type": "application/json"})
    return urllib.request.urlopen(req, timeout=300).read()


def hear(base, wav):
    req = urllib.request.Request(base + "/transcribe?language=en", data=wav, headers={"content-type": "audio/wav"})
    return norm(json.load(urllib.request.urlopen(req, timeout=300)).get("text", ""))


def words(s):
    return re.sub(r"[^a-z' ]", " ", s.lower().replace("’", "'")).split()


def encode(wav, out):
    """Even the loudness, then mono 48 kbps Vorbis. Returns seconds."""
    with tempfile.NamedTemporaryFile(suffix=".wav") as t:
        t.write(wav)
        t.flush()
        r = subprocess.run(["ffmpeg", "-hide_banner", "-i", t.name, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True)
        mean = float(re.search(r"mean_volume: (-?[\d.]+) dB", r.stderr).group(1))
        peak = float(re.search(r"max_volume: (-?[\d.]+) dB", r.stderr).group(1))
        gain = min(-18.0 - mean, -1.5 - peak)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", t.name, "-af", f"volume={gain:.2f}dB", "-ac", "1", "-c:a", "libvorbis",
                        "-b:a", "48k", out], check=True)
    d = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], capture_output=True, text=True)
    return round(float(d.stdout.strip()), 2)


def write_audio(path, d):
    """audio.json in its hand-written shape: one key a line, a table's entries one a line."""
    parts = []
    for k, v in d.items():
        if isinstance(v, dict) and len(v) > 3:
            body = ",\n".join(f"  {json.dumps(a)}: {json.dumps(b, ensure_ascii=False)}" for a, b in v.items())
            parts.append(f"{json.dumps(k)}: {{\n{body}\n }}")
        else:
            parts.append(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}")
    open(path, "w", encoding="utf-8").write("{" + ",\n ".join(parts) + "}\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--content", required=True)
    ap.add_argument("--voicebox", default=os.environ.get("VOICEBOX", "http://100.118.247.99:9977"))
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    vdir = os.path.join(a.content, "assets", "voice")
    os.makedirs(vdir, exist_ok=True)
    mpath = os.path.join(vdir, "manifest.json")
    old = {r["id"]: r for r in (json.load(open(mpath)) if os.path.exists(mpath) else {"rows": []})["rows"]}
    rows, missing, misheard = [], [], []
    for voice, text, what in texts(a.content):
        vid = voice_id(voice, text)
        file = f"assets/voice/{vid}.ogg"
        have = os.path.exists(os.path.join(a.content, file))
        if not have:
            if a.check:
                missing.append(f"{what}: \"{text}\"")
                continue
            wav = speak(a.voicebox, voice, text)
            sec = encode(wav, os.path.join(a.content, file))
            heard = hear(a.voicebox, wav)
            print(f"made {vid} {voice} {what}: \"{text}\" -> heard \"{heard}\"")
            row = {"id": vid, "voice": voice, "text": norm(text), "what": what, "file": file, "seconds": sec, "heard": heard}
        else:
            row = dict(old.get(vid) or {"id": vid, "voice": voice, "text": norm(text), "file": file}, what=what)
        if row.get("heard") is not None and words(row["heard"]) != words(row["text"]):
            misheard.append(f"{what} ({voice}): \"{row['text']}\" heard as \"{row['heard']}\"")
        if row["id"] not in [r["id"] for r in rows]:
            rows.append(row)
    if a.check:
        for m in missing:
            print("no voice file:", m)
        sys.exit(1 if missing else 0)
    keep = {r["file"] for r in rows}
    for f in glob.glob(os.path.join(vdir, "*.ogg")):
        rel = "assets/voice/" + os.path.basename(f)
        if rel not in keep:
            os.remove(f)
            print("removed", rel)
    json.dump({"voice": 1, "model": MODEL, "rows": rows}, open(mpath, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    apath = os.path.join(a.content, "data", "audio.json")
    audio = json.load(open(apath, encoding="utf-8"))
    audio["voices"] = {r["id"]: r["file"] for r in rows}
    write_audio(apath, audio)
    print(f"{len(rows)} spoken texts, {sum(r.get('seconds', 0) for r in rows):.0f} s in all")
    for m in misheard:
        print("listen to this one (the recogniser heard other words):", m)


if __name__ == "__main__":
    main()
