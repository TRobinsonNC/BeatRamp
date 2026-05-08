// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { buildFilename, encodeAndDownload } from '../mp3Encoder';

// lamejs uses a top-level require() in mp3Encoder.ts.
// vitest.config.ts sets server.deps.inline: ['lamejs'] to route lamejs
// through Vitest's bundler, which allows vi.mock() to intercept it.
vi.mock('lamejs', () => {
  // CJS shape: the object returned by require('lamejs') has Mp3Encoder at
  // the top level.  We also export a `default` key for ESM interop.
  function MockMp3Encoder(this: {
    encodeBuffer: () => Int8Array;
    flush: () => Int8Array;
  }) {
    this.encodeBuffer = () => new Int8Array([1, 2, 3]);
    this.flush = () => new Int8Array([4, 5]);
  }
  const mod = { Mp3Encoder: MockMp3Encoder, WavHeader: {} };
  return { ...mod, default: mod };
});

// ---------------------------------------------------------------------------
// buildFilename
// ---------------------------------------------------------------------------

describe('buildFilename', () => {
  // Happy path
  it('uses "100%" label when tempoPercent is exactly 100', () => {
    expect(buildFilename('MySong.mp3', 100)).toBe('MySong_100%.mp3');
  });

  it('uses "+N%" label when tempoPercent is above 100', () => {
    expect(buildFilename('MySong.mp3', 110)).toBe('MySong_+10%.mp3');
  });

  it('uses "-N%" label when tempoPercent is below 100', () => {
    expect(buildFilename('MySong.mp3', 85)).toBe('MySong_-15%.mp3');
  });

  it('strips the original file extension before building the name', () => {
    const result = buildFilename('track.wav', 100);
    expect(result).toBe('track_100%.mp3');
  });

  it('always appends .mp3 extension regardless of input extension', () => {
    const result = buildFilename('demo.flac', 90);
    expect(result.endsWith('.mp3')).toBe(true);
  });

  it('handles a filename with no extension gracefully', () => {
    // No dot → the regex replaces nothing, full name is kept as base
    const result = buildFilename('noextension', 100);
    expect(result).toBe('noextension_100%.mp3');
  });

  it('handles a filename with multiple dots (only removes last extension)', () => {
    // "my.cool.track.mp3" → base should be "my.cool.track"
    const result = buildFilename('my.cool.track.mp3', 105);
    expect(result).toBe('my.cool.track_+5%.mp3');
  });

  // Edge cases
  it('rounds fractional tempoPercent to nearest integer offset', () => {
    // 105.6 → offset = round(5.6) = 6 → "+6%"
    expect(buildFilename('song.mp3', 105.6)).toBe('song_+6%.mp3');
  });

  it('produces "100%" label (not "+0%") when offset rounds to 0', () => {
    // 100.4 → round(0.4) = 0 → label is "100%"
    expect(buildFilename('song.mp3', 100.4)).toBe('song_100%.mp3');
  });
});

// ---------------------------------------------------------------------------
// encodeAndDownload  (requires jsdom for document / URL APIs)
// ---------------------------------------------------------------------------

describe('encodeAndDownload', () => {
  let createObjectURLSpy: ReturnType<typeof vi.fn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.fn>;
  let appendChildSpy: ReturnType<typeof vi.spyOn>;
  let removeChildSpy: ReturnType<typeof vi.spyOn>;
  let clickSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // jsdom does not implement URL.createObjectURL — stub it
    createObjectURLSpy = vi.fn().mockReturnValue('blob:fake-url');
    revokeObjectURLSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURLSpy, writable: true, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURLSpy, writable: true, configurable: true });

    // Spy on document.body child manipulation
    appendChildSpy = vi.spyOn(document.body, 'appendChild');
    removeChildSpy = vi.spyOn(document.body, 'removeChild');

    // Intercept the click on the dynamically created <a> so no navigation fires
    clickSpy = vi.fn();
    const originalCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = originalCreate(tag);
      if (tag === 'a') {
        el.click = clickSpy;
      }
      return el;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls URL.createObjectURL to produce a blob URL', () => {
    const left = new Float32Array(1152);
    const right = new Float32Array(1152);
    encodeAndDownload(left, right, 44100, 'test.mp3');
    expect(createObjectURLSpy).toHaveBeenCalledOnce();
  });

  it('sets the <a> href to the created blob URL', () => {
    const left = new Float32Array(1152);
    const right = new Float32Array(1152);
    encodeAndDownload(left, right, 44100, 'test.mp3');
    const anchor = appendChildSpy.mock.calls[0][0] as HTMLAnchorElement;
    expect(anchor.href).toBe('blob:fake-url');
  });

  it('sets the <a> download attribute to the provided filename', () => {
    const left = new Float32Array(1152);
    const right = new Float32Array(1152);
    encodeAndDownload(left, right, 44100, 'MySong_+10%.mp3');
    const anchor = appendChildSpy.mock.calls[0][0] as HTMLAnchorElement;
    expect(anchor.download).toBe('MySong_+10%.mp3');
  });

  it('appends and then removes the anchor element from document.body', () => {
    const left = new Float32Array(1152);
    const right = new Float32Array(1152);
    encodeAndDownload(left, right, 44100, 'test.mp3');
    expect(appendChildSpy).toHaveBeenCalledOnce();
    expect(removeChildSpy).toHaveBeenCalledOnce();
  });

  it('triggers a click on the anchor to start the download', () => {
    const left = new Float32Array(1152);
    const right = new Float32Array(1152);
    encodeAndDownload(left, right, 44100, 'test.mp3');
    expect(clickSpy).toHaveBeenCalledOnce();
  });

  it('handles empty Float32Arrays without throwing', () => {
    const left = new Float32Array(0);
    const right = new Float32Array(0);
    expect(() => encodeAndDownload(left, right, 44100, 'empty.mp3')).not.toThrow();
  });

  it('handles audio data longer than one block (multiple encode iterations)', () => {
    // 1152 * 3 samples forces three encodeBuffer calls
    const left = new Float32Array(1152 * 3).fill(0.5);
    const right = new Float32Array(1152 * 3).fill(-0.5);
    expect(() => encodeAndDownload(left, right, 44100, 'long.mp3')).not.toThrow();
    expect(createObjectURLSpy).toHaveBeenCalledOnce();
  });
});
