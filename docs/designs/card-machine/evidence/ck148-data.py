# CK148A reference data (scratch; the card's data steps give the same lines to the model): Scenes 1-3 of story/PROLOGUE-SCRIPT.md
import json, sys
G = sys.argv[1]
J = lambda o: json.dumps(o, ensure_ascii=False)

LOST = {"id": "lost-things", "name": "Lost Things", "giver": "orwyn",
  "before": "Someone's things. Orwyn will know whose.",
  "found_all": "That is all three.",
  "steps": [
    {"type": "talk", "npc": "orwyn", "log": "Talk to Orwyn by the pond in Brindlemere.", "pages": [
      "Rowan, lad. Good, you're up.",
      "I had a bad night of it. The wind took my things clean across the village: my old oak shield, a moonpetal draught, and a little brass key.",
      "The key matters most. It was your father's. He left it with me, for the day you were ready.",
      "Fetch me all three, and we'll see if that day is today."]},
    {"type": "fetch", "thing": "oak-shield", "name": "Orwyn's oak shield", "zone": "brindlemere", "at": {"x": 17, "y": 11}, "sprite": "d:101",
     "log": "Find Orwyn's oak shield, south-east of the pond.", "pages": ["Orwyn's oak shield, half in the reeds."], "journal": "I found the shield."},
    {"type": "fetch", "thing": "moonpetal-potion", "name": "Orwyn's moonpetal draught", "zone": "brindlemere", "at": {"x": 16, "y": 3}, "sprite": "d:115",
     "log": "Find the moonpetal draught, north of the road.", "pages": ["A little bottle of moonpetal draught, glinting in the grass."], "journal": "I found the draught."},
    {"type": "fetch", "thing": "brass-key", "name": "A little brass key", "zone": "brindlemere", "at": {"x": 2, "y": 11}, "sprite": "t:117",
     "log": "Find the little brass key, west by the trees.", "pages": ["A little brass key, tangled in a magpie's nest. It is warm from the sun."], "journal": "I found the key."},
    {"type": "talk", "npc": "orwyn", "log": "Bring Orwyn's three things back to him by the pond.", "gives": ["brass-key", "moonpetal-draught"],
     "received": "Rowan received the Brass Key and a Moonpetal Draught.", "pages": [
      "All three. You're quicker than your father was at your age.",
      "Keep the draught. You'll need it more than I will. The shield's mine; it's seen enough.",
      "And the key. Your father's chest, by your bed. He told me: \"When Rowan can find his way round the village without falling in the pond, give it to him.\"",
      "Go on. Open it."]}],
  "reward": {"xp": 25, "gold": 0, "items": []}}
DRAUGHT = {"id": "moonpetal-draught", "name": "Moonpetal Draught", "desc": "A little bottle of Orwyn's moonpetal draught.",
  "use_note": "Orwyn's moonpetal draught. He says I'll need it more than he will."}
FATHER = ["He was the best tracker the Greenway had. Quiet man. Stubborn. Like you.", "He'll be back. You'll see."]
ORWYN = [
  {"when": "done:lost-things", "greet": ["Go on, lad. The chest won't open itself."], "replies": [
    {"say": "Tell me about my father", "pages": FATHER + ["He packed that chest the night before he left. Wouldn't tell me what was in it."]},
    {"say": "I'm going", "leave": True, "pages": []}]},
  {"when": "active:lost-things", "greet": ["How are you getting on, lad?"], "replies": [
    {"say": "Any idea where they went?", "pages": ["If I knew that, I'd have fetched them myself.", "The wind went every which way last night. Try the edges of the village, where things fetch up."]},
    {"say": "Tell me about my father", "pages": FATHER},
    {"say": "Hollis told me about the dragon", "when": "hollis-tale", "pages": [
      "Hollis and his dragon. Every child in Brindlemere's had that one.",
      "I'll tell you a thing he gets wrong, though. Sir Cador? My grandmother always said the champion was a woman. And that she came through here once, on her way south.",
      "Don't tell Hollis I said so. He'd never forgive me."]},
    {"say": "I'll keep looking", "leave": True, "pages": ["Good lad."]}]}]
P_NOISE = {"say": "What's that noise downstairs?", "mood": "worried", "pages": ["Rats. Big ones, by the sound of it. Don't you go down there; I'll deal with it."]}
P_FOOD = {"say": "Anything to eat?", "mood": "happy", "pages": ["Bread and a heel of cheese. On the house... this once.", {"text": "You eat at the bar. It's good."}]}
P_BYE = {"say": "See you, Pella", "leave": True, "pages": ["Orwyn was in early, grumbling about the wind. He'll want you."]}
PELLA = [
  {"when": "done:lost-things", "greet": ["A key? To what? ...Go on, then, don't keep a girl guessing."], "replies": [P_NOISE, P_FOOD, P_BYE]},
  {"greet": ["Morning, Rowan. Up early, for once."], "replies": [P_NOISE, P_FOOD,
    {"say": "Seen anything of Orwyn's?", "when": "stage:lost-things:1-3", "pages": ["A little bottle? There was something glinting in the grass across the road this morning. North side."]},
    {"say": "Seen anything of Orwyn's?", "when": "stage:lost-things:4", "pages": ["Found them all? Go on then, he's waiting."]},
    P_BYE]}]
MAREN_AFTER = [{"when": "done:lost-things", "lines": ["Your father's key? Well. Well, well."]},
  {"when": "stage:lost-things:1-3", "lines": ["Brindlemere has stood by its pond for three hundred years.", "Something big and round went rolling past my door in the night. Down towards the water, I think."]}]
MABEL_HINT = {"when": "stage:lost-things:1-3", "lines": ["A key, you say? Magpies love a key, dear. Try the trees on the west side."]}
JOURNAL = ["",
  "The wind scattered three of Orwyn's things across the village: his oak shield, a moonpetal draught and a little brass key. The key was my father's.",
  "The wind scattered three of Orwyn's things across the village: his oak shield, a moonpetal draught and a little brass key. The key was my father's.",
  "The wind scattered three of Orwyn's things across the village: his oak shield, a moonpetal draught and a little brass key. The key was my father's.",
  "I have all three of Orwyn's things. He is waiting by the pond.",
  "The brass key opens my father's chest, the one by my bed. Orwyn says it is time."]

if __name__ == '__main__':
    p = G + '/data/world.json'; L = open(p).read().split('\n')
    for i, l in enumerate(L):
        if l.startswith('   {"id": "brass-key"'):
            last = not l.rstrip().endswith(',')
            L[i] = l.rstrip().rstrip(',') + ',\n   ' + J(DRAUGHT) + ('' if last else ',')
        if l.startswith('   {"id": "orwyn"'):
            o = json.loads(l.strip().rstrip(',')); o['talk'] = ORWYN; L[i] = '   ' + J(o) + (',' if l.rstrip().endswith(',') else '')
        if l.startswith('   {"id": "pella-thrushcombe"'):
            o = json.loads(l.strip().rstrip(',')); o['talk'] = PELLA; L[i] = '   ' + J(o) + (',' if l.rstrip().endswith(',') else '')
        if l.startswith('   {"id": "elder-maren"'):
            o = json.loads(l.strip().rstrip(',')); o['after'] = MAREN_AFTER; L[i] = '   ' + J(o) + (',' if l.rstrip().endswith(',') else '')
        if l.startswith('   {"id": "mabel-fenn"'):
            o = json.loads(l.strip().rstrip(',')); o['after'] = [MABEL_HINT] + o.get('after', []); L[i] = '   ' + J(o) + (',' if l.rstrip().endswith(',') else '')
    # the quest block: a header line ending '"steps": [', one line per step, then '    ], "reward": ...}' (with a comma when more follow)
    i = next(k for k, l in enumerate(L) if l.startswith('   {"id": "lost-things"'))
    e = next(k for k in range(i, len(L)) if L[k].startswith('    ], "reward"'))
    head = {k: v for k, v in LOST.items() if k not in ('steps', 'reward')}
    block = ['   ' + J(head)[:-1] + ', "steps": ['] + ['     ' + J(st) + (',' if n < len(LOST['steps']) - 1 else '') for n, st in enumerate(LOST['steps'])]
    block.append('    ], "reward": ' + J(LOST['reward']) + '}' + (',' if L[e].rstrip().endswith(',') else ''))
    L[i:e + 1] = block
    open(p, 'w').write('\n'.join(L)); json.load(open(p))
    p = G + '/data/journal.json'; j = json.load(open(p)); j['quests']['lost-things'] = JOURNAL
    open(p, 'w').write(json.dumps(j, indent=1, ensure_ascii=False) + '\n')
    print('data ok')
