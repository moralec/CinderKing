import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
which = sys.argv[1]
LOOK = ("a road bandit of a grim medieval fantasy land: a lean, unshaven man in his thirties, a patched brown hooded cloak over a dull green tunic and a "
        "leather jerkin, dark trousers, worn boots, a hard RED cloth rag knotted round his left upper arm as an armband, a curved scimitar")
if which == 'arena':
    P = ("Image 1 shows the hero of a pixel-art game in several fighting poses, for the STYLE only (the outline, the shading, the proportions, the level of "
         "pixel detail, the size of the figure). Do not draw this hero. Paint NINE poses of a different man, " + LOOK + ", in a 3x3 grid of equal boxes "
         "(left to right, top to bottom), one man centred in each box, every pose facing RIGHT, all exactly the same size and scale, feet on the same ground line: "
         "1-4. a walk cycle, four clearly different steps, scimitar held low in his right hand; "
         "5. the wind-up: weight back, scimitar raised high behind his shoulder, ready to cut, teeth bared; "
         "6. the strike: lunging forward, front knee bent, the scimitar cutting down and forward at full stretch; "
         "7. hurt: knocked back, head jerked away, free hand up, still on his feet; "
         "8. ON GUARD: feet planted wide, side-on, scimitar held up before him across his body, wary; "
         "9. off balance after a missed cut: stumbling forward past his mark, the scimitar dragged low, exposed. "
         "The same man, clothes and red armband in every pose. Flat solid magenta (#FF00FF) background everywhere, no box lines, no ground, no shadow, no text.")
    r = generate(P, ['bandit-arenaref-1612q.png'], 'bandit-arena.png', model='nano-banana-pro', aspect='1:1', resolution='2K')
else:
    P = ("Image 1 is a walking sprite sheet of the hero of a pixel-art game seen from above at three-quarters: ten frames in one row (standing and walking, "
         "facing down, left, right and up). Paint the SAME sheet, in exactly the same layout, frame order, size and pixel style, for a different man, " + LOOK +
         " (the scimitar sheathed at his hip, the hood up). The same man and red armband in every frame. "
         "Flat solid magenta (#FF00FF) background, no grid lines, no shadow, no text.")
    r = generate(P, ['bandit-mapref-1612q.png'], 'bandit-map.png', model='nano-banana-pro', aspect='21:9', resolution='2K')
print(which, 'ok', r.get('credits') if isinstance(r, dict) else r)
