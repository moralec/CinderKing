---
design: systems-before-ch1
status: in-review
opened-on: 2026-11-28
needs-design-because: new modules (a play log and its server, new screen parts) and changed data shapes the compiler and the engine read (content formats, stable ids, chapter staging as data, save version 3)
---

# Systems before Chapter 1

The author, 28 Nov: the Prologue is nearly complete; before the next section, "make sure that everything is in a system format so the
focus for the next sections is only data", plus a play record so that after a test session Claude can say "you did not open this book
or have this conversation", to validate every interaction.

Settled in the brainstorm (docs/designs/systems-before-ch1/concepts_brief.md; the author: "Yes, write the design"):
- The author sets the vision and approves; Claude writes all data. Formats serve Claude and the compiler's checks; the author sees
  review pages and playthroughs.
- Testing: one device (a Mac mini with a controller), playing from the start.
- No ink, Yarn or articy: keep our compiler and its checks (quotes, speakers, box widths); borrow line ids and visit counts.
- Missing from the first plan and added: the chapter staging moves out of Python into data; an engine hand-over between chapter packs.
- Fixed ids written into the source come first; grow the existing parts.js into a screen kit instead of a screen interpreter; a first
  "not played" report from the save before the live log.

The full draft: docs/designs/systems-before-ch1/ (to be written by egm-draft).

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
