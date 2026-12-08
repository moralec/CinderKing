# Play notes, 7 Dec 2026: first play on the RG40XXV

The author's notes from playing today's build (menu fights; Prologue and Chapter 1) on the handheld. This is step F2's report
(story/CHAPTER-1-STEPS.md). **Nothing here is acted on yet**: each note is listed as the author gave it, then sorted and addressed
later, through its layer.

Build: engine/ship of 7 Dec 10:05 (engine at V2AM, 0743841), installed 10:30 at /userdata/roms/ports/cinderking/game.

| # | Where | Note (the author's words) | Kind | Status |
|---|---|---|---|---|
| 1 | Signposts (Brindlemere, any map with one) | "Signpost: We need to be carefull that if we approach them from the back, the characters body is covered." | art / map (draw order: the post should hide Rowan when he stands behind it) | DONE 8 Dec: both Brindlemere signs' boards on the front layer (tools/maps/signmask.py); checked in the browser |
| 2 | The ruins (Prologue) | "The ruins in the prollogue deserves an improvement" | art / map (to ask: what about them falls short) | open |
| 3 | Voice snippets (e.g. "Hello, love") | "We need to revisit the recordings of the \"hello love\" etc. Text is fine but voices could be better. Worth generating alternatives" | sound / voices (words stay; make alternative takes to choose from) | open |
| 4 | Wearing the rapier, leather armour or shield (Prologue, script p4-fits) | "\"If fits, almost\" has a message style that is different and shosuld be decomissioned" | words / UI: the line is "It fits. Almost.", shown as a `hint` step, the only `hint` left in the Prologue pack (cinderking/data/story/P.json); that box style to be retired | DONE 8 Dec: removed (author: "Remove it"); the armed tip covers the moment |
| 5 | Voices when a person gives a quest | "We need some special voices for the meissions. Like \"Rowan, help me\" insted of \"Hello troubvle\"" | sound / voices (a snippet per quest-giver that asks for help, in place of the greeting snippet; still 1-2 words per the voice rule, to check) | open |
| 6 | The wheat fields (Brindlemere) | "We need to remove the \"Walls\" of the weaht fields that now have area to walk." | map (the fields now have walkable ground; their painted or solid edges no longer fit) | open |
| 7 | Short game messages after an action (e.g. "Game saved") | "Think ike \"game saved\" that are messages after an action , should not waiyt for another A before they disband." | UI / engine (such messages go away by themselves, no A press needed) | open |
| 8 | Arena fights (design) | (from the talk about the help text) the red "!" warns of a strike, but under the approved rules a strike is locked in once its tell starts, so it cannot be dodged | design question for after playing the arena: should dodging matter (an addendum) | open |
|  | **Arena build installed 14:40** (engine 2f69abc, arena fights on; stand-in backgrounds; still foes) | notes from here on are about the arena build | | |
| 9 | Arena backgrounds (a fight in the wheat fields showed the town stand-in: a house front) | "We need to make simpler backgroudns. I went fighrting in the weath adn put me in from tof a house." | art / data (simpler backgrounds; and the right one for the place: the fields' encounters use the `town` backdrop) | open |
| 10 | Arena: Rowan's swing | "We need better animations. The blade appears like a white elements on the feet, not good." | art / engine (the slash is a white bar at body height in room pixels; at 2x it lands by his feet; wants a real swing animation) | open |
| 11 | Arena: the foe's movement | "Monsters should attempt and attaclk and then walk back. So the two figures do not overlap" Added: "A good inspiration is pokweom when, durin gan attach, the image sldies foward and imemdaitely back." | design / engine: the attack as a lunge (the attacker's picture slides forward and straight back), for Rowan and the foes;  (after its strike the foe steps back out of reach, so the two never overlap: a rule change, an addendum) | open |
| 12 | Arena: showing a hit | "The hit (insted of a small number like the xp) should be a better animation on the health bar instead" | engine / UI (no floating damage number; the HP bar itself shows the hit, animated) | open |
| 13 | Arena: speed | "I also suggest that our character has a constat attack speed and hte opponets are faster or slower depending on your speed rating" | design (Rowan attacks at a fixed pace; each foe attacks faster or slower by its speed against Rowans): in addendum B | open |
| | **Arena build with addendum C installed 15:00** (fight frames for Rowan and every foe) | | |
| 14 | Arena: winning | "fight ends up almost immediately when you win. There should be a small pause and maybe a littel reward sound." | engine / sound (a short hold after the last blow, then a win sting) |
| 15 | Arena: sounds | "We need sounds." | sound (none in the arena today: swing, hit, miss, crit, the foe's attack, drink, win, loss) |
| 16 | Arena: the words | "The MISS or HIT messages need to be big on the screen. Lets mock it up." | UI (Hit!, Miss!, Critical! are small 8 px words over the target) |
| 17 | Arena: the dice | "Also lts explre how we can make the rolls more explicit on screen" | UI (only the d20's face shows; the bonus and the AC are not shown) |
| 18 | Arena: stray dog picture | "Stray dog has some pixels from its owld backgrond showing." | art (specks left by the keyer around the frames; clean every strip) |
| 19 | Arena: the fight's start | "pokemon announces an ucomig fight with the screen flashing and some sound that something is about to happen. We should incoirate that too." | engine / sound (a flash and a warning sound before the arena opens) |
| | **Evening test on the handheld** (arena build with addenda C, D and V2FW) | | |
| 20 | Arena: the B menu | "Action menu in fights is not white and difficult to navigate (I suggest items and run, and items opens a visual bar with things you can use)" | UI / engine (the menu is the dark see-through panel with dark words; the draught list writes over it with no box). Mock-up: cream Items/Run box, Items opens a bar of item pictures | mock-up liked ("Visually both look great"); addendum + card next |
| 21 | Storm night: sounds | "Rain and thunder sounds need to be improved." | sound (today's rain and thunder are shaped noise). New synthesized drafts: rain indoors/outdoors, thunder near/middle/far | DONE in data: rain.ogg = indoor B ("b is great"), thunder.ogg = middle clap (tools/sfx/make_sfx_storm.py); outdoor rain, near/far claps made, not used yet Heard on the handheld (installed 8 Dec, game.bak-8dec kept): APPROVED 8 Dec ("Thunder and rain is approved"). |
| 22 | Storm night: the flash indoors | "Thunder should light the entire room (and more one area direct to the window!)" | engine / data (today only the window glass flashes, 90 ms). Mock-up: the whole room lit, two flickers and a fade, a beam from the window; three distances | mock-up liked ("Visually both look great"); addendum + card next |
