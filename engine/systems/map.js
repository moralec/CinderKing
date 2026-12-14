/** systems/map.js – load and draw a map; what is solid. */

import { loadMap } from '../core/content.js';
import { kindAt } from '../core/tiled.js';

/**
 * Create a map controller.
 * @param {{screen:{loadImage:function,loadSheet:function,free:function,getJson:function},draw:{image:function,sprite:function,box:function,rect:function},config:Object}} engine
 * @returns {{load:function, current:function, setBlocks:function, setPatches:function, solid:function}}
 */
export function createMap(engine) {
  let current = null;
  let handles = {}; // { ground, over } – current map's draw handles
  let closed = new Set(); // names of closed blocks
  let patches = []; // the patches drawn now: {id, key, at, handle} (step 913)
  let cameraX = 0;
  let cameraY = 0;

  return {
    /**
     * Load a map by id.
     * @param {string} id
     * @returns {Promise<void>}
     */
    async load(id) {
      // Read the map first: a map that cannot be loaded (a bad id, a broken file) throws here and leaves the current one whole.
      const map = await loadMap(engine.content, id, engine.screen.getJson);

      // Free the last map's pictures
      if (handles.ground) {
        handles.ground.destroy();
        engine.screen.free('map:' + current.id);
      }
      if (handles.over) {
        handles.over.destroy();
        engine.screen.free('map:' + current.id + ':over');
      }
      handles = {};
      closed = new Set();
      for (const p of patches) { p.handle.destroy(); engine.screen.free(p.key); }
      patches = [];

      // Load the ground picture and the over picture (if any) together, one loader batch (engine audit F7, 14 Dec), then draw them
      const ground = engine.screen.loadImage('map:' + id, map.ground);
      const over = map.over !== null ? engine.screen.loadImage('map:' + id + ':over', map.over) : null;
      if (over) over.catch(() => {});   // its own await below reports it
      await ground;
      handles.ground = engine.draw.image('ground', 'map:' + id, 0, 0);
      if (over) {
        await over;
        handles.over = engine.draw.image('over', 'map:' + id + ':over', 0, 0);
      }

      current = map;
      cameraX = 0;
      cameraY = 0;
      if (handles.ground) handles.ground.move(0, 0);
      if (handles.over) handles.over.move(0, 0);
    },

    /**
     * Centre the camera on map pixel (px, py), clamped to map edges.
     * @param {number} px
     * @param {number} py
     */
    lookAt(px, py) {
      if (!current) throw new Error('no map loaded');
      const W = engine.config.SCREEN.W;
      const H = engine.config.SCREEN.H;
      const TILE = engine.config.TILE;
      const mapWidth = current.w * TILE;
      const mapHeight = current.h * TILE;

      let cx, cy;
      if (mapWidth <= W) {
        cx = -Math.floor((W - mapWidth) / 2);
      } else {
        cx = Math.round(px - W / 2);
        cx = Math.max(0, Math.min(cx, mapWidth - W));
      }
      if (mapHeight <= H) {
        cy = -Math.floor((H - mapHeight) / 2);
      } else {
        cy = Math.round(py - H / 2);
        cy = Math.max(0, Math.min(cy, mapHeight - H));
      }

      cameraX = cx;
      cameraY = cy;
      if (handles.ground) handles.ground.move(-cx, -cy);
      if (handles.over) handles.over.move(-cx, -cy);
      for (const p of patches) p.handle.move(p.at[0] - cx, p.at[1] - cy);
    },

    /**
     * Convert a map pixel to screen coordinates.
     * @param {number} px
     * @param {number} py
     * @returns {{x:number, y:number}}
     */
    toScreen(px, py) {
      return { x: px - cameraX, y: py - cameraY };
    },

    /**
     * The GameMap loaded last.
     * @returns {Object|null}
     */
    current() {
      return current;
    },

    /**
     * Set which blocks are closed now.
     * @param {string[]} names
     */
    setBlocks(names) {
      if (!current) throw new Error('no map loaded');
      for (const name of names) {
        if (!current.blocks[name]) {
          throw new Error('block "' + name + '" not found on map "' + current.id + '"');
        }
      }
      closed = new Set(names);
    },

    /**
     * Show exactly these patches (step 913): pictures over the ground at map pixels, e.g. the east gate open. A patch already shown
     * stays; one not in the list is taken away; a new one is loaded and drawn on 'ground', over the map's picture.
     * @param {{id:string, image:string, at:number[]}[]} list
     * @returns {Promise<void>}
     */
    async setPatches(list) {
      if (!current) throw new Error('no map loaded');
      const want = new Map(list.map((p) => [p.id, p]));
      patches = patches.filter((p) => {
        if (want.has(p.id)) return true;
        p.handle.destroy();
        engine.screen.free(p.key);
        return false;
      });
      for (const p of list) {
        if (patches.some((q) => q.id === p.id)) continue;
        const key = 'patch:' + current.id + ':' + p.id;
        await engine.screen.loadImage(key, p.image);
        const handle = engine.draw.image('ground', key, p.at[0] - cameraX, p.at[1] - cameraY);
        patches.push({ id: p.id, key, at: p.at, handle });
      }
    },

    /**
     * Is the cell solid?
     * @param {number} x
     * @param {number} y
     * @returns {boolean}
     */
    solid(x, y) {
      if (!current) return true;
      const k = kindAt(current, x, y);
      if (k === 'solid' || k === 'water') return true;
      // Check if cell is in a closed block
      for (const name of closed) {
        const block = current.blocks[name];
        for (const cell of block.cells) {
          if (cell.x === x && cell.y === y) return true;
        }
      }
      return false;
    },
  };
}
