# Unreal Tournament (1999): how the engine and the content were kept apart

*Research note, 30 Nov 2026. Written for the author of CinderKing, who is not a programmer. Sources are cited inline as links. Anything I could not confirm is marked **(unverified)**.*

---

## The short version

Unreal Tournament (UT) was made in about 18 months by around 16 people. It sat on an engine Tim Sweeney had spent roughly three years building for *Unreal* (1998). The engine was split cleanly in two:

- a small, fast **core written in C++**: drawing, physics, sound, networking, loading files;
- a much larger layer of **game rules written in UnrealScript**, a language Sweeney invented. About 90% of UT's gameplay code lived there.

All of it, script and maps and pictures and sounds, was stored in **packages**: self-contained files the engine loads by name. The editor the team built the game with, UnrealEd, went on the disc. So every buyer had the full tool set, and the game became, in the postmortem's words, "a mod-creation system out of the box."

For CinderKing the main lesson is that Epic's setup worked because the core was **fixed and boring** while everything that varied was **content, loaded by name and checked by tools**. CinderKing already goes further than Epic did by keeping content as pure data, with no scripting language at all. The sections below explain what to copy, what to avoid, and where UT's history hints at trouble ahead.

---

## 1. Team and timeline

**Unreal (1998).** Epic MegaGames (Tim Sweeney's company, in the US) and Digital Extremes (James Schmalz's studio, in London, Ontario) developed it together. GT Interactive published it in May 1998. Sources disagree on when work began, 1994 or 1995 ([PC Games](https://www.pcgames.de/Unreal-Spiel-40639/Specials/unreal-Engine-Spiele-1294786/) says 1994; [Wikipedia on the engine](https://en.wikipedia.org/wiki/Unreal_Engine) says Sweeney began the engine in 1995), so the start year is **(unverified)**. Wikipedia credits James Schmalz and Cliff Bleszinski as designers.

The engine grew out of the editor. Sweeney tells the story in a 2017 interview: Schmalz had built a 3D renderer and was placing objects by hand-building the map's internal structure. Sweeney's reaction was "this is not how we do things… I'll write an editor." He meant only to write an editor and hook it up to James's renderer, and the rest of the engine grew from there ([Game Developer, Classic Tools Retrospective](https://gamedeveloper.com/design/classic-tools-retrospective-tim-sweeney-on-the-first-version-of-the-unreal-editor)). Sweeney had already built editing tools into his earlier shareware games, *ZZT* (1991) and *Jill of the Jungle* (1992) ([Wikipedia, Unreal Engine](https://en.wikipedia.org/wiki/Unreal_Engine)).

**Unreal Tournament (1999).** The primary source is Brandon Reinhart's postmortem ([Game Developer / Gamasutra](https://gamedeveloper.com/programming/postmortem-epic-games-i-unreal-tournament-i-), also reprinted in the O'Reilly book [*Postmortems from Game Developer*](https://www.oreilly.com/library/view/postmortems-from-game/9781578202140/14_Chapter_08.xhtml)):

- **Size and cost:** about 16 developers, a budget of about $2 million, 18 months, and 350,000 lines of C++ and UnrealScript.
- **How it started:** in summer 1998 the team began an *add-on* for Unreal, mainly to fix its weak multiplayer. In November 1998, after talks with GT Interactive, Mark Rein proposed making it a standalone game. Its working title was "Unreal: Tournament Edition."
- **Who did what:**
  - *Epic supplied the programmers and most content designers:*
    - Tim Sweeney: networking and engine fixes
    - Steve Polge: bot AI and the new game types (Capture the Flag, Domination)
    - Jack Porter: menus and browser, decals, terrain
    - Erik de Neve: level-of-detail and animation
    - Reinhart: single-player ladder, HUDs and tutorials
  - *Digital Extremes supplied level designers, a sound designer and texture artists.*
  - *Lead designers:* Cliff Bleszinski (Epic) and James Schmalz (Digital Extremes).
  - *Art director:* Shane Caudle.
  - *Famous maps:* Cedric "Inoxx" Fiorentino built CTF-Face.
- **Release:** gold master on 16 November 1999, shipped in North America on 22 November ([Wikipedia, Unreal Tournament](https://en.wikipedia.org/wiki/Unreal_Tournament)). It shipped with roughly 45–50 maps.

**Things that went wrong**, per Reinhart:
- There was no central design document.
- Working across two countries was hard, and a planned Epic–Digital Extremes merger fell through, which hurt morale.
- There were too few artists, so level designers did their own texturing.
- The editor's Visual Basic front end was "fragile and very old." Nobody dared add features to it.

**The most important thing that went right** was the modular, object-oriented engine. Sweeney and Polge could rework the networking for the whole project without breaking anyone else's work.

---

## 2. The engine/content split

### What lived where

Sweeney's *UnrealScript Language Reference* (Epic, last updated 21 Dec 1998, [mirror at OldUnreal](https://www.oldunreal.com/editing/UnrealScript.htm)) sets out the division:

- **Native C++** was for anything heavy or low-level: rendering, collision and physics, sound, file loading, the network transport. These pieces sit in compiled libraries (DLLs).
- **UnrealScript** was for game rules. Weapons, pickups, monsters, doors, triggers, scoring, game types, menus and bots are all classes written in script. A script can call C++ functions (marked `native`), and C++ can call script.

Sweeney admits the cost openly. UnrealScript is "a slow language compared to C/C++," roughly 20 times slower. His advice was to write scripts that are "mostly idle" and leave the routine work, such as moving every object every frame, to the C++ physics. In a typical level, script took 5–10% of the processor.

The goal, in his words, was to "enable rich, high level programming in terms of game objects and interactions rather than bits and pixels" ([same doc](https://www.oldunreal.com/editing/UnrealScript.htm)).

### Why invent a language at all

Sweeney tried the Java of the time and turned it down, because "Java offered no programming benefits over C/C++ in the Unreal context" and it was too slow. He wanted a language with game ideas built in, things ordinary languages lack ([UnrealScript reference, UE2 edition on UDN](https://docs.unrealengine.com/udk/Two/UnrealScriptReference.html); [UnrealWiki copy](https://unrealarchive.org/wikis/unreal-wiki/Legacy:UnrealScript_Language_Reference/Introduction.html)):

- **Time.** "Latent" commands such as `Sleep(2)` or `FinishAnim()` let a script wait for game time to pass without freezing the game. A door script can read like a recipe: *open, wait two seconds, close.*
- **States.** Each object can be in named states, such as a guard that is `Idle`, `Alert` or `Attacking`. The same event, like hearing a noise, does different things in each state. Sweeney also chose to allow waiting commands only inside state code, because it keeps the game saveable.
- **Properties and defaults.** Every variable a script marks as editable shows up automatically in UnrealEd's property window. "Everything you see there is simply an UnrealScript variable, which has been declared editable" ([reference](https://www.oldunreal.com/editing/UnrealScript.htm)). A designer changes a monster's health or a light's colour in the editor and never touches code.
- **Safety.** Script runs in a sandbox. A bad mod can misbehave, but it cannot easily crash the machine or reach the file system.
- **Inheritance.** New kinds of objects are made by **subclassing**: take an existing class, keep what works, override what doesn't. Sweeney says this lets "community enhancements" interoperate.

### Replication: multiplayer for free

Sweeney's *Unreal Networking Architecture* (21 Jul 1999, [mirror](https://www.zx.net.nz/mirror/unreal.epicgames.com/Network.htm)) describes how multiplayer works:

- The server is the authority.
- Each player's machine runs the same script code, to predict what happens next.
- Each script class declares in a `replication` block which of its variables and functions must travel over the network, and when.

Because those rules were written in script, "the network code is generalized in such a way that it can coordinate any game which can be described by the language." A modder's new weapon worked online without anyone touching Epic's networking code. One exception: changing which objects a player is told about at all still meant changing C++.

### Packages

Everything shipped as **packages**, which the reference describes as "a collection of objects that are distributed together." By convention the file extension tells you the kind of content (the extension list is from community docs and the shipped game; I did not find it in an Epic document):

| Extension | Holds |
|---|---|
| `.u` | compiled script classes (e.g. `Botpack.u`, all of UT's own gameplay) |
| `.unr` | maps |
| `.utx` | textures |
| `.uax` | sounds |
| `.umx` | music |

A map can use a texture from another package by naming it, as in `Package.Group.Name`. When you join a server that has a map you lack, the game downloads the missing packages and won't fetch the same package twice.

Every package also carries a unique fingerprint (a GUID). The game uses it "in network games to ensure that clients have the same package version as the server does" ([UnrealWiki, GUID](https://unrealarchive.org/wikis/unreal-wiki/GUID.html)). The catch is that a changed package with the same name but a new fingerprint clashes with the old one. Community practice, as I remember it, was to rename the package for every release (`MyMod2.u`, `MyModV3.u`) to avoid "version mismatch" errors. I could not find a page that documents that convention, so it is **(unverified)**.

### The upshot

The C++ engine was nearly the same for Unreal and UT. Even the ~16-person UT team was mostly *writing content on top of a fixed core*: new script classes, new maps, new art.

---

## 3. UnrealEd: the developers' tool was the product

- **One tool for everyone.** Reinhart writes that "the Unreal Tournament engine uses UnrealEd as its level design and content management tool." It was the same program for Epic's designers and for players. GameSpot describes the editor that "shipped in the boxed versions of Unreal and Unreal Tournament" ([GameSpot](https://gamespot.com/articles/updated-unreal-editor-materializes/1100-2575051/)).
- **Live editing.** Sweeney's guiding rule was that "making everything work in real-time and do super-fast iteration was the key." The editor was meant to be completely "what-you-see-is-what-you-get" ([Classic Tools Retrospective](https://gamedeveloper.com/design/classic-tools-retrospective-tim-sweeney-on-the-first-version-of-the-unreal-editor)). You could drop an object in the level, double-click it, and you were in the script editor.
- **Carving maps out of solid space.** The world starts as solid. A designer places a box-shaped "brush" and *subtracts* it to carve out a room, then adds brushes for pillars and steps. The editor rebuilds the level's internal structure (a BSP tree) as you work. Sweeney's own test was subtracting two interlocked rings from the world.
- **What went on the disc:** the game, the editor, and the full UnrealScript source of the game's classes, which the editor could export. **(The source-export detail is from my memory of the community docs; I did not confirm it with a primary source.)**
- **The editor caught up later.** The fragile Visual Basic editor was replaced by **UnrealEd 2**, rewritten in C++. It came with UT patch 420 and later ([UnrealWiki, UnrealEd 2](https://wiki.beyondunreal.com/UnrealEd_2)). So the shipped tool was at first the team's weakest link.
- **The payoff, from Sweeney:** "more designers came in through UnrealEd because the tools were so gratifying," and "the fact that we have to satisfy our own internal game developers keeps the tools team honest."

---

## 4. The mod and map community

### Why Epic shipped the tools

- **The modding bet.** Reinhart says Epic wrote its code expecting amateurs to extend it. Package files plus UnrealEd made UT a mod kit straight away ([postmortem](https://gamedeveloper.com/programming/postmortem-epic-games-i-unreal-tournament-i-)).
- **Epic itself was built from mods:**
  - Steve Polge was hired in 1997 after making the *Reaper Bot* for Quake, one of the first convincing computer opponents in deathmatch ([Wikipedia, Steve Polge](https://en.wikipedia.org/wiki/Steve_Polge)).
  - Jack Porter was hired after Schmalz saw his *UBrowser* mod. UBrowser became UT's server browser and menus.
  - Reinhart himself came from the Quake and Unreal mod scene.
- **Engine licensing.** Selling the engine was a second business. Sweeney hadn't planned to license it, but agreed when studios asked. Unlike id Software, Epic offered licensees support. By late 1999 there were about 16 outside projects on the engine, including *Deus Ex*, *The Wheel of Time* and *Duke Nukem Forever*; *Rune* and *Clive Barker's Undying* followed ([Wikipedia, Unreal Engine](https://en.wikipedia.org/wiki/Unreal_Engine)). The fees are **(unverified)**: figures in the hundreds of thousands of dollars circulate, but I found no reliable source.

### Kinds of user content, from small to large

1. **Maps:** a `.unr` file, sometimes with its own texture and sound packages. This is by far the most common kind.
2. **Mutators:** small, stackable rule changes, chosen from a menu before a match. Examples: *InstaGib* (one-shot weapons only), *No Powerups*, low gravity.
   - *How they work:* each mutator is a short script that the game asks at fixed moments. As each item spawns, the game asks "should this be replaced?" (`CheckReplacement`). When a player respawns, it calls "change this player?" (`ModifyPlayer`).
   - *How they stack:* mutators sit in a chain, and each one passes the question on to the next. That's why several can run at once.
   - *The known traps:* load order matters, two mutators can fight over the same item, and a mutator that replaces its own output can loop forever ([UnrealWiki, Mutator](https://beyondunrealwiki.github.io/pages/mutator.html); [UT99 class docs](https://project-archives1.etc.cmu.edu/2001/fall/coyote210/Docs/undox/Engine.Mutator.html)).
3. **Game types:** new rules for the whole match, made by subclassing the game-rules class. CTF and Domination were built this way inside Epic.
4. **Total conversions:** new everything on the same engine. *Tactical Ops: Assault on Terror* began as a UT mod and was later sold as a standalone game. *ChaosUT* and *Rocket Arena* were bundled in the Game of the Year Edition (2000) ([Wikipedia, UT](https://en.wikipedia.org/wiki/Unreal_Tournament)). *Infiltration*, a realism mod, became a scene staple. (Who exactly was later hired from these teams is **(unverified)**.)

### Influence

- **Make Something Unreal.** Epic's $1 million contest for UT2004 modders (2004) made the career path formal. Tripwire's *Red Orchestra* won and grew into a studio. That was the next generation of the engine, not UT99.
- **Longevity.** UT99 is still maintained in 2026. Since a 2019 agreement with Epic, the community group OldUnreal maintains the code. Its patch 469 stays network-compatible with releases back to 432, and its team "worked hard to maintain binary compatibility with older native mods" ([469d release notes](https://unrealarchive.org/unreal-tournament/patches-updates/patches/patch-469d/index.html)). Twenty-five years of maps still load because the package format and class names were never broken.

---

## 5. Lessons and parallels for CinderKing

CinderKing's setup, as I understand it:
- a local AI model writes the engine in small, tested cards (`game-v2/core`, `game-v2/systems`);
- story, maps, items and dialogue are data (`game-v2/data`, compiled from drafts in `story/`);
- the goal is "a handful of systems reused across the entire game," with new chapters as data only.

### What to copy

1. **A fixed core, with all variety in content.** UT's ~16 people spent 18 months mostly on content and script, not on the C++ core. CinderKing's version of the C++ core is the set of systems: `walk`, `talk`, `battle`, `map`, `triggers` and so on. Treat a change to one of these as a big, rare event, the way Epic treated engine changes. A chapter that needs a new system is a warning sign. Chapter 1 is the test.

2. **A small, closed vocabulary instead of a scripting language. Keep it.** Sweeney built a full programming language because shooters needed endless new weapons and monsters. Its price was that modders could write anything, including slow, broken or clashing code. CinderKing does the opposite:
   - `core/effects.js` lists exactly six effect words (`set-flag`, `quest`, `note`, `give`, `take`, `heal`);
   - `core/cond.js` rejects any condition it doesn't recognise.

   That is the right call for a D&D-rules RPG written by an AI in small cards: a closed list can be fully tested, and a compiler can check every line of data against it. When a chapter seems to need something new, **add a new word to the vocabulary (one tested card)**. Don't allow general code in data. UT's lesson is that once content can run arbitrary code, it can break anything.

3. **Editable defaults, visible to the author.** UnrealEd showed every tunable value in a property window without any code. CinderKing's equivalent is that every number a designer might tune lives in the data files (`items.json`, `battle.json`, `layouts.json`), not in engine code. Something like a monster's hit points or a door's message should never need a card.

4. **Packages loaded by name.** A UT map names a texture as `Package.Name`, and the engine finds it. CinderKing already refers to things by id (`has:<item>`, `done:<quest>`). The extension is to treat **a chapter as a package**: one folder of maps, cast, items, texts and story, with references to things in the base game or earlier chapters by id, and a compiler that refuses any unknown id. That makes "a new chapter is data only" something a tool can check.

5. **The tool you build with is the product.** Sweeney's line "satisfying our own internal developers keeps the tools team honest" applies directly. The compiler that turns drafts into data, its error messages, and any map pipeline (Tiled, via `core/tiled.js`) are the author's UnrealEd. Spend on making them quick and clear, because that sets how fast chapters get made. UT also shows the opposite: its editor was the weakest part, "fragile and very old," and nobody dared touch it. Don't let the content tools rot while the engine gets all the care.

6. **Fast feedback.** Unreal's editor was live: change a thing, see it at once. The closest CinderKing equivalent is a one-step "compile this draft and jump to this scene" for checking a chapter.

### Mutators as a model, with a warning

UT's mutator idea is that **the engine asks content fixed questions at fixed moments**: "an item is spawning, replace it?", "a player spawned, change them?" Content can only answer those questions. It can't reach in elsewhere. That fits CinderKing's triggers well. Fixed moments such as *enter area*, *talk to*, *use item*, *battle won* and *rest* each carry a list of conditions and effects, and a chapter supplies only the answers.

The warning is that UT's mutators **stacked**, and stacking caused order bugs and clashes. CinderKing has one author, so it may not need stacking. If two pieces of content ever answer the same moment (a base-game rule and a chapter override, say), decide the order explicitly and have the compiler report the clash. Don't leave it to load order. The project's memory note "a later card's landing overwrites an earlier card's lines in the same file" is the same kind of last-writer-wins problem.

### Versioning: plan for it before Chapter 1

UT's packages carried fingerprints so mismatched versions were refused rather than silently misread. Old maps survive 25 years because names and formats were never broken. For CinderKing:

- **Saves are user content.** A player's save from the Prologue must load after Chapter 1 ships. Store a format version in every save and data file, and add a small upgrade step whenever the format changes.
- **Never reuse or rename an id once it has shipped.** That covers items, flags, quests and maps. Retire old ids and add new ones, the way UT's community renamed packages instead of changing them in place.
- **Additive changes only to the vocabulary.** New effect words and condition forms are fine. Changing what an existing word means breaks every chapter written before.

### What to avoid

- **No central design document, design by weekly meeting.** It worked for UT's small, experienced team, and Reinhart still lists it as a mistake. CinderKing's beat-sheet-first chapter process and its design records already cover this. Keep them.
- **A scripting layer "for flexibility."** It would add an untestable surface and invite the AI to put logic in data. Only reconsider if the vocabulary grows past what a list can hold. In UT's terms, that's when you'd want states and waits, such as a cutscene that needs "walk here, wait, then speak." Even then, prefer a small fixed set of sequencing steps over a language.
- **Tools that only their author can use.** UnrealEd's power came from people outside Epic using it. If modding or guest chapters ever become a goal, the drafts-to-data compiler and its error messages are what would make it possible. They are worth keeping readable even if only one person uses them today.

---

## Sources (main)

- Brandon Reinhart, "Postmortem: Epic Games' Unreal Tournament", Game Developer: https://gamedeveloper.com/programming/postmortem-epic-games-i-unreal-tournament-i-
- Tim Sweeney, *UnrealScript Language Reference* (1998): https://www.oldunreal.com/editing/UnrealScript.htm ; UE2 edition: https://docs.unrealengine.com/udk/Two/UnrealScriptReference.html
- Tim Sweeney, *Unreal Networking Architecture* (1999): https://www.zx.net.nz/mirror/unreal.epicgames.com/Network.htm
- David Lightbown, "Classic Tools Retrospective: Tim Sweeney on the first version of the Unreal Editor": https://gamedeveloper.com/design/classic-tools-retrospective-tim-sweeney-on-the-first-version-of-the-unreal-editor
- Wikipedia, *Unreal Tournament*: https://en.wikipedia.org/wiki/Unreal_Tournament ; *Unreal Engine*: https://en.wikipedia.org/wiki/Unreal_Engine ; *Steve Polge*: https://en.wikipedia.org/wiki/Steve_Polge
- UnrealWiki (Beyond Unreal): Mutator https://beyondunrealwiki.github.io/pages/mutator.html ; GUID https://unrealarchive.org/wikis/unreal-wiki/GUID.html ; UnrealEd 2 https://wiki.beyondunreal.com/UnrealEd_2
- GameSpot, "Updated Unreal Editor Materializes": https://gamespot.com/articles/updated-unreal-editor-materializes/1100-2575051/
- OldUnreal patch 469d notes: https://unrealarchive.org/unreal-tournament/patches-updates/patches/patch-469d/index.html

**Not reached:** Beyond Unreal's *History of Unreal* articles and the PC Gamer retrospectives on UnrealEd careers and UT-born indie studios. Their pages blocked automated reading, so claims that would rest on them are left out or marked unverified.
