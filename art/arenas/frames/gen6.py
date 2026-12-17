# Fight step 2, poses as the signs (the author, 15 Dec: "make the positions of the enemies the best indicators ... do them for all
# enemies we have today and show them in a side by side. The ! can go. And we need all to be very clear"; "Some can have something
# like laughing after a hit or doing a turn"): two new poses per foe picture. GUARD: defending, protected (Rowan's strike then has
# disadvantage). SPENT: after its attack, guard dropped, off balance, with the foe's own character (Rowan's advantage). Gemini 3.1
# Flash Image via OpenRouter, as gen2.py and gen5.py: the foe's own 7 Dec sheet is the only reference, so size, style and colours
# stay. Frame 1 repeats the reference's first walk frame, so the cutter can scale the new poses to the strip exactly.
# Run: OUT=<trials dir> python3 gen6.py rat wolf ...   (13 pictures; the crypt leech, tomb spider and Ham Thief borrow three of them)
import base64, json, os, sys, time, urllib.request
S = os.path.dirname(os.path.abspath(__file__))
KEY = json.load(open(os.path.expanduser('~/Work/localAI/keys.json')))['OPENROUTER_API_KEY']
OUT = os.environ.get('OUT', S)
# id: (what it is, GUARD, SPENT)
FOES = {
 'rat': ('a small brown rat on all four legs',
   'backed up and hunched into a tight ball, head tucked down behind its raised front paws, tail curled around itself, eyes wary',
   'skidded past after its bite, sprawled flat on its belly with its legs splayed out, head turned back, dazed and squeaking'),
 'giant-rat': ('a giant grey rat the size of a dog, on all four legs',
   'reared back on its haunches, front paws up in front of its face like little fists, ears flat, teeth hidden, braced',
   'tumbled onto its side after its lunge, legs in the air, scrambling to get up, belly exposed'),
 'stray-dog': ('a mangy brown stray dog with red eyes, on all four legs',
   'crouched low and backing away, head down between its front legs, tail tucked, watching with its eyes up, growling',
   'shaking itself off like a wet dog after its leap, head turned away, eyes shut, ears flapping'),
 'fox': ('a lean orange fox with a bushy tail and black legs, on all four legs',
   'turned side-on with its big bushy tail swept forward around its body as a shield, head low behind the tail, wary',
   'mid-turn, spinning around after its pounce, its back half turned to the viewer, tail high, looking over its shoulder'),
 'wolf': ('a grey wolf on all four legs',
   'pressed flat to the ground in a deep crouch, belly nearly touching the floor, rear end high, head low between its front paws, ears pinned flat back, tail tucked between its legs',
   'reared up and twisted round after its bite, back turned to the viewer, standing on its hind legs only, front legs flailing in the air, head thrown back, tongue out'),
 'giant-wolf-spider': ('a giant brown and orange hairy spider as big as a dog, eight legs, green eyes',
   'pulled in tight and low to the ground, all front legs folded over its head and eyes like a shield, body flattened',
   'flipped half over after its pounce, scrabbling, legs flailing in the air, its pale underside showing'),
 'stirge': ('a stirge: a bat-winged bloodsucking flying creature like a giant mosquito, grey body, long red needle proboscis, flying',
   'hovering higher and further back, wings wrapped forward around its body like a cloak, proboscis tucked',
   'tumbling in the air after its dive, upside down, wings fluttering wildly, proboscis bent'),
 'risen': ('a risen corpse of a human villager: a thin undead man walking upright and stiffly, gaunt face, pale grey-green skin, torn mossy green tunic',
   'cowering: both forearms crossed in an X right in front of its face, hiding the face completely, knees bent, hunched small and leaning backwards away from the viewer\'s right',
   'lurched forward too far after its swipe, bent double, arms dangling to the ground, head lolling down, nearly falling'),
 'thornreach-dead': ('an undead skeleton warrior with glowing red eyes, walking upright',
   'bony forearms raised and crossed in front of its skull, knees bent, braced',
   'its jaw hanging wide open in a clattering LAUGH, head thrown back, ribs shaking, arms loose at its sides'),
 'choir-acolyte': ('a hooded cultist acolyte in a long dark green robe, glowing red eyes in the hood, holding a heavy book',
   'holding the heavy book up in front of its face and chest with both hands, like a shield, half turned away',
   'the heavy book dragged down to the floor by its weight after the swing, bent over, robe askew, struggling to lift it'),
 'ash-shade': ('an ash shade: a floating ghost of dark purple and black smoke and ash, glowing pale eyes, no legs',
   'drawn in to a small tight dark knot of smoke, eyes narrowed to slits, its smoky claws wrapped around itself',
   'spread thin and wide after its surge, its smoke torn and drifting apart, eyes wide, faint and see-through'),
 'gate-warden': ('the gate warden: a tall animated suit of grey plate armour with a horned helm and a tattered grey cloak, empty inside, a heavy greatsword',
   'the greatsword held upright in front of its body with both gauntlets, blade covering the chest and helm, feet set wide, a wall of steel',
   'the greatsword stuck point-down in the ground after its heavy chop, leaning on it, helm bowed, wrenching to pull it free'),
 'gravecaller': ('a gravecaller: a necromancer in long black hooded robes, a pale face in the hood, thin grey hands',
   'both hands raised in front with a ring of green magic shield glowing between them, leaning back behind it',
   'head thrown back in a cackling LAUGH, hood slipping, arms spread wide and open, chest exposed, one hand still smoking with green'),
}
def prompt(fid):
    what, guard, spent = FOES[fid]
    return ("Image 1 is a pixel-art sprite sheet of " + what + " from the game's battles, facing RIGHT, on a flat magenta background. "
      "Draw a NEW sheet of the SAME creature in the SAME pixel style: exactly the same size per figure as in image 1, the same colours, markings, "
      "proportions and dark outline, the same flat magenta background. Exactly THREE full-body figures in ONE row, evenly spaced with wide empty "
      "space between them, each facing RIGHT, each on the same ground line, nothing touching:\n"
      "1. COPY: the first walk frame of image 1, exactly as it is, the same size.\n"
      "2. GUARD (defending, protected, very clearly closed up): " + guard + ".\n"
      "3. SPENT (open and vulnerable after its attack, very clearly exposed): " + spent + ".\n"
      "Poses 2 and 3 must be EXAGGERATED, cartoon-clear silhouettes, like a classic 16-bit fighting game: a player must tell them apart from the walk and from each other in a quarter of a second at tiny size. Change the whole body shape, not just the face. "
      "No ground, no shadow, no motion lines, no effects except what is described, no text, no numbers.")
total = 0
for fid in sys.argv[1:]:
    ref = f'{S}/sheets/{fid}-sheet.png'
    content = [{'type': 'text', 'text': prompt(fid)}, {'type': 'image_url', 'image_url': {'url': 'data:image/png;base64,' + base64.b64encode(open(ref, 'rb').read()).decode()}}]
    body = json.dumps({'model': 'google/gemini-3.1-flash-image', 'modalities': ['image', 'text'], 'messages': [{'role': 'user', 'content': content}],
        'image_config': {'aspect_ratio': '16:9', 'image_size': '2K'}, 'usage': {'include': True}}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    t = time.time()
    try: d = json.load(urllib.request.urlopen(req, timeout=400))
    except Exception as x: print(fid, 'ERROR', x, flush=True); continue
    imgs = d['choices'][0]['message'].get('images') or []; cost = float(d.get('usage', {}).get('cost') or 0); total += cost
    if imgs: open(f'{OUT}/{fid}-poses.png', 'wb').write(base64.b64decode(imgs[0]['image_url']['url'].split(',', 1)[1]))
    print(fid, 'ok' if imgs else 'NO IMAGE', f'${cost:.3f}', round(time.time() - t, 1), 's', flush=True)
print(f'total ${total:.2f}')
