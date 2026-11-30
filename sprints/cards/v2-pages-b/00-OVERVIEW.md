# Engine v2, card PB (milestone M3, pages): the character sheet, Items and Gear, the shop, the reader (steps 650-660)

Steps 650-652 write `pages/sheet.js` (APPENDIX-D page D27): the character sheet the author approved (card CK-161B, picture
`assets/ref-party.png`): Rowan's 64x64 portrait framed top left, his name, level and gold (rounded down, with a coin), the XP and HP
bars, the ability scores and the attack and defence numbers from `hero.derive` in two aligned columns. Steps 653-656 write
`pages/items.js` (D26): the bag as a list with the worn things first, each section headed; a line that says what A will do; A drinks a
potion, reads a note, wears a piece of gear (firing the `wear` trigger and setting Rowan's outfit) or takes it off; a piece of gear
shows what it would change (`hero.whatIf`); `openGear` lists only gear. Steps 657-658 write `pages/shop.js` (D28): the wares with
prices, the first A asks and the second buys, B takes it back, Right shows the Sell list, what a ware would change. Steps 659-660 write
`pages/reader.js` (D30): a book from the bookshelf (story/BOOKS.md: three books of three chapters) and a chapter cover with its
chronicle (picture `assets/cover.png`). Write only the file each step names.

Every page follows one contract (written on each step's page): it pushes its own mode, hides the HUD, draws on the `page` layer with
`pages/parts.js` (card V2WB) in one group, and frees everything when it closes. The card's little game tree
`plans/v2-pages-b/assets/game/` holds the data the pages read (layouts, texts, cast, a trimmed copy of the SRD items, the story items,
the shop, the covers, a test pack with the three books) and the pictures (Rowan's portrait, the coin, the prologue cover, the font).
Every step is tested in Node with stand-ins (`tests/fakes.mjs`, `tests/engine.mjs`); 652, 656, 658 and 660 also in headless Chromium
on the test stage `assets/stage.html` with the real base files of card V2BA and `pages/parts.js` of card V2WB, through the suite's
harness and driver (`tests/browser.mjs`).
