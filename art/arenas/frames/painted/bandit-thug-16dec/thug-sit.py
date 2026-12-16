import sys, os
sys.path.insert(0, '/home/moralec/Work/CinderKing/art/machine')
from paint_room import call
B = '/tmp/claude-1000/s/175909133383/scratchpad/bandit'
P = ("Pixel-art sprites for a top-down 16-bit RPG (three-quarter top-down view), in exactly the style of the first reference image (a walking sheet "
     "of a man from the same game: match its pixel size, outline and proportions). The second reference is this man's look: a big heavy-set bald "
     "thug with a thick dark beard, sleeveless studded leather jerkin, red cloth armband on his left arm, a mace. Paint, in one row of four equal "
     "cells: 1. the man SITTING on a short log, facing the viewer, forearms on his knees, the mace leaning against the log; 2. the same, his head "
     "turned a little, drinking from a cup; 3. a small campfire on a ring of stones, flames high; 4. the same campfire, flames lower and leaning. "
     "The man the same size as a standing man would be in the first reference when sitting. Flat solid magenta (#FF00FF) background, no grid lines, "
     "no shadows, no text.")
ok, rec = call(P, [B + '/sit/ref-orwyn.png', B + '/thug-face-ref.png'], 'google/gemini-3.1-flash-image', '21:9', B + '/sit/sit-raw.png')
print(ok, rec.get('cost'))
