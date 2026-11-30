# Step 878: core/bag.js, fits(item) and wear in a chosen place

Change `core/bag.js` only.

The Gear screen (card V2GS, step 879) has twelve places Rowan wears things in, the author's choice of 29 Nov ("12, same grid as Exiled
Kingdoms"): `head`, `armor`, `gloves`, `neck`, `shield` (shown as Left hand), `weapon` (Right hand), `ring1`, `ring2`, `cloak`,
`bracers`, `boots`, `belt`. The SRD names some of them differently in an item's `slot`.

1. Add `export function fits(item)`: the places the item can be worn in, first choice first, as a new array.
   - The item's slot is `item.slot`, else `item.kind` when it is `weapon`, `armor` or `shield`, else none: return `[]`.
   - `ring` fits `['ring1', 'ring2']`; `hands` fits `['gloves']`; `wrists` `['bracers']`; `waist` `['belt']`; `feet` `['boots']`.
   - Any other slot fits `[slot]` (so `weapon`, `armor`, `shield`, `head`, `neck`, `cloak` are themselves).
2. `wear(state, id, item, slot)` takes an optional fourth argument:
   - no places (`fits(item)` is `[]`): throw `cannot wear: "<id>"`, as today;
   - `slot` given and not in `fits(item)`: throw (`"<id>" does not fit "<slot>"`), changing nothing;
   - `slot` not given: the first place in `fits(item)` with nothing worn, else the first place;
   - then as today: what was worn there goes back to the bag, one `id` leaves the bag, `worn[slot] = id`, return `{slot, was}`.
   A plain weapon, armour or shield is worn exactly as today. A ring now goes to `ring1` (then `ring2`), not `ring`.

Nothing else changes (`takeOff`, `armed`, `rows` stay as they are).

This is the reference (a diff against today's file):

```diff
--- core/bag.js
+++ core/bag.js
@@ -39,12 +39,24 @@
   return true;
 }
 
-/** Wear item: moves one `id` from bag to state.hero.worn[item.slot].
-  Returns {slot, was} where `was` is the id previously in that slot (or null). */
-export function wear(state, id, item) {
-  // The SRD's plain weapons, armour and shields carry no `slot`, only `kind`; the same rule as hero.js whatIf.
+// The places Rowan wears things (card V2GS, the Gear screen's twelve): an item's `slot` names where it goes, in the SRD's words; the
+// SRD's plain weapons, armour and shields carry no `slot`, only `kind`. A ring fits either hand's ring place.
+const PLACES = {ring: ['ring1', 'ring2'], hands: ['gloves'], wrists: ['bracers'], waist: ['belt'], feet: ['boots']};
+
+/** The places an item can be worn in, first choice first; [] for a thing nobody wears. */
+export function fits(item) {
   const slot = item.slot || (['weapon', 'armor', 'shield'].includes(item.kind) ? item.kind : null);
-  if (!slot) throw new Error('cannot wear: "' + id + '"');
+  if (!slot) return [];
+  return PLACES[slot] ? PLACES[slot].slice() : [slot];
+}
+
+/** Wear `id` from the bag in `slot` (one of fits(item)); without a slot, the first free place it fits, else the first. What was
+ * worn there goes back to the bag. Returns {slot, was}: `was` is the id that was in that slot, or null. */
+export function wear(state, id, item, slot) {
+  const places = fits(item);
+  if (!places.length) throw new Error('cannot wear: "' + id + '"');
+  if (slot === undefined) slot = places.find((p) => !state.hero.worn[p]) || places[0];
+  else if (!places.includes(slot)) throw new Error('"' + id + '" does not fit "' + slot + '"');
   const was = state.hero.worn[slot] || null;
   if (was) {
     state.bag[was] = (state.bag[was] || 0) + 1;
```
