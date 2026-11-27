"""The proof (D9a), the acceptance test: the Prologue sheet's Scenes 0-3 compiled against the CK96A build give
data/world.json and data/journal.json byte for byte equal to card CK-148's data steps (chunks 373-375) applied to
that build. The edits are taken from the chunk pages' code blocks and applied the way the pages say: replace the
named lines by the given lines."""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest

import helpers

COMPILE = os.path.join(helpers.STORY, "compile.py")


def code_blocks(md):
    return [b.split('\n') for b in re.findall(r'```\n(.*?)\n```', md, re.S)]


def apply_chunk(page_md, files):
    """Apply one chunk page's blocks to {relpath: [lines]}. A block whose first line names a line of the file (the same
    id, or the same journal key) replaces that many lines from there; a block with a new id goes after the item the
    page names (its line gets a comma)."""
    target = re.search(r'\*\*Files\.\*\* `([^`]+)`', page_md).group(1)
    lines = files[target]
    for block in code_blocks(page_md):
        first = block[0]
        m = re.match(r'^(\s*\{"id": "[^"]+")', first) or re.match(r'^(\s*"[^"]+": \[)$', first)
        key = m.group(1)
        at = next((i for i, l in enumerate(lines) if l.startswith(key)), None)
        if at is not None:
            old_last = lines[at + len(block) - 1]
            assert old_last.strip()[:2] == block[-1].strip()[:2], (key, old_last[:40], block[-1][:40])
            lines[at:at + len(block)] = block
        else:
            after = re.search(r'`\{"id": "([^"]+)", \.\.\.\}`', page_md).group(1)
            i = next(i for i, l in enumerate(lines) if l.startswith(f'   {{"id": "{after}"'))
            lines[i] = lines[i].rstrip(',') + ','
            lines[i + 1:i + 1] = block
    return files


def ck148_target():
    files = {}
    for rel in ("data/world.json", "data/journal.json"):
        with open(os.path.join(helpers.CK96A, rel), encoding="utf-8") as f:
            files[rel] = f.read().split('\n')
    for n in (373, 374, 375):
        with open(os.path.join(helpers.CK148, f"chunk-{n}.md"), encoding="utf-8") as f:
            apply_chunk(f.read(), files)
    return {k: '\n'.join(v) for k, v in files.items()}


def compile_(build, out, *extra):
    return subprocess.run([sys.executable, COMPILE, "P", "--build", build, "--out", out, "--sheet", helpers.SHEET, *extra],
                          capture_output=True, text=True, cwd=helpers.ROOT)


@unittest.skipUnless(helpers.have_build(helpers.CK96A) and os.path.isdir(helpers.CK148), "CK96A build or CK-148 pages not here")
class Proof(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp()
        cls.out = os.path.join(cls.tmp, "out")
        cls.proc = compile_(helpers.CK96A, cls.out)
        cls.target = ck148_target()

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp)

    def test_compiles(self):
        self.assertEqual(self.proc.returncode, 0, self.proc.stdout + self.proc.stderr)

    def test_target_is_valid_json(self):
        for text in self.target.values():
            json.loads(text)

    def test_world_byte_for_byte(self):
        with open(os.path.join(self.out, "data", "world.json"), encoding="utf-8") as f:
            self.assertEqual(f.read(), self.target["data/world.json"])

    def test_journal_byte_for_byte(self):
        with open(os.path.join(self.out, "data", "journal.json"), encoding="utf-8") as f:
            self.assertEqual(f.read(), self.target["data/journal.json"])

    def test_edits_are_the_build_lines(self):
        """Each edit's old lines are the build's lines at that line number (a card's data step can quote them)."""
        for name in ("world", "journal"):
            with open(os.path.join(self.out, f"{name}.edits.json")) as f:
                edits = json.load(f)
            with open(os.path.join(helpers.CK96A, "data", f"{name}.json"), encoding="utf-8") as f:
                lines = f.read().split('\n')
            for e in edits:
                self.assertEqual(lines[e["line"] - 1:e["line"] - 1 + len(e["old"])], e["old"], e["what"])
        with open(os.path.join(self.out, "world.edits.json")) as f:
            whats = [e["what"] for e in json.load(f)]
        self.assertEqual(whats, ["person elder-maren", "person orwyn", "person pella-thrushcombe", "person mabel-fenn",
                                 "new quest item(s) moonpetal-draught", "quest lost-things"])

    def test_needs_code_is_what_ck148_adds(self):
        """CK96A lacks active:/stage:, Talk.which and the rest of CK-148's code steps: the report lists them."""
        with open(os.path.join(self.out, "report.md"), encoding="utf-8") as f:
            rep = f.read()
        needs = re.findall(r'^- \*\*([a-z:-]+)\*\*', rep.split("## Needs code")[1].split("\n## ")[0], re.M)
        self.assertEqual(sorted(needs), sorted(["cond:active", "cond:stage", "talk-list", "reply-when", "lines-when",
                                                "long-page", "quest-before", "step-journal", "step-received",
                                                "giver-talks", "fetch-counter-words"]))

    def test_recompile_on_the_ck148_build_changes_nothing(self):
        """D4: a recompile replaces only the chapter's own entries; Mabel's done-entries stay after the hint."""
        build = os.path.join(self.tmp, "ck148-data-build")
        os.makedirs(os.path.join(build, "data"))
        shutil.copytree(os.path.join(helpers.CK96A, "js"), os.path.join(build, "js"))
        shutil.copy(os.path.join(helpers.CK96A, "data", "portraits.json"), os.path.join(build, "data"))
        for rel, text in self.target.items():
            with open(os.path.join(build, rel), "w", encoding="utf-8") as f:
                f.write(text)
        out2 = os.path.join(self.tmp, "out2")
        owned = os.path.join(self.out, "P.owned.json")
        r = compile_(build, out2, "--owned", owned)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        for name in ("world", "journal"):
            with open(os.path.join(out2, f"{name}.edits.json")) as f:
                self.assertEqual(json.load(f), [], name)
        with open(os.path.join(out2, "data", "world.json"), encoding="utf-8") as f:
            self.assertEqual(f.read(), self.target["data/world.json"])

    def test_expect_and_report_read_as_a_play(self):
        with open(os.path.join(self.out, "expect.json"), encoding="utf-8") as f:
            ex = json.load(f)
        pella = [p for p in ex["plays"] if p["npc"] == "pella-thrushcombe" and p.get("replies")]
        self.assertEqual(pella[0]["when"], "done:lost-things")
        self.assertEqual(pella[1]["see"], ["Pella: Morning, Rowan. Up early, for once."])
        self.assertEqual([r["when"] for r in pella[1]["replies"]],
                         [None, None, "stage:lost-things:1-3", "stage:lost-things:4", None])
        with open(os.path.join(self.out, "report.md"), encoding="utf-8") as f:
            rep = f.read()
        self.assertIn("While Lost Things is on (active:lost-things), A on Orwyn:\n    Orwyn: How are you getting on, lad?", rep)
        self.assertIn("## New text (for the author)", rep)
        self.assertIn('"I found the draught." (from the script\'s "the draught.")', rep)

    def test_byte_equal_to_the_ck148_reference_build_when_present(self):
        ref = os.path.join(helpers.CK148_BUILD, "data", "world.json")
        if not os.path.exists(ref):
            self.skipTest("no CK-148 reference build")
        for rel in ("data/world.json", "data/journal.json"):
            with open(os.path.join(helpers.CK148_BUILD, rel), encoding="utf-8") as f:
                self.assertEqual(f.read(), self.target[rel], rel)


if __name__ == "__main__":
    unittest.main()
