#!/bin/bash
# v2pipe.sh ROUND FOLDER [NEXT_ROUND]: wait for an engine-v2 card to end; if it landed, copy its new/changed files into engine/,
# rerun every v2 card's tests on the result; only if all pass, commit on branch engine-v2 (never pushed), then write NEXT_ROUND's READY marker.
R=$1; F=$2; N=$3; CK=$HOME/Work/CinderKing; L=$HOME/Work/localAI/bench/coding-semi/runs/sprints/chain.log
W=$HOME/Work/localAI/bench/coding-semi/runs/$R/qwen3635ba3b/work
until grep -q "END coding-$R-" $L; do sleep 20; done
grep "END coding-$R-" $L | tail -1 | grep -q " landed" || { echo "$R did not land: stop"; exit 1; }
cd $W && files=$(python3 -c "import json;print(' '.join(sorted({t for c in json.load(open('plans/$F/chunks.json')) for t in c['touches']})))")
# a card's data/ and assets/ files belong to the game folder (cinderking/), the rest to the engine (design game-folder, D5)
dest() { case $1 in data/*|assets/*) echo cinderking;; *) echo engine;; esac; }
# the runner's data/ is its own start build's (a sample game, 8 Dec: V2M1 overwrote cinderking/data/game.json with it): a card's data/
# files are never copied; they are listed for the game's data to be changed by hand
skipped=$(for f in $files; do case $f in data/*) echo $f;; esac; done); files=$(for f in $files; do case $f in data/*) ;; *) echo $f;; esac; done)
[ -n "$skipped" ] && echo "NOT COPIED (apply to cinderking/ by hand): $skipped"
# the tests run in a laid-out copy: the engine with the game folder's data/ and assets/ over it (the layout build.mjs writes)
S=$(mktemp -d); cp -r $CK/engine/. $S/; cp -r $CK/cinderking/data $CK/cinderking/assets $S/; mkdir -p $S/plans; for c in $CK/sprints/cards/v2-*; do cp -r $c $S/plans/; done
# the card's files go into the copy first; the repo gets them only when every test passes (the author, 15 Dec: a failed test
# stops the card: nothing copied, nothing committed, no next card)
for f in $files; do mkdir -p $S/$(dirname $f); cp $W/$f $S/$f; done
O=$CK/logs/v2pipe/$R; rm -rf $O; mkdir -p $O
cd $S; bad=0; for c in $( (cat $CK/sprints/v2-landed.txt; echo $F) | sort -u); do for t in plans/$c/tests/step-*.mjs; do grep -qx "$(basename $t .mjs)" $CK/sprints/v2-superseded.txt 2>/dev/null && continue; node $t > $O/$c-$(basename $t .mjs).txt 2>&1 || { echo "FAIL $t ($O/$c-$(basename $t .mjs).txt)"; bad=1; }; done; done
for t in test/review/r*.mjs; do timeout 180 node $t > $O/$(basename $t .mjs).txt 2>&1 || { echo "FAIL $t (review test; $O/$(basename $t .mjs).txt)"; bad=1; }; done
# a later card may legitimately change an earlier behaviour (V2CB changes moveQuest): only this card's and later tests must pass
[ $bad = 1 ] && { echo "$R STOPPED: tests fail, listed above with their output (nothing copied or committed; the card's build is in $S; a test a later card rightly changes goes in sprints/v2-superseded.txt)"; exit 1; }
rm -rf $S; echo "$F" >> $CK/sprints/v2-landed.txt
for f in $files; do d=$(dest $f); mkdir -p $CK/$d/$(dirname $f); cp $W/$f $CK/$d/$f; done
cd $CK && git add $(for f in $files; do echo $(dest $f)/$f; done) && git commit -q -m "Engine v2: card $R ($files)

Written by the local model (Qwen3.6-35B) through card $R; its step tests pass; copied from the runner's build.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" && git log --oneline -1
(cd $CK && timeout 1800 node tests/run.mjs --v2 --game engine --content cinderking > /tmp/claude-1000/v2suite-$R.txt 2>&1; echo "suite after $R: $(tail -3 /tmp/claude-1000/v2suite-$R.txt | tr '\n' ' ')")
if [ -n "$N" ]; then touch $CK/sprints/ready/$N; echo "READY $N"; fi; exit 0
