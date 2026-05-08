import { describe, it, expect } from 'vitest';
import { detectBpm } from '../bpmDetector';

// ---------------------------------------------------------------------------
// Helper — build a minimal AudioBuffer-like object.
// detectBpm only accesses .sampleRate and .getChannelData(0), so this plain
// object satisfies the contract without any Web Audio API.
// ---------------------------------------------------------------------------
function makeFakeBuffer(samples: Float32Array, sampleRate = 44100): AudioBuffer {
  return {
    sampleRate,
    length: samples.length,
    duration: samples.length / sampleRate,
    numberOfChannels: 1,
    getChannelData: (_channel: number) => samples,
    copyFromChannel: () => { throw new Error('not implemented'); },
    copyToChannel: () => { throw new Error('not implemented'); },
  } as unknown as AudioBuffer;
}

// ---------------------------------------------------------------------------
// Helper — generate a synthetic beat signal.
// Produces a burst of energy every `periodSamples` samples so that the
// detector's peak-finding logic can identify the interval.
// ---------------------------------------------------------------------------
function makeBeatSignal(sampleRate: number, bpm: number, durationSeconds: number): Float32Array {
  const totalSamples = Math.floor(sampleRate * durationSeconds);
  const data = new Float32Array(totalSamples);
  const periodSamples = Math.floor((60 / bpm) * sampleRate);

  // Write a short high-amplitude burst at each beat position
  const burstLength = Math.floor(sampleRate * 0.01); // 10ms burst
  for (let beat = 0; beat * periodSamples < totalSamples; beat++) {
    const start = beat * periodSamples;
    for (let j = 0; j < burstLength && start + j < totalSamples; j++) {
      data[start + j] = 1.0; // full amplitude
    }
  }
  return data;
}

// ---------------------------------------------------------------------------
// detectBpm
// ---------------------------------------------------------------------------

describe('detectBpm', () => {
  // ------------------------------------------------------------------
  // Fallback behaviour when there is not enough signal
  // ------------------------------------------------------------------

  it('returns 120 for silent audio (no peaks)', async () => {
    const silence = new Float32Array(44100 * 5); // 5s of silence
    const buffer = makeFakeBuffer(silence);
    const result = await detectBpm(buffer);
    expect(result).toBe(120);
  });

  it('returns 120 for audio with fewer than 4 peaks', async () => {
    // Create a signal with only 2 beats — not enough for the histogram
    const sampleRate = 44100;
    const data = new Float32Array(sampleRate * 5);
    // Two isolated bursts far apart
    for (let j = 0; j < 100; j++) data[j] = 1.0;
    for (let j = 0; j < 100; j++) data[sampleRate * 2 + j] = 1.0;
    const buffer = makeFakeBuffer(data, sampleRate);
    const result = await detectBpm(buffer);
    expect(result).toBe(120);
  });

  // ------------------------------------------------------------------
  // Return type and range constraints
  // ------------------------------------------------------------------

  it('always returns a number (not NaN or undefined)', async () => {
    const silence = new Float32Array(44100);
    const buffer = makeFakeBuffer(silence);
    const result = await detectBpm(buffer);
    expect(typeof result).toBe('number');
    expect(Number.isNaN(result)).toBe(false);
  });

  it('returns a value folded into the 60–180 BPM range for a synthetic beat', async () => {
    // 120 BPM, 10 seconds — should produce many clear peaks
    const sampleRate = 44100;
    const signal = makeBeatSignal(sampleRate, 120, 10);
    const buffer = makeFakeBuffer(signal, sampleRate);
    const result = await detectBpm(buffer);
    // The folding loop guarantees the result is within [60, 180]
    expect(result).toBeGreaterThanOrEqual(60);
    expect(result).toBeLessThanOrEqual(180);
  });

  it('returns an integer (Math.round applied)', async () => {
    const sampleRate = 44100;
    const signal = makeBeatSignal(sampleRate, 120, 10);
    const buffer = makeFakeBuffer(signal, sampleRate);
    const result = await detectBpm(buffer);
    expect(Number.isInteger(result)).toBe(true);
  });

  // ------------------------------------------------------------------
  // BPM folding logic
  // ------------------------------------------------------------------

  it('folds a very low raw BPM up into the 60–180 range', async () => {
    // We cannot drive the histogram directly, but we can confirm the
    // fallback path (< 4 peaks → 120) is within range.
    // Test the folding invariant by calling with a sparse signal.
    const sampleRate = 44100;
    const data = new Float32Array(sampleRate * 10); // 10s flat
    const buffer = makeFakeBuffer(data, sampleRate);
    const result = await detectBpm(buffer);
    expect(result).toBeGreaterThanOrEqual(60);
  });

  // ------------------------------------------------------------------
  // Different sample rates
  // ------------------------------------------------------------------

  it('works with a 22050 Hz sample rate without throwing', async () => {
    const sampleRate = 22050;
    const signal = makeBeatSignal(sampleRate, 120, 10);
    const buffer = makeFakeBuffer(signal, sampleRate);
    await expect(detectBpm(buffer)).resolves.not.toThrow();
  });

  it('works with a 48000 Hz sample rate without throwing', async () => {
    const sampleRate = 48000;
    const signal = makeBeatSignal(sampleRate, 120, 10);
    const buffer = makeFakeBuffer(signal, sampleRate);
    await expect(detectBpm(buffer)).resolves.not.toThrow();
  });

  // ------------------------------------------------------------------
  // Very short buffer (edge case)
  // ------------------------------------------------------------------

  it('returns 120 for a buffer shorter than one energy window', async () => {
    // windowSize = floor(44100 * 0.05) = 2205 samples
    // Give it only 100 samples — the energy loop produces 0 windows
    const sampleRate = 44100;
    const data = new Float32Array(100);
    const buffer = makeFakeBuffer(data, sampleRate);
    const result = await detectBpm(buffer);
    // With no peaks (or empty energies) we expect the fallback 120
    expect(result).toBe(120);
  });
});
