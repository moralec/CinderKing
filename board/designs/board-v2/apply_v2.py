#!/usr/bin/env python3
"""apply_v2.py: board v2 (card CK-146, approved by the author 26 Nov: "Oh this is awsome. Approved"), applied to board/board.json once.
The groups, areas, chapters and template slots of make_mock.py (the mock he approved); the clean-up (CK-46, 123, 136 closed; CK-14
merged into CK-129; CK-137 Later); the Prologue's 11 cards still to make, written fresh as CK-147..CK-157. Backup first.
  python3 -I board/designs/board-v2/apply_v2.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_mock as M

P = M.BOARD
b = json.load(open(P)); by = {i['id']: i for i in b['items']}
GROUP_OF = {}
AREAS = []
for area in M.SYSTEMS: AREAS.append(area); GROUP_OF[area] = 'Systems'
for ch in M.CHAPTERS: AREAS.append(M.CH_NAME[ch]); GROUP_OF[M.CH_NAME[ch]] = 'Chapters'
for area in M.ART: AREAS.append(area); GROUP_OF[area] = 'Art & tools'
for area in M.BIBLE: AREAS.append(area); GROUP_OF[area] = 'Story bible'
b['areas'] = AREAS
b['groups'] = GROUP_OF
b['template'] = [{'slot': s, 'title': t, 'decision': d} for s, t, d in M.TEMPLATE]
if 'Later' not in b['statuses']: b['statuses'].append('Later')

def place(cid, area, ch=None, slot=None):
    it = by[cid]; it['area'] = area
    if ch: it['chapters'] = [ch] if ch != '?' else []; it['slot'] = slot
    else: it.pop('chapters', None); it.pop('slot', None)
for groups in (M.SYSTEMS, M.ART, M.BIBLE):
    for area, cs in groups.items():
        for c in cs: place(c, area)
for ch, slots in M.CHAPTER_SLOTS.items():
    for slot, cs in slots.items():
        for c in cs:
            if c != 'CK-71': place(c, M.CH_NAME[ch], ch, slot)
by['CK-71']['also'] = [{'chapter': 'P', 'slot': 'T3'}]   # the gating system: its Prologue slice fills the Prologue's T3 (run CK71B)

note = lambda it, s: it.setdefault('history', []).append(s)
for cid, why in (('CK-46', 'Replaced by size rule v2 and the 96 x 72 maps (CK-140, CK-135).'), ('CK-123', 'Replaced by CK-142 (Rowan v3, Retro Diffusion).'), ('CK-136', 'Replaced by CK-142 (Rowan v3, Retro Diffusion).')):
    it = by[cid]; it['status'] = 'Closed'; it['closed'] = why + ' Closed in the board v2 clean-up (CK-146), 26 Nov.'; it.pop('approved', None) if cid == 'CK-136' else None
m, into = by['CK-14'], by['CK-129']
into['sources'] += [s for s in m['sources'] if s not in into['sources']]
into['issue']['shots'] = into['issue'].get('shots', []) + m['issue'].get('shots', [])
into['proposal']['mocks'] = into['proposal'].get('mocks', []) + m['proposal'].get('mocks', [])
into['proposal'].setdefault('points', []).append('Merged from CK-14 (26 Nov, board v2): the landmarks of each area become a line in that area\'s map card (T4).')
m['status'] = 'Closed'; m['closed'] = 'Merged into CK-129 in the board v2 clean-up (CK-146), 26 Nov: its sources and pictures moved there.'
by['CK-137']['status'] = 'Later'

SRC_PLAN = {'by': 'Author', 'ref': '26 Nov: the Prologue plan (CK-144) and its script, approved scene by scene (CK-145, story/PROLOGUE-SCRIPT.md)'}
SRC_V2 = {'by': 'Author', 'ref': '26 Nov: board v2 approved with the Prologue\'s full set of cards (CK-146): "Oh this is awsome. Approved"'}
NEW = [  # id, area, chapter, slot, title, issue, points
    ('CK-147', 'Prologue', 'P', 'T4', 'Brindlemere V2.2: the Kettle cellar stairs on the back wall',
     'The cellar stairs of the Brass Kettle sit where pressing down to leave the pub sends Rowan back into the cellar.',
     ['From the author (26 Nov): the stairs move to the back wall, entered pressing up; arriving back up puts Rowan below them, so pressing down to leave the pub never sends him back into the cellar.']),
    ('CK-148', 'Prologue', 'P', 'T9', "Orwyn's lost things v2 (Scenes 1-3)",
     "The mission plays, but with the old lines: Orwyn reintroduces himself, the journal is written before he speaks, nobody hints where the things are, and the key is handed over with a '0 gp' line.",
     ["Scenes 1-3 of the approved script, word for word: Orwyn's opening lines and the journal page; his replies (where they went, Rowan's father, Hollis's dragon) in the conversation box (CK-96).",
      'The find texts and the counter (Two more / One more / That is all three); before Orwyn speaks the things answer "Someone\'s things. Orwyn will know whose."',
      "The hints once the mission is on: Elder Maren (the shield), Pella's fourth reply (the draught), Mabel Fenn (the key), Old Hollis; they stop once all three are found.",
      "Scene 3: the key and the draught handed over (25 XP, no '0 gp'), the journal page, Orwyn's and the others' new lines."]),
    ('CK-149', 'Prologue', 'P', 'T11', 'The chest and the note (Scene 4)',
     "The father's chest opens with a plain list ('Inside: ...'), there is a second chest with random loot, and fights start in the wheat before Rowan holds a weapon.",
     ["Scene 4 word for word: the key turns stiffly, the gear in an old cloak, the note \"For the road. Come home when you can. - D.\", 'Wear them: START, then Gear.'",
      "The note as a keepsake read from Items; 'It fits. Almost.' over the map the first time he wears each piece; the empty chest's line; the second chest removed.",
      'Fights in the wheat only once he holds a weapon, about one in 8-10 steps; the streets never.']),
    ('CK-150', 'Prologue', 'P', 'T11', 'The storm (Scene 5, opening)',
     'After the chest nothing happens: no storm, no Orwyn at the gate, no reason to go home.',
     ['Scene 5 opening word for word: the first time Rowan steps out after opening the chest, storm light, rain sweeping, a white flash every few seconds; Orwyn at the gate with his four lines; Rowan walks back in and the door shuts.',
      'A new look on the map (the storm): a mock for you first.']),
    ('CK-151', 'Prologue', 'P', 'T11', 'The night at home (Scene 5)',
     'There is no evening at home: the house has a bed that heals and nothing else to do.',
     ["Scene 5 word for word: the door's line (he stays in), the stew by the hearth (Eat / Not now; HP to full), the bookshelf with the three books and their chapters (story/BOOKS.md) in a small reader, the bed asks 'Go to sleep?'.",
      'Uses the conversation box (CK-96) for the choices.']),
    ('CK-152', 'Prologue', 'P', 'T11', 'The night and the bell (Scene 6)',
     'There is no night: the bell that starts Chapter 1 is only told by Elder Maren.',
     ["Scene 6 word for word: fade to black, 'You fall asleep to the sound of the rain.', the room at night with Rowan sitting up, the three lines about the bell, back to sleep, the morning light.",
      'The sounds (rain, the three tolls, birdsong) come with the Prologue sound card (CK-156).']),
    ('CK-153', 'Prologue', 'P', 'T11', 'The morning (Scene 7): the Prologue ends',
     'Chapter 1 begins as soon as Orwyn\'s mission is done (CK71B holds the missions until then); there is no morning.',
     ["Scene 7 word for word: 'Morning. The storm has gone.', puddles and a fallen branch, Orwyn with two rods, Elder Maren gives The Restless Crypt with her first-night lines, Pella's rats open, Mabel's and Hollis's new lines.",
      'The missions wait for the morning\'s flag instead of Orwyn\'s mission (a data change: "until" in data/world.json).',
      'When Rowan takes Maren\'s mission: the Chapter 1 cover and chronicle; the Prologue ends.']),
    ('CK-154', 'Prologue', 'P', 'T12', 'Prologue items and balance pass',
     'Found playing the Prologue (audit on CK-144): small item and price bugs.',
     ['The potion card at full HP; the rope sell card; whole-gp prices and gold; the inn asks before charging; a potion a level-1 player can afford; fights in the wheat rarer (with CK-149).']),
    ('CK-155', 'Prologue', 'P', 'T13', 'Prologue sound: thunder, rain, the bell, birdsong',
     'The script has four sounds (thunder in the storm, rain on the roof, the bell\'s three tolls, birdsong in the morning); the game has no sound system yet.',
     ['Waits for the sound system (CK-38) or the Game Boy music round: your call whether these four come first.']),
    ('CK-156', 'Prologue', 'P', 'T14', 'Prologue playtest and sign-off',
     'The Prologue is done when you have played it end to end.',
     ['You play from the title to the Chapter 1 cover; what you find goes into fix cards; your "done" closes the chapter.']),
    ('CK-157', 'Hero (Rowan)', None, None, 'Rowan the same everywhere',
     'Rowan v3 (CK-142) is on the map and the Gear page; the battle screen and the Party page still show older pictures; the cellar fight uses an outdoor backdrop.',
     ['The battle sprite and the Party page from his current sheet; an indoor backdrop for the cellar fight.']),
]
# CK-155 is the sound card: CK-152's pointer must name it
NEW[5] = NEW[5][:6] + ([NEW[5][6][0], 'The sounds (rain, the three tolls, birdsong) come with the Prologue sound card (CK-155).'],)
for cid, area, ch, slot, title, issue, pts in NEW:
    if cid in by: sys.exit(f'{cid} exists already')
    it = {'id': cid, 'title': title, 'area': area, 'status': 'Idea', 'tests': [], 'sources': [SRC_PLAN, SRC_V2], 'issue': {'text': issue, 'shots': []},
          'proposal': {'points': pts, 'mocks': []}}
    if ch: it['chapters'] = [ch]; it['slot'] = slot
    b['items'].append(it); by[cid] = it
c = by['CK-146']; c['approved'] = '26 Nov (author): "Oh this is awsome. Approved" (the mock at /board/mock-v2/)'; c['status'] = 'Built'
c['proposal']['points'].insert(0, 'Approved 26 Nov and applied: every card regrouped, the clean-up done, the Prologue\'s 11 cards made (CK-147..CK-157), the Plan view and the Group and Chapter filters on the board.')
json.dump(b, open(P, 'w'), indent=1, ensure_ascii=False)
print('areas', len(AREAS), 'cards', len(b['items']))
