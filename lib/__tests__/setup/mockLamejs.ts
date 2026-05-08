// This setup file runs before test modules are loaded.
// It injects a fake lamejs into Node's require cache so that
// the top-level require('lamejs') in mp3Encoder.ts gets the stub
// instead of the real (browser-globals-dependent) library.
import { createRequire } from 'module';
import { vi } from 'vitest';

const req = createRequire(import.meta.url);

// Build the fake encoder factory using vi.fn so tests can inspect calls
const encodeBuffer = vi.fn().mockReturnValue(new Int8Array([1, 2, 3]));
const flush = vi.fn().mockReturnValue(new Int8Array([4, 5]));

function MockMp3Encoder() {
  // Re-assign fresh spies each time a new encoder is constructed so that
  // individual tests get clean call counts
  this.encodeBuffer = encodeBuffer;
  this.flush = flush;
}

const fakeLamejs = { Mp3Encoder: MockMp3Encoder, WavHeader: {} };

// Resolve the real path so the cache key matches what require('lamejs') uses
const lameResolved = req.resolve('lamejs');
// @ts-expect-error — accessing Node internal cache
require.cache[lameResolved] = {
  id: lameResolved,
  filename: lameResolved,
  loaded: true,
  exports: fakeLamejs,
  // minimal Module shape
  parent: null,
  children: [],
  paths: [],
};
