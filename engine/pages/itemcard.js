// pages/itemcard.js — the item card page (step 774, v3 look step 899)
// Named exports only. Draws only through the engine object. Pure engine code.
import { group, panel, label } from './parts.js';
import { card, facts } from '../core/itemfacts.js';

/**
 * Open the item card page.
 * @param {{config:{SCREEN:{W:number,H:number}},content:any,state:any,screen:{loadImage:(key:string,url:string)=>Promise<void>},draw:{rect:(l,x,y,w,h,c,a)=>any,box:(l,x,y,w,h,s)=>any,image:(l,k,x,y,o)=>any},text:{write:(l,x,y,s,o)=>any,width:(s:string)=>number},input:{push:(m:any)=>void,pop:(m:any)=>void,top:()=>any,press:(a:string)=>void},hud:{show:(b:boolean)=>Promise<void>}} engine
 * @param {{id:string, ctx?:string, price?:number, pack?:number}} args
 * ctx 'look' (step 880): the card only shows the thing, for an item screen's Look closer (pages/itemscreen.js): the facts as from the
 * bag, no action on the keys line (texts.card.keys_back), and A and B both close it, resolving false.
 * @returns {Promise<boolean>} true when A did the thing, false when B went back
 */
export async function openItemCard(engine, { id, ctx = 'bag', price, pack = 1 }) {
  // Compute what to draw — rejects before anything is pushed/drawn.
  const lookOnly = ctx === 'look';
  const shop = ctx === 'buy' || ctx === 'sell';

  // Build the card data
  const c = card(id, engine.state, engine.content, lookOnly ? 'bag' : ctx, price, pack);
  if (lookOnly) { c.can = false; }

  // For the kind line: in a shop, c.line carries the shop's price.
  // Outside a shop, the kind line has no price.
  const item = engine.content.items[id];
  let line;
  if (shop) {
    line = c.line;
  } else {
    const noPriceItem = { ...item, cost_gp: undefined };
    const noPriceContent = { ...engine.content, items: { ...engine.content.items, [id]: noPriceItem } };
    line = facts(id, engine.state, noPriceContent).line;
  }
  c.line = line;

  const L = engine.content.layouts.card3;
  const T = engine.content.texts.card3;
  const TC = engine.content.texts.card;
  const W = engine.config.SCREEN.W;
  const H = engine.config.SCREEN.H;

  // Story text
  let storyText;
  if (item.story && typeof item.story === 'string' && item.story.length > 0) {
    storyText = item.story;
  } else {
    let parts = [item.desc];
    if (item.read) {
      parts.push(fill(T.reads, { text: item.read }));
    }
    storyText = parts.filter((p) => p).join(' ');
  }
  const storyRows = wrap(storyText, L.cols);

  // Characteristics
  let charRows = [];
  const kind = item.kind;
  if (kind === 'weapon' || kind === 'armor' || kind === 'shield' || (kind === 'potion' && item.effect?.heal)) {
    charRows = c.facts;
  } else if (typeof item.weight === 'number' && item.weight > 0) {
    charRows = [fill(TC.weighs, { lb: item.weight })];
  }
  const charWrapped = charRows.flatMap((r) => wrap(r, L.cols));

  // Special features
  let specialRows = [];
  if (item.special) {
    if (typeof item.special === 'string') {
      specialRows = [item.special];
    } else if (Array.isArray(item.special)) {
      specialRows = item.special;
    }
  } else if (item.quest) {
    specialRows = [T.quest_special];
  }
  const specialWrapped = specialRows.flatMap((r) => wrap(r, L.cols));

  const charCount = charWrapped.length;
  const specialCount = specialWrapped.length;

  // Page contract: push mode, hide HUD
  const mode = { name: 'page:card', press() {} };
  engine.input.push(mode);
  if (engine.hud) engine.hud.show(false);

  const g = group();

  // 1. Ground
  const groundColour = parseInt(L.ground.slice(1), 16);
  g.add(engine.draw.rect('page', 0, 0, W, H, groundColour, 1));

  // 2. Header panel
  g.add(panel(engine, L.header, { style: L.box }));

  // Picture
  if (c.icon !== null) {
    const colon = c.icon.indexOf(':');
    const folder = c.icon.slice(0, colon);
    const name = c.icon.slice(colon + 1);
    const url = 'assets/' + folder + '/' + name + '.png';
    let loaded = true;
    try { await engine.screen.loadImage(c.icon, url); } catch (e) { loaded = false; }
    if (loaded) g.add(engine.draw.image('page', c.icon, L.icon[0], L.icon[1], { scale: L.icon_scale }));
  }

  // Name
  g.add(label(engine, L.name, c.name, { ink: L.name_ink }));

  // Kind line
  g.add(label(engine, L.line, line, { ink: L.soft }));

  // Layout: stack boxes from bottom upward.
  // Special features at bottom, then Characteristics, then Story at top.
  let bottom = L.bottom;

  // Helper: draw a box with heading, rule, rows. Returns the box's height.
  function drawBox(x, y, w, heading, rows) {
    const count = rows.length;
    const boxH = L.box_pad + count * L.row;
    g.add(panel(engine, [x, y, w, boxH], { style: L.box }));
    g.add(label(engine, [x + L.pad_x, y + L.head_y], heading, { ink: L.head_ink }));
    g.add(engine.draw.rect('page', x + L.pad_x, y + L.rule_y, w - 2 * L.pad_x, 1, parseInt(L.rule_ink.slice(1), 16), 1));
    for (let i = 0; i < count; i++) {
      const row = rows[i];
      if (row !== '') {
        g.add(label(engine, [x + L.pad_x, y + L.first_row + i * L.row], row));
      }
    }
    return boxH;
  }

  // Draw Special features at bottom (if it has rows)
  if (specialCount > 0) {
    const spH = drawBox(L.x, bottom - (L.box_pad + specialCount * L.row), L.w, T.special, specialWrapped);
    bottom = bottom - spH - L.between;
  }

  // Draw Characteristics above (if it has rows)
  if (charCount > 0) {
    const chH = drawBox(L.x, bottom - (L.box_pad + charCount * L.row), L.w, T.chars, charWrapped);
    bottom = bottom - chH - L.between;
  }

  // Story box: from y = L.story_y down to bottom
  const storyBoxH = bottom - L.story_y;
  // fit = max(1, floor((h - L.first_row - L.foot_pad) / L.row) + 1)
  const storyFit = Math.max(1, Math.floor((storyBoxH - L.first_row - L.foot_pad) / L.row) + 1);
  const maxStoryTop = Math.max(0, storyRows.length - storyFit);

  g.add(panel(engine, [L.x, L.story_y, L.w, storyBoxH], { style: L.box }));
  g.add(label(engine, [L.x + L.pad_x, L.story_y + L.head_y], T.story, { ink: L.head_ink }));
  g.add(engine.draw.rect('page', L.x + L.pad_x, L.story_y + L.rule_y, L.w - 2 * L.pad_x, 1, parseInt(L.rule_ink.slice(1), 16), 1));

  // Story content group (separate for scrolling)
  let storyGroup = null;
  let storyTop = 0;

  function drawStoryContent(top) {
    if (storyGroup) storyGroup.destroy();
    storyGroup = group();
    const rowsToShow = storyRows.slice(top, top + storyFit);
    for (let i = 0; i < rowsToShow.length; i++) {
      const row = rowsToShow[i];
      if (row !== '') {
        storyGroup.add(label(engine, [L.x + L.pad_x, L.story_y + L.first_row + i * L.row], row));
      }
    }
    // More marks
    if (top > 0) {
      storyGroup.add(label(engine, [L.more_x, L.story_y + L.first_row], engine.content.layouts.parts.more_up, { ink: L.soft }));
    }
    if (top < maxStoryTop) {
      storyGroup.add(label(engine, [L.more_x, L.story_y + L.first_row + (storyFit - 1) * L.row], engine.content.layouts.parts.more_down, { ink: L.soft }));
    }
    return storyGroup;
  }

  drawStoryContent(0);

  // Money line (shop only)
  if (shop) {
    g.add(label(engine, L.money, c.money, { ink: c.red ? L.short_ink : L.ink }));
  }

  function close() {
    if (storyGroup) storyGroup.destroy();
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
      if (action === 'up' || action === 'down') {
        if (storyRows.length > storyFit) {
          if (action === 'down' && storyTop < maxStoryTop) {
            storyTop++;
          } else if (action === 'up' && storyTop > 0) {
            storyTop--;
          }
          drawStoryContent(storyTop);
        }
        return;
      }
      origPress(action);
    };
  });
}

/** Replace {k} placeholders in s with String(v). */
function fill(s, v) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
}

/** Wrap text into rows of at most `cols` letters. */
function wrap(text, cols) {
  const out = [];
  let row = '';
  for (const w of text.split(' ')) {
    if (!row) row = w;
    else if (row.length + 1 + w.length <= cols) row += ' ' + w;
    else {
      out.push(row);
      row = w;
    }
  }
  if (row) out.push(row);
  while (out.length > 0 && out[out.length - 1] === '') out.pop();
  return out;
}
