import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
LOOK = ("a hired thug of a grim medieval fantasy land: a big, heavy-set, bald man with a thick dark beard and a broken nose, broad shoulders, "
        "a sleeveless studded leather jerkin over a dirty undyed shirt, brown trousers, heavy boots, a hard RED cloth rag knotted round his left upper arm, "
        "an iron-headed MACE in his right hand. Clearly bigger and heavier than a lean hooded bandit, but the same height range as a man")
P = ("Image 1 shows the hero of a pixel-art game in several fighting poses, for the STYLE only (the outline, the shading, the proportions, the level of "
     "pixel detail, the size of the figure). Image 2 shows a bandit from the same game: match his size, colours and pixel style. Do not draw either of them. "
     "Paint NINE poses of a different man, " + LOOK + ", in a 3x3 grid of equal boxes (left to right, top to bottom), one man centred in each box, every pose "
     "facing RIGHT, all exactly the same size and scale, feet on the same ground line: "
     "1-4. a heavy walk cycle, four clearly different steps, mace held low in his right hand; "
     "5. the wind-up: weight back, mace raised high over his shoulder with both hands, snarling; "
     "6. the strike: stepping forward, the mace smashing down and forward at full stretch; "
     "7. hurt: knocked back, head jerked away, free hand up, still on his feet; "
     "8. ON GUARD: feet planted wide, side-on, mace held up across his body, wary; "
     "9. off balance after a missed blow: stumbling forward past his mark, the mace dragged low, exposed. "
     "The same man, clothes and red armband in every pose. Flat solid magenta (#FF00FF) background everywhere, no box lines, no ground, no shadow, no text.")
r = generate(P, ['bandit-arenaref-1612q.png', 'bandit-strip-ref-1612q.png'], 'thug-arena.png', model='nano-banana-pro', aspect='1:1', resolution='2K')
print('ok', r.get('credits') if isinstance(r, dict) else r)
