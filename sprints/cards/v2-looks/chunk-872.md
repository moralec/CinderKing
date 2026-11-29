# Step 872: systems/talk.js, Rowan's face on the right and the game-message box

Change `systems/talk.js` only, in `drawPage`. `data/layouts.json` `talk` already has two new entries:
`hero_face: {x}` and `game: {fill, edge, alpha, ink, mark}`.

1. **Rowan's face on the right.** When the speaker is the hero (`who === cast.hero.id`) and the page has a face (`fit.face`):
   - the face (its 1 px frame, its dark square and the image) is drawn at `fx = layout.hero_face.x` instead of `layout.face.x`
     (same `fy`);
   - the rows that sit beside the face start at `layout.wide_x` instead of `layout.text_x` (rows under the face are unchanged).
   Everyone else is unchanged (face on the left, rows at `text_x`).

2. **The game-message box.** A page with no speaker (a `{text}` page, or no `who`) is drawn as the game look instead of the cream box:
   - the two boxes of the edge (same positions and sizes as now) use `{ fill: hex(G.fill), edge: hex(G.edge), alpha: G.alpha,
     radius: layout.box.radius }` (`G = layout.game`);
   - the text is `G.ink`, except the words between `[` and `]`, which are `G.mark`. The brackets themselves are never drawn.
     Each row is written as pieces: one `engine.text.write` per run of the same colour, each piece at the x where its first letter
     falls when the brackets are left out (8 px a letter: `engine.text.width`). A `[` opened in one row and closed in a later one
     colours the end of the first row and the start of the next.
   - when it has replies (an ask with no speaker, or `choose` with `ask` null), the rule, the replies and the cursor are `G.ink`
     too.
   Pages with a speaker are drawn exactly as now (cream box, the layout's inks); brackets in them are left as they are.

3. **Old layouts still draw.** When `layout.hero_face` is missing, Rowan's face stays on the left (as now). When `layout.game` is
   missing, a page with no speaker is drawn exactly as now (cream box, the layout's ink, brackets left as they are).

Nothing else changes (the help tab, fitting, the keys).

## Test

`node plans/v2-looks/tests/step-872.mjs` (from the build folder; real game in headless Chromium). Exit 0 = pass.
