// atlas.mjs - what the step tests of CK15 share: the Map screen as the player sees it on the 256 x 192 canvas.
// The painted map (192 x 192) is drawn at 32, 0; its 6 x 6 grid of areas starts at 44, 12 and each cell is 28 x 28 pixels.
// Set-up (a new game, travel, a quest played on) goes through the suite's hook; what is under test is read from the screen.
import fs from 'node:fs';
import path from 'node:path';
import { ASSETS, GAME } from './lib.mjs';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const MX = 32, GX = 44, GY = 12, CELL = 28;
export const DARK = [0x10, 0x18, 0x10], RED = [0xc0, 0x38, 0x28], BLUE = [0x28, 0x50, 0xc8], YELLOW = [0xf8, 0xd8, 0x38], CREAM = [0xf8, 0xf8, 0xe8], INK = [0x20, 0x30, 0x20];
export const near = (a, b, d = 40) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < d;
export const lum = (p) => 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2];
/** the top left corner of the cell of area x, y on the canvas */
export const cell = (x, y) => [GX + x * CELL, GY + y * CELL];
/** the game's copy of the painted map is the card's file, byte for byte */
export function sameAsset() {
  const want = fs.readFileSync(path.join(ASSETS, 'aldermoor-map.png')), f = path.join(GAME, 'assets', 'aldermoor-map.png');
  if (!fs.existsSync(f)) return 'assets/aldermoor-map.png is missing: cp plans/ck15-map-screen/assets/aldermoor-map.png assets/';
  return Buffer.compare(fs.readFileSync(f), want) === 0 ? null : 'assets/aldermoor-map.png is not the card\'s file: cp plans/ck15-map-screen/assets/aldermoor-map.png assets/';
}
/** the card's painted map read in the page (not the game's copy): at(x, y) = [r, g, b] of its pixel x, y (0..191) */
export async function painting(t) {
  const px = await t.ev(`new Promise(res => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = 192; c.height = 192;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0); res(Array.from(x.getImageData(0, 0, 192, 192).data)); }; i.onerror = () => res(null); i.src = 'plans/ck15-map-screen/assets/aldermoor-map.png'; })`);
  if (!px) throw new Error('the test could not read plans/ck15-map-screen/assets/aldermoor-map.png');
  return { at: (x, y) => { const o = (y * 192 + x) * 4; return [px[o], px[o + 1], px[o + 2]]; } };
}
/** a new game, no random fights */
export async function newGame(t) { await t.play(); await t.ev('window.__game.actions.setEncounters(false)'); await t.ev('T.shut()'); }
/** START (when the menu is shut), the cursor to Map, A */
export async function openMap(t) { await t.menu('Map'); await t.A(300); }
/** close everything (B until the menu is shut) */
export async function shutAll(t) { await t.ev('T.shut()'); await t.ev('T.idle()'); await sleep(100); }
/** the share of pixels of a canvas box [x, y, w, h] of one screenshot g for which test holds */
export function share(g, [x0, y0, w, h], test) { let n = 0, k = 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { k++; if (test(g.at(x, y))) n++; } return k ? n / k : 0; }
/** mean brightness of a canvas box on the screen, and of the same pixels of the painting */
export function bright(g, pic, [x0, y0, w, h]) { let a = 0, b = 0, k = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { a += lum(g.at(x, y)); b += lum(pic.at(x - MX, y)); k++; }
  return { screen: a / k, painting: b / k, ratio: b ? a / b : 0 }; }
/** the cells (of the 36) whose yellow cursor frame is drawn: [[x, y], ...] (the frame: 2 px, 4 px inside the cell's edge) */
export function cursorCells(g) { const out = [];
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const [cx, cy] = cell(x, y);
    const top = share(g, [cx + 6, cy + 4, 16, 1], (p) => near(p, YELLOW)), left = share(g, [cx + 4, cy + 6, 1, 16], (p) => near(p, YELLOW));
    if (top > 0.6 && left > 0.6) out.push([x, y]); }
  return out; }
/** the lines that would mean the Start menu's list, its bottom box, the status bar or the old Map page are still drawn */
export const LEFTOVER = /^\s*>?\s*(Party|Gear|Items|Quest|Map|Save|Exit|Close|Credits|Load)$|^A map of |^MAP$|of \d+ seen$|\bgp\b|START: menu/;
