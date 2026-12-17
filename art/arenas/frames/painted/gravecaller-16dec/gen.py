import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
out = sys.argv[1] if len(sys.argv) > 1 else 'gc-new.png'
p = ("Image 1 shows poses of a small necromancer drawn in pixel art; image 2 is its standing pose, enlarged. Paint THREE figures of exactly this necromancer in one row, "
     "left to right, well apart, all facing RIGHT, all exactly the same size and scale, feet on the same ground line: "
     "LEFT, a faithful copy of image 2's standing pose; "
     "MIDDLE, ON GUARD: braced, feet apart, body leaning back slightly, one hand raised in front of him palm out holding up a small crisp green magic ward "
     "(a small flat pixel-art green rune circle, hard-edged, no soft glow, no blur, about the size of his head); "
     "RIGHT, SPENT after casting: hunched over, stumbling a little forward, one hand drooping low and empty, head bowed, exhausted and exposed, no magic. "
     "It is the SAME character in all three: a black hooded robe with dark red trim, a pale gaunt face in the hood, thin pale hands; not a ghoul, not bald, no brown or olive clothes. "
     "Pixel art exactly in the style of image 1 (same colours, dark outline, shading and level of detail). Only this figure, no other creature. "
     "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no borders, no text.")
r = generate(p, ['ref-strip.png', 'ref-pose0.png'], out, model='nano-banana-pro', aspect='16:9', resolution='2K')
print('ok', r)
