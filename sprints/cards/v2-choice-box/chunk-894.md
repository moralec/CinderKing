# Step 894: pages/trade.js, Buy and Sell as the box's second choice

Change `pages/trade.js` only. Change nothing else. Needs step 893 (pages/itemscreen.js draws the box).

**Why:** Buy and Sell are now the second choice of the item screen's box (Look first, step 893), so the strip's question before
them goes: down, A buys (or sells) at once. With too little gold Buy is shown grey (the soft ink) and picking it says
`texts.trade.poor`, as today.

**Changes:**
- `openBuy`: the action with too little gold is `{verb: T.buy, grey: true, run}` (run as today: `said = poor`); with enough gold
  `{verb: T.buy, run}` (no `ask`). No `back` in the spec.
- `openSell`: the action is `{verb: T.sell, run}` (no `ask`). No `back` in the spec.
- The header comment says so.

Test: `node plans/v2-choice-box/tests/step-894.mjs`.

Reference:

```diff
--- a/pages/trade.js
+++ b/pages/trade.js
@@ -1,7 +1,8 @@
 // pages/trade.js — buying and selling (step 886) on the one item screen (pages/itemscreen.js). Two openers, one per talk reply
 // (the author, 29 Nov: "for the buy and sell we can have different entries in the conversation to buy or sell"):
-//   openBuy(engine, {shop}):  the shop's wares (data/shops.json), titled with the shop's name; A buys, asking first in the strip.
-//   openSell(engine, {shop}): My bag, the things he carries, is not wearing and the shop will take; A sells, asking first.
+//   openBuy(engine, {shop}):  the shop's wares (data/shops.json), titled with the shop's name; Buy is the second choice of the item
+//                             screen's box (Look first, step 893), so it needs no question; too little gold: Buy is grey and says so.
+//   openSell(engine, {shop}): My bag, the things he carries, is not wearing and the shop will take; Sell is the box's second choice.
 // Prices and the bag change only through core/shop-rules.js (wares, buy, sell, sellPrice), as on pages/shop.js. Words: texts.trade.
 // Named exports only. Draws only through the engine object (through openItemScreen). Pure engine code.
 import { openItemScreen } from './itemscreen.js';
@@ -52,7 +53,6 @@
   return openItemScreen(engine, {
     mode: 'page:buy',
     title: (T.titles && T.titles[shop]) || T.buy_title,
-    back: T.leave,
     things: () => list.map((w) => ({ id: w.id, icon: facts(w.id, S, C).icon, count: w.pack, ware: w })),
     side: () => [fill(T.gold, { gold: Math.floor(S.gold) })],
     strip: (t) => {
@@ -62,8 +62,8 @@
     },
     action: (t) => {
       const w = t.ware;
-      if (S.gold < w.price) return { verb: T.buy, run() { said = { id: w.id, text: T.poor }; } };
-      return { verb: T.buy, ask: fill(T.ask_buy, { name: name(w), price: w.price }), run() {
+      if (S.gold < w.price) return { verb: T.buy, grey: true, run() { said = { id: w.id, text: T.poor }; } };
+      return { verb: T.buy, run() {
         const r = buy(S, w.id, C.items, w.pack);
         said = { id: w.id, text: r.ok ? fill(T.bought, { name: name(w) }) : T.poor };
       } };
@@ -85,7 +85,6 @@
   return openItemScreen(engine, {
     mode: 'page:sell',
     title: T.sell_title,
-    back: T.leave,
     things: () => sellable(S, C).map((r) => ({ id: r.id, icon: facts(r.id, S, C).icon, count: r.count })),
     side: () => [fill(T.gold, { gold: Math.floor(S.gold) })],
     strip: (t) => {
@@ -96,7 +95,7 @@
     },
     action: (t) => {
       const it = C.items[t.id];
-      return { verb: T.sell, ask: fill(T.ask_sell, { name: it.name, keeper, price: sellPrice(it) }), run() {
+      return { verb: T.sell, run() {
         const r = sell(S, t.id, C.items);
         said = { id: t.id, text: r.ok ? fill(T.sold, { name: it.name, gold: r.gold }) : T.cant_sell };
         if (!S.bag[t.id]) said = null;
```
