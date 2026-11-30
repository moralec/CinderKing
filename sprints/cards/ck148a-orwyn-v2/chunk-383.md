# Step 383: Orwyn talks like everyone, and the things before he speaks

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
    if (w) { say(w.map(l => npc.name + ': ' + l)); return; }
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

**Acceptance test.** `node plans/ck148a-orwyn-v2/tests/chunk-383.mjs` (3 to 6 min). Syntax first: `timeout 20 node --check js/treasures.js`.
