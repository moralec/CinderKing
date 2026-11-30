#!/usr/bin/env python3
"""make_structure.py: one-off (27 Nov) - writes board/structure.json for the board v3 the author approved on the mock
("Yes let's do it", 27 Nov), from mapping.json plus his review decisions:
  1. new pieces: Game systems > Title, opening & ending; Look & world > Art library; Look & world > World map & area paintings;
     the engine folds into Screen & HUD, the shop into Menus;
  2. pieces may carry their own `events` (like cards) and list the `files` they show;
  3. each chapter's Gates piece holds its roadblock cards (CK-71 = the Prologue's gates, CK-130 = the roadblocks, from Chapter 1);
     World rules keeps only the general mechanism;
  4. labels are derived (build.py), never stored.
Refuses to overwrite an existing structure.json (after the first run, structure.json is edited by card.py `move` and piece events).
  python3 board/designs/board-v3/make_structure.py"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
BOARD_DIR = os.path.normpath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(BOARD_DIR, 'structure.json')

CHAPTER_PIECES = [   # slug, title, the board.json template slot it continues
    ('plan', 'Plan', 'T0'), ('script', 'Script', 'T1'), ('cover', 'Cover & chronicle', 'T2'), ('gates', 'Gates', 'T3'),
    ('maps', 'Maps', 'T4'), ('interiors', 'Interiors', 'T5'), ('characters', 'Characters', 'T6'), ('animals', 'Animals & props', 'T7'),
    ('encounters', 'Encounters', 'T8'), ('main-quest', 'Main quest', 'T9'), ('side-quests', 'Side quests', 'T10'),
    ('scenes', 'Scene builds', 'T11'), ('items', 'Items & balance', 'T12'), ('music', 'Music & sound', 'T13'), ('playtest', 'Playtest', 'T14'),
]
FRAME = [
    ('game-systems', 'Game systems', 'The rules and screens every chapter uses.', [
        ('hud', 'Screen & HUD', 'The play screen, the status bar, how maps and people are drawn (the engine).'),
        ('controls', 'Controls', 'Keys, buttons, and the lines that tell you which to press.'),
        ('conversations', 'Conversations', 'Dialogue boxes, choices, finds and the wording of every line.'),
        ('menus', 'Menus', 'Start, party, gear, items, journal, save and map screens; the shop.'),
        ('battle', 'Battle', 'The fight screen, its menu, narration and boss fights.'),
        ('gear', 'Items & gear rules', 'What items do, what Rowan can wear, his numbers.'),
        ('quests', 'Quests & journal', 'How quests are given, tracked and closed.'),
        ('world', 'World rules', 'The general gate mechanism, rest, defeat, danger and who stands where. Each chapter\'s own roadblocks are in its Gates piece.'),
        ('economy', 'Economy', 'Gold, prices and rewards.'),
        ('sound', 'Sound engine', 'Music and sound effects, Game Boy style.'),
        ('title', 'Title, opening & ending', 'The title screen, New game / Continue, the end card and credits, back to the title.'),
    ]),
    ('look-and-world', 'Look & world', 'One look for every map, person, animal and tree.', [
        ('style', 'Style guide & size rule', 'The art style, outlines, and the world sized to Rowan.'),
        ('rowan', 'Rowan', 'The hero: walk sheets, outfits, battle sprite, idles.'),
        ('characters', 'Characters & portraits', 'The people, foes and their menu faces.'),
        ('buildings', 'Buildings', 'Houses and landmarks, per region.'),
        ('animals', 'Animals & props', 'Creatures and objects, per region.'),
        ('trees', 'Trees & ground', 'Trees, water, shorelines, ground tiles.'),
        ('covers', 'Covers', 'Chapter covers and title cards.'),
        ('art-library', 'Art library', 'Every art piece made, with its prompt, size, cost and licence (art/library/).'),
        ('world-map', 'World map & area paintings', 'The world map and the painting behind each of the 36 areas.'),
    ]),
    ('story-bible', 'Story bible', 'What the world is, written down once.', [
        ('lore', 'Lore', 'History, gods, factions; a reason for every place.', ['story/LORE.md']),
        ('chapter-plan', 'Chapter plan', 'The whole story, chapter by chapter.', ['story/CHAPTERS.md']),
        ('books', 'Books', "The books on Rowan's shelf.", ['story/BOOKS.md']),
        ('tales', 'Tales', "The world's history told by voices inside it.", ['story/TALES.md']),
        ('compendium', 'Compendium', 'Places, temples, people, creatures: the encyclopedia.', ['story/COMPENDIUM.md']),
    ]),
    ('tools', 'Tools', 'Machines that turn an approved reference into a working piece.', [
        ('script-compiler', 'Script compiler', 'An approved scene becomes game data.'),
        ('map-machine', 'Map machine', 'A painting and a size rule become an area map.'),
        ('card-machine', 'Card machine', 'Cards, step pages and tests from a short brief.'),
        ('character-machine', 'Character machine', 'A reference becomes a walk sheet and a face.'),
        ('item-machine', 'Item & monster machine', 'Items and monsters with pictures and numbers.'),
        ('board', 'The board itself', 'This page and the rules that keep it up to date.', ['board/RULES.md']),
    ]),
    ('ship-it', 'Ship it', 'From a browser page to a game you can hold.', [
        ('320x240', '320x240', 'The game at 320x240, scaled in whole steps.'),
        ('handheld', 'The handheld (Powerboat)', 'The ANBERNIC RG40XXV, through Powerboat.'),
        ('pc', 'PC build', 'A PC executable.'),
        ('release', 'Release', 'Credits, licences, the release itself.'),
    ]),
]
CHAPTERS = [('prologue', 'Prologue', 'A Small Place', 'P')] + [(f'chapter-{n}', f'Chapter {n}', t, f'c{n}') for n, t in enumerate(
    ['The Restless Crypt', "The Bell's Maker", 'Salt and Shadow', 'The Drowned Shrine', 'The Dwarven Road', "Winter's Tooth", 'The Ashen Choir', 'The Cinder King'], 1)]

# mock section/piece ids -> v3 piece ids
MOCK_FRAME = {'systems': 'game-systems', 'look': 'look-and-world', 'bible': 'story-bible', 'tools': 'tools', 'ship': 'ship-it'}
MOCK_PIECE = {('systems', 'talk'): 'conversations', ('look', 'chars'): 'characters', ('bible', 'plan'): 'chapter-plan',
              ('tools', 'compiler'): 'script-compiler', ('tools', 'maps'): 'map-machine', ('tools', 'cards'): 'card-machine',
              ('tools', 'people'): 'character-machine', ('tools', 'items'): 'item-machine', ('ship', 's320'): '320x240'}
SLOT = {s: slug for slug, _, s in CHAPTER_PIECES}
MOCK_CH = {mock: sid for sid, _, _, mock in CHAPTERS}

# the author's review of the mock (27 Nov) and the 12 cards the mock left unplaced
MOVES = {
    'CK-01': ('game-systems/title', 'the title screen (decision 1: a new Title, opening & ending piece)'),
    'CK-03': ('game-systems/title', 'the end card and credits, back to the title (decision 1)'),
    'CK-92': ('look-and-world/art-library', 'the Pixel Art Library (decision 1: its own piece)'),
    'CK-129': ('look-and-world/world-map', 'the area paintings behind all 36 maps (decision 1: World map & area paintings)'),
    'CK-71': ('prologue/gates', "the Prologue's gates: Brindlemere's roads closed in Rowan's voice (runs CK71A, CK71B); decision 3"),
    'CK-130': ('chapter-1/gates', 'the roadblocks, chapter by chapter, from Chapter 1 on (decision 3); one card for all chapters for now, to split into each chapter\'s Gates when its turn comes'),
    'CK-69': ('game-systems/hud', 'a test start (jump to a later chapter with its rewards): game code the local model writes, so a game system, not a tool; placed with the play screen'),
}
GIVER = {'CK-106': 'Larkspur Fields', 'CK-107': 'Pinewatch', 'CK-108': 'Gullcry Cliffs', 'CK-109': 'Highmarrow', 'CK-110': 'Oldking Barrows',
         'CK-111': 'Sunspire Oasis', 'CK-112': 'Emerald Deep', 'CK-113': 'Mangrove Maze', 'CK-114': 'Bonewhite Wastes',
         'CK-115': 'Karn Doruhl', 'CK-116': 'Thornreach Ruins'}
for c, place in GIVER.items():
    MOVES[c] = ('chapter-1/side-quests', f'no chapter named in its text (the giver lives in {place}; "Chapter: set when the world\'s opening is decided"): parked under Chapter 1 until the roadblocks (CK-130) set it; move it with card.py move')


def main():
    if os.path.exists(OUT): sys.exit(f'{OUT} exists: edit it with card.py (move, piece events), not this one-off')
    board = json.load(open(os.path.join(BOARD_DIR, 'board.json')))
    template = {t['slot']: t for t in board['template']}
    mapping = json.load(open(os.path.join(HERE, 'mapping.json')))
    sections = []
    for sid, title, blurb, ps in FRAME:
        pieces = []
        for p in ps:
            piece = {'id': f'{sid}/{p[0]}', 'title': p[1], 'desc': p[2]}
            if len(p) > 3: piece['files'] = p[3]
            piece['events'] = []
            pieces.append(piece)
        sections.append({'id': sid, 'title': title, 'kind': 'game', 'blurb': blurb, 'pieces': pieces})
    for sid, title, sub, _ in CHAPTERS:
        pieces = []
        for slug, pt, slot in CHAPTER_PIECES:
            piece = {'id': f'{sid}/{slug}', 'title': pt, 'slot': slot, 'desc': 'Done when: ' + template[slot]['decision'] + '.'}
            if slug == 'maps': piece['desc'] = 'One map per area. ' + piece['desc']
            if sid == 'prologue' and slug == 'script': piece['files'] = ['story/PROLOGUE-SCRIPT.md']
            piece['events'] = []
            pieces.append(piece)
        sections.append({'id': sid, 'title': title, 'kind': 'story', 'blurb': sub, 'pieces': pieces})
    ids = {p['id'] for s in sections for p in s['pieces']}

    cards = {}
    for it in board['items']:
        cid = it['id']
        if cid in MOVES:
            pid, note = MOVES[cid]; e = {'piece': pid, 'note': note}
        else:
            m = mapping['cards'][cid]
            if m['section'] in MOCK_FRAME: pid = f"{MOCK_FRAME[m['section']]}/{MOCK_PIECE.get((m['section'], m['piece']), m['piece'])}"
            else: pid = f"{MOCK_CH[m['section']]}/{SLOT[m['piece']]}"
            e = {'piece': pid}
            if m.get('why'): e['note'] = m['why']
            if m.get('area'): e['area'] = m['area']
        if e['piece'] not in ids: sys.exit(f'{cid}: no piece {e["piece"]}')
        cards[cid] = e
    out = {'about': 'Board v3 (author approved the mock 27 Nov: "Yes let\'s do it"). Sections and their pieces (stable ids "<section>/<piece>"), '
                    'each piece\'s own append-only events and the files it shows, and every card\'s piece. Labels are derived by build.py; '
                    'never type one. Edit with card.py (move, piece events); board/RULES.md.',
           'sections': sections, 'cards': cards}
    tmp = OUT + '.tmp'
    with open(tmp, 'w') as f: json.dump(out, f, ensure_ascii=False, indent=1); f.write('\n')
    os.replace(tmp, OUT)
    print(f'{len(sections)} sections, {len(ids)} pieces, {len(cards)} cards -> {OUT}')


if __name__ == '__main__':
    main()
