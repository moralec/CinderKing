#!/usr/bin/env python3
"""build.py - renders the Cinder King change board from board.json.

    python3 ~/Work/CinderKing/board/build.py

Reads   board.json (the items: issue, proposal, sources, tests, status), refs/<id>/refs.json (the reference images),
        projects/cinder-king/tests/expected-failures.json (to check that every expected failure sits on one item),
        the plans' chunks.json (board.json "plans"; to check each item's plan steps and their titles).
Writes  bench/q1/operator-judge/site/board/index.html, board/img/ (our screenshots and mock-ups, at most 640 px wide)
        and board/refs/<id>/ (the references), served by the judging server at /board/.
Images are resized with ImageMagick. The reference images are internal design material: they are never copied into
projects/cinder-king/ (the public game repo). A card's column is DERIVED (derive()): from the runs (landed.jsonl, chain.log, done markers, the queues, READY markers) and the card's
append-only `events`, written with board/card.py. Rules: board/RULES.md. Run with no arguments from anywhere; a systemd user timer runs it
every 3 minutes (relaunch line in RULES.md). PROBLEM lines are the lint.
Board v3 (approved 27 Nov): structure.json holds the sections, their pieces (with their own events and files) and each card's piece;
apply_structure() derives each piece's label. The page: #/ (big buttons), #/<section>, #/<section>/<piece>, #CK-NN (a card), #kanban
(the old kanban, kept for now) and #plan.
"""
import html, json, math, os, re, shutil, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.expanduser('~/Work/localAI')   # localAI: read only (runs, chain.log, its finished plans, design pictures); the board lives in the game project since 25 Nov (design split-from-localai)
SITE = os.path.join(REPO, 'bench', 'q1', 'operator-judge', 'site')
OUT = os.path.join(HERE, 'site')   # served at :9987/board/ through localAI's symlink to this folder
GAME_SPRINTS = os.path.join(os.path.dirname(HERE), 'sprints')   # our queue.json, cards/, ready/
MAXW = 640


def size(path):
    w, h = subprocess.check_output(['magick', 'identify', '-format', '%w %h ', path + '[0]'], text=True).split()[:2]
    return int(w), int(h)


def place(src, dst):
    """Copy src to dst at most MAXW wide: an integer point-filter step down when that keeps it at least half as wide, else a smooth resize."""
    w, h = size(src)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if w <= MAXW:
        shutil.copyfile(src, dst)
    else:
        k = math.ceil(w / MAXW)
        if w / k >= MAXW * 0.75:
            subprocess.check_call(['magick', src, '-filter', 'point', '-resize', f'{100 / k}%', '-strip', dst])
        else:
            subprocess.check_call(['magick', src, '-resize', f'{MAXW}x', '-strip', dst])
    return size(dst)


def tag(src):
    """a flat, readable file name for one of our images"""
    p = src.replace('\\', '/')
    base = os.path.basename(p)
    if '/critic-v0.6/' in p: return 'critic-' + base
    if '/review/v0.5/' in p: return 'v05-' + base
    if '/battle-mockups/' in p: return 'bakeoff-' + base
    return base


# ---- sprints: the board's sections; live data from the sprint runner (bench/coding-semi) ----
CS = os.path.join(REPO, 'bench', 'coding-semi')
MARKS = os.path.join(REPO, 'bench', 'q1', 'runs')
ENTRY = 'qwen3635ba3b'
STEP_OK = ('passed', 'repaired')


def load_json(path, default, problems):
    try:
        return json.load(open(path))
    except FileNotFoundError:
        return default
    except (json.JSONDecodeError, OSError) as e:
        problems.append(f'cannot read {os.path.relpath(path, REPO)}: {e}')
        return default


def step_results(rnd, problems):
    """chunk id -> its record in runs/<R>/<entry>/chunks.jsonl (the last record wins)"""
    out, p = {}, os.path.join(CS, 'runs', rnd, ENTRY, 'chunks.jsonl')
    if not os.path.exists(p): return out
    for n, line in enumerate(open(p), 1):
        try:
            d = json.loads(line); out[d['id']] = d
        except (json.JSONDecodeError, KeyError) as e:
            problems.append(f'{rnd} chunks.jsonl line {n} skipped: {e}')
    return out


def all_queue(problems):
    """localAI's sprints.json (older rounds) then our sprints/queue.json, as the runner reads them"""
    q = load_json(os.path.join(CS, 'sprints.json'), [], problems)
    have = {e.get('round') for e in q}
    return q + [e for e in load_json(os.path.join(GAME_SPRINTS, 'queue.json'), [], problems) if e.get('round') not in have]


def card_chunks(folder, problems):
    """a card's chunks.json: ours first, then localAI's finished plans/"""
    ours = os.path.join(GAME_SPRINTS, 'cards', folder, 'chunks.json')
    return load_json(ours if os.path.exists(ours) else os.path.join(CS, 'plans', folder, 'chunks.json'), [], problems)


def chain_log():
    """round -> start, end, minutes, start build and gate verdict, from runs/sprints/chain.log"""
    out, p = {}, os.path.join(CS, 'runs', 'sprints', 'chain.log')
    if not os.path.exists(p): return out
    for line in open(p):
        m = re.match(r'(\d\d:\d\d):\d\d START coding-(\w+)-' + ENTRY + r'.*?; from (\w+), FEED', line)
        if m: out[m.group(2)] = {'start': m.group(1), 'from': m.group(3)}; continue
        # END tails (localAI design sprint-light-check D5): old-format cards 'gate passed|did not pass', light cards 'landed|did not land'
        m = re.match(r'(\d\d:\d\d):\d\d END coding-(\w+)-' + ENTRY + r' rc=\S+ \((\d+) min\); (gate passed|gate did not pass|landed|did not land)', line)
        if m: out.setdefault(m.group(2), {}).update(end=m.group(1), minutes=int(m.group(3)), gate=m.group(4) in ('gate passed', 'landed'), light=m.group(4) in ('landed', 'did not land')); continue
        m = re.match(r'(\d\d:\d\d):\d\d HOLD (\w+): waits for a fix \(([^)]*)\)', line)
        if m: out.setdefault(m.group(2), {}).update(hold=m.group(3), hold_at=m.group(1))
    return out


def verified_by_round(problems):
    """round -> the latest verifier record (runs/sprints/verified.jsonl, design sprint-light-check D3)"""
    out, p = {}, os.path.join(CS, 'runs', 'sprints', 'verified.jsonl')
    if not os.path.exists(p): return out
    for n, line in enumerate(open(p), 1):
        try:
            d = json.loads(line); out[d['round']] = d
        except (json.JSONDecodeError, KeyError) as e:
            problems.append(f'verified.jsonl line {n} skipped: {e}')
    return out


# ---- derived stages (author, 27 Nov: "clear rules or some kind of running system that keeps it up to date"; board/RULES.md) ----
# A card's column is never typed by hand: it comes from the runs (facts, read only) and the card's own append-only `events`.
COLUMNS = ['Backlog', 'Your turn', 'My work', 'On the GPU', 'Built']
KINDS = ('ask', 'answer', 'approve', 'back', 'doing', 'done', 'later', 'close', 'note')
QUOTED = ('approve', 'back', 'answer')            # the author's words, verbatim
REOPEN = ('ask', 'back', 'doing')                 # after the latest build, these take a card out of Built
HAND_SET = ('status', 'approved', 'stage')        # retired fields: the stage is derived (27 Nov)


def card_of(rnd, board):
    m = re.match(r'CK(\d+)', rnd)
    return board.get('sprints', {}).get('card_of', {}).get(rnd) or ('CK-' + m.group(1) if m else None)


def tkey(s):
    """a sortable 'YYYY-MM-DD HH:MM' from an event date or an ISO time ('' when unknown)"""
    s = (s or '').replace('T', ' ')
    m = re.match(r'(\d{4}-\d\d-\d\d)(?: (\d\d:\d\d))?', s)
    return f"{m.group(1)} {m.group(2) or '00:00'}" if m else ''


def run_facts(board, problems):
    """round -> {round, card, state, at, start, pos}: state is landed | failed | skipped | running | ready (queued with its READY
    marker) | prep (in the queue, no READY marker yet). Sources: landed.jsonl, the done markers, chain.log, the queues, the READY markers."""
    landed = {}
    lp = os.path.join(CS, 'runs', 'sprints', 'landed.jsonl')
    if os.path.exists(lp):
        for n, line in enumerate(open(lp), 1):
            try: d = json.loads(line); landed[d['round']] = d
            except (ValueError, KeyError) as e: problems.append(f'landed.jsonl line {n} skipped: {e}')
    chain = chain_log()
    allq = all_queue(problems)
    qpos = {e.get('round'): i for i, e in enumerate(allq)}
    rounds = [e.get('round', '') for e in allq] + list(landed)
    rdir = os.path.join(CS, 'runs')
    rounds += [d for d in os.listdir(rdir) if d.startswith('CK')] if os.path.isdir(rdir) else []
    out = {}
    for r in dict.fromkeys(rounds):
        if not r.startswith('CK'): continue
        f = {'round': r, 'card': card_of(r, board), 'at': '', 'start': chain.get(r, {}).get('start'), 'pos': qpos.get(r)}
        mark = lambda k: os.path.exists(os.path.join(MARKS, f'CODING-{r}-{k}'))
        c = chain.get(r, {})
        if r in landed:
            f['state'] = 'landed' if landed[r].get('landed') else 'failed'; f['at'] = tkey(landed[r].get('landed_at'))
        elif mark('SKIPPED'): f['state'] = 'skipped'
        elif mark('DONE') or 'end' in c: f['state'] = 'failed' if c.get('gate') is False else 'landed'   # older rounds, before landed.jsonl (24 Nov)
        elif 'start' in c or (r in qpos and os.path.isdir(os.path.join(rdir, r, ENTRY))): f['state'] = 'running'
        elif r in qpos:
            ready = os.path.exists(os.path.join(GAME_SPRINTS, 'ready', r)) or os.path.exists(os.path.join(CS, 'plans', f'{r}-READY'))
            f['state'] = 'ready' if ready else 'prep'
        else: continue
        out[r] = f
    return out


def ev_text(e):
    return (e.get('text') or '').strip()


def derive(board, facts, now=None):
    """Sets it['stage'], it['why'], it['badge'], it['ask'], it['gpu'] on every card and returns the lint problems (board/RULES.md)."""
    now = now or time.strftime('%Y-%m-%d %H:%M')
    def days(k):
        try: return (time.mktime(time.strptime(now, '%Y-%m-%d %H:%M')) - time.mktime(time.strptime(k, '%Y-%m-%d %H:%M'))) / 86400
        except ValueError: return 0
    lint = []
    ids = {it['id'] for it in board['items']}
    by_card = {}
    for f in facts.values():
        if f['card'] not in ids:
            if f['state'] in ('running', 'ready', 'prep'): lint.append(f"run {f['round']} is in the queue but no card {f['card']} exists")
            continue
        by_card.setdefault(f['card'], []).append(f)
    for it in board['items']:
        cid, evs = it['id'], it.get('events', [])
        for k in HAND_SET:
            if k in it: lint.append(f"{cid}: hand-set field '{k}' (the stage is derived; use card.py)")
        for i, e in enumerate(evs):
            if e.get('kind') not in KINDS: lint.append(f"{cid}: event {i + 1} has unknown kind {e.get('kind')!r}")
            if not tkey(e.get('date')): lint.append(f"{cid}: event {i + 1} has no date")
            if e.get('kind') in QUOTED + ('ask', 'done', 'doing') and not ev_text(e): lint.append(f"{cid}: {e.get('kind')} event {i + 1} has no text")
        runs = sorted(by_card.get(cid, []), key=lambda f: (f['at'] or '0', f['pos'] if f['pos'] is not None else -1))
        live = [f for f in runs if f['state'] in ('running', 'ready')]
        prep = [f for f in runs if f['state'] == 'prep']
        lands = [f for f in runs if f['state'] == 'landed']
        dones = [e for e in evs if e.get('kind') == 'done']
        built_at = max([f['at'] or '0' for f in lands] + [tkey(e.get('date')) for e in dones] + [''])
        last = lambda kinds: next((e for e in reversed(evs) if e.get('kind') in kinds), None)
        decision = last(('approve', 'back'))
        it['badge'] = {'kind': decision['kind'], 'date': decision.get('date', ''), 'text': ev_text(decision)} if decision else None
        parked = last(KINDS[:-1])                  # the latest event that is not a note
        ask = last(('ask', 'answer', 'approve', 'back'))
        it['ask'] = {'date': ask.get('date', ''), 'text': ev_text(ask)} if ask and ask['kind'] == 'ask' else None
        doing = last(('doing',))
        land_at = max([f['at'] or '0' for f in lands] + [''])
        done_i = max([i for i, e in enumerate(evs) if e.get('kind') == 'done'] + [-1])
        after_build = lambda i: (not land_at or tkey(evs[i].get('date')) > land_at) and i > done_i   # later than every landing and every done
        reopened = built_at and any(e.get('kind') in REOPEN and after_build(i) for i, e in enumerate(evs))
        doing_i = max([i for i, e in enumerate(evs) if e.get('kind') == 'doing'] + [-1])
        run = live[0] if live else None
        it['gpu'] = {'round': run['round'], 'state': run['state'], 'start': run['start'], 'pos': run['pos']} if run else None
        it['prep'] = [f['round'] for f in prep]
        if parked and parked['kind'] in ('later', 'close'):
            st, why = ('Later' if parked['kind'] == 'later' else 'Closed'), ev_text(parked) or parked['kind']
        elif run:
            st, why = 'On the GPU', (f"running since {run['start'] or '?'} · {run['round']}" if run['state'] == 'running' else f"queued · {run['round']}")
        elif built_at and not reopened:
            st = 'Built'
            lf = next((f for f in reversed(lands) if (f['at'] or '0') == built_at), None)
            why = f"landed · {lf['round']}" if lf else 'done: ' + ev_text(dones[-1])
        elif it['ask']:
            st, why = 'Your turn', it['ask']['text']
        elif prep:
            st, why = 'My work', f"queued, waiting for checks · {', '.join(it['prep'])}"
        elif doing and (not built_at or after_build(doing_i)):
            st, why = 'My work', ev_text(doing)
        elif decision or last(('answer',)):
            st, why = 'My work', ('sent back' if decision and decision['kind'] == 'back' else 'approved' if decision else 'answered') + ': nothing landed, nothing on the GPU'
        else:
            st, why = 'Backlog', ''
        it['stage'], it['why'] = st, why
        # lint: things that go stale or contradict each other (zero is the goal)
        newest_ev = max([tkey(e.get('date')) for e in evs if e.get('kind') != 'note'] + [''])
        if runs and runs[-1]['state'] == 'failed' and not live and not prep and st not in ('Later', 'Closed', 'Built') and newest_ev <= (runs[-1]['at'] or '9'):
            lint.append(f"{cid}: run {runs[-1]['round']} did not land and nothing is newer (re-queue it, or record what happens next)")
        if it['ask'] and days(tkey(it['ask']['date'])) > 3: lint.append(f"{cid}: question open since {it['ask']['date']} (over 3 days): chase it or withdraw it")
        if it['ask'] and it['ask']['text'].startswith('(to write)'): lint.append(f"{cid}: Your turn, but the question is not written yet")
        if st == 'My work' and doing and why == ev_text(doing) and days(newest_ev) > 2: lint.append(f"{cid}: doing since {doing.get('date')}, no event for over 2 days")
        if st == 'My work' and why.startswith('approved:') and days(tkey(decision.get('date'))) > 3: lint.append(f"{cid}: approved {decision.get('date')}, nothing since for over 3 days")
        if st in ('Later', 'Closed') and (run or prep): lint.append(f"{cid}: {st} but has a run in the queue ({', '.join(f['round'] for f in live + prep)})")
        if st == 'Built' and it['ask']: lint.append(f"{cid}: Built with an open question")
    return lint


# ---- board v3 (author approved the mock 27 Nov: "Yes let's do it"): sections -> pieces -> cards, in structure.json ----
# Every card sits in exactly one piece. A piece's ONE label is derived from its cards' columns plus the piece's own events.
STRUCT = os.path.join(HERE, 'structure.json')
GAME_REPO = os.path.dirname(HERE)          # the CinderKing repo: a piece's `files` are relative to it
LABELS = ['Not started', 'In progress', 'Your turn', 'On the GPU', 'Done']


def label(states):
    """ONE label from columns (board/RULES.md): any on the GPU -> On the GPU; else an open question -> Your turn; else anything in
    progress -> In progress; all done (and at least one) -> Done; nothing -> Not started. Later and Closed do not count."""
    act = [s for s in states if s not in ('Later', 'Closed')]
    if 'On the GPU' in act: return 'On the GPU'
    if 'Your turn' in act: return 'Your turn'
    if 'My work' in act: return 'In progress'
    if act and all(s == 'Built' for s in act): return 'Done'
    if 'Built' in act: return 'In progress'          # some done, some not started
    return 'Not started'


def load_structure(problems):
    try:
        return json.load(open(STRUCT))
    except (OSError, ValueError) as e:
        problems.append(f'cannot read structure.json: {e}')
        return {'sections': [], 'cards': {}}


def all_pieces(struct):
    return [p for s in struct.get('sections', []) for p in s.get('pieces', [])]


def apply_structure(board, struct, now=None):
    """Puts each card in its piece (it['piece'], it['piece_area'], it['piece_note']) and derives every piece: its cards, its own
    stage (from its events, by the same rules as a card), its label, its badge, its files. Sets board['structure']; returns the lint."""
    lint, items = [], {it['id']: it for it in board['items']}
    sections, seen = [], set()
    for s in struct.get('sections', []):
        if not re.fullmatch(r'[a-z0-9-]+', s.get('id', '')): lint.append(f"section id {s.get('id')!r} is not a slug")
        for p in s.get('pieces', []):
            pid = p.get('id', '')
            if not re.fullmatch(re.escape(s.get('id', '')) + r'/[a-z0-9-]+', pid): lint.append(f"piece id {pid!r} is not '{s.get('id')}/<slug>'")
            if pid in seen: lint.append(f'piece {pid} appears twice')
            seen.add(pid)
    members = {}
    for cid, e in struct.get('cards', {}).items():
        if cid not in items: lint.append(f'structure.json places {cid}, but there is no such card'); continue
        if e.get('piece') not in seen: lint.append(f"{cid}: placed in unknown piece {e.get('piece')!r}"); continue
        members.setdefault(e['piece'], []).append(cid)
    for it in board['items']:
        e = struct.get('cards', {}).get(it['id'])
        if not e or e.get('piece') not in seen:
            it['piece'] = None
            if not e: lint.append(f"{it['id']}: in no piece (place it: card.py move {it['id']} <piece id>)")
            continue
        it['piece'], it['piece_area'], it['piece_note'] = e['piece'], e.get('area'), e.get('note')
    # each piece's own events, derived exactly like a card's (no runs): ask -> Your turn, done -> Built, doing/approve -> My work
    pseudo = [{'id': p['id'], 'events': p.get('events', [])} for p in all_pieces(struct) if p.get('id') in seen]
    lint += derive({'items': pseudo}, {}, now)
    own = {x['id']: x for x in pseudo}
    order = {cid: i for i, cid in enumerate(items)}
    for s in struct.get('sections', []):
        ps = []
        for p in s.get('pieces', []):
            if p.get('id') not in own: continue
            o = own[p['id']]
            cids = sorted(members.get(p['id'], []), key=order.get)
            mine = [items[c] for c in cids]
            states = [i['stage'] for i in mine] + ([o['stage']] if any(e.get('kind') != 'note' for e in p.get('events', [])) else [])
            decs = [dict(i['badge'], card=i['id']) for i in mine if i.get('badge')] + ([dict(o['badge'], card=p['id'])] if o.get('badge') else [])
            files = []
            for f in p.get('files', []):
                fp = os.path.join(GAME_REPO, f)
                if not os.path.exists(fp): lint.append(f'{p["id"]}: file {f} does not exist'); files.append({'path': f, 'date': None}); continue
                files.append({'path': f, 'date': time.strftime('%Y-%m-%d %H:%M', time.localtime(os.path.getmtime(fp)))})
            ps.append({'id': p['id'], 'title': p.get('title', p['id']), 'desc': p.get('desc', ''), 'note': p.get('note', ''), 'slot': p.get('slot'),
                       'items': cids, 'files': files, 'events': p.get('events', []),
                       'own': {'stage': o['stage'], 'why': o['why'], 'ask': o['ask']},
                       'label': label(states), 'done': sum(i['stage'] == 'Built' for i in mine),
                       'active': sum(i['stage'] not in ('Later', 'Closed') for i in mine),
                       'badge': max(decs, key=lambda b: tkey(b['date'])) if decs else None})
        sections.append({'id': s['id'], 'title': s.get('title', s['id']), 'kind': s.get('kind', 'game'), 'blurb': s.get('blurb', ''), 'pieces': ps})
    board['structure'] = {'sections': sections}
    return lint


def sprint_sections(board, problems):
    """One section per sprint. A card is in a sprint when card.sprint names it; a finished sprint also shows the cards whose steps it ran
    (history). A card's steps are its plan steps plus card.steps; a tick comes only from that step's own result in chunks.jsonl."""
    items = board['items']
    card_steps = {it['id']: [p['step'] for p in it.get('plan', [])] + it.get('steps', []) for it in items}
    allq = all_queue(problems)
    queue = [e for e in allq if e.get('round', '').startswith('SP')]
    cardruns = [e for e in allq if e.get('round', '').startswith('CK')]       # one card per run (author, 24 Nov); the board groups them by card.sprint
    rounds = {e['round'] for e in queue}
    runs, out = chain_log(), []
    ver = verified_by_round(problems)
    for e in queue:
        r = e['round']
        titles = {c['id']: c['title'] for c in card_chunks(e['folder'], problems)}
        res = step_results(r, problems)
        done = any(os.path.exists(os.path.join(MARKS, f'CODING-{r}-{k}')) for k in ('DONE', 'SKIPPED'))
        state = 'finished' if done else 'running' if (r in runs or os.path.isdir(os.path.join(CS, 'runs', r, ENTRY))) else 'queued'
        def task(st):
            rec = res.get(f'chunk-{st}')
            t = {'step': st, 'title': titles.get(f'chunk-{st}', f'step {st}'),
                 'state': 'done' if rec and rec.get('status') in STEP_OK else 'failed' if rec else 'todo'}
            if rec: t['note'] = f"{rec.get('status')} · {rec.get('attempts', '?')} tries · {rec.get('minutes', '?')} min"
            return t
        cards = []
        for it in items:
            mine = [st for st in e['steps'] if st in card_steps[it['id']]]
            if it.get('sprint') == r or (state == 'finished' and mine):
                cards.append({'id': it['id'], 'steps': [task(st) for st in mine]})
        held = {st for c in cards for st in (x['step'] for x in c['steps'])}
        for st in e['steps']:
            if st not in held and not titles.get(f'chunk-{st}', '').startswith('the gate'): problems.append(f'sprint {r}: step {st} is on no card')
        gate, info = res.get(f'gate-{r}'), runs.get(r, {})
        out.append({'round': r, 'title': e.get('theme', ''), 'state': state, 'from': info.get('from'), 'start': info.get('start'),
                    'end': info.get('end'), 'minutes': info.get('minutes'),
                    'gate': (gate.get('status') in STEP_OK) if gate else info.get('gate'), 'cards': cards})
    # card runs: each is its card's own run; the cards sit in the section of card.sprint, which takes its state from its runs
    titles_cfg = board.get('sprints', {}).get('titles', {})
    groups = {}
    for e in cardruns:
        r = e['round']; cid = board.get('sprints', {}).get('card_of', {}).get(r) or 'CK-' + re.match(r'CK(\d+)', r).group(1)   # a re-run (CK56D) is its card's run (CK-56); card_of maps a round named after another number
        it = next((x for x in items if x['id'] == cid), None)
        if not it: problems.append(f'card run {r}: no card {cid}'); continue
        mates = [x for x in items if x['id'] != cid and set(card_steps[x['id']]) & set(e['steps']) and x.get('sprint') == it.get('sprint')]
        titles = {c['id']: c['title'] for c in card_chunks(e['folder'], problems)}
        res = step_results(r, problems)
        done = any(os.path.exists(os.path.join(MARKS, f'CODING-{r}-{k}')) for k in ('DONE', 'SKIPPED'))
        st_ = 'finished' if done else 'running' if (r in runs or os.path.isdir(os.path.join(CS, 'runs', r, ENTRY))) else 'queued'
        tasks = []
        for st in e['steps']:
            rec = res.get(f'chunk-{st}')
            t = {'step': st, 'title': titles.get(f'chunk-{st}', f'step {st}'), 'state': 'done' if rec and rec.get('status') in STEP_OK else 'failed' if rec else 'todo'}
            if rec: t['note'] = f"{rec.get('status')} · {rec.get('attempts', '?')} tries · {rec.get('minutes', '?')} min"
            tasks.append(t)
        gate, info = res.get(f'gate-{r}'), runs.get(r, {})
        g = groups.setdefault(it.get('sprint') or r, {'runs': [], 'cards': []})
        v = ver.get(r)
        g['runs'].append({'round': r, 'state': st_, 'start': info.get('start'), 'end': info.get('end'), 'minutes': info.get('minutes'),
                          'gate': (gate.get('status') in STEP_OK) if gate else info.get('gate'), 'hold': info.get('hold'),
                          'verdict': v.get('verdict') if v else None, 'new_failing': (v.get('suite') or {}).get('new_failing') if v else None})
        for c in [it] + mates: g['cards'].append({'id': c['id'], 'steps': tasks, 'run': r, 'verdict': g['runs'][-1]['verdict'], 'hold': g['runs'][-1]['hold']})
    for k, g in groups.items():
        sts = [x['state'] for x in g['runs']]
        state = 'running' if 'running' in sts else 'finished' if all(x == 'finished' for x in sts) else 'queued'
        fin = [x for x in g['runs'] if x['state'] == 'finished']
        run_on = [x for x in g['runs'] if x['state'] == 'running']
        out.append({'round': k, 'title': titles_cfg.get(k, ''), 'state': state, 'cardruns': g['runs'],
                    'start': (run_on or g['runs'])[0].get('start'), 'end': fin[-1].get('end') if fin else None,
                    'minutes': sum(x.get('minutes') or 0 for x in fin) or None,
                    'gate': all(x.get('gate') for x in fin) if fin else None, 'cards': g['cards']})
        rounds.add(k)
    staged = sorted({it['sprint'] for it in items if it.get('sprint') and it['sprint'] not in rounds})
    for r in staged:
        out.append({'round': r, 'title': titles_cfg.get(r, ''), 'state': 'staged',
                    'cards': [{'id': it['id'], 'steps': []} for it in items if it.get('sprint') == r]})
    return out

def main():
    board = json.load(open(os.path.join(HERE, 'board.json')))
    areas = board['areas']
    problems = []
    facts = run_facts(board, problems)
    problems += derive(board, facts)       # the stages, badges and lint (board/RULES.md)
    problems += apply_structure(board, load_structure(problems))   # board v3: every card in one piece, each piece's label
    ids = [it['id'] for it in board['items']]
    if len(ids) != len(set(ids)): problems.append('duplicate ids')
    for it in board['items']:
        if it['area'] not in areas: problems.append(f"{it['id']}: unknown area {it['area']}")
        # board v2 (CK-146): chapters are P or 1-8; a chapter card has one chapter and a slot of the template; other cards have none
        slots = {t['slot'] for t in board.get('template', [])}
        if any(c not in ('P', '1', '2', '3', '4', '5', '6', '7', '8') for c in it.get('chapters', [])): problems.append(f"{it['id']}: chapter not P or 1-8: {it.get('chapters')}")
        if board.get('groups', {}).get(it['area']) == 'Chapters' and it.get('stage') != 'Closed' and it.get('slot') not in slots: problems.append(f"{it['id']}: a chapter card needs a template slot")
        if board.get('groups', {}).get(it['area'], 'Chapters') != 'Chapters' and it.get('chapters'): problems.append(f"{it['id']}: a {board['groups'][it['area']]} card has no chapter")
        if 'ideas' in it and not (isinstance(it['ideas'], list) and 2 <= len(it['ideas']) <= 5 and all(isinstance(x, str) and x for x in it['ideas'])): problems.append(f"{it['id']}: ideas must be 2 to 5 strings")
    # every expected failure of the suite on exactly one item
    xf = json.load(open(os.path.join(REPO, 'projects', 'cinder-king', 'tests', 'expected-failures.json')))['expected']
    seen = {}
    for it in board['items']:
        for t in it.get('tests', []):
            seen.setdefault(t, []).append(it['id'])
    for t in xf:
        if t not in seen: problems.append(f'test {t} is on no item')
    for t, on in seen.items():
        if len(on) > 1: problems.append(f'test {t} is on {on}')
        if t not in xf: problems.append(f'test {t} ({on}) is not in expected-failures.json')

    # plan steps: the titles must be those of the plans' chunks.json
    for half, d in board.get('plans', {}).items():
        cj = os.path.join(REPO, d, 'chunks.json')
        if not os.path.exists(cj): problems.append(f'no {cj}'); continue
        board.setdefault('_titles', {}).update({int(c['id'].split('-')[1]): (half, c['title']) for c in json.load(open(cj))})
    for it in board['items']:
        for st in it.get('plan', []):
            got = board.get('_titles', {}).get(st['step'])
            if not got: problems.append(f"{it['id']}: step {st['step']} is in no plan")
            elif got != (st['round'], st['title']): problems.append(f"{it['id']}: step {st['step']} differs from chunks.json")
    board.pop('_titles', None)

    # images: placed again only when the source changed (the refresh timer runs this every 3 minutes); stale files removed
    os.makedirs(OUT, exist_ok=True)
    cache_p = os.path.join(OUT, '.imgcache.json')
    try: cache = json.load(open(cache_p))
    except (OSError, ValueError): cache = {}
    newcache, keep = {}, set()
    def put(src, rel, full):
        st = os.stat(src); sig = [src, st.st_mtime, st.st_size]
        c = cache.get(rel)
        if c and c[:3] == sig and os.path.exists(os.path.join(OUT, rel)) and os.path.exists(os.path.join(OUT, full)): w, h = c[3], c[4]
        else:
            w, h = place(src, os.path.join(OUT, rel))
            os.makedirs(os.path.dirname(os.path.join(OUT, full)), exist_ok=True); shutil.copyfile(src, os.path.join(OUT, full))
        newcache[rel] = sig + [w, h]; keep.update((rel, full))
        return w, h
    nref = 0
    for it in board['items']:
        for fig in it['issue'].get('shots', []) + it['proposal'].get('mocks', []):
            src = os.path.join(HERE, fig['src']) if os.path.exists(os.path.join(HERE, fig['src'])) else os.path.join(REPO, fig['src'])   # new pictures live in the game's board/ (since 25 Nov), older ones in localAI
            if not os.path.exists(src): problems.append(f"{it['id']}: missing picture {fig['src']}"); continue
            name = tag(fig['src'])
            fig['file'], fig['full'] = 'img/' + name, 'img/full/' + name
            fig['w'], fig['h'] = put(src, fig['file'], fig['full'])
        refs, rj = [], os.path.join(HERE, 'refs', it['id'], 'refs.json')
        if os.path.exists(rj):
            for r in json.load(open(rj)):
                src = os.path.join(HERE, 'refs', it['id'], r['file'])
                if not os.path.exists(src): problems.append(f"{it['id']}: missing ref {r['file']}"); continue
                r = dict(r, file=f"refs/{it['id']}/{r['file']}")
                r['full'] = f"refs/{it['id']}/full/{os.path.basename(r['file'])}"
                r['w'], r['h'] = put(src, r['file'], r['full'])
                refs.append(r)
        it['refs'] = refs
        nref += len(refs)
    for d in ('img', 'refs'):
        for root, _, files in os.walk(os.path.join(OUT, d)):
            for fn in files:
                rel = os.path.relpath(os.path.join(root, fn), OUT)
                if rel not in keep: os.remove(os.path.join(root, fn))
    tmp = cache_p + '.tmp'; json.dump(newcache, open(tmp, 'w')); os.replace(tmp, cache_p)

    board['sections'] = sprint_sections(board, problems)
    board['asks'] = board.get('sprints', {}).get('asks', [])
    board['queue'] = [e.get('round') for e in all_queue(problems)]
    # the latest builds, newest first, saying what each one adds (author, 25 Nov: make the build cards more informative)
    themes = {e.get('round'): e.get('theme', '') for e in all_queue(problems)}
    titles = {it['id']: it['title'] for it in board['items']}
    ver = verified_by_round(problems)
    recent, lp = [], os.path.join(CS, 'runs', 'sprints', 'landed.jsonl')
    if os.path.exists(lp):
        for line in open(lp):
            try: d = json.loads(line)
            except ValueError: continue
            if not d.get('landed'): continue
            r = d['round']; m = re.match(r'CK(\d+)', r); cid = 'CK-' + m.group(1) if m else None
            when = (d.get('landed_at') or '')[5:16].replace('T', ' ')
            v = ver.get(r)
            recent.append({'round': r, 'when': when, 'card': cid, 'title': titles.get(cid, ''), 'what': themes.get(r, ''),
                           'play': f"../b/sprint-{r.lower()}/" if os.path.isdir(os.path.join(SITE, 'b', f'sprint-{r.lower()}')) else None,
                           'verified': (v or {}).get('verdict')})
    board['builds'] = list(reversed(recent))[:8]
    board['updated'] = time.strftime('%H:%M, %d %b %Y')
    board['refreshed'] = time.strftime('%Y-%m-%dT%H:%M:%S%z')   # the page shows how old it is (the timer refreshes every 3 minutes)
    tokens = open(os.path.join(SITE, 'agi-tokens.css')).read(400)
    m = re.search(r'agi-tokens v([\d.]+)', tokens)
    board['ux'] = m.group(1) if m else ''
    data = json.dumps(board, ensure_ascii=False).replace('</', '<\\/')
    page = PAGE.replace('__DATA__', data).replace('__TITLE__', html.escape(board['title'])).replace('__GAME__', html.escape(board['game'])).replace('__UX__', board['ux'])
    tmp = os.path.join(OUT, '.index.html.tmp')
    with open(tmp, 'w') as f: f.write(page)
    os.replace(tmp, os.path.join(OUT, 'index.html'))      # atomic: the server never sees half a page

    by_area = {a: sum(1 for it in board['items'] if it['area'] == a) for a in areas}
    by_src = {s: sum(1 for it in board['items'] if any(x['by'] == s for x in it['sources'])) for s in ('Author', 'Review', 'Critic')}
    by_src['Suite'] = sum(1 for it in board['items'] if it.get('tests'))
    print(f"{len(board['items'])} items, {nref} references -> {os.path.relpath(OUT, REPO)}/index.html")
    print('by area:  ' + ', '.join(f'{a} {n}' for a, n in by_area.items()))
    print('by source: ' + ', '.join(f'{s} {n}' for s, n in by_src.items()))
    print('no reference: ' + (', '.join(it['id'] for it in board['items'] if not it['refs']) or 'none'))
    for s in board['structure']['sections']:
        c = {}
        for p in s['pieces']: c[p['label']] = c.get(p['label'], 0) + 1
        print(f"  {s['title']:13s} {len(s['pieces']):2d} pieces, {sum(len(p['items']) for p in s['pieces']):3d} cards: " + ', '.join(f'{k} {c[k]}' for k in LABELS if k in c))
    for p in problems: print('PROBLEM', p)
    return 1 if problems else 0


PAGE = r'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<title>__TITLE__</title>
<link rel="stylesheet" href="../agi-tokens.css">
<style>
  html { background: var(--page-gradient) var(--page-base); }
  body { margin: 0; background: var(--grey-primary); color: var(--text-primary); font-family: var(--font-body); font-size: var(--fs-primary); line-height: var(--lh-body); }
  .wrap { max-width: var(--max-width); margin: 0 auto; padding: 0 var(--gutter); }
  header.top { background: var(--page-gradient); color: var(--text-on-dark); padding: var(--sp-6) 0 var(--sp-5); }
  header.top .wrap { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--sp-4); }
  header.top h1 { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: var(--fs-display); letter-spacing: var(--ls-display); line-height: 1.05; }
  header.top p { margin: var(--sp-1) 0 0; font-size: var(--fs-secondary); color: rgba(255,255,255,.7); }
  header.top a { color: var(--text-on-dark); font-size: var(--fs-secondary); font-weight: var(--fw-strong); text-decoration: none; opacity: .85; white-space: nowrap; }
  header.top a:hover { opacity: 1; text-decoration: underline; }

  .controls { display: flex; flex-wrap: wrap; gap: var(--sp-3) var(--sp-6); align-items: center; padding: var(--sp-4) 0 0; }
  .group { display: flex; align-items: center; gap: var(--sp-2); flex-wrap: wrap; }
  .lbl { font-size: var(--fs-label); font-weight: var(--fw-strong); text-transform: uppercase; letter-spacing: var(--ls-label); color: var(--text-quiet); }
  .seg { display: inline-flex; flex-wrap: wrap; gap: var(--sp-1); }
  .seg button { font: inherit; font-size: var(--fs-chip); font-weight: var(--fw-strong); line-height: 1; padding: 7px 10px; border-radius: var(--radius-pill);
    border: 1px solid var(--border); background: var(--panel-white); color: var(--text-secondary); cursor: pointer; display: inline-flex; gap: 6px; align-items: center; }
  .seg button .n { color: var(--text-quiet); font-weight: var(--fw-primary); font-variant-numeric: tabular-nums; }
  .seg button[aria-pressed="true"] { background: var(--navy); border-color: var(--navy); color: var(--text-on-dark); }
  .seg button[aria-pressed="true"] .n { color: rgba(255,255,255,.75); }
  .seg button:focus-visible, .card:focus-visible, .x:focus-visible { outline: 2px solid var(--action-blue); outline-offset: 2px; }
  .phonebar { display: none; }

  main { padding: var(--sp-5) 0 var(--sp-8); }
  section.area { margin: 0 0 var(--sp-6); }
  section.area h2 { margin: 0 0 var(--sp-3); font-size: var(--fs-label); font-weight: var(--fw-strong); text-transform: uppercase; letter-spacing: var(--ls-label); color: var(--text-secondary); display: flex; gap: var(--sp-2); }
  section.area h2 .n { color: var(--text-quiet); font-variant-numeric: tabular-nums; }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: var(--sp-3); }
  .card { text-align: left; font: inherit; color: inherit; background: var(--panel-white); border: 1px solid var(--border); border-radius: var(--radius-panel);
    box-shadow: var(--shadow-panel); padding: var(--sp-3) var(--sp-4); cursor: pointer; display: grid; gap: var(--sp-2); align-content: start; }
  .card:hover { border-color: var(--border-strong); box-shadow: var(--shadow-panel-raised); }
  .card .r1 { display: flex; justify-content: space-between; align-items: center; gap: var(--sp-2); }
  .id { font-family: var(--font-mono); font-size: var(--fs-secondary); color: var(--text-quiet); }
  .card .t { font-size: var(--fs-primary); font-weight: var(--fw-strong); line-height: var(--lh-tight); }
  .pills { display: flex; flex-wrap: wrap; gap: var(--sp-1); }
  .src { font-size: var(--fs-chip); font-weight: var(--fw-strong); line-height: 1; padding: 4px 8px; border-radius: var(--radius-pill); white-space: nowrap; }
  .src b { font-weight: var(--fw-primary); }
  .card { min-width: 0; } .card > * { min-width: 0; } .card .src { max-width: 100%; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box; }
  .src.Author { background: var(--id-1-tint); color: var(--id-1-ink); }
  .src.Review { background: var(--id-4-tint); color: var(--id-4-ink); }
  .src.Critic { background: var(--id-3-tint); color: var(--id-3-ink); }
  .src.Suite  { background: var(--id-2-tint); color: var(--id-2-ink); }
  .card .r3 { display: none; }
  .st { display: inline-flex; align-items: center; gap: 6px; font-size: var(--fs-chip); font-weight: var(--fw-strong); line-height: 1; padding: 4px 8px 4px 7px; border-radius: var(--radius-pill); white-space: nowrap; }
  .st i { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
  .st.s-open { background: var(--st-off-tint); color: var(--st-off-ink); } .st.s-open i { background: var(--st-off); }
  .st.s-plan { background: var(--st-oncall-tint); color: var(--st-oncall-ink); } .st.s-plan i { background: var(--st-oncall); }
  .st.s-built { background: var(--st-current-tint); color: var(--st-current-ink); } .st.s-built i { background: var(--st-current); }
  .st.s-ok { background: var(--st-up-tint); color: var(--st-up-ink); } .st.s-ok i { background: var(--st-up); }
  .empty { color: var(--text-quiet); padding: var(--sp-6) 0; }
  section.area .goal { margin: calc(-1 * var(--sp-2)) 0 var(--sp-3); font-size: var(--fs-secondary); color: var(--text-secondary); line-height: var(--lh-tight); max-width: 80ch; }
  section.area h2 .st { text-transform: none; letter-spacing: 0; }
  .st.s-fail { background: var(--st-failed-tint); color: var(--st-failed-ink); } .st.s-fail i { background: var(--st-failed); }
  .ticks { display: flex; flex-wrap: wrap; gap: var(--sp-1); }
  .tk { font-family: var(--font-mono); font-size: var(--fs-chip); line-height: 1; padding: 4px 6px; border-radius: var(--radius-chip); background: var(--grey-primary); color: var(--text-secondary); white-space: nowrap; }
  .tk.done { background: var(--st-up-tint); color: var(--st-up-ink); } .tk.failed { background: var(--st-failed-tint); color: var(--st-failed-ink); }
  .card.ask { border-top: 4px solid var(--st-oncall); }
  .appr { display: inline-flex; align-items: center; gap: 4px; font-size: var(--fs-chip); font-weight: var(--fw-strong); line-height: 1; padding: 4px 8px; border-radius: var(--radius-pill); background: var(--st-up); color: #fff; white-space: nowrap; }
  .card.ok { border-left: 4px solid var(--st-up); }
  ol.plan li.done { background: var(--st-up-tint); } ol.plan li.done .stepno { color: var(--st-up-ink); }
  ol.plan li.failed { background: var(--st-failed-tint); } ol.plan li.failed .stepno { color: var(--st-failed-ink); }
  ol.plan li.todo { background: var(--grey-primary); } ol.plan li.todo .stepno { color: var(--text-quiet); }
  ol.plan small { display: block; color: var(--text-quiet); font-family: var(--font-mono); font-size: var(--fs-chip); margin-top: 2px; }

  footer { background: var(--footer-black); color: rgba(255,255,255,.7); font-size: var(--fs-secondary); padding: var(--sp-4) 0; }

  /* the window: a right drawer on the desktop, a bottom sheet on the phone */
  .scrim { position: fixed; inset: 0; background: var(--scrim); opacity: 0; pointer-events: none; transition: opacity .2s; z-index: 20; }
  .scrim.on { opacity: 1; pointer-events: auto; }
  .win { position: fixed; top: 0; right: 0; bottom: 0; width: min(600px, 94vw); background: var(--panel-white); z-index: 21; display: flex; flex-direction: column;
    transform: translateX(100%); transition: transform .25s ease; box-shadow: var(--shadow-panel-raised); visibility: hidden; }
  .win.on { transform: none; visibility: visible; }
  .win:focus { outline: none; }
  .win .grip { display: none; }
  .win .head { padding: var(--sp-5) var(--sp-6) var(--sp-4); border-bottom: 1px solid var(--border); display: grid; gap: var(--sp-2); }
  .win .head .r1 { display: flex; align-items: center; gap: var(--sp-3); }
  .win .head h3 { margin: 0; font-size: var(--fs-heading); font-weight: var(--fw-strong); line-height: var(--lh-tight); }
  .x { margin-left: auto; width: 32px; height: 32px; border-radius: var(--radius-chip); border: 1px solid var(--border); background: var(--panel-white); color: var(--text-secondary);
    font: inherit; font-size: var(--fs-heading); line-height: 1; cursor: pointer; }
  .x:hover { background: var(--grey-primary); }
  .win .body { overflow-y: auto; padding: var(--sp-4) var(--sp-6) var(--sp-7); overscroll-behavior: contain; }
  .block { margin: 0 0 var(--sp-6); }
  .block h4 { margin: 0 0 var(--sp-2); font-size: var(--fs-label); font-weight: var(--fw-strong); text-transform: uppercase; letter-spacing: var(--ls-label); color: var(--text-secondary); }
  .block p { margin: 0 0 var(--sp-3); }
  .block ul { margin: 0 0 var(--sp-3); padding-left: 1.2em; }
  .block li { margin: 0 0 var(--sp-1); }
  code { font-family: var(--font-mono); font-size: var(--fs-secondary); background: var(--grey-primary); padding: 1px 4px; border-radius: var(--radius-bar); }
  .meta { display: flex; flex-wrap: wrap; gap: var(--sp-1); }
  .test { font-family: var(--font-mono); font-size: var(--fs-secondary); color: var(--text-secondary); background: var(--grey-primary); border: 1px solid var(--border); border-radius: var(--radius-chip); padding: 1px 6px; }
  figure { margin: 0 0 var(--sp-3); }
  figure img { display: block; width: 100%; height: auto; border-radius: var(--radius-chip); border: 1px solid var(--border); background: var(--grey-tertiary); }
  figure img.px { image-rendering: pixelated; }
  figcaption { font-size: var(--fs-secondary); color: var(--text-secondary); margin-top: var(--sp-1); line-height: var(--lh-tight); }
  .shots { display: grid; gap: var(--sp-3); }
  .shots.two { grid-template-columns: 1fr 1fr; }
  .shots.one figure { max-width: 512px; }
  .refs { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-4) var(--sp-3); }
  .refs figure { margin: 0; }
  .refs figcaption b { color: var(--text-primary); font-weight: var(--fw-strong); display: block; margin-bottom: 2px; }
  .refs figcaption a { color: var(--link); text-decoration: none; display: inline-block; margin-top: 2px; word-break: break-all; }
  .refs figcaption a:hover { text-decoration: underline; }
  .none { color: var(--text-quiet); }
  ol.plan { list-style: none; margin: 0 0 var(--sp-3); padding: 0; display: grid; gap: var(--sp-2); }
  ol.plan li { display: grid; grid-template-columns: max-content 1fr; gap: var(--sp-3); align-items: baseline; padding: var(--sp-2) var(--sp-3);
    background: var(--st-oncall-tint); border-radius: var(--radius-chip); }
  .stepno { font-family: var(--font-mono); font-size: var(--fs-secondary); color: var(--st-oncall-ink); white-space: nowrap; font-variant-numeric: tabular-nums; }
  p.later { padding: var(--sp-2) var(--sp-3); background: var(--st-off-tint); border-radius: var(--radius-chip); }
  p.later .stepno { color: var(--st-off-ink); margin-right: var(--sp-2); }

  @media (max-width: 768px) {
    html { background: var(--page-base); }
    header.top { padding: var(--sp-5) 0 var(--sp-4); padding-top: calc(var(--sp-5) + env(safe-area-inset-top)); }
    .controls { display: none; }
    .phonebar { display: flex; justify-content: space-between; align-items: center; padding: var(--sp-3) 0 0; }
    .phonebar .count { font-size: var(--fs-secondary); color: var(--text-quiet); }
    .phonebar button { font: inherit; font-size: var(--fs-chip); font-weight: var(--fw-strong); padding: 8px 12px; border-radius: var(--radius-pill); border: 1px solid var(--border); background: var(--panel-white); color: var(--text-primary); }
    .phonebar button.on { background: var(--navy); border-color: var(--navy); color: var(--text-on-dark); }
    main { padding: var(--sp-4) 0 var(--sp-7); }
    .cards { grid-template-columns: 1fr; gap: var(--sp-2); }
    .card { padding: var(--sp-3); }
    .card .r1 .id, .card .sl { display: none; }
    .card .r1 { align-items: flex-start; }
    .card .r1 .t { order: 0; }
    .card .r3 { display: flex; justify-content: space-between; border-top: 1px solid var(--border); padding-top: var(--sp-2); font-size: var(--fs-secondary); color: var(--text-quiet); }
    .card .r3 .more { color: var(--link); font-weight: var(--fw-strong); }
    footer { background: transparent; color: var(--text-quiet); border-top: 1px solid var(--border); text-align: center; padding: var(--sp-4) 0 calc(var(--sp-4) + env(safe-area-inset-bottom)); }
    .win { top: auto; left: 0; right: 0; width: auto; height: 92dvh; border-radius: var(--radius-panel) var(--radius-panel) 0 0; transform: translateY(100%); }
    .win.on { transform: translateY(0); }
    .win.drag { transition: none; }
    .win .grip { display: block; border: 0; background: transparent; padding: var(--sp-2) 0 0; width: 100%; cursor: grab; touch-action: none; }
    .win .grip span { display: block; width: 40px; height: 5px; border-radius: var(--radius-pill); background: var(--border-strong); margin: 0 auto; }
    .win .head { padding: var(--sp-2) var(--sp-4) var(--sp-3); touch-action: none; }
    .win .head h3 { font-size: var(--fs-primary); }
    .x { display: none; }
    .win .body { padding: var(--sp-3) var(--sp-4) calc(var(--sp-7) + env(safe-area-inset-bottom)); }
    .refs { grid-template-columns: 1fr; }
    .shots.two { grid-template-columns: 1fr; }
    .sheetf .seg { gap: var(--sp-2); }
  }

  .kan { display: flex; gap: var(--sp-3); align-items: flex-start; overflow-x: auto; margin: 0 calc(50% - 50vw); padding: 0 max(var(--gutter), calc((100vw - var(--max-width)) / 2)) var(--sp-3); }
  .kcol { flex: 0 0 264px; background: var(--grey-secondary); border-radius: var(--radius-panel); padding: var(--sp-3); display: grid; gap: var(--sp-2); align-content: start; }
  .kcol h2 { margin: 0; font-size: var(--fs-label); font-weight: var(--fw-strong); text-transform: uppercase; letter-spacing: var(--ls-label); color: var(--text-secondary); display: flex; gap: var(--sp-2); }
  .kcol h2 .n { color: var(--text-quiet); }
  .kcol .goal { margin: 0 0 var(--sp-1); font-size: var(--fs-secondary); color: var(--text-quiet); line-height: var(--lh-tight); }
  .kcol .card { padding: var(--sp-2) var(--sp-3) var(--sp-3); gap: var(--sp-1); }
  .kcol .card .t { font-size: var(--fs-secondary); }
  .thumb { display: block; margin: 0 calc(-1 * var(--sp-3)) var(--sp-1); }
  .thumb img { display: block; width: 100%; height: 96px; object-fit: cover; image-rendering: pixelated; border-radius: var(--radius-panel) var(--radius-panel) 0 0; background: var(--grey-tertiary); }
  .tags { display: flex; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
  .builds { margin: 0 0 var(--sp-4); display: grid; gap: var(--sp-2); }
  .builds h2 { font-size: var(--fs-body, 15px); margin: 0; }
  .bld { display: grid; grid-template-columns: auto 1fr auto; gap: 4px 12px; align-items: baseline; padding: 8px 12px; border: 1px solid var(--border); border-radius: var(--radius-panel, 8px); background: var(--panel-white, #fff); }
  .bld.first { border-color: var(--action-blue, #2563eb); }
  .bld .w { font-family: var(--font-mono, monospace); font-size: var(--fs-chip, 12px); color: var(--text-secondary, #555); }
  .bld .t { font-weight: 600; }
  .bld .d { grid-column: 2 / 4; font-size: var(--fs-chip, 12px); color: var(--text-secondary, #555); }
  .bld a { font-weight: 600; white-space: nowrap; }
  .tag.ch { background: var(--id-2-tint, #e8d9b0); color: var(--id-2-ink, #4a3510); }
  .tag.gp { background: var(--grey-tertiary); color: var(--text-secondary); } .tag.sl { background: var(--panel-white); color: var(--text-secondary); border: 1px solid var(--border); }
  /* the Plan view (board v2, CK-146): chapters across, the template's slots down */
  .plan-wrap { overflow-x: auto; margin: 0 calc(50% - 50vw); padding: 0 max(var(--gutter), calc((100vw - var(--max-width)) / 2)) var(--sp-3); }
  .plan-wrap table { border-collapse: separate; border-spacing: 4px; min-width: 1100px; }
  .plan-wrap th { font-size: var(--fs-chip); text-align: left; color: var(--text-secondary); padding: 4px; vertical-align: bottom; }
  .plan-wrap th.row { width: 180px; vertical-align: top; color: var(--text-primary); }
  .plan-wrap th small { display: block; font-weight: 400; color: var(--text-tertiary); margin-top: 2px; }
  .plan-wrap td { vertical-align: top; background: var(--grey-secondary); border-radius: var(--radius-chip); padding: 4px; min-width: 112px; }
  .plan-wrap td.empty { background: transparent; border: 1.5px dashed var(--border-strong); color: var(--text-tertiary); font-size: var(--fs-chip); text-align: center; vertical-align: middle; }
  .card.pchip { display: block; width: 100%; font-size: var(--fs-chip); line-height: 1.25; padding: 4px 6px; margin: 3px 0; border-radius: var(--radius-chip); box-shadow: none; }
  .card.pchip .id { margin-right: 4px; white-space: nowrap; } .card .r1 .id { white-space: nowrap; }
  .pchip[data-stage="Built"] { background: #dff2e3; } .pchip[data-stage="On the GPU"] { background: #dbe8ff; border-color: #6c95e8; }
  .pchip[data-stage="Your turn"] { background: #fff1cc; border-color: #e0b84a; } .pchip[data-stage="My work"] { background: #fdf6e3; }
  .pchip[data-stage="Backlog"] { background: var(--panel-white); border-style: dashed; } .pchip[data-stage="Later"] { background: var(--grey-tertiary); }
  .card .why { font-size: var(--fs-chip); color: var(--text-secondary); line-height: var(--lh-tight); }
  .appr.back { background: var(--st-oncall); }
  .card .appr { max-width: 100%; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box; }
  ol.events { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--sp-1); }
  ol.events li { display: grid; grid-template-columns: 7.5em 1fr; gap: var(--sp-2); font-size: var(--fs-secondary); }
  ol.events .k { font-family: var(--font-mono); font-size: var(--fs-chip); color: var(--text-quiet); }
  ol.events q { font-style: italic; }
  .stale { color: var(--st-failed-ink); font-weight: var(--fw-strong); }
  .plan-legend { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 var(--sp-2); font-size: var(--fs-chip); } .plan-legend span { padding: 2px 8px; border-radius: var(--radius-chip); border: 1px solid transparent; }
  .tag { font-family: var(--font-mono); font-size: var(--fs-chip); line-height: 1; padding: 4px 6px; border-radius: var(--radius-chip); background: var(--navy); color: var(--text-on-dark); }
  .grp { display: flex; align-items: center; gap: var(--sp-2); margin-top: var(--sp-1); }
  .vd { font-size: var(--fs-chip); font-weight: var(--fw-strong); padding: 4px 8px; border-radius: var(--radius-chip); }
  .vd.ok { background: var(--st-up-tint); color: var(--st-up-ink); } .vd.bad { background: var(--st-failed-tint); color: var(--st-failed-ink); } .vd.hold { background: var(--st-oncall-tint); color: var(--st-oncall-ink); }
  .more-built { font: inherit; font-size: var(--fs-chip); font-weight: var(--fw-strong); padding: 7px 10px; border-radius: var(--radius-pill); border: 1px solid var(--border); background: var(--panel-white); color: var(--text-secondary); cursor: pointer; }
  @media (max-width: 768px) { .kan { flex-direction: column; overflow-x: visible; margin: 0; padding: 0; } .kcol { flex: 1 1 auto; width: 100%; box-sizing: border-box; } .kcol .card .r1 .id { display: inline; } }
  #lightbox { position: fixed; inset: 0; z-index: 40; background: rgba(8, 8, 16, .94); display: none; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-2); padding: var(--sp-3); cursor: zoom-out; }
  #lightbox.on { display: flex; }
  #lightbox img { max-width: 100%; max-height: calc(100dvh - 64px); width: auto; height: auto; min-width: min(100%, 960px); object-fit: contain; image-rendering: pixelated; }
  #lightbox p { margin: 0; color: rgba(255,255,255,.8); font-size: var(--fs-secondary); text-align: center; max-width: 80ch; }
  a.zoom { cursor: zoom-in; }
  html.locked, html.locked body { overflow: hidden; }

  /* ---- board v3 (author approved the mock 27 Nov): big buttons -> a section's pieces -> a piece's checklist ---- */
  header.top h1 a { color: inherit; font-size: inherit; font-weight: inherit; opacity: 1; white-space: normal; }
  header.top h1 a:hover { text-decoration: none; }
  footer a { color: inherit; } .backlink { margin: var(--sp-4) 0 0; font-size: var(--fs-secondary); color: var(--text-quiet); } .backlink a { color: var(--link); font-weight: var(--fw-strong); text-decoration: none; }
  .v3 { padding: var(--sp-5) 0 var(--sp-8); }
  .v3 .lbl { display: block; margin: 0 0 var(--sp-3); }
  .v3 .crumbs { font-size: var(--fs-secondary); color: var(--text-quiet); margin: 0 0 var(--sp-3); display: flex; gap: 6px; flex-wrap: wrap; }
  .v3 .crumbs a { color: var(--link); text-decoration: none; font-weight: var(--fw-strong); } .v3 .crumbs a:hover { text-decoration: underline; }
  .v3 .big { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: var(--sp-3); margin: 0 0 var(--sp-6); }
  .v3 .big.story { grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); }
  .v3 a.btn { display: grid; gap: var(--sp-2); text-decoration: none; color: inherit; background: var(--panel-white); border: 1px solid var(--border); border-radius: var(--radius-panel);
    box-shadow: var(--shadow-panel); padding: var(--sp-4); min-width: 0; align-content: start; }
  .v3 a.btn:hover, .v3 a.tile:hover { border-color: var(--border-strong); box-shadow: var(--shadow-panel-raised); }
  .v3 a.btn:focus-visible, .v3 a.tile:focus-visible, .v3 .rowbtn:focus-visible { outline: 2px solid var(--action-blue); outline-offset: 2px; }
  .v3 a.btn .nm { font-size: var(--fs-heading); font-weight: var(--fw-strong); line-height: var(--lh-tight); }
  .v3 a.btn .sub { font-size: var(--fs-secondary); color: var(--text-quiet); line-height: var(--lh-tight); margin-top: -4px; }
  .v3 .prog { font-size: var(--fs-secondary); color: var(--text-secondary); font-variant-numeric: tabular-nums; }
  .v3 .prog b { color: var(--text-primary); } .v3 .prog .yt { color: var(--st-oncall-ink); font-weight: var(--fw-strong); }
  .v3 a.btn.wait, .v3 a.tile.turn { border-top: 4px solid var(--st-oncall); }
  .v3 .bar { display: flex; height: 8px; border-radius: var(--radius-pill); overflow: hidden; background: var(--grey-secondary); }
  .v3 .bar i { display: block; height: 100%; }
  .L-done { background: var(--st-up); } .L-gpu { background: var(--id-3); } .L-turn { background: var(--st-oncall); } .L-prog { background: var(--st-current); }
  .st.lb-done { background: var(--st-up-tint); color: var(--st-up-ink); } .st.lb-done i { background: var(--st-up); }
  .st.lb-gpu { background: var(--id-3-tint); color: var(--id-3-ink); } .st.lb-gpu i { background: var(--id-3); }
  .st.lb-turn { background: var(--st-oncall-tint); color: var(--st-oncall-ink); } .st.lb-turn i { background: var(--st-oncall); }
  .st.lb-prog { background: var(--st-current-tint); color: var(--st-current-ink); } .st.lb-prog i { background: var(--st-current); }
  .st.lb-none { background: var(--st-off-tint); color: var(--st-off-ink); } .st.lb-none i { background: var(--st-off); }
  .st.lb-park { background: transparent; color: var(--text-quiet); border: 1px dashed var(--border-strong); } .st.lb-park i { background: var(--text-quiet); }
  .v3 .st { max-width: 100%; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box; }
  .v3 .legend { display: flex; flex-wrap: wrap; gap: var(--sp-2); margin: 0 0 var(--sp-5); align-items: center; }
  .v3 .legend .txt { font-size: var(--fs-secondary); color: var(--text-quiet); }
  .v3 .panel { background: var(--panel-white); border: 1px solid var(--border); border-radius: var(--radius-panel); box-shadow: var(--shadow-panel); padding: var(--sp-4); margin: 0 0 var(--sp-5); min-width: 0; }
  .v3 .panel.wait { display: flex; flex-wrap: wrap; gap: var(--sp-2); padding: var(--sp-3) var(--sp-4); } .v3 .panel.wait a { text-decoration: none; max-width: 100%; }
  .v3 .sechead { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--sp-2) var(--sp-4); margin: 0 0 var(--sp-2); }
  .v3 .sechead h2, .v3 .phead h2 { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: calc(var(--fs-display) * .8); line-height: 1.1; }
  .v3 .sechead .sub { color: var(--text-secondary); font-size: var(--fs-secondary); }
  .v3 .secbar { margin: 0 0 var(--sp-2); max-width: 520px; } .v3 .secprog { margin: 0 0 var(--sp-5); }
  .v3 .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: var(--sp-3); }
  .v3 a.tile { display: grid; grid-template-rows: auto 1fr; text-decoration: none; color: inherit; background: var(--panel-white); border: 1px solid var(--border); border-radius: var(--radius-panel);
    box-shadow: var(--shadow-panel); overflow: hidden; min-width: 0; }
  .v3 a.tile .th { aspect-ratio: 16 / 7; background: var(--grey-tertiary); overflow: hidden; display: flex; align-items: center; justify-content: center; }
  .v3 a.tile .th img { width: 100%; height: 100%; object-fit: cover; image-rendering: pixelated; }
  .v3 a.tile .th .no { font-family: var(--font-mono); font-size: var(--fs-chip); color: var(--text-quiet); padding: 0 var(--sp-2); text-align: center; }
  .v3 a.tile.empty .th { background: repeating-linear-gradient(45deg, var(--grey-primary), var(--grey-primary) 6px, var(--grey-tertiary) 6px, var(--grey-tertiary) 12px); }
  .v3 a.tile .tx { padding: var(--sp-3) var(--sp-4) var(--sp-4); display: grid; gap: var(--sp-2); align-content: start; min-width: 0; }
  .v3 a.tile .r1 { display: flex; justify-content: space-between; align-items: center; gap: var(--sp-2); min-width: 0; }
  .v3 a.tile .nm { font-weight: var(--fw-strong); line-height: var(--lh-tight); }
  .v3 a.tile .cnt { font-size: var(--fs-secondary); color: var(--text-quiet); font-variant-numeric: tabular-nums; }
  .v3 .phead { display: grid; gap: var(--sp-2); margin: 0 0 var(--sp-5); }
  .v3 .phead .r1 { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-2) var(--sp-3); }
  .v3 .phead .desc { color: var(--text-secondary); font-size: var(--fs-secondary); max-width: 70ch; }
  .v3 .quote { font-size: var(--fs-secondary); color: var(--text-secondary); border-left: 3px solid var(--border-strong); padding: 2px 0 2px var(--sp-3); max-width: 70ch; overflow-wrap: anywhere; }
  .v3 .pnote { font-size: var(--fs-secondary); background: var(--st-off-tint); border-radius: var(--radius-chip); padding: var(--sp-2) var(--sp-3); max-width: 70ch; }
  .v3 .cols { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); gap: var(--sp-6); align-items: start; }
  .v3 ul.check { list-style: none; margin: 0; padding: 0; }
  .v3 ul.check li { border-top: 1px solid var(--border); } .v3 ul.check li:first-child { border-top: 0; }
  .v3 .rowbtn { all: unset; box-sizing: border-box; width: 100%; cursor: pointer; display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: var(--sp-2); padding: var(--sp-3) 0; border-radius: var(--radius-chip); }
  .v3 .rowbtn:hover .t { color: var(--link); }
  .v3 ul.check li:first-child .rowbtn { padding-top: 0; }
  .v3 .box { width: 18px; height: 18px; border-radius: 5px; border: 2px solid var(--border-strong); box-sizing: border-box; margin-top: 2px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 12px; font-weight: 700; }
  .v3 .box.Built { background: var(--st-up); border-color: var(--st-up); } .v3 .box.GPU { border-color: var(--id-3); background: var(--id-3-tint); }
  .v3 .box.Turn { border-color: var(--st-oncall); background: var(--st-oncall-tint); } .v3 .box.Work { border-color: var(--st-current); background: var(--st-current-tint); } .v3 .box.Park { border-style: dashed; }
  .v3 ul.check .t { font-weight: var(--fw-strong); line-height: var(--lh-tight); }
  .v3 ul.check .t .id { font-weight: var(--fw-primary); margin-right: 6px; }
  .v3 ul.check .m { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 6px; min-width: 0; }
  .v3 ul.check .why { font-size: var(--fs-secondary); color: var(--text-secondary); line-height: var(--lh-tight); margin-top: 4px; overflow-wrap: anywhere; }
  .v3 ul.check .ask { font-size: var(--fs-secondary); color: var(--st-oncall-ink); background: var(--st-oncall-tint); border-radius: var(--radius-chip); padding: 6px 8px; margin-top: 6px; line-height: var(--lh-tight); overflow-wrap: anywhere; }
  .v3 ul.check li.parked { opacity: .65; }
  .v3 .grph { font-size: var(--fs-label); font-weight: var(--fw-strong); text-transform: uppercase; letter-spacing: var(--ls-label); color: var(--text-quiet); margin: var(--sp-4) 0 var(--sp-1); }
  .v3 .grph:first-child { margin-top: 0; }
  .v3 .figs { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-3); }
  .v3 figure { margin: 0; min-width: 0; }
  .v3 figcaption { font-size: var(--fs-chip); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .v3 ol.hist { list-style: none; margin: 0; padding: 0; }
  .v3 ol.hist li { display: grid; grid-template-columns: 74px minmax(0, 1fr); gap: var(--sp-2); padding: var(--sp-2) 0; border-top: 1px solid var(--border); font-size: var(--fs-secondary); line-height: var(--lh-tight); }
  .v3 ol.hist li:first-child { border-top: 0; }
  .v3 ol.hist .d { color: var(--text-quiet); font-variant-numeric: tabular-nums; }
  .v3 ol.hist .k { font-weight: var(--fw-strong); } .v3 ol.hist .k.approve { color: var(--st-up-ink); } .v3 ol.hist .k.back { color: var(--st-failed-ink); } .v3 ol.hist .k.ask { color: var(--st-oncall-ink); }
  .v3 ol.hist .tx { color: var(--text-secondary); overflow-wrap: anywhere; }
  .v3 ul.files { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--sp-2); } .v3 ul.files li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--sp-2); font-size: var(--fs-secondary); }
  .v3 ul.files .d { color: var(--text-quiet); }
  .v3 button.more { font: inherit; font-size: var(--fs-secondary); font-weight: var(--fw-strong); color: var(--link); background: none; border: 0; padding: var(--sp-2) 0 0; cursor: pointer; }
  .v3 .emptynote { color: var(--text-quiet); font-size: var(--fs-secondary); margin: 0; }
  .v3 details.tray summary { cursor: pointer; }
  .win .head .where a { color: var(--link); text-decoration: none; } .win .head .where small { display: block; text-transform: none; letter-spacing: 0; font-weight: var(--fw-primary); color: var(--text-quiet); margin-top: 2px; }
  @media (max-width: 768px) {
    .v3 { padding: var(--sp-4) 0 var(--sp-7); }
    .v3 .big, .v3 .big.story, .v3 .tiles { grid-template-columns: 1fr 1fr; gap: var(--sp-2); }
    .v3 a.btn { padding: var(--sp-3); } .v3 a.btn .nm { font-size: var(--fs-primary); }
    .v3 a.tile .tx { padding: var(--sp-2) var(--sp-3) var(--sp-3); } .v3 a.tile .r1 { flex-direction: column; align-items: flex-start; }
    .v3 .cols { grid-template-columns: 1fr; gap: 0; }
    .v3 .panel { padding: var(--sp-3); }
  }
</style></head>
<body>
<header class="top"><div class="wrap">
  <div><h1><a href="#/">__GAME__</a></h1><p id="sub"></p></div>
  <a id="latest" href="../" target="_blank" rel="noopener">Play latest build</a>
</div></header>
<div class="wrap">
  <div class="v3" id="v3" aria-live="polite"></div>
  <div id="old" hidden>
  <p class="backlink"><a href="#/">‹ The board</a> · the old kanban, kept for now</p>
  <div class="controls" id="controls">
    <div class="group"><span class="lbl">View</span><div class="seg" id="f-view"></div></div>
    <div class="group"><span class="lbl">Stage</span><div class="seg" id="f-status"></div></div>
    <div class="group"><span class="lbl">Source</span><div class="seg" id="f-source"></div></div>
    <div class="group"><span class="lbl">Group</span><div class="seg" id="f-group"></div></div>
    <div class="group"><span class="lbl">Chapter</span><div class="seg" id="f-chapter"></div></div>
  </div>
  <div class="phonebar"><span class="count" id="count"></span><button type="button" id="fbtn">Filter</button></div>
  <main id="board" aria-live="polite"></main>
  </div>
</div>
<footer><div class="wrap">AGI UX v__UX__ · <a href="#kanban">Old kanban</a></div></footer>
<div class="scrim" id="scrim"></div>
<aside class="win" id="win" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="w-title">
  <button class="grip" type="button" aria-label="Close"><span></span></button>
  <div class="head" id="w-head"></div>
  <div class="body" id="w-body"></div>
</aside>
<script type="application/json" id="data">__DATA__</script>
<script>
(() => {
  for (const g of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(g, e => e.preventDefault());
  const B = JSON.parse(document.getElementById('data').textContent);
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rich = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  const SOURCES = ['Author', 'Review', 'Critic', 'Suite'];
  const stClass = s => ({ 'Backlog': 's-open', 'Later': 's-open', 'Closed': 's-open', 'Your turn': 's-plan', 'My work': 's-ok', 'On the GPU': 's-plan', 'Built': 's-built' })[s] || 's-open';
  const steps = it => (it.plan || []).map(p => p.step).join(', ');
  const plain = t => { const x = t.replace(/^((?:[\w-]+\/)*[\w-]+\.\w+(?:, )?)+: /, ''); return x.charAt(0).toUpperCase() + x.slice(1); };
  const stPill = s => `<span class="st ${stClass(s)}"><i aria-hidden="true"></i>${esc(s)}</span>`;
  const shortRef = (by, r) => by === 'Author' ? r.replace(/^decision.*$/, 'decision').replace(/^keep.*$/, 'keep').replace(/ \(.*\)$/, '') : r;
  // Critic refs grouped by kind: Bad 1 · Weak 2, 7 · Top 10
  const critic = refs => { const g = {}; for (const r of refs) { const m = /^(\w+) (\d+)$/.exec(r); if (m) (g[m[1]] = g[m[1]] || []).push(m[2]); else (g[r] = g[r] || []); }
    return Object.entries(g).map(([k, v]) => v.length ? k + ' ' + v.join(', ') : k).join(' · '); };
  const hasSrc = (it, s) => s === 'Suite' ? (it.tests || []).length > 0 : it.sources.some(x => x.by === s);
  function cardPills(it) {
    const out = [];
    for (const s of SOURCES) {
      if (s === 'Suite') { if ((it.tests || []).length) out.push(`<span class="src Suite">Suite <b>${it.tests.length}</b></span>`); continue; }
      const refs = [...new Set(it.sources.filter(x => x.by === s).map(x => shortRef(s, x.ref)))];
      if (refs.length) out.push(`<span class="src ${s}">${s} <b>${esc(s === 'Critic' ? critic(refs) : refs.join(', '))}</b></span>`);
    }
    return out.join('');
  }
  let F = { status: 'All', source: 'All', group: 'All', chapter: 'All', view: 'Board' };
  try { const k = JSON.parse(localStorage.getItem('ck-board-filter') || 'null'); if (k && k.status && k.source) F = Object.assign(F, k); } catch (e) {}
  if (!['Backlog', 'Your turn', 'My work', 'On the GPU', 'Built', 'All', 'Needs you', 'Later', 'Closed'].includes(F.status)) F.status = 'All';   // a filter saved under the old columns (before 27 Nov)
  if (location.hash === '#plan') F.view = 'Plan'; else if (location.hash === '#kanban') F.view = 'Board';
  // board v2 (CK-146): every card is in one group (by its area); a chapter card names its chapter and its slot of the template
  const GROUPS = ['Systems', 'Chapters', 'Art & tools', 'Story bible'], CHS = ['P', '1', '2', '3', '4', '5', '6', '7', '8', '?'];
  const chName = c => c === 'P' ? 'Prologue' : c === '?' ? 'No chapter yet' : 'Ch ' + c;
  const groupOf = it => (B.groups || {})[it.area] || 'Systems';
  const chOf = it => (it.chapters || [])[0] || (it.area === 'No chapter yet' ? '?' : null);
  const slotOf = s => (B.template || []).find(t => t.slot === s);
  const save = () => { try { localStorage.setItem('ck-board-filter', JSON.stringify(F)); } catch (e) {} };
  const NEEDS = ['Your turn'];          // author, 26 Nov: one place that shows what waits on him
  const stOK = (it, f) => f === 'All' ? !['Closed', 'Later'].includes(stage(it)) : f === 'Needs you' ? NEEDS.includes(stage(it)) : stage(it) === f;
  const visible = it => stOK(it, F.status) && (F.source === 'All' || hasSrc(it, F.source)) && (F.group === 'All' || groupOf(it) === F.group) && (F.chapter === 'All' || chOf(it) === F.chapter);

  function segs(el, key, opts) {
    el.innerHTML = opts.map(([v, n]) => `<button type="button" data-k="${key}" data-v="${esc(v)}" aria-pressed="${F[key] === v}">${esc(v)} <span class="n">${n}</span></button>`).join('');
  }
  function drawControls() {
    const I = B.items;
    const st = [['Needs you', I.filter(i => NEEDS.includes(stage(i))).length], ['All', I.filter(i => stage(i) !== 'Closed').length], ...KAN.map(s => [s, I.filter(i => stage(i) === s).length]), ['Later', I.filter(i => stage(i) === 'Later').length], ['Closed', I.filter(i => stage(i) === 'Closed').length]];
    const so = [['All', I.length], ...SOURCES.map(s => [s, I.filter(i => hasSrc(i, s)).length])];
    segs($('#f-status'), 'status', st); segs($('#f-source'), 'source', so);
    segs($('#f-view'), 'view', [['Board', ''], ['Plan', '']]);
    segs($('#f-group'), 'group', [['All', I.length], ...GROUPS.map(g => [g, I.filter(i => groupOf(i) === g && stage(i) !== 'Closed').length])]);
    segs($('#f-chapter'), 'chapter', [['All', I.length], ...CHS.map(c => [c, I.filter(i => chOf(i) === c && stage(i) !== 'Closed').length])]);
    $('#f-chapter').querySelectorAll('button').forEach(b => { if (b.dataset.v !== 'All') b.firstChild.textContent = chName(b.dataset.v) + ' '; });
    const n = (F.status !== 'All') + (F.source !== 'All') + (F.group !== 'All') + (F.chapter !== 'All');
    $('#fbtn').textContent = n ? `Filter · ${n}` : 'Filter'; $('#fbtn').classList.toggle('on', !!n);
    if (sheetMode === 'filter') openFilter(true);
  }
  // the kanban (27 Nov): five columns, each card's column derived by build.py from the runs and the card's events (board/RULES.md)
  const LIVE = ['running', 'queued', 'staged'].flatMap(k => B.sections.filter(s => s.state === k));
  const DONE = B.sections.filter(s => s.state === 'finished').reverse();
  const SECT = [...LIVE, ...DONE];
  const KAN = ['Backlog', 'Your turn', 'My work', 'On the GPU', 'Built'];
  const NOTE = { 'Backlog': 'Asked for or noted; nobody is on it yet.', 'Your turn': 'A question waits for you (the question is on the card).',
    'My work': 'Claude is on it: designing, writing steps, or a run being checked before it can start.', 'On the GPU': 'Running now, then the queued runs in order.',
    'Built': 'A run landed in a build (the gallery), or the work is done with its evidence.', 'Closed': 'Superseded or dropped: kept for the record.', 'Later': 'Parked by the author: kept for later.' };
  const stage = it => it.stage || 'Backlog';     // derived in build.py, never typed by hand
  const badgeHTML = (it, long) => { const b = it.badge; if (!b) return '';
    const q = long ? ` · “${esc(b.text)}”` : '';
    return b.kind === 'approve' ? `<span class="appr" title="${esc(b.text)}">✓ Approved ${esc(dshort(b.date))}${q}</span>` : `<span class="appr back" title="${esc(b.text)}">↩ Sent back ${esc(dshort(b.date))}${q}</span>`; };
  const dshort = d => { const m = /^\d{4}-(\d\d)-(\d\d)(?: (\d\d:\d\d))?/.exec(d || ''); return m ? `${+m[2]} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[1] - 1]}${m[3] && m[3] !== '00:00' ? ' ' + m[3] : ''}` : (d || ''); };
  const plainT = t => plain(String(t));
  function sectPill(s) {
    if (s.state === 'running') return `<span class="st s-plan"><i aria-hidden="true"></i>Running since ${esc(s.start || '?')}</span>`;
    if (s.state === 'queued') return `<span class="st s-open"><i aria-hidden="true"></i>Queued</span>`;
    if (s.state === 'staged') return `<span class="st s-ok"><i aria-hidden="true"></i>Staged</span>`;
    return s.gate ? `<span class="st s-built"><i aria-hidden="true"></i>Passed · ${esc(s.start || '?')}–${esc(s.end || '?')}</span>`
      : `<span class="st s-fail"><i aria-hidden="true"></i>Failed · not carried on</span>`;
  }
  const tick = t => `<span class="tk ${t.state}">${t.step ? t.step + ' ' : ''}${t.state === 'done' ? '✓' : t.state === 'failed' ? '✕' : '·'}</span>`;
  const thumbOf = it => ((it.proposal.mocks || [])[0] || (it.issue.shots || [])[0] || (it.refs || [])[0] || null);
  function cardHTML(it, sc) {
    const th = thumbOf(it);
    const sl = (sc && sc.steps.some(t => t.step) ? `<div class="ticks">${sc.steps.map(tick).join('')}</div>` : '') +
      (sc && sc.hold ? `<div class="vd hold">Held: waits for a fix (${esc(sc.hold)})</div>` : '') +
      (sc && sc.verdict ? `<div class="vd ${sc.verdict === 'verified' ? 'ok' : 'bad'}">${sc.verdict === 'verified' ? '✓ Verified: full suite' : '✕ Regressed: full suite'}</div>` : '');
    // chapter pills (author, 25 Nov): a card names the chapters it serves; P = the Prologue
    const chap = (it.chapters || []).map(c => `<span class="tag ch">${esc(chName(c))}</span>`).join('');
    // board v2 (CK-146): the group (or a system's area), the chapter, the template slot; approval is the Approved column (no badge)
    const tags = (chOf(it) ? chap + (it.slot ? `<span class="tag sl" title="${esc((slotOf(it.slot) || {}).title || '')}">${esc(it.slot)}</span>` : '') : `<span class="tag gp">${esc(it.area)}</span>`);
    return `<button type="button" class="card" data-id="${it.id}">` +
      (th ? `<span class="thumb"><img src="${esc(th.file)}" alt="" loading="lazy"></span>` : '') +
      `<div class="r1"><span class="id">${it.id}</span>${tags ? `<span class="tags">${tags}</span>` : ''}</div>` +
      `<div class="t">${esc(it.title)}</div>` + (it.badge ? `<div class="pills">${badgeHTML(it)}</div>` : '') +
      (it.why && ['Your turn', 'My work', 'On the GPU'].includes(stage(it)) ? `<div class="why">${esc(it.why.length > 140 ? it.why.slice(0, 137) + '…' : it.why)}</div>` : '') + `${sl}</button>`;
  }
  function askCard(i) {
    const a = B.asks[i], open = a.tasks.filter(([, d]) => !d).length;
    return `<button type="button" class="card ask" data-ask="${i}"><div class="r1"><span class="id">ASK</span><span class="t ph">${esc(a.title)}</span>` +
      `<span class="st ${open ? 's-plan' : 's-built'}"><i aria-hidden="true"></i>${open ? 'Waiting' : 'Answered'}</span></div><div class="t dk">${esc(a.title)}</div>` +
      `<div class="id sl">${a.tasks.length - open} of ${a.tasks.length} answered</div><div class="r3"><span class="id">ASK</span><span class="more">details ›</span></div></button>`;
  }
  let showBuilt = false;
  try { showBuilt = localStorage.getItem('ck-board-built') === '1'; } catch (e) {}
  function drawBuilds() {   // the hero's one link (author, 25 Nov: "only a single link, Play latest build, on the hero")
    const b = (B.builds || []).find(x => x.play); if (b) $('#latest').href = b.play;
  }
  function planHTML() {   // board v2 (CK-146): the end-to-end plan, chapters across, the template's slots down
    const T = B.template || [], cell = (ch, slot) => B.items.filter(i => stage(i) !== 'Closed' && ((chOf(i) === ch && i.slot === slot) || (i.also || []).some(a => a.chapter === ch && a.slot === slot)));
    const filled = ch => T.filter(t => cell(ch, t.slot).length).length;
    const built = ch => { const cs = B.items.filter(i => chOf(i) === ch && stage(i) !== 'Closed'); return cs.length ? Math.round(100 * cs.filter(i => stage(i) === 'Built').length / cs.length) : 0; };
    const legend = `<div class="plan-legend">` + ['Built', 'On the GPU', 'Your turn', 'My work', 'Backlog'].map(s => `<span class="pchip card" data-stage="${s}" style="width:auto;display:inline-block;margin:0">${s === 'Backlog' ? 'To make (Backlog)' : s}</span>`).join('') +
      `<span style="border:1.5px dashed var(--border-strong)">not started</span></div>`;
    let h = legend + `<div class="plan-wrap"><table><tr><th class="row">Slot<small>the decision it needs from you</small></th>` +
      CHS.map(c => `<th>${esc(chName(c))}<small>${filled(c)}/${T.length} slots${c === '?' ? '' : ' · ' + built(c) + '% built'}</small></th>`).join('') + `</tr>`;
    for (const t of T) {
      h += `<tr><th class="row">${esc(t.slot)} ${esc(t.title)}<small>${esc(t.decision)}</small></th>`;
      for (const c of CHS) { const cs = cell(c, t.slot);
        h += cs.length ? `<td>` + cs.map(i => `<button type="button" class="card pchip" data-id="${i.id}" data-stage="${esc(stage(i))}"><span class="id">${i.id}</span>${esc(i.title)}</button>`).join('') + `</td>` : `<td class="empty">${c === '?' ? '' : 'not started'}</td>`; }
      h += `</tr>`;
    }
    return h + `</table></div>`;
  }
  function subline() {   // last refreshed, and how long ago: the timer rebuilds every 3 minutes (board/RULES.md)
    const age = Math.round((Date.now() - Date.parse(B.refreshed.replace(/([+-]\d\d)(\d\d)$/, '$1:$2'))) / 60000);
    $('#sub').innerHTML = `${esc(subPrefix || B.game + ' · ' + B.items.length + ' cards')} · refreshed ${esc(B.updated)} (${age < 1 ? 'just now' : age + ' min ago'})` +
      (age > 10 ? ` · <span class="stale">not refreshed for ${age} min: the refresh timer may be off</span>` : '');
  }
  function drawBoard() {
    drawBuilds();
    if (F.view === 'Plan') { $('#board').innerHTML = planHTML(); $('#count').textContent = 'The plan'; subline(); return; }
    const vis = B.items.filter(visible), byId = Object.fromEntries(B.items.map(i => [i.id, i]));
    subline();
    $('#count').textContent = `${vis.length} of ${B.items.length} cards`;
    const cols = (F.status === 'Closed' ? ['Closed'] : KAN).map(k => {
      let body = '', n = 0;
      if (k === 'On the GPU') {
        // in the order they run: the running card first, its run named, then the queued runs in queue order
        const rows = vis.filter(i => stage(i) === 'On the GPU').sort((a, b) => (a.gpu.state === 'running' ? -1 : 0) - (b.gpu.state === 'running' ? -1 : 0) || (a.gpu.pos ?? 999) - (b.gpu.pos ?? 999));
        n = rows.length;
        body += rows.map((it, j) => (it.gpu.state === 'running' ? `<div class="grp"><span class="st s-plan"><i aria-hidden="true"></i>Running since ${esc(it.gpu.start || '?')} · ${esc(it.gpu.round)}</span></div>`
          : (!j || rows[j - 1].gpu.state === 'running') ? `<div class="grp"><span class="st s-open"><i aria-hidden="true"></i>Next, in order</span></div>` : '') +
          (() => { const sc = SECT.find(s => s.cards.some(c => c.id === it.id && (c.run || s.round) === it.gpu.round)) || SECT.find(s => s.cards.some(c => c.id === it.id)); return cardHTML(it, sc && sc.cards.find(c => c.id === it.id)); })()).join('');
      } else {
        const its = vis.filter(i => stage(i) === k);
        n = its.length;
        if (k === 'Your turn' && F.status === 'All' && F.source === 'All') { body += B.asks.map((a, i) => a.tasks.every(([, d]) => d) ? '' : askCard(i)).join(''); }
        if (k === 'Built' && !showBuilt) body += its.length ? `<button type="button" class="more-built" id="builtbtn">Show ${its.length} built cards</button>` : '';
        else body += its.map(it => { const sc = SECT.find(s => s.cards.some(c => c.id === it.id)); return cardHTML(it, sc && sc.cards.find(c => c.id === it.id)); }).join('') +
          (k === 'Built' && its.length ? `<button type="button" class="more-built" id="builtbtn">Hide built cards</button>` : '');
      }
      return `<section class="kcol" data-k="${esc(k)}"><h2>${esc(k)} <span class="n">${n}</span></h2><p class="goal">${esc(NOTE[k])}</p>${body || '<p class="none">Nothing here.</p>'}</section>`;
    });
    $('#board').innerHTML = `<div class="kan">${cols.join('')}</div>`;
  }
  const fig = (f, cls) => `<figure><a class="zoom" href="${esc(f.full || f.file)}" data-cap="${esc(f.caption || '')}"><img class="${cls}" src="${esc(f.file)}" width="${f.w}" height="${f.h}" alt="${esc(f.caption || f.note || '')}" loading="lazy"></a>` +
    (f.caption ? `<figcaption>${esc(f.caption)}</figcaption>` : '') + `</figure>`;
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
  function sprintBlock(it) {
    const rows = SECT.slice().reverse().filter(s => s.cards.some(c => c.id === it.id));
    if (!rows.length) return '';
    return `<div class="block"><h4>Sprints</h4>` + rows.map(s => { const c = s.cards.find(c => c.id === it.id);
      return `<p>${esc(s.round)} ${sectPill(s)}</p><ol class="plan">` + c.steps.map(t => `<li class="${t.state}"><span class="stepno">${t.step ? 'Step ' + t.step : 'Task'} ${t.state === 'done' ? '✓' : t.state === 'failed' ? '✕' : ''}</span>` +
        `<span>${rich(plain(t.title))}${t.note ? `<small>${esc(t.note)}</small>` : ''}</span></li>`).join('') + `</ol>`; }).join('') + `</div>`;
  }
  function askHTML(i) {
    const a = B.asks[i]; if (!a) return null;
    return { head: `<div class="r1"><span class="id">ASK</span><button type="button" class="x" aria-label="Close">×</button></div><h3 id="w-title">${esc(a.title)}</h3>`,
      body: `<div class="block">${a.note ? `<p>${esc(a.note)}</p>` : ''}<ol class="plan">` + a.tasks.map(([t, d]) => `<li class="${d ? 'done' : 'todo'}"><span class="stepno">${d ? 'Answered' : 'Waiting'}</span><span>${esc(t)}</span></li>`).join('') + `</ol></div>` };
  }
  const KW = { ask: 'Asked you', answer: 'You answered', approve: 'You approved', back: 'You sent back', doing: 'Claude: doing', done: 'Done', later: 'Parked', close: 'Closed', note: 'Note' };
  function evBlock(it) {   // where the card is and why, then its events, newest first (append-only, board/RULES.md)
    const evs = (it.events || []).slice().reverse();
    const where = `<p><b>${esc(stage(it))}</b>${it.why ? ': ' + rich(it.why) : ''}</p>`;
    return `<div class="block"><h4>Where it is</h4>${where}` + (evs.length ? `<ol class="events">` + evs.map(e => `<li><span class="k">${esc(dshort(e.date))}<br>${esc(KW[e.kind] || e.kind)}</span><span>` +
      (['approve', 'back', 'answer'].includes(e.kind) ? `<q>${esc(e.text)}</q>` : rich(e.text || '')) + (e.about ? ` <small class="none">(${esc(e.about)})</small>` : '') + `</span></li>`).join('') + `</ol>` : '') + `</div>`;
  }
  function itemHTML(it) {
    const srcs = it.sources.map(x => `<span class="src ${x.by}">${x.by} <b>${esc(x.ref)}</b></span>`).join('');
    const tests = (it.tests || []).map(t => `<span class="test">${esc(t)}</span>`).join('');
    const head = `<div class="r1"><span class="id">${it.id}</span>${stPill(stage(it))}${badgeHTML(it)}<button type="button" class="x" aria-label="Close">×</button></div>` +
      `<h3 id="w-title">${esc(it.title)}</h3>` + (() => { const [s, p] = pieceOf(it.piece);   // board v3: the piece this card is in
        return s ? `<div class="lbl where"><a href="#/${esc(p.id)}">${esc(s.title)} › ${esc(p.title)}</a>${it.piece_area ? ' · ' + esc(it.piece_area) : ''}${it.piece_note ? `<small>${esc(it.piece_note)}</small>` : ''}</div>`
          : `<div class="lbl">${esc(groupOf(it))} · ${esc(it.area)} · in no piece yet</div>`; })();
    const refs = it.refs.length ? `<div class="refs">` + it.refs.map(r => `<figure><a class="zoom" href="${esc(r.full || r.file)}" data-cap="${esc(r.game + ': ' + r.note)}"><img src="${esc(r.file)}" width="${r.w}" height="${r.h}" alt="${esc(r.game + ': ' + r.note)}" loading="lazy"></a>` +
      `<figcaption><b>${esc(r.game)}${r.year ? ' (' + esc(r.year) + ')' : ''}</b>${esc(r.note)}<br><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(host(r.url))}</a></figcaption></figure>`).join('') + `</div>`
      : `<p class="none">No good reference found.</p>`;
    const mocks = it.proposal.mocks || [], shots = it.issue.shots || [];
    const pics = (title, fs) => fs.length ? `<div class="block"><h4>${title}</h4><div class="shots ${fs.length > 1 ? 'two' : 'one'}">${fs.map(f => fig(f, 'px')).join('')}</div></div>` : '';
    const now = (it.now || []).length ? `<div class="block"><h4>Where we are</h4><ul>${it.now.map(p => `<li>${rich(p)}</li>`).join('')}</ul></div>` : '';
    const dec = (it.decisions || []).length ? `<div class="block"><h4>Decisions</h4><ul>${it.decisions.map(p => `<li>${rich(p)}</li>`).join('')}</ul></div>` : '';
    const hist = (it.history || []).length ? `<details class="block"><summary><h4 style="display:inline">History</h4></summary><ul>${it.history.map(p => `<li>${rich(p)}</li>`).join('')}</ul></details>` : '';
    const closed = stage(it) === 'Closed' && it.closed ? `<div class="block"><h4>Closed</h4><p>${rich(it.closed)}</p></div>` : '';
    const body = closed + evBlock(it) + now + dec + pics(stage(it) === 'Built' ? 'Before' : 'Today', shots) + (it.refs.length ? `<div class="block"><h4>References</h4>${refs}</div>` : '') + pics('Suggested', mocks) +
      `<div class="block"><h4>Sources</h4><div class="meta">${srcs}</div>${tests ? `<div class="meta" style="margin-top:var(--sp-2)">${tests}</div>` : ''}</div>` +
      `<div class="block"><h4>Issue</h4><p>${rich(it.issue.text)}</p></div>` +
      sprintBlock(it) +
      ((((it.proposal && it.proposal.points) || []).length || (it.plan || []).length || it.round5) ? (      `<div class="block"><h4>Proposal</h4>` +
      ((it.plan || []).length ? `<ol class="plan">${it.plan.map(p => `<li><span class="stepno">Step ${p.step} · ${esc(p.round)}</span><span>${rich(plain(p.title))}</span></li>`).join('')}</ol>` : '') +
      (it.round5 ? `<p class="later"><span class="stepno">Later</span> ${esc(it.round5.charAt(0).toUpperCase() + it.round5.slice(1))}</p>` : '') +
      `<ul>${((it.proposal && it.proposal.points) || []).map(p => `<li>${rich(p)}</li>`).join('')}</ul></div>`) : '') +
      ((it.ideas || []).length ? `<div class="block ideas"><h4>Ideas</h4><ul>${it.ideas.map(p => `<li>${rich(p)}</li>`).join('')}</ul></div>` : '') +
      (it.refs.length ? '' : `<div class="block"><h4>References</h4>${refs}</div>`) + hist;
    return { head, body };
  }
  function filterHTML() {
    const I = B.items;
    const st = [['Needs you', I.filter(i => NEEDS.includes(stage(i))).length], ['All', I.filter(i => stage(i) !== 'Closed').length], ...KAN.map(s => [s, I.filter(i => stage(i) === s).length]), ['Later', I.filter(i => stage(i) === 'Later').length], ['Closed', I.filter(i => stage(i) === 'Closed').length]];
    const so = [['All', I.length], ...SOURCES.map(s => [s, I.filter(i => hasSrc(i, s)).length])];
    const g = (key, opts) => `<div class="seg">` + opts.map(([v, n]) => `<button type="button" data-k="${key}" data-v="${esc(v)}" aria-pressed="${F[key] === v}">${esc(v)} <span class="n">${n}</span></button>`).join('') + `</div>`;
    return { head: `<div class="r1"><h3 id="w-title">Filter</h3><button type="button" class="x" aria-label="Close">×</button></div>`,
      body: `<div class="sheetf"><div class="block"><h4>View</h4>${g('view', [['Board', ''], ['Plan', '']])}</div><div class="block"><h4>Stage</h4>${g('status', st)}</div><div class="block"><h4>Source</h4>${g('source', so)}</div>` +
        `<div class="block"><h4>Group</h4>${g('group', [['All', I.length], ...GROUPS.map(x => [x, I.filter(i => groupOf(i) === x).length])])}</div>` +
        `<div class="block"><h4>Chapter</h4>${g('chapter', [['All', I.length], ...CHS.map(c => [c, I.filter(i => chOf(i) === c).length])])}</div></div>` };
  }

  // ---- board v3 (author approved the mock 27 Nov: "Yes let's do it"): big buttons -> a section's pieces -> a piece's checklist ----
  // Every label here is derived in build.py (apply_structure); the page only draws it.
  let subPrefix = null, lastRoute = null;
  const S = (B.structure || {}).sections || [];
  const CARD = Object.fromEntries(B.items.map(i => [i.id, i]));
  const pieceOf = pid => { for (const s of S) { const p = s.pieces.find(x => x.id === pid); if (p) return [s, p]; } return [null, null]; };
  const LCLS = { 'Done': 'lb-done', 'On the GPU': 'lb-gpu', 'Your turn': 'lb-turn', 'In progress': 'lb-prog', 'Not started': 'lb-none' };
  const BARC = { 'Done': 'L-done', 'On the GPU': 'L-gpu', 'Your turn': 'L-turn', 'In progress': 'L-prog' };
  const ORDER = ['Done', 'On the GPU', 'Your turn', 'In progress', 'Not started'];
  const ICLS = { 'Built': 'lb-done', 'On the GPU': 'lb-gpu', 'Your turn': 'lb-turn', 'My work': 'lb-prog', 'Backlog': 'lb-none', 'Later': 'lb-park', 'Closed': 'lb-park' };
  const BOX = { 'Built': 'Built', 'On the GPU': 'GPU', 'Your turn': 'Turn', 'My work': 'Work', 'Later': 'Park', 'Closed': 'Park' };
  const KIND = { ask: 'Asked', answer: 'Answered', approve: 'Approved', back: 'Sent back', doing: 'Working', done: 'Done', later: 'Parked', close: 'Closed', note: 'Note' };
  const lpill = (l, cls) => `<span class="st ${cls || LCLS[l]}" title="${esc(l)}"><i aria-hidden="true"></i>${esc(l)}</span>`;
  const counts = s => { const c = {}; ORDER.forEach(k => c[k] = 0); s.pieces.forEach(p => c[p.label]++); return c; };
  const bar = s => { const c = counts(s), n = s.pieces.length || 1;
    return `<div class="bar" aria-hidden="true">${ORDER.filter(k => BARC[k] && c[k]).map(k => `<i class="${BARC[k]}" style="width:${100 * c[k] / n}%"></i>`).join('')}</div>`; };
  const progress = s => { const c = counts(s);
    return `<b>${c['Done']} of ${s.pieces.length}</b> done` + (c['Your turn'] ? ` · <span class="yt">${c['Your turn']} your turn</span>` : '') +
      (c['On the GPU'] ? ` · ${c['On the GPU']} on the GPU` : '') + (c['In progress'] ? ` · ${c['In progress']} in progress` : ''); };
  const pbadge = b => b ? `<span class="appr${b.kind === 'back' ? ' back' : ''}" title="${esc(b.card + ': “' + b.text + '”')}">${b.kind === 'approve' ? '✓ Approved' : '↩ Sent back'} ${esc(dshort(b.date).replace(/ \d\d:\d\d$/, ''))}</span>` : '';
  const legend = () => `<div class="legend"><span class="txt">Each piece has one label:</span>${['Not started', 'In progress', 'Your turn', 'On the GPU', 'Done'].map(l => lpill(l)).join('')}</div>`;
  const day = d => dshort(d).replace(/ \d\d:\d\d$/, '');

  function topView() {
    const np = S.reduce((a, s) => a + s.pieces.length, 0);
    subPrefix = `${B.items.length} cards in ${np} pieces`;
    const btn = s => { const c = counts(s);
      return `<a class="btn${c['Your turn'] ? ' wait' : ''}" href="#/${esc(s.id)}"><div class="nm">${esc(s.title)}</div>${s.kind === 'story' ? `<div class="sub">${esc(s.blurb)}</div>` : ''}` +
        `${bar(s)}<div class="prog">${progress(s)}</div></a>`; };
    const waiting = [];
    S.forEach(s => s.pieces.forEach(p => { if (p.label === 'Your turn') waiting.push([s, p]); }));
    const loose = B.items.filter(i => !i.piece);
    return legend() +
      `<h2 class="lbl">Waiting for you${waiting.length ? ` (${waiting.length})` : ''}</h2><div class="panel wait">` +
      (waiting.length ? waiting.map(([s, p]) => `<a href="#/${esc(p.id)}">${lpill(s.title + ' › ' + p.title, 'lb-turn')}</a>`).join('') : `<p class="emptynote">Nothing waits for you.</p>`) + `</div>` +
      `<h2 class="lbl">The game</h2><div class="big">${S.filter(s => s.kind !== 'story').map(btn).join('')}</div>` +
      `<h2 class="lbl">The story</h2><div class="big story">${S.filter(s => s.kind === 'story').map(btn).join('')}</div>` +
      (loose.length ? `<details class="tray panel"><summary class="lbl">In no piece yet (${loose.length})</summary><ul class="check">${loose.map(rowHTML).join('')}</ul></details>` : '');
  }
  function pieceThumb(p) {
    for (let i = p.items.length - 1; i >= 0; i--) { const it = CARD[p.items[i]]; const f = it && ((it.proposal.mocks || []).slice(-1)[0] || (it.issue.shots || []).slice(-1)[0]); if (f && f.file) return f.file; }
    return null;
  }
  function sectionView(s) {
    subPrefix = s.kind === 'story' ? `${s.title}: ${s.blurb}` : `${s.title}: ${s.blurb}`;
    return `<div class="crumbs"><a href="#/">All</a><span>›</span><span>${esc(s.title)}</span></div>` +
      `<div class="sechead"><h2>${esc(s.title)}</h2><span class="sub">${esc(s.kind === 'story' ? s.blurb : s.blurb)}</span></div>` +
      `<div class="secbar">${bar(s)}</div><div class="prog secprog">${progress(s)}</div>` +
      `<div class="tiles">${s.pieces.map(p => { const th = pieceThumb(p), n = p.items.length;
        const cnt = n ? `${p.done} of ${p.active} built` + (n > p.active ? ` · ${n - p.active} parked` : '') : p.files.length ? p.files.map(f => f.path.split('/').pop()).join(', ') : 'no cards yet';
        return `<a class="tile${p.label === 'Your turn' ? ' turn' : ''}${n || p.files.length ? '' : ' empty'}" href="#/${esc(p.id)}">` +
          `<div class="th">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : `<span class="no">${n ? 'no picture yet' : ''}</span>`}</div>` +
          `<div class="tx"><div class="r1"><span class="nm">${esc(p.title)}</span>${lpill(p.label)}</div><div class="cnt">${esc(cnt)}</div>${p.badge ? `<div>${pbadge(p.badge)}</div>` : ''}</div></a>`; }).join('')}</div>`;
  }
  function rowHTML(id) {
    const i = typeof id === 'string' ? CARD[id] : id, st = stage(i), parked = st === 'Later' || st === 'Closed';
    return `<li class="${parked ? 'parked' : ''}"><button type="button" class="rowbtn" data-open="${esc(i.id)}"><span class="box ${BOX[st] || ''}" aria-hidden="true">${st === 'Built' ? '✓' : ''}</span><span>` +
      `<span class="t"><span class="id">${esc(i.id)}</span>${esc(i.title)}</span>` +
      `<span class="m">${lpill(st, ICLS[st])}${i.badge ? pbadge(Object.assign({ card: i.id }, i.badge)) : ''}</span>` +
      (i.ask ? `<span class="ask" style="display:block"><b>The question (${esc(day(i.ask.date))}):</b> ${esc(i.ask.text)}</span>` : (i.why && st !== 'Your turn' ? `<span class="why" style="display:block">${esc(i.why)}</span>` : '')) +
      `</span></button></li>`;
  }
  function pieceView(s, p) {
    subPrefix = `${s.title} › ${p.title}`;
    const its = p.items.map(id => CARD[id]).filter(Boolean);
    const act = its.filter(i => !['Later', 'Closed'].includes(stage(i))), park = its.filter(i => !act.includes(i));
    let list;
    if (!its.length) list = `<p class="emptynote">${p.files.length ? 'No cards: this piece\'s work lives in its files (right).' : 'No cards yet. When this piece\'s turn comes, its cards are made here.'}</p>`;
    else if (act.some(i => i.piece_area)) {
      const areas = [...new Set(act.map(i => i.piece_area || 'Other'))];
      list = areas.map(a => `<div class="grph">${esc(a)}</div><ul class="check">${act.filter(i => (i.piece_area || 'Other') === a).map(rowHTML).join('')}</ul>`).join('');
    } else list = `<ul class="check">${act.map(rowHTML).join('')}</ul>`;
    if (park.length) list += `<div class="grph">Parked or closed</div><ul class="check">${park.map(rowHTML).join('')}</ul>`;
    const figs = []; its.slice().reverse().forEach(i => [...(i.issue.shots || []), ...(i.proposal.mocks || [])].slice().reverse().forEach(f => { if (f.file) figs.push([i, f]); }));
    const ev = (p.events || []).map(e => Object.assign({ card: 'this piece' }, e));
    its.forEach(i => (i.events || []).forEach(e => ev.push(Object.assign({ card: i.id }, e))));
    ev.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const b = p.badge;
    const own = p.own && p.own.stage !== 'Backlog' ? `<div class="desc">This piece itself: <b>${esc(p.own.stage === 'Built' ? 'done' : p.own.stage)}</b>${p.own.why ? ' · ' + rich(p.own.why) : ''}</div>` : '';
    return `<div class="crumbs"><a href="#/">All</a><span>›</span><a href="#/${esc(s.id)}">${esc(s.title)}</a><span>›</span><span>${esc(p.title)}</span></div>` +
      `<div class="phead"><div class="r1"><h2>${esc(p.title)}</h2>${lpill(p.label)}${pbadge(b)}</div>` +
      `<div class="desc">${esc(p.desc)}${its.length ? ` · ${p.done} of ${p.active} cards built` : ''}</div>${own}` +
      (p.note ? `<div class="pnote">${rich(p.note)}</div>` : '') +
      (b ? `<div class="quote">${b.kind === 'approve' ? 'Approved' : 'Sent back'} (${esc(b.card)}, ${esc(day(b.date))}): “${esc(b.text)}”</div>` : '') + `</div>` +
      `<div class="cols"><div>` +
      `<h2 class="lbl">Checklist (${its.length})</h2><div class="panel">${list}</div>` +
      `<h2 class="lbl">History</h2><div class="panel">${ev.length ? `<ol class="hist" id="hist">${ev.map((e, n) =>
        `<li ${n >= 12 ? 'hidden' : ''}><span class="d">${esc(day(e.date))}</span><span><span class="k ${esc(e.kind)}">${esc(KIND[e.kind] || e.kind)}</span> <span class="id">${esc(e.card)}</span> <span class="tx">${['approve', 'back', 'answer'].includes(e.kind) ? '“' + esc(e.text) + '”' : esc(e.text)}</span></span></li>`).join('')}</ol>` +
        (ev.length > 12 ? `<button type="button" class="more" id="histmore">Show all ${ev.length}</button>` : '') : '<p class="emptynote">Nothing recorded yet.</p>'}</div>` +
      `</div><div>` +
      (p.files.length ? `<h2 class="lbl">Files (${p.files.length})</h2><div class="panel"><ul class="files">${p.files.map(f => `<li><code>${esc(f.path)}</code><span class="d">${f.date ? 'changed ' + esc(dshort(f.date)) : 'missing'}</span></li>`).join('')}</ul></div>` : '') +
      `<h2 class="lbl">Pictures (${figs.length})</h2><div class="panel">${figs.length ? `<div class="figs">${figs.slice(0, 10).map(([i, f]) =>
        `<figure><a class="zoom" href="${esc(f.full || f.file)}" data-cap="${esc(i.id + ': ' + (f.caption || ''))}"><img class="px" src="${esc(f.file)}" width="${f.w}" height="${f.h}" alt="" loading="lazy"></a><figcaption><span class="id">${esc(i.id)}</span> ${esc(f.caption || '')}</figcaption></figure>`).join('')}</div>` +
        (figs.length > 10 ? `<p class="emptynote" style="margin-top:var(--sp-3)">and ${figs.length - 10} older pictures (open a card to see them)</p>` : '') : '<p class="emptynote">No pictures yet.</p>'}</div>` +
      `</div></div>`;
  }
  function route() {
    const h = location.hash;
    const key = (h === '#kanban' || h === '#plan') ? h : h.startsWith('#/') ? h : '#/';
    if (key === lastRoute) return;
    lastRoute = key;
    if (key === '#kanban' || key === '#plan') {
      F.view = key === '#plan' ? 'Plan' : 'Board'; subPrefix = null;
      $('#v3').hidden = true; $('#old').hidden = false;
      drawControls(); drawBoard(); document.title = B.title + ' · ' + (key === '#plan' ? 'plan' : 'kanban'); window.scrollTo(0, 0); return;
    }
    $('#old').hidden = true; $('#v3').hidden = false;
    const [sid, pslug] = key.replace(/^#\/?/, '').split('/');
    const s = S.find(x => x.id === sid), p = s && pslug && s.pieces.find(x => x.id === sid + '/' + pslug);
    $('#v3').innerHTML = p ? pieceView(s, p) : s ? sectionView(s) : topView();
    document.title = B.title + (s ? ' · ' + s.title : '') + (p ? ' › ' + p.title : '');
    drawBuilds(); subline(); window.scrollTo(0, 0);
  }
  document.addEventListener('click', e => { if (e.target.id === 'histmore') { document.querySelectorAll('#hist li[hidden]').forEach(x => x.hidden = false); e.target.remove(); } });

  // ---- the window (drawer / sheet) ----
  const win = $('#win'), scrim = $('#scrim'), phone = matchMedia('(max-width: 768px)');
  let sheetMode = null, pushed = false;
  function show(c, mode) {
    $('#w-head').innerHTML = c.head; $('#w-body').innerHTML = c.body; $('#w-body').scrollTop = 0;
    sheetMode = mode; win.classList.add('on'); scrim.classList.add('on'); document.documentElement.classList.add('locked');
  }
  function openItem(id, push = true) {
    const it = B.items.find(i => i.id === id); if (!it) return;
    show(itemHTML(it), 'item');
    if (push) { history.pushState({ w: id }, '', '#' + id); pushed = true; }
    setTimeout(() => win.focus({ preventScroll: true }), 30);
  }
  function openFilter(redraw) {
    show(filterHTML(), 'filter');
    if (!redraw) { history.pushState({ w: 'filter' }, '', location.pathname + location.search + '#filter'); pushed = true; }
  }
  function hide(fromPop) {
    if (!sheetMode) return;
    sheetMode = null; win.classList.remove('on'); scrim.classList.remove('on'); document.documentElement.classList.remove('locked');
    win.style.transform = '';
    if (!fromPop && pushed) { pushed = false; history.back(); }
    else if (!fromPop) history.replaceState(null, '', location.pathname + location.search);
  }
  // routes (board v3): #/ the big buttons, #/<section>, #/<section>/<piece>, #CK-NN a card (the drawer, over whatever view), #kanban, #plan
  function sync() {
    const h = location.hash.slice(1);
    if (h && B.items.some(i => i.id === h)) { if (!lastRoute) route(); openItem(h, false); return; }
    if (h === 'filter' || h === 'ask') return;
    pushed = false; if (sheetMode) hide(true);
    route();
  }
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);
  scrim.addEventListener('click', () => hide());
  // the full-screen viewer: any picture of a card, at full size, pixels kept sharp
  const lb = document.createElement('div'); lb.id = 'lightbox'; lb.innerHTML = '<img alt=""><p></p>'; document.body.appendChild(lb);
  const lbOpen = (src, cap) => { lb.querySelector('img').src = src; lb.querySelector('p').textContent = cap || ''; lb.classList.add('on'); };
  const lbClose = () => lb.classList.remove('on');
  lb.addEventListener('click', lbClose);
  document.addEventListener('click', e => { const z = e.target.closest('a.zoom'); if (z) { e.preventDefault(); e.stopPropagation(); lbOpen(z.getAttribute('href'), z.dataset.cap); } }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (lb.classList.contains('on')) { lbClose(); return; } hide(); } });
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]');
    if (o) { openItem(o.dataset.open); return; }
    const wl = e.target.closest('#win a[href^="#/"]');   // a piece link inside the card window: close it, then go there
    if (wl) { e.preventDefault(); pushed = false; hide(true); location.hash = wl.getAttribute('href').slice(1); return; }
    const c = e.target.closest('.card');
    if (c && c.dataset.ask) { const w = askHTML(+c.dataset.ask); if (w) { show(w, 'ask'); history.pushState({ w: 'ask' }, '', '#ask'); pushed = true; } return; }
    if (c) { openItem(c.dataset.id); return; }
    if (e.target.closest('.x')) { hide(); return; }
    const b = e.target.closest('.seg button');
    if (b) { F[b.dataset.k] = b.dataset.v; save(); drawControls(); drawBoard(); return; }
    if (e.target.closest('#fbtn')) openFilter(false);
    if (e.target.closest('#builtbtn')) { showBuilt = !showBuilt; try { localStorage.setItem('ck-board-built', showBuilt ? '1' : '0'); } catch (e2) {} drawBoard(); }
  });
  // drag down to close (phone): from the grip or the header; the body scrolls and never drags
  let y0 = null, dy = 0, dragged = false;
  const start = e => { if (!phone.matches) return; y0 = (e.touches ? e.touches[0] : e).clientY; dy = 0; dragged = false; win.classList.add('drag'); };
  const move = e => { if (y0 == null) return; dy = Math.max(0, (e.touches ? e.touches[0] : e).clientY - y0); if (dy > 4) dragged = true; win.style.transform = `translateY(${dy}px)`; if (e.cancelable) e.preventDefault(); };
  const end = () => {
    if (y0 == null) return; y0 = null; win.classList.remove('drag');
    if (dy > 110) { win.addEventListener('transitionend', () => { win.style.transform = ''; }, { once: true }); win.style.transform = 'translateY(100%)'; hide(); }
    else win.style.transform = '';
  };
  for (const el of [win.querySelector('.grip'), $('#w-head')]) {
    el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('mousedown', start);
  }
  window.addEventListener('touchmove', move, { passive: false }); window.addEventListener('mousemove', move);
  window.addEventListener('touchend', end); window.addEventListener('mouseup', end);
  win.querySelector('.grip').addEventListener('click', e => { if (dragged) { e.preventDefault(); dragged = false; return; } hide(); }, true);

  setInterval(() => { subline();
    if (sheetMode || document.hidden) return;
    fetch(location.pathname, { cache: 'no-store' }).then(r => r.text()).then(t => { const m = /"refreshed": "([^"]+)"/.exec(t); if (m && m[1] !== B.refreshed) location.reload(); }).catch(() => {});
  }, 60000);
  const h0 = location.hash.slice(1);
  if (h0 && B.items.some(i => i.id === h0)) { history.replaceState(null, '', location.pathname + location.search); route(); openItem(h0); }
  else route();
})();
</script>
<style>.card .ph { display: none; } @media (max-width: 768px) { .card .ph { display: block; flex: 1; font-size: var(--fs-primary); font-weight: var(--fw-strong); line-height: var(--lh-tight); } .card .dk { display: none; } }</style>
</body></html>
'''

if __name__ == '__main__':
    import fcntl
    with open(os.path.join(HERE, '.build.lock'), 'w') as lk:   # one build at a time (the timer and card.py)
        fcntl.flock(lk, fcntl.LOCK_EX)
        sys.exit(main())
