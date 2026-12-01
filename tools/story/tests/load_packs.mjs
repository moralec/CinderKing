// load_packs.mjs - a game folder's packs through the engine's own loader (design docs/designs/compiler-any-game/design.md,
// "A later pack's `from`"; test `chapter.loads`).
//
//   node tools/story/tests/load_packs.mjs <engine folder> <content folder>
//
// It imports core/content.js from the engine folder and runs loadContent over the content folder (its data/game.json and
// every file and pack that lists). When the loader throws, it exits 1 with the error's text. Otherwise it prints one line of
// JSON: the chapters, the joined pack's `from`, and the ids of its quests.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [engine, content] = process.argv.slice(2);
if (!engine || !content) { console.error('usage: node load_packs.mjs <engine folder> <content folder>'); process.exit(2); }
const { loadContent } = await import(pathToFileURL(path.resolve(engine, 'core', 'content.js')).href);
try {
  const c = await loadContent(async (p) => JSON.parse(fs.readFileSync(path.join(content, p), 'utf8')));
  console.log(JSON.stringify({ chapters: c.chapters, from: c.pack.from, quests: Object.keys(c.pack.quests || {}), start: c.pack.start }));
} catch (e) {
  console.error(String((e && e.message) || e));
  process.exit(1);
}
