// pages/itemcard.js — the item card page (step 774)
// Named exports only. Draws only through the engine object. Pure engine code.
import { group, panel, label } from './parts.js';
import { card } from '../core/itemfacts.js';

/**
 * Open the item card page.
 * @param {{config:{SCREEN:{W:number,H:number}},content:any,state:any,screen:{loadImage:(key:string,url:string)=>Promise<void>},draw:{rect:(l,x,y,w,h,c,a)=>any,box:(l,x,y,w,h,s)=>any,image:(l,k,x,y,o)=>any},text:{write:(l,x,y,s,o)=>any,width:(s:string)=>number},input:{push:(m:any)=>void,pop:(m:any)=>void,top:()=>any,press:(a:string)=>void},hud:{show:(b:boolean)=>Promise<void>}} engine
 * @param {{id:string, ctx?:string, price?:number, pack?:number}} args
 * ctx 'look' (step 880): the card only shows the thing, for an item screen's Look closer (pages/itemscreen.js): the facts as from the
 * bag, no action on the keys line (texts.card.keys_back), and A and B both close it, resolving false.
 * @returns {Promise<boolean>} true when A did the thing, false when B went back
 */
export async function openItemCard(engine, { id, ctx = 'bag', price, pack = 1 }) {
  // Compute what to draw — rejects before anything is pushed/drawn. `pack`: a shop's pack ("Torch (x10)"), named so on the card.
  const lookOnly = ctx === 'look';
  const c = card(id, engine.state, engine.content, lookOnly ? 'bag' : ctx, price, pack);
  if (lookOnly) { c.keys = engine.content.texts.card.keys_back; c.can = false; }

  const L = engine.content.layouts.card;
  const T = engine.content.texts.card;
  const W = engine.config.SCREEN.W;
  const H = engine.config.SCREEN.H;

  // Page contract: push mode, hide HUD
  const mode = { name: 'page:card', press() {} };
  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  // One group for everything
  const g = group();

  // 1. Ground
  const groundColour = parseInt(L.ground.slice(1), 16);
  g.add(engine.draw.rect('page', 0, 0, W, H, groundColour, 1));

  // 2. Four panels
  for (let i = 0; i < 4; i++) {
    g.add(panel(engine, L.panels[i], { style: engine.content.layouts.parts.card }));
  }

  // 3. Picture (when icon is not null)
  if (c.icon !== null) {
    const colon = c.icon.indexOf(':');
    const folder = c.icon.slice(0, colon);
    const name = c.icon.slice(colon + 1);
    const url = 'assets/' + folder + '/' + name + '.png';
    // A picture that fails to load leaves the card without it: the mode is pushed already, so a rejection here would leave the
    // card on the stack with no keys and the page under it busy for good.
    let loaded = true;
    try { await engine.screen.loadImage(c.icon, url); } catch (e) { loaded = false; }
    if (loaded) g.add(engine.draw.image('page', c.icon, L.icon[0], L.icon[1], { scale: L.icon_scale }));
  }

  // 4. Name and line
  const ink = engine.content.layouts.parts.ink;
  const soft = engine.content.layouts.parts.soft;
  g.add(label(engine, L.name, c.name));
  g.add(label(engine, L.line, c.line, { ink: soft }));

  // 5. Facts (up to 3)
  for (let i = 0; i < c.facts.length; i++) {
    g.add(label(engine, [L.facts[0], L.facts[1] + i * L.gap], c.facts[i]));
  }

  // 6. Column heads (skip empty)
  for (let j = 0; j < 3; j++) {
    if (c.head[j] !== '') {
      g.add(label(engine, [L.cols_x[j], L.head_y], c.head[j], { ink: soft }));
    }
  }

  // 7. Rows and marks
  for (let i = 0; i < 3; i++) {
    const y = L.rows_y[i];
    const row = c.rows[i];
    if (Array.isArray(row)) {
      // Three columns
      for (let j = 0; j < 3; j++) {
        if (row[j] !== '') {
          g.add(label(engine, [L.cols_x[j], y], row[j]));
        }
      }
    } else if (row !== '') {
      // Single string across the box
      g.add(label(engine, [L.cols_x[0], y], row));
    }
    // Mark
    const mark = c.marks[i];
    if (mark === 'up') {
      g.add(label(engine, [L.mark_x, y], T.up, { ink: L.up }));
    } else if (mark === 'down') {
      g.add(label(engine, [L.mark_x, y], T.down, { ink: L.down }));
    }
  }

  // 8. Box 4: sentence, money, keys
  if (c.sentence !== '') {
    g.add(label(engine, L.foot[0], c.sentence));
  }
  const moneyInk = c.red ? L.down : ink;
  g.add(label(engine, L.foot[1], c.money, { ink: moneyInk }));
  g.add(label(engine, L.foot[2], c.keys));

  // Close: destroy group, pop mode, restore HUD
  function close() {
    g.destroy();
    engine.input.pop(mode);
    if (engine.input.top() && engine.input.top().name === 'walk' && engine.hud) {
      engine.hud.show(true);
    }
  }

  return new Promise((resolve) => {
    const origPress = mode.press;
    mode.press = function (action) {
      if (action === 'a') {
        if (lookOnly) { close(); resolve(false); return; }
        if (c.can) { close(); resolve(true); }
        return;
      }
      if (action === 'b') {
        close(); resolve(false);
        return;
      }
      origPress(action);
    };
  });
}
