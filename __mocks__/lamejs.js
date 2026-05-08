// Manual mock for lamejs — used by Vitest when vi.mock('lamejs') is called.
// The real package exports a CJS object with Mp3Encoder on it.
// This stub prevents the real Lame.js (which requires browser globals like
// MPEGMode) from loading during tests.
'use strict';

function MockMp3Encoder() {
  this.encodeBuffer = function () { return new Int8Array([1, 2, 3]); };
  this.flush = function () { return new Int8Array([4, 5]); };
}

module.exports = {
  Mp3Encoder: MockMp3Encoder,
};
