// pages/parts.js — shared drawing parts for every page (part 1 of 3: group, panel, label, bar).
// Named exports only. Draws only through the engine object it receives.

/**
 * group() — a container that collects handles and destroys them all.
 */
import { colour } from '../core/colour.js';
export function group() {
  const handles = [];
  return {
    add(handle) { handles.push(handle); return handle; },
    destroy() {
      for (const h of handles) { if (h.destroy) h.destroy(); }
      handles.length = 0;
    },
  };
}

/**
 * panel(engine, rect, opts) — one styled box.
 * rect is [x, y, w, h]; opts has {style, layer}.
 */
export function panel(engine, rect, opts) {
  const [x, y, w, h] = rect;
  const layer = opts && opts.layer ? opts.layer : 'page';

  // Resolve style: opts.style or layouts.parts.panel
  const layouts = engine.content.layouts;
  const defStyle = layouts.parts.panel;
  const src = (opts && opts.style) ? opts.style : defStyle;

  const style = {
    fill: hexToNum(src.fill),
    alpha: src.alpha,
    edge: src.edge !== null && src.edge !== undefined ? hexToNum(src.edge) : null,
    radius: src.radius,
  };

  const handle = engine.draw.box(layer, x, y, w, h, style);

  return {
    destroy() { handle.destroy(); },
  };
}

/**
 * label(engine, at, text, opts) — writes text on the screen.
 * at is [x, y]; opts has {ink, right, layer}.
 */
export function label(engine, at, text, opts) {
  const [x, y] = at;
  const layer = opts && opts.layer ? opts.layer : 'page';
  const layouts = engine.content.layouts;

  const ink = (opts && opts.ink) ? opts.ink : layouts.parts.ink;
  const right = opts && opts.right ? opts.right : false;

  const handle = engine.text.write(layer, x, y, text, { ink, right });

  return {
    set(newText) { handle.set(newText); },
    destroy() { handle.destroy(); },
  };
}

/**
 * bar(engine, rect, value, max, ink, opts) — a filled bar with back + fill.
 * rect is [x, y, w, h]; opts has {min, layer}.
 */
export function bar(engine, rect, value, max, ink, opts) {
  const [x, y, w, h] = rect;
  const layer = opts && opts.layer ? opts.layer : 'page';
  const layouts = engine.content.layouts;
  const minPx = opts && opts.min !== undefined ? opts.min : 0;

  const backNum = hexToNum(layouts.parts.back);
  const inkNum = hexToNum(ink);

  // Draw the back first
  const backRect = engine.draw.rect(layer, x, y, w, h, backNum, 1);

  // Compute filled width
  let part = 1;
  if (max != null && max !== 0) {
    part = value / max;
    if (part < 0) part = 0;
    if (part > 1) part = 1;
  }
  let fw = Math.round(w * part);
  if (fw < minPx) fw = minPx;

  let fillHandle = null;

  function computeFw(val, mx) {
    let p = 1;
    if (mx != null && mx !== 0) {
      p = val / mx;
      if (p < 0) p = 0;
      if (p > 1) p = 1;
    }
    let f = Math.round(w * p);
    if (f < minPx) f = minPx;
    return f;
  }

  function drawFill(fw) {
    if (fillHandle) fillHandle.destroy();
    fillHandle = null;
    if (fw > 0) {
      fillHandle = engine.draw.rect(layer, x, y, fw, h, inkNum, 1);
    }
  }

  drawFill(fw);

  return {
    set(val, mx) {
      const newFw = computeFw(val, mx);
      drawFill(newFw);
    },
    destroy() {
      backRect.destroy();
      if (fillHandle) fillHandle.destroy();
    },
  };
}

/**
 * icon(engine, at, id, opts) — load and draw a single image.
 * at is [x, y]; id is 'folder:name' (e.g. 'ui:heart'); opts has {layer}.
 */
export async function icon(engine, at, id, opts) {
  const [x, y] = at;
  const layer = opts && opts.layer ? opts.layer : 'page';
  const colon = id.indexOf(':');
  if (colon < 0) throw new Error(`icon id must include folder: name, got "${id}"`);
  const path = 'assets/' + id.slice(0, colon) + '/' + id.slice(colon + 1) + '.png';
  await engine.screen.loadImage(id, path);
  const handle = engine.draw.image(layer, id, x, y);
  return {
    destroy() { handle.destroy(); },
  };
}

/**
 * portrait(engine, at, who, mood, opts) — load and draw a 64x64 face.
 * at is [x, y]; who is a person id; mood defaults to 'calm'; opts has {layer}.
 */
export async function portrait(engine, at, who, mood, opts) {
  const [x, y] = at;
  const layer = opts && opts.layer ? opts.layer : 'page';
  const cast = engine.content.cast;
  const p = who === cast.hero.id ? cast.hero : cast.people[who];
  if (!p) throw new Error(`portrait: no such person in cast: "${who}"`);
  const m = mood === null || mood === undefined ? 'calm' : mood;
  const key = 'portrait:' + who + ':' + m;
  await engine.screen.loadImage(key, p.portrait + '-' + m + '.png');
  const handle = engine.draw.image(layer, key, x, y);
  return {
    destroy() { handle.destroy(); },
  };
}

/**
 * sprite(engine, at, sheet, frame, scale, opts) — load a sheet and draw a frame.
 * at is [x, y]; sheet is the path of the sheet; frame is the frame index;
 * scale defaults to 1; opts has {layer}.
 */
export async function sprite(engine, at, sheet, frame, scale, opts) {
  const [x, y] = at;
  const layer = opts && opts.layer ? opts.layer : 'page';
  const s = scale === undefined ? 1 : scale;
  const fw = engine.content.cast.frame.w;
  const fh = engine.content.cast.frame.h;
  await engine.screen.loadSheet(sheet, sheet, fw, fh);
  const handle = engine.draw.sprite(layer, sheet, frame, x, y, {scale: s});
  return {
    destroy() { handle.destroy(); },
  };
}

/**
 * list(engine, rect, rows, opts) — a scrollable list with a cursor.
 * rect is [x, y, w, h]; rows is an array of strings;
 * opts has {visible, gap, layer}. gap defaults to layouts.parts.row,
 * visible to Math.floor(h / gap).
 * Returns {index(), move(d), setIndex(i), setRows(rows), destroy()}.
 */
export function list(engine, rect, rows, opts) {
  const [x, y, w, h] = rect;
  const layer = opts && opts.layer ? opts.layer : 'page';
  const layouts = engine.content.layouts;

  const gap = opts && opts.gap !== undefined ? opts.gap : layouts.parts.row;
  const visible = opts && opts.visible !== undefined ? opts.visible : Math.floor(h / gap);
  // where the ^ and v markers end (right-aligned): the rect's right edge, unless the page keeps them in a column of their own
  // beyond its rows (opts.moreRight), so a row that fills the rect (the Items page's "x2") is not written over
  const moreRight = opts && opts.moreRight !== undefined ? opts.moreRight : x + w;

  let top = 0;
  let cursor = 0;
  let handles = [];

  function clearHandles() {
    for (const h of handles) { if (h.destroy) h.destroy(); }
    handles.length = 0;
  }

  function adjustTop() {
    if (rows.length === 0) return;
    if (cursor < top) {
      top = cursor;
    } else if (cursor > top + visible - 1) {
      top = cursor - visible + 1;
    }
    // Clamp top to valid range
    if (rows.length <= visible) {
      top = 0;
    } else {
      const maxTop = rows.length - visible;
      if (top > maxTop) top = maxTop;
      if (top < 0) top = 0;
    }
  }

  function writeLines() {
    clearHandles();

    // Write visible row lines
    for (let i = 0; i < visible; i++) {
      const rowIdx = top + i;
      const ry = y + i * gap;
      if (rowIdx >= rows.length) break; // no more rows to show
      let text = rows[rowIdx];
      let prefix = layouts.parts.blank;
      if (rowIdx === cursor) {
        prefix = layouts.parts.cursor;
      }
      const handle = engine.text.write(layer, x, ry, prefix + text, { ink: layouts.parts.ink, right: false });
      handles.push(handle);
    }

    // Write more_up arrow (right-aligned at rect right edge)
    const moreUpText = top > 0 ? layouts.parts.more_up : '';
    const moreUpHandle = engine.text.write(layer, moreRight, y, moreUpText, { right: true });
    handles.push(moreUpHandle);

    // Write more_down arrow (right-aligned at last visible row)
    const lastVisibleRow = top + visible - 1;
    const moreDownText = lastVisibleRow < rows.length - 1 ? layouts.parts.more_down : '';
    const moreDownY = y + (visible - 1) * gap;
    const moreDownHandle = engine.text.write(layer, moreRight, moreDownY, moreDownText, { right: true });
    handles.push(moreDownHandle);
  }

  writeLines(); // initial draw

  return {
    index() {
      if (rows.length === 0) return 0;
      return cursor;
    },
    move(d) {
      if (rows.length === 0) return;
      cursor = cursor + d;
      // Wrap
      if (cursor < 0) cursor = rows.length - 1;
      if (cursor >= rows.length) cursor = 0;
      adjustTop();
      writeLines();
    },
    // straight to row i (wrapped as move would), drawn once (engine audit F11: the start menu moved one row at a time)
    setIndex(i) {
      if (rows.length === 0) return;
      cursor = ((i % rows.length) + rows.length) % rows.length;
      adjustTop();
      writeLines();
    },
    setRows(newRows) {
      rows = newRows;
      if (cursor >= rows.length) {
        cursor = rows.length - 1;
        if (cursor < 0) cursor = 0;
      }
      adjustTop();
      writeLines();
    },
    destroy() {
      clearHandles();
    },
  };
}

/**
 * textBlock(engine, rect, heading, text, opts) — heading with rule, wrapped text.
 * rect is [x, y, w, h]; opts has {layer, gap, char, style}.
 * Returns {rows, cut, destroy()}.
 */
export function textBlock(engine, rect, heading, text, opts) {
  const [x, y, w, h] = rect;
  const layer = opts && opts.layer ? opts.layer : 'page';
  const layouts = engine.content.layouts;

  const gap = opts && opts.gap !== undefined ? opts.gap : layouts.parts.row;
  const char = opts && opts.char !== undefined ? opts.char : 8;

  // Resolve style colours: missing ones default to layouts.parts.ink
  let style = opts && opts.style ? opts.style : {};
  const styleHeading = style.heading ? style.heading : layouts.parts.ink;
  const styleRule = style.rule ? style.rule : layouts.parts.ink;
  const styleInk = style.ink ? style.ink : layouts.parts.ink;

  const handles = [];

  // 1. Write heading
  const headingHandle = engine.text.write(layer, x, y, heading, {ink: styleHeading, right: false});
  handles.push(headingHandle);

  // 2. Write rule under heading
  const ruleHandle = engine.draw.rect(layer, x, y + gap - 2, w, 1, hexToNum(styleRule), 1);
  handles.push(ruleHandle);

  // Handle missing or empty text
  if (!text || text.length === 0) {
    return {
      rows: 0,
      cut: false,
      destroy() {
        for (const h of handles) { if (h.destroy) h.destroy(); }
        handles.length = 0;
      },
    };
  }

  // Compute cols (letters per row) and max visible rows
  const cols = Math.floor(w / char);
  const max = Math.floor((h - gap - 2) / gap);

  // Split text into lines by \n and build rows
  const lines = text.split('\n');
  const allRows = [];

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];

    // Empty line from \n\n: creates an empty row
    if (line === '') {
      allRows.push('');
      continue;
    }

    // Split line into words
    const words = line.split(' ');
    let currentRow = '';

    for (let wi = 0; wi < words.length; wi++) {
      const word = words[wi];

      // Single word longer than cols: cut into pieces
      if (word.length > cols) {
        // Flush current row first
        if (currentRow !== '') {
          allRows.push(currentRow);
          currentRow = '';
        }
        // Cut word into pieces
        let remaining = word;
        while (remaining.length > 0) {
          const piece = remaining.slice(0, cols);
          allRows.push(piece);
          remaining = remaining.slice(piece.length);
        }
      } else {
        // Try to fit word on current row
        const testRow = currentRow === '' ? word : currentRow + ' ' + word;
        if (testRow.length <= cols) {
          currentRow = testRow;
        } else {
          // Start new row
          if (currentRow !== '') {
            allRows.push(currentRow);
          }
          currentRow = word;
        }
      }
    }

    // Flush remaining
    if (currentRow !== '') {
      allRows.push(currentRow);
    }
  }

  let cut = false;
  const rows = [];

  for (let ri = 0; ri < allRows.length; ri++) {
    if (ri < max) {
      rows.push(allRows[ri]);
    } else {
      cut = true;
      break;
    }
  }

  if (cut && rows.length > 0) {
    // Truncate last row text: cut to cols-3 chars, remove trailing spaces, add "..."
    const lastRow = rows[rows.length - 1];
    const truncated = lastRow.slice(0, cols - 3);
    const trimmed = truncated.replace(/\s+$/, '');
    rows[rows.length - 1] = trimmed + '...';
  }

  // Write text rows
  const firstRowY = y + gap + 2;
  for (let ri = 0; ri < rows.length; ri++) {
    const rowText = rows[ri];
    if (rowText === '') continue; // empty rows: counted but nothing written
    const rowY = firstRowY + ri * gap;
    const handle = engine.text.write(layer, x, rowY, rowText, {ink: styleInk, right: false});
    handles.push(handle);
  }

  return {
    rows: rows.length,
    cut: cut,
    destroy() {
      for (const h of handles) { if (h.destroy) h.destroy(); }
      handles.length = 0;
    },
  };
}

// Convert a colour '#rrggbb' (as layouts.json writes them) to a number 0xRRGGBB. Anything else throws naming it (D0): 'red' was
// read as 0xed and a missing colour as black, with no word.
// the one colour reader (core/colour.js, engine audit H3)
const hexToNum = colour;

// ---- the page kit (engine audit H4, 14 Dec): what the item screen and Gear both drew, written once ----

/**
 * ring(engine, into, x, y, w, h, ink, t) — the cursor's ring round a box: four rects of thickness t, one pixel clear of it,
 * added to the group `into`. ink is a #rrggbb or a number.
 */
export function ring(engine, into, x, y, w, h, ink, t) {
  const k = colour(ink);
  for (const r of [[x - t - 1, y - t - 1, w + 2 * t + 2, t], [x - t - 1, y + h + 1, w + 2 * t + 2, t], [x - t - 1, y - 1, t, h + 2], [x + w + 1, y - 1, t, h + 2]]) {
    into.add(engine.draw.rect('page', r[0], r[1], r[2], r[3], k, 1));
  }
}

/**
 * slotBox(engine, x, y, w, h, full, L) — one slot of a grid: L.slot_fill and L.slot_edge when it holds a thing, else
 * L.empty_fill and L.empty_edge. Returns the box's handle.
 */
export function slotBox(engine, x, y, w, h, full, L) {
  return engine.draw.box('page', x, y, w, h, { fill: colour(full ? L.slot_fill : L.empty_fill), edge: colour(full ? L.slot_edge : L.empty_edge), alpha: 1, radius: 0 });
}

/**
 * choicesBox(engine, into, B, choosing) — the box of choices anchored at B.right, B.bottom (pad_x, pad_top, pad_bottom, row),
 * one row an option, the cursor on choosing.at; an option with grey: true in the soft ink. Added to the group `into`.
 */
export function choicesBox(engine, into, B, choosing) {
  const P = engine.content.layouts.parts;
  const wide = Math.max(...choosing.opts.map((o) => o.text.length)) + 1;
  const w = B.pad_x * 2 + wide * 8, h = B.pad_top + choosing.opts.length * B.row + B.pad_bottom;
  const x = B.right - w, y = B.bottom - h;
  into.add(panel(engine, [x, y, w, h], { style: P.card }));
  choosing.opts.forEach((o, k) => {
    const ink = o.grey ? P.soft : undefined;
    into.add(label(engine, [x + B.pad_x, y + B.pad_top + k * B.row], (k === choosing.at ? P.cursor : P.blank) + o.text, ink ? { ink } : undefined));
  });
}

/**
 * choiceKey(choosing, action) — a key in the box of choices: up and down move the cursor ('moved'), B closes it ('closed'),
 * A returns the option picked ({pick}); any other key does nothing (null).
 */
export function choiceKey(choosing, action) {
  const n = choosing.opts.length;
  if (action === 'up') { choosing.at = Math.max(0, choosing.at - 1); return 'moved'; }
  if (action === 'down') { choosing.at = Math.min(n - 1, choosing.at + 1); return 'moved'; }
  if (action === 'b') return 'closed';
  if (action === 'a') return { pick: choosing.opts[choosing.at] };
  return null;
}

/**
 * frame(engine, into, L, title) — a full page's frame: the ground (L.ground) over the screen, the panel (L.panel) and the strip
 * (L.strip) as cards, and the title (at L.title, in the title ink). Added to the group `into`. Shared by the item screen, Gear and
 * the sheet (engine audit H4b).
 */
export function frame(engine, into, L, title) {
  const P = engine.content.layouts.parts;
  into.add(engine.draw.rect('page', 0, 0, engine.config.SCREEN.W, engine.config.SCREEN.H, colour(L.ground), 1));
  into.add(panel(engine, L.panel, { style: P.card }));
  into.add(panel(engine, L.strip, { style: P.card }));
  into.add(label(engine, L.title, title, { ink: P.title_ink }));
}

/**
 * gridStep(k, n, cols, action) — the cursor's next cell in a grid of n things, cols wide, read left to right: left and right step
 * one (stopping at the ends), up and down a row; down from a short last-but-one row lands on the last thing. The same k when it
 * cannot move (the caller decides what an edge does: the item screen's button, Gear's places). (engine audit H4b)
 */
export function gridStep(k, n, cols, action) {
  if (action === 'left') return Math.max(0, k - 1);
  if (action === 'right') return Math.min(n - 1, k + 1);
  if (action === 'up') return k - cols >= 0 ? k - cols : k;
  if (action === 'down') {
    if (k + cols < n) return k + cols;
    if (Math.floor(k / cols) < Math.floor((n - 1) / cols)) return n - 1;
  }
  return k;
}
