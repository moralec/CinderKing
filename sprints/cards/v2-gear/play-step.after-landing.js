// tests/play.mjs, step 'wearing the gear', for the new Gear page (card V2GR). Swap it in AFTER main.js is wired to pages/gear.js.
// The cursor starts on Head. Each empty place with one thing that fits: A (the one choice, Change: into the grid), A (box: Look, Wear),
// down, A (Wear). Right hand: right x3, down. Armour: up, left x2. Left hand: left, down.
    await step('wearing the gear', async () => {
      need(await t.ev('"menuOpen" in window.__game'), 'no Start menu in the hook (pages/menu.js, card v2-pages-a)');
      await t.menu('Gear'); await t.A(400);
      const wearHere = async () => { await t.A(250); await t.A(250); await t.arrow('down', 150); await t.A(300); };
      await t.arrow('right', 150); await t.arrow('right', 150); await t.arrow('right', 150); await t.arrow('down', 150); await wearHere();   // right hand: the rapier
      await t.arrow('up', 150); await t.arrow('left', 150); await t.arrow('left', 150); await wearHere();                                   // armour: the leather
      await t.arrow('left', 150); await t.arrow('down', 150); await wearHere();                                                            // left hand: the shield
      for (let i = 0; i < 4; i++) await t.B(150); model.armed = true;
      const t0 = Date.now(); let seen = ''; while (Date.now() - t0 < 3000 && !/fits/i.test(seen)) { seen = await allText(t); await sleep(80); }
      need(/it fits/i.test(seen), 'wearing the gear did not show the hint "It fits. Almost."'); });
