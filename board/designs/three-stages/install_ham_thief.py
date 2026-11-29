# Install the Ham Thief (story/drafts/PROLOGUE-THREE-STAGES.md) into a game root by text, touching nothing else:
# one monster line after giant-rat in data/srd/monsters.json (count +1), and its battle portrait (the giant rat's frame 5) after
# giant-rat's in data/battle.json, in that file's own layout. Safe to run twice. Usage: python3 ham-thief.patch.py <game root>
import json
import re
import sys

root = sys.argv[1]
p = root + "/data/srd/monsters.json"
s = open(p).read()
if '"id": "ham-thief"' not in s:
    line = ('  {"id": "ham-thief", "name": "Ham Thief", "size": "Small", "type": "beast", "cr": 0.25, "xp": 50, "ac": 12, "hp": 12, '
            '"hit_dice": "2d6", "speed": {"walk": 30}, "abilities": {"str": 7, "dex": 15, "con": 11, "int": 2, "wis": 10, "cha": 4}, '
            '"attacks": [{"name": "Bite", "bonus": 4, "damage": "1d4+2", "type": "piercing"}], "sprite": {"sheet": "dungeon", "frame": 124}, '
            '"ours": "not SRD: a named Giant Rat (SRD) at the most its 2d6 can roll, 12 HP, counted as challenge 1/4 (50 XP); '
            'the Prologue\'s Ham Thief (story/drafts/PROLOGUE-THREE-STAGES.md)"},\n')
    i = s.index('  {"id": "giant-rat"')
    j = s.index("\n", i) + 1
    s = s[:j] + line + s[j:]
    n = int(re.search(r'"count": (\d+)', s).group(1))
    s = re.sub(r'"count": \d+', '"count": %d' % (n + 1), s, count=1)
    json.loads(s)
    open(p, "w").write(s)
p = root + "/data/battle.json"
s = open(p).read()
if '"ham-thief"' not in s:
    m = re.search(r'\n([ \t]*)("giant-rat":\s*\{\s*"frame":\s*5\s*\})', s)
    s = s[:m.end()] + ",\n" + m.group(1) + m.group(2).replace("giant-rat", "ham-thief") + s[m.end():]
    json.loads(s)
    open(p, "w").write(s)
print("ham-thief installed in", root)
