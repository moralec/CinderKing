# Card V2FF: the face fix reads no clock unless stick_ms is set (one step, systems/talk.js)

Card V2FS (step 877) added `stick_ms`: the face holds still through a conversation. Its claim() and closed() read
`engine.clock.now()` every time, even with no `stick_ms` in layouts talk.measure, so an engine without a clock fails every say
(steps 802, 830 and 833 broke). Its new comment also used a word step 802/830 forbid in talk.js. Step 882 fixes both; nothing else
changes.
