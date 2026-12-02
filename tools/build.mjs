#!/usr/bin/env node
// build.mjs - build the engine with one game folder: node tools/build.mjs --content <game folder> --out <dir> (or --bundle-only).
// The build itself lives with the engine, engine/build.mjs, so that a copy of the engine folder can build itself.
import '../engine/build.mjs';
