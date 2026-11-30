# gen161b.py - card CK-161B (the map fills the screen, the HUD, the portraits, Rowan in battle): pages and tests from screenB.py's steps.
#   python3 gen161b.py <card dir>          apply:  python3 gen161b.py --apply <page.md> <build>
import json, pathlib, re, shutil, sys
HERE = pathlib.Path(__file__).parent
sys.path.insert(0, str(HERE)); import screenB
FIRST = 401
LIB = pathlib.Path.home() / 'Work/CinderKing/sprints/cards/ck148a-orwyn-v2/tests/lib.mjs'

INFO = [  # (title, the change in words, contract, suite tests that must not get worse, the step's own check)
 ('js/hud.js: the HUD\'s first panel: HP as a bar, the level with an XP bar (top left)',
  'The author chose a map that fills the screen with a small HUD on top (27 Nov): "we need to put both the HP bars, and the level and experience as bars. '
  'Then gold can be a little gold coins icon with the number next to it". This step adds the first panel, top left, two rows each with a small pixel icon (author: "add a little location icon, change HP for a heart, and find something for experience"): a heart and the HP bar; a star, the level and the XP bar. '
  'The old status strip stays for now (step 404 removes it).',
  'On the map a dark panel at the top left shows a heart and the HP bar (green; red at 30 % or less), and a star, the level as a number and a blue XP bar. It hides in a battle and on the title (`Hud.on()`).',
  ['ui.status.values', 'ui.title.nostatus'],
  """  await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
  newTag('hud');
  let s = await t.ev('T.texts().filter(x => x.scene === "UI" && x.y < 40 && x.x < 120).map(x => x.text)');
  t.must(s.includes('1'), `the top left panel must show the level, 1 (it shows ${JSON.stringify(s)})`);
  const gh = await t.grab(), hc = gh.at(12, 11); t.must(hc[0] > 180 && hc[1] < 90, `a red heart must be drawn at the left of the HP bar (the pixel at 12,11 is ${hc.join(',')})`);
  t.must(Math.abs((await hpBar(t)) - 1) <= 0.04, `at full HP the HP bar must be full (it is ${Math.round(100 * (await hpBar(t)))} %)`);
  const mx = await t.ev('T.hero().maxHp'); await t.ev(`TA.setHp(${Math.ceil(mx / 2)})`); await new Promise((r) => setTimeout(r, 200));
  const part = await hpBar(t); t.must(Math.abs(part - Math.ceil(mx / 2) / mx) <= 0.04, `at ${Math.ceil(mx / 2)}/${mx} HP the bar must be about half full (it is ${Math.round(100 * part)} %)`);
  await t.ev(`window.__game.actions.grantXp(DB.rules.level_xp[1])`); await new Promise((r) => setTimeout(r, 200));
  s = await t.ev('T.texts().filter(x => x.scene === "UI" && x.y < 40 && x.x < 120).map(x => x.text)'); t.must(s.includes('2'), `after a level the panel must show 2 (it shows ${JSON.stringify(s)})`);"""),
 ('js/hud.js: the top right panel: a pin and the place\'s name, and under it a coin and the gold',
  'The second panel of the HUD, top right, two rows like the first (author, 27 Nov: "move the place name above the gold, so we have two rows, in two corners"): '
  'a small pin and the name of the place Rowan is in, and under it a small gold coin and the gold as a number. The panel grows with the longer row.',
  'On the map the top right panel shows `Hud.place()` and, under it, a coin and the gold as a bare number (no "gp"); both follow when they change; the panel hides with the rest of the HUD.',
  ['ui.status.values', 'ui.status.zone'],
  """  await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
  const right = () => t.ev('T.texts().filter(x => x.scene === "UI" && x.y < 40 && x.x > SCREEN.W / 2).map(x => x.text)');
  const g0 = await t.ev('Math.floor(window.__game.gold)'), p0 = await t.ev('Hud.place()');
  let r = await right(); t.must(r.includes(p0) && r.includes(String(g0)), `the top right must show the place ${p0} and the gold ${g0} (it shows ${JSON.stringify(r)})`);
  const ys = await t.ev(`[TopHud.name.y, TopHud.gold.y]`); t.must(ys[0] < ys[1], "the place's name must be the upper row, the gold under it");
  await t.ev('window.__game.actions.addGold(1234)'); await new Promise((res) => setTimeout(res, 200));
  r = await right(); t.must(r.includes(String(g0 + 1234)), `after 1234 gp more it must show ${g0 + 1234} (it shows ${JSON.stringify(r)})`);
  const z = await t.ev('window.__game.world.zones.find(z => z.map && z.name !== Hud.place())');
  await t.ev(`T.go(${JSON.stringify(z.map)})`); await new Promise((res) => setTimeout(res, 300));
  const p1 = await t.ev('Hud.place()'); r = await right(); t.must(r.includes(p1), `in ${p1} the top right must name it (it shows ${JSON.stringify(r)})`);
  const g = await t.grab(), x = await t.ev('TopHud.gold.x - 8'), c = g.at(x, 26);
  t.must(c[0] > 180 && c[1] > 120 && c[2] < 110, `left of the gold a gold coin must be drawn (the pixel at ${x},26 is ${c.join(',')})`);"""),
 ('js/screen.js, js/hud.js: the map fills the screen; the old status strip goes',
  'Now the map fills the whole screen: `SCREEN.MAP` becomes 240 (20 x 15 tiles). The old strip\'s texts are not drawn any more; the HUD of steps 401-402 shows the same things.',
  '`SCREEN` is `{ W: 320, H: 240, MAP: 240, PANEL: 192 }`. The map view is 320 x 240. Nothing of the old strip is drawn (place line, HP line, level and gold line, START: menu). '
  'Conversations end 4 px above the bottom; the Start menu, the pages and the battle keep their lower box at y 192.',
  ['ui.status.values', 'ui.status.zone', 'ui.status.maponly', 'ui.layout.talk', 'ui.menu.pages'],
  """  await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
  const S = await t.ev('SCREEN'); t.must(S.MAP === 240 && S.PANEL === 192, `SCREEN must be { W: 320, H: 240, MAP: 240, PANEL: 192 } (it is ${JSON.stringify(S)})`);
  const cam = await t.ev('[window.__game.scene ? 0 : 0, window.game.scene.getScenes(true).map(s => s.cameras.main.height)]');
  t.must(cam[1].includes(240), `the map camera must be 240 high (the cameras are ${JSON.stringify(cam[1])})`);
  const low = await t.ev('T.texts().filter(x => x.scene === "UI" && x.y > 200).map(x => x.text)');
  t.must(!low.length, `nothing of the old strip may be drawn (at the bottom: ${JSON.stringify(low)})`);"""),
 ('js/talkbox.js: the whole portrait in the conversation box (64 x 64)',
  'The bigger screen has room for the whole portrait: the face square becomes 64 x 64 and shows the full picture (shoulders and all), not the 48 x 48 crop.',
  'In a conversation the person\'s portrait is drawn whole, 64 x 64, in its frame at the left of the box.',
  ['ui.layout.talk'],
  """  await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
  const i = await t.ev(`DB.world.quests.side.findIndex(q => q.id === 'lost-things')`);
  const st = await t.ev(`T.standBy(T.quest('side', ${i}).steps[0].at)`); await t.arrow(st.dir, 150); await t.A(400);
  const pic = (await t.ev('T.sprites()')).find((x) => /^pt-orwyn-/.test(x.key));
  t.must(pic, 'Orwyn\\'s portrait must be drawn in the box');
  t.must(pic.w === 64 && pic.h === 64, `the portrait must be drawn whole, 64 x 64 (it is ${pic.w} x ${pic.h})`);
  t.must((await t.ev('Talk.FACE')) === 64, 'Talk.FACE must be 64');"""),
 ('js/partysheet.js: the character sheet with Rowan\'s portrait, even margins, the coin',
  'The author on the character sheet (27 Nov): "we need to improve the padding and replace his icon with his face, just like in conversations". Rowan\'s 64 x 64 portrait '
  'in a frame at the top left, even 14 px margins, longer XP and HP bars, the gold as a coin and a number, two columns that line up.',
  'Party shows Rowan\'s calm portrait whole (64 x 64) at 14, 14; the gold as a number with a coin (no "gp"); no text runs over another or off the screen.',
  ['ui.menu.pages'],
  """  await t.play(); await t.ev('T.shut()'); await t.START(400); await t.A(500);
  t.must(await t.ev('PartySheet.on'), 'set-up: A on Party must open the character sheet');
  const pic = (await t.ev('T.sprites()')).find((x) => x.key === 'pt-rowan-calm');
  t.must(pic && pic.x === 14 && pic.y === 14 && pic.w === 64 && pic.h === 64, `Rowan's portrait must be drawn whole at 14,14, 64 x 64 (it is ${JSON.stringify(pic)})`);
  const s = await t.ev('T.lines()'); t.must(!s.some((l) => /\\bgp\\b/.test(l)), `the gold must show as a number by the coin, without "gp" (${JSON.stringify(s.filter((l) => /gp/.test(l)))})`);
  const ov = await t.ev('T.overlaps()'), off = await t.ev('T.offscreen()'); t.must(!ov.length && !off.length, `texts over each other or off the screen: ${[...ov, ...off].join('; ')}`);"""),
 ('js/outfit.js: Rowan in battle is drawn from his own sheet, facing the foe',
  'The author on the battle screen (27 Nov): "in the battles we need his updated character". Rowan is drawn from the sheet he walks with, standing and facing right, '
  'at twice the size, in place of the old small placeholder. (A battle pose drawn for this size comes later, card CK-157.)',
  'In a battle `BattleView.me` shows Rowan\'s own sheet (`People.key(...)`, the frame `People.stand("right")`) at scale 2; on the map he is drawn as before.',
  ['ui.layout.battle', 'ui.battle.portrait'],
  """  await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()');
  const id = await t.ev('(Array.isArray(DB.monsters) ? DB.monsters[0].id : Object.keys(DB.monsters)[0])');
  t.must(await t.ev(`window.__game.actions.forceBattle(${JSON.stringify(id)})`), 'set-up: forceBattle returned false'); await new Promise((r) => setTimeout(r, 400));
  const me = await t.ev('({ key: BattleView.me.texture.key, frame: +BattleView.me.frame.name, scale: BattleView.me.scaleX, want: People.key(People.has("rowan-" + Outfit.frame()) ? "rowan-" + Outfit.frame() : "rowan"), right: People.stand("right") })');
  t.must(me.key === me.want && me.frame === me.right && me.scale === 2, `in a battle Rowan must be his own sheet facing right at scale 2 (he is ${JSON.stringify(me)})`);"""),
]

def block(s): return ['```', s.rstrip('\n'), '```', '']

def pages(card):
    screenB.OPS = []
    for fn in screenB.STEPS: screenB.OPS.append([]); fn()
    if card.exists(): shutil.rmtree(card)
    (card / 'tests').mkdir(parents=True); shutil.copy(LIB, card / 'tests' / 'lib.mjs')
    (card / 'tests' / 'hud.mjs').write_text(
        "// hud.mjs - card CK-161B: the share of the HUD's HP bar that is filled (green or red), read from the picture (the bar at x 20-109, y 10-15)\n"
        "export const hpBar = async (t) => { const g = await t.grab(); let n = 0; for (let x = 20; x < 110; x++) { const [r, gg] = g.at(x, 12); if ((gg > 140 && r < 120) || (r > 170 && gg < 100)) n++; } return n / 90; };\n")
    chunks = []
    for k, (ops, (title, change, contract, also, check)) in enumerate(zip(screenB.OPS, INFO)):
        n = FIRST + k; files = sorted({o[1] for o in ops if o[0] != 'tag'} | ({'index.html'} if any(o[0] == 'tag' for o in ops) else set()))
        page = [f'# Step {n}: {title}', '', 'Feature: **screen** (code)', '', f'**The change.** {change}', '', f'**Files.** {", ".join("`" + f + "`" for f in files)} only.', '', '**Do.**', '']
        for j, o in enumerate(ops, 1):
            if o[0] == 'new': page += [f'{j}. Create `{o[1]}` with exactly this:', ''] + block(o[2])
            elif o[0] == 'tag': page += [f'{j}. In `index.html`, add `<script src="js/{o[1]}.js"></script>` on its own line **just before** the tag of `js/title.js` (title.js stays the last tag).', '']
            elif o[0] == 'append': page += [f'{j}. At the **end** of `{o[1]}`, add exactly this:', ''] + block(o[2])
            elif o[0] == 'sub':
                page += [f'{j}. In `{o[1]}`, this' + (' (it is there twice: change both)' if o[4] == 2 else '') + ':', ''] + block(o[2]) + ['   becomes', ''] + block(o[3])
        jsf = [f for f in files if f.endswith('.js')]
        page += [f'**Contract.** {contract}', '', f'**Acceptance test.** `node plans/{card.name}/tests/chunk-{n}.mjs` (3 to 6 min). Syntax first: ' + ' && '.join(f'`timeout 20 node --check {f}`' for f in jsf) + '.']
        (card / f'chunk-{n}.md').write_text('\n'.join(page) + '\n')
        (card / 'tests' / f'chunk-{n}.mjs').write_text('\n'.join([f'// step {n}: {title}', "import { run, newTag } from './lib.mjs';", "import { hpBar } from './hud.mjs';",
            f'run({n}, {{ also: {json.dumps(also)} }}, async (t) => {{', check, '});', '']))
        chunks.append({'id': f'chunk-{n}', 'file': f'chunk-{n}.md', 'feature': 'screen', 'integration': False, 'title': title, 'touches': files, 'test': f'node plans/{card.name}/tests/chunk-{n}.mjs'})
    last = FIRST + len(INFO) - 1
    (card / 'chunks.json').write_text('[\n' + ',\n'.join(' ' + json.dumps(c) for c in chunks) + '\n]\n')
    (card / 'sprint.json').write_text(json.dumps({'round': 'CK161B', 'theme': 'screen', 'steps': list(range(FIRST, last + 1))}) + '\n')
    (card / '00-OVERVIEW.md').write_text(f'# Card CK-161B: the map fills the screen, the new HUD, the portraits, Rowan in battle (steps {FIRST}-{last})\n\n'
        'After card CK-161A the game is 320 x 240 with the old status strip under the map. The author chose (27 Nov) a map that fills the screen with a small HUD: '
        'two rows in two corners with small icons: a heart and the HP bar, a star with the level and the XP bar (top left); a pin and the place\'s name, a coin and the gold (top right); the whole 64 x 64 portrait in conversations; '
        'the character sheet with Rowan\'s portrait; Rowan\'s own sprite in battle. Every step gives the exact code. Change only what the step says.\n')
    print('card', card, 'steps', FIRST, '-', last)

def apply(page_md, build):
    """the green half: apply a page to a build from its own code blocks"""
    page, B = pathlib.Path(page_md).read_text(), pathlib.Path(build)
    for item in re.split(r'\n(?=\d+\. )', page):
        bl = re.findall(r'```\n(.*?)\n```', item, re.S)
        m = re.match(r'\d+\. Create `([^`]+)` with exactly this:', item)
        if m: (B / m.group(1)).write_text(bl[0] + '\n'); continue
        m = re.match(r'\d+\. In `index.html`, add `(<script src="js/[\w-]+\.js"></script>)`', item)
        if m: i = (B / 'index.html').read_text(); (B / 'index.html').write_text(i.replace('<script src="js/title.js"></script>', m.group(1) + '\n<script src="js/title.js"></script>', 1)); continue
        m = re.match(r'\d+\. At the \*\*end\*\* of `([^`]+)`, add exactly this:', item)
        if m: p = B / m.group(1); p.write_text(p.read_text() + '\n' + bl[0] + '\n'); continue
        m = re.match(r'\d+\. In `([^`]+)`, this( \(it is there twice: change both\))?:', item)
        if m:
            p = B / m.group(1); s = p.read_text()
            if bl[0] not in s: sys.exit(f'{m.group(1)}: not found: {bl[0][:80]}')
            p.write_text(s.replace(bl[0], bl[1], 2 if m.group(2) else 1))
    print('applied', page_md)

if sys.argv[1] == '--apply': apply(sys.argv[2], sys.argv[3])
else: pages(pathlib.Path(sys.argv[1]))
