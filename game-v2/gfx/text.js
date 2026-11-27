// gfx/text.js: all the game's text, in one bitmap font (page D32).
// Press Start 2P as a bitmap: every letter FONT.size px square, the same in every browser. It keeps the list of what it has drawn
// so the tests can read the screen (drawn()). It never wraps: rows break only at '\n' (wrapping belongs to core/textfit.js).
import {FONT} from '../config.js';

// The widest row of str, in pixels: every letter is FONT.size wide.
function widthOf(str) {
  return Math.max(0, ...String(str).split('\n').map(row => [...row].length * FONT.size));
}

// '#rrggbb' or a number, as the number Phaser's tint wants.
function inkOf(ink) {
  if (typeof ink === 'number' && Number.isInteger(ink) && ink >= 0 && ink <= 0xffffff) return ink;
  if (typeof ink === 'string' && /^#[0-9a-fA-F]{6}$/.test(ink)) return parseInt(ink.slice(1), 16);
  throw new Error(`unknown ink: "${ink}"`);
}

export function createText(screen) {
  const items = [];   // every text written and not destroyed, in the order written

  // Throw before anything is drawn, so a bad string leaves no half-made text behind.
  function checkLetters(str) {
    if (typeof str !== 'string') throw new Error(`text is not a string: "${str}"`);
    const chars = screen.scene.cache.bitmapFont.get(FONT.key).data.chars;   // keyed by char code (RetroFont.Parse)
    for (const ch of str) {
      if (ch === '\n') continue;
      if (ch.length !== 1 || !chars[ch.charCodeAt(0)]) throw new Error(`no letter in the font: "${ch}"`);
    }
  }

  // Where the text's top-left really is: for right-aligned text x is the right edge.
  function place(item) {
    item.obj.setPosition(item.right ? item.x - widthOf(item.text) : item.x, item.y);
  }

  function write(layer, x, y, str, opts = {}) {
    const lay = screen.layer(layer);   // throws for an unknown name
    checkLetters(str);
    const tint = opts.ink === undefined ? null : inkOf(opts.ink);

    // The font's own lineSpacing puts rows FONT.line apart, so no spacing is added here.
    const obj = screen.scene.add.bitmapText(0, 0, FONT.key, str);
    obj.setOrigin(0, 0);
    if (tint !== null) obj.setTint(tint);
    lay.add(obj);

    const item = {obj, layer, x, y, text: str, right: !!opts.right, shown: true, dead: false};
    place(item);
    items.push(item);

    return {
      set(next) {
        if (item.dead) return;
        checkLetters(next);
        item.text = next;
        obj.setText(next);
        place(item);   // a right-aligned text keeps its right edge
      },
      move(nx, ny) {
        if (item.dead) return;
        item.x = nx;
        item.y = ny;
        place(item);
      },
      show(on) {
        if (item.dead) return;
        item.shown = !!on;
        obj.setVisible(item.shown);
      },
      destroy() {
        if (item.dead) return;
        item.dead = true;
        obj.destroy();
        items.splice(items.indexOf(item), 1);
      },
    };
  }

  // Fresh objects each call, so a caller cannot change the list by changing what it was given.
  function drawn() {
    return items.filter(item => item.shown).map(item => {
      const rows = item.text.split('\n');
      const w = widthOf(item.text);
      return {
        text: item.text,
        rows,
        x: item.right ? item.x - w : item.x,
        y: item.y,
        w,
        h: rows.length * FONT.line - (FONT.line - FONT.size),
        layer: item.layer,
      };
    });
  }

  return {write, drawn, width: widthOf};
}
