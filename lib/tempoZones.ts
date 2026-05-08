export interface TempoZone {
  emoji: string;
  label: string;
  min: number;
  max: number;
  colorClass: string;
  borderClass: string;
}

export const TEMPO_ZONES: TempoZone[] = [
  { emoji: '🔴', label: 'Too slow for Shag',              min: 0,   max: 99,       colorClass: 'text-red-400',    borderClass: 'border-red-400' },
  { emoji: '🟡', label: 'Slow Shag territory',            min: 100, max: 109,      colorClass: 'text-yellow-400', borderClass: 'border-yellow-400' },
  { emoji: '🟢', label: 'Competitive sweet spot',         min: 110, max: 126,      colorClass: 'text-green-400',  borderClass: 'border-green-400' },
  { emoji: '🔵', label: 'Upper level competitor range',   min: 127, max: 136,      colorClass: 'text-blue-400',   borderClass: 'border-blue-400' },
  { emoji: '🟠', label: 'Fast Shag territory',            min: 137, max: 140,      colorClass: 'text-orange-400', borderClass: 'border-orange-400' },
  { emoji: '⚡', label: 'Super-Fast Shag!',               min: 141, max: Infinity, colorClass: 'text-purple-400', borderClass: 'border-purple-400' },
];

export function getZone(bpm: number): TempoZone {
  if (!Number.isFinite(bpm) || bpm < 0) return TEMPO_ZONES[0];
  return TEMPO_ZONES.find(z => bpm >= z.min && bpm <= z.max) ?? TEMPO_ZONES[0];
}

export function effectiveBpm(originalBpm: number, tempoPercent: number): number {
  return Math.round(originalBpm * (tempoPercent / 100));
}
