# North Star study: Tuxemon

Status: research note, 1 December 2026. Not a design. Not approved.

## How this was made

- Source: a shallow clone of `github.com/Tuxemon/Tuxemon`, commit
  `4e63c45b436d372daae9f802bb5efa44232fe151` (15 Nov 2026). It was read only;
  nothing was installed, built or run.
- Every path below is relative to the repo root at that commit. Prefix it with
  `https://github.com/Tuxemon/Tuxemon/blob/4e63c45b/` to open it on GitHub.
- Docs read: `tuxemon.readthedocs.io` and `wiki.tuxemon.org` (pages named
  inline).
- **The docs are behind the code.** The wiki page Map_Events still describes an
  `interact` event type, which the code no longer has. Creating_Custom_Events
  was last edited in 2017 and describes a plugin API that no longer exists.
  The readthedocs scripting page still lists old names (`NPCAtCondition`,
  `PlayerAtCondition`). Where the code and the docs disagree, this note follows
  the code.

---

## 1. Folder layout: engine and content

| Part | Where | What is in it |
|---|---|---|
| Engine | `tuxemon/` | Python package (pygame). Event engine in `tuxemon/event/`, map loader in `tuxemon/map/`, database in `tuxemon/database/` + `tuxemon/db.py`, saves in `tuxemon/save_system/`, locale in `tuxemon/locale/`. |
| Built-in plugins | `tuxemon/event/conditions/` (65 files), `tuxemon/event/actions/` (185), `tuxemon/event/behaviors/` (2), `tuxemon/core/effects/`, `tuxemon/core/conditions/` | One class per file. |
| Global rule files | `mods/*.yaml` (e.g. `mods/config_combat.yaml`, `mods/config_monster.yaml`, `mods/db_config.yaml`, `mods/map_types.yaml`) | Tuning numbers and the database config. These sit *above* the mod folder and are read from `mods_folder` directly (`tuxemon/database/rules.py`, `Loader.get_config_combat`). |
| Game content (the one mod) | `mods/tuxemon/` | `mod.yaml`, `db/`, `maps/`, `gfx/`, `sprites/`, `sprites_obj/`, `animations/`, `l18n/`, `music/`, `sounds/`, `font/`, plus override folders `commands/`, `conditions/`, `effects/`, `states/` and `rules.py`. |

Content numbers at this commit: 263 `.tmx` maps and 62 `.yaml` event files in
`mods/tuxemon/maps/`; 411 monsters, 274 techniques, 230 items, 125 NPC files
in `mods/tuxemon/db/`; 5,374 msgids in
`mods/tuxemon/l18n/en_US/LC_MESSAGES/base.po`.

### mod.yaml

`mods/tuxemon/mod.yaml` holds the start: `starting_map: start_tuxemon.tmx`,
`starting_position`, `starting_money: [500, 500]`, `starting_players`,
`sprite`, `combat_sheet`, `startup_rules`. It is validated by the pydantic
model `ModMetadata` in `tuxemon/database/config.py` (`extra="forbid"`,
semver pattern on `version`).

### How a mod is found and loaded

There are **three separate lookups**, and they do not agree on order.

| Lookup | Code | Rule |
|---|---|---|
| Assets (maps, gfx, sounds, l18n) | `tuxemon/constants/asset_loader.py` `fetch_mod_asset_roots`, `fetch_asset` | For each name in `config.mods`, take the last folder found (mods folder, system folders, launch folder). The root list is then **reversed**, so the **last mod listed wins** when two mods have the same file. |
| Database rows | `tuxemon/database/data.py` `ModData.preload`, `tuxemon/database/loader.py` `load_dict` | Mods load in `active_mods` order, with `mod_dependencies` loaded first. Rows are keyed by `slug`. A later mod's row is merged with `dict.update` — a **shallow, field-level override**, not a full replace. `mod_table_exclusions` lets a mod opt out of a table. |
| Code plugins | `tuxemon/constants/paths.py` `get_plugin_paths`, `tuxemon/plugin.py` | Core folder first, then every folder under `mods/` (`mods/<mod>/event/actions/` etc.). For event plugins, `get_class_map` **keeps the first** class with a given `name` and logs a warning, so a mod *cannot* replace a core action. For core effects/conditions, `tuxemon/core/core_manager.py` does `classes.update(mod_plugins)`, so a mod **does** override. |

**In practice there is one mod.** `tuxemon/config.py` line 178 hard-codes
`self.mods = ["tuxemon"]`, and `mods/db_config.yaml` lists only
`active_mods: [tuxemon]`. The three official stories (Spyder, Xero, Eclipse /
Waves of Chaos, see `docs/mods.md`) are **not** separate mods. They live inside
`mods/tuxemon/` and are told apart by a map property, `scenario` (see §4).

Note a drift: `mods/tuxemon/conditions/README.yaml` says a mod condition
"will override the core condition with the same name". That is true for core
conditions (`core_manager.py`), not for event conditions (`plugin.py`).

---

## 2. The database

### Config

`mods/db_config.yaml` maps each table to a pydantic model class
(`model_map`), names the extensions (`.json`, `.yaml`), and lists which mod
gives which table. Loaded and checked by `DatabaseConfig`
(`tuxemon/database/config.py`).

### The tables (21)

From `mods/db_config.yaml` `model_map`. Models are in `tuxemon/db.py`.

| Table | Model | Folder | What |
|---|---|---|---|
| monster | `MonsterModel` | `db/monster/` (411) | Species, moveset by level, evolutions, types, catch rate, sounds |
| technique | `TechniqueModel` | `db/technique/` (274) | Moves: power, accuracy, effects, target, animation |
| item | `ItemModel` | `db/item/` (230) | Conditions + effects, where usable, cost |
| npc | `NpcModel` | `db/npc/` (125 files) | Look (template), speech profile, combat, audio |
| encounter | `EncounterModel` | `db/encounter/` | Wild monster tables, gated by variables |
| environment | `EnvironmentModel` | `db/environment/` | Battle background, HUD, battle music |
| economy | `EconomyModel` | `db/economy/` | Shop stock and prices, gated by variables |
| dialogue | `DialogueModel` | `db/dialogue/` | Dialogue box *styles* (colours, border), not lines |
| mission | `MissionModel` | `db/mission/` | Quests with steps, prerequisites, branching |
| faction | `FactionModel` | `db/faction/` | Groups, ranks, reputation |
| status | `StatusModel` | `db/status/` | Battle statuses |
| element | `ElementModel` | `db/element/` | Types and type chart |
| taste, shape, flair | `TasteModel`, `ShapeModel`, `FlairModel` | one file each | Monster traits |
| template | `TemplateModel` | `db/template/` | Sprite templates for NPCs |
| music, sounds | `MusicModel`, `SoundModel` | `db/music/`, `db/sounds/` | Slug → file |
| animation | `AnimationModel` | `db/animation/` | Animation sets |
| terrain, weather | `TerrainModel`, `WeatherModel` | one file each | World modifiers |

### File format

- One YAML (or JSON) file per row, **or** a list of rows in one file. Both are
  accepted by `load_files` in `tuxemon/database/loader.py`. Example list file:
  `mods/tuxemon/db/npc/azure_npcs.yaml`.
- Every row must have a `slug`. A row without one is logged and skipped
  (`load_dict`).
- Many files start with a comment block that documents every field, e.g.
  `mods/tuxemon/db/economy/cotton_scoop.yaml`,
  `mods/tuxemon/db/mission/spyder.yaml`, `mods/tuxemon/db/faction/spyder_enforcer.yaml`.

### Short real examples

Monster, `mods/tuxemon/db/monster/rockitten.yaml` (cut):

```yaml
slug: rockitten
species: cute_boulder
moveset:
- level_learned: 1
  technique: ram
- level_learned: 4
  technique: mudslide
evolutions:
- at_level: 24
  monster_slug: rockat
types: [earth]
shape: hunter
stage: basic
catch_rate: 100.0
txmn_id: 1
```

Technique, `mods/tuxemon/db/technique/acid.yaml` (cut):

```yaml
slug: acid
effects:
- type: damage
power: 1.4
accuracy: 1
recharge: 2
target: {enemy_monster: true, own_monster: false}
types: [venom]
use_tech: combat_used_x      # a msgid
visuals: {animation: drip_orange}
```

Item, `mods/tuxemon/db/item/potion.yaml` (cut). Note that items reuse the
same "condition list + effect list" idea as map events:

```yaml
slug: potion
conditions:
- type: current_hp
  parameters: ['<', '1.0']
  operator: is
effects:
- type: heal
  parameters: ['50', fixed]
usable_in: [MainCombatMenuState, WorldState]
cost: 100
```

NPC, `mods/tuxemon/db/npc/allie.yaml`:

```yaml
slug: allie
speech:
  profile:
    default: {}
template:
  sprite_name: omnichannelallie
  combat_sheet: goth_rose
  slug: heroine
```

Encounter, `mods/tuxemon/db/encounter/spyder_route1.yaml` (cut). Wild
monsters are gated by game variables:

```yaml
monsters:
- monster: pairagrin
  encounter_rate: 3.5
  level_range: [2, 4]
  variables:
    - key: daytime
      value: "true"
```

Mission, `mods/tuxemon/db/mission/spyder.yaml` (cut): a quest is a small graph
of steps, each done when game variables match.

```yaml
- slug: spyder_maniac_achievement1
  prerequisites:
    - key: maniac_achievements
      value: "yes"
  steps:
    start_validation:
      order: 0
      conditions: {key: maniac_achievements, value: "yes"}
      next_steps: [fossil_check, shammer_check]
```

### Validation

- Each table row is built as a **pydantic model** (`ModelLoader.load` in
  `tuxemon/database/loader.py`). Range checks use `Field(ge=, le=)`, often
  from tuning files (e.g. `catch_rate` bounds from `config_monster` in
  `MonsterModel`, `tuxemon/db.py` line 1230).
- **Cross-references are checked in the models.** `tuxemon/db.py` imports a
  global `validator as has` (line 31) and its 95 `field_validator`s call
  `has.db_entry("technique", slug)`, `has.translation(msgid)`,
  `has.file(path)` and `has.size(path, size)`. So a monster that names a
  missing technique, an item whose sprite is the wrong size, or a name with no
  msgid fails at load time. The helper is `tuxemon/database/validator.py`.
- Full load happens at game start: `core_init` in `tuxemon/prepare.py` calls
  `db.load()`. A ValidationError is raised when `validate=True`
  (`ModData._validate_and_load`).
- There is also `tuxemon/database/validate_mod_data.py` (preload + load, then
  checks no table is empty).
- Map events are pydantic models too: `EventObject`, `SpatialCondition`,
  `ParameterizableRule`, `Behavior`, `BoundingBox` (`tuxemon/db.py` lines
  265–370). But only their *shape* is checked, not whether the action name
  exists (see §8).

---

## 3. Maps and events

### Where events live

Two places, merged at load (`tuxemon/map/loader.py`):

1. **Tiled objects** in the `.tmx`. An object whose `type` is `event` or
   `init` is an event (`TMXMapLoader.load_events_and_inits`). Its box is the
   object's rectangle in tiles. Its custom properties named `cond…`, `act…`
   and `behav…` are read in **natural sort order** (`natsorted`, so `act2`
   before `act10`) by `load_event`.
2. **YAML files** next to the map. `MapLoader.resolve_yaml_files` loads
   `<map>.yaml` and, if the map has a `scenario` property, also
   `maps/<scenario>.yaml`. Format: `events: {<name>: {type, x, y, width,
   height, priority, timeout, delay, conditions: [...], actions: [...],
   behav: [...]}}` (`YAMLEventLoader.load_events`). Only YAML can set
   `priority`, `timeout` and `delay`.

Object counts over all `.tmx` at this commit: 3,686 `event`, 6 `init`, 4,389
`collision`. **There is no `interact` type in the code**, though the wiki
page https://wiki.tuxemon.org/Map_Events still describes one. "Interact" is
now written as conditions: `is char_facing_tile player` + `is button_pressed
INTERACT`, or the `talk` behaviour.

### The string syntax

`tuxemon/script/parser.py`:

- Condition: `<is|not> <name> <arg1>,<arg2>,...`
- Action: `<name> <arg1>,<arg2>,...`
- Behaviour: `<name> <args>`
- Commas can be escaped with `\,`. Every arg is a string; each plugin casts
  its own (`cast_dataclass_parameters` in `tuxemon/tools.py`).
- `not` simply inverts: `ConditionEvaluator.evaluate` returns
  `result == condition.is_expected` (`tuxemon/event/running.py`).

### A real example (TMX)

`mods/tuxemon/maps/spyder_paper_town.tmx`, object 155 "Stop!" — the guard who
stops you leaving town without a monster:

```xml
<object id="155" name="Stop!" type="event" x="208" y="16" width="32" height="16">
 <property name="act1"  value="lock_controls"/>
 <property name="act10" value="char_stop player"/>
 <property name="act20" value="create_npc spyder_dante,15,8"/>
 <property name="act30" value="pathfind_to_char player,spyder_dante,right"/>
 <property name="act40" value="translated_dialog spyder_papertown_stopthere"/>
 <property name="act50" value="pathfind player,13,3"/>
 <property name="act80" value="remove_npc spyder_dante"/>
 <property name="act81" value="unlock_controls"/>
 <property name="cond1" value="is char_at player"/>
 <property name="cond2" value="is party_size player,less_than,1"/>
</object>
```

Note the gaps (`act10`, `act20`): the team numbers by tens so lines can be
inserted. `scripts/renumber_events.py` re-numbers a map by tens.

### Behaviours = macros

A `behav` line expands into extra conditions and actions before the event
runs (`tuxemon/event/eventbehavior.py` `expand_behavior`; added in
`EventEngine._evaluate_and_queue_event` and `start_event`). Only two exist:

| Behaviour | Expands to | File |
|---|---|---|
| `talk <npc>` | conds `char_facing_char player,<npc>` + `button_pressed INTERACT`; first act `char_face <npc>,player` | `tuxemon/event/behaviors/talk.py` |
| `door <char>,<map>,<x>,<y>,<dir>` | conds `char_at` + `char_facing`; acts `transition_teleport`, `char_face` | `tuxemon/event/behaviors/door.py` |

`talk` is used 623 times in the maps; `door` is not used in any map at this
commit.

### Built-in conditions (65, from `tuxemon/event/conditions/`)

| Group | Names |
|---|---|
| Variables | `variable_set`, `variable_is`, `variable_highest`, `variable_lowest`, `one_of`, `true` |
| Position / facing | `char_at`, `char_at_position`, `char_in`, `char_in_boundary`, `char_facing`, `char_facing_char`, `char_facing_tile`, `char_moved`, `camera_at`, `to_use_tile`, `tile_property_updated` |
| Characters | `char_exists`, `char_defeated`, `char_healed`, `char_gender`, `char_sprite`, `check_char_parameter` |
| Party / monsters | `has_monster`, `party_size`, `party_status`, `party_infected`, `check_party_parameter`, `check_evolution`, `check_max_tech`, `has_tech`, `monster_flair`, `has_kennel`, `kennel` |
| Items / money | `has_item`, `has_bag`, `money_is`, `bill_exists`, `bill_is` |
| Battle | `battle_outcome`, `battle_outcome_count` |
| Input | `button_pressed`, `button_held`, `button_count`, `button_combo`, `afk_state` |
| World / time | `location_inside`, `location_name`, `location_type`, `environment_is`, `celestial_is`, `time_is`, `cooldown_days`, `timestamp_cooldown`, `check_world`, `current_state`, `music_playing`, `check_teleport_faint` |
| Progress systems | `check_mission`, `faction_reputation`, `tracker`, `step_tracker`, `has_tuxepedia`, `tuxepedia` |

### Built-in actions (185, from `tuxemon/event/actions/`), grouped

| Group | Names (abridged where marked) |
|---|---|
| Variables | `set_variable`, `clear_variable`, `copy_variable`, `format_variable`, `variable_math`, `random_integer`, `set_random_variable`, `input_variable` |
| Text / choice | `translated_dialog`, `translated_dialog_choice`, `cipher_dialog`, `set_cipher`, `update_cipher`, `choice_item`, `choice_monster`, `choice_npc`, `menu`, `info`, `set_bubble`, `print` |
| Characters | `create_npc`, `remove_npc`, `char_face`, `char_face_char`, `char_look`, `char_move`, `char_walk`, `char_run`, `char_stop`, `char_speed`, `char_wander`, `char_patrol`, `char_position`, `char_talk`, `char_plague`, `pathfind`, `pathfind_to_char`, `set_char_attribute`, `modify_char_attribute`, `set_template`, `set_appearance_layer`, `rename_player`, `set_char_birthday`, `set_facing_mode` |
| Movement / maps | `teleport`, `transition_teleport`, `transition_teleport_return`, `teleport_faint`, `set_teleport_faint`, `add_collision`, `remove_collision`, `update_tile_properties`, `set_layer`, `play_map_animation`, `play_tile_animation`, `manage_map_cache`, `boundary_move`, `boundary_resize`, `boundary_set` |
| Control flow | `call_event`, `wait`, `lock_controls`, `unlock_controls`, `change_state`, `remove_state`, `quit`, `quit_world`, `load_yaml` |
| Camera / screen / sound | `camera_*` (6), `fade_in`, `fade_out`, `screen_transition`, `start_cinema_mode`, `stop_cinema_mode`, `change_bg`, `change_bg_char`, `change_bg_monster`, `play_music`, `pause_music`, `unpause_music`, `fadeout_music`, `play_sound`, `unload_sound`, `rumble`, `rumble_pattern` |
| Battle / encounters | `start_battle`, `start_double_battle`, `set_battle`, `random_battle`, `random_encounter`, `random_horde`, `wild_encounter` |
| Party / monsters | `add_monster`, `remove_monster`, `random_monster`, `get_party_monster`, `get_player_monster`, `set_monster_*` (7), `modify_monster_*` (3), `give_experience`, `evolution`, `add_tech`, `remove_tech`, `overwrite_tech`, `learn_tech_by_method`, `rename_monster`, `store_monster`, `withdraw_monster`, `show_monster`, `set_party_attribute`, `set_party_status`, `replace_party_from_yaml`, `replace_techs_from_yaml`, ... |
| Items / money / shops | `add_item`, `random_item`, `add_held_item`, `remove_held_item`, `set_money`, `modify_money`, `transfer_money`, `open_shop`, `set_economy`, `set_price_policy`, `set_bill`, `modify_bill`, `adjust_bill_penalty`, `crafting_station`, `trading` |
| Progress systems | `set_mission`, `set_tuxepedia`, `clear_tuxepedia`, `add_tracker`, `remove_tracker`, `add_step_tracker`, `remove_step_tracker`, `modify_faction_reputation`, `change_faction_membership`, `open_journal`, `add_contacts`, `modify_contacts`, `remove_contacts` |
| Saves | `save_game`, `load_game`, `autosave`, `save_timestamp` |
| World | `set_weather`, `load_weather`, `set_environment`, `update_time`, `tune_radio`, `daycare`, `create_kennel`, `clear_kennel`, `access_pc`, `quarantine`, ... |
| Debug / input | `input_record`, `input_playback`, `input_save`, `input_load`, `afk_threshold` |

Full list: `ls tuxemon/event/actions/`; generated docs:
`docs/handcrafted/action_list.rst`, `docs/handcrafted/condition_list.rst`.

### How the engine runs events, per frame

`tuxemon/event/eventengine.py`, called from `base_client.py` line 252
(`self.event_engine.update(time_delta)`) every frame:

1. `check_global_conditions()` — global events, sorted by priority.
2. `check_conditions()` — every `init`, then every `event` on the current map.
   For each one, **all** its conditions (plus behaviour conditions) are tested.
   Logical AND, no OR inside one event. An event with no conditions never
   starts.
3. **All matching events start, not just the first.** There is no "first
   match wins". The only guard is: an event already running is not started
   again (`running_events` is keyed by event id).
4. `update_running_events(dt)` — each running event steps through its action
   list (`RunningEvent.process` in `tuxemon/event/running.py`). Actions run
   **one at a time, in order**. Instant actions chain in the same frame. An
   action that waits (dialog, walk, `wait`) keeps the event on that action
   until it calls `stop()`. Several events can be running side by side.
5. An `init` event is removed from the map after it starts
   (`start_event` calls `remove_init`), so it runs once per map load.
   An `event` is checked again every frame. **If its conditions are still
   true after it finishes, it runs again.** So every event must switch
   itself off: set a variable, move the player away, or depend on an edge
   input like `button_pressed`. Real self-latches: "Play Music" uses
   `not music_playing music_town_theme`; "Create Rockitten" uses
   `not char_exists spyder_rockittenfrolicking`
   (`mods/tuxemon/maps/spyder_paper_town.tmx`).
6. Order: map events are sorted by `priority` (high first) in
   `MapManager.set_events` (`tuxemon/map/manager.py`). TMX events always have
   priority 0, so in practice order is file order. Order matters little,
   since all matches start.
7. A map change resets the engine: running events are dropped
   (`EventEngine.reset`, called from `tuxemon/map/transition.py` line 77).
   If an action causes a map change, the frame loop stops at once.
8. Safety: optional `timeout` and `delay` per event; an action budget per
   frame (`len(actions)+1`) so a broken event yields instead of hanging.

---

## 4. Story progress

### The mechanism: string flags in the player's game variables

- One flat key/value store per player: `game_variables`
  (`tuxemon/game_variables.py`, `PlayerVariablesManager`; there is also a
  world scope, `WorldVariablesManager`).
- Written by `set_variable key:value[,key:value]`
  (`tuxemon/event/actions/set_variable.py`). Values are strings.
- Read by `is/not variable_set key[:value]`
  (`tuxemon/event/conditions/variable_set.py`: false if the key is missing)
  and `variable_is a,op,b` for numbers
  (`tuxemon/event/conditions/variable_is.py`).
- The engine also writes some: e.g. `battle_last_result` is set after a battle
  (`tuxemon/combat/utils.py` line 223), and `translated_dialog_choice`
  writes the chosen option into a named variable
  (`tuxemon/event/actions/translated_dialog_choice.py` line 44).
- The **database** reads the same flags: encounters, shop stock, missions and
  faction ranks carry `variables:` lists (`GameCondition` in `tuxemon/db.py`;
  examples in §2).
- Scale: the Spyder maps set 221 distinct variable names; there are 1,401
  `variable_set` checks across all maps.

### How NPCs, lines and doors change

Not by changing the NPC. **By writing one event per story state on the same
spot**, each gated by flags. Only the matching one fires.

**Gate 1 — a sign changes text.** `mods/tuxemon/maps/spyder_paper_town.tmx`,
objects 141 and 157, both at x=256 y=64:

```
"Sign for Daycare, Before Opening":  not variable_set seentimber:yes  -> translated_dialog spyder_papertown_daycare1
"Sign for Daycare, After Opening":   is  variable_set seentimber:yes  -> translated_dialog spyder_papertown_daycare2
```

**Gate 2 — an exit opens.** Same map, objects 142/143 "Teleport to Route 1":
the teleport has `cond3 = is variable_set firstfightdue:no`. Until the first
fight is done, stepping there does nothing (and object 155 "Stop!" pushes you
back while `party_size < 1`). Choosing a starter (objects 219–223 "Chosen - …")
sets `firstfightdue:yes`. The fight (object 224 "First Fight - Start",
`cond1 = is variable_set firstfightdue:yes`) ends with
`set_variable firstfightdue:no` and `set_variable firstfightend:yes`; two
follow-up events "First Fight - Win/Lose" (objects 225/226) branch on
`battle_last_result:won` and clear `firstfightend`.

**Gate 3 — an NPC's menu grows.** Same map, objects 203–205
"Talk Captain - Flower / Timber / Candy": three `talk spyder_captain` events, gated by
`seentimber` and `seencandy`. Each offers a longer
`translated_dialog_choice paper_town:leather_town:flower_city[:timber_town[:candy_port]],rivergoto`.

**NPC presence** is also flag-driven: "Create Rockitten" (object 158) runs
`create_npc` only when `is variable_set captainreturns:yes`; "Sign Repairs"
(object 134) creates a blocking sign only while `not variable_set
captainreturns:yes`. Because saves do not keep map objects (§7), every map
rebuilds its NPCs from flags each time it loads.

### Chapters or acts?

- **No chapter or act concept in the engine.** A search for "chapter" in
  `tuxemon/` and `mods/` finds nothing relevant.
- The closest things:
  - **Scenario** = a whole campaign. Map property `scenario` (99 maps say
    `spyder`, 80 `xero`, 23 `eclipse`). It pulls in a shared
    `maps/<scenario>.yaml` of campaign-wide events (e.g.
    `mods/tuxemon/maps/spyder.yaml`: "Allow Swim" once `swimming:yes`,
    cheat codes, bills). The player picks one in
    `mods/tuxemon/maps/start_tuxemon.yaml` with
    `translated_dialog_choice spyder_campaign:xero_campaign:water_campaign,scenario_choice`.
  - **Missions** (`db/mission/`) = small quest graphs over flags.
  - Story beats are just flag names chosen by hand (`seentimber`,
    `seencandy`, `captainreturns`). Nothing lists them or orders them.

---

## 5. Dialogue and text

- **Every line lives in gettext `.po` files**, keyed by a msgid slug:
  `mods/tuxemon/l18n/<locale>/LC_MESSAGES/base.po`. 14 locales ship
  (`cs_CZ` … `zh_CN`). English is the master
  (`mods/tuxemon/l18n/README.md`; translation is done on Weblate).
- Example (`base.po` line 12064):
  ```po
  msgid "spyder_papertown_stopthere"
  msgstr ""
  "Hey! What do you think you're doing?\n"
  " It's not safe to go into the wilds unless you have a tuxemon.\n"
  " Come buy one from our shop."
  ```
- An event shows a line with `translated_dialog <msgid>[,avatar][,position]
  [,h_align][,v_align][,style]` (`tuxemon/event/actions/translated_dialog.py`).
  The action opens a dialog state and **waits until it closes**
  (`update` stops when `DialogState` is gone), so the next action does not
  run early. Long text is paginated (`TextFormatter.paginate_translation`).
- Placeholders such as `${{name}}`, `${{money}}`, `${{map_name}}` are filled at
  show time (`tuxemon/ui/text_formatter.py` lines 67–89).
- A missing msgid is shown raw and logged as a warning (same file). Data
  fields that hold msgids are checked at load by `has.translation`
  (§2).
- Box looks are data: `db/dialogue/dialogue.yaml` holds named styles
  (colours, border image).
- NPCs can carry canned lines by situation and by map:
  `DialogueContent` (`greeting`, `idle`, `farewell`, `pre_battle`,
  `post_battle_win`, …) and `DialogueProfile.location_based`
  (`tuxemon/db.py` lines 2066–2125). Most NPC files leave this empty
  (`default: {}`), and story talk is done with map events.
- Translation pipeline: `.po` files are compiled to `.mo` into the user cache
  at start-up (`TranslatorManager.collect_and_compile_translations`,
  `tuxemon/locale/locale.py`), with fallback to `en_US`
  (`tuxemon/locale/translator.py` line 13). Each mod's `l18n/` folder is a
  root (`fetch_all_l18n_roots`).

---

## 6. Extension: new conditions and actions as plugins

- **Contract.** An action is a dataclass subclassing `EventAction`
  (`tuxemon/event/eventaction.py`) with a class attribute `name` that matches
  the map string, typed fields for parameters, and `start(session)`. Optional
  `update(session, dt)` for multi-frame work, which must end with `stop()`.
  A condition subclasses `EventCondition`
  (`tuxemon/event/eventcondition.py`) with `name` and `test(session) ->
  bool`. A behaviour subclasses `EventBehavior` and returns
  `(conditions, actions)` from `expand`.
- **Parameter typing.** Map args are strings; `cast_dataclass_parameters`
  casts them to the dataclass field types (`int`, `float`, or even model
  types like `Monster`), as described in the `EventAction` docstring.
- **Discovery.** `PluginManager.from_directory` (`tuxemon/plugin.py`) scans
  folders for `.py` files, imports them, and keeps classes that subclass the
  interface and whose module path contains `event.actions`,
  `event.conditions`, etc. (`PLUGIN_INCLUDE_PATTERNS` in
  `tuxemon/constants/paths.py`). Folders = the core folder plus
  `mods/<mod>/event/<category>/` for every mod folder
  (`get_plugin_paths`). The result is a map from `name` (and full module
  path) to class (`get_class_map`).
- **Rules for authors** (`tuxemon/event/README.md`): one action or condition
  per file; do not import from outside `tuxemon.event`.
- Same pattern for CLI commands (`mods/tuxemon/commands/`), game states
  (`tuxemon/state/loader.py`), and item/technique effects and conditions
  (`tuxemon/core/core_manager.py`, overridable from a mod).
- The wiki page https://wiki.tuxemon.org/Creating_Custom_Events (2017)
  describes the old "plain method in `core.components.event`" API. Ignore it.

---

## 7. Saves

Model: `SaveData` in `tuxemon/save_system/save_state.py`. Written as JSON
(`tuxemon/save_system/save.py`, `SaveMethod.JSON`), optionally compressed.

| Part | Holds |
|---|---|
| `version` | Save format number, now `SAVE_VERSION = 3` |
| `npc_state` (the player) | position and `tile_pos`, `current_map`, `facing`, **`game_variables`**, party `monsters`, `items`, money, `missions`, `tuxepedia`, relationships, boxes (`monster_boxes`, `item_boxes`), daycare, trackers, step trackers, `teleport_faint`, appearance, name, steps |
| `world_state` | faction manager state, menu flags |
| `session_state` | uuid, start time, play time |
| `shop_stock` | remaining stock per shop |
| `persistent_state` | other NPC states that must persist |
| `screenshot`, `time` | for the load menu |

- **What it does not hold:** map objects, running events, which events have
  fired. The map is rebuilt from its events and the flags on load. Progress
  *is* the flags.
- Slots: autosave slot 0 (only written by the `autosave` action) plus user
  slots 1–3 (`docs/save_system.md`).
- Old saves are upgraded step by step: `upgrade_from_vN_to_vN+1` functions
  and field migrations (renamed monster or technique slugs) in
  `tuxemon/save_system/save_upgrader.py`.

---

## 8. Tools and tests

### CI

`.github/workflows/test.yml`: lint (`tox -e format`, `tox -e lint`, i.e. ruff),
then pytest on Python 3.10–3.14 (`tox -e py3`), then a **"Validate Database"**
job that runs `python -c "import tuxemon.database.runtime"`.
Caveat: `tuxemon/database/runtime.py` only bootstraps, and bootstrap only
*preloads* raw rows (`Validator.__init__` calls `db.preload()`); the pydantic
`db.load()` happens in `tuxemon/prepare.py` `core_init`, and in tests that
import game objects. So that CI job alone may not run every model check.
`.github/workflows/python-app.yml` also runs `scripts/test_imports.py`.

### Content tests (pytest, 221 test files in `tests/tuxemon/`)

- `tests/tuxemon/test_folder_maps_tmx.py` reads every `.tmx` as XML and
  checks: `map_type` is a known type (`mods/map_types.yaml`); object ids are
  integers and unique; every object type starts with `init`, `collision` or
  `event`; property names are region keys or `act<N>`/`cond<N>`/`behav<N>`;
  no duplicate property names; every `cond` value starts with `is`/`not`;
  every `transition_teleport` target map exists; sizes and positions are
  multiples of 16.
- `tests/tuxemon/test_folder_maps_yaml.py` does the same for YAML event files
  (event type, labels, coordinates, conditions start with `is `/`not `,
  teleport targets exist, collision attributes).
- Engine tests: `test_event_engine.py`, `test_running_event.py`,
  `test_event_parser.py`, `test_event_loader_map.py` (+ a fixture YAML),
  `test_translator_po.py`, and many more.
- `tests/tuxemon/conftest.py` fails the run if a parametrized case has no id.

### What is *not* tested (gaps)

From reading the two map tests: no check that every action or condition
**name** used in a map exists, that its **arg count/types** fit, that every
`translated_dialog` msgid exists in `base.po`, that every `create_npc` slug is
in the NPC table, or that a flag that is read is ever set. A typo in a map
shows up only as a runtime warning (`EventCondition "x" not implemented` in
`eventcondition.py`, `No translation found for key` in
`translated_dialog.py`).

### Scripts (`scripts/`, optional, untested by rule — `scripts/README.md`)

`renumber_events.py` (renumber `act`/`cond` by tens), `yamlify_map_script.py`
(move events from TMX to YAML), `snap_map.py` (snap boxes to the grid),
`verify_monsters.py`, `validate_monster_evolutions.py`,
`verify_master_locale.py`, `compare_locales.py`, `po_beautifier.py`,
`yaml_beautifier.py`, `make_map_migration.py` (tileset migration).

---

## 9. What to lift into a small browser engine, and what not to copy

Context: a JavaScript, turn-based, Pokemon-style RPG for a handheld browser,
with content compiled from story sources into data packs.

### Lift these (10 rules)

1. **One event = a box + a list of conditions (AND) + a list of actions run in
   order.** Tuxemon's whole story runs on this one shape
   (`EventObject`, `tuxemon/db.py`; `RunningEvent`,
   `tuxemon/event/running.py`). Keep it as plain data in the pack.
2. **Conditions and actions are a registry of named plugins with typed
   parameters.** The name in data maps to one module; each module declares
   its parameters; args are cast and checked against them
   (`EventAction` docstring, `cast_dataclass_parameters`). In JS: one file per
   verb exporting `{name, params, start, update?}` and `{name, params, test}`.
3. **Actions may span frames, and the next one waits.** A dialog or a walk
   holds the event until it calls `stop()`; instant actions chain in one frame;
   a per-frame action budget stops runaway loops (`RunningEvent.process`).
4. **Story state is one flat flag store, and it is the save.** Doors, signs,
   NPCs and menus change by having one event per state, gated by flags
   (§4 gates 1–3). The save holds flags, party, bag and position — not map
   objects (`SaveData`). Small, robust saves.
5. **Lines are keyed, never inline.** Events name a msgid; the text lives in
   a separate string table with fallback and placeholders
   (`translated_dialog`, `base.po`, `text_formatter.py`). The compiler can
   emit one table per language.
6. **Macros that expand at build time.** `talk` and `door` expand into plain
   conditions and actions (`tuxemon/event/behaviors/`). Do the expansion in
   the compiler, not at runtime, so the engine only sees primitives.
7. **Data rows validated by schema, with cross-references.** Pydantic models
   plus `has.db_entry` / `has.translation` / `has.file` checks
   (`tuxemon/db.py`). In our case: run these in the compiler and fail the
   build.
8. **Data gates use the same flags.** Encounters, shop stock and missions take
   `variables:` conditions (`db/encounter/spyder_route1.yaml`,
   `db/economy/`), so content changes with the story without code.
9. **Map-load events run once; scenario-wide events live in one shared
   file.** `init` = once per map load; `maps/<scenario>.yaml` = rules for the
   whole campaign (`MapLoader.resolve_yaml_files`).
10. **Versioned saves with step-by-step upgraders, and content tests that load
    every map.** `save_upgrader.py` and `test_folder_maps_tmx.py` are cheap and
    pay back fast.

### Do not copy these

- **"Every match fires, every frame, again and again."** It forces every event
  to switch itself off by hand (`not music_playing`, `not char_exists`), and
  two overlapping events on one tile both fire. For a story game, prefer an
  explicit trigger kind per event (on-enter, on-talk, on-load, on-flag-change)
  and a clear rule ("first match wins" per tile + trigger, in source order).
  Polling every condition of every event each frame is also wasted work on a
  handheld.
- **Untyped string flags with hand-picked names and `:yes`/`:no` values.**
  221 flags in one campaign, no list of them, no check that a read flag is
  ever written. Declare flags (and chapters/beats) in the story source; let
  the compiler reject unknown ones and flags that are read but never set.
- **Logic hidden in Tiled custom properties** (`act10`, `cond2`, natural
  sort, renumber script). Keep Tiled for geometry and named spots; write the
  logic in the story source and join them by name at compile time.
- **Runtime-only discovery of typos.** Unknown action names, wrong arg counts
  and missing msgids are only warnings at runtime in Tuxemon (§8 gaps). Our
  compiler should make each one a build error.
- **Three different override rules** (assets last-wins, data field-merge,
  event plugins first-wins). If we ever stack packs, pick one rule. And do not
  build mod stacking at all until a second game needs it — Tuxemon itself runs
  with one hard-coded mod (`tuxemon/config.py` line 178).
- **A 185-action vocabulary.** Much of it is for side systems (bills,
  radio, plague, factions, kennels). Start with the verbs our story uses and
  add only when a beat needs one.
- **Loading and validating everything at boot.** Tuxemon parses YAML, runs
  pydantic and compiles `.po` files on start-up (`prepare.py`,
  `locale.py`). On a handheld, ship prebuilt, prevalidated packs and do no
  schema work at runtime.
- **No chapter concept.** Tuxemon has none (§4). We want one: a chapter or
  beat should be a first-class value the compiler knows, not a flag name.
- **Docs that drift from the code.** The wiki and readthedocs still describe
  removed features (`interact` type, old plugin API). Generate the verb
  reference from the plugin modules themselves, as
  `docs/ext/script_documenter.py` tries to do, and check it in CI.
