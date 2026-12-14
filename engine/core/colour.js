// core/colour.js: the one colour reader (engine audit H3, 14 Dec). A colour in the content is a #rrggbb string; the drawing takes a
// number. A number already (0..0xffffff) is kept; anything else throws, so a word like 'red' is never read as 0xed.

/** colour(s) -> 0xrrggbb, from '#rrggbb' or a number; throws "unknown colour" otherwise. */
export function colour(s) {
  if (typeof s === 'number' && Number.isInteger(s) && s >= 0 && s <= 0xffffff) return s;
  if (typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s)) return parseInt(s.slice(1), 16);
  throw new Error(`unknown colour: "${s}"`);
}
