// config.js: every tunable number of the engine that is not story content (page D38).
// Frozen all the way down so no file can change a number another file relies on.

// The size of the game's picture in pixels; nothing else in the engine writes these numbers.
export const SCREEN = Object.freeze({W: 320, H: 240});

// One map cell in pixels.
export const TILE = 16;

// The drawing layers, back to front: a later layer always draws over an earlier one.
export const LAYERS = Object.freeze(['ground', 'actors', 'over', 'light', 'hud', 'box', 'page', 'fade']);

// Timings in milliseconds.
export const WALK_MS = 180;     // one step on the map
export const REPEAT_MS = 150;   // a held arrow repeats this often
export const FADE_MS = 300;     // a fade when no time is given
export const HINT_MS = 2500;    // how long a hint stays

// Keyboard `code` to action; codes, not keys, so the layout of the keyboard does not matter.
export const KEYS = Object.freeze({
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyZ: 'a',
  Space: 'a',
  KeyX: 'b',
  Escape: 'b',
  KeyC: 'map',     // the map on X (design map-screen): C on the keyboard, where X is already B
  ShiftLeft: 'y',  // Y held: run (the author, 8 Dec: "Y run to hold, X map, A act, B back and start options")
  ShiftRight: 'y',
  Enter: 'start',
});

// Game pad: the browser's standard button numbers to actions, and how far the stick must be pushed to count.
export const PAD = Object.freeze({
  buttons: Object.freeze({0: 'a', 1: 'b', 2: 'map', 3: 'y', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right'}),
  stick: 0.5,
});

// The touch controls on a phone (touch.js): sideways, the pad's and the diamond's size (the smaller of PAD_PX and PAD_VH % of the
// screen's height; upright touch.js sizes them from the screen's width and the room under the picture), their distance from the
// screen's side, and the share of the pad's middle that is no direction. Upright the picture takes at most UPRIGHT_SHARE of the screen's height, from the top; FILL lets it grow by a
// fraction of a step to fill the width (gfx/screen.js).
export const TOUCH = Object.freeze({PAD_PX: 170, PAD_VH: 36, EDGE_PX: 18, DEAD: 0.25, UPRIGHT_SHARE: 0.6, FILL: true});

// 'auto' lets the drawing library choose; the screen may also be told 'canvas' or 'webgl'.
export const RENDERER = 'auto';

// The bitmap font: its picture and data, each letter 8 px wide and tall, rows of text 10 px apart.
export const FONT = Object.freeze({
  key: 'font',
  image: 'assets/fonts/press-start-8.png',
  data: 'assets/fonts/press-start-8.json',
  size: 8,
  line: 10,
});
