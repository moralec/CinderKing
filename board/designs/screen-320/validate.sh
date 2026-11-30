#!/bin/bash
# validate.sh <base build> <card A dir> <card B dir> <work dir>: red (each step's test fails on the base) and green (each step applied from
# its page in order, then its test passes) for cards CK-161A and CK-161B. The tests run from <work>/plans/<card>/ like the runner's.
BASE=$1; CA=$2; CB=$3; W=$4; H=$(dirname $0)
export CINDER_TESTS=$HOME/Work/CinderKing/tests
rm -rf $W && cp -r $BASE $W && mkdir -p $W/plans && cp -r $CA $W/plans/ && cp -r $CB $W/plans/
cd $W
A=$(basename $CA); B=$(basename $CB)
for f in $CA/chunk-*.md; do n=$(basename $f .md | cut -d- -f2); r=$(timeout 300 node plans/$A/tests/chunk-$n.mjs 2>&1 | tail -1); echo "RED $n: $r"; done
for f in $CA/chunk-*.md; do n=$(basename $f .md | cut -d- -f2); python3 $H/apply161.py $f . >/dev/null || { echo "APPLY FAIL $n"; exit 1; }
  out=$(timeout 900 node plans/$A/tests/chunk-$n.mjs 2>&1); echo "GREEN $n: $(echo "$out" | tail -1) $(echo "$out" | grep '^FAIL\|^  FAIL' | head -3 | cut -c1-300 | tr '\n' ' ')"; done
r=$(timeout 300 node plans/$B/tests/chunk-401.mjs 2>&1 | tail -1); echo "RED 401: $r"
for f in $CB/chunk-*.md; do n=$(basename $f .md | cut -d- -f2); [ $n != 401 ] && echo "RED $n: $(timeout 300 node plans/$B/tests/chunk-$n.mjs 2>&1 | tail -1)"
  python3 $H/b/gen161b.py --apply $f . >/dev/null || { echo "APPLY FAIL $n"; exit 1; }
  out=$(timeout 900 node plans/$B/tests/chunk-$n.mjs 2>&1); echo "GREEN $n: $(echo "$out" | tail -1) $(echo "$out" | grep '^FAIL\|^  FAIL' | head -3 | cut -c1-300 | tr '\n' ' ')"; done
echo VALIDATE-DONE
