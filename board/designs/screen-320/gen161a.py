# gen161a.py - card CK-161A (the screen in one place, then 320 x 240): step pages and tests from a base build and screenify.py.
#   python3 gen161a.py <base build> <card dir>
# The pages give the exact lines (old -> new) of each file, made by screenify.py on a copy of the base build at 256 x 192 (no visible
# change); the last step flips js/screen.js to 320 x 240. Each step's test checks its lines and runs the suite tests of that screen.
import difflib, json, pathlib, shutil, subprocess, sys, tempfile

BASE, CARD = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
HERE = pathlib.Path(__file__).parent
FOLDER, FIRST = CARD.name, 384
LIB = pathlib.Path.home() / 'Work/CinderKing/sprints/cards/ck148a-orwyn-v2/tests/lib.mjs'

STEPS = [  # (files, title, what it is on screen, suite tests that must not get worse)
 (['js/screen.js', 'index.html', 'js/main.js', 'js/scenes.js'], 'js/screen.js: the screen size in one place; the canvas and the map camera read it', 'the canvas and the map view', ['engine.drawn', 'ui.intro']),
 (['js/ui.js', 'js/battlebox.js'], 'js/ui.js: the message box, its arrow and the strip read SCREEN', 'the message box (one page of text) and the dark strip under the map', ['story.pages.fit', 'ui.battle.narration']),
 (['js/data.js', 'js/rules.js', 'js/nobuttons.js'], 'js/data.js: the touch buttons\' places read SCREEN', 'the touch buttons (hidden on the map)', ['ui.status.nobuttons']),
 (['js/statusbar.js'], 'js/statusbar.js: the status strip reads SCREEN', 'the status strip: place, HP, level, gold', ['ui.status.values', 'ui.status.zone']),
 (['js/talkbox.js'], 'js/talkbox.js: the conversation box reads SCREEN', 'the conversation box with the face and the replies', ['ui.layout.talk', 'story.pages.fit']),
 (['js/menu.js', 'js/menupage.js', 'js/menulook.js', 'js/pages.js', 'js/pack.js'], 'the Start menu and its side panels read SCREEN', 'the Start menu, its list on the right and the line under it', ['ui.menu.pages', 'ui.items.hint']),
 (['js/partysheet.js', 'js/partypics.js'], 'js/partysheet.js: the character sheet reads SCREEN', 'the character sheet (Party)', ['ui.menu.pages']),
 (['js/gearpage.js'], 'js/gearpage.js: the Gear page reads SCREEN', 'the Gear page', ['ui.items.equip', 'ui.items.worn']),
 (['js/itemslist.js', 'js/itemcard.js'], 'js/itemslist.js, js/itemcard.js: the Items page and an item\'s card read SCREEN', 'the Items list and the card of one item', ['ui.items.list', 'ui.items.sections']),
 (['js/journalpage.js', 'js/savepage.js', 'js/credits.js', 'js/saveversion.js'], 'the Journal, Save and Credits pages read SCREEN', 'the Journal, the Save page and the Credits', ['ui.layout.quest', 'ui.title.continue']),
 (['js/shoplist.js', 'js/shopview.js', 'js/shopprices.js'], 'the shop pages read SCREEN', 'a shop: its list, the item, the prices', ['ui.shop.buy', 'ui.layout.shops']),
 (['js/mapscreen.js', 'js/mapblurb.js'], 'js/mapscreen.js, js/mapblurb.js: the Map page reads SCREEN', 'the Map page and the line about a place', ['ui.menu.pages']),
 (['js/battleview.js', 'js/battlefx.js'], 'js/battleview.js, js/battlefx.js: the battle screen\'s boxes, pictures and texts read SCREEN', 'the battle screen: the foe, Rowan, the commands and the log', ['ui.layout.battle', 'ui.battle.menu']),
 (['js/battlebg.js'], 'js/battlebg.js: the land behind a fight reads SCREEN', 'the land behind a fight (sky, hills, ground, shadows)', ['ui.battle.backdrop']),
 (['js/title.js', 'js/cover.js'], 'js/title.js, js/cover.js: the title and the chapter covers read SCREEN', 'the title screen and a chapter cover', ['ui.title.new', 'ui.title.animated']),
 (['js/prologue.js', 'js/ending.js', 'js/defeatveil.js', 'js/openfix.js'], 'the opening, the ending and the dark veils read SCREEN', 'the opening (the chronicle), the ending and the dark veils', ['ui.intro', 'story.ending.card']),
]
FLIP_SUITE = ['ui.layout.talk', 'ui.layout.battle', 'ui.menu.pages', 'ui.status.values']

def lines(p): return p.read_text().split('\n') if p.exists() else None

def changes(old, new):
    """the replaced lines of a file: [(old line, new line)] (screenify changes lines one for one)"""
    out, sm = [], difflib.SequenceMatcher(None, old, new, False)
    for op, a0, a1, b0, b1 in sm.get_opcodes():
        if op == 'equal': continue
        if op != 'replace' or a1 - a0 != b1 - b0: raise SystemExit(f'not a one-for-one change: {op} {old[a0:a1]} -> {new[b0:b1]}')
        out += list(zip(old[a0:a1], new[b0:b1]))
    return out

def main():
    tmp = pathlib.Path(tempfile.mkdtemp()); ref = tmp / 'ref'
    shutil.copytree(BASE, ref, ignore=shutil.ignore_patterns('node_modules', 'plans', '__pycache__'))
    subprocess.check_call([sys.executable, str(HERE / 'screenify.py'), str(ref), '256', '192', '144'], stdout=subprocess.DEVNULL)
    if CARD.exists(): shutil.rmtree(CARD)
    (CARD / 'tests').mkdir(parents=True); shutil.copy(LIB, CARD / 'tests' / 'lib.mjs')
    touched = {f for fs, *_ in STEPS for f in fs}
    left = [p.relative_to(ref).as_posix() for p in (ref / 'js').glob('*.js') if lines(p) != lines(BASE / p.relative_to(ref)) and p.relative_to(ref).as_posix() not in touched]
    if left: raise SystemExit(f'files screenify changed that no step covers: {left}')
    chunks, n = [], FIRST
    for files, title, what, also in STEPS:
        checks = []
        page = [f'# Step {n}: {title}', '', 'Feature: **screen** (code)', '',
                        '**The change.** The game is moving to a 320 x 240 screen (card CK-161). First every number that says how big the screen is moves into one place, '
                        '`js/screen.js` (`SCREEN = { W, H, MAP, PANEL }`: width, height, the height of the map view above the status strip, and where the lower box of a full page or a battle starts). This step makes '
                        f'the lines of {what} read `SCREEN` instead of fixed numbers. **Nothing on screen changes now**: at 256 x 192 every expression gives the number it replaces '
                        '(256 = `SCREEN.W`, 192 = `SCREEN.H`, 144 = `SCREEN.MAP` or `SCREEN.PANEL`, 248 = `SCREEN.W - 8`, and so on). The last step of the card makes the screen bigger.', '',
                        f'**Files.** {", ".join("`" + f + "`" for f in files)} only.', '']
        if 'js/screen.js' in files:
            page += ['**Do.**', '', '1. Create `js/screen.js` with exactly these two lines:', '', '```', *lines(ref / 'js/screen.js')[:2], '```', '',
                     '2. In `index.html`, add `<script src="js/screen.js"></script>` as the **first** script tag (on its own line, just before the tag that is first now): every other script reads `SCREEN`.', '',
                     '3. Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation):', '']
            checks.append({'file': 'js/screen.js', 'has': [lines(ref / 'js/screen.js')[0].strip()], 'not': []})
            files_c = [f for f in files if f.endswith('.js') and f != 'js/screen.js']
        else:
            page += ['**Do.** Change these lines (find each line exactly as shown, replace it with the line under it; keep the indentation; change nothing else):', '']
            files_c = files
        for f in files_c:
            ch = changes(lines(BASE / f), lines(ref / f))
            if not ch: continue
            page += [f'In `{f}` ({len(ch)} line{"s" if len(ch) > 1 else ""}):', '']
            for k, (a, b) in enumerate(ch, 1):
                page += [f'{k}. this line', '', '```', a, '```', '', '   becomes', '', '```', b, '```', '']
            checks.append({'file': f, 'has': [b.strip() for a, b in ch], 'not': [a.strip() for a, b in ch if a.strip() not in {y.strip() for x, y in ch}]})
        jsf = [f for f in files if f.endswith('.js')]
        page += ['**Contract.** The game looks and plays exactly as before. `SCREEN` is `{ W: 256, H: 192, MAP: 144, PANEL: 144 }`. The changed lines are the ones above, word for word '
                 '(spaces at the start of a line may differ).', '',
                 f'**Acceptance test.** `node plans/{FOLDER}/tests/chunk-{n}.mjs` (3 to 6 min). Syntax first: ' + ' && '.join(f'`timeout 20 node --check {f}`' for f in jsf) + '.']
        (CARD / f'chunk-{n}.md').write_text('\n'.join(page) + '\n')
        test = [f'// step {n}: {title}', "import { run, file } from './lib.mjs';", f'const CHECKS = {json.dumps(checks)};',
                f'run({n}, {{ also: {json.dumps(also)} }}, async (t) => {{',
                '  const sq = (s) => s.replace(/\\s+/g, " ").trim();',
                '  for (const c of CHECKS) { const src = file(c.file); t.must(src != null, `${c.file} is missing`); const have = src.split("\\n").map(sq);',
                '    for (const l of c.has) t.must(have.includes(sq(l)), `${c.file} must have the line: ${l}`);',
                '    for (const l of c.not) t.must(!have.includes(sq(l)), `${c.file} still has the old line: ${l}`); }',
                *(["  const tg = [...(file('index.html') || '').matchAll(/<script src=\"js\\/([\\w-]+)\\.js\">/g)].map((m) => m[1]);",
                   "  t.must(tg[0] === 'screen' && tg.filter((x) => x === 'screen').length === 1, `index.html: js/screen.js must be the first script tag, once (the first is js/${tg[0]}.js)`);"] if 'index.html' in files else []),
                '  await t.play();',
                "  const S = await t.ev('typeof SCREEN === \"object\" ? SCREEN : null');",
                "  t.must(S && S.W === 256 && S.H === 192 && S.MAP === 144 && S.PANEL === 144, `SCREEN must be { W: 256, H: 192, MAP: 144, PANEL: 144 } for now (it is ${JSON.stringify(S)})`);",
                "  const g = await t.ev('[window.game.scale.width, window.game.scale.height]'); t.must(g[0] === 256 && g[1] === 192, `the canvas must still be 256 x 192 (it is ${g.join(\" x \")})`);",
                '});', '']
        (CARD / 'tests' / f'chunk-{n}.mjs').write_text('\n'.join(test))
        chunks.append({'id': f'chunk-{n}', 'file': f'chunk-{n}.md', 'feature': 'screen', 'integration': False, 'title': title, 'touches': files,
                       'test': f'node plans/{FOLDER}/tests/chunk-{n}.mjs'})
        n += 1
    # the flip
    page = [f'# Step {n}: js/screen.js: the screen becomes 320 x 240', '', 'Feature: **screen** (code)', '',
            '**The change.** Steps ' f'{FIRST}-{n - 1} made every screen read `SCREEN`. Now the screen grows: 320 x 240 (exactly twice on the handheld\'s 640 x 480), '
            'the map view 320 x 192 (20 x 12 tiles) above the status strip, the lower boxes of the pages and the battle from y 192. The boxes, menus and pages follow by themselves.', '',
            '**File.** `js/screen.js` only.', '', '**Do.** In `js/screen.js` this line', '', '```', 'const SCREEN = { W: 256, H: 192, MAP: 144, PANEL: 144 };', '```', '', 'becomes', '', '```',
            'const SCREEN = { W: 320, H: 240, MAP: 192, PANEL: 192 };', '```', '',
            '**Contract.** The canvas is 320 x 240. A conversation row holds up to 37 letters (Orwyn\'s "How are you getting on, lad?" on one line). On the map, '
            'in the Start menu and in a battle no text runs off the screen.', '',
            f'**Acceptance test.** `node plans/{FOLDER}/tests/chunk-{n}.mjs` (4 to 8 min). Syntax first: `timeout 20 node --check js/screen.js`.']
    (CARD / f'chunk-{n}.md').write_text('\n'.join(page) + '\n')
    (CARD / 'tests' / f'chunk-{n}.mjs').write_text('\n'.join([
        f'// step {n}: js/screen.js: the screen becomes 320 x 240', "import { run } from './lib.mjs';",
        f'run({n}, {{ also: {json.dumps(FLIP_SUITE)} }}, async (t) => {{',
        '  await t.play(); await t.ev("window.__game.actions.setEncounters(false)"); await t.ev("T.shut()");',
        "  const g = await t.ev('[window.game.scale.width, window.game.scale.height, SCREEN.MAP, SCREEN.PANEL]'); t.must(g[0] === 320 && g[1] === 240 && g[2] === 192 && g[3] === 192, `the canvas must be 320 x 240 with the map 192 high (it is ${g.join(\" / \")})`);",
        "  let off = await t.ev('T.offscreen()'); t.must(!off.length, `on the map texts run off the screen: ${off.join(\"; \")}`);",
        "  const i = await t.ev(`DB.world.quests.side.findIndex(q => q.id === 'lost-things')`); t.must(i >= 0, 'set-up: no lost-things quest');",
        "  const st = await t.ev(`T.standBy(T.quest('side', ${i}).steps[0].at)`); await t.arrow(st.dir, 150); await t.A(400);",
        "  for (let k = 0; k < 8 && !(await t.ev('typeof Talk === \"object\" && Talk.choosing()')); k++) await t.A(300);",
        "  const rows = await t.ev('T.lines()'); t.must(rows.some((r) => /How are you getting on, lad\\?/.test(r)), `Orwyn's question must fit on one row (rows: ${JSON.stringify(rows.slice(0, 6))})`);",
        "  off = await t.ev('T.offscreen()'); t.must(!off.length, `in the conversation texts run off the screen: ${off.join(\"; \")}`);",
        "  await t.ev('T.shut()'); await t.START(400); off = await t.ev('T.offscreen()'); t.must(!off.length, `in the Start menu texts run off the screen: ${off.join(\"; \")}`);",
        '});', '']))
    chunks.append({'id': f'chunk-{n}', 'file': f'chunk-{n}.md', 'feature': 'screen', 'integration': False, 'title': 'js/screen.js: the screen becomes 320 x 240',
                   'touches': ['js/screen.js'], 'test': f'node plans/{FOLDER}/tests/chunk-{n}.mjs'})
    (CARD / 'chunks.json').write_text('[\n' + ',\n'.join(' ' + json.dumps(c) for c in chunks) + '\n]\n')
    (CARD / 'sprint.json').write_text(json.dumps({'round': 'CK161A', 'theme': 'screen', 'steps': list(range(FIRST, n + 1))}) + '\n')
    (CARD / '00-OVERVIEW.md').write_text(
        f'# Card CK-161A: the screen in one place, then 320 x 240 (steps {FIRST}-{n})\n\n'
        'The author approved a 320 x 240 screen (27 Nov): twice the handheld\'s 640 x 480, four times on a 1080p PC screen. Steps '
        f'{FIRST}-{n - 1} move every number that says how big the screen is into `js/screen.js` (`SCREEN`), one screen at a time, with **no visible change**. '
        f'Step {n} changes that one line to 320 x 240. Card CK-161B then makes the map fill the screen with the new HUD.\n\n'
        'Every step gives the exact lines to change. Change only those lines.\n')
    print('card', CARD, 'steps', FIRST, '-', n)

main()
