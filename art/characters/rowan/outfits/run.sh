#!/bin/bash
cd "$HOME/Work/CinderKing/art/characters"
for d in rowan/outfits/*/; do n=$(basename $d); echo "== $n"; timeout 450 python3 charsheet.py $d/spec.json $d 2>&1 | tail -2; done
