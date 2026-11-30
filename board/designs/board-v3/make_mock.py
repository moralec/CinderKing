#!/usr/bin/env python3
"""make_mock.py: a clickable MOCK of the board v3 (author, 27 Nov: "a completely new board ... big buttons (System, Prologue,
etc) and then within specific cards ... we then use those to label what is done, in progress, etc.").

Top level: one big button per section (Game systems, Look & world, Story bible, Tools, Ship it, Prologue, Chapter 1-8) with its
progress. A section: its fixed set pieces, each with ONE label worked out from the work items (today's cards) inside it.
A piece: its checklist of work items with their derived columns, its pictures, the latest approval badge and its history.

Reads   board/board.json, board/designs/board-v3/mapping.json, the derived columns (build.run_facts + build.derive, imported,
        read only), the placed pictures in board/site/img/ (or the sources, resized to 640 px), localAI's agi-tokens.css (inlined).
Writes  board/site/mock-v3/index.html and board/site/mock-v3/img/. Changes nothing on the real board.
  python3 board/designs/board-v3/make_mock.py"""
import html, json, os, shutil, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
BOARD_DIR = os.path.normpath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(BOARD_DIR, 'site', 'mock-v3')
sys.path.insert(0, BOARD_DIR)
import build  # noqa: E402  (read only: the stage rules, the picture names, the resize)

CHAPTER_PIECES = [   # the board's template slots T0-T14 (board.json "template"), with the author's short names
    ('T0', 'Plan'), ('T1', 'Script'), ('T2', 'Cover & chronicle'), ('T3', 'Gates'), ('T4', 'Maps'), ('T5', 'Interiors'),
    ('T6', 'Characters'), ('T7', 'Animals & props'), ('T8', 'Encounters'), ('T9', 'Main quest'), ('T10', 'Side quests'),
    ('T11', 'Scene builds'), ('T12', 'Items & balance'), ('T13', 'Music & sound'), ('T14', 'Playtest'),
]
SECTIONS = [
    ('systems', 'Game systems', 'frame', 'The rules and screens every chapter uses.', [
        ('hud', 'Screen & HUD', 'The play screen, the status bar, how maps and people are drawn.'),
        ('controls', 'Controls', 'Keys, buttons, and the lines that tell you which to press.'),
        ('talk', 'Conversations', 'Dialogue boxes, choices, finds and the wording of every line.'),
        ('menus', 'Menus', 'Start, party, gear, items, journal, save, map and shop screens.'),
        ('battle', 'Battle', 'The fight screen, its menu, narration and boss fights.'),
        ('gear', 'Items & gear rules', "What items do, what Rowan can wear, his numbers."),
        ('quests', 'Quests & journal', 'How quests are given, tracked and closed.'),
        ('world', 'World rules', 'Gates, rest, defeat, danger and who stands where.'),
        ('economy', 'Economy', 'Gold, prices and rewards.'),
        ('sound', 'Sound engine', 'Music and sound effects, Game Boy style.'),
    ]),
    ('look', 'Look & world', 'frame', 'One look for every map, person, animal and tree.', [
        ('style', 'Style guide & size rule', 'The art style, outlines, and the world sized to Rowan.'),
        ('rowan', 'Rowan', 'The hero: walk sheets, outfits, battle sprite, idles.'),
        ('chars', 'Characters & portraits', 'The people, foes and their menu faces.'),
        ('buildings', 'Buildings', 'Houses and landmarks, per region.'),
        ('animals', 'Animals & props', 'Creatures and objects, per region.'),
        ('trees', 'Trees & ground', 'Trees, water, shorelines, ground tiles.'),
        ('covers', 'Covers', 'Chapter covers and title cards.'),
    ]),
    ('bible', 'Story bible', 'frame', 'What the world is, written down once.', [
        ('lore', 'Lore', 'History, gods, factions; a reason for every place.'),
        ('plan', 'Chapter plan', 'The whole story, chapter by chapter.'),
        ('books', 'Books', "The books on Rowan's shelf."),
        ('tales', 'Tales', "The world's history told by voices inside it."),
        ('compendium', 'Compendium', 'Places, temples, people, creatures: the encyclopedia.'),
    ]),
    ('tools', 'Tools', 'frame', 'Machines that turn an approved reference into a working piece.', [
        ('compiler', 'Script compiler', 'An approved scene becomes game data.'),
        ('maps', 'Map machine', 'A painting and a size rule become an area map.'),
        ('cards', 'Card machine', 'Cards, step pages and tests from a short brief.'),
        ('people', 'Character machine', 'A reference becomes a walk sheet and a face.'),
        ('items', 'Item & monster machine', 'Items and monsters with pictures and numbers.'),
        ('board', 'The board itself', 'This page and the rules that keep it up to date.'),
    ]),
    ('ship', 'Ship it', 'frame', 'From a browser page to a game you can hold.', [
        ('s320', '320x240', 'The game at 320x240, scaled in whole steps.'),
        ('handheld', 'The handheld (Powerboat)', 'The ANBERNIC RG40XXV, through Powerboat.'),
        ('pc', 'PC build', 'A PC executable.'),
        ('release', 'Release', 'Credits, licences, the ending, the release itself.'),
    ]),
]
CH_NAMES = {'P': 'Prologue', **{f'c{n}': f'Chapter {n}' for n in range(1, 9)}}
STORY_TITLE = {'P': 'A Small Place', 'c1': 'The Restless Crypt', 'c2': "The Bell's Maker", 'c3': 'Salt and Shadow', 'c4': 'The Drowned Shrine',
               'c5': 'The Dwarven Road', 'c6': "Winter's Tooth", 'c7': 'The Ashen Choir', 'c8': 'The Cinder King'}


def label(states):
    """ONE label for a piece from its work items' derived columns (Later and Closed items do not count)."""
    act = [s for s in states if s not in ('Later', 'Closed')]
    if 'On the GPU' in act: return 'On the GPU'
    if 'Your turn' in act: return 'Your turn'
    if 'My work' in act: return 'In progress'
    if act and all(s == 'Built' for s in act): return 'Done'
    if 'Built' in act: return 'In progress'          # some built, some not started
    return 'Not started'


def main():
    board = json.load(open(os.path.join(BOARD_DIR, 'board.json')))
    mapping = json.load(open(os.path.join(HERE, 'mapping.json')))
    problems = []
    build.derive(board, build.run_facts(board, problems))
    template = {t['slot']: t for t in board.get('template', [])}
    sections = [dict(id=sid, name=n, kind=k, blurb=bl, pieces=[dict(id=p, name=pn, desc=d) for p, pn, d in ps]) for sid, n, k, bl, ps in SECTIONS]
    for cid in ['P'] + [f'c{n}' for n in range(1, 9)]:
        sections.append(dict(id=cid, name=CH_NAMES[cid], kind='story', blurb=STORY_TITLE[cid],
                             pieces=[dict(id=s, name=n, desc='Done when: ' + template.get(s, {}).get('decision', '')) for s, n in CHAPTER_PIECES]))
    where = {(s['id'], p['id']): p for s in sections for p in s['pieces']}
    for p in where.values(): p['items'] = []

    # pictures: reuse the board's placed copies (already at most 640 px), else resize the source
    os.makedirs(os.path.join(OUT, 'img'), exist_ok=True)
    used = set()
    def pic(src):
        name = build.tag(src)
        dst = os.path.join(OUT, 'img', name)
        placed = os.path.join(BOARD_DIR, 'site', 'img', name)
        if not os.path.exists(dst):
            if os.path.exists(placed): shutil.copyfile(placed, dst)
            else:
                full = os.path.join(BOARD_DIR, src) if os.path.exists(os.path.join(BOARD_DIR, src)) else os.path.join(build.REPO, src)
                if not os.path.exists(full): return None
                build.place(full, dst)
        used.add(name)
        return 'img/' + name

    cards = {it['id']: it for it in board['items']}
    for cid, it in cards.items():
        m = mapping['cards'].get(cid)
        figs = []
        for kind, lst in (('now', it['issue'].get('shots', [])), ('mock', it['proposal'].get('mocks', []))):
            for f in lst:
                u = pic(f['src'])
                if u: figs.append({'src': u, 'cap': f.get('caption', ''), 'kind': kind})
        item = {'id': cid, 'title': it['title'], 'stage': it['stage'], 'why': it.get('why', ''), 'badge': it.get('badge'),
                'ask': it.get('ask'), 'figs': figs, 'area': (m or {}).get('area'), 'note': (m or {}).get('why'), 'unsure': (m or {}).get('unsure', False),
                'events': [{'date': e.get('date', ''), 'kind': e.get('kind'), 'text': build.ev_text(e)} for e in it.get('events', [])]}
        if m: where[(m['section'], m['piece'])]['items'].append(item)
        else: mapping['unplaced'][cid] = mapping['unplaced'].get(cid, 'not in mapping.json')

    for (sid, _), p in where.items():
        p['label'] = label([i['stage'] for i in p['items']])
        p['done'] = sum(i['stage'] == 'Built' for i in p['items'])
        p['active'] = sum(i['stage'] not in ('Later', 'Closed') for i in p['items'])
        decs = sorted([dict(i['badge'], card=i['id']) for i in p['items'] if i['badge']], key=lambda b: build.tkey(b['date']))
        p['badge'] = decs[-1] if decs else None
    for root, _, files in os.walk(os.path.join(OUT, 'img')):
        for fn in files:
            if fn not in used: os.remove(os.path.join(root, fn))

    unplaced = [{'id': c, 'title': cards[c]['title'], 'stage': cards[c]['stage'], 'why': r} for c, r in mapping['unplaced'].items() if c in cards]
    data = {'sections': sections, 'unplaced': unplaced, 'built': time.strftime('%H:%M, %d %b %Y'), 'ncards': len(cards)}
    tokens = open(os.path.join(build.SITE, 'agi-tokens.css')).read()
    page = PAGE.replace('__TOKENS__', tokens).replace('__DATA__', json.dumps(data, ensure_ascii=False).replace('</', '<\\/'))
    tmp = os.path.join(OUT, '.index.html.tmp')
    open(tmp, 'w').write(page); os.replace(tmp, os.path.join(OUT, 'index.html'))
    for s in sections:
        labs = {}
        for p in s['pieces']: labs[p['label']] = labs.get(p['label'], 0) + 1
        print(f"{s['name']:13s} {len(s['pieces']):2d} pieces, {sum(len(p['items']) for p in s['pieces']):3d} cards: " + ', '.join(f'{k} {v}' for k, v in labs.items()))
    print(f"{len(unplaced)} unplaced; {len(used)} pictures -> {os.path.relpath(OUT, BOARD_DIR)}/index.html")


PAGE = r'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<title>The Cinder King board (mock v3)</title>
<style>
__TOKENS__
</style>
<style>
  html { background: var(--grey-primary); }
  body { margin: 0; background: var(--grey-primary); color: var(--text-primary); font-family: var(--font-body); font-size: var(--fs-primary); line-height: var(--lh-body); }
  .wrap { max-width: var(--max-width); margin: 0 auto; padding: 0 var(--gutter); box-sizing: border-box; }
  header.top { background: var(--page-gradient) var(--page-base); color: var(--text-on-dark); padding: var(--sp-6) 0 var(--sp-5); }
  header.top h1 { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: var(--fs-display); letter-spacing: var(--ls-display); line-height: 1.05; }
  header.top h1 a { color: inherit; text-decoration: none; }
  header.top p { margin: var(--sp-1) 0 0; font-size: var(--fs-secondary); color: rgba(255,255,255,.72); }
  .mockflag { display: inline-block; margin-left: var(--sp-2); vertical-align: middle; font-family: var(--font-body); font-size: var(--fs-chip); font-weight: var(--fw-strong);
    letter-spacing: var(--ls-label); text-transform: uppercase; padding: 4px 8px; border-radius: var(--radius-pill); background: rgba(255,255,255,.16); color: #fff; }
  main { padding: var(--sp-5) 0 var(--sp-8); }
  h2.lbl, .lbl { margin: 0 0 var(--sp-3); font-size: var(--fs-label); font-weight: var(--fw-strong); text-transform: uppercase; letter-spacing: var(--ls-label); color: var(--text-secondary); }
  .crumbs { font-size: var(--fs-secondary); color: var(--text-quiet); margin: 0 0 var(--sp-3); display: flex; gap: 6px; flex-wrap: wrap; }
  .crumbs a { color: var(--link); text-decoration: none; font-weight: var(--fw-strong); } .crumbs a:hover { text-decoration: underline; }

  /* the big buttons */
  .big { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: var(--sp-3); margin: 0 0 var(--sp-6); }
  .big.story { grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); }
  a.btn { display: grid; gap: var(--sp-2); text-decoration: none; color: inherit; background: var(--panel-white); border: 1px solid var(--border); border-radius: var(--radius-panel);
    box-shadow: var(--shadow-panel); padding: var(--sp-4); min-width: 0; }
  a.btn:hover { border-color: var(--border-strong); box-shadow: var(--shadow-panel-raised); }
  a.btn:focus-visible, a.tile:focus-visible { outline: 2px solid var(--action-blue); outline-offset: 2px; }
  a.btn .nm { font-size: var(--fs-heading); font-weight: var(--fw-strong); line-height: var(--lh-tight); }
  a.btn .sub { font-size: var(--fs-secondary); color: var(--text-quiet); line-height: var(--lh-tight); margin-top: -4px; }
  a.btn .prog { font-size: var(--fs-secondary); color: var(--text-secondary); font-variant-numeric: tabular-nums; }
  a.btn .prog b { color: var(--text-primary); }
  a.btn .prog .yt { color: var(--st-oncall-ink); font-weight: var(--fw-strong); }
  a.btn.wait { border-top: 4px solid var(--st-oncall); }
  .bar { display: flex; height: 8px; border-radius: var(--radius-pill); overflow: hidden; background: var(--grey-secondary); }
  .bar i { display: block; height: 100%; }
  .L-done { background: var(--st-up); } .L-gpu { background: var(--id-3); } .L-turn { background: var(--st-oncall); } .L-prog { background: var(--st-current); } .L-none { background: var(--grey-secondary); }

  /* labels */
  .st { display: inline-flex; align-items: center; gap: 6px; font-size: var(--fs-chip); font-weight: var(--fw-strong); line-height: 1; padding: 4px 8px 4px 7px; border-radius: var(--radius-pill); white-space: nowrap; }
  .st i { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
  .st.done { background: var(--st-up-tint); color: var(--st-up-ink); } .st.done i { background: var(--st-up); }
  .st.gpu { background: var(--id-3-tint); color: var(--id-3-ink); } .st.gpu i { background: var(--id-3); }
  .st.turn { background: var(--st-oncall-tint); color: var(--st-oncall-ink); } .st.turn i { background: var(--st-oncall); }
  .st.prog { background: var(--st-current-tint); color: var(--st-current-ink); } .st.prog i { background: var(--st-current); }
  .st.none { background: var(--st-off-tint); color: var(--st-off-ink); } .st.none i { background: var(--st-off); }
  .st.park { background: transparent; color: var(--text-quiet); border: 1px dashed var(--border-strong); } .st.park i { background: var(--text-quiet); }
  .legend { display: flex; flex-wrap: wrap; gap: var(--sp-2); margin: 0 0 var(--sp-5); align-items: center; }
  .legend .txt { font-size: var(--fs-secondary); color: var(--text-quiet); }

  /* a section: its piece tiles */
  .sechead { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--sp-2) var(--sp-4); margin: 0 0 var(--sp-2); }
  .sechead h2 { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: calc(var(--fs-display) * .8); line-height: 1.1; }
  .sechead .sub { color: var(--text-secondary); font-size: var(--fs-secondary); }
  .secbar { margin: 0 0 var(--sp-2); max-width: 520px; }
  .secprog { font-size: var(--fs-secondary); color: var(--text-secondary); margin: 0 0 var(--sp-5); }
  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: var(--sp-3); }
  a.tile { display: grid; grid-template-rows: auto 1fr; text-decoration: none; color: inherit; background: var(--panel-white); border: 1px solid var(--border); border-radius: var(--radius-panel);
    box-shadow: var(--shadow-panel); overflow: hidden; min-width: 0; }
  a.tile:hover { border-color: var(--border-strong); box-shadow: var(--shadow-panel-raised); }
  a.tile .th { aspect-ratio: 16 / 7; background: var(--grey-tertiary); overflow: hidden; display: flex; align-items: center; justify-content: center; }
  a.tile .th img { width: 100%; height: 100%; object-fit: cover; image-rendering: pixelated; }
  a.tile .th .no { font-family: var(--font-mono); font-size: var(--fs-chip); color: var(--text-quiet); }
  a.tile .tx { padding: var(--sp-3) var(--sp-4) var(--sp-4); display: grid; gap: var(--sp-2); align-content: start; }
  a.tile .r1 { display: flex; justify-content: space-between; align-items: center; gap: var(--sp-2); }
  a.tile .nm { font-weight: var(--fw-strong); line-height: var(--lh-tight); }
  a.tile .cnt { font-size: var(--fs-secondary); color: var(--text-quiet); font-variant-numeric: tabular-nums; }
  a.tile .slot { font-family: var(--font-mono); font-size: var(--fs-chip); color: var(--text-quiet); }
  a.tile.turn { border-top: 4px solid var(--st-oncall); }
  a.tile.empty .th { background: repeating-linear-gradient(45deg, var(--grey-primary), var(--grey-primary) 6px, var(--grey-tertiary) 6px, var(--grey-tertiary) 12px); }

  /* a piece */
  .phead { display: grid; gap: var(--sp-2); margin: 0 0 var(--sp-5); }
  .phead .r1 { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-2) var(--sp-3); }
  .phead h2 { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: calc(var(--fs-display) * .8); line-height: 1.1; }
  .phead .desc { color: var(--text-secondary); font-size: var(--fs-secondary); max-width: 70ch; }
  .appr { display: inline-flex; align-items: center; gap: 4px; font-size: var(--fs-chip); font-weight: var(--fw-strong); line-height: 1; padding: 4px 8px; border-radius: var(--radius-pill); white-space: nowrap; }
  .appr.approve { background: var(--st-up); color: #fff; } .appr.back { background: var(--st-failed-tint); color: var(--st-failed-ink); }
  .quote { font-size: var(--fs-secondary); color: var(--text-secondary); border-left: 3px solid var(--border-strong); padding: 2px 0 2px var(--sp-3); max-width: 70ch; }
  .cols { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); gap: var(--sp-6); align-items: start; }
  .panel { background: var(--panel-white); border: 1px solid var(--border); border-radius: var(--radius-panel); box-shadow: var(--shadow-panel); padding: var(--sp-4); margin: 0 0 var(--sp-5); }
  ul.check { list-style: none; margin: 0; padding: 0; }
  ul.check li { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: var(--sp-2); padding: var(--sp-3) 0; border-top: 1px solid var(--border); }
  ul.check li:first-child { border-top: 0; padding-top: 0; }
  .box { width: 18px; height: 18px; border-radius: 5px; border: 2px solid var(--border-strong); box-sizing: border-box; margin-top: 2px; display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 12px; font-weight: 700; }
  .box.Built { background: var(--st-up); border-color: var(--st-up); }
  .box.GPU { border-color: var(--id-3); background: var(--id-3-tint); }
  .box.Turn { border-color: var(--st-oncall); background: var(--st-oncall-tint); }
  .box.Work { border-color: var(--st-current); background: var(--st-current-tint); }
  .box.Park { border-style: dashed; }
  ul.check .t { font-weight: var(--fw-strong); line-height: var(--lh-tight); }
  ul.check .t .id { font-family: var(--font-mono); font-weight: var(--fw-primary); font-size: var(--fs-secondary); color: var(--text-quiet); margin-right: 6px; }
  ul.check .m { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 6px; }
  ul.check .why { font-size: var(--fs-secondary); color: var(--text-secondary); line-height: var(--lh-tight); margin-top: 4px; overflow-wrap: anywhere; }
  ul.check .ask { font-size: var(--fs-secondary); color: var(--st-oncall-ink); background: var(--st-oncall-tint); border-radius: var(--radius-chip); padding: 6px 8px; margin-top: 6px; line-height: var(--lh-tight); }
  ul.check li.parked { opacity: .65; }
  .area { font-size: var(--fs-label); font-weight: var(--fw-strong); text-transform: uppercase; letter-spacing: var(--ls-label); color: var(--text-quiet); margin: var(--sp-4) 0 var(--sp-1); }
  .area:first-child { margin-top: 0; }
  .colname { font-size: var(--fs-chip); color: var(--text-quiet); }
  .figs { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-3); }
  figure { margin: 0; min-width: 0; }
  figure img { display: block; width: 100%; height: auto; border-radius: var(--radius-chip); border: 1px solid var(--border); background: var(--grey-tertiary); image-rendering: pixelated; }
  figcaption { font-size: var(--fs-chip); color: var(--text-secondary); margin-top: 4px; line-height: var(--lh-tight); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  figcaption .id { font-family: var(--font-mono); color: var(--text-quiet); }
  ol.hist { list-style: none; margin: 0; padding: 0; }
  ol.hist li { display: grid; grid-template-columns: 74px minmax(0, 1fr); gap: var(--sp-2); padding: var(--sp-2) 0; border-top: 1px solid var(--border); font-size: var(--fs-secondary); line-height: var(--lh-tight); }
  ol.hist li:first-child { border-top: 0; }
  ol.hist .d { color: var(--text-quiet); font-variant-numeric: tabular-nums; }
  ol.hist .k { font-weight: var(--fw-strong); }
  ol.hist .k.approve { color: var(--st-up-ink); } ol.hist .k.back { color: var(--st-failed-ink); } ol.hist .k.ask { color: var(--st-oncall-ink); }
  ol.hist .id { font-family: var(--font-mono); color: var(--text-quiet); }
  ol.hist .tx { color: var(--text-secondary); overflow-wrap: anywhere; }
  button.more { font: inherit; font-size: var(--fs-secondary); font-weight: var(--fw-strong); color: var(--link); background: none; border: 0; padding: var(--sp-2) 0 0; cursor: pointer; }
  .emptynote { color: var(--text-quiet); font-size: var(--fs-secondary); }
  .tray { margin-top: var(--sp-4); }
  .tray li { font-size: var(--fs-secondary); }
  footer { background: var(--footer-black); color: rgba(255,255,255,.7); font-size: var(--fs-secondary); padding: var(--sp-4) 0; }

  @media (max-width: 760px) {
    header.top { padding: var(--sp-5) 0 var(--sp-4); }
    .big { grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
    .big.story { grid-template-columns: 1fr 1fr; }
    a.btn { padding: var(--sp-3); }
    a.btn .nm { font-size: var(--fs-primary); }
    .tiles { grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
    a.tile .tx { padding: var(--sp-2) var(--sp-3) var(--sp-3); }
    a.tile .r1 { flex-direction: column; align-items: flex-start; }
    .cols { grid-template-columns: 1fr; gap: 0; }
  }
</style></head>
<body>
<header class="top"><div class="wrap">
  <h1><a href="#">The Cinder King</a><span class="mockflag">Mock v3</span></h1>
  <p id="sub"></p>
</div></header>
<main><div class="wrap" id="view"></div></main>
<footer><div class="wrap">A mock for the author to approve (board v3, 27 Nov). Real cards and states from board.json; nothing here changes the live board. Built <span id="built"></span>.</div></footer>
<script id="data" type="application/json">__DATA__</script>
<script>
const D = JSON.parse(document.getElementById('data').textContent);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LCLS = {'Done':'done','On the GPU':'gpu','Your turn':'turn','In progress':'prog','Not started':'none'};
const BARC = {'Done':'L-done','On the GPU':'L-gpu','Your turn':'L-turn','In progress':'L-prog','Not started':'L-none'};
const ORDER = ['Done','On the GPU','Your turn','In progress','Not started'];
const ICLS = {'Built':'done','On the GPU':'gpu','Your turn':'turn','My work':'prog','Backlog':'none','Later':'park','Closed':'park'};
const BOX = {'Built':'Built','On the GPU':'GPU','Your turn':'Turn','My work':'Work','Later':'Park','Closed':'Park'};
const KIND = {ask:'Asked', answer:'Answered', approve:'Approved', back:'Sent back', doing:'Working', done:'Done', later:'Parked', close:'Closed', note:'Note'};
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const day = d => { const m = /(\d{4})-(\d\d)-(\d\d)/.exec(d || ''); return m ? (+m[3]) + ' ' + MON[+m[2] - 1] : ''; };
const pill = (l, cls) => `<span class="st ${cls || LCLS[l]}"><i></i>${esc(l)}</span>`;
const sec = id => D.sections.find(s => s.id === id);
document.getElementById('built').textContent = D.built;

function counts(s) { const c = {}; ORDER.forEach(k => c[k] = 0); s.pieces.forEach(p => c[p.label]++); return c; }
function bar(s) { const c = counts(s), n = s.pieces.length;
  return `<div class="bar" aria-hidden="true">${ORDER.filter(k => k !== 'Not started' && c[k]).map(k => `<i class="${BARC[k]}" style="width:${100 * c[k] / n}%"></i>`).join('')}</div>`; }
function progress(s) { const c = counts(s);
  let t = `<b>${c['Done']} of ${s.pieces.length}</b> done`;
  if (c['Your turn']) t += ` · <span class="yt">${c['Your turn']} your turn</span>`;
  if (c['On the GPU']) t += ` · ${c['On the GPU']} on the GPU`;
  if (c['In progress']) t += ` · ${c['In progress']} in progress`;
  return t; }
function badge(b) { return b ? `<span class="appr ${b.kind}" title="${esc(b.card + ': “' + b.text + '”')}">${b.kind === 'approve' ? '✓ Approved' : '↩ Sent back'} ${esc(day(b.date))}</span>` : ''; }
function legend() { return `<div class="legend"><span class="txt">Each piece has one label:</span>${['Not started','In progress','Your turn','On the GPU','Done'].map(l => pill(l)).join('')}</div>`; }

function topView() {
  document.getElementById('sub').textContent = `${D.ncards} work items in ${D.sections.reduce((a, s) => a + s.pieces.length, 0)} set pieces`;
  const btn = s => { const c = counts(s);
    return `<a class="btn${c['Your turn'] ? ' wait' : ''}" href="#/${s.id}"><div class="nm">${esc(s.name)}</div>${s.kind === 'story' ? `<div class="sub">${esc(s.blurb)}</div>` : ''}
      ${bar(s)}<div class="prog">${progress(s)}</div></a>`; };
  const waiting = [];
  D.sections.forEach(s => s.pieces.forEach(p => { if (p.label === 'Your turn') waiting.push([s, p]); }));
  return legend() +
    (waiting.length ? `<h2 class="lbl">Waiting for you (${waiting.length})</h2><div class="panel" style="padding:var(--sp-3) var(--sp-4)"><div style="display:flex;flex-wrap:wrap;gap:var(--sp-2)">${waiting.map(([s, p]) =>
      `<a href="#/${s.id}/${p.id}" style="text-decoration:none">${pill(s.name + ' › ' + p.name, 'turn')}</a>`).join('')}</div></div>` : '') +
    `<h2 class="lbl">The game</h2><div class="big">${D.sections.filter(s => s.kind === 'frame').map(btn).join('')}</div>` +
    `<h2 class="lbl">The story</h2><div class="big story">${D.sections.filter(s => s.kind === 'story').map(btn).join('')}</div>` +
    (D.unplaced.length ? `<details class="tray"><summary class="lbl" style="cursor:pointer">Not placed yet (${D.unplaced.length})</summary><ul>${D.unplaced.map(u =>
      `<li><span class="id" style="font-family:var(--font-mono);color:var(--text-quiet)">${esc(u.id)}</span> ${esc(u.title)} <span class="colname">(${esc(u.stage)}) ${esc(u.why)}</span></li>`).join('')}</ul></details>` : '');
}

function thumb(p) { for (let i = p.items.length - 1; i >= 0; i--) { const f = p.items[i].figs; if (f.length) return f[f.length - 1].src; } return null; }

function section(s) {
  document.getElementById('sub').textContent = s.kind === 'story' ? s.name + ': ' + s.blurb : s.blurb;
  return `<div class="crumbs"><a href="#">All</a><span>›</span><span>${esc(s.name)}</span></div>
    <div class="sechead"><h2>${esc(s.name)}</h2><span class="sub">${esc(s.kind === 'story' ? s.blurb : '')}</span></div>
    <div class="secbar">${bar(s)}</div><div class="secprog">${progress(s)}</div>
    <div class="tiles">${s.pieces.map(p => { const th = thumb(p), n = p.items.length;
      const cnt = n ? `${p.done} of ${p.active} built` + (n > p.active ? ` · ${n - p.active} parked` : '') : 'no work items yet';
      return `<a class="tile ${p.label === 'Your turn' ? 'turn' : ''} ${n ? '' : 'empty'}" href="#/${s.id}/${p.id}">
        <div class="th">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : `<span class="no">${n ? 'no picture yet' : ''}</span>`}</div>
        <div class="tx"><div class="r1"><span class="nm">${esc(p.name)}</span>${pill(p.label)}</div>
        <div class="cnt">${cnt}</div>${p.badge ? `<div>${badge(p.badge)}</div>` : ''}</div></a>`; }).join('')}</div>`;
}

function itemRow(i) {
  const parked = i.stage === 'Later' || i.stage === 'Closed';
  return `<li class="${parked ? 'parked' : ''}"><div class="box ${BOX[i.stage] || ''}">${i.stage === 'Built' ? '✓' : ''}</div><div>
    <div class="t"><span class="id">${esc(i.id)}</span>${esc(i.title)}</div>
    <div class="m">${pill(i.stage, ICLS[i.stage])}${badge(i.badge && Object.assign({card: i.id}, i.badge))}</div>
    ${i.ask ? `<div class="ask"><b>The question (${esc(day(i.ask.date))}):</b> ${esc(i.ask.text)}</div>` : (i.why && i.stage !== 'Your turn' ? `<div class="why">${esc(i.why)}</div>` : '')}
  </div></li>`;
}

function piece(s, p) {
  document.getElementById('sub').textContent = s.name + ' › ' + p.name;
  const act = p.items.filter(i => i.stage !== 'Later' && i.stage !== 'Closed'), park = p.items.filter(i => !act.includes(i));
  let list;
  if (!p.items.length) list = `<p class="emptynote">No work items yet. When this piece's turn comes, its cards are made here.</p>`;
  else if (act.some(i => i.area)) {
    const areas = [...new Set(act.map(i => i.area || 'Other'))];
    list = areas.map(a => `<div class="area">${esc(a)}</div><ul class="check">${act.filter(i => (i.area || 'Other') === a).map(itemRow).join('')}</ul>`).join('');
  } else list = `<ul class="check">${act.map(itemRow).join('')}</ul>`;
  if (park.length) list += `<div class="area">Parked or closed</div><ul class="check">${park.map(itemRow).join('')}</ul>`;
  const figs = []; p.items.slice().reverse().forEach(i => i.figs.slice().reverse().forEach(f => figs.push([i, f])));
  const ev = []; p.items.forEach(i => i.events.forEach(e => ev.push(Object.assign({card: i.id}, e))));
  ev.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const b = p.badge;
  return `<div class="crumbs"><a href="#">All</a><span>›</span><a href="#/${s.id}">${esc(s.name)}</a><span>›</span><span>${esc(p.name)}</span></div>
    <div class="phead"><div class="r1"><h2>${esc(p.name)}</h2>${pill(p.label)}${badge(b)}</div>
      <div class="desc">${esc(p.desc)}${p.items.length ? ` · ${p.done} of ${p.active} work items built` : ''}</div>
      ${b ? `<div class="quote">${b.kind === 'approve' ? 'Approved' : 'Sent back'} on ${esc(b.card)}, ${esc(day(b.date))}: “${esc(b.text)}”</div>` : ''}</div>
    <div class="cols"><div>
      <h2 class="lbl">Checklist (${p.items.length})</h2><div class="panel">${list}</div>
      <h2 class="lbl">History</h2><div class="panel">${ev.length ? `<ol class="hist" id="hist">${ev.map((e, n) =>
        `<li ${n >= 12 ? 'hidden' : ''}><span class="d">${esc(day(e.date))}</span><span><span class="k ${esc(e.kind)}">${esc(KIND[e.kind] || e.kind)}</span> <span class="id">${esc(e.card)}</span> <span class="tx">${esc(e.text)}</span></span></li>`).join('')}</ol>
        ${ev.length > 12 ? `<button class="more" onclick="document.querySelectorAll('#hist li[hidden]').forEach(x=>x.hidden=false);this.remove()">Show all ${ev.length}</button>` : ''}` : '<p class="emptynote">Nothing recorded yet.</p>'}</div>
    </div><div>
      <h2 class="lbl">Pictures (${figs.length})</h2><div class="panel">${figs.length ? `<div class="figs">${figs.slice(0, 10).map(([i, f]) =>
        `<figure><a href="${esc(f.src)}" target="_blank"><img src="${esc(f.src)}" alt="" loading="lazy"></a><figcaption><span class="id">${esc(i.id)}</span> ${esc(f.cap)}</figcaption></figure>`).join('')}</div>
        ${figs.length > 10 ? `<p class="emptynote" style="margin:var(--sp-3) 0 0">and ${figs.length - 10} older pictures</p>` : ''}` : '<p class="emptynote">No pictures yet.</p>'}</div>
    </div></div>`;
}

function route() {
  const [sid, pid] = location.hash.replace(/^#\/?/, '').split('/');
  const s = sid && sec(sid), p = s && pid && s.pieces.find(x => x.id === pid);
  document.getElementById('view').innerHTML = p ? piece(s, p) : s ? section(s) : topView();
  document.title = 'The Cinder King board (mock v3)' + (s ? ' · ' + s.name : '') + (p ? ' › ' + p.name : '');
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route); route();
</script>
</body></html>
'''

if __name__ == '__main__':
    main()
