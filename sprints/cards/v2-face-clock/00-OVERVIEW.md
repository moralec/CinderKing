# Card V2FC: the face sticks only with stick_ms and a clock (one step, systems/talk.js)

Step 882 (card V2FF) read no clock without stick_ms. The game's data now sets talk.measure.stick_ms 400, so engines without a clock
(the stand-ins of steps 802, 811, 830, 833) fail again. Step 883: `sticks()` also needs `engine.clock`; nothing else changes.
