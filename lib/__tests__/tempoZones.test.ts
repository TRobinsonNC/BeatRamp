import { describe, it, expect } from 'vitest';
import { getZone, effectiveBpm, TEMPO_ZONES } from '../tempoZones';

// ---------------------------------------------------------------------------
// getZone
// ---------------------------------------------------------------------------

describe('getZone', () => {
  it('returns first zone for 0 BPM', () => {
    expect(getZone(0)).toBe(TEMPO_ZONES[0]);
  });

  it('returns first zone for 99 BPM (top of first zone)', () => {
    expect(getZone(99)).toBe(TEMPO_ZONES[0]);
  });

  it('returns second zone for 100 BPM (boundary)', () => {
    expect(getZone(100)).toBe(TEMPO_ZONES[1]);
  });

  it('returns second zone for 109 BPM (upper boundary)', () => {
    expect(getZone(109)).toBe(TEMPO_ZONES[1]);
  });

  it('returns third zone for 110 BPM (lower boundary)', () => {
    expect(getZone(110)).toBe(TEMPO_ZONES[2]);
  });

  it('returns third zone for 118 BPM (mid-range)', () => {
    expect(getZone(118)).toBe(TEMPO_ZONES[2]);
  });

  it('returns third zone for 126 BPM (upper boundary)', () => {
    expect(getZone(126)).toBe(TEMPO_ZONES[2]);
  });

  it('returns fourth zone for 127 BPM (lower boundary)', () => {
    expect(getZone(127)).toBe(TEMPO_ZONES[3]);
  });

  it('returns fourth zone for 136 BPM (upper boundary)', () => {
    expect(getZone(136)).toBe(TEMPO_ZONES[3]);
  });

  it('returns fifth zone for 137 BPM (lower boundary)', () => {
    expect(getZone(137)).toBe(TEMPO_ZONES[4]);
  });

  it('returns fifth zone for 140 BPM (upper boundary)', () => {
    expect(getZone(140)).toBe(TEMPO_ZONES[4]);
  });

  it('returns sixth zone for 141 BPM (lower boundary)', () => {
    expect(getZone(141)).toBe(TEMPO_ZONES[5]);
  });

  it('returns sixth zone for 200 BPM (well above range)', () => {
    expect(getZone(200)).toBe(TEMPO_ZONES[5]);
  });

  // Edge cases — bad inputs
  it('returns first zone for NaN (non-finite guard)', () => {
    expect(getZone(NaN)).toBe(TEMPO_ZONES[0]);
  });

  it('returns first zone for Infinity (non-finite guard)', () => {
    expect(getZone(Infinity)).toBe(TEMPO_ZONES[0]);
  });

  it('returns first zone for -Infinity', () => {
    expect(getZone(-Infinity)).toBe(TEMPO_ZONES[0]);
  });

  it('returns first zone for negative BPM', () => {
    expect(getZone(-10)).toBe(TEMPO_ZONES[0]);
  });

  // Verify a zone has all required shape fields
  it('returned zone always has emoji, colorClass, borderClass', () => {
    const zone = getZone(120);
    expect(zone).toHaveProperty('emoji');
    expect(zone).toHaveProperty('colorClass');
    expect(zone).toHaveProperty('borderClass');
  });
});

// ---------------------------------------------------------------------------
// effectiveBpm
// ---------------------------------------------------------------------------

describe('effectiveBpm', () => {
  it('returns originalBpm unchanged at 100%', () => {
    expect(effectiveBpm(120, 100)).toBe(120);
  });

  it('calculates slower tempo at 80%', () => {
    expect(effectiveBpm(120, 80)).toBe(96);
  });

  it('calculates faster tempo at 110%', () => {
    expect(effectiveBpm(120, 110)).toBe(132);
  });

  it('rounds result to nearest integer', () => {
    expect(effectiveBpm(115, 90)).toBe(104);
  });

  it('works at 75%', () => {
    expect(effectiveBpm(126, 75)).toBe(95);
  });

  it('returns 0 when originalBpm is 0', () => {
    expect(effectiveBpm(0, 100)).toBe(0);
  });

  it('returns 0 when tempoPercent is 0', () => {
    expect(effectiveBpm(120, 0)).toBe(0);
  });

  it('handles large BPM values', () => {
    expect(effectiveBpm(300, 150)).toBe(450);
  });

  it('rounds fractional originalBpm', () => {
    expect(effectiveBpm(100.5, 100)).toBe(101);
  });
});
