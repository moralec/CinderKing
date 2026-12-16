import os, sys
sys.path.insert(0, '/home/moralec/Work/CinderKing/.claude/worktrees/fight-step2/art/machine')
from kie import generate
P = {
 'rat': ("Image 1 shows every pose of a giant brown rat drawn in pixel art; image 2 is its walking pose. Paint TWO figures of exactly this rat, side by side, "
         "both facing RIGHT, both exactly the same size: LEFT, a faithful copy of image 2's walking pose; RIGHT, the rat ON GUARD: crouched low and wide on all four legs, "
         "back arched and fur bristling, head low and forward, mouth open showing its teeth, tail lashing, ready to spring. As big as the walking rat, not curled up."),
 'wolf': ("Image 1 shows every pose of a grey wolf drawn in pixel art; image 2 is its walking pose. Paint TWO figures of exactly this wolf, side by side, "
          "both facing RIGHT, both exactly the same size: LEFT, a faithful copy of image 2's walking pose; RIGHT, the wolf OFF BALANCE after a missed lunge: "
          "all four paws on the ground, skidding and stumbling forward, front legs splayed, head turned down and away, body twisted, open and exposed. "
          "Natural wolf anatomy, never standing on its hind legs."),
}
f = sys.argv[1]
p = P[f] + (" Pixel art exactly in the style of image 1 (the same colours, dark outline, shading and proportions). "
            "Flat solid magenta (#FF00FF) background everywhere, no ground, no shadow, no text.")
r = generate(p, [f'{f}-strip.png', f'{f}-walk.png'], f'{f}-new.png', model='nano-banana-pro', aspect='16:9', resolution='2K')
print(f, 'ok', r.get('credits') if isinstance(r, dict) else r)
