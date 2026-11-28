# Engine v2, card AN (queue round V2AN): the animals of Brindlemere move (steps 845-846)

CK-90, behaviour approved by the author 25 Nov ("it is unnatural if they do not move"; "chickens on the way should run away from
him"); 28 Nov: "is time to wire the live animals too".

**Done outside the card** (Claude, 28 Nov): the frame sheets `assets/animals/{hen,rooster,duck,sheep}.png` (tools/animals/
make_sheets.py from the approved library stills: idle, a 1 px step, a head-dip to eat, both facings) and `data/animals.json` (the kinds'
numbers; three ducks on the pond, three hens and the rooster by the crossroads, two sheep by the east gate; to review). After the card
lands Claude wires it in `main.js` (load the data, `load()` the sheets, `update()` every frame) and checks it in the real game.

**Steps** (model): 845 `core/herd.js` (pure: wander, rest, eat, run from Rowan; seeded); 846 `systems/animals.js` (the map's herds as
sprites on the actors layer, made again when the map changes). Step 846 reruns 845's test.

**Checked 28 Nov** in a scratch copy of game-v2: both steps fail today (no files) and pass with references (then thrown away); with the
references wired in main.js the real game shows ducks gliding on the pond, the hens and rooster pecking, the sheep grazing, no errors.
