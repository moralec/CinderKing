# Inspection: Rowan's house (27 Nov)

`sections/rowan-house/` (2 x 2 sections, the room is 224 x 176 px; `quad-0-0.png` is the whole room at 3x). Map from
`art/machine/out/rowan-house/r04`. Checklist as in `inspection-brindlemere.md`.

| Section | Check | What | Where (tiles) | Outcome |
|---|---|---|---|---|
| 0-0 | 1 | the brown hooded cloak on its peg turned into a grey ghost on the first try of the new keyer (its brown sat close to a darkened plum background: classed as shadow) | 5, 0-1 | **fixed** in `keyer.key`: a shadow must also share the background's hue (within 18 degrees) and match a darkened background to 9%; cloak brown again |
| 1-1 | 2 | the clay flower pot: its dark maroon body was taken for a shadow on the magenta (repair) and came out as a ghost | 12, 6 | **fixed for now**: `rekey_run.py --keep-dark pot`; the body is back but dim. Better: regenerate the pot (Retro Diffusion drew the body close to its own background colour) |
| all | 1 | pink rims on the barrel, basket, stools, chest (the old fuzz-12% corner cut) | - | **fixed**: keyed from the originals as returned where kept, else repaired |
| all | 3 | every piece had been shrunk by nearest neighbour (k 2-4, pixels dropped); now reduced once with a box filter to the same size | - | **fixed** (pixsize: none above 1.0; the hearth reads 1.4 on run length only: flat stone, native picture) |
| - | 6, 7 | nothing hidden under the over layer; no hanging clothes (the cloak on its peg is a cloak) | - | - |
