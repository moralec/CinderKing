# Step 880: pages/itemcard.js, a look-only card

Change `pages/itemcard.js` only.

The item screen (step 881) has **Look closer** in its options box: it opens the full item card only to show the thing. The card's
actions (wear, drink, buy, sell) now live in the item screen's options box, so this card must not do them.

`openItemCard(engine, {id, ctx: 'look'})`:
1. computes the card exactly as for `ctx: 'bag'` (`card(id, engine.state, engine.content, 'bag', price, pack)`; `core/itemfacts.js`
   knows no 'look' and must not be changed);
2. then sets the keys line to `engine.content.texts.card.keys_back` and `can` to false, so no action is offered;
3. A and B both close it and the promise resolves `false` (A never resolves true).

Every other context ('bag', 'buy', 'sell') behaves exactly as today. Add the 'look' context to the doc comment.

This is the reference (a diff against today's file):

```diff
--- pages/itemcard.js
+++ pages/itemcard.js
@@ -7,11 +7,15 @@
  * Open the item card page.
  * @param {{config:{SCREEN:{W:number,H:number}},content:any,state:any,screen:{loadImage:(key:string,url:string)=>Promise<void>},draw:{rect:(l,x,y,w,h,c,a)=>any,box:(l,x,y,w,h,s)=>any,image:(l,k,x,y,o)=>any},text:{write:(l,x,y,s,o)=>any,width:(s:string)=>number},input:{push:(m:any)=>void,pop:(m:any)=>void,top:()=>any,press:(a:string)=>void},hud:{show:(b:boolean)=>Promise<void>}} engine
  * @param {{id:string, ctx?:string, price?:number, pack?:number}} args
+ * ctx 'look' (step 880): the card only shows the thing, for an item screen's Look closer (pages/itemscreen.js): the facts as from the
+ * bag, no action on the keys line (texts.card.keys_back), and A and B both close it, resolving false.
  * @returns {Promise<boolean>} true when A did the thing, false when B went back
  */
 export async function openItemCard(engine, { id, ctx = 'bag', price, pack = 1 }) {
   // Compute what to draw — rejects before anything is pushed/drawn. `pack`: a shop's pack ("Torch (x10)"), named so on the card.
-  const c = card(id, engine.state, engine.content, ctx, price, pack);
+  const lookOnly = ctx === 'look';
+  const c = card(id, engine.state, engine.content, lookOnly ? 'bag' : ctx, price, pack);
+  if (lookOnly) { c.keys = engine.content.texts.card.keys_back; c.can = false; }
 
   const L = engine.content.layouts.card;
   const T = engine.content.texts.card;
@@ -111,6 +115,7 @@
     const origPress = mode.press;
     mode.press = function (action) {
       if (action === 'a') {
+        if (lookOnly) { close(); resolve(false); return; }
         if (c.can) { close(); resolve(true); }
         return;
       }
```
