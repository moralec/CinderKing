// Review 112 (14 Dec, the chapter talk audit; the author: "Both designs are approved", page UtwyjnU6VRdTMAhXvZTqen): tools/story/audit.mjs
// walks the Prologue's spine (story/audit/P.json) with the engine's own talk code and lists, at every moment, what each person says
// and the replies the player can choose, then runs nine checks. This pins it: the tool runs on CinderKing's Prologue, the spine holds
// (exit 0, nothing broken), and once Lost Things is done Mabel opens with five replies (her two questions, Buy, Sell, Bye), which the
// report counts under check 1 (more replies than layouts talk.measure.replies_max, 4: the box scrolls). The tool lives in the
// repository, not in a laid-out copy: it is found above this file, or under $CK_ROOT, or ~/Work/CinderKing.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {harness} from './_lib.mjs';
const T = harness('r112-chapter-audit');
const here = path.dirname(fileURLToPath(import.meta.url));
const roots = [path.resolve(here, '..', '..', '..'), process.env.CK_ROOT, path.join(os.homedir(), 'Work', 'CinderKing')].filter(Boolean);
const root = roots.find((r) => fs.existsSync(path.join(r, 'tools', 'story', 'audit.mjs')));
T.must(Boolean(root), `tools/story/audit.mjs exists (looked in ${roots.join(', ')})`);
if (!root) T.end();
T.must(fs.existsSync(path.join(root, 'story', 'audit', 'P.json')), 'the Prologue\'s spine story/audit/P.json exists');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'r112-'));
const r = spawnSync(process.execPath, [path.join(root, 'tools', 'story', 'audit.mjs'), '--content', path.join(root, 'cinderking'), '--chapter', 'P', '--out', out], { encoding: 'utf8', timeout: 120000 });
T.must(r.status === 0, `the audit exits 0 (got ${r.status}: ${(r.stderr || r.stdout || '').trim().split('\n').slice(-3).join(' | ')})`);
const file = (f) => path.join(out, f);
for (const f of ['report.md', 'report.html', 'report.json']) T.must(fs.existsSync(file(f)), `it writes ${f}`);
let rep = null;
try { rep = JSON.parse(fs.readFileSync(file('report.json'), 'utf8')); } catch (e) { T.must(false, `report.json reads (${e.message})`); }
if (rep) {
  T.must(Array.isArray(rep.broken) && rep.broken.length === 0, `the spine is unbroken (${JSON.stringify(rep.broken)})`);
  const m = rep.moments.find((x) => x.id === 'lost-things-done');
  T.must(Boolean(m), 'the moment "lost-things-done" is on the spine');
  const mabel = m && m.persons.find((p) => p.who === 'mabel-fenn');
  T.must(mabel && mabel.replies && mabel.replies.length === 5, `Mabel after Lost Things shows 5 replies (${JSON.stringify(mabel && mabel.replies)})`);
  const c1 = rep.findings.filter((f) => f.check === 1 && f.where === 'mabel-fenn' && /opens with 5 replies/.test(f.text) && (f.moments || []).includes('lost-things-done'));
  T.must(c1.length === 1, `check 1 lists Mabel's 5 replies after Lost Things (${c1.length} found)`);
  T.must(rep.replies_max === 4, `the box's replies_max is read from the layouts (${rep.replies_max})`);
  const html = fs.existsSync(file('report.html')) ? fs.readFileSync(file('report.html'), 'utf8') : '';
  T.must(/prefers-color-scheme:dark/.test(html) && !/<script|<link /.test(html), 'report.html is self-contained, light and dark');
}
fs.rmSync(out, { recursive: true, force: true });
T.end();
