#!/bin/bash
cd "$HOME/Work/CinderKing/art/characters"
for d in rowan/s3 rowan/s4 rowan/outfits/*/; do d=${d%/}; rm -rf $d/frames $d/tmp $d/*.gif; echo "== $d"; timeout 900 python3 charsheet.py --cut $d/spec.json $d 2>&1 | tail -1; done
