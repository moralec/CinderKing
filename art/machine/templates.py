"""templates.py: a building's block drawing from a standard template (author, 27 Nov: "A standard template for a one, two, three story
thing could work best"; "scale them up with a standard door size"). The template fixes what must be the same on every building: the
door (12 x 24 px, two-thirds of Rowan), the height of a storey, where the storey lines fall, the doorstep. A painter (restyle.py: Gemini
with a reference piece of the set, then pixelated) fills in the details on top, keeping the layout, so every house in the game shares one
scale whatever its width or number of storeys.

    python3 templates.py <out.png> <storeys 1-3> <width in tiles> [roof: thatch | slate] [door: centre | left | right] [extras,comma,list]

Sizes (px): door 12 x 24; ground storey 36 high (door + 12), an upper storey 30; a window 14 x 12 on the ground, 12 x 12 above, one per
bay of 3 tiles; roof height 0.4 x width (thatch, at least 30) or 0.32 x width (slate, at least 24); a dormer in a thatch roof per bay above
the first storey; a 20 x 8 doorstep; a chimney at the right. Colours are flat placeholders (the painter replaces them).
"""
import subprocess, sys

DOOR_W, DOOR_H, GROUND, UPPER, STEP = 12, 24, 36, 30, 8


def blockout(out, storeys, tiles, roof='thatch', door='centre', extras=()):
    """extras (the variations, author 27 Nov: "slight iterations of the vector and the prompt"): 'double-door' (an inn's 18 x 24 door, same
    height), 'shopfront' (a wide shop window beside the door), 'sign' (a hanging sign by the door), 'porch' (a little roof over the door),
    'chimney-left', 'two-chimneys', 'no-dormers'."""
    W = tiles * 16; wall_w = W - 8; x0 = 4
    roof_h = max(30, round(0.4 * W)) if roof == 'thatch' else max(24, round(0.32 * W))
    walls = GROUND + UPPER * (storeys - 1)
    H = roof_h + walls + STEP + 4
    top = 2 + roof_h; base = top + walls                       # the wall's top and bottom rows
    roof_c, roof_l = ('#c89048', '#d8a858') if roof == 'thatch' else ('#5a6470', '#6e7884')
    d = []
    # roof: an overhanging hip over the wall, a lighter ridge
    d += [f'fill {roof_c}', f'polygon {x0 - 2},{top + 2} {x0 + 10},2 {x0 + wall_w - 10},2 {x0 + wall_w + 2},{top + 2}']
    d += [f'fill {roof_l}', f'polygon {x0 + 20},2 {x0 + 26},{-4 + 2} {x0 + wall_w - 26},{-4 + 2} {x0 + wall_w - 20},2']
    chims = [x0 + 14] if 'chimney-left' in extras else [x0 + wall_w - 22]
    if 'two-chimneys' in extras: chims = [x0 + 14, x0 + wall_w - 22]
    for cxm in chims: d += ['fill #7a7068', f'rectangle {cxm},0 {cxm + 8},{top // 2}']                                  # chimneys
    # walls and the storey lines (a darker band where a floor meets the next)
    d += ['fill #d8c8a0', f'rectangle {x0},{top} {x0 + wall_w - 1},{base - 1}']
    for k in range(1, storeys):
        y = base - GROUND - UPPER * (k - 1)
        d += ['fill #a89878', f'rectangle {x0},{y - 1} {x0 + wall_w - 1},{y}']
    d += ['fill #b8a880', f'rectangle {x0},{base - 3} {x0 + wall_w - 1},{base - 1}']                                # plinth
    # the door
    dw = 18 if 'double-door' in extras else DOOR_W
    dx = {'centre': x0 + wall_w // 2 - dw // 2, 'left': x0 + 10, 'right': x0 + wall_w - 10 - dw}[door]
    d += ['fill #5a3a22', f'rectangle {dx},{base - DOOR_H} {dx + dw - 1},{base - 1}']
    if 'porch' in extras: d += ['fill #a87838', f'polygon {dx - 6},{base - DOOR_H - 1} {dx + dw // 2},{base - DOOR_H - 9} {dx + dw + 5},{base - DOOR_H - 1}']
    if 'sign' in extras: d += ['fill #3a3028', f'rectangle {dx + dw + 3},{base - DOOR_H - 4} {dx + dw + 12},{base - DOOR_H - 3}', 'fill #b88838', f'rectangle {dx + dw + 5},{base - DOOR_H - 2} {dx + dw + 13},{base - DOOR_H + 7}']
    if 'shopfront' in extras: d += ['fill #3a4a68', f'rectangle {dx + dw + 6},{base - 20} {min(x0 + wall_w - 6, dx + dw + 34)},{base - 6}', 'fill #8a6a3a', f'rectangle {dx + dw + 6},{base - 6} {min(x0 + wall_w - 6, dx + dw + 34)},{base - 4}']
    d += ['fill #c8b898', f'rectangle {dx - 4},{base} {dx + DOOR_W + 3},{base + STEP - 1}']                          # doorstep
    # windows: one per 3-tile bay, the door's bay skipped on the ground floor
    bays = max(2, round(tiles / 3) * 1 + (1 if tiles >= 7 else 0)); bw = wall_w / bays
    for k in range(storeys):
        wy = base - 24 if k == 0 else base - GROUND - UPPER * (k - 1) - 22
        ww, wh = (14, 12) if k == 0 else (12, 12)
        for b in range(bays):
            cx = round(x0 + bw * (b + 0.5))
            if k == 0 and (abs(cx - (dx + dw / 2)) < dw + 6 or ('shopfront' in extras and dx + dw < cx < dx + dw + 44)): continue
            d += ['fill #3a4a68', f'rectangle {cx - ww // 2},{wy} {cx + ww // 2 - 1},{wy + wh - 1}']
    if roof == 'thatch':                                                                                              # dormers
        for b in range(bays):
            cx = round(x0 + bw * (b + 0.5))
            if 'no-dormers' in extras or (abs(cx - (dx + dw / 2)) < 8 and bays > 2): continue
            d += ['fill #3a4a68', f'rectangle {cx - 5},{top - 16} {cx + 4},{top - 7}']
    cmd = ['magick', '-size', f'{W}x{H}', 'xc:#ff00ff']
    for i in range(0, len(d), 2): cmd += ['-fill', d[i].split(' ', 1)[1], '-draw', d[i + 1]]
    subprocess.run(cmd + [out], check=True)
    return W, H, (dx, base - DOOR_H, dw, DOOR_H)


if __name__ == '__main__':
    a = sys.argv[1:]
    print(blockout(a[0], int(a[1]), int(a[2]), a[3] if len(a) > 3 else 'thatch', a[4] if len(a) > 4 else 'centre', a[5].split(',') if len(a) > 5 else ()))
