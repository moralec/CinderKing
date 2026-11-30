# The Gear screen in engine v2 (notes, 29 Nov)

The author, 29 Nov: "We are also missing the nice gear screen that we had drawn with his picture in the middle and the slots around."
The look is the approved v1 screen (board/designs/prologue-audit/05-10-gear.png, board/site/img/01-gear.png; cards CK-54/CK-79):
GEAR at the top, Rowan in the middle at 3x, AC / Hit / Dmg / HP under him, four slots each side (free slots pale and dotted), the
cursor beside a slot's name, and the strip below naming the slot and what is in it ("WEAPON Rapier / +5 to hit, 1d8+3 piercing" or
"1 thing in the bag fits it"), A choose / B back.

**Slots (the author, 29 Nov: "We should update this to left hand and right hand"):**

| Left side | Right side |
|---|---|
| Head | **Right hand** (was Weapon) |
| Cloak | **Left hand** (was Shield) |
| Armour | **Gloves** (was Hands: renamed so it doesn't read as a third hand) |
| Waist | Ring |

- Right hand holds a weapon. Left hand holds a shield today; a torch (the candle stub lights the crypt in Chapter 1) or a second light
  weapon can go there later, when those rules exist.
- Inside the save the slots keep their names (`weapon`, `shield`), so old saves still load; only the words on screen change, plus
  what fits the left hand later.

**Layout (the author, 29 Nov: "Head above his head. Let's copy the reference from Exiled Kingdoms"):** mock.png / mock.html. Exiled
Kingdoms' paper doll (board/refs/CK-54/ek-character-sheet.png, CK-78/ek-inventory.jpg): the slots in a frame around Rowan at 2x, no
names beside them (the strip names the slot under the cursor).

|  | | |
|---|---|---|
| Cloak | **Head** (above his head) | Armour |
| Left hand | Rowan | Right hand |
| Gloves | Rowan | Ring |
| | Waist (under his feet) | |

Right of the frame: his name, class and level, HP and XP bars, AC / Hit / Dmg, the XP for the next level. Below: the strip (slot name,
what is in it, its line, A look / B back; a free slot says how many things in the bag fit it). Icons in the mock are stand-ins
(DawnLike rapier and jerkin, the game's shield).

**The right side (the author, 29 Nov: "right reads like the character info. Better to show other things available so you can swap"):**
what in the bag fits the slot under the cursor, in a grid like Exiled Kingdoms' backpack, filtered to that slot ("Fits the right hand");
under it his AC / Hit / Dmg as they are now. Right (>) moves the cursor from a slot into the grid; on a bag item the strip compares it
with what is worn ("Dagger (for the Rapier) / Dmg 1d4+3, was 1d8+3. Light.") and A wears it (the worn one goes back into the bag);
B returns to the slot. mock.png (the slot), mock-swap.png (the bag item), both.png (the two).

**Twelve places (the author, 29 Nov: "12 same grid as exiled kingdoms", after D&D's standard was laid out; this replaces the eight
slots above):** the DMG's one each of headwear, cloak, armour, gloves, bracers, footwear, plus neck, belt, two rings and two hands, in
Exiled Kingdoms' 4 x 4 frame (bracers where Exiled Kingdoms has legs):

| | | | |
|---|---|---|---|
| Head | Armour | Gloves | Neck |
| Left hand | Rowan | Rowan | Right hand |
| Ring | Rowan | Rowan | Ring |
| Cloak | Bracers | Boots | Belt |

Saves: the slots `weapon` and `shield` keep their names inside (Right hand, Left hand); the new ones are `head`, `neck`, `cloak`,
`gloves`, `bracers`, `boots`, `belt`, `ring1`, `ring2` (Waist becomes Belt). D&D's real cap, 3 attuned magic items, comes with magic items.
