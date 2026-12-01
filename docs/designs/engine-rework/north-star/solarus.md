# North Star study: the Solarus engine

*   **Author:** Claude, for the author (Carlos)
*   **Date:** 2026-12-01
*   **Status:** Research note. Nothing in CinderKing was changed to write it.
*   **Why:** the author wants Solarus as a "North Star" for the engine rework
    ([design.md](../design.md)). Solarus is a free 2D Zelda-like engine. The engine and each game ("quest") live apart.

## Sources, and how to read the evidence

Everything here was read from the real code and docs. Nothing was built or run.

| Tag | What | Version read |
|---|---|---|
| `S/` | The engine: `gitlab.com/solarus-games/solarus` (now holds the engine, the editor, the launcher, the docs, the tests) | commit `4339fd0`, "Bump to 2.3.0", 2026-11-27 |
| `Z/` | Quest *Zelda Mystery of Solarus DX* (zsdx): `gitlab.com/solarus-games/zsdx`. The first Solarus game; the engine was built for it. | commit `e904d79`, 2024-02-18 |
| `P/` | Quest *Solarus Free Resource Pack*: `gitlab.com/solarus-games/solarus-free-resource-pack`. The modern starter quest. | commit `b39fe7a`, 2025-07-14 |
| `D:` | The docs site, `https://docs.solarus-games.org/`. Its source is `S/doc/docs/`, so `D:files-specs/map-data-file/` is `S/doc/docs/files-specs/map-data-file.md`. | same as `S/` |

*Ocean's Heart* was not used: no public repository was found (GitLab search and three guessed URLs failed).
The clones are in the session scratchpad, `.../scratchpad/ns/solarus/`, and will be lost on cleanup.

--------------------------------------------------------------------------------

## Summary in ten lines

1.  A quest is one folder (`data/`) or one zip of it. The engine needs only `quest.dat` to call it a quest.
2.  All data files are declarative text in Lua table syntax, loaded in an empty Lua state: `map{...}`, `dialog{...}`.
3.  `project_db.dat` lists every resource by id; the id *is* the file path.
4.  The engine has 32 built-in entity types. 23 can be placed in a map file, each with a fixed property schema.
5.  Chests, doors and enemies name a **savegame variable** in data. Most "has this happened?" needs no code.
6.  The save is a flat key-value file. Engine keys start with `_`; quest keys are anything else.
7.  There is no chapter idea. Real quests build story stages from flags (`dungeon_4_finished`, `b905`).
8.  NPC choice of words over the story lives in **map Lua scripts**, as if/else chains on save values.
9.  The engine gives a bare default for dialog box, game over and HUD; real quests replace all of it in Lua
    (zsdx: 22,736 lines of Lua).
10. For CinderKing: lift the data model, the schema, the save model and the test maps. Do not lift "script everything".

--------------------------------------------------------------------------------

## 1. Quest folder layout

The full list is in `D:files-specs/` (`S/doc/docs/files-specs/index.md`, "Content of a Quest").

| Path | What it holds | Who reads it | Evidence |
|---|---|---|---|
| `quest.dat` | Title, engine format (`solarus_version`), `write_dir` (save folder name), screen size, author, licence. **Mandatory**: no `quest.dat`, no quest. | engine, launcher, editor | `D:files-specs/properties-file/`; `Z/data/quest.dat` |
| `project_db.dat` | Every resource (map, tileset, sound, music, sprite, item, enemy, language, font, shader, custom entity) with id and description; per-file author and licence. First map listed is the default map. | engine (preload), editor | `D:files-specs/database-file/`; `Z/data/project_db.dat` (137 maps) |
| `main.lua` | Entry point. `sol.main:on_started()` runs at boot. Shows logos, title, file menu, starts the game. | engine runs it | `D:files-specs/main-script/`; `Z/data/main.lua`, `P/data/main.lua` |
| `maps/` | Per map: `xx.dat` (properties and all entities) and optional `xx.lua` (behaviour). | engine, editor | `D:files-specs/map-data-file/` |
| `tilesets/` | Per tileset: `xx.dat` (tile patterns and their ground kind), `xx.tiles.png`, `xx.entities.png`. | engine, editor | `D:files-specs/tileset-data-file/`; `Z/data/tilesets/1.dat` |
| `sprites/` | Per animation set: `xx.dat` (animations, directions, frames) and PNGs. Sub-folders allowed. | engine | `D:files-specs/sprite-data-file/`; `Z/data/sprites/npc/sahasrahla.dat` |
| `languages/xx/text/dialogs.dat` | All dialog texts of language `xx`, by id. | engine, quest dialog box | `D:files-specs/languages/dialogs/` |
| `languages/xx/text/strings.dat` | Short menu/HUD strings of language `xx`, by key. | quest menus | `D:files-specs/languages/strings/` |
| `languages/xx/images/` | Pictures with text in them, per language. | quest menus | `D:files-specs/languages/`; `Z/data/languages/en/images/` |
| `items/` | One Lua script per equipment item (what it does, what it saves). | engine runs them | `D:lua-api/equipment-items/`; `Z/data/items/` (58 files) |
| `enemies/` | One Lua script per enemy "breed" (life, damage, sprite, movement). | engine runs them | `D:lua-api/map-entities/enemy/`; `Z/data/enemies/` (66 files) |
| `entities/` | One Lua script per custom-entity "model". | engine runs them | `D:lua-api/map-entities/custom-entity/`; `P/data/entities/npc/animals/cat.lua` |
| `sounds/`, `musics/` | `.ogg` sounds; `.ogg`, `.it`, `.spc` music. | engine | `D:files-specs/audio/sounds/`, `.../musics/`; `Z/data/musics/agahnim.it` |
| `fonts/` | `.ttf`/`.ttc` or bitmap font PNGs. | engine (text surfaces) | `D:files-specs/fonts/`; `Z/data/fonts/` |
| `shaders/` | Shader data and GLSL. | engine | `D:files-specs/shader-data-file/` |
| `logos/` | Pictures for the launcher. | launcher | `D:files-specs/logos/` |
| `scripts/`, `menus/`, `hud/`, any `*.lua` | Free-form quest code. Not a resource; not in `project_db.dat` unless you add author info. | quest | `Z/data/menus/`, `Z/data/hud/`, `P/data/scripts/` |

### Real examples of each data format

All data files share one syntax: Lua table constructors, `--` comments, a trailing comma allowed
(`D:files-specs/properties-file/`, "Syntax"). The engine runs each file in a fresh, empty Lua state where only the
constructor names (`map`, `dialog`, `properties`...) are defined (`S/src/lua/LuaData.cpp:36-50`,
`S/src/core/MapData.cpp:888-899`, `S/src/core/DialogResources.cpp:292`). The same C++ classes also *write* the files
(`MapData::export_to_lua`, `S/src/core/MapData.cpp:904`), so the editor and the engine share one format.

`quest.dat` (`Z/data/quest.dat`):

```lua
quest{
  solarus_version = "2.0",
  write_dir = "zsdx",
  title = "Zelda Mystery of Solarus DX",
  author = "Christopho",
  quest_version = "1.12.3",
  normal_quest_size = "320x240",
  min_quest_size = "320x200",
  max_quest_size = "400x240",
}
```

`project_db.dat` (`Z/data/project_db.dat`, and the `file{}` line from `D:files-specs/database-file/`):

```lua
map{ id = "0", description = "Intro" }
map{ id = "12", description = "Sahasrahla house" }
file{ path = "sprites/enemies/soldier.png", author = "John", license = "CC BY-SA 4.0" }
```

Map properties and one NPC (`Z/data/maps/12.dat:1461-1479`):

```lua
npc{
  layer = 1, x = 104, y = 117,
  name = "sahasrahla",
  direction = 3,
  subtype = "1",
  sprite = "npc/sahasrahla",
}
npc{
  layer = 1, x = 80, y = 165,
  name = "library_2",
  direction = 3,
  subtype = "0",
  behavior = "dialog#sahasrahla_house.memories",
}
```

Tileset (`Z/data/tilesets/1.dat`):

```lua
background_color{ 72, 152, 72 }
tile_pattern{ id = 9, ground = "shallow_water", default_layer = 0, x = 16, y = 0, width = 8, height = 8 }
```

Sprite (`Z/data/sprites/npc/sahasrahla.dat`):

```lua
animation{
  name = "stopped",
  src_image = "npc/alttp.png",
  frame_delay = 500,
  directions = {
    { x = 48, y = 224, frame_width = 24, frame_height = 32, origin_x = 12, origin_y = 29, num_frames = 2 },
    -- three more directions
  },
}
```

Dialog (`Z/data/languages/en/text/dialogs.dat:5211`):

```lua
dialog{
  id = "sahasrahla_house.default",
  next = "sahasrahla_house.go_grandma",
  skip = "all",
  text = [[
I have faith in you.
Courage and wisdom will
guide you.
]]
}
```

String (`Z/data/languages/en/text/strings.dat`):

```lua
text{ key = "map.caption.dungeon_name_1", value = "Forest Dungeon" }
```

Savegame (written by `Savegame::save`, `S/src/core/Savegame.cpp:386-408`; one `key = value` line each):

```lua
_starting_map = "5"
_current_life = 12
b905 = true
player_name = "Link"
```

--------------------------------------------------------------------------------

## 2. What is data and what is code

### The engine does on its own

| Area | Built in | Evidence |
|---|---|---|
| Boot | Finds the quest, reads `quest.dat`, `project_db.dat`, runs `main.lua`. | `S/src/core/QuestFiles.cpp:303-330`; `D:files-specs/main-script/` |
| Maps | Loads `xx.dat`, creates entities, then runs `xx.lua` with the map as argument. Only one map is alive at a time. | `S/src/lua/LuaContext.cpp:320-357`; `D:lua-api/map/` ("Lifetime of maps") |
| The hero | Walking, collisions, ground kinds (water, holes, ice, lava), 19 built-in states (`free`, `swimming`, `lifting`, `hookshot`, `treasure`...), abilities (`sword`, `lift`, `swim`, `run`...). | `D:lua-api/map-entities/hero/` (`hero:get_state()`); `D:lua-api/game/` (`game:get_ability()`) |
| Treasures | Brandish, then auto-show dialog `_treasure.<item>.<variant>` if it exists; mark save variable. | `D:lua-api/map-entities/hero/` (`hero:start_treasure`, line 540 of the source) |
| Save data | Life, money, magic, abilities, items, start location, key bindings, plus any key-value pair. File IO. | `D:lua-api/game/` ("Saved Data"); `S/src/core/Savegame.cpp:34-73` |
| Text | Loads the current language's `dialogs.dat`, `strings.dat`. | `D:lua-api/language-functions/` |
| Defaults | A minimal undecorated dialog box if the quest defines no `game:on_dialog_started`. No game-over screen if no `game:on_game_over_started` (game restarts, life refilled). | `D:lua-api/game/` (`game:start_dialog`, `game:on_game_over_started`) |
| Media | Sprites, tiles, audio, fonts, shaders, camera, scrolling between adjacent maps of one "world". | `D:files-specs/map-data-file/` (`world`, `x`, `y`) |

### The quest must write in Lua

| Area | zsdx file(s) | Lines |
|---|---|---|
| Title, logos, file-select menus | `Z/data/main.lua`, `Z/data/menus/*.lua` | 288 + 4,168 |
| The real dialog box (questions, `next`, `$v` substitution, icons, skip) | `Z/data/menus/dialog_box.lua` | 527 |
| HUD (hearts, rupees, item icons) | `Z/data/hud/*.lua` | 1,314 |
| Items: what each does on pickup and use | `Z/data/items/*.lua` | 1,467 |
| Enemies: life, damage, sprite, AI — all in code | `Z/data/enemies/*.lua` | 4,803 |
| Story, cutscenes, puzzles, per-map | `Z/data/maps/*.lua` (115 of 140 have real code) | 9,806 |
| Whole quest | all `*.lua` | 22,736 |

For scale: the map data files hold 699,406 lines (`Z/data/maps/*.dat`), mostly 64,147 tiles. The engine's C++ is
105,643 lines (`S/src/**/*.cpp`).

Example of "stats in code": `Z/data/enemies/tentacle.lua`

```lua
function enemy:on_created()
  self:set_life(1)
  self:set_damage(2)
  self:create_sprite("enemies/tentacle")
end
```

### Built-in entity types

From `D:lua-api/map-entities/` (table) and `D:files-specs/map-data-file/` ("Declaration of Map Entities").

| Can be placed in a map file (23) | Runtime only (9) |
|---|---|
| tile, dynamic tile, teletransporter, destination, pickable treasure, destructible, chest, shop treasure, enemy, NPC, block, jumper, switch, sensor, wall, crystal, crystal block, stream, door, stairs, separator, speaker, **custom entity** | hero, carried object, bomb, explosion, fire, arrow, hookshot, boomerang, camera |

Which behaviours are built in, and which are scripted:

| Built in (configured by data) | Scripted (quest Lua) |
|---|---|
| A chest opens, gives its treasure, saves itself, checks an item or save value, shows a "cannot open" dialog. | What the item does once owned (`items/*.lua`). |
| A door opens on interaction / item / save value / explosion, saves itself, consumes a key. | A door opened by a puzzle or a cutscene (`map:open_doors`). |
| A teletransporter moves the hero to `map#destination` with a transition. | When to block it (`set_enabled`). |
| A switch activates when stepped on, hit, or pushed onto by a block. | What the switch does (`switch:on_activated`). |
| An NPC with `behavior = "dialog#id"` shows that dialog. | Anything else an NPC says (`npc:on_interaction`). |
| An enemy hurts, dies, drops its treasure, stays dead via its save variable. | All its stats and AI (`enemies/*.lua`). |
| Pickables, destructibles, blocks, jumpers, streams, stairs, crystals. | Custom entities: everything. |

In zsdx, of 292 NPCs, 51 use `behavior = "dialog#..."` and need no code; the rest go to map scripts
(counted over `Z/data/maps/*.dat`).

--------------------------------------------------------------------------------

## 3. Maps

A map `xx` is `maps/xx.dat` plus optional `maps/xx.lua` (`D:files-specs/map-data-file/`, "Overview").

**The data file.** First a `properties{}` block: `width`, `height`, `min_layer`, `max_layer`, `tileset`, `music`,
optional `world`, `x`, `y`, `floor`. Then one constructor per entity, in draw order, tiles first per layer.

**Common entity properties** (`D:files-specs/map-data-file/`, "Common Properties"): `name` (unique on the map, needed
only to refer to it), `layer`, `x`, `y`, `enabled_at_start`, and `properties` — a free list of
`{ key, value, type }` that the engine ignores and scripts read. Editor-only: `locked`, `group`.

**Per-type properties.** One C++ table holds every type's fields, whether each is optional, and its default:
`S/src/entities/EntityData.cpp`. Chest, for example (`EntityData.cpp:113-128`):

```cpp
EntityType::CHEST, {
  { "treasure_name", OptionalFlag::OPTIONAL, FieldValue("") },
  { "treasure_savegame_variable", OptionalFlag::OPTIONAL, FieldValue("") },
  { "sprite", OptionalFlag::MANDATORY, FieldValue("entities/chest") },
  { "opening_method", OptionalFlag::OPTIONAL, FieldValue("interaction") },
  ...
```

| Entity | Key properties | Example |
|---|---|---|
| NPC | `direction`, `subtype` (1 person, 0 thing), `sprite`, `behavior` (`"map"` default, `"dialog#id"`, `"item#name"`) | `Z/data/maps/12.dat:1461` |
| Chest | `treasure_name`, `treasure_variant`, `treasure_savegame_variable`, `opening_method`, `opening_condition`, `opening_condition_consumed`, `cannot_open_dialog` | `Z/data/maps/24.dat:4808` |
| Door | `direction`, `sprite`, `savegame_variable`, `opening_method` (`none`, `interaction`, `interaction_if_savegame_variable`, `interaction_if_item`, `explosion`), `opening_condition`, `cannot_open_dialog` | `Z/data/maps/24.dat:4525-4540` |
| Switch | `subtype` (`walkable`, `solid`, `arrow_target`), `sprite`, `sound`, `needs_block`, `deactivate_when_leaving` | `D:files-specs/map-data-file/#switch` |
| Teletransporter | `width`, `height`, `transition`, `destination_map`, `destination` (a destination's name, `_same`, `_side`) | `D:files-specs/map-data-file/#teletransporter` |
| Enemy | `direction`, `breed` (a script in `enemies/`), `savegame_variable`, `treasure_*` | `D:files-specs/map-data-file/#enemy` |

A real big-key door (`Z/data/maps/24.dat:4525-4531`) — no code at all:

```lua
  sprite = "entities/door_big_key",
  savegame_variable = "b60",
  opening_method = "interaction_if_savegame_variable",
  opening_condition = "dungeon_1_big_key",
  cannot_open_dialog = "_big_key_required",
```

The key's item script sets that value (`Z/data/items/big_key.lua`):
`game:set_value("dungeon_" .. dungeon .. "_big_key", true)`.

**How the map script attaches behaviour.** The engine loads `maps/xx.lua` as a function, passes the map object as
`...`, and gives it an environment where **any entity name works like a global**
(`S/src/lua/LuaContext.cpp:328-347`; `S/src/lua/MapApi.cpp:2193-2223`). The script then defines events on entities
and on the map. Real example, `Z/data/maps/24.lua:45-51`:

```lua
function se_switch:on_activated()
  map:move_camera(960, 496, 250, function()
    sol.audio.play_sound("secret")
    map:open_doors("se_door")      -- every door whose name starts with "se_door"
  end)
end
```

Group calls by name prefix (`map:open_doors("door")`, `map:set_doors_open`) let one script line act on many entities.
A map is rebuilt every time you enter it; anything that must last goes in the save (`D:lua-api/map/`, "Lifetime of
maps").

--------------------------------------------------------------------------------

## 4. Dialogs

**Format** (`D:files-specs/languages/dialogs/`): `dialog{ id = "...", text = [[...]], ... }`. Only `id` and `text`
are known to the engine. Every other property (`next`, `next2`, `question`, `skip`, `icon`) is passed as a string to
the quest's dialog box in `game:on_dialog_started(dialog, info)` (`D:lua-api/game/`). zsdx reads them in
`Z/data/menus/dialog_box.lua:213-259` and substitutes `$v` with `info` at line 201.

**Ids are namespaced by place**: `sahasrahla_house.beginning`, `sahasrahla_house.default`, `dungeon_4.agahnim`.
Ids that start with `_` are used by the engine itself: `_treasure.<item>.<variant>` (`D:lua-api/map-entities/hero/`),
and quests use `_big_key_required` etc. for built-in "cannot open" messages (`Z/data/languages/fr/text/dialogs.dat:2`).

**How an NPC picks a dialog as the story moves on.** Two ways only:

1.  Fixed: `behavior = "dialog#id"` in the map data. Same words forever.
2.  Scripted: the map script reads save values and picks an id. This is how every story NPC in zsdx works.
    There is no data-driven condition on a dialog.

Real example, Sahasrahla (`Z/data/maps/12.lua`, abridged):

```lua
function sahasrahla:on_interaction()
  if not has_obtained_clay_key() then              -- game:get_value("b28")
    if not has_obtained_world_map() then           -- game:get_value("b33")
      game:start_dialog("sahasrahla_house.beginning", game:get_player_name(), give_world_map)
    elseif has_seen_frozen_door() and not has_open_frozen_door() then
      game:start_dialog("sahasrahla_house.frozen_door_advice")
    else
      game:start_dialog("sahasrahla_house.quest_accepted", ...)
    end
  elseif game:is_dungeon_finished(1) and not has_obtained_bow() then
    game:start_dialog("sahasrahla_house.dungeon_1_finished")
  else
    game:start_dialog("sahasrahla_house.default")
  end
end
```

**Per language.** One folder per language, same ids in each: `Z/data/languages/{de,en,es,fr,it,pt_BR,zh_CN,zh_TW}/text/`.
Translators change `text` only (`D:tutorials/manual/translate-a-quest/`). But structure is copied too: `next`,
`skip` appear in both `en` and `fr` files (`Z/.../en/text/dialogs.dat:5211-5213`, `Z/.../fr/text/dialogs.dat:5328-5330`).
The validator checks that every language has the same ids and properties (`S/tools/quest_validator/languages.lua:86-113`).
Line breaks are written by hand to fit the box (see the dialog example above).

--------------------------------------------------------------------------------

## 5. Story progress and saves

**The model** (`D:lua-api/game/`):

*   `game:get_value(key)` / `game:set_value(key, value)`; values are boolean, integer or string; `nil` unsets.
*   Quest keys must start with a letter. Engine keys start with `_` (`_starting_map`, `_current_life`,
    `_item_slot_1`...; `S/src/core/Savegame.cpp:34-73`). `game:get_values()` returns both.
*   `game:save()` writes the file; `set_value` alone does not.
*   `game:set_starting_location(map, destination)`. The engine also updates it by itself when the hero enters a new
    `world` (`D:files-specs/map-data-file/`, `world`).
*   A new save is set up by the quest: `P/data/scripts/initial_game.lua` sets start map, life, abilities.

**How quests gate things over the story.**

| Gate | How | Code? |
|---|---|---|
| Chest already opened | `treasure_savegame_variable` | no |
| Door already opened / needs key / needs flag | `savegame_variable`, `opening_method = "interaction_if_savegame_variable"`, `opening_condition` | no |
| Enemy already beaten | `savegame_variable` | no |
| NPC words change | map script, `if game:get_value(...)` | yes |
| NPC present only in some stages | map script, `npc:remove()` in `map:on_started` | yes |
| Area changes look (tileset, music) | map script | yes |

zsdx map data names save variables 575 times (`grep savegame_variable Z/data/maps/*.dat`). 124 doors use the
save-variable opening method.

**Is there a "chapter" idea?** No. The engine has `world` (a group of maps) and `floor` (a number for the HUD); neither
is a story stage (`D:files-specs/map-data-file/`). Real quests make stages out of flags:

*   zsdx keeps a table of dungeons in quest code and derives keys `dungeon_<n>_finished`
    (`Z/data/dungeons.lua:1-169`).
*   One flag acts as a chapter break: `b905`, "enable the dark world". It is set at the end of dungeon 4
    (`Z/data/maps/87.lua:37-38`) and read by at least 10 outdoor maps (`grep '"b905"' Z/data/maps/*.lua`).

Real code example 1 — the chapter break is set (`Z/data/maps/87.lua:35-40`):

```lua
game:start_dialog("dungeon_4.agahnim", function()
  sol.timer.start(2000, function()
    game:set_dungeon_finished(4)
    game:set_value("b905", true) -- enable the dark world
    game:set_value("b155", true) -- break the rupee house
    hero:teleport(66, "from_dungeon_4")
```

Real code example 2 — a map reacts to stages (`Z/data/maps/5.lua:5-23`):

```lua
function map:on_started(destination)
  if game:get_value("b905") then
    sol.audio.play_music("dark_world")
    map:set_tileset(13)
  else
    sol.audio.play_music("overworld")
  end
  if not game:is_dungeon_finished(3) then
    surprise_wall_guy:remove()
  end
```

Real code example 3 — an NPC leaves between two stages (`Z/data/maps/12.lua`, `map:on_started`):

```lua
if game:is_dungeon_finished(4) and not game:is_dungeon_finished(7) then
  sahasrahla:remove()   -- Sahasrahla has been kidnapped
end
```

Note the keys: zsdx uses opaque names (`b28`, `b905`, `i1031`), explained only by comments. The docs' own examples
use readable names (`dungeon_6_sword_2_found`, `D:files-specs/map-data-file/#chest`).

zsdx also patches broken old saves in code at load time (`Z/data/play_game.lua`, `fix_starting_location`).
The engine converts old save *formats* by itself (`S/src/core/SavegameConverterV1.cpp`; `S/src/core/Savegame.cpp:332`).

--------------------------------------------------------------------------------

## 6. The engine/quest boundary

**Finding the quest** (`S/src/core/QuestFiles.cpp:303-330`; `D:files-specs/`, "How to Run a Quest"):

*   `solarus-run path/to/quest`; no path means the current folder.
*   The path may be a zip itself, or a folder holding `data/`, `data.solarus` or `data.solarus.zip`. All are mounted
    with PhysicsFS, so code reads quest files the same way from a folder or a zip.
*   A quest exists if `quest.dat` exists (`QuestFiles.cpp:384-390`).
*   A `.solarus` file is just a zip of `data/` (`D:tutorials/manual/building-quest-package/`).
*   Saves go to a per-user folder named by `write_dir` (`D:files-specs/properties-file/`).
*   Useful flags: `-no-audio`, `-no-video`, `-turbo=yes`, `-quest-size=WxH`, `-s=<lua>` (run code before
    `main.lua`), `-lua-console=yes` (`S/cli/src/main.cpp:35-67`).

**Format versions.** `quest.dat` says which engine format the data uses (`solarus_version = "2.0"`). The engine keeps
old behaviour for old quests with `CurrentQuest::is_format_at_least({1, 6})` checks
(`S/src/lua/SpriteApi.cpp:164`, `S/src/lua/TextSurfaceApi.cpp:334`). The editor refuses an old quest until it is
upgraded (`S/editor/src/quest.cpp:128-145`; `S/editor/src/widgets/main_window.cpp:1529-1533`). Migration guides per
version: `D:tutorials/migration/`.

**What ships where.**

| Engine repo ships | Quest ships |
|---|---|
| C++ engine, `solarus-run`, editor, launcher, docs, tests, a testing quest | Everything the player sees and hears, all game rules in Lua |
| Almost no assets: `S/assets/gamecontrollerdb.txt`, a logo | Fonts, dialog box, HUD, menus |
| A new-quest template for the editor: `S/editor/assets/initial_quest/data/` | |

**Licensing split** (`S/license-details.md`; `Z/license.txt`; `P/license.txt`):

*   Engine code: GPL v3 (plus a "console platform exception", `S/license-console-exception.md`).
*   Quest Lua scripts: GPL v3 in both zsdx and the resource pack.
*   Quest data and art: CC BY-SA 4.0 (some public domain in the pack; Nintendo content in zsdx "under fair use").
*   Per-file author and licence can be kept in `project_db.dat` `file{}` lines; the engine ignores them
    (`D:files-specs/database-file/`, "File Authors and Licenses").

--------------------------------------------------------------------------------

## 7. Extension without changing the engine

| Mechanism | What it does | Evidence |
|---|---|---|
| Custom entity | A placeable entity with no built-in behaviour; optional **model** script `entities/<model>.lua` shared by all of that model (like an enemy breed). | `D:lua-api/map-entities/custom-entity/`; `P/data/entities/npc/animals/cat.lua` |
| Enemy breed, item script | One script per kind, run for each instance; the map data only names the kind. | `D:lua-api/map-entities/enemy/`; `D:lua-api/equipment-items/` |
| Metatables | `sol.main.get_metatable("map")` adds a method or event to **every** map (or game, enemy...). | `D:lua-api/general-features/#solmainget_metatabletype_name` |
| `register_event` | A quest library (not engine) so several scripts can share one event. Both quests carry their own copy. | `P/data/scripts/multi_events.lua`; `Z/data/scripts/multi_events.lua` |
| Override events | Define `game:on_dialog_started` and the engine stops drawing its box; same for game over and commands (`on_command_pressed` returns `true` to swallow). | `D:lua-api/game/`; `D:lua-api/menus/` |
| Custom hero states | `sol.state.create()` replaces a built-in hero state. | `D:lua-api/custom-states/` |
| Free entity `properties` | Any entity can carry extra key-values for scripts. | `D:files-specs/map-data-file/`, "Common Properties" |
| Feature list | The pack turns quest features on/off in one file of `require` lines. | `P/data/scripts/features.lua` |

The pack wires its HUD into every game through the game metatable (`P/data/scripts/hud/hud.lua:554-555`):

```lua
local game_meta = sol.main.get_metatable("game")
game_meta:register_event("on_started", initialize_hud_features)
```

--------------------------------------------------------------------------------

## 8. Tools and tests

**The editor** (`S/editor/`, Qt, 67,105 lines of C++). It edits every data file, runs the quest, and builds the
`.solarus` package (`D:tutorials/manual/building-quest-package/`). It uses the engine's own data classes, so it reads
and writes the same format (`S/editor/src/quest_database.cpp:341`). Renaming a resource is a **refactoring**: renaming
a map rewrites `destination_map` in every map file (`S/editor/src/widgets/main_window.cpp:3245-3292`); same for
tilesets, music, enemies, custom entities, images (`main_window.cpp:3073-3124`).

**Checks.**

*   `S/tools/quest_validator/validator.lua` — "experimental and very incomplete" (its own words, line 4). It checks
    the resource list, dialogs across languages (missing, extra, mismatched properties), sprites, and that each item
    has its treasure sprite and dialog (`languages.lua`, `sprites.lua`, `items.lua`). It does **not** check map
    references (dialog ids in NPCs, door conditions, teletransporter targets).
*   At load, the engine checks each entity against the schema (mandatory fields, types) in `EntityData.cpp`.

**Engine tests** (`S/tests/`):

*   16 C++ unit tests of data loading and movement (`S/tests/src/tests/`: `MapData.cpp`, `LanguageData.cpp`,
    `QuestProperties.cpp`, `PathFinding.cpp`...).
*   A **testing quest** (`S/tests/testing_quest/data/`) with one **test map per case**, 352 Lua files.
    Each map script asserts and calls `sol.main.exit()`. They run headless and fast:
    `-no-audio -no-video -turbo=yes -map=<id>` (`S/tests/cmake/AddTests.cmake:59`; `S/tests/src/tests/LuaMap.cpp:30`).
*   Bugs get a map named after the issue: `bugs/664_chest_get_set_treasure` (`S/tests/cmake/AddTestMaps.cmake`).
*   Assert helpers in the quest's own `main.lua` (`assert_equal`, `assert_equal_xy`...,
    `S/tests/testing_quest/data/main.lua`).

Example test map (`S/tests/testing_quest/data/maps/bugs/664_chest_get_set_treasure.lua`):

```lua
function map:on_started()
  check_chest(chest_2, "sword", 1, "sword_chest")
  chest_2:set_treasure(empty_chest_1:get_treasure())
  check_chest(chest_2, nil, nil, nil)
  sol.main.exit()
end
```

**Quest tests.** The pack does the same in quest space: `P/data/maps/tests/enemies/test_slime_green.lua`,
`P/data/maps/tests/multi_events/*`. zsdx has none.

--------------------------------------------------------------------------------

## 9. What to lift into CinderKing, and what not to

CinderKing context: a JavaScript engine, turn-based, Pokémon/old-Zelda style, a browser on the RG40XXV handheld; the
author's aim is "small code, lots of content going through it" ([design.md](../design.md), "Overview"). The rework
already has a game folder, `data/game.json`, Tiled maps, packs per chapter, `save_key`, the data checker and a sample
game ([design.md](../design.md), "What a game folder must hold").

### Ten rules to lift

| # | Rule | Solarus evidence | For CinderKing |
|---|---|---|---|
| 1 | **The folder is the game; one marker file names it.** No marker, no game. The engine reads the folder or a zip of it the same way. | `quest.dat` mandatory; PhysicsFS mounts (`QuestFiles.cpp:310-323`) | `data/game.json` is the marker. Let the build accept a folder or a zip. |
| 2 | **The data declares its format version; the engine keeps old behaviour behind version checks.** Old content keeps working; upgrades are a tool, not hand edits. | `solarus_version`; `is_format_at_least`; editor `upgrade_quest` | Keep `game: 1`, per-file version keys; write an upgrade step when a version changes. |
| 3 | **One index of every resource; the id is the path.** Anything not in the index does not exist. | `project_db.dat` (`D:files-specs/database-file/`) | `game.json` `maps` and `files` already do this; extend to pictures and sounds so the checker can find dead and missing files. |
| 4 | **A fixed set of built-in kinds, each with a schema in one table: field, required, default.** Loader, checker, editor read the same table. | `S/src/entities/EntityData.cpp` | One schema module for door, exit, block, zone, spot, counter (`core/tiled.js` today). The data checker and the compiler import it, not copy it. |
| 5 | **Every placed thing has a free `properties` bag the engine ignores.** Game-specific extras need no engine change. | "Common Properties" | Tiled custom properties not in the schema go to a bag; the checker warns only on schema fields. |
| 6 | **Gates are data: a placed thing names the save key that opens it or marks it done.** Most "has this happened?" needs no code. | `treasure_savegame_variable`, `opening_condition` on chest/door/enemy; 575 uses in zsdx maps | Doors, chests, people and exits carry `done_key` / `needs` fields; the engine checks them. |
| 7 | **The save is a flat map of key → bool/int/string; engine keys have a reserved prefix.** Easy to read, diff, load at any point. | `game:get_value`; `_` keys (`Savegame.cpp:34-73`) | Keep the save flat; reserve a prefix (e.g. `_`) for engine keys; ban opaque keys like `b905` in the checker (readable names only). |
| 8 | **Text by id, one file per language, ids namespaced by place; the engine passes unknown dialog fields to the box.** Reserved ids for engine-made messages (`_treasure.x.y`). | `dialogs.dat`, `strings.dat`; `D:lua-api/game/` (`on_dialog_started`) | `texts.json` keyed `place.person.topic`; engine messages under `_`; the checker tests every id used exists in every language. |
| 9 | **The engine has a sane default for each screen; the game overrides by supplying data, not by replacing code.** | default dialog box / game over when no event is defined | Default dialog box, HUD, menus, battle screen in the engine, skinned by `layouts.json`. |
| 10 | **Tests are maps.** A testing game with one small map per case, run headless and fast from a named map; bugs get a map named after the issue. | `S/tests/testing_quest`, `-map=`, `-turbo=yes` (`AddTests.cmake:59`) | The sample game grows test maps; `tests/run.mjs --game <sample> --map <id>` with `--save-at`; one map per fixed bug. |

Two smaller ones worth keeping: **renaming is a tool** that rewrites every reference (`main_window.cpp:3245`), and
**per-file author and licence live in the index** (`project_db.dat` `file{}`), which could feed `CREDITS.md`.

### What not to copy

| Do not copy | Why | Evidence |
|---|---|---|
| **Scripting everything in Lua (or JS).** | It undoes "small code, lots of content". zsdx needs 22,736 lines of quest code; the dialog box alone is 527 lines, HUD 1,314, menus 4,168, enemies 4,803. Each new game re-writes or copies them. | §2 table; `Z/data/menus/dialog_box.lua` |
| **Stats in code.** | Enemy life and damage sit in `on_created`. Data cannot be checked or balanced without reading code. | `Z/data/enemies/tentacle.lua` |
| **Story choice as if/else in map scripts.** | Not checkable: no tool can say which dialog ids are reachable, or if a stage has no reply. Use ordered reply lists in data: "first entry whose conditions hold". | `Z/data/maps/12.lua` |
| **No chapter idea.** | Stages emerge from scattered flags (`b905` read in 10+ maps). CinderKing already has packs per chapter; keep one declared progress key the checker knows. | `Z/data/maps/87.lua:38`; §5 |
| **Opaque save keys** (`b28`, `i1031`). | Meaning lives only in comments. | `Z/data/maps/12.lua`, `Z/data/items/world_map.lua` |
| **Action-RPG built-ins** (19 hero states; sword, swim, hookshot; bombs, arrows, boomerang). | Dead weight for a turn-based game on a handheld. Keep only walk, talk, use, fight-turns. | `D:lua-api/map-entities/hero/` |
| **Data files that are executable code** (Lua tables run by Lua). | Fine in C++ with an empty Lua state; in JS it would mean `eval`. Keep JSON and Tiled. | `S/src/lua/LuaData.cpp:41` |
| **Magic globals** (an entity's name becomes a variable in the map script). | Implicit; typos fail silently as `nil`. | `S/src/lua/MapApi.cpp:2193-2223` |
| **An event bus left to the game** (`multi_events.lua` copied into every quest). | A sign the engine lacks one. If the engine has hooks, it owns the bus. | `P/data/scripts/multi_events.lua` |
| **A weak validator.** | Solarus's own is "very incomplete" and skips map references. The CinderKing checker should test every reference: text ids, save keys, map targets, pictures. | `S/tools/quest_validator/validator.lua:4` |
| **Hand line breaks and flow fields copied into each language.** | Translations can break the flow; layout depends on box size. Wrap in the engine; keep flow (`next`, choices) outside the text files. | `Z/.../en/text/dialogs.dat:5211`, `Z/.../fr/text/dialogs.dat:5328` |

### The one-line take

Solarus's North Star value is its **data model** — one folder, one index, typed placed things that gate on save keys,
text by id, test maps. Its **code model** (the game writes its own dialog box, HUD, menus and story logic) is the part
CinderKing should do the other way round: the engine owns those, and the game folder holds only data and pictures.
