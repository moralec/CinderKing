import sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
P = ("Image 1 shows four character portraits from a pixel-art game, for STYLE only (pixel size, outline, shading, framing: head and shoulders, "
     "square, facing the viewer at a slight angle, flat background). Image 2 is a sprite of a new man: a road bandit with a brown hood, unshaven, "
     "a dull green tunic, a leather jerkin and a red cloth rag knotted round his arm. Paint THREE square portraits of this same man side by side "
     "in one row, in exactly the style of image 1: 1. calm: a sly half-smile, sizing you up; 2. angry: teeth bared, scowling; 3. happy: laughing, "
     "won over. Hood up in all three, the same face. Flat solid magenta (#FF00FF) background, no borders, no text.")
r = generate(P, ['faces-ref-1612q.png', 'bandit-mapref-b-1612q.png'], 'bandit-faces.png', model='nano-banana-pro', aspect='3:1' if False else '21:9', resolution='2K')
print('ok', r.get('credits') if isinstance(r, dict) else r)
