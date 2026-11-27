#!/bin/bash
# Prologue speakers' dialogue portraits (author, 26 Nov: "we need this for every character"), the recipe of Rowan's (rd_plus__default, 64x64, seed 11)
cd "$(dirname "$0")/../.."
OUT=characters/portraits/${OUT_DIR:-rd}
declare -A WHO=(
 [orwyn]="an old village fisherman and warden of the pond, long grey hair, long grey-white beard, weathered kind face, brown wool coat"
 [elder-maren]="an elderly village elder woman, white hair pinned back, pale wrinkled wise face, dark green robe"
 [mabel-fenn]="a plump middle-aged village shopkeeper woman, white linen bonnet, dark hair, rosy cheeks, light blue dress with a white apron"
 [pella-thrushcombe]="a young village innkeeper woman, long auburn chestnut hair, freckles, cream blouse, brown laced bodice, red skirt"
)
for id in "${!WHO[@]}"; do for mood in calm happy worried; do
  python3 library/tools/rdgen.py portrait "$id-$mood" rd_plus__default 64 64 "pixel art RPG dialogue portrait of ${WHO[$id]}, large dark expressive eyes, $mood expression, close-up head and shoulders, facing the viewer, face fills the frame" seed=11 cutbg=true --out $OUT &
done; done; wait
