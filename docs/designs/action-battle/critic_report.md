# Goldfish Review Report: Stage 7, Critic Review

**Target:** `/home/moralec/Work/CinderKing/docs/designs/action-battle/design_draft.md` (FeatureRange, lines 1-243)
**Reviewers:** `egm-design` (feature-spec-standard), `egm-structural` (feature-spec-standard), `egm-style` (one instance each)
**Result after merging duplicates within this stage:** 2 Blocker, 16 Major, 20 Nit
**Raw counts:** design 1 Blocker / 9 Major / 7 Nit; structural 1 / 4 / 7; style 0 / 4 / 10

Findings that two lenses raised are merged, and their raw IDs are listed together. Where the lenses proposed different severities, the higher one is kept.

The draft maps onto the standard as follows. It has Problem, Goals, Non-Goals, Architecture and Alternatives sections. It has no Risks & Mitigations section. The heading levels are sound.

## Prioritized Findings (Blockers -> Major -> Nits)

### D7-1 The anti-kiting rule can be beaten by hitting and stepping back - Severity: Blocker
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 99-104, 159-162, 167-172, 203
* **Discrepancy Description**: The hero's reach is never given, and the bold timer resets when any attack settles, including the hero's own. In the mock-up the hero reaches about 34 px and walks at 62 px/s. The Risen has reach 26 and speed 20. The hero can therefore swing from about 30 px, where the Risen cannot start a tell, and every swing resets bold. This is the brief's "hit-and-step-back" case. Speed decides the outcome, against the author's core rule.
* **Rationale & Recommendation**: Make the hero's reach a data number no greater than the foe's, enforced by the data check. Or reset bold only when the foe settles, or only while the hero is inside the foe's reach. Say whether a short swing counts. Add a C1 test: a scripted poke-and-retreat policy must face a foe strike within N seconds.

### S7-1 / D7-9 No Risks & Mitigations section - Severity: Blocker
* **Reviewer Lens:** `structural`, `design`
* **Affected Scope:** Whole range; risk is touched only at lines 35-40, 54, 224-227
* **Discrepancy Description**: The feature-spec standard requires this section. Unmitigated risks include:
  - the local model writing a real-time state machine across five steps;
  - drift between the menu battle and the arena while both exist;
  - the 4-step cap slowing game time;
  - balance drifting away from `simulate()`;
  - art cost going past $6;
  - the C5 test migration, where play-throughs may lose fights under autofight;
  - quitting or saving mid-fight;
  - reduced motion;
  - the Canvas renderer on the handheld;
  - data-shape collisions.
* **Rationale & Recommendation**: Add an H2 before Alternatives with a table: risk, effect, mitigation, owner card. Fold "The handheld" (224-227) into it.

### D7-2 "simulate() still describes the arena's odds" is asserted, not shown - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 48-50, 162-168, 214-215
* **Discrepancy Description**: `simulate()` alternates strictly, hero first. In the arena each side has its own timer, and the foe's real cycle (tell 0.75 + strike 0.24 + recover 0.85 = 1.84 s for the Risen) is longer than a 1.2 s round. The hero gets about 1.5 swings per Risen strike. "At most one per round" is a ceiling, not an equal rate. C5 compares win rates with no tolerance.
* **Rationale & Recommendation**: Define the timers exactly. Require tell + strike + recover to be no longer than the round, or state the expected bias. Give balance.mjs a threshold; the "5 points either way" at balance.mjs:144 is a precedent.

### D7-3 A failed Run costs nothing - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 177-178, 187
* **Discrepancy Description**: Today a failed Run gives the foe a free answer. In the paused B menu the 0.6 roll can be repeated at no risk until it succeeds. That breaks decision 10 ("a chance roll, as today").
* **Rationale & Recommendation**: A failed Run costs the hero one round, standing still like a drink. Test it.

### D7-4 Rolls on the same step have no order, and the hold and pause rules are incomplete - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 165-172, 177
* **Discrepancy Description**: Both rolls can fall on the same step. These are not given:
  - which side rolls first;
  - whether the second roll waits for its own hold;
  - whether a dead foe's committed strike still rolls;
  - which timers run during the hold and the B pause.
* **Rationale & Recommendation**: Hero first, as in `act()`. Queue the second roll after the first hold. A side at 0 HP does not roll. Freeze all timers during the hold and the pause. Add a C1 test with both rolls on one step.

### D7-5 The hero's and the arena's tuning numbers have no home in the data - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 74-75, 159-178, 198-205
* **Discrepancy Description**: The hero's speed, reach and round, the swing time, the hold, the bold factor, knockback, blink and the length of `enter` live in no file. Line 74 says "the data holds it" for the round, but names no file.
* **Rationale & Recommendation**: Add `hero` and `arena` blocks to the data, covered by the C4 schema. Say which round each side uses.

### D7-6 Repeatable runs depend on step-level input that is not specified - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 113-118, 181-183, 212-213
* **Discrepancy Description**: Keys arrive once per frame. At 30 fps a press lands on a different step than at 60. An edge press must be used by exactly one of the frame's steps, and input.js repeats held arrows. Looks drawn from the fight dice each frame would tie the rolls to the frame rate. The mock-up uses `Math.random` for these.
* **Rationale & Recommendation**: Autofight and the repeatability tests drive only `arenaStep(n, keys)`, with frames suspended. An edge press goes to the first step of its frame. The screen never draws from the fight dice. Random foe behaviour draws only inside `step()`.

### D7-7 The level-up, won and fled lines and `view().log` disappear in the arena - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 87-89, 189-190, 195-196
* **Discrepancy Description**: The menu battle shows `level_up`, `battle.won` and `battle.fled` in its log, and tests/lib/replay-rpg.mjs reads `view().log`. The arena has no log, and gains.js has no level kind. CUJ 1 shows gains before the fade, while line 189's "as today" means after `close()`.
* **Rationale & Recommendation**: Say where these lines appear and what `view().log` holds. Make CUJ 1 and line 189 agree.

### D7-8 The handheld check is planned too early, has no pass mark, and assumes a drawing API the engine lacks - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 54, 184-186, 224-227
* **Discrepancy Description**: The "heaviest arena (a boss with particles)" exists only after C6 and C7. No measure is given. gfx/text.js keeps Canvas as the handheld fallback. gfx/draw.js has no render-to-texture.
* **Rationale & Recommendation**: Draw the floor as one picture with `engine.draw.image`, or add the gfx API to C2. Define a pass mark, for example 95th-percentile frame time at or below 16.7 ms over a scripted 60 s fight on the device's renderer. Re-check after C6 and C7.

### D7-10 The hero's own looks have no art source or budget - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 57-58, 160-162, 173-175
* **Discrepancy Description**: The hero needs swing, short-swing slash, hurt, blink and drink looks. cast.json has walk frames only, one sheet per outfit. C7's budget covers foes only.
* **Rationale & Recommendation**: State that the hero uses his walk frames plus a drawn slash arc and a tint, or budget frames for every outfit.

### S7-2 The proposed data shapes collide with files that already exist - Severity: Major
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 44, 59, 189-191, 198-208
* **Discrepancy Description**: Five collisions:
  - game.json already has `files.battle`;
  - backdrops.json is already keyed by backdrop name;
  - battle words live in battle.json `lines`, not texts.json;
  - foe pictures come from battle.json `portraits`;
  - srd/monsters.json already holds foes that are not SRD (for example `risen`).
* **Rationale & Recommendation**: Give every new key its exact place (a distinct root key; `files.arenas` and `files.foes`). State what happens to backdrops.json, `lines` and `portraits` under the arena. Correct the srd wording.

### S7-3 / Y7-8 Card order differs from the brief without a note, and cards are used before they are defined - Severity: Major
* **Reviewer Lens:** `structural`, `style`
* **Affected Scope:** Lines 56, 74, 77, 136, 155, 226, 240
* **Discrepancy Description**: The brief put the fight dice and the fixed clock in C0 and `strike()` in C1. The draft puts `strike()` and the fight dice in C0 and the clock in C2, without saying why. C0, C2, C6 and C8 appear in 1-243 without being defined, and "(a later card)" on line 56 is ambiguous.
* **Rationale & Recommendation**: Add a one-line-per-card map, or point to the table. State the change from the brief and the reason.

### S7-4 The author's 11 decisions are not mapped, and decision 9 is only partly carried - Severity: Major
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 42-71, 147-196
* **Discrepancy Description**: The draft has no decision-to-section map. Decision 9 needs the die face shown and AC hidden; neither is stated. Decision 11's "money only after approval" is absent.
* **Rationale & Recommendation**: Add a "Decisions carried" table. Add the die face and "AC is not shown" to the Drawing bullet or to the Goals.

### S7-5 / D7-12 Alternatives leave out options the brief raised - Severity: Major
* **Reviewer Lens:** `structural`, `design`
* **Affected Scope:** Lines 229-242
* **Discrepancy Description**: These options are missing:
  - the other anti-kiting choices: fast foes, a small arena, slowing the hero after a swing;
  - why both drinking remedies are used;
  - the rejected "aim at where the hero stood";
  - other routes to repeatable tests: a dt-scaled step with fight dice, or record and replay;
  - a separate foes.json against extending srd/monsters.json.
  Line 237 gives only "the author's choice" as its reason.
* **Rationale & Recommendation**: Add one row each with a concrete reason.

### Y7-1 "Reach" names both a distance and an outcome - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 33, 51, 84-87, 139, 161-166, 176, 203
* **Discrepancy Description**: "Within its reach" is a distance. "It still reaches" means the strike counts. A model can read "reaches" as a distance check made at roll time, which is the rule the design rejects.
* **Rationale & Recommendation**: Use "reach" only as the noun for range. Use "counts" for the commit outcome (rewrites for lines 51, 86, 139, 176).

### Y7-2 "Settled", "committed", "rolls" and "lands" are not tied to the round and bold timers - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 49-50, 96, 161-162, 167-168, 171-172
* **Discrepancy Description**: "Settled" is never defined. The draft does not say whether a short swing uses the round or resets bold.
* **Rationale & Recommendation**: Add a short glossary: committed, rolls, settled (= rolls), short swing (not committed, uses no round, does not reset bold). Then use only those words.

### Y7-3 "Starts from twice its reach" has two readings - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 103, 171-172
* **Discrepancy Description**: It can mean the tell triggers when the hero is within 2x reach, or that the approach starts farther away. "Bold" is used before it is explained.
* **Rationale & Recommendation**: "The foe's next tell starts when the hero is within twice its `reach`, and that strike counts."

### Y7-4 / D7-17 "A look" hides whether pure-state positions change - Severity: Major
* **Reviewer Lens:** `style`, `design`
* **Affected Scope:** Lines 64, 161, 166, 175-176, 202-204
* **Discrepancy Description**: The lunge "closes the distance", and knockback is an "8 pixel push" held in fields. A reader cannot tell whether core/arena.js moves either body. Boss data is keyed by foe id, while being a boss depends on `opts.boss`.
* **Rationale & Recommendation**: Write "drawn only: the position in the arena state does not change" for both. Say that boss data applies only when `opts.boss` is set.

### D7-11 What a drink costs and when B works are not fully defined - Severity: Nit
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 94-97, 173-174, 187
* **Discrepancy Description**: It is not said whether drinking resets the round, or whether B opens during the hold, a swing or `enter`.
* **Rationale & Recommendation**: The drink sets the round as if the hero attacked at drink start. List the states in which B is ignored.

### D7-13 `strike()` and the seeding analogy are described inexactly - Severity: Nit
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 48-49, 148-153
* **Discrepancy Description**: `act()` uses `damageOnce` for an ordinary hit, `damageWithCrit` only for a crit, and a minimum of 1. wander.js `seedFor` hashes and never draws from the world. Card C0 gets both right.
* **Rationale & Recommendation**: Reword both to match the code and the card.

### D7-14 Two claims about callers and tests are inaccurate - Severity: Nit
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 47, 195, 239
* **Discrepancy Description**: C3 edits hook.js. "Every play-through reads the menu" is overstated; many tests use `winBattle()`. `win()` in the arena is not specified.
* **Rationale & Recommendation**: "The `fight()` contract is unchanged; hook.js gains one action." Specify `win()` for the arena.

### D7-15 The one-time (i) popup has no owner or trigger - Severity: Nit
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 59-60
* **Discrepancy Description**: The existing (i) mechanism is the talk box's help tab (systems/talk.js). The draft does not say what shows the popup, when, or which flag records that it was seen.
* **Rationale & Recommendation**: Name the mechanism, the trigger and the flag.

### D7-16 Keys still held when the fight opens are not handled - Severity: Nit
* **Reviewer Lens:** `design`
* **Affected Scope:** Line 187
* **Discrepancy Description**: An arrow or B held from walking could move the hero or open the menu at once. input.js repeats held keys.
* **Rationale & Recommendation**: Ignore input until `enter` ends. Treat A and B as edge presses only.

### S7-6 Open Questions sits mid-document - Severity: Nit
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 72-77
* **Discrepancy Description**: The section comes before the design it questions, and it refers to an undefined "C2".
* **Rationale & Recommendation**: Move it after Alternatives. Give each question an owner and a card.

### S7-7 The CUJs miss outcomes - Severity: Nit
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 79-118
* **Discrepancy Description**: No CUJ covers `'fled'` (Run succeeding or failing) or the short swing (brief point 12).
* **Rationale & Recommendation**: Add a Run CUJ. Fold the short swing into CUJ 1.

### S7-8 The diagram does not match the text - Severity: Nit
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 128-144
* **Discrepancy Description**: The fence has no language tag. The menu branch has no edge to `strike()`. The fight-dice seeding is drawn under battle-rules.js, while piece 5 puts it in systems/battle.js.
* **Rationale & Recommendation**: Tag the fence `text`, add the edge, and move the seeding label.

### S7-9 / Y7-6 Overloaded names: strike, tell and round - Severity: Nit
* **Reviewer Lens:** `structural`, `style`
* **Affected Scope:** Lines 49, 74, 95, 158, 163-170, 203
* **Discrepancy Description**: `strike` names a function, a state and a field. `tell` names a state, an event and a field. `round` names a field, `newFight`'s counter, "round clock" and "round timer".
* **Rationale & Recommendation**: Give each a distinct name (for example state `lunge`, fields `tell_s`, `strike_s`, `round_s`), or add a glossary. Say where the hero's round lives.

### S7-10 Header status and link style are inconsistent - Severity: Nit
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 3-7, 18
* **Discrepancy Description**: The header says "Draft", while the record says in-review with sections approved. The mock-up link is a bare URL.
* **Rationale & Recommendation**: Align the status with the record. Use `[mock-up](...)`.

### S7-11 The `fight()` signature is written two ways - Severity: Nit
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 21, 46
* **Discrepancy Description**: Line 21 has `fight(foe, opts)`; line 46 has `fight(foeId, {boss, as, backdrop, id})`.
* **Rationale & Recommendation**: Use the line 46 form in both places.

### S7-12 "The data check" is never pinned to a file - Severity: Nit
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 58, 207
* **Discrepancy Description**: No file is named. The table's `tests/data-check.mjs` does not exist.
* **Rationale & Recommendation**: Name the real file (`engine/test/data-check.mjs`; see Stage 9).

### Y7-5 "A attacks" reads as the article "a" - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 16, 161, 187
* **Discrepancy Description**: At the start of a sentence, "A attacks" reads as a broken sentence before it reads as a button name.
* **Rationale & Recommendation**: Write "The A button swings" or "Pressing A starts a swing".

### Y7-7 Many names for the two dice streams - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 35, 53, 115-117, 143, 152-154
* **Discrepancy Description**: "One dice stream", "the world's dice", "world dice", "the game's dice", `engine.rng`, "the fight dice" and "fight's own dice" are mixed.
* **Rationale & Recommendation**: Name them once as "the world dice (`engine.rng`)" and "the fight dice", and keep to those names.

### Y7-9 A casual quote and a value judgement in the problem statement - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 27-29
* **Discrepancy Description**: "The least lively part" is a judgement, and "Omg this is so much fun" is casual wording in an engineering document.
* **Rationale & Recommendation**: State the problem as fact ("the only part without movement"). Paraphrase the approval.

### Y7-10 "Adds the frame's time to a store" - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Line 181
* **Discrepancy Description**: "A store" could mean a data store or saved state.
* **Rationale & Recommendation**: Write "a running total ... keeping the remainder".

### Y7-11 Hedged numbers where exact ones are needed - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 57, 102
* **Discrepancy Description**: "About 12 to 14" stacks two hedges. In CUJ 3, "about 4 seconds" is vaguer than the 4 s on line 171, and CUJs feed tests.
* **Rationale & Recommendation**: Give the exact foe list or count. Write "4 s (the Risen's `bold` value)".

### Y7-12 A metaphor where the contract should be stated - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Line 126
* **Discrepancy Description**: "The outside of `fight()` does not move" is a figure of speech for an interface promise.
* **Rationale & Recommendation**: Write "`fight()` keeps its arguments and return values".

### Y7-13 The order of events in CUJ 2 differs from the rule - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 95-96 against line 174
* **Discrepancy Description**: The CUJ suggests the heal comes at the end of the drink. Line 174 applies it at the start.
* **Rationale & Recommendation**: "Rowan heals at once, then stands drinking for one round."

### Y7-14 Undefined references in the closing sections - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 59, 232, 238
* **Discrepancy Description**: "Option 3" points to a list not in this document. "(i) popup" is not explained. "Positions in two directions" is unclear. Also noted: "draught" and "potion" name the same item, and "golden tests" is jargon.
* **Rationale & Recommendation**: Write "option 3 in the concepts brief", "info popup marked (i)" and "x and y positions". Pick one word for the potion.
