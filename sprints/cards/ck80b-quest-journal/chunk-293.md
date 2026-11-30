# Step 293: the chapter's picture in the band

Feature: **journal** (a new file, about 15 lines)

**The change** (card CK-84: "The journal shows the chapter as a strip over the main quest's page (the scene and the title)"). On the
chapter's page the band shows, at its left, the chapter's painted cover (the texture `'cover-' + Journal.chapter().cover`, loaded by
js/cover.js) at a quarter of its size, cut to a strip: origin 0, 0 at 12, 44, scale 0.25, crop 0, 48, 256, 104, so the picture fills 12..76
x 56..82, beside the label and the title (they start at x 84). Not on another quest's page.

**Files.** `js/journalstrip.js` (new), `index.html` (its tag just before the tag of `js/title.js`, after `js/journalfaces.js`).

**Do.** `js/journalstrip.js`, exactly this shape:

```
wrap(JournalPage, 'draw', old => () => {
  old();
  const t = JournalPage.t;
  if (!t.scene || !JournalPage.on) return;
  const list = Journal.list(), ch = Journal.chapter(), key = ch.cover && 'cover-' + ch.cover;
  const show = list[JournalPage.i] === ch.quest && key && window.game.textures.exists(key);
  t.scene.setVisible(!!show);
  if (show) t.scene.setTexture(key).setScale(0.25).setCrop(0, 48, 256, 104).setPosition(12, 44);
});

UI_BUILD.push(function (ui) {
  const t = JournalPage.t;
  t.scene = ui.add.image(12, 44, 'cover-prologue').setOrigin(0, 0).setVisible(false);
  JournalPage.box.addAt(t.scene, 2);
});
```

**Contract.** `JournalPage.t.scene`: a new game `cover-prologue`; Orwyn's quest done `cover-ch1`; on a side quest's page no cover; chapter 1
done `cover-ch2`. Nothing of the picture above row 56 or below row 82.

**Traps.**
1. `addAt(image, 2)`: over the band (the journal's box holds the paper, then the band), under the words.
2. Check `window.game.textures.exists(key)`: a chapter without a cover shows the band without a picture.

**Acceptance test.** `node plans/ck80b-quest-journal/tests/chunk-293.mjs` (about 3 min): the cover of the prologue, of chapter 1 and 2,
none on a side quest, the crop (read from the screen); then the suite's `ui.menu.pages` (must pass), `ui.layout.quest`, `ui.intro` and
the core.
