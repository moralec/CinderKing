// Browser bits for the review tests of the base (review 3): the card's own test page and pixel reader, run from the build folder.
import path from 'node:path'; import {pathToFileURL} from 'node:url';
const B = await import(pathToFileURL(path.resolve(process.cwd(), 'test/fixtures/v2-base-b/tests/browser.mjs')).href);
export const {start, fixture, D, grab, frames, near, hex} = B;
// Run body(ctx) with a browser, a watchdog and a clean close; body gets the harness's must.
export async function withBrowser(T, body, ms = 55000) {
  const dog = setTimeout(() => { console.log('FAIL: the test took too long'); process.exit(1); }, ms);
  const ctx = await start();
  try { await body(ctx); } catch (e) { T.must(false, 'threw: ' + (e && e.message)); }
  finally { await ctx.close(); clearTimeout(dog); }
}
