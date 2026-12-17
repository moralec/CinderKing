import json, subprocess, sys
import os; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); FONT = '/home/moralec/Work/CinderKing/game/fonts/PressStart2P-Regular.ttf'
meta = json.load(open(f'{D}/dice.json'))
WAYS = {  # name: magick colour ops on the blue paint
 'blue': ['-modulate', '85,135,100'],
 'teal': ['-modulate', '105,120,75'],
 'oxblood': ['-modulate', '62,80,177'],
}
for way, ops in WAYS.items():
    for name in meta:
        subprocess.run(['magick', f'{D}/{name}.png', *ops, f'{D}/{name}-{way}.png'], check=True)
def numbered(name, way, n, out, gold='#f2c35a', edge='#120c24'):
    m = meta[name]; W = m['w']; cx, cy = m['face_c']; t = str(n)
    x = round(cx - (8 * len(t) - 1) / 2); y = round(cy - 3.5)
    a = ['magick', f'{D}/{name}-{way}.png', '-crop', f'{W}x{W}+{3 * W}+0', '+repage', '+antialias', '-font', FONT, '-pointsize', '8', '-gravity', 'northwest']
    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1), (1, -1), (-1, 1)):
        a += ['-fill', edge, '-annotate', f'+{x + dx}+{y + dy}', t]
    a += ['-fill', gold, '-annotate', f'+{x}+{y}', t, out]
    subprocess.run(a, check=True)
if __name__ == '__main__':
    rows = []
    for way in WAYS:
        tiles = []
        for name, n in (('d4', 4), ('d6', 6), ('d8', 8), ('d10', 10), ('d12', 12), ('d20', 20), ('d20', 7)):
            o = f'{D}/num-{way}-{name}-{n}.png'; numbered(name, way, n, o); tiles.append(o)
        subprocess.run(['magick', *tiles, '+append', f'{D}/row-{way}.png'], check=True); rows.append(f'{D}/row-{way}.png')
    subprocess.run(['magick', *rows, '-append', '-background', '#2f4a32', '-alpha', 'remove', '-alpha', 'off', f'{D}/numbered.png'], check=True)
