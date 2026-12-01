"""The byte gate (design compiler-any-game, G5): the Prologue, compiled into a scratch folder, is the committed pack and the
committed items file, byte for byte. It runs the compiler as a subprocess, as a person does."""
import os
import tempfile
import unittest

import helpers

INSTALLED = os.path.join(helpers.ROOT, "game-v2", "data", "story")
FILES = ("P.json", "items.P.json")


def differing(out):
    """The gated files of *out* that are missing or are not the committed bytes."""
    bad = []
    for name in FILES:
        try:
            with open(os.path.join(out, name), "rb") as a, open(os.path.join(INSTALLED, name), "rb") as b:
                if a.read() != b.read():
                    bad.append(name)
        except FileNotFoundError:
            bad.append(name)
    return bad


class Gate(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not helpers.have_build(helpers.CK96A):
            raise unittest.SkipTest("the old build is not on this machine")

    def test_bytes(self):
        """gate.bytes: both files equal the committed ones."""
        with tempfile.TemporaryDirectory() as tmp:
            r = helpers.run_compile(tmp)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertEqual(differing(tmp), [], "the compiled Prologue is not the committed one (game-v2/data/story/)")

    def test_fails(self):
        """gate.fails: with one word changed in a scratch copy of a draft, the comparison fails and names the file."""
        with tempfile.TemporaryDirectory() as tmp:
            root = helpers.scratch_root(tmp)
            helpers.edit(os.path.join(root, "story", "drafts", "SIGNS.md"), "> The old signpost", "> The ancient signpost")
            out = os.path.join(tmp, "out")
            r = helpers.run_compile(out, root=root)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertEqual(differing(out), ["P.json"])


if __name__ == "__main__":
    unittest.main()
