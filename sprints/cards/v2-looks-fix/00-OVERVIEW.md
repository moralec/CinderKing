# Engine v2, card LF (queue round V2LF): old layouts still draw (step 874)

Card V2LK (29 Nov) asked that a layout with no `talk.game` draw a no-speaker page as before; systems/talk.js line 113 tests `isGame`
alone and reads `G.ink` with `G` null, so steps 583 and 584 (their fixed layouts have no `game`) fail. Checked 29 Nov: fails today,
passes with the reference.
