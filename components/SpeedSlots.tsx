'use client';

import { effectiveBpm, getZone } from '@/lib/tempoZones';

export interface Slot {
  tempo: number | null;
}

interface Props {
  slots: Slot[];
  currentTempo: number;
  originalBpm: number | null;
  playingSlot: number | null;
  onSave: (index: number) => void;
  onPreview: (index: number) => void;
  onClear: (index: number) => void;
}

export default function SpeedSlots({
  slots,
  currentTempo,
  originalBpm,
  playingSlot,
  onSave,
  onPreview,
  onClear,
}: Props) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-fuschia font-bold text-lg tracking-wide">Your 3 Practice Speeds</h2>
      <p className="text-gray-500 text-xs">
        Dial in a tempo above, then save it to a slot. Fill all 3 to unlock the download.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {slots.map((slot, i) => {
          const label = i === 0 ? '1st' : i === 1 ? '2nd' : '3rd';
          const filled = slot.tempo !== null;
          const offset = filled ? Math.round(slot.tempo! - 100) : null;
          const displayLabel =
            offset === null
              ? null
              : offset === 0
              ? '100%'
              : offset > 0
              ? `+${offset}%`
              : `${offset}%`;
          const ebpm = filled && originalBpm ? effectiveBpm(originalBpm, slot.tempo!) : null;
          const zone = ebpm ? getZone(ebpm) : null;
          const isPlaying = playingSlot === i;

          return (
            <div
              key={i}
              className={`rounded-xl border-2 p-4 bg-dark-card flex flex-col gap-3 transition-all
                ${filled ? 'border-blue' : 'border-dark-border border-dashed'}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-xs uppercase tracking-widest">{label} speed</span>
                {filled && (
                  <button
                    onClick={() => onClear(i)}
                    className="text-gray-600 hover:text-red-400 text-xs transition-colors"
                    title="Clear slot"
                  >
                    ✕
                  </button>
                )}
              </div>

              {filled ? (
                <>
                  <div className="text-center">
                    <p className="text-blue font-bold text-3xl">{displayLabel}</p>
                    {ebpm && zone && (
                      <p className={`text-xs mt-1 ${zone.colorClass}`}>
                        {zone.emoji} {ebpm} BPM · {zone.label}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => onPreview(i)}
                    className={`w-full py-2 rounded-lg font-bold text-sm border transition-all
                      ${isPlaying
                        ? 'bg-fuschia border-fuschia text-white'
                        : 'border-blue text-blue hover:bg-blue hover:text-dark-base'
                      }`}
                  >
                    {isPlaying ? '⏹ Stop' : '▶ Preview'}
                  </button>
                  <button
                    onClick={() => onClear(i)}
                    className="w-full py-1.5 rounded-lg text-xs border border-dark-border text-gray-400 hover:border-fuschia hover:text-fuschia transition-all"
                  >
                    Replace
                  </button>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center gap-2">
                  <p className="text-gray-600 text-sm">Empty</p>
                  <button
                    onClick={() => onSave(i)}
                    className="w-full py-2 rounded-lg font-bold text-sm border border-dark-border text-gray-400 hover:border-fuschia hover:text-fuschia transition-all"
                  >
                    Save {currentTempo === 100 ? '100%' : currentTempo > 100 ? `+${currentTempo - 100}%` : `${currentTempo - 100}%`} here
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
