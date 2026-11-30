# screenify.py (was to320.py) - card CK-161: a build's screen numbers -> SCREEN (js/screen.js), so 320x240 is one line. python3 to320.py <build>
import re, sys, pathlib
B = pathlib.Path(sys.argv[1]); J = B / 'js'
SW, SH, SM = (int(x) for x in (sys.argv[2:5] if len(sys.argv) > 4 else (320, 240, 192)))
SP = int(sys.argv[5]) if len(sys.argv) > 5 else SM
(J / 'screen.js').write_text(f"const SCREEN = {{ W: {SW}, H: {SH}, MAP: {SM}, PANEL: {SP} }};\n"
                             "// js/screen.js - card CK-161: the screen in one place. W x H the canvas; MAP the height of the map view (a status strip below it, when MAP < H); PANEL where the lower box of a full page or a battle starts\n")
idx = (B / 'index.html').read_text()
first = re.search(r'<script src="js/[^"]+"></script>', idx).group(0)
if 'js/screen.js' not in idx: (B / 'index.html').write_text(idx.replace(first, '<script src="js/screen.js"></script>\n' + first, 1))
W, H, M = 'SCREEN.W', 'SCREEN.H', 'SCREEN.MAP'
ALL = [(r'\b256\b', W), (r'\b192\b', H), (r'\b248\b', f'{W} - 8'), (r'\b244\b', f'{W} - 12')]
RULES = {
 'main.js': [(r'\b256\b', W), (r'\b192\b', H)],
 'scenes.js': [(r'setViewport\(0, 0, 256, 144\)', f'setViewport(0, 0, {W}, {M})')],
 'ui.js': [(r'fillRoundedRect\(4, 96, 248, 44', f'fillRoundedRect(4, {M} - 48, {W} - 8, 44'), (r'strokeRoundedRect\(4, 96, 248, 44', f'strokeRoundedRect(4, {M} - 48, {W} - 8, 44'),
           (r'fillTriangle\(240, 130, 234, 122, 246, 122\)', f'fillTriangle({W} - 16, {M} - 14, {W} - 22, {M} - 22, {W} - 10, {M} - 22)'),
           (r'rectangle\(128, 168, 256, 48', f'rectangle({W} / 2, {M} + 24, {W}, {H} - {M}')],
 'talkbox.js': [(r'BOTTOM: 140', f'BOTTOM: {M} - 4'), (r'\b232\b', f'{W} - 24')] + ALL,
 'statusbar.js': [(r'\[136, 166, 112, 8\]', f'[{W} - 120, {M} + 22, 112, 8]'), (r'\b180\b', f'{H} - 12'), (r'fillRect\(0, 144, 256, 1\)', f'fillRect(0, {M}, {W}, 1)')] + ALL,
 'data.js': [(r'up:\{x:28,y:153\}', f'up:{{x:28,y:{M}+9}}'), (r'down:\{x:28,y:183\}', f'down:{{x:28,y:{M}+39}}'), (r'left:\{x:13,y:168\}', f'left:{{x:13,y:{M}+24}}'),
             (r'right:\{x:43,y:168\}', f'right:{{x:43,y:{M}+24}}'), (r'a:\{x:236,y:160\}', f'a:{{x:{W}-20,y:{M}+16}}'), (r'b:\{x:212,y:176\}', f'b:{{x:{W}-44,y:{M}+32}}')],
 'menu.js': [(r'panel\(g, 4, 4, 164, 136\); panel\(g, 172, 4, 80, 80\)', f'panel(g, 4, 4, {W} - 92, {M} - 8); panel(g, {W} - 84, 4, 80, 80)'), (r'txt\(ui, 180, 12', f'txt(ui, {W} - 76, 12')],
 'menupage.js': [(r'\b136\b', f'{M} - 8')] + ALL, 'credits.js': [(r'\b136\b', f'{M} - 8')] + ALL,
 'menulook.js': [(r'\b146\b', f'{M} + 2'), (r'\b42\b', f'{H} - {M} - 6')] + ALL,
 'savepage.js': [(r'panel\(g, 4, 146, 248, 42\)', f'panel(g, 4, {M} + 2, {W} - 8, {H} - {M} - 6)')],
 'gearpage.js': [(r'\b136\b', f'{M} - 8'), (r'panel\(g, 4, 144, 248, 44\)', f'panel(g, 4, {M}, {W} - 8, {H} - {M} - 4)'), (r'\b128\b', f'{W} / 2'), (r'panel\(Menu.box.list\[0\], 172', f'panel(Menu.box.list[0], {W} - 84')] + ALL,
 'itemcard.js': [(r'panel\(g, 4, 144, 248, 44\)', f'panel(g, 4, {M}, {W} - 8, {H} - {M} - 4)'), (r'txt\(ui, 236', f'txt(ui, {W} - 20')] + ALL,
 'partysheet.js': [(r'\b184\b', f'{H} - 8'), (r'\b232\b', f'{W} - 24')] + ALL, 'journalpage.js': [(r'\b184\b', f'{H} - 8')] + ALL,
 'partypics.js': [(r'\b153\b', f'{M} + 9'), (r'one \? 168 : 160', f'one ? {M} + 24 : {M} + 16'), (r'sprite\(22, 160', f'sprite(22, {M} + 16'), (r'sprite\(22, 179', f'sprite(22, {M} + 35')] + ALL,
 'mapscreen.js': ALL, 'mapblurb.js': [(r'\b153\b', f'{M} + 9'), (r'\b236\b', f'{W} - 20')] + ALL,
 'itemslist.js': ALL, 'shoplist.js': [(r'sprite\(236', f'sprite({W} - 20')] + ALL, 'shopview.js': [(r'sprite\(236', f'sprite({W} - 20')] + ALL, 'shopprices.js': ALL,
 'cover.js': [(r'\b184\b', f'{H} - 8'), (r'\b188\b', f'{H} - 4'), (r'fillCircle\(240, 179', f'fillCircle({W} - 16, {H} - 13')] + ALL,
 'ending.js': [(r'\b128\b', f'{W} / 2'), (r'setWordWrapWidth\(240\)', f'setWordWrapWidth({W} - 16)')] + ALL,
 'prologue.js': [(r'fillCircle\(150, 180', f'fillCircle({W} / 2 + 22, {H} - 12')] + ALL,
 'battlebg.js': [(r'144 - top', f'{M} - top')] + ALL,
 'battleview.js': [(r'log: \[4, 142, 248, 48\]', f'log: [4, {M} - 2, {W} - 8, {H} - {M}]')] + ALL,
 'title.js': ALL, 'featveil.js': ALL, 'defeatveil.js': ALL, 'openfix.js': ALL, 'journalstrip.js': [],
 'nobuttons.js': [(r'c.y > 144', f'c.y > {M}')],
}
for f, rules in RULES.items():
    p = J / f
    if not p.exists(): continue
    out = []
    for line in p.read_text().split('\n'):
        if not line.lstrip().startswith('//'):
            for a, b in rules: line = re.sub(a, b, line)
        out.append(line)
    p.write_text('\n'.join(out))
print('ok')

M2 = {  # round 2: the strip's rows, the side menus, the battle screen
 'ui.js': [(r'txt\(ui, 12, 102|text\(12, 102', lambda m: m.group(0).replace('102', f'{M} - 42')), (r'width: 232', f'width: {W} - 24'), (r'dpadY = 168', f'dpadY = {M} + 24'), (r'text\(128, 168', f'text({W} / 2, {M} + 24')],
 'battlebox.js': [(r'\b102\b', f'{M} - 42')],
 'statusbar.js': [(r'txt\(ui, 8, 152', f'txt(ui, 8, {M} + 8'), (r'setPosition\(8, 166\)', f'setPosition(8, {M} + 22)')],
 'gearpage.js': [(r', 150\)', f', {M} + 6)'), (r', 162\)', f', {M} + 18)'), (r', 174\)', f', {M} + 30)'), (r'txt\(ui, 12, 150', f'txt(ui, 12, {M} + 6'), (r'txt\(ui, 12, 162', f'txt(ui, 12, {M} + 18'), (r'txt\(ui, 12, 174', f'txt(ui, 12, {M} + 30'), (r'k >= 4 \? 194', f'k >= 4 ? {W} - 62')],
 'pack.js': [(r'panel\(Menu.box.list\[0\], 172', f'panel(Menu.box.list[0], {W} - 84'), (r'txt\(ui, 128, 154', f'txt(ui, {W} / 2, {M} + 10')],
 'menulook.js': [(r'panel\(g, 172', f'panel(g, {W} - 84'), (r'txt\(ui, 12, 154', f'txt(ui, 12, {M} + 10'), (r'232', f'{W} - 24')],
 'pages.js': [(r'panel\(Menu.box.list\[0\], 172', f'panel(Menu.box.list[0], {W} - 84')],
 'savepage.js': [(r'txt\(ui, 12, 154', f'txt(ui, 12, {M} + 10'), (r'txt\(ui, 12, 170', f'txt(ui, 12, {M} + 26')],
 'rules.js': [(r'BTN.start = \{ x:128, y:183 \}', f'BTN.start = {{ x:{W}/2, y:{M}+39 }}')],
 'itemcard.js': [(r'150 \+ 12 \* k', f'{M} + 6 + 12 * k')],
 'prologue.js': [(r'text\(147, 177', f'text({W} / 2 + 19, {H} - 15'), (r'text\(160, 177', f'text({W} / 2 + 32, {H} - 15')],
 'cover.js': [(r'width: 214', f'width: {W} - 42'), (r'text\(237, 175', f'text({W} - 19, {H} - 17')],
 'saveversion.js': [(r'txt\(Title.box.scene, 208, 156', f'txt(Title.box.scene, {W} - 48, {M} + 12')],
 'battleview.js': [(r'me: \[64, 96, 108, 28\]', f'me: [{W} / 4, {M} - 48, 108, 28]'), (r'menu: \[176, 88, 76, 50\]', f'menu: [{W} - 80, {M} - 56, 76, 50]'),
   (r'fillEllipse\(212, 80', f'fillEllipse({W} - 44, 80 + ({H} - 192) / 2'), (r'fillEllipse\(28, 120', f'fillEllipse({W} / 8 - 4, {M} - 24'), (r'fillRect\(70, 113, 36, 4\)', f'fillRect({W} / 4 + 6, {M} - 31, 36, 4)'),
   (r'sprite\(212, 80', f'sprite({W} - 44, 80 + ({H} - 192) / 2'), (r'sprite\(28, 120', f'sprite({W} / 8 - 4, {M} - 24'), (r'txt\(ui, 70, 101', f'txt(ui, {W} / 4 + 6, {M} - 43'), (r'txt\(ui, 166, 111', f'txt(ui, {W} / 4 + 102, {M} - 33'),
   (r'text\(182, 94', f'text({W} - 74, {M} - 50'), (r'text\(12, 148', f'text(12, {M} + 4'), (r'Fit.rows\((.*), 29\)', lambda m: f'Fit.rows({m.group(1)}, Math.floor(({W} - 24) / 8))')],
}
for f, rules in M2.items():
    p = J / f
    if not p.exists(): continue
    out = []
    for line in p.read_text().split('\n'):
        if not line.lstrip().startswith('//'):
            for a, b in rules: line = re.sub(a, b, line)
        out.append(line)
    p.write_text('\n'.join(out))
print('ok2')
M3 = {  # round 3: the battle's shadows and HP fill, the title's text column, the 256x192 covers framed in the middle
 'battlebg.js': [(r'fillEllipse\(212, 80, 56, 8\)\.fillEllipse\(28, 120, 36, 8\)', f'fillEllipse({W} - 44, 80 + ({H} - 192) / 2, 56, 8).fillEllipse({W} / 8 - 4, {M} - 24, 36, 8)')],
 'battleview.js': [(r'fillRect\(70, 113, 36 \* hhp, 4\)', f'fillRect({W} / 4 + 6, {M} - 31, 36 * hhp, 4)')],
 'title.js': [(r'txt\(ui, 208, 40', f'txt(ui, (160 + {W}) / 2, 40'), (r'txt\(ui, 208, 104', f'txt(ui, (160 + {W}) / 2, 104')],
 'cover.js': [(r"image\(0, 0, 'cover-prologue'\)", f"image(({W} - 256) / 2, ({H} - 192) / 2, 'cover-prologue')"),
              (r'rectangle\(4, 4 \+ i \* 3, SCREEN.W - 8, 3', f'rectangle(({W} - 256) / 2 + 4, ({H} - 192) / 2 + 4 + i * 3, 248, 3'),
              (r'text\(14, 9,', f'text(({W} - 256) / 2 + 14, ({H} - 192) / 2 + 9,'), (r'text\(14, 21,', f'text(({W} - 256) / 2 + 14, ({H} - 192) / 2 + 21,')],
}
for f, rules in M3.items():
    p = J / f
    out = []
    for line in p.read_text().split('\n'):
        if not line.lstrip().startswith('//'):
            for a, b in rules: line = re.sub(a, b, line)
        out.append(line)
    p.write_text('\n'.join(out))
print('ok3')

for f, rules in {'battlefx.js': [(r'setX\(212\)', 'setX(SCREEN.W - 44)'), (r'setX\(28\)', 'setX(SCREEN.W / 8 - 4)')]}.items():
    p = J / f; s = p.read_text()
    for a, b in rules: s = re.sub(a, b, s)
    p.write_text(s)

# PANEL: the lower box of the full pages, the menus' line and the battle (the map's height is MAP)
for f in ['menu.js', 'menupage.js', 'menulook.js', 'credits.js', 'savepage.js', 'gearpage.js', 'itemcard.js', 'partypics.js', 'mapblurb.js', 'battleview.js', 'battlebg.js', 'battlebox.js', 'saveversion.js']:
    p = J / f
    if p.exists(): p.write_text(p.read_text().replace('SCREEN.MAP', 'SCREEN.PANEL'))
print('ok4')
