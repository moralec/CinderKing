# Fight step 2: a foe's key poses painted from its puppet (the author, 15 Dec: "seems we are overengineering this"; "try two versions,
# one with about 10 poses and one with about 20 ... we just need to extend"). As the classic fighting games: few strong poses, the game
# holds them (the tell, the opening), no painted in-betweens. The puppet's poses (tools/arena/puppet.py) go four to a picture in a 2x2
# grid; the model paints the grid back; each box is cut and shrunk by one fixed scale. A bad picture is painted again, not patched.
# Run: python3 paint.py <foe> <set: 10|20> <look png> <out dir>   (nano-banana-pro via kie.ai, ~$0.09 a picture)
import os, sys, json
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(f'{HERE}/../../..')
sys.path.insert(0, os.path.expanduser('~/Work/CinderKing/art/machine')); sys.path.insert(0, f'{ROOT}/tools/arena')
import keyer, puppet
from pix import load, save, opaque_box
from kie import generate

PX_PER_M = 23.3                     # the game's pixels per metre (the Warden, about 2 m, is 46 px tall); the puppet draws 125 px a metre
DESC = {'gate-warden': 'a tall animated suit of grey plate armour with a horned helm and a tattered grey cloak, empty inside, '
                       'holding a heavy greatsword in both gauntlets'}

def poses(foe, size):
    """The key poses, as (action, puppet pose): taken from the action's own keys; the stance's breath and the walk's steps picked."""
    A = {'gate-warden': puppet.WARDEN}[foe]; K = {a: A[a][2] for a in A}
    if size == 10:
        pick = {'stance': [0], 'walk': [0, 4], 'guard': [2], 'windup': [1, 2], 'strike': [1, 3], 'spent': [0], 'hurt': [1]}
    else:
        pick = {'stance': [0, 1], 'walk': [0, 1, 2, 4, 5, 6], 'guard': [1, 2], 'windup': [1, 2], 'strike': [1, 2, 3], 'spent': [0, 2, 3], 'hurt': [1, 2]}
    return [(a, i, K[a][i]) for a in pick for i in pick[a]]

def main(foe, size, look, out):
    size = int(size); os.makedirs(f'{out}/game', exist_ok=True)
    P = poses(foe, size); index = []
    for c in range(0, len(P), 4):
        chunk = P[c:c + 4]
        frames = [puppet.draw_frame(puppet.grounded(puppet.pose_biped(p), p)) for _, _, p in chunk]
        fw, fh = frames[0].size
        guide = Image.new('RGB', (2 * fw, 2 * fh), 'white')
        for i, f in enumerate(frames): guide.paste(f, (i % 2 * fw, i // 2 * fh))
        g = f'{out}/guide-{c // 4}.png'; guide.save(g)
        empty = '' if len(chunk) == 4 else f' Boxes {len(chunk) + 1} to 4 hold no puppet: leave them empty magenta.'
        prompt = ("Image 1 is a 2x2 grid of boxes (read left to right, top to bottom), each holding a simple grey puppet in one pose. "
                  "The puppet is only a pose guide: rods for limbs (the darker ones are the far arm and far leg), a round head, a light bar "
                  f"for the sword. Image 2 is the real character: {DESC[foe]}. Paint the SAME 2x2 grid: in each box the character of image 2 "
                  "at the same place and size as the puppet, in EXACTLY its pose: the lean, which foot is forward, the knees, the arms, "
                  "the sword's angle. Pixel art in the style of image 2, facing right, the sword whole in its hands." + empty +
                  " Flat solid magenta (#FF00FF) background everywhere, no box lines, no ground, no shadow, no text, no puppet left.")
        pic = f'{out}/painted-{c // 4}.png'
        if not os.path.exists(pic):
            generate(prompt, [g, look], pic, model='nano-banana-pro', aspect='1:1', resolution='2K')
        im = Image.open(pic).convert('RGB'); cw, ch = im.width / 2, im.height / 2
        s = PX_PER_M / 125 * fw / cw
        for i, (a, k, _) in enumerate(chunk):
            box = im.crop((round(i % 2 * cw), round(i // 2 * ch), round((i % 2 + 1) * cw), round((i // 2 + 1) * ch)))
            box.save(f'{out}/cell.png'); keyed = keyer.key(load(f'{out}/cell.png')); b = opaque_box(keyed)
            f = f'{out}/game/{foe}-{a}-{k}.png'
            save(keyer.pixelate(keyed, max(1, round((b[2] - b[0] + 1) * s)), max(1, round((b[3] - b[1] + 1) * s)), fit=False), f)
            index.append({'action': a, 'key': k, 'file': f})
    json.dump(index, open(f'{out}/poses.json', 'w'), indent=1)
    print(foe, size, len(P), 'poses in', (len(P) + 3) // 4, 'pictures')

if __name__ == '__main__':
    main(*sys.argv[1:5])
