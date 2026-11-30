# Engine v2, card HT (queue round V2HT): the (i) help tab (step 863)

The author, 28 Nov: Rowan's tips are his thoughts only; "not tips that tell the character how to do things. Those should be separate
popups", then option B of board/designs/help-popup/ ("A tab on top of the thought box"; "This is the option that is approved").
**Step 863** (model): systems/talk.js `say(..., {help: [rows]})` draws a dark tab with a gold (i) above the box; one A closes both.
The layout is data (layouts talk.help); the story compiler puts `help` on the tips' say steps and main.js passes it (Claude's part).
**Checked 28 Nov** in a scratch copy: fails today, passes with a reference (thrown away).
