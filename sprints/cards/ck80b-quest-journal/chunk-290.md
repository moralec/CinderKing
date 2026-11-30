# Step 290: the journal's pages

Feature: **journal** (a new file, about 40 lines, and a copy)

**The change** (card CK-80: "The summary changes with each step of the quest ... Each step carries its journal line in the data"; card
CK-84: "the chapter in the journal"). Nothing on screen yet: this step loads the journal's pages and says which to show. The data is
ready: `plans/ck80b-quest-journal/assets/journal.json` has `chapters` (the prologue's cover with Orwyn's quest `lost-things`, then `ch1`..
`ch8` with the eight main quests) and `quests[id]` = the pages of a quest, page n after n of its steps are done (the last: the quest done).

- **The chapter** (`Journal.chapter()`): the last chapter whose quest is begun (`Tales.stage > 0`); when that quest is done, the next
  chapter; when none is begun, the first (the prologue). It gives `{ cover, quest, label, title }` (label and title from
  `Cover.get(cover)`: `PROLOGUE` / `A Small Place`, `CHAPTER 1` / `The Restless Crypt` ...).
- **The quests** (`Journal.list()`): the chapter's quest first, then every other quest begun and not done, then every quest done, each
  group in the order of `Tales.all()`.
- **The page** (`Journal.text(q)`): `quests[q.id][min(stage, last)]`; a quest with no pages: the `log` of its current step (or its
  `summary`).

**Files.** `js/journal.js` (new), `index.html` (its tag just before the tag of `js/title.js`), `data/journal.json` (the copy):

```
cp plans/ck80b-quest-journal/assets/journal.json data/journal.json
```

**Do.** `js/journal.js`, exactly this shape:

```
const Journal = { data: null };

Journal.quest = id => Tales.all().find(q => q.id === id) || null;

Journal.chapter = function () {
  const ch = (Journal.data && Journal.data.chapters || []).filter(c => Journal.quest(c.quest));
  if (!ch.length) {
    const q = DB.world.quests.main.find(m => Tales.status(m) !== 'done') || DB.world.quests.main[DB.world.quests.main.length - 1];
    return { cover: null, quest: q, label: 'CHAPTER ' + q.chapter, title: q.name };
  }
  let k = 0;
  for (let j = 0; j < ch.length; j++) if (Tales.stage(Journal.quest(ch[j].quest)) > 0) k = j;
  if (Tales.status(Journal.quest(ch[k].quest)) === 'done' && k + 1 < ch.length) k++;
  const q = Journal.quest(ch[k].quest), c = Cover.get(ch[k].cover);
  return { cover: ch[k].cover, quest: q, label: c ? c.label : 'CHAPTER ' + (q.chapter || ''), title: c ? c.title : q.name };
};

Journal.list = function () {
  const cur = Journal.chapter().quest;
  const active = Tales.all().filter(q => q !== cur && Tales.stage(q) > 0 && Tales.status(q) !== 'done');
  const done = Tales.all().filter(q => q !== cur && Tales.status(q) === 'done');
  return [cur, ...active, ...done];
};

Journal.text = function (q) {
  const pages = Journal.data && Journal.data.quests && Journal.data.quests[q.id];
  if (!pages || !pages.length) { const s = q.steps[Tales.stage(q)]; return (s && s.log) || q.summary || ''; }
  return pages[Math.min(Tales.stage(q), pages.length - 1)];
};

wrap(BootScene.prototype, 'preload', old => function () {
  old.call(this);
  this.load.json('journal', 'data/journal.json');
});

UI_BUILD.push(ui => { Journal.data = ui.cache.json.get('journal') || null; });
```

**Contract.** A new game: chapter `prologue`, list `['lost-things']`, its page 0. Orwyn's quest done: chapter `ch1` (`CHAPTER 1`, `The
Restless Crypt`), list `['the-restless-crypt', 'lost-things']`. Chapter 1 at step 2, the rats begun, the shepherd done: list
`['the-restless-crypt', 'cellar-rats', 'the-missing-shepherd', 'lost-things']`, pages 2, 1, 3, 5. Chapter 1 done: chapter `ch2`, its page
0, chapter 1 among the done. Chapter 1 begun before Orwyn's quest: chapter `ch1`, list `['the-restless-crypt']`.

**Traps.**
1. The first main quest keeps its stage in `G.quest.stage`: always ask `Tales.stage(q)`, never `G.quests[q.id]`.
2. `Journal.data` is read in `UI_BUILD` from the cache (`ui.cache.json.get('journal')`), after the boot scene loaded it.
3. Keep the menu's Quest page as it is (js/pages.js, js/menupage.js): this step draws nothing. Since CK77 the cursor on Quest shows
   only the bottom box's line; **A on Quest opens the menu's page** (js/menupage.js: `MenuPage.on = 'Quest'`, `QUESTS` and the main
   quest's line). After this step A on Quest must still do exactly that.

**Acceptance test.** `node plans/ck80b-quest-journal/tests/chunk-290.mjs` (about 3 min): the copy, then the chapter, the list and the
pages through a game (the suite's `T.hookPlay` plays the steps); then A on Quest in the Start menu still opens its page (`QUESTS`); then the suite's `ui.menu.pages`, `data.quests` and the core.
