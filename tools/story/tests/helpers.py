"""Shared paths and the headless measure of the real js/talkbox.js (for fit.py's golden test)."""
import json
import os
import shutil
import subprocess
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
STORY = os.path.dirname(TESTS)
ROOT = os.path.dirname(os.path.dirname(STORY))
sys.path.insert(0, STORY)

# The build before CK-148 (read only) and CK-148's hand-made data steps.
CK96A = os.environ.get("CK96A_BUILD", os.path.expanduser("~/Work/localAI/bench/coding-semi/runs/CK96A/qwen3635ba3b/work"))
CK148 = os.path.join(ROOT, "sprints", "cards", "ck148a-orwyn-v2")
# A build with CK-148's code (the long-page block): a session scratch copy, so tests that need it skip when it is gone.
CK148_BUILD = os.environ.get("CK148_BUILD", "")
# the script as the proof sheet quoted it (frozen 29 Nov when the narration became Rowan's thoughts); the live one is story/PROLOGUE-SCRIPT.md
SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "PROLOGUE-SCRIPT-proof.md")
SHEET = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "P-proof.json")   # the proof sheet (Scenes 0-3), frozen 27 Nov; story/sheets/P.json grows


def have_build(path):
    return os.path.exists(os.path.join(path, "data", "world.json")) and os.path.exists(os.path.join(path, "js", "talkbox.js"))


def scratch_root(tmp):
    """A scratch copy of the game sources under *tmp*: story/ (without its art) copied, so that a test may change a draft or
    the sheet; game-v2 and tools are links, because the compiler still looks for the game's data under its --root."""
    root = os.path.join(tmp, "root")
    shutil.copytree(os.path.join(ROOT, "story"), os.path.join(root, "story"), ignore=shutil.ignore_patterns("art"))
    for name in ("game-v2", "tools"):
        os.symlink(os.path.join(ROOT, name), os.path.join(root, name))
    return root


def run_compile(out, chapter="P", root=None, more=(), env=None):
    """The compiler as a subprocess, as a person runs it: the finished process (returncode, stdout, stderr)."""
    cmd = [sys.executable, os.path.join(STORY, "compile.py"), chapter, "--emit", "engine", "--out", out]
    if root:
        cmd += ["--root", root]
    return subprocess.run(cmd + list(more), capture_output=True, text=True, env=env, timeout=120)


def edit(path, old, new, count=1):
    """Replace *old* by *new* in a scratch file; the text must be there."""
    with open(path, encoding="utf-8") as f:
        text = f.read()
    if old not in text:
        raise AssertionError(f"{path}: no {old!r} to change")
    with open(path, "w", encoding="utf-8") as f:
        f.write(text.replace(old, new, count))


# Runs the build's js/talkbox.js in node with stubs for Phaser, and calls Talk.draw on each page: the box height
# (fillRoundedRect), whether the face was drawn (add.image) and the rows (add.text). The code measured is the game's own.
_HARNESS = r"""
const vm = require('vm'), fs = require('fs')
const [talkbox, casesFile] = process.argv.slice(2)
const cases = JSON.parse(fs.readFileSync(casesFile, 'utf8'))
let rec
const chain = () => { const p = new Proxy(function () {}, { get: (t, k) => (...a) => {
  if (k === 'fillRoundedRect') { rec.y0 = a[1]; rec.h = a[3] } return p }, apply: () => p }); return p }
const ctx = {
  console, JSON, Math, String, Number, Object, Array, RegExp,
  wrap: () => {}, BootScene: { prototype: {} }, UI_BUILD: [], Ctl: {}, TALK: [], Modes: {}, FONT: {},
  FolkLines: { talk: null, wait: () => null }, Closed: { reached: () => true }, G: {}, say: () => {},
  DB: { world: { npcs: cases.npcs } },
  uiScene: () => ({ textures: { exists: k => cases.faces.some(id => k.startsWith('pt-' + id + '-')) } }),
}
const code = fs.readFileSync(talkbox, 'utf8') + `
;const out = []
for (const c of CASES) {
  rec = { texts: [] }
  const ui = { pages: [c.page], page: 0, tri: chain(), box: chain(), msg: chain(), add: {
    graphics: () => chain(), image: () => { rec.face = true; return chain() },
    text: (x, y, t) => { rec.texts.push(t); return chain() } } }
  Talk.replies = c.replies ? Array.from({ length: c.replies }, (_, i) => 'reply ' + i) : null
  Talk.moods = null
  Talk.draw(ui)
  out.push({ h: rec.h, y0: rec.y0, face: !!rec.face, rows: rec.texts.length - (c.replies || 0) })
}
console.log(JSON.stringify(out))`
ctx.CASES = cases.cases; ctx.chain = chain
Object.defineProperty(ctx, 'rec', { get: () => rec, set: v => { rec = v } })
vm.runInNewContext(code.replace(/^const Talk/m, 'var Talk'), ctx)
"""


def node_measure(talkbox_js, cases, npcs, faces, scratch):
    """cases: [{"page": "Name: words" or "words", "replies": n}] -> [{"h", "y0", "face", "rows"}], or None without node."""
    node = shutil.which("node")
    if not node or not os.path.exists(talkbox_js):
        return None
    os.makedirs(scratch, exist_ok=True)
    hp, cp = os.path.join(scratch, "harness.js"), os.path.join(scratch, "cases.json")
    with open(hp, "w") as f:
        f.write(_HARNESS)
    with open(cp, "w") as f:
        json.dump({"cases": cases, "npcs": npcs, "faces": faces}, f)
    r = subprocess.run([node, hp, talkbox_js, cp], capture_output=True, text=True, timeout=60)
    if r.returncode != 0:
        raise RuntimeError(r.stderr)
    return json.loads(r.stdout)


GOLDEN = os.path.join(TESTS, "golden_pages.json")


def golden_cases():
    """A fixed set of pages: every person's page of the Prologue sheet's Scenes 0-3 at the reply counts the game shows,
    plus a few edge cases (narration, a page too tall for either drawing, no replies)."""
    npcs = [{"id": "orwyn", "name": "Orwyn"}, {"id": "pella-thrushcombe", "name": "Pella Thrushcombe", "short": "Pella"},
            {"id": "elder-maren", "name": "Elder Maren"}, {"id": "mabel-fenn", "name": "Mabel Fenn"},
            {"id": "old-hollis", "name": "Old Hollis"}]
    faces = ["orwyn", "pella-thrushcombe", "elder-maren", "mabel-fenn"]
    with open(SHEET, encoding="utf-8") as f:
        sh = json.load(f)
    names = {n["id"]: n["name"] for n in npcs}
    cases, seen = [], set()

    def add(page, replies):
        if (page, replies) not in seen:
            seen.add((page, replies))
            cases.append({"page": page, "replies": replies})

    def txt(p):
        return p if isinstance(p, str) else p.get("new") if "new" in p else None

    for sc in sh["scenes"]:
        for pid, person in (sc.get("people") or {}).items():
            for t in person.get("talks") or []:
                n = len(t.get("replies", []))
                for i, p in enumerate(t.get("greet", [])):
                    add(f"{names[pid]}: {p}", n if i == len(t["greet"]) - 1 else 0)
                for r in t.get("replies", []):
                    for i, p in enumerate(r["pages"]):
                        last = i == len(r["pages"]) - 1
                        page = p["text"] if isinstance(p, dict) else f"{names[pid]}: {p}"
                        add(page, (4 if not r.get("leave") else 0) if last else 0)
            for e in person.get("lines") or []:
                for p in e["lines"]:
                    if isinstance(p, str):
                        add(f"{names[pid]}: {p}", 0)
        for q in (sc.get("quests") or {}).values():
            for st in (q.get("steps") or {}).values():
                for p in st.get("pages") or []:
                    add(f"Orwyn: {p}", 0)
    long = ("If I knew that, I'd have fetched them myself. The wind went every which way last night. "
            "Try the edges of the village, where things fetch up.")
    for n in (0, 2, 3, 4, 5):
        add(f"Orwyn: {long}", n)
    add("Pella Thrushcombe: Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with it.", 5)
    add("Old Hollis: Sit, sit. You've the look of a boy who's been told this one wrong. Everybody tells it wrong. I tell it right.", 2)
    add("You eat at the bar. It's good.", 3)
    add("Orwyn: " + " ".join(["The wind went every which way last night."] * 4), 4)
    return cases, npcs, faces


def make_golden(scratch):
    """Measure golden_cases() with the real code: v2 = a build with CK-148's long-page block, v1 = CK96A."""
    cases, npcs, faces = golden_cases()
    v2 = node_measure(os.path.join(CK148_BUILD, "js", "talkbox.js"), cases, npcs, faces, scratch)
    v1 = node_measure(os.path.join(CK96A, "js", "talkbox.js"), cases, npcs, faces, scratch)
    out = {"note": "Page heights measured headless in the game's own js/talkbox.js (tests/helpers.py node_measure): v2 = "
                   "the build with CK-148's long-page block, v1 = CK96A (before it). Regenerate: python3 -c "
                   "'import helpers; helpers.make_golden(\"/tmp/x\")' in tools/story/tests.",
           "npcs": npcs, "faces": faces,
           "pages": [dict(c, v2=a, v1=b) for c, a, b in zip(cases, v2, v1)]}
    with open(GOLDEN, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=1, ensure_ascii=False)
        f.write("\n")
    return out
