# Step 863: systems/talk.js, say's (i) help tab

Change `systems/talk.js` only. Touch no other file.

The author (28 Nov) approved a help tab: what to press is never in Rowan's words; it sits on a dark tab with a gold (i) above his
talk box, and the same A closes both. Its layout is already in `data/layouts.json` as `talk.help` (read it as `layout.help`; `layout`
is the `engine.content.layouts.talk` the file already holds).

`say(pages, who, mood, opts)` takes a new option `opts.help`: a list of rows (strings). Do exactly this:

1. In `say`, after `const skip = !!opts.skip;`, add:

```js
    const help = opts.help || null;
    if (help) for (const r of help) if (String(r).length > layout.help.cols) throw new Error('help row too long: "' + r + '"');
```

2. Give `drawPage` a fifth parameter `help = null` (`async function drawPage(page, who, mood, replies = [], help = null)`), and in
   `say`'s loop call `await drawPage(page, who, mood, [], help);` (choose keeps calling it without help).

3. In `drawPage`, right after the two `engine.draw.box('box', ...)` calls that draw the box's edge, add `if (help) drawHelp(help, top);`

4. Add this function inside `createTalk`, above `drawPage`:

```js
  /** The (i) help tab above the box (layouts talk.help): a dark tab, a gold disc with its letter, the rows. */
  function drawHelp(rows, boxTop) {
    const H = layout.help;
    const h = 2 * H.pad + rows.length * H.row - 3;
    const top = boxTop - 1 - H.gap - h;
    handles.push(engine.draw.box('box', H.x, top, H.w, h, { fill: hex(H.fill), edge: hex(H.edge), alpha: H.alpha, radius: H.radius }));
    const B = H.badge, bx = H.x + B.x, by = top + Math.floor((h - B.size) / 2);
    handles.push(engine.draw.box('box', bx, by, B.size, B.size, { fill: hex(B.fill), edge: hex(B.edge), radius: B.size / 2 }));
    handles.push(engine.text.write('box', bx + 2, by + 2, B.text, { ink: hex(B.ink) }));
    rows.forEach((r, i) => handles.push(engine.text.write('box', H.x + H.text_x, top + H.pad + i * H.row, r, { ink: hex(H.ink) })));
  }
```

Everything the tab draws goes into `handles`, so the box's existing clean-up removes it with the page. Nothing else changes.

## Test

`node plans/v2-help-tab/tests/step-863.mjs` (from the build folder; real game in headless Chromium). Exit 0 = pass.
