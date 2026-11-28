#!/usr/bin/env python3
"""The Prologue review page (author, 28 Nov: "for other open items let's prepare an artifact I can review").
Reads the drafts and writes out/items.json + the media the page shows. The page (page.html) saves the author's verdicts
to answers.json in the artifact itself (artifact capability, files form). Run from the repo root."""
import json, os, re, shutil
R = os.getcwd(); OUT = os.path.join(R, 'board/designs/prologue-review/out'); G = os.path.join(R, 'game-v2')
os.makedirs(os.path.join(OUT, 'media'), exist_ok=True)
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
WHO = {'orwyn': 'Orwyn', 'pella-thrushcombe': 'Pella', 'pella': 'Pella', 'mabel-fenn': 'Mabel', 'elder-maren': 'Maren',
       'old-hollis': 'Hollis', 'rowan': 'Rowan'}

def sections(text):
    """## heads -> (head, {field: value}, [quoted lines], [prose lines])"""
    out = []
    for block in re.split(r'^## ', text, flags=re.M)[1:]:
        head, _, body = block.partition('\n'); f, q, prose = {}, [], []
        for ln in body.split('\n'):
            m = re.match(r'^- (\w[\w-]*): (.*)$', ln)
            if m: f[m.group(1)] = m.group(2)
            elif ln.startswith('> '): q.append(ln[2:])
            elif ln.strip() and not ln.startswith('---'): prose.append(ln.strip())
        out.append((head.strip(), f, q, prose))
    return out

def media(src, name):
    shutil.copy(os.path.join(G, src), os.path.join(OUT, 'media', name)); return 'media/' + name

face = {m: media(f'assets/portraits/rowan-{m}.png', f'rowan-{m}.png') for m in ('calm', 'happy', 'worried')}
items = []
def item(group, id, title, lines=None, note=None, choices=None, pics=None, sounds=None, source=None, ask=None):
    items.append({k: v for k, v in dict(group=group, id=id, title=title, lines=lines or [], note=note, ask=ask,
                  choices=choices or ['Approve', 'Change'], pics=pics, sounds=sounds, source=source).items() if v is not None})

# 1. Tips
for head, f, q, _ in sections(rd('story/drafts/TIPS.md')):
    item('tips', 'tip-' + head, {'gear': 'Not yet wearing the gear', 'armed': 'First time he wears the rapier', 'keepsake': 'First keepsake picked up',
         'shop': 'Walks into the store with coin', 'morning': 'Steps out on the morning after the storm', 'first-win': 'First fight won',
         'level': 'First level gained', 'hurt': 'A fight ends at half HP or less'}.get(head, head),
         [{'who': 'Rowan', 'mood': f.get('mood', 'calm'), 'text': x} for x in q], note='When: ' + f.get('on', '') + ('  ·  ' + f['when'] if f.get('when') else ''),
         source='story/drafts/TIPS.md')

# 2. Rowan's voice
for head, f, q, _ in sections(rd('story/drafts/ROWAN-VOICE.md')):
    t = {'intro': 'His first thought, after the Prologue cover', 'before oak-shield': 'The shield in the reeds, before Orwyn asks',
         'before moonpetal-bottle': 'The bottle in the grass, before Orwyn asks', 'before brass-key-nest': "The key in the magpie's nest, before Orwyn asks"}
    title = t.get(head, 'Hollis, while the search is on' if head.startswith('reword') else head)
    who = 'Hollis' if head.startswith('reword') else 'Rowan'
    item('voice', 'voice-' + re.sub(r'\W+', '-', head), title, [{'who': who, 'mood': 'calm', 'text': x} for x in q], source='story/drafts/ROWAN-VOICE.md')

# 3. Looking and asking
for head, f, q, _ in sections(rd('story/drafts/OBSERVATIONS.md')):
    if 'look' not in f: continue
    lines = [{'who': 'Rowan', 'mood': 'calm', 'text': f['thinks'], 'tag': 'looks at the ' + f['look'].replace('-', ' ')}]
    lines += [{'who': WHO.get(f['talk'], f['talk']), 'text': x.strip()} for x in f['says'].split('|')]
    if f.get('then'): lines.append({'who': None, 'text': f['then']})
    item('looks', 'look-' + head, head.capitalize(), lines, note='Rowan gets: ' + f.get('gets', ''), source='story/drafts/OBSERVATIONS.md')

# 4. Talks, grouped by chain
talks = sections(rd('story/drafts/TALKS.md'))
def chain(id, title, person, topics, note=None, greeting=None):
    lines = []
    if greeting: lines.append({'who': WHO[person], 'text': greeting, 'tag': 'greets him'})
    for head, f, q, _ in talks:
        kind, *rest = head.split()
        if kind != 'reply' or rest[0] != person or rest[1] not in topics: continue
        lines.append({'who': 'Rowan', 'ask': True, 'text': f['ask']})
        lines += [{'who': WHO[person], 'text': x} for x in q]
        if f.get('rowan'):
            m, _, t = f['rowan'].partition(' | '); lines.append({'who': 'Rowan', 'mood': m.strip(), 'text': t})
    item('talks', id, title, lines, note=note, source='story/drafts/TALKS.md')
chain('talk-orwyn', 'Orwyn: father, then the Wardens, the hills, the watch, his books', 'orwyn', ['wardens', 'hills', 'watch', 'books'],
      note='Opens after "Tell me about my father", once the lost things are found. Each answer opens the next.')
chain('talk-pella', 'Pella: the crush (teasing, almost platonic)', 'pella', ['bar', 'small', 'crate', 'anything', 'bye-after-rats'],
      note='Bar and childhood after the lost things or the cellar; the crate and "anything" after the cellar rats.')
after_key = next(q for h, f, q, _ in talks if h == 'talk mabel-fenn after-key')[0]
chain('talk-mabel', 'Mabel: his mother, Elin, and her sister Greta', 'mabel-fenn', ['mother', 'greta', 'bye'], greeting=after_key,
      note='New name to approve: Rowan\'s mother, Elin.')
chain('talk-maren', 'Maren: why Father had to go', 'elder-maren', ['father', 'bye'])

# 5. Keepsakes: picture, words, who remarks on it
remark = {}
for head, f, q, _ in talks:
    if f.get('in') == 'notice': remark[f['when'].split(':', 1)[1]] = (WHO[head.split()[1]], q)
for it in json.load(open(os.path.join(G, 'data/items.json')))['list']:
    if not str(it.get('icon', '')).startswith('keepsakes:'): continue
    who, q = remark.get(it['id'], (None, []))
    lines = [{'who': None, 'text': it['desc'], 'tag': 'in the bag'}] + [{'who': who, 'text': x} for x in q]
    note = {'candle-stub': 'The picture is very small at game size.', 'carved-knight': 'The picture shows an armoured knight; the words say wood.'}.get(it['id'])
    item('keepsakes', 'keep-' + it['id'], it['name'], lines, note=note, pics=[media(f"assets/keepsakes/{it['id']}.png", it['id'] + '.png')],
         source='game-v2/data/items.json · story/drafts/TALKS.md')

# 6. Orwyn's library: the room, and books 4-7
looks = [{'who': None, 'text': x, 'tag': h.replace('orwyn-', '').replace('-', ' ')} for h, f, q, _ in sections(rd('story/drafts/ORWYN-HOUSE.md')) for x in q]
item('library', 'orwyn-room', "Orwyn's house: the room and its 8 looks", looks, pics=[media('assets/maps/orwyn-house.png', 'orwyn-house.png')],
     note='A new room. The village door "orwyn" leads in. His two big shelves open books 4 to 7.', source='story/drafts/ORWYN-HOUSE.md')
books = rd('story/BOOKS.md')
for n in (4, 5, 6, 7):
    m = re.search(rf'^## {n}\. (.+?)\n(.*?)(?=^## |\Z)', books, flags=re.M | re.S)
    title, body = m.group(1).strip(), m.group(2)
    lines = []
    for ln in body.split('\n'):
        ln = ln.strip()
        if not ln: continue
        if ln.startswith('*') and ln.endswith('*') and not ln.startswith('**'): lines.append({'who': None, 'text': ln.strip('*'), 'tag': 'blurb'})
        elif ln.startswith('**'): lines.append({'head': ln.strip('*')})
        else: lines.append({'who': None, 'text': ln})
    item('library', f'book-{n}', f'Book {n}: {title}', lines, source='story/BOOKS.md')

# 7. Maren's cottage and decisions
item('maren', 'maren-room', 'Is the room fine as painted?', pics=[media('assets/maps/maren-cottage.png', 'maren-cottage.png')],
     note='The door came out in the middle of the bottom wall, not the left. Fine either way.', choices=['Fine as painted', 'Repaint'])
item('maren', 'maren-morning', 'Is Maren inside in the morning, or always outside?', choices=['Inside in the morning', 'Always outside'])
item('maren', 'maren-ledger', 'Her ledger after the storm', [
    {'who': None, 'text': 'The village ledger, open at this week: "Thatch for the chapel roof. Pella\'s barrels in."', 'tag': 'now'},
    {'who': None, 'text': '"Bell rang at the dead of night. From Thornwood? M."  /  "Ask Tobin."', 'tag': 'after the storm?'}],
     choices=['Keep the one page', 'Change after the storm'])
outline = re.search(r'\*\*The Brindlemere Rolls\*\*.*?\n\n(1\..*?)\n\nEach chapter', rd('story/drafts/MAREN-COTTAGE.md'), flags=re.S).group(1)
item('maren', 'maren-book', "Her book, The Brindlemere Rolls: the outline", [{'who': None, 'text': re.sub(r'\s+', ' ', x).replace('*', '').strip()} for x in re.split(r'\n(?=\d\.)', outline)],
     note='About 150 words a chapter, each with a picture. I draft them once you agree the outline.', choices=['Write these three', 'Change'])

b2 = rd('story/drafts/BOOK-2-wardens-book.md')
chs = [h for h in re.findall(r'^## (\d+\. .+)$', b2, flags=re.M)]
det = re.findall(r'^\d+\. (.+)$', b2.split('## New details for your approval')[1], flags=re.M)
item('decide', 'book-2', "Book 2, The Warden's Book: put the 12 chapters in the game?",
     [{'head': 'Chapters'}] + [{'who': None, 'text': c} for c in chs] + [{'head': 'New details it adds (each can go)'}] + [{'who': None, 'text': re.sub(r'\*', '', d)} for d in det],
     note='Chapters 2, 5 and 12 are the ones you approved, word for word. Full text: story/drafts/BOOK-2-wardens-book.md',
     choices=['Wire it', 'Change first', 'Later'])
item('decide', 'ck-126', 'Which small creatures fight Rowan in Brindlemere? (CK-126)',
     [{'who': None, 'text': 'Today the north wheat holds rats only, once he is armed.'}],
     note='Pick 3 or 4 in the note, and which are common.', choices=['Rats, dog, fox', 'Rats, fox, wasps', 'Rats only'])
item('decide', 'ck-83', 'Narration style (CK-83)',
     [{'who': None, 'text': "Rules text in the SRD's own words (Armor Class, hit points, ability scores). World text the way a Dungeon Master narrates: second person, plain. Never explaining the game."}])
item('decide', 'ck-157', 'Rowan the same everywhere (CK-157)', pics=[face['calm']],
     lines=[{'who': None, 'text': 'Rowan v3 is in the new engine. Does he blend in with Maren and Orwyn, or do you want a fresh pass with his grey wool tunic?'}],
     choices=['He blends in', 'Fresh pass'])
item('decide', 'sounds', 'The five sounds: thunder, rain, the bell, birdsong, the door',
     sounds=[media(f'assets/sfx/{s}.ogg', s + '.ogg') for s in ('thunder', 'rain', 'bell', 'birdsong', 'door')],
     note='Made by me with a synthesiser. Nobody has listened to them yet.', choices=['Fine', 'Redo some'])
item('decide', 'animals', 'Where the animals live (CK-90)',
     [{'who': None, 'text': 'Ducks on the pond, hens by the cottages, sheep by the north road.'}])

json.dump({'made': '2026-11-28', 'faces': face, 'items': items}, open(os.path.join(OUT, 'items.json'), 'w'), ensure_ascii=False, indent=1)
print(len(items), 'items;', {g: sum(1 for i in items if i['group'] == g) for g in dict.fromkeys(i['group'] for i in items)})
