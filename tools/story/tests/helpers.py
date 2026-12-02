"""Shared paths and helpers of the story compiler's tests. Everything a test reads is in the repository: the game's own
folder (cinderking), the engine (engine), the sample game (engine/test/sample-game, its sources in tests/sample-game), the drafts and the sheet."""
import os
import shutil
import subprocess
import sys
import tempfile

TESTS = os.path.dirname(os.path.abspath(__file__))
STORY = os.path.dirname(TESTS)
ROOT = os.path.dirname(os.path.dirname(STORY))
sys.path.insert(0, STORY)

ENGINE = os.path.join(ROOT, "engine")                             # the engine (core/, test/data-check.mjs)
CONTENT = os.path.join(ROOT, "cinderking")                        # CinderKing's game folder (data/, assets/)
SAMPLE = os.path.join(ENGINE, "test", "sample-game")              # the sample game's game folder
SAMPLE_SOURCES = os.path.join(TESTS, "sample-game")               # the sample game's sources (story/)
# the script as the proof sheet quoted it (frozen 29 Nov when the narration became Rowan's thoughts); the live one is story/PROLOGUE-SCRIPT.md
SCRIPT = os.path.join(TESTS, "data", "PROLOGUE-SCRIPT-proof.md")
GOLDEN = os.path.join(TESTS, "golden_pages.json")                 # page heights measured in the old game's talk box (fit.py's model)


def scratch_root(tmp):
    """A scratch copy of the game sources under *tmp*: story/ (without its art), so that a test may change a draft or the
    sheet. The game folder stays the repository's (--content has its default) unless a test passes another."""
    root = os.path.join(tmp, "root")
    shutil.copytree(os.path.join(ROOT, "story"), os.path.join(root, "story"), ignore=shutil.ignore_patterns("art"))
    return root


def scratch_content(tmp, game=None):
    """A scratch copy of a game folder under *tmp*: its data/ copied, so that a test may change game.json or audio.json; its
    assets/ a link (the compiler reads no picture but a book's, which a scratch folder may lack)."""
    game = game or CONTENT
    content = os.path.join(tmp, "content")
    shutil.copytree(os.path.join(game, "data"), os.path.join(content, "data"))
    os.symlink(os.path.join(game, "assets"), os.path.join(content, "assets"))
    return content


def no_old_build(tmp):
    """An environment in which nothing outside the repository can be found by accident: HOME is an empty folder, and the old
    build's variable names a folder that is not there."""
    home = os.path.join(tmp, "empty-home")
    os.makedirs(home, exist_ok=True)
    return dict(os.environ, HOME=home, CK96A_BUILD=os.path.join(tmp, "no-such-build"))


def run_compile(out, chapter="P", root=None, more=(), env=None):
    """The compiler as a subprocess, as a person runs it: the finished process (returncode, stdout, stderr)."""
    cmd = [sys.executable, os.path.join(STORY, "compile.py"), chapter, "--out", out]
    if root:
        cmd += ["--root", root]
    if "--content" not in more:
        cmd += ["--content", CONTENT]
    return subprocess.run(cmd + list(more), capture_output=True, text=True, env=env, timeout=120)


def edit(path, old, new, count=1):
    """Replace *old* by *new* in a scratch file; the text must be there."""
    with open(path, encoding="utf-8") as f:
        text = f.read()
    if old not in text:
        raise AssertionError(f"{path}: no {old!r} to change")
    with open(path, "w", encoding="utf-8") as f:
        f.write(text.replace(old, new, count))


def load(path):
    import json
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def sources(content=None, root=None):
    """sources.Sources over a game folder and the quest declarations of its game sources (CinderKing's by default)."""
    import sources as S
    decl = S.load_json(os.path.join(root or ROOT, "story", "quests.json")) or {}
    return S.Sources(content or CONTENT, decl.get("list") or {})
