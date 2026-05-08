/**
 * Vitest setupFile — injects a fake lamejs into Node's require cache
 * before any test module is evaluated.
 *
 * The real lamejs (published 2017, CJS-only) uses several undeclared
 * browser globals (MPEGMode, Lame, BitStream, …) that are undefined in
 * Node/jsdom, so new Mp3Encoder() throws a ReferenceError.  Rather than
 * define all those globals, we swap the entire module out for a minimal
 * stub that satisfies mp3Encoder.ts's usage.
 */

import Module from 'module';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { resolve, dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const projectRoot = resolve(dirname(__filename), '../../../');

// createRequire gives us a require function rooted at the project package
const req = createRequire(resolve(projectRoot, 'package.json'));

// Resolve the exact filesystem path Node would use for require('lamejs')
const lameResolved = req.resolve('lamejs');

function MockMp3Encoder() {
  this.encodeBuffer = function () { return new Int8Array([1, 2, 3]); };
  this.flush        = function () { return new Int8Array([4, 5]); };
}

const fakeLamejs = { Mp3Encoder: MockMp3Encoder, WavHeader: {} };

// Overwrite (or inject) the cache entry so the next require('lamejs') call
// returns our stub.
// Module._cache is the internal CJS cache; require.cache is the public alias.
// Both point to the same object in Node ≥ 12.
Module._cache = Module._cache ?? {};
Module._cache[lameResolved] = {
  id:       lameResolved,
  filename: lameResolved,
  loaded:   true,
  exports:  fakeLamejs,
  parent:   null,
  children: [],
  paths:    [],
};
