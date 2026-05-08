import { describe, it, expect } from 'vitest';
import { getZone, effectiveBpm, TEMPO_ZONES } from '../tempoZones';

// ---------------------------------------------------------------------------
// getZone
// ---------------------------------------------------------------------------

describe('getZone', () => {
  // Happy path — each named zone
  it('returns "Too slow for Shag" zone for 0 BPM', () => {
    const zone = getZone(0);
    expect(zone.label).toBe('Too slow for Shag');
  });

  it('returns "Too slow for Shag" zone for 99 BPM (top of first zone)', () => {
    const zone = getZone(99);
    expect(zone.label).toBe('Too slow for Shag');
  });

  it('returns "Slow Shag territory" zone for 100 BPM (boundary)', () => {
    const zone = getZone(100);
    expect(zone.label).toBe('Slow Shag territory');
  });

  it('returns "Slow Shag territory" zone for 109 BPM (upper boundary)', () => {
    const zone = getZone(109);
    expect(zone.label).toBe('Slow Shag territory');
  });

  it('returns "Competitive sweet spot" zone for 110 BPM (lower boundary)', () => {
    const zone = getZone(110);
    expect(zone.label).toBe('Competitive sweet spot');
  });

  it('returns "Competitive sweet spot" zone for 118 BPM (mid-range)', () => {
    const zone = getZone(118);
    expect(zone.label).toBe('Competitive sweet spot');
  });

  it('returns "Competitive sweet spot" zone for 126 BPM (upper boundary)', () => {
    const zone = getZone(126);
    expect(zone.label).toBe('Competitive sweet spot');
  });

  it('returns "Upper level competitor range" zone for 127 BPM (lower boundary)', () => {
    const zone = getZone(127);
    expect(zone.label).toBe('Upper level competitor range');
  });

  it('returns "Upper level competitor range" zone for 136 BPM (upper boundary)', () => {
    const zone = getZone(136);
    expect(zone.label).toBe('Upper level competitor range');
  });

  it('returns "Fast Shag territory" zone for 137 BPM (lower boundary)', () => {
    const zone = getZone(137);
    expect(zone.label).toBe('Fast Shag territory');
  });

  it('returns "Fast Shag territory" zone for 140 BPM (upper boundary)', () => {
    const zone = getZone(140);
    expect(zone.label).toBe('Fast Shag territory');
  });

  it('returns "Super-Fast Shag!" zone for 141 BPM (lower boundary)', () => {
    const zone = getZone(141);
    expect(zone.label).toBe('Super-Fast Shag!');
  });

  it('returns "Super-Fast Shag!" zone for 200 BPM (well above range)', () => {
    const zone = getZone(200);
    expect(zone.label).toBe('Super-Fast Shag!');
  });

  // Edge cases — bad inputs
  it('returns first zone for NaN (non-finite guard)', () => {
    const zone = getZone(NaN);
    expect(zone).toBe(TEMPO_ZONES[0]);
  });

  it('returns first zone for Infinity (non-finite guard)', () => {
    // Infinity is technically > every zone's min but the guard catches it
    // The function checks isFinite first — Infinity is not finite
    // Note: getZone(Infinity) — the guard is `!Number.isFinite(bpm)`, so
    // Infinity triggers the early return.
    const zone = getZone(Infinity);
    expect(zone).toBe(TEMPO_ZONES[0]);
  });

  it('returns first zone for -Infinity', () => {
    const zone = getZone(-Infinity);
    expect(zone).toBe(TEMPO_ZONES[0]);
  });

  it('returns first zone for negative BPM (bpm < 0 guard)', () => {
    const zone = getZone(-10);
    expect(zone).toBe(TEMPO_ZONES[0]);
  });

  // Verify a zone has all required shape fields
  it('returned zone always has emoji, label, colorClass, borderClass', () => {
    const zone = getZone(120);
    expect(zone).toHaveProperty('emoji');
    expect(zone).toHaveProperty('label');
    expect(zone).toHaveProperty('colorClass');
    expect(zone).toHaveProperty('borderClass');
  });
});

// ---------------------------------------------------------------------------
// effectiveBpm
// ---------------------------------------------------------------------------

describe('effectiveBpm', () => {
  // Happy path
  it('returns originalBpm unchanged at 100%', () => {
    expect(effectiveBpm(120, 100)).toBe(120);
  });

  it('calculates slower tempo at 80%', () => {
    // 120 * 0.80 = 96
    expect(effectiveBpm(120, 80)).toBe(96);
  });

  it('calculates faster tempo at 110%', () => {
    // 120 * 1.10 = 132
    expect(effectiveBpm(120, 110)).toBe(132);
  });

  it('rounds result to nearest integer (no decimals)', () => {
    // 115 * 0.90 = 103.5 → rounds to 104
    expect(effectiveBpm(115, 90)).toBe(104);
  });

  it('works at 75% (common slow practice speed)', () => {
    // 126 * 0.75 = 94.5 → 95
    expect(effectiveBpm(126, 75)).toBe(95);
  });

  // Edge cases
  it('returns 0 when originalBpm is 0', () => {
    expect(effectiveBpm(0, 100)).toBe(0);
  });

  it('returns 0 when tempoPercent is 0', () => {
    expect(effectiveBpm(120, 0)).toBe(0);
  });

  it('handles large BPM values correctly', () => {
    // 300 * 1.50 = 450
    expect(effectiveBpm(300, 150)).toBe(450);
  });

  it('handles fractional originalBpm by rounding final result', () => {
    // 100.5 * 1.00 = 100.5 → 101
    expect(effectiveBpm(100.5, 100)).toBe(101);
  });
});
