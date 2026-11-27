#!/bin/bash
cd "$HOME/Work/CinderKing/art/characters"
for n in tunic-shield leather-shield chain-shield halfplate-shield; do d=rowan/outfits/$n-g2; echo "== $n"; timeout 900 python3 charsheet.py $d/spec.json $d 2>&1 | tail -2; done
