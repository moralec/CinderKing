// systems/talk.js - the conversation box (APPENDIX-D D19): pages, a choice of replies, a hint over the map.
// Draws the box and takes keys; never chooses what is said or changes state, so the runner and story stay in charge.
import { fitPage } from '../core/textfit.js';
import { colour } from '../core/colour.js';

/** Layout colours are '#rrggbb' strings; engine.draw wants numbers. */
function hex(s) {
  return typeof s === 'number' ? s : colour(s);
}

export function createTalk(engine) {
  const layout = engine.content.layouts.talk;
  const measure = layout.measure;
  const cast = engine.content.cast;
  const ink = hex(layout.ink);
  let openFlag = false;
  let handles = [];
  // The face holds still through a conversation (step 877; the author, 29 Nov): with measure.stick_ms set, the box keeps its top
  // (null: none yet) while each new say or choose opens within stick_ms of the last box closing; it may grow taller, never shorter.
  let stickTop = null;
  let closedAt = -Infinity;
  // the face holds only with stick_ms and a clock to time it (an engine without a clock, as in the older tests, never sticks)
  const sticks = () => measure.stick_ms != null && !!engine.clock;

  function destroyAll() {
    for (const h of handles) h.destroy();
    handles = [];
  }

  // One box at a time: a second say/choose would draw over the first and steal its keys.
  function claim() {
    if (openFlag) throw new Error('the talk box is already open');
    if (!sticks()) stickTop = null;
    else if (engine.clock.now() - closedAt > measure.stick_ms) stickTop = null;
  }

  /** Mark the box closed (the start of the stick_ms time). No clock is read without stick_ms. */
  function closed() {
    if (sticks()) closedAt = engine.clock.now();
  }

  /** The speaker's name and whether a face is drawn, for a page said by `who`. */
  function speakerOf(page, who) {
    const isNarration = page !== null && typeof page === 'object';
    if (isNarration || !who) return { name: null, hasFace: false };
    const speaker = who === cast.hero.id ? cast.hero : cast.people[who];
    if (!speaker) throw new Error('unknown person: "' + who + '"');
    return { name: speaker.short || speaker.name, hasFace: Boolean(speaker.portrait) };
  }

  /** The top a page's box needs (as drawPage would draw it alone). */
  function topOf(page, who, replies = []) {
    const { name, hasFace } = speakerOf(page, who);
    const text = page !== null && typeof page === 'object' ? page.text : (page || '');
    return fitPage({ name, text, replies, face: hasFace }, measure).top;
  }

  /** The (i) help tab above the box (layouts talk.help): a dark tab, a gold disc with its letter, the rows. */
  function drawHelp(rows, boxTop) {
    const H = layout.help;
    const h = 2 * H.pad + rows.length * H.row - 3;
    const top = boxTop - 1 - H.gap - h;
    handles.push(engine.draw.box('box', H.x, top, H.w, h, { fill: hex(H.fill), edge: hex(H.edge), alpha: H.alpha, radius: H.radius }));
    const B = H.badge, bx = H.x + B.x, by = top + Math.floor((h - B.size) / 2);
    handles.push(engine.draw.box('box', bx, by, B.size, B.size, { fill: hex(B.fill), edge: hex(B.edge), radius: B.size / 2 }));
    handles.push(engine.text.write('box', bx + 2, by + 2, B.text, { ink: hex(B.ink) }));
    rows.forEach((r, i) => handles.push(engine.text.write('box', H.x + H.text_x, top + H.pad + i * H.row, r, { ink: hex(H.ink) })));
  }

  /** Draw one page (with the replies under it when given). Returns what choose needs to place the cursor. */
  async function drawPage(page, who, mood, replies = [], help = null, more = null) {
    // A {text} page (narration) or a string with no who has no speaker: no name, no face.
    const isNarration = page !== null && typeof page === 'object';
    const text = isNarration ? page.text : (page || '');

    let speaker = null;
    if (!isNarration && who) {
      speaker = who === cast.hero.id ? cast.hero : cast.people[who];
      if (!speaker) throw new Error('unknown person: "' + who + '"');
    }
    const name = speaker ? (speaker.short || speaker.name) : null;
    const hasFace = Boolean(speaker && speaker.portrait);

    let moodVal = null;
    if (hasFace) {
      const moods = speaker.moods || ['calm'];
      moodVal = mood == null ? moods[0] : mood;
      if (!moods.includes(moodVal)) throw new Error('no mood "' + moodVal + '" for "' + who + '"');
    }

    // fitPage sees the replies so the box grows tall enough to hold them.
    const fit = fitPage({ name, text, replies, face: hasFace }, measure);
    if (!fit.fits) throw new Error('page does not fit the box: "' + text + '"');

    // The portrait must be loaded before draw.image can use its key.
    let faceKey = null;
    let faceOk = false;
    if (fit.face) {
      faceKey = 'face:' + who + ':' + moodVal;
      // engine audit E1: a face that fails to load is left out (as the journal does), the page still shown: before, the say
      // was aborted and a picture shown with these words stayed up
      try { await engine.screen.loadImage(faceKey, speaker.portrait + '-' + moodVal + '.png'); faceOk = true; }
      catch (e) { console.warn('talk: the face ' + faceKey + ' did not load: ' + (e && e.message)); }
    }

    // With stick_ms, the box keeps the conversation's top (or grows taller): its bottom stays at measure.bottom.
    let top = fit.top;
    if (sticks()) {
      if (stickTop != null) top = Math.min(top, stickTop);
      stickTop = top;
    }
    const h = sticks() ? measure.bottom - top : fit.height;

    // Determine if this is a game-message page (no speaker).
    const isGame = !speaker;
    const G = isGame ? layout.game : null;

    // Draw the box (and the game-message box if applicable).
    if (isGame && G) {
      const styleG = { fill: hex(G.fill), edge: hex(G.edge), alpha: G.alpha, radius: layout.box.radius };
      handles.push(engine.draw.box('box', layout.box.x - 1, top - 1, layout.box.w + 2, h + 2, styleG));
      handles.push(engine.draw.box('box', layout.box.x, top, layout.box.w, h, styleG));
    } else {
      const style = { fill: hex(layout.box.fill), edge: hex(layout.box.edge), radius: layout.box.radius };
      handles.push(engine.draw.box('box', layout.box.x - 1, top - 1, layout.box.w + 2, h + 2, style));
      handles.push(engine.draw.box('box', layout.box.x, top, layout.box.w, h, style));
    }

    if (help) drawHelp(help, top);

    // Row x position helpers.
    const faceX = isGame ? null : (hasFace && who === cast.hero.id && layout.hero_face ? layout.hero_face.x : layout.face.x);
    const faceW = faceX != null ? measure.face : 0;
    const rowXForIndex = (i) => {
      if (isGame) return layout.wide_x;
      if (faceX != null && i < measure.rows_beside) return layout.wide_x;
      return layout.wide_x;
    };

    if (fit.face && !isGame) {
      const fx = faceX;
      const fy = top + layout.face.y;
      handles.push(engine.draw.rect('box', fx - 1, fy - 1, measure.face + 2, measure.face + 2, ink));
      handles.push(engine.draw.rect('box', fx, fy, measure.face, measure.face, hex(layout.face.back)));
      if (faceOk) handles.push(engine.draw.image('box', faceKey, fx, fy));
    }

    // Rows beside the face start at text_x; the rest, or all of them with no face, at wide_x.
    // For game messages, always at wide_x.
    const nameInk = name != null && layout.name_ink ? hex(layout.name_ink) : ink;
    const isHero = who === cast.hero.id;
    // Each row's y: rows `row` apart, plus `measure.gap` above the second paragraph (card V2PG: at most two flush paragraphs)
    const gapPx = measure.gap || 0;
    const rowY = [];
    fit.rows.reduce((y, row, i) => { const at = y + (row.gap ? gapPx : 0); rowY[i] = at; return at + measure.row; }, top + layout.text_y);
    if (isGame && G) {
      // Game message: process all rows together so brackets spanning rows work correctly.
      const ink = hex(G.ink);
      const mark = hex(G.mark);
      // Build the full text and figure out which chars belong to which row.
      let offset = 0;
      let inBracket = false;
      fit.rows.forEach((row, i) => {
        const x = rowXForIndex(i);
        const y = rowY[i];
        const rowText = row.text;
        // Determine bracket state at start of this row.
        // Walk the full text up to this row's start to find bracket state.
        let bracketState = false;
        let pos = 0;
        for (let r = 0; r < i; r++) {
          const prevText = fit.rows[r].text;
          for (let c = 0; c < prevText.length; c++) {
            const ch = prevText[c];
            if (ch === '[') bracketState = true;
            else if (ch === ']') bracketState = false;
          }
          pos += prevText.length;
        }
        bracketState = inBracket;
        // Now process this row's text.
        let cx = x;
        let seg = '';
        let segType = bracketState ? 'mark' : 'normal';
        for (let c = 0; c < rowText.length; c++) {
          const ch = rowText[c];
          if (ch === '[') {
            if (seg) {
              handles.push(engine.text.write('box', cx, y, seg, { ink: segType === 'mark' ? mark : ink }));
              cx += seg.length * 8;
            }
            seg = '';
            segType = 'mark';
            inBracket = true;
          } else if (ch === ']') {
            if (seg) {
              handles.push(engine.text.write('box', cx, y, seg, { ink: segType === 'mark' ? mark : ink }));
              cx += seg.length * 8;
            }
            seg = '';
            segType = 'normal';
            inBracket = false;
          } else {
            seg += ch;
          }
        }
        if (seg) {
          handles.push(engine.text.write('box', cx, y, seg, { ink: segType === 'mark' ? mark : ink }));
          cx += seg.length * 8;
        }
      });
    } else {
      fit.rows.forEach((row, i) => {
        // For hero (Rowan) with face, rows beside face start at wide_x; others at text_x.
        const x = fit.face && i < measure.rows_beside && !isHero ? layout.text_x : layout.wide_x;
        handles.push(engine.text.write('box', x, rowY[i], row.text, { ink: i === 0 && name != null ? nameInk : ink }));
      });
    }

    if (replies.length === 0) return null;

    // The head is whichever is taller, the face or the rows; the rule and replies sit under it.
    const head = Math.max(fit.face ? measure.face : 0, fit.rows.length * measure.row + fit.rows.filter((r) => r.gap).length * gapPx);
    const base = top + measure.pad_top + head;
    const replyInk = isGame && G ? hex(G.ink) : hex(layout.rule.ink);
    handles.push(engine.draw.rect('box', layout.rule.x, base + layout.rule.gap, layout.rule.w, 1, isGame && G ? hex(G.ink) : hex(layout.rule.ink)));
    const replyY = (i) => base + measure.pad_bottom + i * measure.reply;
    const rowInk = isGame && G ? hex(G.ink) : ink;
    // The rows shown, and the ^ and v marks when there are more above or below (14 Dec: more replies than the box holds
    // scroll, as the bag does; the author picked this over cutting the talks). setRows redraws them alone.
    let rowHandles = [];
    const setRows = (list, more) => {
      for (const h of rowHandles) h.destroy();
      rowHandles = list.map((r, i) => engine.text.write('box', layout.reply_x, replyY(i), r, { ink: rowInk }));
      const P = engine.content.layouts.parts, right = layout.rule.x + layout.rule.w;
      if (more && more.up) rowHandles.push(engine.text.write('box', right - engine.text.width(P.more_up), replyY(0), P.more_up, { ink: rowInk }));
      if (more && more.down) rowHandles.push(engine.text.write('box', right - engine.text.width(P.more_down), replyY(list.length - 1), P.more_down, { ink: rowInk }));
    };
    setRows(replies, more);
    handles.push({ destroy: () => { for (const h of rowHandles) h.destroy(); rowHandles = []; } });
    const cursor = engine.text.write('box', layout.cursor.x, replyY(0), layout.cursor.text, { ink: rowInk });
    handles.push(cursor);
    return { cursor, replyY, setRows };
  }

  /** Show a list of pages. Resolves true when every page is turned with A (or pages is empty).
      With opts.skip true, a B press on a drawn page closes the box and resolves false.
      With opts.auto a number of ms (a message after an action: "Game saved."; play notes 7 Dec #7), each drawn page also turns by
      itself once that long has passed on the game's clock; A still turns it at once. No number, or no clock: A only. */
  async function say(pages, who, mood, opts = {}) {
    claim();
    // A string here would be shown one letter a page.
    if (!Array.isArray(pages)) throw new Error('pages is not a list: ' + JSON.stringify(pages));
    if (pages.length === 0) return true;

    const skip = !!opts.skip;
    const auto = typeof opts.auto === 'number' && opts.auto > 0 && engine.clock ? opts.auto : null;
    const help = opts.help || null;
    if (help) for (const r of help) if (String(r).length > layout.help.cols) throw new Error('help row too long: "' + r + '"');

    // Set only once a page is drawn, so an A pressed before that does nothing.
    let turn = null;
    let resolveFn = null;
    let left = false;
    const picked = new Promise((resolve) => { resolveFn = resolve; });
    const mode = {
      name: 'talk',
      press(action) {
        if (action === 'a' && turn) {
          const t = turn;
          turn = null;
          t();
        } else if (action === 'b' && skip && turn) {
          left = true;
          const t = turn;
          turn = null;
          resolveFn(false);
          t(); // let the loop exit so the finally block runs
        }
      },
      // Busy until the page is drawn (a portrait may still be loading): the hook's idle must not say "waiting for a key" while an A
      // would be dropped.
      busy() { return !turn; }
    };
    engine.input.push(mode);
    openFlag = true;
    // Every page of this say at the tallest one's top, so the face holds still from page to page.
    if (sticks()) for (const page of pages) stickTop = Math.min(stickTop ?? Infinity, topOf(page, who));

    let threw = false;
    try {
      for (const page of pages) {
        if (left) throw new Error('left');
        await drawPage(page, who, mood, [], help);
        await new Promise((resolve) => {
          turn = resolve;
          // the page turns by itself after `auto` ms unless A (or B) turned it first
          if (auto != null) engine.clock.after(auto).then(() => { if (turn === resolve) { turn = null; resolve(); } });
        });
        destroyAll();
      }
      resolveFn(true);
    } catch (e) {
      if (!left) throw e;
      threw = true;
    } finally {
      // The same clean-up whether the pages ran out or one threw.
      destroyAll();
      engine.input.pop(mode);
      openFlag = false;
      closed();
    }
    return picked;
  }

  /** Is the box currently shown? */
  function open() {
    return openFlag;
  }

  /** Show `ask` with replies under it. Resolves with the index picked: A the one under the cursor, B the last. */
  async function choose(ask, replies, who = null, mood = null) {
    claim();
    if (!Array.isArray(replies) || replies.length === 0) throw new Error('no replies to choose from');
    // At most replies_max rows show; more scroll under the cursor (14 Dec, from the handheld's log: Mabel's five replies threw
    // "too many replies" and A on her did nothing).
    const max = measure.replies_max, n = replies.length;
    let first = 0;
    const view = () => ({ rows: replies.slice(first, first + max), more: { up: first > 0, down: first + max < n } });

    let drawn = null; // null until the box is drawn (and again once picked), so those keys do nothing
    let at = 0;
    let resolvePick = null;
    const picked = new Promise((resolve) => { resolvePick = resolve; });
    const pick = (i) => { drawn = null; resolvePick(i); };

    const mode = {
      name: 'talk',
      press(action) {
        if (!drawn) return;
        if (action === 'down' || action === 'up') {
          at = (at + (action === 'down' ? 1 : n - 1)) % n;
          const was = first;
          if (at < first) first = at; else if (at >= first + max) first = at - max + 1;
          if (first !== was) { const v = view(); drawn.setRows(v.rows, v.more); }
          drawn.cursor.move(layout.cursor.x, drawn.replyY(at - first));
        } else if (action === 'a') {
          pick(at);
        } else if (action === 'b') {
          pick(n - 1); // the last reply is the way to leave
        }
      },
      busy() { return !drawn; } // as say: busy until the box and its replies are drawn
    };
    engine.input.push(mode);
    openFlag = true;

    try {
      // `ask` null is a page with no speaker and no words: only the replies.
      const page = ask === null ? { text: '' } : ask;
      const v = view();
      drawn = await drawPage(page, ask === null ? null : who, mood, v.rows, null, v.more);
      return await picked;
    } finally {
      drawn = null;
      destroyAll();
      engine.input.pop(mode);
      openFlag = false;
      closed();
    }
  }

  /** A short line over the map, no box and no keys; resolves when it is gone. */
  async function hint(text, ms) {
    const wait = ms == null ? engine.config.HINT_MS : ms;
    const h = layout.hint;
    const w = engine.text.width(text);
    const x = Math.floor((engine.config.SCREEN.W - w) / 2);
    const y = h.y;
    // Its own handles, not the box's: a hint over an open box must leave the box alone.
    const back = engine.draw.rect('box', x - h.pad, y - h.pad, w + 2 * h.pad, engine.config.FONT.size + 2 * h.pad,
      hex(h.back), h.alpha);
    const line = engine.text.write('box', x, y, text, { ink: h.ink });
    try {
      // The game's clock, so a paused game holds the hint too.
      await engine.clock.after(wait);
    } finally {
      line.destroy();
      back.destroy();
    }
  }

  return { say, choose, hint, open };
}
