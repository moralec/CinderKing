---
design: script-compiler
status: approved
review: docs/designs/script-compiler/review-1.md
approved-by: operator
approved-on: 2026-11-26
approval-quote: Approved on both. Let's do a test of powerboat somehow before committing
opened-on: 2026-11-26
needs-design-because: 1. a new module (tools/story/), and 2. a data shape others read (story sheets, the world/journal patches and expect.json that cards are made from)
---

# The script compiler: an approved scene in, game data out

Draft: docs/designs/script-compiler/DESIGN.md (draft 2, after review 1). The game agent writes one story sheet (JSON) per chapter, split by
scene, from the approved script; `tools/story/compile.py <chapter> --build <build> --out <dir>` checks every string is a quote of the
chapter script, a kept build string or declared new text, that every speech/narration span of the script is placed (quoted, generated,
deferred or omitted), conditions against a fixed vocabulary + flag registry, ids and capabilities against the build, every page against the
build's own box measure; it orders/merges talks across scenes (later scene first; untagged build entries kept), and writes line-level data
edits, expect.json, a readable play report and a needs-code list. Engine-neutral sheet; one emitter per engine. Written by Claude/cloud
agents, never by the local model. Proof: Scenes 0-3 must reproduce CK-148's data byte for byte on the CK96A build; trial: Scenes 4-7.

## Review findings

| # | Finding | Outcome | Note |
|---|---|---|---|
| 1 | Marked lines not findable by markup (labels, titles, wraps, notes) | fixed | Script read only as quotable text (markup stripped, wraps joined, trailing notes dropped); speakers from the build's names; reserved labels; titles list (D2) |
| 2 | Lines reused across scenes break scene-scoped quoting | fixed | Quotes resolve against the whole chapter; the report names the scene (D2) |
| 3 | Strings in no script (log, item text, journal phrasing, e.g.-lines) | fixed | Three string classes: quote, kept, new (new listed for the author) (D2) |
| 4 | Lines split between data and code (counter, found_all) | fixed | `generated` parts count for coverage (D2) |
| 5 | Scenes 4-7 not expressible (objects, items, quest-giving, places, locks, encounters, new ids) | fixed | Sections things, items, gives_quest, place, new, locks, events (sheet table) |
| 6 | No rule for combining one person's talks across scenes; build-owned entries | fixed | Per-chapter compile; later scene first; tagged entries replaced, untagged kept after (D4) |
| 7 | Condition list incomplete; flag typos pass; build support unknown | fixed | Fixed vocabulary incl. stage:q:n; story/flags.json registry; capability check (D3, D6) |
| 8 | Box measure wrong/under-specified; scratch path | fixed | Formula written from the build's js/talkbox.js; face-drop is a warning; worst-case replies; golden test (D5) |
| 9 | Regression target undefined | fixed | Byte-for-byte equal to CK-148 chunks 373-375 applied to CK96A; carried fields listed (D9) |
| 10 | No deferred outcome | fixed | `defer` with card (sheet table) |
| 11 | Placeholder father's name would ship | fixed | `[[OPEN: ...]]` mark = hold; compile stops (script section) |
| 12 | Same line in two scenes | fixed | One line, owner = first scene |
| 13 | Example errors (slug, version, journal repeats, omit) | fixed | Example rewritten; "sheet": 2; journal ranges and "" |
| 14 | Conversation-only terms; which build; talk schema versions | fixed | "Words used here" section; --build named per proof; emitter reads the schema (D7, D9) |
| 15 | Missing: who checks `when` logic | fixed | expect.json rendered as a readable play in report.md + card tests (D10) |
| 16 | Missing: registry of what the build can do | fixed | capabilities.json per emitter with detectors (D6) |
| 17 | Missing: emitter handling of world.json layout, new items/people | fixed | D7 + `items`, `people.new` sections |
| 18 | Missing: error and report examples | fixed | D12 |
| 19 | Missing: revisions of an approved script | fixed | D11 (diff against the last compile) |
