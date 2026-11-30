// step 481 (vendor/phaser.min.js, assets/fonts/): node plans/v2-base-a/tests/step-481.mjs   (in the build folder; exit 0 = pass)
import path from 'node:path'; import fs from 'node:fs'; import crypto from 'node:crypto';
let failed = 0; const must = (ok, msg) => { if (!ok) { failed++; console.log(`FAIL step-481: ${msg}`); } };
const sum = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pairs = [['plans/v2-base-a/assets/phaser.min.js', 'vendor/phaser.min.js'],
  ['plans/v2-base-a/assets/fonts/press-start-8.png', 'assets/fonts/press-start-8.png'],
  ['plans/v2-base-a/assets/fonts/press-start-8.json', 'assets/fonts/press-start-8.json']];
for (const [from, to] of pairs) {
  const a = path.resolve(process.cwd(), from), b = path.resolve(process.cwd(), to);
  if (!fs.existsSync(b)) { must(false, `${to} is missing (copy it from ${from})`); continue; }
  must(sum(a) === sum(b), `${to} must be an exact copy of ${from} (the bytes differ)`);
}
must(!fs.existsSync(path.resolve(process.cwd(), 'lib/phaser.min.js')), 'Phaser lives in vendor/, not lib/');
const pkg = fs.existsSync('vendor/phaser.min.js') ? fs.readFileSync('vendor/phaser.min.js', 'utf8').slice(0, 4000000) : '';
must(/VERSION:"3\.90\.0"/.test(pkg), 'vendor/phaser.min.js is Phaser 3.90.0');
console.log(failed ? 'FAIL step-481' : 'PASS step-481'); process.exit(failed ? 1 : 0);
