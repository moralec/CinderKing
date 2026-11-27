"""quote.py: the quotable text, holds, closest matches, and coverage (D2)."""
import unittest

import helpers
import quote

SPEAKERS = {"Orwyn", "Pella", "Pella Thrushcombe", "Elder Maren", "Mabel Fenn"}
TITLES = ["A Small Place", "The Champion Under the Mountain"]

MINI = """# A chapter

## Scene 0. The start

- **Orwyn** (by the pond): **Orwyn:** Rowan, lad. Good, you're up. (kept)
- **Pella:** Morning, Rowan. Up early, for once.
  Choice: **[What's that noise downstairs?]** **[See you, Pella]**
- noise: **Pella:** Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with
  it. *You hear scratching.*
- **Rowan's house:** *Your father's chest. Locked, as it has been for two winters.*
- Hollis tells *The Champion Under the Mountain*.

**Journal:** *I found the shield.* / *the draught.*

## Scene 1. The chest

*Under them, a note in your father's hand: "For the road. Come home when you can. - [[OPEN: D.]]"*
**Orwyn:** Go on, lad. The chest won't open itself. Choice: **[I'm going]**
"""


class Quotable(unittest.TestCase):
    def setUp(self):
        self.s = quote.Script(MINI)

    def test_markup_removed_and_wraps_joined(self):
        self.assertEqual(self.s.find("Don't you go down there; I'll deal with it."), ("quote", 0))
        self.assertEqual(self.s.find("Rowan, lad. Good, you're up."), ("quote", 0))
        self.assertEqual(self.s.find("What's that noise downstairs?"), ("quote", 0))      # a choice **[...]**
        self.assertEqual(self.s.find("Go on, lad. The chest won't open itself."), ("quote", 1))

    def test_quotes_do_not_cross_markers(self):
        self.assertEqual(self.s.find("up. (kept) Morning"), ("missing", None))

    def test_open_mark_is_a_hold(self):
        self.assertEqual(self.s.find("For the road. Come home when you can. - D."), ("hold", 1))
        self.assertEqual(self.s.find("For the road. Come home when you can."), ("quote", 1))

    def test_closest(self):
        close, scene = self.s.closest("Rats. Big ones by the sound of it.")
        self.assertEqual((close, scene), ("Rats. Big ones, by the sound of it.", 0))

    def test_owner_is_the_first_scene(self):
        s = quote.Script("## Scene 5. A\n\n*Go to sleep?*\n\n## Scene 6. B\n\n*Go to sleep?*\n")
        self.assertEqual(s.find("Go to sleep?"), ("quote", 5))


class Spans(unittest.TestCase):
    def setUp(self):
        self.s = quote.Script(MINI)
        self.sp = self.s.spans({0}, SPEAKERS, TITLES)

    def texts(self, kind):
        return [x.text for x in self.sp if x.kind == kind]

    def test_speech_spans(self):
        self.assertEqual(self.texts("speech"), [
            "Rowan, lad. Good, you're up. (kept)",
            "Morning, Rowan. Up early, for once.",                       # "Choice:" ends the span
            "Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with it. You hear scratching."])

    def test_labels_and_unknown_speakers_open_no_span(self):
        # **Rowan's house:** and **Journal:** are labels; only names of people open a speech span
        self.assertFalse(any("chest" in t for t in self.texts("speech")))

    def test_narration_skips_titles(self):
        self.assertEqual(self.texts("narration"), ["You hear scratching.",
                                                   "Your father's chest. Locked, as it has been for two winters.",
                                                   "I found the shield.", "the draught."])

    def test_only_the_scenes_asked(self):
        self.assertFalse([x for x in self.s.spans({0}, SPEAKERS, TITLES) if x.scene == 1])
        self.assertTrue([x for x in self.s.spans({1}, SPEAKERS, TITLES) if x.scene == 1])

    def test_speakers_come_from_the_list(self):
        sp = self.s.spans({0}, {"Orwyn"}, TITLES)
        self.assertEqual([x.text for x in sp if x.kind == "speech"], ["Rowan, lad. Good, you're up. (kept)"])


class Coverage(unittest.TestCase):
    def test_trailing_parenthetical_is_dropped(self):
        self.assertEqual(quote.uncovered("Rowan, lad. Good, you're up. (kept)", ["Rowan, lad. Good, you're up."]), [])

    def test_a_stage_note_must_be_omitted(self):
        span = "Fenn's Store. Coin first, dear. (kept) The shop opens as usual (Rowan has 15 gp)."
        self.assertEqual(quote.uncovered(span, ["Fenn's Store. Coin first, dear."]), ["The shop opens as usual"])
        self.assertEqual(quote.uncovered(span, ["Fenn's Store. Coin first, dear.", "The shop opens as usual"]), [])

    def test_split_pages_cover_a_span(self):
        span = "If I knew that, I'd have fetched them myself. The wind went every which way last night."
        self.assertEqual(quote.uncovered(span, ["If I knew that, I'd have fetched them myself.",
                                                "The wind went every which way last night."]), [])
        self.assertEqual(quote.uncovered(span, ["If I knew that, I'd have fetched them myself."]),
                         ["The wind went every which way last night"])

    def test_generated_part(self):
        span = "Orwyn's oak shield, half in the reeds. Two more to find."
        self.assertEqual(quote.uncovered(span, ["Orwyn's oak shield, half in the reeds.", "Two more to find."]), [])


class RealScript(unittest.TestCase):
    def test_prologue_scenes_0_to_3_spans(self):
        with open(helpers.SCRIPT, encoding="utf-8") as f:
            s = quote.Script(f.read())
        self.assertEqual(s.scenes, list(range(8)))
        sp = s.spans({0, 1, 2, 3}, SPEAKERS, ["A Small Place", "The Champion Under the Mountain"])
        speech = [x for x in sp if x.kind == "speech"]
        self.assertEqual(len(speech), 31)
        self.assertIn('And the key. Your father\'s chest, by your bed. He told me: "When Rowan can find his way round '
                      'the village without falling in the pond, give it to him."', [x.text for x in speech])
        # Old Hollis is not in the CK96A build: his lines open no speech span (they are deferred to CK-68 anyway)
        self.assertFalse([x for x in speech if x.speaker == "Old Hollis"])


if __name__ == "__main__":
    unittest.main()
