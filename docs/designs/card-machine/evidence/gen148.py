# gen148.py: card CK148A's pages, chunks.json, sprint.json and assets/expected.json, from the reference build b4 (scratch)
import json, os, re, sys
S = os.environ.get('GEN148_SCRATCH', os.getcwd())  # the session scratchpad it ran from (b4, ck148-data.py)
B = S + '/b4'; W = os.path.expanduser('~/Work/localAI/bench/coding-semi/runs/CK96A/qwen3635ba3b/work')
C = os.path.expanduser('~/Work/CinderKing/sprints/cards/ck148a-orwyn-v2'); F = 'ck148a-orwyn-v2'
sys.path.insert(0, S); import importlib.util
spec = importlib.util.spec_from_file_location('d', S + '/ck148-data.py'); D = importlib.util.module_from_spec(spec); sys.argv = ['x', B]; spec.loader.exec_module(D)
os.makedirs(C + '/tests', exist_ok=True); os.makedirs(C + '/assets', exist_ok=True)
json.dump({'lost': D.LOST, 'draught': D.DRAUGHT, 'orwyn': D.ORWYN, 'pella': D.PELLA, 'maren_after': D.MAREN_AFTER, 'mabel_hint': D.MABEL_HINT, 'journal': D.JOURNAL},
          open(C + '/assets/expected.json', 'w'), indent=1, ensure_ascii=False)
L = open(B + '/data/world.json').read().split('\n')
i = next(k for k, l in enumerate(L) if l.startswith('   {"id": "lost-things"')); e = next(k for k in range(i, len(L)) if L[k].startswith('    ], "reward"'))
LOST_BLOCK = '\n'.join(L[i:e + 1])
DRAUGHT_LINE = next(l for l in L if l.startswith('   {"id": "moonpetal-draught"'))
line = lambda idn: next(l for l in L if l.startswith('   {"id": "%s"' % idn))
JL = open(B + '/data/journal.json').read().split('\n'); ji = next(k for k, l in enumerate(JL) if l.startswith('  "lost-things": ['))
J_BLOCK = '\n'.join(JL[ji:ji + 8])
tb = open(B + '/js/talkbox.js').read()
TALKS = tb[tb.index('// a person may have several talks'):tb.index('// a long page:')].rstrip('\n')
LONG = tb[tb.index('// a long page:'):].rstrip('\n')
cl = open(B + '/js/closed.js').read().split('\n'); CLOSED = '\n'.join(l for l in cl if l.startswith('    const a = /^active') or l.startswith('    const s = /^stage'))
jr = open(B + '/js/journal.js').read().split('\n'); JOURN = '\n'.join(l for l in jr if l.startswith('  const now = q.steps') or l.startswith("  return [pages[Math.min"))
T = lambda n, f: f"**Acceptance test.** `node plans/{F}/tests/chunk-{n}.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check {f}`.\n"
TJ = lambda n, f: f"**Acceptance test.** `node plans/{F}/tests/chunk-{n}.mjs` (about 3 min). JSON first: `python3 -c \"import json; json.load(open('{f}'))\"`.\n"
fence = lambda s: '```\n' + s + '\n```'
P = {}
P[373] = f"""# Step 373: Orwyn's mission, word for word (the data)

Feature: **story** (a data edit)

**The change.** Scenes 1-3 of the approved Prologue script (story/PROLOGUE-SCRIPT.md): Orwyn's four opening lines, the find texts ("Orwyn's
oak shield, half in the reeds." ...), "That is all three.", the line the things say before Orwyn has spoken (`"before"`), a journal line for
each find (`"journal"`), his four lines when Rowan brings them back, and one line for what Rowan receives (`"received"`): the Brass Key and
a Moonpetal Draught (a new quest item). The old `"wait"` line goes (Orwyn's talk replaces it, step 374).

**Files.** `data/world.json` only.

**Do.**
1. The quest `lost-things` is 7 lines (about line 336): from the line starting `   {{"id": "lost-things"` to its line starting
   `    ], "reward"`. **Replace those 7 lines** by exactly these 7:

{fence(LOST_BLOCK)}

2. The quest item `{{"id": "brass-key", ...}}` (about line 185) is the last of its list. Add a comma at the end of its line and, on a new line
   just after it, add:

{fence(DRAUGHT_LINE)}

Word for word; keep the layout; change nothing else.

**Contract.** `lost-things` has `before`, `found_all` "That is all three.", no `wait`, the four Scene 1 lines, the three find texts with their
journal lines, the last step gives `brass-key` and `moonpetal-draught` with `received`; the item `moonpetal-draught` "Moonpetal Draught" exists.

{TJ(373, 'data/world.json')}"""
P[374] = f"""# Step 374: what Orwyn, Pella, Maren and Mabel say during and after the mission (the data)

Feature: **story** (a data edit)

**The change.** The script's lines that change with the mission. A person's `"talk"` may now be a **list**: the first whose `"when"` is
reached is used (no `"when"`: the usual one); a reply may have its own `"when"`. A person's `"after"` entries may use `"when"` instead of
`"done"`. The flags: `done:<quest>`, `active:<quest>`, `stage:<quest>:<a>-<b>` (step 376 teaches them to the game).
- Orwyn: during the mission "How are you getting on, lad?" with his replies (where, father, Hollis's dragon once heard, keep looking);
  after it "Go on, lad. The chest won't open itself." (father, going).
- Pella: a fourth reply "Seen anything of Orwyn's?" (a hint while things are missing; "Found them all? ..." once all three are found);
  after the mission her greeting "A key? To what? ...".
- Elder Maren: her hint while things are missing; after the mission "Your father's key? Well. Well, well."
- Mabel Fenn: her hint while things are missing.

**Files.** `data/world.json` only.

**Do.** **Replace the whole line** of each of these four people (each person is one line) by the line given, keeping the comma at its end:

Orwyn (`   {{"id": "orwyn", ...`):

{fence(line('orwyn'))}

Pella (`   {{"id": "pella-thrushcombe", ...`):

{fence(line('pella-thrushcombe'))}

Elder Maren (`   {{"id": "elder-maren", ...`):

{fence(line('elder-maren'))}

Mabel Fenn (`   {{"id": "mabel-fenn", ...`):

{fence(line('mabel-fenn'))}

**Contract.** The four lines are as above, word for word; nothing else in the file changes.

{TJ(374, 'data/world.json')}"""
P[375] = f"""# Step 375: the journal of Orwyn's mission (the data)

Feature: **story** (a data edit)

**The change.** The journal stays **empty** until Orwyn has spoken (the author: "the journal should stay empty"), then tells the mission in
Rowan's words from the script. The find lines are added by step 381.

**Files.** `data/journal.json` only.

**Do.** Replace the block `  "lost-things": [` ... `  ]` (8 lines, about line 211) by:

{fence(J_BLOCK)}

**Contract.** `quests["lost-things"]` is the 6 pages above; nothing else changes.

{TJ(375, 'data/journal.json')}"""
P[376] = f"""# Step 376: two more story flags: "active:<quest>" and "stage:<quest>:<a>-<b>"

Feature: **story** (code)

**The change.** `Closed.reached(flag)` knows `chapter-N`, `done:<quest>` and plain flags. The talks of step 374 also need:
`active:<quest>` (the quest has begun and is not done) and `stage:<quest>:<a>-<b>` (the quest is active and its stage is from a to b;
`stage:<quest>:<n>` is exactly n).

**File.** `js/closed.js` only.

**Do.** In `Closed.reached(flag)`, **just after** the line that starts `    const d = /^done:(.+)$/`, add these two lines:

{fence(CLOSED)}

**Contract.** A new game: `active:lost-things` false. After Orwyn's first talk (stage 1): `active:lost-things`, `stage:lost-things:1-3`
true, `stage:lost-things:4` false. With all three found (stage 4): `stage:lost-things:4` true, `stage:lost-things:1-3` false. Done:
`active:...` and `stage:...` false, `done:lost-things` true.

{T(376, 'js/closed.js')}"""
P[377] = f"""# Step 377: a person's lines can follow any story flag

Feature: **story** (code)

**The change.** `FolkLines.lines(npc)` picks the first `after` entry whose quest is done. An entry may now have `"when"` (any flag of
`Closed.reached`) instead of `"done"`: Elder Maren's hint while Orwyn's things are missing (step 374).

**File.** `js/folklines.js` only.

**Do.** Replace the line

```
      if (FolkLines.done(entry.done)) {{
```

by

```
      if (entry.when ? Closed.reached(entry.when) : FolkLines.done(entry.done)) {{
```

**Contract.** During Orwyn's mission A on Elder Maren: "Brindlemere has stood by its pond for three hundred years." then "Something big
and round went rolling past my door in the night. Down towards the water, I think." Entries with `"done"` work as before.

{T(377, 'js/folklines.js')}"""
P[378] = f"""# Step 378: a person can have several talks, and replies that show only at times

Feature: **talk** (one file)

**The change.** `Talk.which(npc)`: the first of the person's talks (a list, or one) whose `"when"` is reached; `Talk.tree(npc, t)` offers only
the replies whose `"when"` is reached; a "leave" reply with no pages just ends the talk. A quest's "wait" lines still come first.

**File.** `js/talkbox.js` only.

**Provides (exact names).** `Talk.which`.

**Do.**
1. Replace the line

```
TALK.splice(TALK.indexOf(FolkLines.talk), 0, npc => !!npc.talk && !FolkLines.wait(npc) && Talk.tree(npc))
```

by

```
TALK.splice(TALK.indexOf(FolkLines.talk), 0, npc => Talk.tree(npc))
```

2. Add this block at the **end** of `js/talkbox.js`:

{fence(TALKS)}

**Contract.** In the Prologue Pella offers three replies; during Orwyn's mission four ("Seen anything of Orwyn's?" answers with the hint);
once all three are found that reply answers "Found them all? Go on then, he's waiting."; after the mission her greeting is "A key? To
what? ...Go on, then, don't keep a girl guessing."

{T(378, 'js/talkbox.js')}"""
P[379] = f"""# Step 379: a long page fits the screen

Feature: **talk** (one file)

**The change.** A long answer with four replies made the box taller than the view (it began above the top of the screen). The rows beside
the face stay narrow, but once the words are below the face they use the whole width of the box; a page that still does not fit is drawn
without the face.

**File.** `js/talkbox.js` only.

**Do.** Add this block at the **end** of `js/talkbox.js` (it replaces `Talk.rows` and `Talk.draw` with longer versions):

{fence(LONG)}

**Contract.** During Orwyn's mission Pella's answer about the rats with four replies: her face shows, the box starts at y >= 2, nothing is
off the screen, the rows below her face start at x 12 and do not overlap it.

{T(379, 'js/talkbox.js')}"""
P[380] = f"""# Step 380: the counter in words

Feature: **story** (one line)

**The change.** After a find the game says "2 more to find."; the script says "Two more to find." / "One more to find.".

**File.** `js/fetchgroup.js` only.

**Do.** Replace the line

```
    pages.push(left + ' more to find.');
```

by

```
    pages.push((['', 'One', 'Two', 'Three', 'Four', 'Five'][left] || left) + ' more to find.');
```

**Contract.** The first thing found says "Two more to find.", the second "One more to find.", the third the quest's "That is all three.".

{T(380, 'js/fetchgroup.js')}"""
P[381] = f"""# Step 381: each find adds a line to the journal

Feature: **story** (one file)

**The change.** While the things are being found, the journal page of the quest ends with the `"journal"` line of each thing found so far,
in the order found ("I found the draught. I found the shield.").

**File.** `js/journal.js` only.

**Do.** In `Journal.text`, replace its last line

```
  return pages[Math.min(Tales.stage(q), pages.length - 1)];
```

by these two lines:

{fence(JOURN)}

**Contract.** After Orwyn's first talk the journal reads the Scene 1 page; after finding the draught then the shield it adds "I found the
draught. I found the shield."; once all three are found it reads "I have all three of Orwyn's things. He is waiting by the pond.".

{T(381, 'js/journal.js')}"""
P[382] = f"""# Step 382: what Rowan receives, in one line; no "0 gp"

Feature: **story** (one file)

**The change.** The script: "Rowan received the Brass Key and a Moonpetal Draught." (25 XP as today; no "0 gp" line). A step with
`"received"` says that line instead of one "You got: ..." per thing; the quest-complete line leaves out the gold when there is none.

**File.** `js/questfinish.js` only.

**Do.**
1. Replace the two lines

```
  // "You got: <name>." for each gift
  if (step.gives) {{
```

by

```
  // "You got: <name>." for each gift, or the step's own line ("Rowan received ...")
  if (step.received) pages.push(step.received);
  else if (step.gives) {{
```

2. Replace the line

```
    pages.push('Quest complete: ' + q.name + '. ' + (reward.xp || 0) + ' XP, ' + (reward.gold || 0) + ' gp.');
```

by

```
    pages.push('Quest complete: ' + q.name + '. ' + (reward.xp || 0) + ' XP' + (reward.gold ? ', ' + reward.gold + ' gp' : '') + '.');
```

**Contract.** Bringing the three things back: Orwyn's four lines, "Rowan received the Brass Key and a Moonpetal Draught.", "Quest complete:
Lost Things. 25 XP."; the bag holds the Brass Key and the Moonpetal Draught. Quests with gold still say "..., N gp.".

{T(382, 'js/questfinish.js')}"""
P[383] = f"""# Step 383: Orwyn talks like everyone, and the things before he speaks

Feature: **story** (one file)

**The change.** Two old rules in `js/treasures.js` stand in the script's way: (1) A on Orwyn runs only his quest, then his old round-1 pages
("Welcome to Brindlemere! I am Orwyn ..."), so his talks (step 374) never show; he must go through the same talk list as everyone
(`TALK`). (2) A thing of a quest before its turn says "...: not yet." with a hint; before the quest has begun the script says "Someone's
things. Orwyn will know whose." (the quest's `"before"`).

**File.** `js/treasures.js` only.

**Do.**
1. Replace the three lines

```
    if (Tales.talk(npc)) return;
    const w = FolkLines.wait(npc);
    if (w) {{ say(w.map(l => npc.name + ': ' + l)); return; }}
```

by

```
    if (TALK.some(f => f(npc))) return;   // card CK-148: Orwyn talks like everyone (his quest, his talks, his lines)
```

2. Replace the line

```
  say([(step.name || step.as) + ': not yet.' + (cur && cur.log ? ' ' + cur.log : '')]);
```

by

```
  say([q.before && Tales.stage(q) === 0 ? q.before : (step.name || step.as) + ': not yet.' + (cur && cur.log ? ' ' + cur.log : '')]);
```

**Contract.** A new game, A on the oak shield: "Someone's things. Orwyn will know whose." During the mission A on Orwyn: "How are you
getting on, lad?" with his replies; "Any idea where they went?" answers in two pages. After the mission: "Go on, lad. The chest won't open
itself." and "Tell me about my father" adds "He packed that chest the night before he left. Wouldn't tell me what was in it."

{T(383, 'js/treasures.js')}"""
titles = {373: "data/world.json: Orwyn's mission word for word (Scenes 1-3): his lines, the find texts, \"before\", the journal lines, \"received\"; the Moonpetal Draught item",
374: "data/world.json: what Orwyn, Pella, Maren and Mabel say during and after the mission (talk lists with \"when\", hints, after-lines)",
375: "data/journal.json: the journal of Orwyn's mission (empty until he speaks; Scenes 1-3 pages)",
376: "js/closed.js: story flags \"active:<quest>\" and \"stage:<quest>:<a>-<b>\"",
377: "js/folklines.js: a person's \"after\" lines can follow any story flag (\"when\")",
378: "js/talkbox.js: several talks per person (Talk.which) and replies that show only at times",
379: "js/talkbox.js: a long page fits the screen (full width below the face; no face if it still does not fit)",
380: "js/fetchgroup.js: the counter in words (\"Two more to find.\")",
381: "js/journal.js: each find adds its line to the journal",
382: "js/questfinish.js: one \"received\" line instead of \"You got\" lines; no \"0 gp\"",
383: "js/treasures.js: Orwyn talks through the talk list; a thing before the quest says the quest's \"before\" line"}
touch = {373: ['data/world.json'], 374: ['data/world.json'], 375: ['data/journal.json'], 376: ['js/closed.js'], 377: ['js/folklines.js'], 378: ['js/talkbox.js'],
         379: ['js/talkbox.js'], 380: ['js/fetchgroup.js'], 381: ['js/journal.js'], 382: ['js/questfinish.js'], 383: ['js/treasures.js']}
feat = {n: ('talk' if n in (378, 379) else 'story') for n in P}
out = []
for n, txt in P.items():
    open(f'{C}/chunk-{n}.md', 'w').write(txt)
    d = {'id': f'chunk-{n}', 'file': f'chunk-{n}.md', 'feature': feat[n], 'integration': False, 'title': titles[n], 'touches': touch[n], 'test': f'node plans/{F}/tests/chunk-{n}.mjs'}
    if n == 378: d['provides'] = ['Talk.which']
    out.append(d)
open(C + '/chunks.json', 'w').write('[\n' + ',\n'.join(' ' + json.dumps(x, ensure_ascii=False) for x in out) + '\n]\n')
open(C + '/sprint.json', 'w').write(json.dumps({'round': 'CK148A', 'theme': 'story', 'steps': list(P)}) + '\n')
print('pages', len(P))
