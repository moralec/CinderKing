#!/usr/bin/env python3
"""make_mock.py: a clickable mock of the board v2 (card CK-146): the cards of board/board.json regrouped as the review proposes
(board/designs/board-review/PROPOSAL.md), the per-chapter template, the Prologue's full set of cards (new ones marked "proposed"),
a kanban view with Group and Chapter filters, and the Plan view (chapters across, the 15 slots down).
Reads board/board.json, writes board/site/mock-v2/index.html. Changes nothing on the real board.
  python3 -I board/designs/board-v2/make_mock.py"""
import html, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
BOARD = os.path.join(HERE, '..', '..', 'board.json')
OUT = os.path.join(HERE, '..', '..', 'site', 'mock-v2', 'index.html')

TEMPLATE = [
    ('T0', 'Chapter plan', 'the sequence approved in words'),
    ('T1', 'Script, scene by scene', 'each scene approved'),
    ('T2', 'Cover and chronicle', 'cover picture and chronicle lines approved'),
    ('T3', 'Gates and roadblocks', 'which roads open and close, and why'),
    ('T4', 'Area maps (one card per area)', 'layout mock approved, on the size rule'),
    ('T5', 'Interiors', 'room mocks approved'),
    ('T6', 'Characters and portraits', 'sheets and faces approved'),
    ('T7', 'Animals and others', 'sprites and behaviour approved'),
    ('T8', 'Encounters', 'monster list and rates approved'),
    ('T9', 'Main quest', 'built from the script; a mock only for new UI'),
    ('T10', 'Side quests', 'hook and giver approved'),
    ('T11', 'Scene builds (one GPU run each)', 'a mock only where a scene shows something new'),
    ('T12', 'Items, rewards and balance', 'numbers OK after play'),
    ('T13', 'Music and sound', 'later round'),
    ('T14', 'Playtest and sign-off', 'you play it end to end: done'),
]
CHAPTERS = ['P', '1', '2', '3', '4', '5', '6', '7', '8', '?']
CH_NAME = {'P': 'Prologue', '?': 'No chapter yet', **{str(n): f'Ch {n}' for n in range(1, 9)}}

ids = lambda *ns: [f'CK-{n:02d}' if n < 100 else f'CK-{n}' for n in ns]
SYSTEMS = {
    'Battle': ids(4, 5, 6, 7, 8, 60, 125),
    'Menus & items': ids(15, 16, 17, 18, 19, 20, 42, 44, 52, 53, 54, 55, 56, 57, 58, 59, 64, 76, 77, 80, 81, 121, 141),
    'Text & dialogue': ids(21, 22, 30, 31, 32, 33, 34, 43, 63, 96),
    'World rules': ids(9, 10, 11, 12, 36, 37, 40, 65, 49, 71, 130, 46),
    'Opening & chapter frame': ids(1, 2, 3, 67, 84, 86),
    'Economy & balance rules': ids(25, 26, 27, 28, 29, 41),
    'Hero (Rowan)': ids(61, 62, 95, 142, 123, 136, 137, 138),
    'Engine & audio': ids(88, 38),
}
ART = {'Art pipeline': ids(45, 92, 129, 140, 14), 'Tools': ids(69)}
BIBLE = {'Story bible': ids(83, 131, 35, 24, 23, 146)}
CHAPTER_SLOTS = {   # chapter -> slot -> cards (from the review's migration table)
    'P': {'T0': ids(144), 'T1': ids(145), 'T2': ids(87, 120), 'T3': ids(71), 'T4': ids(89, 122, 117, 66), 'T5': ids(91),
          'T6': ids(13, 124, 68, 119), 'T7': ids(90), 'T8': ids(126), 'T9': ids(70, 39), 'T10': ids(105)},
    '1': {'T4': ids(73, 118, 74, 128), 'T6': ids(93), 'T7': ids(94), 'T8': ids(127), 'T9': ids(97)},
    '2': {'T4': ids(75, 132, 133, 134, 135, 139), 'T9': ids(98)},
    **{str(c): {'T9': ids(96 + c)} for c in range(3, 9)},
    '?': {'T10': ids(*range(106, 117))},
}
CLOSE = set(ids(46, 123, 136)); MERGED = {'CK-14': 'CK-129'}; LATER = set(ids(137))
# the Prologue's cards still to make (from the plan CK-144 and the approved script CK-145): proposed, not on the board yet
NEW = [
    ('P', 'T4', 'Brindlemere V2.2: the Kettle cellar stairs on the back wall', 'Entered pressing up; arriving back up puts Rowan below them, so pressing down to leave the pub never sends him back into the cellar.'),
    ('P', 'T9', "Orwyn's lost things v2 (Scenes 1-3)", "Orwyn's new lines and journal pages, the find texts and the counter, the hints from Maren, Pella, Mabel and Hollis, Orwyn's replies about Rowan's father and the dragon, the key handed over."),
    ('P', 'T11', 'The chest and the note (Scene 4)', "The father's gear, the note as a keepsake read from Items, 'It fits. Almost.', the empty chest; fights in the wheat only once he holds a weapon."),
    ('P', 'T11', 'The storm (Scene 5, opening)', 'Storm light, rain and flashes over the map when he first steps out with the gear; Orwyn at the gate with his four lines. A mock for you first.'),
    ('P', 'T11', 'The night at home (Scene 5)', 'The door line, the stew (HP to full), the bookshelf with the three books and their chapters, the bed asks "Go to sleep?".'),
    ('P', 'T11', 'The night and the bell (Scene 6)', 'Fade, the three lines, the room at night with Rowan sitting up, the morning light.'),
    ('P', 'T11', 'The morning (Scene 7): the Prologue ends', "Puddles and a fallen branch, Orwyn with two rods, Maren gives The Restless Crypt, Pella's rats open, the Chapter 1 cover and chronicle."),
    ('P', 'T12', 'Prologue items and balance pass', 'The potion card at full HP, the rope sell card, whole-gp prices, the inn asks before charging, a potion a level-1 player can afford, rarer fights in the wheat.'),
    ('P', 'T13', 'Prologue sound: thunder, rain, the bell, birdsong', 'Needs the sound system (CK-38), or waits for the Game Boy music round.'),
    ('P', 'T14', 'Prologue playtest and sign-off', 'You play the Prologue end to end; your "done" closes the chapter.'),
    (None, 'Hero (Rowan)', 'Rowan the same everywhere', 'The battle sprite and the Party page from his new sheet; an indoor backdrop for the cellar fight.'),
]


def stage(it):
    if it.get('_new'): return 'Backlog'
    s = it.get('status', '')
    if s == 'Closed' or it['id'] in CLOSE or it['id'] in MERGED: return 'Closed'
    if it['id'] in LATER or s == 'Later': return 'Later'
    if s.startswith('Built') or s == 'Accepted': return 'Built'
    if s == 'In sprint': return 'Running'
    if it.get('approved') or s == 'Ready': return 'Approved'
    if s == 'Under review': return 'Under review'
    if s == 'Designed': return 'Ready for review'
    if s == 'Under design': return 'Under design'
    return 'Backlog'


def main():
    b = json.load(open(BOARD)); by = {i['id']: i for i in b['items']}; cards = []
    def put(cid, group, area, ch=None, slot=None):
        it = by.get(cid)
        if not it: return
        pts = (it.get('proposal') or {}).get('points') or []
        cards.append({'id': cid, 'title': it['title'], 'group': group, 'area': area, 'ch': ch, 'slot': slot, 'stage': stage(it),
                      'issue': (it.get('issue') or {}).get('text', ''), 'points': pts[:4], 'new': False,
                      'note': ('closed: replaced' if cid in CLOSE else f'merged into {MERGED[cid]}' if cid in MERGED else 'parked by you' if cid in LATER else '')})
    for area, cs in SYSTEMS.items():
        for c in cs: put(c, 'Systems', area)
    for area, cs in ART.items():
        for c in cs: put(c, 'Art & tools', area)
    for area, cs in BIBLE.items():
        for c in cs: put(c, 'Story bible', area)
    for ch, slots in CHAPTER_SLOTS.items():
        for slot, cs in slots.items():
            for c in cs:
                if c == 'CK-71':   # the gating system card, shown in the Prologue's T3 as its slice
                    cards.append({**next(x for x in cards if x['id'] == 'CK-71'), 'ch': 'P', 'slot': 'T3', 'group': 'Chapters', 'area': 'Prologue', 'note': 'its Prologue slice (run CK71B)', 'link': True})
                else: put(c, 'Chapters', CH_NAME[ch], ch, slot)
    for k, (ch, slot, title, text) in enumerate(NEW):
        group = 'Chapters' if ch else 'Systems'
        cards.append({'id': f'new-{k + 1}', 'title': title, 'group': group, 'area': CH_NAME[ch] if ch else slot, 'ch': ch, 'slot': slot if ch else None,
                      'stage': 'Backlog', 'issue': text, 'points': [], 'new': True, 'note': 'proposed: to make'})
    placed = {c['id'] for c in cards}; missing = [i['id'] for i in b['items'] if i['id'] not in placed]
    data = {'cards': cards, 'template': TEMPLATE, 'chapters': CHAPTERS, 'chname': CH_NAME, 'missing': missing}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w').write(PAGE.replace('/*DATA*/null', json.dumps(data, ensure_ascii=False)))
    print(OUT, len(cards), 'cards;', 'not placed:', missing)


PAGE = r"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Board v2 mock</title>
<style>
:root { --new: #7a5cc4; }
* { box-sizing: border-box; }
body { margin: 0; background: #eef1f5; color: #1a2230; font-family: var(--font-body, system-ui, sans-serif); font-size: 14px; }
header { padding: 14px 16px 8px; display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: baseline; }
h1 { font-family: var(--font-display, inherit); font-size: 20px; margin: 0; }
.mock { color: var(--text-secondary, #556); font-size: 13px; }
.bar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 0 16px 8px; }
.bar b { font-size: 12px; color: var(--text-secondary, #556); margin-right: 4px; min-width: 64px; }
.seg { border: 1px solid #c9cfdb; background: #fff; border-radius: 999px; padding: 4px 11px; font-size: 13px; cursor: pointer; color: inherit; }
.seg.on { background: #1d2b4f; color: #fff; border-color: #1d2b4f; }
main { padding: 4px 16px 40px; }
.kan { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(230px, 1fr); gap: 10px; overflow-x: auto; padding-bottom: 8px; }
.col { background: rgba(255,255,255,.5); border: 1px solid var(--border, #dde); border-radius: 10px; padding: 8px; min-height: 120px; }
.col h3 { margin: 2px 4px 8px; font-size: 13px; display: flex; justify-content: space-between; }
.card { background: var(--panel-white, #fff); border: 1px solid var(--border, #dde); border-radius: 8px; padding: 7px 8px; margin-bottom: 7px; cursor: pointer; box-shadow: 0 1px 2px rgba(0,0,0,.05); }
.card:hover { border-color: var(--action-blue, #2563eb); }
.card.new { border: 1.5px dashed var(--new); background: #f7f3ff; }
.card .t { font-size: 13px; line-height: 1.3; }
.tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }
.tag { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: var(--grey-tertiary, #eef); color: var(--text-secondary, #445); }
.tag.g-Systems { background: #e3ecfb; color: #1e3f86; } .tag.g-Chapters { background: #e5f4e8; color: #1d5a2c; }
.tag.g-Art { background: #fbefe0; color: #7a4a10; } .tag.g-Story { background: #f6e6ee; color: #7a2350; }
.tag.ch { background: #1d2b4f; color: #fff; } .tag.slot { background: #fff; border: 1px solid #ccd; } .tag.pr { background: var(--new); color: #fff; }
.id { font-size: 11px; color: var(--text-tertiary, #889); }
.grid { overflow-x: auto; }
table { border-collapse: separate; border-spacing: 4px; min-width: 1150px; }
th { font-size: 12px; text-align: left; color: var(--text-secondary, #445); padding: 4px; position: sticky; top: 0; background: #eef1f5; }
th.row { width: 190px; vertical-align: top; }
th.row small { display: block; font-weight: 400; color: var(--text-tertiary, #889); margin-top: 2px; }
td { vertical-align: top; background: rgba(255,255,255,.55); border-radius: 8px; padding: 4px; min-width: 112px; }
td.empty { border: 1.5px dashed #c5cad6; background: transparent; color: #a0a6b4; font-size: 11px; text-align: center; vertical-align: middle; }
.chip { display: block; font-size: 11.5px; line-height: 1.25; border-radius: 6px; padding: 4px 6px; margin: 3px 0; cursor: pointer; border: 1px solid transparent; }
.s-Built { background: #dff2e3; } .s-Running { background: #dbe8ff; border-color: #6c95e8; } .s-Approved { background: #e8f6d9; border-color: #9cc96b; }
.s-Under-review { background: #fff1cc; } .s-Under-design { background: #fdf6e3; } .s-Ready-for-review { background: #fff1cc; }
.s-Backlog { background: #f0f1f5; } .s-Later { background: #eceff3; color: #889; } .s-Closed { background: #f3f3f3; color: #999; text-decoration: line-through; }
.chip.new { background: #f7f3ff; border: 1.5px dashed var(--new); }
.legend { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 10px; font-size: 12px; } .legend span { padding: 2px 8px; border-radius: 6px; }
.colhead { font-size: 13px; color: var(--text-primary, #123); } .colhead small { display: block; font-weight: 400; color: var(--text-tertiary, #889); }
#win { position: fixed; inset: 0; background: rgba(10,20,40,.35); display: none; align-items: center; justify-content: center; padding: 16px; }
#win .box { background: var(--panel-white, #fff); border-radius: 12px; max-width: 620px; width: 100%; max-height: 85vh; overflow: auto; padding: 18px; }
#win h2 { font-size: 17px; margin: 4px 0 8px; } #win p, #win li { font-size: 13.5px; line-height: 1.45; } #win .x { float: right; cursor: pointer; border: 0; background: none; font-size: 20px; }
.note { font-size: 12px; color: var(--new); }
@media (max-width: 640px) { th.row { width: 130px; } }
</style></head><body>
<header><h1>Board v2</h1><span class="mock">Mock of card CK-146, built from today's board.json. The real board is unchanged. Dashed purple = proposed new card (not made yet).</span></header>
<div class="bar"><b>View</b><span id="view"></span></div>
<div class="bar" id="fbar1"><b>Group</b><span id="fg"></span></div>
<div class="bar" id="fbar2"><b>Chapter</b><span id="fc"></span></div>
<main id="main"></main>
<div id="win"><div class="box"><button class="x" onclick="shut()">&times;</button><div id="wbody"></div></div></div>
<script>
const D = /*DATA*/null;
const KAN = ['Backlog', 'Under design', 'Ready for review', 'Under review', 'Approved', 'Running', 'Built'];
const GROUPS = ['All', 'Systems', 'Chapters', 'Art & tools', 'Story bible'];
const F = { view: 'Plan', g: 'All', c: 'All' };
try { Object.assign(F, JSON.parse(localStorage.getItem('board-v2-mock') || '{}')); } catch (e) {}
if (location.hash === '#kanban') F.view = 'Kanban'; if (location.hash === '#plan') F.view = 'Plan';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const gcls = g => 'g-' + g.split(' ')[0];
function segs(el, list, key, label) {
  document.getElementById(el).innerHTML = list.map(v => `<button class="seg${F[key] === v ? ' on' : ''}" data-k="${key}" data-v="${esc(v)}">${esc(label ? label(v) : v)}</button>`).join(' ');
}
function tags(c) {
  return `<div class="tags"><span class="tag ${gcls(c.group)}">${esc(c.group)}</span>` + (c.ch ? `<span class="tag ch">${esc(D.chname[c.ch])}</span>` : `<span class="tag">${esc(c.area)}</span>`) +
    (c.slot ? `<span class="tag slot">${esc(c.slot)} ${esc((D.template.find(t => t[0] === c.slot) || [])[1] || '')}</span>` : '') + (c.new ? '<span class="tag pr">proposed</span>' : '') + '</div>';
}
function show() {
  segs('view', ['Plan', 'Kanban'], 'view');
  segs('fg', GROUPS, 'g'); segs('fc', ['All', ...D.chapters], 'c', v => v === 'All' ? 'All' : D.chname[v]);
  document.getElementById('fbar1').style.display = F.view === 'Kanban' ? '' : 'none';
  document.getElementById('fbar2').style.display = F.view === 'Kanban' ? '' : 'none';
  const M = document.getElementById('main');
  if (F.view === 'Plan') M.innerHTML = plan(); else M.innerHTML = kanban();
  try { localStorage.setItem('board-v2-mock', JSON.stringify(F)); } catch (e) {}
}
function kanban() {
  const vis = D.cards.filter(c => !c.link && c.stage !== 'Closed' && c.stage !== 'Later' && (F.g === 'All' || c.group === F.g) && (F.c === 'All' || c.ch === F.c));
  return '<div class="kan">' + KAN.map(k => { const cs = vis.filter(c => c.stage === k);
    return `<div class="col"><h3><span>${k}</span><span class="id">${cs.length}</span></h3>` + cs.map(c => `<div class="card${c.new ? ' new' : ''}" data-id="${esc(c.id)}"><div class="id">${c.new ? '' : esc(c.id)}</div><div class="t">${esc(c.title)}</div>${tags(c)}</div>`).join('') + '</div>'; }).join('') + '</div>';
}
function plan() {
  const legend = '<div class="legend">' + ['Built', 'Running', 'Approved', 'Under review', 'Under design', 'Backlog'].map(s => `<span class="s-${s.replace(/ /g, '-')}">${s === 'Running' ? 'In a GPU run' : s}</span>`).join('') + '<span class="chip new" style="display:inline-block;margin:0">proposed</span><span style="border:1.5px dashed #c5cad6">not started</span></div>';
  const done = ch => { const cs = D.cards.filter(c => c.ch === ch && !c.new && c.stage !== 'Closed'); return cs.length ? Math.round(100 * cs.filter(c => c.stage === 'Built').length / cs.length) : 0; };
  const filled = ch => D.template.filter(t => D.cards.some(c => c.ch === ch && c.slot === t[0])).length;
  let h = legend + '<div class="grid"><table><tr><th class="row">Slot<small>the decision it needs from you</small></th>' +
    D.chapters.map(ch => `<th class="colhead">${esc(D.chname[ch])}<small>${filled(ch)}/15 slots${ch === '?' ? '' : ' · ' + done(ch) + '% built'}</small></th>`).join('') + '</tr>';
  for (const [slot, name, dec] of D.template) {
    h += `<tr><th class="row">${slot} ${esc(name)}<small>${esc(dec)}</small></th>`;
    for (const ch of D.chapters) {
      const cs = D.cards.filter(c => c.ch === ch && c.slot === slot && c.stage !== 'Closed');
      if (!cs.length) { h += `<td class="empty">${ch === '?' ? '' : 'not started'}</td>`; continue; }
      h += '<td>' + cs.map(c => `<span class="chip ${c.new ? 'new' : 's-' + c.stage.replace(/ /g, '-')}" data-id="${esc(c.id)}">${c.new ? '' : '<span class="id">' + esc(c.id) + '</span> '}${esc(c.title)}</span>`).join('') + '</td>';
    }
    h += '</tr>';
  }
  const sys = D.cards.filter(c => c.group !== 'Chapters' && c.stage !== 'Closed');
  h += '</table></div><p class="mock">Outside the chapters: ' + ['Systems', 'Art & tools', 'Story bible'].map(g => `${g} ${sys.filter(c => c.group === g).length} cards`).join(', ') + ' (Kanban view, Group filter).</p>';
  return h;
}
function open_(id) {
  const c = D.cards.find(x => x.id === id); if (!c) return;
  document.getElementById('wbody').innerHTML = `<div class="id">${c.new ? 'proposed card' : esc(c.id)} · ${esc(c.stage)}</div><h2>${esc(c.title)}</h2>${tags(c)}` +
    (c.note ? `<p class="note">${esc(c.note)}</p>` : '') + (c.issue ? `<p>${esc(c.issue)}</p>` : '') + (c.points.length ? '<ul>' + c.points.map(p => `<li>${esc(p)}</li>`).join('') + '</ul>' : '');
  document.getElementById('win').style.display = 'flex';
}
function shut() { document.getElementById('win').style.display = 'none'; }
document.addEventListener('click', e => {
  const s = e.target.closest('.seg'); if (s) { F[s.dataset.k] = s.dataset.v; show(); return; }
  const c = e.target.closest('[data-id]'); if (c) open_(c.dataset.id);
  if (e.target.id === 'win') shut();
});
show();
</script></body></html>
"""

if __name__ == '__main__':
    main()
