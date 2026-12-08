#!/usr/bin/env python3
"""The stub Chapter 1 (design compiler-any-game, "How the stub Chapter 1 is compiled"; D13): a small second chapter for
CinderKing, chapter id C1, kept in data/stub-c1/ and compiled in a scratch tree beside the Prologue's committed pack.

    python3 tools/story/tests/stub.py <tmp>

builds the tree under <tmp>, compiles C1 in it, installs the pack into the tree and prints the folders as JSON:
{"root", "content", "out", "pack"}. The Python tests call stub_tree(tmp) and compile_stub(tree).

The tree:
  <tmp>/root/story/     a copy of story/sheets/, story/drafts/ and the .md and .json files of story/ (not story/art/), with
                        the stub's sheet, script and drafts copied in, its quests merged into the copy of quests.json and its
                        flags into the copy of flags.json
  <tmp>/root/tests/saves  a copy of the game's kept saves
  <tmp>/content/data/   a copy of cinderking/data/ (the committed data/story/P.json in it); in its game.json `packs` gains
                        { "chapter": "C1", "file": "data/story/C1.json", "begins": "left-for-thornwood" }
  <tmp>/content/assets  a link to cinderking/assets
cinderking/data/game.json itself is never changed.
"""
import json
import os
import shutil
import subprocess
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
STORY = os.path.dirname(TESTS)
ROOT = os.path.dirname(os.path.dirname(STORY))
CONTENT = os.path.join(ROOT, "cinderking")
SAMPLE = os.path.join(ROOT, "engine", "test", "sample-game")
STUB = os.path.join(TESTS, "data", "stub-c1")
CHAPTER = "C1"
BEGINS = "left-for-thornwood"
OWN_MAP = "stub-road"           # a map no earlier pack uses, for the one test that needs it (own_map=True)


def _load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _dump(path, obj):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=1, ensure_ascii=False)
        f.write("\n")


def stub_tree(tmp, own_map=False):
    """Build the scratch tree under *tmp*: {"root", "content", "out"}. own_map: the tree also gets the map `stub-road` (a
    copy of the sample game's yard with an exit `east` added), which no earlier pack uses."""
    root, content, out = (os.path.join(tmp, x) for x in ("root", "content", "out"))
    story = os.path.join(root, "story")
    os.makedirs(story)
    for name in sorted(os.listdir(os.path.join(ROOT, "story"))):
        src = os.path.join(ROOT, "story", name)
        if name in ("sheets", "drafts"):
            shutil.copytree(src, os.path.join(story, name))
        elif os.path.isfile(src) and name.endswith((".md", ".json")):
            shutil.copy(src, os.path.join(story, name))
    # the stub's own sources over the copy
    for name in sorted(os.listdir(os.path.join(STUB, "sheets"))):
        shutil.copy(os.path.join(STUB, "sheets", name), os.path.join(story, "sheets", name))
    for name in sorted(os.listdir(STUB)):
        if name.endswith(".md"):
            shutil.copy(os.path.join(STUB, name), os.path.join(story, name))
    if os.path.isdir(os.path.join(STUB, "drafts")):
        for name in sorted(os.listdir(os.path.join(STUB, "drafts"))):
            shutil.copy(os.path.join(STUB, "drafts", name), os.path.join(story, "drafts", name))
    quests = _load(os.path.join(story, "quests.json"))
    # the stub stands beside the Prologue alone (below): the quests whose record is a later pack's (Chapter 1's side missions,
    # 5 Dec) are left out with that pack
    quests["list"] = {k: v for k, v in quests["list"].items() if str(v.get("pack", "P")) == "P"}
    quests["list"].update(_load(os.path.join(STUB, "quests.json"))["list"])
    _dump(os.path.join(story, "quests.json"), quests)
    flags = _load(os.path.join(story, "flags.json"))
    flags["flags"].update(_load(os.path.join(STUB, "flags.json"))["flags"])
    _dump(os.path.join(story, "flags.json"), flags)
    shutil.copytree(os.path.join(ROOT, "tests", "saves"), os.path.join(root, "tests", "saves"))
    # the game folder: the data copied, the pictures linked, the stub listed
    shutil.copytree(os.path.join(CONTENT, "data"), os.path.join(content, "data"))
    os.symlink(os.path.join(CONTENT, "assets"), os.path.join(content, "assets"))
    gj = os.path.join(content, "data", "game.json")
    game = _load(gj)
    # the stub stands beside the Prologue alone: the game's own later packs (Chapter 1, 5 Dec) are left out of its copy
    game["packs"] = [p for p in game["packs"] if p["chapter"] == "P"]
    game["packs"].append({"chapter": CHAPTER, "file": f"data/story/{CHAPTER}.json", "begins": BEGINS})
    if own_map:
        yard = _load(os.path.join(SAMPLE, "data", "maps", "sample-yard.tmj"))
        for p in yard.get("properties", []):
            if p["name"] == "id":
                p["value"] = OWN_MAP
        # an exit of its own, so that a gate can be written on it (the compile reads only a map's object names and cells)
        objects = next(l for l in yard["layers"] if l.get("type") == "objectgroup")["objects"]
        objects.append({"id": max(o.get("id", 0) for o in objects) + 1, "name": "east", "type": "exit", "x": 0, "y": 0,
                        "width": yard.get("tilewidth", 16), "height": yard.get("tileheight", 16), "rotation": 0, "visible": True})
        _dump(os.path.join(content, "data", "maps", OWN_MAP + ".tmj"), yard)
        game["maps"].append(OWN_MAP)
    _dump(gj, game)
    return {"root": root, "content": content, "out": out}


def compile_in(tree, chapter=CHAPTER, more=(), out=None):
    """The compiler as a subprocess in the tree: the finished process."""
    cmd = [sys.executable, os.path.join(STORY, "compile.py"), chapter, "--root", tree["root"], "--content", tree["content"],
           "--out", out or tree["out"], *more]
    return subprocess.run(cmd, capture_output=True, text=True, timeout=120)


def install(tree, chapter=CHAPTER):
    """Copy the compiled pack into the tree's game folder, as a pack is installed by hand: its path. The stub has no new items."""
    dst = os.path.join(tree["content"], "data", "story", f"{chapter}.json")
    shutil.copy(os.path.join(tree["out"], f"{chapter}.json"), dst)
    return dst


def compile_stub(tree):
    """Compile the stub in its tree and install it: the pack's path. Raises with the compiler's words when it fails."""
    r = compile_in(tree)
    if r.returncode != 0:
        raise RuntimeError("the stub Chapter 1 does not compile:\n" + r.stdout + r.stderr)
    return install(tree)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python3 tools/story/tests/stub.py <tmp>   (an empty or new folder)")
    t = stub_tree(os.path.abspath(sys.argv[1]))
    try:
        t["pack"] = compile_stub(t)
    except RuntimeError as e:
        sys.exit(str(e))
    print(json.dumps(t))
