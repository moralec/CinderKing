# Builds the character map page from the compiled Prologue pack (P.json): who stands where, and every talk, with what opens it.
import json, base64, html, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lore import LORE, ROWAN, OFFSTAGE
pack = json.load(open(sys.argv[1])); out = sys.argv[2]
G = '/home/moralec/Work/CinderKing/game-v2/'
E = html.escape
def face(pid, mood='calm'):
    try: return 'data:image/png;base64,' + base64.b64encode(open(f'{G}assets/portraits/{pid}-{mood}.png','rb').read()).decode()
    except FileNotFoundError: return ''
LOOK = {'looked-apples': "Rowan looked at Mabel's apple barrow", 'looked-pond': 'Rowan looked at the pond',
        'looked-waystation': 'Rowan looked at the waystation ruin', 'looked-honey': 'Rowan looked at the honey jars',
        'looked-well': 'Rowan looked at the old well', 'looked-wheat': 'Rowan looked at the north wheat',
        'looked-barrels': 'Rowan looked at the Kettle\'s barrels', 'looked-mill': 'Rowan looked at the mill wheel'}
def cond(w):
    """(kind, words) for a talk's condition. kind: base | quest | look | after"""
    if w is None: return ('base', 'Any other time')
    ws = [w] if isinstance(w, str) else w
    if any(x.startswith('has:') for x in ws):
        it = next(x for x in ws if x.startswith('has:'))[4:].replace('-', ' ')
        return ('look', f'Rowan carries the {it} (keepsake, once)')
    if any(x.startswith('asked-') for x in ws):
        return ('after', 'after the answer before it (the chain)')
    if any(x.startswith('looked-') for x in ws):
        l = next(x for x in ws if x.startswith('looked-'))
        return ('look', LOOK[l] + ' (once)')
    words = {'stage:lost-things:0': 'Lost Things: before Orwyn asks', 'stage:lost-things:1-3': 'Lost Things: while searching',
             'active:lost-things': 'Lost Things: while searching', 'stage:lost-things:4': 'Lost Things: all three found',
             'done:lost-things': 'After Lost Things (the key is his)', 'morning': 'The morning after the storm',
             'stage:cellar-rats:0': 'Rats in the Kettle: Pella asks', 'stage:cellar-rats:1': 'Rats in the Kettle: rats still there',
             'stage:cellar-rats:2': 'Rats in the Kettle: the Ham Thief beaten', 'done:cellar-rats': 'After Rats in the Kettle',
             'stage:the-restless-crypt:0': 'Chapter 1 begins: the Thornwood bell', 'hollis-tale': 'after hearing his tale',
             'not:hollis-tale': 'before his tale'}
    parts = [words.get(x, x) for x in ws if not x.startswith('not:stage') and not x.startswith('not:got') and not x.startswith('not:asked')]
    kind = 'after' if any(x.startswith('done:') or x == 'morning' or 'crypt' in x for x in ws) else 'quest'
    return (kind, ', '.join(parts))
def pg(p): return p if isinstance(p, str) else p.get('text', '')
def gives(do):
    g = []
    for s in do or []:
        if 'give' in s:
            if s['give']: g.append(', '.join(s['give']).replace('-', ' '))
            if s.get('gold'): g.append(f"{s['gold']} gold")
            if s.get('xp'): g.append(f"{s['xp']} XP")
        if 'heal' in s: g.append(f"heals {s['heal']} HP")
        if 'quest' in s: g.append(f"quest {s['quest'].replace('-', ' ')}: {s['to']}")
        if 'cover' in s: g.append('Chapter 1 cover' if s['cover'] == 'ch1' else 'cover')
        if 'set-flag' in s and s['set-flag'] == 'hollis-tale': g.append('unlocks Orwyn\'s Cador reply')
    return g
WHERE = {}
for p in pack['places']:
    if p.get('at'): WHERE[p['who']] = p['at'].split('#')
PLACE = {'pond-bench': 'the bench by the pond', 'maren-door': 'her cottage door, north', 'bar': 'behind the bar, the Brass Kettle',
         'counter': 'the counter, Fenn\'s Store', 'hollis-bench': 'his bench'}
ROLE = {'orwyn': 'Old fisherman, the family friend. Gives the Prologue\'s quest and the key.',
        'elder-maren': 'The village elder. Sends Rowan to Thornwood: Chapter 1.',
        'pella-thrushcombe': 'Keeps the Brass Kettle inn. Rats in the Kettle.',
        'mabel-fenn': 'Runs Fenn\'s Store. Gossip, hints, a soft heart.',
        'old-hollis': 'The storyteller. The tale of the Cinder King and Sir Cador.'}
def lis(items): return ''.join(f'<li class="t-{t}"><span class="tg">{"in the files" if t=="set" else "approved 28 Nov"}</span>{E(x)}</li>' for t, x in items)
def lore(L):
    parts = [('What they know for the story', L.get('story')), ('Their own background', L.get('background')),
             ('Ties to Rowan and the others', L.get('ties')), ('Threads to grow', L.get('gaps'))]
    return '<div class="lore">' + ''.join(f'<div><h4>{h}</h4><ul>{lis(v)}</ul></div>' for h, v in parts if v) + '</div>'
ORDER = ['orwyn', 'old-hollis', 'pella-thrushcombe', 'mabel-fenn', 'elder-maren']
cards = []
for pid in ORDER:
    rows = []
    for t in pack['talks'][pid]:
        kind, when = cond(t.get('when'))
        lines = [pg(x) for x in t.get('greet', [])]
        if t.get('turn'): lines = lines[:1] + ['(then one of: ' + ' / '.join(lines[1:]) + ')'] if len(lines) > 1 else lines
        reps = []
        for r in t.get('replies') or []:
            rk = ''
            if r.get('when'): rk = cond(r['when'])[1]
            if r.get('once'): rk = (rk + ', once').strip(', ')
            reps.append(f"<li><b>[{E(r['say'])}]</b>{(' <i>' + E(rk) + '</i>') if rk else ''}<span>{E(pg(r['pages'][0]) if r.get('pages') else '(leaves)')}</span>"
                        + (''.join(f'<em class="gift">{E(x)}</em>' for x in gives(r.get('do')))) + '</li>')
        g = gives(t.get('do'))
        rows.append(f'''<div class="talk k-{kind}"><div class="when"><span class="chip">{dict(base="default",quest="quest",look="look, then ask",after="later")[kind]}</span>{E(when)}</div>
<div class="said">{''.join(f'<p>{E(l)}</p>' for l in lines)}{('<ul class="reps">' + ''.join(reps) + '</ul>') if reps else ''}
{('<div class="gifts">' + ''.join(f'<em class="gift">{E(x)}</em>' for x in g) + '</div>') if g else ''}</div></div>''')
    m, spot = WHERE.get(pid, ['', ''])
    cards.append(f'''<section class="person" id="{pid}"><header><img src="{face(pid)}" alt="" width="64" height="64"><div><h2>{E({"orwyn":"Orwyn","old-hollis":"Old Hollis","pella-thrushcombe":"Pella Thrushcombe","mabel-fenn":"Mabel Fenn","elder-maren":"Elder Maren"}[pid])}</h2>
<p class="role">{E(ROLE[pid])}</p><p class="at">Stands at {E(PLACE.get(spot, spot))}</p></div></header>
{lore(LORE[pid])}<h4 class="talkhead">Their conversations</h4><p class="hint">Top to bottom is the order the game checks: the first one that is true is what they say.</p>{''.join(rows)}</section>''')
# Rowan's own lines
th = []
for s in pack['start']:
    if s.get('who') == 'rowan': th.append(('When the game starts, after the cover', s['say']))
for t in pack['things']:
    for e in t.get('says') or []:
        for d in e.get('do') or []:
            if d.get('who') == 'rowan': th.append((f"A on {t['id'].replace('-', ' ')}", d['say']))
rowan = ''.join(f'<li><b>{E(w)}</b>{"".join(f"<span>{E(x)}</span>" for x in s)}</li>' for w, s in th)
looks = [('apples', "Mabel's barrow", 'Mabel Fenn', 'an apple: heals 3, 10 XP'), ('pond', 'The pond', 'Orwyn', 'the tale of Old Pike: 10 XP'),
         ('waystation', 'The waystation ruin', 'Old Hollis', 'his grandmother and the Night of Ash: 15 XP'), ('honey', 'The honey jars', 'Pella Thrushcombe', 'honey on bread: heals 1, 5 XP')]
looktable = ''.join(f'<tr><td>{a}</td><td>“{E(next(d["say"][0] for t in pack["things"] for e in t.get("says") or [] for d in e.get("do") or [] if d.get("who")=="rowan" and t["id"]==dict(apples="fenn-barrow",pond="pond",waystation="waystation-ruin",honey="honey-jars")[k]))}”</td><td>{b}</td><td>{c}</td></tr>' for k, a, b, c in looks)
page = open(sys.argv[3]).read().replace('{{CARDS}}', ''.join(cards)).replace('{{ROWAN}}', rowan).replace('{{LOOKS}}', looktable).replace('{{ROWANFACE}}', face('rowan')).replace('{{ROWANLORE}}', lore(ROWAN)).replace('{{OFFSTAGE}}', ''.join(f'<li class="t-{t}"><span class="tg">{"in the files" if t=="set" else "approved 28 Nov"}</span><b>{E(n)}</b>: {E(d)}</li>' for n, d, t in OFFSTAGE))
open(out, 'w').write(page)
