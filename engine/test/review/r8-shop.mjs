// Review 2: shop-rules.js with bag.js on the sample game's SRD items (engine audit H6: was the old game/ folder). Run: node test/review/r8-shop.mjs
import fs from 'node:fs'; import {load, harness} from './_lib.mjs';
const T = harness('review-r8-shop'); const S = await load('core/shop-rules.js'), Bg = await load('core/bag.js');
const raw = JSON.parse(fs.readFileSync(new URL('../sample-game/data/srd/items.json', import.meta.url), 'utf8'));
const items = Object.fromEntries((Array.isArray(raw) ? raw : raw.items).map(x => [x.id, x]));
const st = () => ({gold: 15, bag: {}, hero: {worn: {}}});
let s = st(); s.gold = 10; T.must(S.buy(s, 'shield', items).ok && s.gold === 0 && Bg.count(s, 'shield') === 1, 'buying with exactly the price leaves 0 gold (D9 test)');
T.must(S.buy(s, 'shield', items).why === 'gold' && Bg.count(s, 'shield') === 1, 'no gold: nothing changes');
Bg.wear(s, 'shield', items.shield);
T.must(eq(S.sell(s, 'shield', items), {ok: false, gold: 0}) && s.hero.worn.shield === 'shield', 'a worn shield cannot be sold');
s = st(); Bg.add(s, 'rapier'); T.must(eq(S.sell(s, 'rapier', items), {ok: true, gold: 12}) && s.gold === 27 && Bg.count(s, 'rapier') === 0, 'sell a rapier for 12');
T.must(T.throws(() => S.buy(s, 'ring-of-protection', items), /not for sale: "ring-of-protection"/), 'a magic item with cost_gp null is not for sale');
T.must(T.throws(() => S.wares({keeper: 'x', wares: ['nope']}, items), /unknown item: "nope"/), 'wares: unknown id throws');
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
T.end();
