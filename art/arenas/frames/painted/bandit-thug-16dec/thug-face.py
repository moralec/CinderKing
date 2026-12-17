import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
P = ("Image 1 shows four character portraits from a pixel-art game, for STYLE only (pixel size, outline, shading, framing: head and shoulders, "
     "square, facing the viewer at a slight angle, flat background). Image 2 is the head of a new man: a big heavy-set bald hired thug with a thick "
     "dark beard and a broken nose, a sleeveless studded leather jerkin over a dirty undyed shirt, a red cloth rag knotted round his left upper arm. "
     "Paint ONE square portrait of this man in exactly the style of image 1: furious, shouting, teeth bared, brows down, a vein on his bald head. "
     "Flat solid magenta (#FF00FF) background, no border, no text.")
r = generate(P, ['faces-ref-1612q.png', 'thug-face-ref-1612r.png'], 'thug-face.png', model='nano-banana-pro', aspect='1:1', resolution='1K')
print('ok', r.get('credits') if isinstance(r, dict) else r)
