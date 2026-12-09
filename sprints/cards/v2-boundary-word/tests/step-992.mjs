// Step 992 (card V2BW): core/content.js names no hero outside comments; the arena.space message says "the hero".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
// the build's engine folder: two up from plans/v2-boundary-word/tests (the runner), or the repo's engine/ (sprints/cards/...)
const roots = [path.resolve(here, '../../..'), path.resolve(here, '../../../../engine')];
const root = roots.find((r) => fs.existsSync(path.join(r, 'core/content.js')));
if (!root) { console.error('FAIL: no core/content.js found from ' + here); process.exit(1); }
const src = fs.readFileSync(path.join(root, 'core/content.js'), 'utf8');
const code = src.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).split('\n').map((l) => l.replace(/(^|[^:'"`])\/\/.*$/, '$1'));
const bad = [];
code.forEach((l, i) => { if (/\browan\b/i.test(l)) bad.push(`core/content.js:${i + 1}: ${l.trim().slice(0, 120)}`); });
if (bad.length) { console.error('FAIL: a hero\'s name in the engine code:\n  ' + bad.join('\n  ')); process.exit(1); }
if (!/so the hero can reach a foe that has come up to him/.test(src)) { console.error('FAIL: the arena.space message does not say "so the hero can reach a foe that has come up to him"'); process.exit(1); }
console.log('PASS step 992: no hero name in core/content.js; the arena.space message says "the hero"');
