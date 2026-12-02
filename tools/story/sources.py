"""What a game already has, asked for by the story compiler (design compiler-any-game, "The Sources object").

One object, fed from the game folder (--content: its data/game.json and the files that lists) and from the game's quest
declarations (<root>/story/quests.json). It answers every question the compiler used to put to an old build of the game:
is there such a person, item, monster, cover; who may speak; who has a portrait; how long is a quest; which packs the game
lists. Nothing outside the game folder is opened.
"""
import json
import os

# a pack's `from` holds these three fields; a later pack holds them one level down, under its chapter id, so a chapter may not
# have one of these names
FROM_KEYS = ("sheet", "script", "vocab")


def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


class Sources:
    def __init__(self, content_dir, quests=None):
        """content_dir: the game folder (data/, assets/). quests: the `list` of <root>/story/quests.json, or {} without one."""
        self.content = os.path.abspath(content_dir)
        self.quests = dict(quests or {})
        game = self._read("data/game.json")
        if game is None:
            raise SystemExit(f"sources: {os.path.join(self.content, 'data', 'game.json')} does not exist "
                             f"(--content is the game folder: the one that holds data/ and assets/)")
        self.game = game
        files = game.get("files") or {}
        srd = files.get("srd") or {}
        need = lambda key, default: self._need(files.get(key) or default)
        cast = need("cast", "data/cast.json")
        self._people = cast.get("people") or {}
        h = cast.get("hero") or {}
        self.hero = {"id": h.get("id"), "name": ((game.get("start") or {}).get("hero") or {}).get("name") or h.get("name")}
        self._items = (need("items", "data/items.json").get("list")) or []
        self._srd_items = [i["id"] for i in (self._need(srd.get("items") or "data/srd/items.json").get("items")) or []]
        self._monsters = [m["id"] for m in (self._need(srd.get("monsters") or "data/srd/monsters.json").get("monsters")) or []]
        self._covers = [c["id"] for c in (need("covers", "data/covers.json").get("covers")) or []]
        audio = need("audio", "data/audio.json")
        self.sounds, self.loops = set(audio.get("sounds") or {}), set(audio.get("loops") or {})
        self.tunes = set(audio.get("music") or {})        # docs/designs/music
        overlays = need("overlays", "data/overlays.json")
        self.overlays = {k for k, v in overlays.items() if isinstance(v, dict)}
        self.moods = sorted({m for p in [h, *self._people.values()] for m in p.get("moods") or []})
        self.portraits = {pid for pid, p in self._people.items() if p.get("portrait")} | ({h["id"]} if h.get("portrait") else set())
        self.packs = [dict(p) for p in game.get("packs") or []]
        seen = set()
        for p in self.packs:
            ch = p.get("chapter")
            if not isinstance(ch, str) or not ch or not isinstance(p.get("file"), str):
                raise SystemExit(f"sources: data/game.json: a `packs` entry needs a chapter id and a file, has {p!r}")
            if ch in seen:
                raise SystemExit(f"sources: data/game.json lists the chapter \"{ch}\" twice in `packs`")
            if ch in FROM_KEYS:
                raise SystemExit(f"sources: data/game.json: a chapter may not be called \"{ch}\" (a pack's `from` uses that name)")
            seen.add(ch)
        self.left_out = []          # listed packs .others() could not read yet: (chapter, file)

    def _read(self, rel):
        return load_json(os.path.join(self.content, rel))

    def _need(self, rel):
        d = self._read(rel)
        if d is None:
            raise SystemExit(f"sources: {os.path.join(self.content, rel)} does not exist (data/game.json names it)")
        return d

    # --- people, quests, items ------------------------------------------------------------------------------------

    def npc(self, pid):
        """{"id", "name", "short"?, "face"} or None."""
        p = self._people.get(pid)
        if p is None:
            return None
        out = {"id": pid, "name": p.get("name")}
        if p.get("short"):
            out["short"] = p["short"]
        out["face"] = bool(p.get("portrait"))
        return out

    def quest(self, qid):
        """The declared quest with "id" added, or None."""
        q = self.quests.get(qid)
        return None if q is None else dict(q, id=qid)

    def quest_lengths(self):
        """{quest id: number of steps}, for the quests that declare steps."""
        return {qid: len(q["steps"]) for qid, q in self.quests.items() if isinstance(q.get("steps"), list)}

    def item(self, iid):
        return next((dict(i) for i in self._items if i.get("id") == iid), None)

    def people(self):
        return list(self._people)

    def item_ids(self):
        return [i["id"] for i in self._items] + [i for i in self._srd_items]

    def monsters(self):
        return list(self._monsters)

    def covers(self):
        return list(self._covers)

    def speakers(self):
        """The names a script line may be spoken under: each person's name and short name, and the hero's."""
        out = {self.hero["name"]} if self.hero.get("name") else set()
        for p in self._people.values():
            out |= {p.get("name"), p.get("short")} - {None}
        return out

    # --- the packs the game lists ---------------------------------------------------------------------------------

    def place_of(self, chapter):
        """The chapter's place in `packs` (0 is the first pack), or None when it is not listed."""
        return next((i for i, p in enumerate(self.packs) if p["chapter"] == chapter), None)

    def earlier(self, chapter):
        """The packs listed before the chapter, each loaded from its committed file: [{"chapter", "file", "pack"}]. A listed
        earlier file that is missing stops the compile; an earlier chapter is never compiled afresh."""
        at = self.place_of(chapter)
        out = []
        for p in self.packs[:at or 0]:
            pack = self._read(p["file"])
            if pack is None:
                raise SystemExit(f"sources: the pack of chapter {p['chapter']} is listed before {chapter} in data/game.json and "
                                 f"its file is missing: {os.path.join(self.content, p['file'])}")
            out.append({"chapter": p["chapter"], "file": p["file"], "pack": pack})
        return out

    def others(self, chapter):
        """Every other listed pack whose file exists, loaded the same way (for the lost-id check only). A later pack whose
        file is not there yet is left out and remembered in .left_out: a chapter may be listed before its first compile."""
        out, self.left_out = [], []
        for p in self.packs:
            if p["chapter"] == chapter:
                continue
            pack = self._read(p["file"])
            if pack is None:
                self.left_out.append((p["chapter"], p["file"]))
            else:
                out.append({"chapter": p["chapter"], "file": p["file"], "pack": pack})
        return out
