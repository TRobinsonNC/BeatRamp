'use client';

import { effectiveBpm, getZone } from '@/lib/tempoZones';

const MIN_VIZ = 60;
const MAX_VIZ = 180;
const VIZ_RANGE = MAX_VIZ - MIN_VIZ;

const SCALE_SEGMENTS = [
  { emoji: '🔴', hex: '#f87171', from: 60,  to: 100 },
  { emoji: '🟡', hex: '#facc15', from: 100, to: 110 },
  { emoji: '🟢', hex: '#4ade80', from: 110, to: 127 },
  { emoji: '🔵', hex: '#60a5fa', from: 127, to: 137 },
  { emoji: '🟠', hex: '#fb923c', from: 137, to: 141 },
  { emoji: '⚡', hex: '#c084fc', from: 141, to: 180 },
];

// Each color is placed at its zone's midpoint so blending happens at boundaries.
function buildGradient(): string {
  const stops: string[] = [`${SCALE_SEGMENTS[0].hex} 0%`];
  for (const seg of SCALE_SEGMENTS) {
    const mid = (seg.from + Math.min(seg.to, MAX_VIZ)) / 2;
    const pct = ((mid - MIN_VIZ) / VIZ_RANGE) * 100;
    stops.push(`${seg.hex} ${pct.toFixed(1)}%`);
  }
  stops.push(`${SCALE_SEGMENTS[SCALE_SEGMENTS.length - 1].hex} 100%`);
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

const SCALE_GRADIENT = buildGradient();

interface Props {
  originalBpm: number;
  tempoPercent: number;
}

export default function BpmIndicator({ originalBpm, tempoPercent }: Props) {
  const current = effectiveBpm(originalBpm, tempoPercent);
  const zone = getZone(current);
  const markerPct = Math.max(0, Math.min(100, ((current - MIN_VIZ) / VIZ_RANGE) * 100));

  return (
    <div className={`rounded-xl border-2 p-4 bg-dark-card flex flex-col gap-3 ${zone.borderClass}`}>

      {/* BPM readout */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <p className="text-gray-400 text-xs uppercase tracking-widest mb-1">Original BPM</p>
          <p className="text-white font-bold text-2xl">{originalBpm}</p>
        </div>
        <div className="text-right">
          <p className="text-gray-400 text-xs uppercase tracking-widest mb-1">At {tempoPercent}%</p>
          <p className={`font-bold text-2xl ${zone.colorClass}`}>{current} BPM</p>
        </div>
      </div>

      {/* Zone label */}
      <div className={`flex items-center gap-2 text-sm font-semibold ${zone.colorClass}`}>
        <span className="text-xl">{zone.emoji}</span>
        <span>{zone.label}</span>
      </div>

      {/* BPM scale */}
      <div className="flex flex-col gap-1 pt-1">

        {/* Zone emoji row — proportional widths */}
        <div className="flex w-full">
          {SCALE_SEGMENTS.map(seg => (
            <div
              key={seg.from}
              style={{ width: `${((seg.to - seg.from) / VIZ_RANGE) * 100}%` }}
              className="flex justify-center text-xs leading-none overflow-hidden"
            >
              {seg.emoji}
            </div>
          ))}
        </div>

        {/* Gradient bar + marker */}
        <div className="relative h-3">
          <div
            className="w-full h-full rounded-full opacity-80"
            style={{ background: SCALE_GRADIENT }}
          />
          <div
            className="absolute inset-y-0 w-0.5 bg-white shadow-md"
            style={{ left: `${markerPct}%`, transform: 'translateX(-50%)' }}
          />
        </div>

        {/* BPM label under marker */}
        <div className="relative h-4">
          <span
            className={`absolute text-xs font-bold ${zone.colorClass}`}
            style={{ left: `${markerPct}%`, transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}
          >
            {current} BPM
          </span>
        </div>

        {/* Min / max labels */}
        <div className="flex justify-between text-gray-600 text-xs mt-0.5">
          <span>60</span>
          <span>180</span>
        </div>
      </div>

    </div>
  );
}
