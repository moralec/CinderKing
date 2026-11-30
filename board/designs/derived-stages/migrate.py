#!/usr/bin/env python3
"""One-off (27 Nov): turn the hand-set `status` / `approved` fields of board.json into append-only `events`.

    python3 board/designs/derived-stages/migrate.py            # dry run: prints what each card becomes
    python3 board/designs/derived-stages/migrate.py --write    # backs up board.json.bak-20261127-derived, then writes

Rules (author's brief, 27 Nov): approved text / status Ready -> approve (quote = the text, verbatim); Built* / Accepted -> done (evidence:
the first proposal point); Under design -> doing; Designed / Under review -> ask (the latest point if it reads as a question, else a
'To look at' point, else a placeholder the game agent must replace); Later / Closed -> later / close; Idea / Open / In sprint -> nothing
(cards with GPU runs: the facts decide). Card texts are not changed; `status` and `approved` are removed afterwards.
"""
import json, os, re, shutil, sys, time
from collections import Counter

BOARD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
sys.path.insert(0, BOARD)
import build  # noqa: E402

NOW = time.strftime('%Y-%m-%d %H:%M')
MON = {m: i + 1 for i, m in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split())}


def date_in(text, default=NOW):
    m = re.search(r'\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b', text or '')
    return f'2026-{MON[m.group(2)]:02d}-{int(m.group(1)):02d}' if m else default


def questionish(p):
    return '?' in p or re.match(r'(Open question|Your call|Question)', p)


# the author's own words for "sent back" where the card only paraphrases them (logs/2026-11-27.md 09:55, logs/2026-11-25 on CK-91)
BACK = {
    'CK-73': ('2026-11-27 09:55', 'yes they should', 'Claude asked: back to Under design (old piece sizes; redone with the bigger pieces of CK-162)'),
    'CK-139': ('2026-11-27 09:55', 'yes they should', 'Claude asked: back to Under design (old piece sizes; redone with the bigger pieces of CK-162)'),
    'CK-91': ('2026-11-25', 'needs a lot more work', 'back to Under design'),
}


def migrate(board):
    to_write = []
    for it in board['items']:
        st, pts = it.get('status', ''), (it.get('proposal') or {}).get('points') or []
        ev = list(it.get('events', []))
        add = lambda kind, text, date, by='migration', **kw: ev.append(dict({'date': date, 'kind': kind, 'text': text, 'by': by}, **kw))
        if it.get('approved'):
            add('approve', it['approved'], date_in(it['approved']), 'author')
        elif st == 'Ready':
            to_write.append((it['id'], 'Ready with no approval text: no approve event made'))
        if it['id'] in BACK:
            d, q, about = BACK[it['id']]
            add('back', q, d, 'author', about=about)
        if re.match(r'(Built|Accepted)', st):
            add('done', pts[0] if pts else f'status was {st!r} before 27 Nov', date_in(pts[0] if pts else ''))
        elif st == 'Under design':
            add('doing', pts[0] if pts else 'Under design (status before 27 Nov)', NOW)
        elif st in ('Designed', 'Under review'):
            last = pts[-1] if pts else ''
            look = next((p for p in pts if p.startswith('To look at')), None)
            if last and questionish(last): q = last
            elif look: q = look
            else:
                q = f'(to write) the question for the author; the card was {st!r} before 27 Nov'
                to_write.append((it['id'], 'Your turn without a question'))
            add('ask', q, date_in(q) if not q.startswith('(to write)') else NOW)
        elif st == 'Later':
            add('later', pts[0] if pts and pts[0].startswith('Parked') else 'Parked (status Later before 27 Nov)', date_in(pts[0] if pts and pts[0].startswith('Parked') else ''))
        elif st == 'Closed':
            add('close', it.get('closed') or 'Closed (status before 27 Nov)', date_in(it.get('closed') or ''))
        it['events'] = ev
        it.pop('status', None); it.pop('approved', None)
    board.pop('statuses', None)
    board.setdefault('sprints', {})['note'] = ('Cards carry their sprint (card.sprint) and their sprint steps (plan steps, plus card.steps). '
                                               'A card\'s column is derived from the runs and its events: board/RULES.md.')
    return to_write


def main():
    path = os.path.join(BOARD, 'board.json')
    board = json.load(open(path))
    before = {it['id']: (it.get('status'), bool(it.get('approved'))) for it in board['items']}
    todo = migrate(board)
    problems = []
    facts = build.run_facts(board, problems)
    lint = build.derive(board, facts)
    print(Counter(it['stage'] for it in board['items']))
    for it in board['items']:
        print(f"{it['id']:7} {str(before[it['id']]):28} -> {it['stage']:10} {('[' + it['badge']['kind'] + ']') if it['badge'] else '':9} {it['why'][:80]}")
    for t in todo: print('TODO', *t)
    for p in problems + lint: print('PROBLEM', p)
    if '--write' in sys.argv:
        bak = path + '.bak-20261127-derived'
        if not os.path.exists(bak): shutil.copyfile(path, bak)
        for it in board['items']:
            for k in ('stage', 'why', 'badge', 'ask', 'gpu', 'prep'): it.pop(k, None)
        tmp = path + '.tmp'
        with open(tmp, 'w') as f: json.dump(board, f, ensure_ascii=False, indent=1); f.write('\n')
        os.replace(tmp, path)
        print('written', path, '(backup', bak + ')')


if __name__ == '__main__':
    main()
