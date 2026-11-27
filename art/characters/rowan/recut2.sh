#!/bin/bash
cd "$HOME/Work/CinderKing/art/characters"
for n in chain chain-shield halfplate halfplate-shield leather leather-shield halfplate-shield-up leather-up tunic-shield2; do d=rowan/outfits/$n; rm -rf $d/frames $d/tmp $d/*.gif; echo "== $n"; timeout 900 python3 charsheet.py --cut $d/spec.json $d 2>&1 | tail -1; done
