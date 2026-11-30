#!/usr/bin/env python3
"""card.py - record what happens to a board card or piece; the board derives every column and label from these events and the runs
(board/RULES.md).

    card.py ask     CK-161 "the question for the author"
    card.py answer  CK-161 "the author's words, verbatim"
    card.py approve CK-161 "the author's words, verbatim"
    card.py back    CK-161 "the author's words, verbatim"      (sent back)
    card.py doing   CK-161 "what I am doing"
    card.py done    CK-161 "the evidence (a file, a test, a commit)"
    card.py later   CK-161 ["why"]          card.py close CK-161 ["why"]          card.py note CK-161 "text"
    card.py move    CK-161 ship-it/320x240 ["why"]        (puts the card in another piece; records a note on the card)
    card.py show    CK-161 | story-bible/books              card.py lint

Every writing command takes a card id (CK-161) or a piece id (story-bible/books, prologue/maps): a piece's events live in
board/structure.json, a card's in board/board.json. Options: --about "context" (e.g. the question the author answered),
--date "YYYY-MM-DD HH:MM" (when the author said it, if not now), --no-build (skip the rebuild); move also takes --area "Thornwood"
(the map area, for a Maps piece). Events are append-only: a mistake is corrected by a newer event. Files are written atomically
(temp file + rename) under board/.board.lock, then the site is rebuilt (build.py).
"""
import argparse, fcntl, json, os, re, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
BOARD = os.path.join(HERE, 'board.json')
sys.path.insert(0, HERE)
import build  # noqa: E402
STRUCT = build.STRUCT

WRITE = ('ask', 'answer', 'approve', 'back', 'doing', 'done', 'later', 'close', 'note')
NEED_TEXT = ('ask', 'answer', 'approve', 'back', 'doing', 'done', 'note')


def load():
    return json.load(open(BOARD))


def load_struct():
    return json.load(open(STRUCT))


def save(path, data):
    tmp = path + '.tmp'
    with open(tmp, 'w') as f: json.dump(data, f, ensure_ascii=False, indent=1); f.write('\n')
    os.replace(tmp, path)


def is_piece(x):
    return '/' in x


def card_id(cid):
    cid = cid.upper()
    return 'CK-' + cid[2:] if re.fullmatch(r'CK\d+', cid) else cid


def find(board, cid):
    cid = card_id(cid)
    it = next((x for x in board['items'] if x['id'] == cid), None)
    if not it: sys.exit(f'no card {cid}')
    return it


def find_piece(struct, pid):
    p = next((p for p in build.all_pieces(struct) if p.get('id') == pid.lower()), None)
    if not p: sys.exit(f'no piece {pid} (card.py lint lists them; ids look like prologue/maps, story-bible/books)')
    return p


def derived(board):
    """the derived columns and labels, and every PROBLEM (cards, pieces, structure)"""
    problems = []
    lint = build.derive(board, build.run_facts(board, problems))
    lint += build.apply_structure(board, build.load_structure(problems))
    return problems + lint


def rebuild(no_build):
    if no_build: return
    r = subprocess.run([sys.executable, os.path.join(HERE, 'build.py')], capture_output=True, text=True)
    for line in r.stdout.splitlines():
        if line.startswith('PROBLEM'): print(line)
    print('board rebuilt' if r.returncode in (0, 1) and 'Traceback' not in r.stderr else 'build failed:\n' + r.stderr[-2000:])


def piece_line(board, pid):
    for s in board['structure']['sections']:
        for p in s['pieces']:
            if p['id'] == pid: return p
    return None


def write_event(args):
    text = ' '.join(args.text).strip()
    if args.kind in NEED_TEXT and not text:
        sys.exit(f"{args.kind} needs a text" + (" (the author's words, verbatim)" if args.kind in build.QUOTED else ''))
    date = args.date or time.strftime('%Y-%m-%d %H:%M')
    if not build.tkey(date): sys.exit('--date must be YYYY-MM-DD or YYYY-MM-DD HH:MM')
    ev = {'date': date, 'kind': args.kind, 'text': text or args.kind, 'by': 'author' if args.kind in build.QUOTED else 'claude'}
    if args.about: ev['about'] = args.about
    with open(os.path.join(HERE, '.board.lock'), 'w') as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        if is_piece(args.card):
            struct = load_struct()
            target = find_piece(struct, args.card)
            target.setdefault('events', []).append(ev)
            save(STRUCT, struct)
        else:
            board = load()
            target = find(board, args.card)
            target.setdefault('events', []).append(ev)
            save(BOARD, board)
    board = load(); derived(board)
    if is_piece(args.card):
        p = piece_line(board, target['id'])
        print(f"{target['id']}: {args.kind} recorded -> label {p['label']} (the piece itself: {p['own']['stage']})")
    else:
        it = find(board, target['id'])
        print(f"{it['id']}: {args.kind} recorded -> {it['stage']}" + (f" ({it['why']})" if it['why'] else ''))
    rebuild(args.no_build)


def move(args):
    cid, pid = card_id(args.card), args.piece.lower()
    why = ' '.join(args.text).strip()
    with open(os.path.join(HERE, '.board.lock'), 'w') as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        board, struct = load(), load_struct()
        it = find(board, cid)
        find_piece(struct, pid)
        old = (struct['cards'].get(cid) or {}).get('piece')
        if old == pid and not args.area: sys.exit(f'{cid} is already in {pid}')
        entry = {'piece': pid}
        if args.area: entry['area'] = args.area
        if why: entry['note'] = why
        struct['cards'][cid] = entry
        it.setdefault('events', []).append({'date': args.date or time.strftime('%Y-%m-%d %H:%M'), 'kind': 'note',
                                            'text': f"moved to the piece {pid}" + (f" from {old}" if old else '') + (f": {why}" if why else ''), 'by': 'claude'})
        save(STRUCT, struct)
        save(BOARD, board)
    print(f'{cid}: {old or "(no piece)"} -> {pid}')
    rebuild(args.no_build)


def show(args):
    board = load(); derived(board)
    if is_piece(args.card):
        p = piece_line(board, args.card.lower())
        if not p: sys.exit(f'no piece {args.card}')
        print(f"{p['id']}  {p['title']}\n  label: {p['label']}   ({p['done']} of {p['active']} cards built; the piece itself: {p['own']['stage']})")
        if p['badge']: print(f"  badge: {'approved' if p['badge']['kind'] == 'approve' else 'sent back'} {p['badge']['date']} ({p['badge']['card']}): \"{p['badge']['text']}\"")
        for f in p['files']: print(f"  file:  {f['path']}  changed {f['date'] or 'MISSING'}")
        for cid in p['items']:
            it = find(board, cid); print(f"  {cid:7} {it['stage']:10} {it['title'][:80]}")
        for e in p['events']:
            print(f"  {e.get('date', '?'):16} {e.get('kind', '?'):8} {e.get('text', '')[:110]}" + (f"  ({e['about']})" if e.get('about') else ''))
        return
    it = find(board, args.card)
    print(f"{it['id']}  {it['title']}\n  column: {it['stage']}" + (f"  ({it['why']})" if it['why'] else ''))
    print(f"  piece:  {it.get('piece') or '(none)'}" + (f"  · {it['piece_area']}" if it.get('piece_area') else ''))
    if it['badge']: print(f"  badge:  {'approved' if it['badge']['kind'] == 'approve' else 'sent back'} {it['badge']['date']}: \"{it['badge']['text']}\"")
    if it['gpu']: print(f"  GPU:    {it['gpu']['round']} {it['gpu']['state']}")
    for e in it.get('events', []):
        print(f"  {e.get('date', '?'):16} {e.get('kind', '?'):8} {e.get('text', '')[:110]}" + (f"  ({e['about']})" if e.get('about') else ''))


def lint(args):
    board = load()
    ps = derived(board)
    for p in ps: print('PROBLEM', p)
    from collections import Counter
    c = Counter(it['stage'] for it in board['items'])
    print('cards:  ' + ' · '.join(f'{k} {c.get(k, 0)}' for k in build.COLUMNS + ['Later', 'Closed']))
    l = Counter(p['label'] for s in board['structure']['sections'] for p in s['pieces'])
    print('pieces: ' + ' · '.join(f'{k} {l.get(k, 0)}' for k in build.LABELS) + f"  -- {len(ps)} problem{'s' * (len(ps) != 1)}")
    return 1 if ps else 0


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    sub = ap.add_subparsers(dest='cmd', required=True)
    for k in WRITE:
        p = sub.add_parser(k); p.add_argument('card', help='a card id (CK-161) or a piece id (story-bible/books)'); p.add_argument('text', nargs='*')
        p.add_argument('--about'); p.add_argument('--date'); p.add_argument('--no-build', action='store_true')
        p.set_defaults(fn=write_event, kind=k)
    p = sub.add_parser('move'); p.add_argument('card'); p.add_argument('piece'); p.add_argument('text', nargs='*')
    p.add_argument('--area'); p.add_argument('--date'); p.add_argument('--no-build', action='store_true'); p.set_defaults(fn=move)
    p = sub.add_parser('show'); p.add_argument('card'); p.set_defaults(fn=show)
    p = sub.add_parser('lint'); p.set_defaults(fn=lint)
    args = ap.parse_args()
    return args.fn(args) or 0


if __name__ == '__main__':
    sys.exit(main())
