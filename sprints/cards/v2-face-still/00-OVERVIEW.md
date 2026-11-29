# Engine v2, card FS (queue round V2FS): the face holds still through a conversation (step 877)

The author, 29 Nov: "make sure the character pictures (when they speak) don't move around every screen." The box grows upwards to fit
each page (and its replies), and the face is drawn at the box's top, so it jumped from page to page. **877** (systems/talk.js): with
`layouts.talk.measure.stick_ms` set (data; 400 in the game), the box keeps its top through a conversation and only ever grows.
**Checked 29 Nov** in a scratch copy: step 877 fails today and passes with the reference below; step 874 still passes.
