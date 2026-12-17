// core/dirs.js: the four directions, written once (engine audit H5e: the step and opposite tables were written about 7 times).

/** A direction's step in cells: [dx, dy]. */
export const STEP = Object.freeze({ up: Object.freeze([0, -1]), down: Object.freeze([0, 1]), left: Object.freeze([-1, 0]), right: Object.freeze([1, 0]) });

/** The way back: up <-> down, left <-> right. */
export const OPPOSITE = Object.freeze({ up: 'down', down: 'up', left: 'right', right: 'left' });

/** The four, as the arrows are read. */
export const DIRS = Object.freeze(['up', 'down', 'left', 'right']);
