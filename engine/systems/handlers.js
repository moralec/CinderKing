// systems/handlers.js: the runner's table of script commands (D20), one handler a word (engine audit H8: moved out of main.js, which
// keeps only the wiring). Each handler takes a step and returns a promise that ends when the command has finished; it reaches the
// game only through the engine object.
import { resolve } from '../core/content.js';
import { setAt } from '../core/state.js';
import { patchesOn } from '../core/story.js';
import { applyEffect, EFFECTS } from '../core/effects.js';
import { told } from './battle.js';
import { openBuy, openSell } from '../pages/trade.js';
import { openLoot } from '../pages/loot.js';
import { openCover, openBook } from '../pages/reader.js';

/**
 * Build the runner's table of handlers (D20). Each handler takes a step
 * and returns a promise that ends when the command has finished.
 */
/** Handlers that are not script words: the runner asks `scene` for a `run` (engine audit H8: every other key is a command of the
 * schema file's, review test r122). */
export const HELPERS = Object.freeze(['scene']);

export function buildHandlers(engine) {
  // The seven state words (EFFECTS: set-flag, pick, quest, note, give, take, heal) share one handler: the change through core/effects.js,
  // then each line it gives (a received line, "Quest added") as narration, one A each.
  const effect = async (step) => {
    const r = applyEffect(step, engine.state, engine.content, engine.rng, engine.luck || ((n) => Math.floor(Math.random() * n)));
    // a meal with no Hit Die left: the hero says he is tired, in his own words (texts.rest.tired; the author, 11 Dec)
    if (r.tired) await handlers.say({ say: [engine.content.texts.rest.tired], who: engine.content.cast.hero.id, mood: 'calm' });
    // a flag can show or hide a map patch at once, mid-scene (the author, 11 Dec: Rowan asleep in his bed on the storm night)
    if ((step['set-flag'] || step.pick) && engine.map && engine.map.current() && typeof engine.map.setPatches === 'function') {
      await engine.map.setPatches(patchesOn(engine.content.pack, engine.map.current().id, engine.state));
    }
    const lines = r.lines.slice();
    if (r.questAdded) {
      lines.push(engine.content.texts.quest_added.replace('{name}', r.questAdded));
    }
    // what Rowan gains shows as pop-ups by him (card V2GP; the author, 30 Nov: "way too many text"), with the HUD moving at once
    if (engine.hud) await engine.hud.refresh();
    if (engine.gains && Array.isArray(r.gains) && r.gains.length) engine.gains.show(r.gains);
    // the quest-added line goes by itself (layouts.talk.game.auto_ms; play notes 7 Dec #7); the other lines wait for A
    const autoMs = ((engine.content.layouts.talk || {}).game || {}).auto_ms;
    for (const line of lines) {
      const added = r.questAdded && line === lines[lines.length - 1];
      await engine.talk.say([{ text: line }], null, null, added ? { auto: autoMs } : {});
    }
  };
  // Rowan placed, walked or turned by a script (the night scene's bed and bedside) is where the game is: the state (a save, the
  // hook's player) must say so too, not the cell he stood on before the script. Other people are not in the state.
  const heroMoved = (who) => {
    if (who !== engine.content.cast.hero.id) return;
    const w = engine.actors.where(who);
    if (w) setAt(engine.state, engine.map.current().id, w.x, w.y, w.facing);
  };
  const handlers = {
    // say: show pages through the talk box.
    say: async (step) => {
      await engine.talk.say(step.say, step.who ?? null, step.mood ?? null);
    },
    // choice: show a question with replies; runner runs the picked one's do.
    choice: async (step, shown) => {
      // a choice may be asked by someone (a thing's question is Rowan's own since 29 Nov: the narrator is gone)
      return engine.talk.choose(step.ask ?? null, shown.map((r) => r.say), step.who ?? null, step.mood ?? null);
    },
    // hint: a short line over the map.
    hint: async (step) => {
      await engine.talk.hint(step.hint, step.ms ?? engine.config.HINT_MS);
    },
    // wait: pause by the clock.
    wait: async (step) => {
      await engine.clock.after(step.wait);
    },
    // fade: fade out or in.
    fade: async (step) => {
      await engine.fx.fade(step.fade, step.ms);
    },
    // overlay: null removes the overlay; an id applies it; unknown id throws.
    overlay: async (step) => {
      if (step.overlay === null) {
        engine.fx.overlay(null);
      } else {
        const def = engine.content.overlays[step.overlay];
        if (!def) throw new Error('unknown overlay: "' + step.overlay + '"');
        engine.fx.overlay(def);
      }
    },
    // place: put a person on the map or off it.
    place: async (step) => {
      if (step.at === null) {
        await engine.actors.put(step.place, null);
      } else {
        const p = resolve(engine.content, step.at);
        if (p.map === engine.map.current().id) {
          await engine.actors.put(step.place, p.x, p.y, step.facing ?? p.facing);
          heroMoved(step.place);
        } else {
          throw new Error('place on another map: "' + step.at + '"');
        }
      }
    },
    // move: walk along a path or to a place.
    move: async (step) => {
      if (step.path) {
        for (const dir of step.path) {
          await engine.actors.step(step.move, dir);
        }
      } else if (step.to) {
        const p = resolve(engine.content, step.to);
        if (p.map !== engine.map.current().id) {
          throw new Error('not on this map: "' + step.to + '"');
        }
        await engine.actors.walkTo(step.move, p.x, p.y);
      } else {
        throw new Error('move needs a path or to: "' + step.move + '"');
      }
      heroMoved(step.move);
    },
    // emote: a mark over a person's head for a moment ("!" when not given; Pokémon's emote_exclamation_mark).
    emote: async (step) => {
      if (engine.emote) await engine.emote.show(step.emote, step.mark ?? '!');
    },
    // face: turn a person.
    face: async (step) => {
      engine.actors.face(step.face, step.dir);
      heroMoved(step.face);
    },
    // travel: go to another map.
    travel: async (step) => {
      await engine.walk.enter(step.travel, engine.map.current().id);
      // The facing is the step's own key ({travel: 'map#place', facing}); step.travel is a string and has none.
      if (step.facing) {
        engine.actors.face(engine.content.cast.hero.id, step.facing);
        heroMoved(engine.content.cast.hero.id);
      }
    },
    // scene: not a command — the runner asks it for run; throws for unknown id.
    scene: (id) => {
      const s = engine.content.pack.scenes[id];
      if (!s) throw new Error('unknown scene: "' + id + '"');
      return s;
    },
    // sound, loop: play audio from audio.js.
    sound: async (step) => {
      engine.audio.sound(step.sound);
    },
    loop: async (step) => {
      engine.audio.loop(step.loop);
    },
    // cover, open: a page pushes its own mode and resolves when it is closed; the script waits for it (every command waits for the
    // one before, D20), so the walk does not come back under a shop or a book, and New game enters the map only after the cover.
    // a vista with words (the author, 12 Dec): the picture stays while the lines show over it, then fades
    vista: async (step) => {
      if (!engine.vista) return;
      const during = step.say ? () => engine.talk.say(step.say, step.who ?? null, step.mood ?? null, { skip: true }) : null;
      await engine.vista.play(step.vista, { during });
    },
    cover: async (step) => {
      await engine.pages.openCover(engine, { id: step.cover });
    },
    open: async (step) => {
      // a shop opens the item screen to buy or to sell (card V2OP: one talk reply each); the old shop page without a mode was
      // removed (engine audit H1, 14 Dec: no story opened it)
      if (step.open === 'shop' && step.with && step.with.mode === 'buy') {
        await engine.pages.openBuy(engine, step.with);
      } else if (step.open === 'shop' && step.with && step.with.mode === 'sell') {
        await engine.pages.openSell(engine, step.with);
      } else if (step.open === 'shop') {
        throw new Error('a shop opens with mode "buy" or "sell" (got ' + JSON.stringify(step.with && step.with.mode) + ')');
      } else if (step.open === 'loot') {
        // a barrel, crate, sack or chest painted on the map (card V2OP): {id, title, items}
        await engine.pages.openLoot(engine, step.with);
      } else if (step.open === 'book') {
        await engine.pages.openBook(engine, step.with);
      } else {
        throw new Error('unknown page: "' + step.open + '"');
      }
    },
    // battle: the win/lose branch runs in place, inside the script running this handler, before the handler resolves (waiting on
    // engine.runner.run would queue it behind that script). runner.inPlace runs steps with the runner's table and conditions and no
    // queue, so a fight in the branch runs its own branch the same way (engine audit B4, 13 Dec: through one inner runner, a second
    // fight's branch queued behind the first and the script never ended).
    // check: an ability check (systems/check.js; the author, 16 Dec, the bandit's toll: "some sort of bonus if you are very charming"):
    // {check: <ability>, pass: [{at: <dc>, do: [...]}, ...] highest first, fail: [...]}; the first band the total reaches runs, else fail
    check: async (step) => {
      const bands = step.pass;
      if (!Array.isArray(bands) || !bands.length || bands.some((b) => !Number.isInteger(b.at) || !Array.isArray(b.do))) {
        throw new Error('check: pass must be a list of {at, do}: ' + JSON.stringify(step.pass));
      }
      const r = await engine.check.roll(step.check, Math.min(...bands.map((b) => b.at)));
      const band = bands.slice().sort((p, q) => q.at - p.at).find((b) => r.total >= b.at);
      const branch = band ? band.do : step.fail;
      if (branch) await engine.runner.inPlace(branch);
    },
    battle: async (step) => {
      const levelBefore = engine.state.hero.level;
      // a fight that names how losing it ends (the bandit's: robbed), not the dice's pick of data/defeat.json's outcomes
      if (step.defeat) engine.defeat.force(step.defeat);
      const r = await engine.battle.fight(step.battle, { boss: !!step.boss, as: step.as ?? null, ...(step.backdrop ? { backdrop: step.backdrop } : {}) });
      told(engine, { foe: step.battle, result: r, levelBefore });   // the tips a random fight gives (engine audit B6)
      const branch = r === 'won' ? step.win : r === 'lost' ? step.lose : null;
      if (!branch) return;
      await engine.runner.inPlace(branch);
    },
  };
  for (const word of EFFECTS) handlers[word] = effect;
  return handlers;
}
