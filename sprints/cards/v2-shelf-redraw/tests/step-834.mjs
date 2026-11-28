// step 834: node plans/v2-shelf-redraw/tests/step-834.mjs   (in the build folder; exit 0 = pass)
// The reader's shelf page is drawn anew (not over the old one) on Up, Down and B; card V2BR's reader tests (steps 795-797) all pass.
import {spawnSync} from 'node:child_process';
let failed = 0;
for (const s of [795, 796, 797]) {
  const r = spawnSync(process.execPath, [`plans/v2-shelf-redraw/tests/step-${s}.mjs`], {encoding: 'utf8', timeout: 180000});
  const out = (r.stdout || '') + (r.stderr || '');
  if (r.status !== 0) { failed++; console.log(`FAIL step-834: card V2BR's step ${s} test passes (it says:)\n${out.trim().split('\n').slice(0, 8).join('\n')}`); }
}
console.log(failed ? 'FAIL step-834' : 'PASS step-834'); process.exit(failed ? 1 : 0);
