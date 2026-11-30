// Every menu screen in one inline style (the author, 29 Nov: "Let's draw all inline"): a panel and a bottom strip, choices inside the
// box that asks, keys always in the strip. Drawn at the game's 320x240 with its font (board/designs/item-card-v2/font.png), at 3x.
const CHARS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~…—–‘’“”•▶→←↑↓éèàçêëïôöüñáíóú·×♥★";
const S = 3;
const C = { ground: '#c8d2b8', card: '#f8f8e8', edge: '#203020', ink: '#203020', soft: '#587058', title: '#8a4a1c', slot: '#e4ead8', dot: '#98a890', gold: '#e0b030', red: '#8a2a1c', rule: '#c0604a', hp: '#58a048', xp: '#e0b030' };
const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(src); i.src = src; });
const tinted = {}; let FONT; const IM = {};
function fontIn(color) { if (tinted[color]) return tinted[color]; const c = document.createElement('canvas'); c.width = FONT.width; c.height = FONT.height;
  const x = c.getContext('2d'); x.drawImage(FONT, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return (tinted[color] = c); }
function T(ctx, s, x, y, color = C.ink) { const f = fontIn(color); [...s].forEach((ch, i) => { const k = CHARS.indexOf(ch); if (k < 0) return;
  ctx.drawImage(f, (k % 16) * 8, Math.floor(k / 16) * 8, 8, 8, (x + i * 8) * S, y * S, 8 * S, 8 * S); }); }
function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x * S, y * S, w * S, h * S); }
function panel(ctx, x, y, w, h) { R(ctx, x, y, w, h, C.edge); R(ctx, x + 2, y + 2, w - 4, h - 4, C.card); }
function wrap(s, cols) { const out = []; let line = ''; for (const w of s.split(' ')) { if ((line + ' ' + w).trim().length > cols) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; }
function pic(ctx, name, x, y, size = 16) { const im = IM[name]; if (!im) return; const k = Math.min(size / im.width, size / im.height); const w = Math.round(im.width * k), h = Math.round(im.height * k);
  ctx.drawImage(im, (x + (size - w) / 2) * S, (y + (size - h) / 2) * S, w * S, h * S); }
function slot(ctx, x, y, thing, on, count) {
  if (thing) { R(ctx, x, y, 26, 26, C.edge); R(ctx, x + 1, y + 1, 24, 24, C.card); pic(ctx, thing, x + 5, y + 5); if (count) T(ctx, String(count), x + 18, y + 18); }
  else { R(ctx, x, y, 26, 26, C.dot); R(ctx, x + 1, y + 1, 24, 24, C.slot); }
  if (on) { ctx.strokeStyle = C.gold; ctx.lineWidth = 2 * S; ctx.strokeRect((x - 2) * S, (y - 2) * S, 30 * S, 30 * S); }
}
function grid(ctx, x, y, things, cols, rows, cur) { for (let k = 0; k < cols * rows; k++) { const t = things[k] || []; slot(ctx, x + (k % cols) * 32, y + Math.floor(k / cols) * 32, t[0], k === cur, t[1]); } }
function bar(ctx, x, y, w, frac, c) { R(ctx, x, y, w, 7, C.edge); R(ctx, x + 1, y + 1, w - 2, 5, '#fff'); R(ctx, x + 1, y + 1, Math.round((w - 2) * frac), 5, c); }
// the frame every menu screen shares: the ground, the panel with its title, the strip with two lines and the keys
function frame(title, l1, l2, keys) {
  const cv = document.createElement('canvas'); cv.width = 320 * S; cv.height = 240 * S; const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  R(ctx, 0, 0, 320, 240, C.ground); panel(ctx, 4, 4, 312, 170); if (title) T(ctx, title, 12, 12, C.title);
  panel(ctx, 4, 178, 312, 58); T(ctx, l1 || '', 12, 186); T(ctx, l2 || '', 12, 198); T(ctx, keys || '', 12, 220, C.soft);
  return [cv, ctx];
}
function list(ctx, x, y, rows, cur, gap = 14) { rows.forEach((r, i) => { if (i === cur) T(ctx, '▶', x, y + i * gap); T(ctx, r, x + 12, y + i * gap); }); }
const SCREENS = [
  ['Menu', 'Start opens it: the same panel and strip, Rowan beside the list', () => { const [cv, c] = frame('MENU', 'What you carry, and what is', 'worn on the Gear page.', 'A open   B back');
    list(c, 20, 32, ['BAG', 'GEAR', 'JOURNAL', 'CHARACTER', 'SAVE'], 0, 18); R(c, 150, 26, 1, 140, C.dot);
    c.drawImage(IM['rowan-calm'], 166 * S, 30 * S, 64 * S, 64 * S); T(c, 'Rowan', 240, 34); T(c, 'Level 1', 240, 48, C.soft);
    T(c, 'HP', 166, 108); bar(c, 190, 108, 80, 1, C.hp); T(c, '12', 276, 108); T(c, 'XP', 166, 122); bar(c, 190, 122, 80, 0.28, C.xp); T(c, '85', 276, 122, C.soft);
    pic(c, 'coin', 166, 138, 8); T(c, '22 gp', 178, 138); return cv; }],
  ['My bag', 'Menu → Bag. Nothing he wears is here', () => { const [cv, c] = frame('MY BAG', 'Potion of Healing x2', 'Heals 2d4+2 HP.', 'A drink   START look closer   B back');
    grid(c, 16, 32, [['healing-draught', 2], ['note'], ['jays-feather']], 6, 3, 0); pic(c, 'coin', 216, 34, 8); T(c, '22 gp', 228, 34); T(c, '3 things', 216, 48, C.soft); return cv; }],
  ['Talking to Mabel Fenn', 'The store opens from her replies, inside her talk box', () => {
    const cv = document.createElement('canvas'); cv.width = 320 * S; cv.height = 240 * S; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    R(c, 0, 0, 320, 240, '#7a8a6a'); panel(c, 4, 60, 312, 176); c.drawImage(IM['mabel-fenn-calm'], 12 * S, 68 * S, 64 * S, 64 * S);
    T(c, 'Mabel Fenn', 86, 70, C.title); T(c, 'Something you need,', 86, 84); T(c, 'or something to sell?', 86, 96); R(c, 12, 140, 296, 1, C.dot);
    list(c, 12, 148, ["I'd like to buy", "I'd like to sell", 'See you, Mabel'], 0, 16); T(c, 'A choose   B leave', 12, 220, C.soft); return cv; }],
  ["Fenn's store", '"I\'d like to buy": the same screen, her wares', () => { const [cv, c] = frame("FENN'S STORE", 'Dagger                       2 gp', 'Dmg 1d4+3, was 1d8+3. Light.', 'A buy   START look closer   B close');
    grid(c, 16, 32, [['dagger'], ['rapier'], ['leather-armor'], ['shield'], ['healing-draught'], ['bottle']], 6, 3, 0); pic(c, 'coin', 216, 34, 8); T(c, '22 gp', 228, 34); return cv; }],
  ['Selling: asked in the strip', '"I\'d like to sell": his bag; A asks before money changes hands', () => { const [cv, c] = frame('MY BAG', 'Sell the Potion of Healing', 'to Mabel for 25 gp?', 'A yes   B no');
    grid(c, 16, 32, [['healing-draught', 2], ['jays-feather']], 6, 3, 0); pic(c, 'coin', 216, 34, 8); T(c, '22 gp', 228, 34); T(c, 'Selling', 216, 48, C.soft); return cv; }],
  ["The Kettle's barrel", 'Searching a barrel, crate or sack', () => { const [cv, c] = frame("THE KETTLE'S BARREL", 'Old pennies x3', 'Three towers on the back.', 'A take   START look closer   B close');
    grid(c, 16, 32, [['coin', 3], ['note'], ['bottle']], 6, 2, 0); panel(c, 16, 104, 186, 20); T(c, 'TAKE ALL', 77, 110); T(c, 'In my bag', 216, 34, C.soft); T(c, '3 things', 216, 48); return cv; }],
  ['Gear', 'The paper doll; A on a place shows what fits it', () => { const [cv, c] = frame('GEAR', 'RIGHT HAND  Rapier', 'Dmg 1d8+3 piercing.', 'A choose   START look closer   B back');
    R(c, 12, 24, 134, 140, '#ece6d0'); const X = [16, 49, 82, 115], Y = [28, 62, 96, 130];
    const at = { '1,0': 'leather-armor', '0,1': 'shield', '3,1': 'rapier' };
    for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { if ((r === 1 || r === 2) && (q === 1 || q === 2)) continue; slot(c, X[q], Y[r], at[q + ',' + r], q === 3 && r === 1); }
    c.drawImage(IM.rowan2x, 60 * S, 58 * S, 38 * S, 74 * S);
    T(c, 'Right hand', 158, 30, C.soft); grid(c, 158, 44, [['rapier'], ['dagger']], 4, 2, -1); T(c, 'AC 13  Hit +5', 158, 120); T(c, 'Dmg 1d8+3', 158, 134); return cv; }],
  ['Look closer', 'START on any thing: the approved card\'s parts, in the shared frame', () => { const [cv, c] = frame('', 'In a fight: Item, then A.', '', 'B back');
    pic(c, 'healing-draught', 12, 10, 24); T(c, 'Potion of Healing', 44, 12, C.title); T(c, 'Potion', 44, 24, C.soft);
    T(c, 'Story', 12, 44, C.red); R(c, 12, 54, 296, 1, C.rule);
    wrap('A red liquid in a small glass bottle; it glimmers when shaken. Herbwives brew it from moonpetal and yarrow, and no two taste alike, but all of them taste bad.', 37).forEach((r, i) => T(c, r, 12, 60 + i * 11));
    T(c, 'Characteristics', 12, 126, C.red); R(c, 12, 136, 296, 1, C.rule); T(c, 'Heals 2d4 + 2', 12, 142); T(c, 'Weight 1/2 lb', 12, 154); return cv; }],
  ['Journal', 'Menu → Journal: the quests, the chosen one\'s steps in the strip', () => { const [cv, c] = frame('JOURNAL', "Orwyn's three things. I have", 'the key and the moonpetal.', 'A open   B back');
    T(c, 'Main', 12, 30, C.soft); list(c, 12, 44, ['Lost Things'], 0); T(c, 'Side', 12, 70, C.soft); list(c, 12, 84, ['Rats in the Kettle', 'Keepsakes  2/3'], -1); return cv; }],
  ['Character', 'Menu → Character', () => { const [cv, c] = frame('ROWAN, RANGER', 'Level 1. 215 XP to level 2.', '', 'B back');
    c.drawImage(IM['rowan-calm'], 12 * S, 26 * S, 64 * S, 64 * S); T(c, 'Level 1', 86, 30); T(c, 'HP', 86, 46); bar(c, 110, 46, 80, 1, C.hp); T(c, '12/12', 196, 46);
    T(c, 'XP', 86, 60); bar(c, 110, 60, 80, 0.28, C.xp); T(c, '85/300', 196, 60);
    [['STR', '16 +3'], ['DEX', '14 +2'], ['CON', '15 +2'], ['INT', ' 9 -1'], ['WIS', '13 +1'], ['CHA', '11 +0']].forEach(([a, b], i) => { T(c, a, 12, 100 + i * 11, C.soft); T(c, b, 44, 100 + i * 11); });
    [['Attack', '+5'], ['Damage', '1d8+3'], ['Armor Class', '13'], ['Speed', '30 ft']].forEach(([a, b], i) => { T(c, a, 150, 100 + i * 11, C.soft); T(c, b, 254, 100 + i * 11); }); return cv; }],
  ['The bookshelf', 'A shelf: the books; the chosen one\'s line in the strip', () => { const [cv, c] = frame('THE BOOKSHELF', "A watchman's handbook, its", 'corners worn round.', 'A open   B back');
    list(c, 12, 32, ['The Night Watch of Highmarrow', 'Herbs of the Greenway'], 0, 16); return cv; }],
];
(async () => {
  FONT = await load('font.png');
  for (const n of ['healing-draught', 'note', 'jays-feather', 'rapier', 'leather-armor', 'shield', 'dagger', 'coin', 'bottle', 'rowan2x', 'rowan-calm', 'mabel-fenn-calm']) IM[n] = await load(n + '.png').catch(() => null);
  const host = document.getElementById('screens');
  for (const [name, note, draw] of SCREENS) { const f = document.createElement('figure'); f.appendChild(draw()); const cap = document.createElement('figcaption');
    const b = document.createElement('b'); b.textContent = name; cap.appendChild(b); cap.appendChild(document.createTextNode(' · ' + note)); f.appendChild(cap); host.appendChild(f); }
})();
