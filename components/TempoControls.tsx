'use client';

interface Props {
  tempo: number;
  onChange: (tempo: number) => void;
}

const PRESETS = [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10];

function clamp(v: number) {
  return Math.min(120, Math.max(80, v));
}

export default function TempoControls({ tempo, onChange }: Props) {
  const offset = Math.round(tempo - 100);

  function handleSlider(e: React.ChangeEvent<HTMLInputElement>) {
    onChange(Number(e.target.value));
  }

  function handleNumeric(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Number(e.target.value);
    if (!isNaN(v)) onChange(clamp(v));
  }

  function handlePreset(delta: number) {
    onChange(clamp(100 + delta));
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Preset buttons */}
      <div className="flex flex-wrap gap-2 justify-center">
        {PRESETS.map(delta => {
          const active = offset === delta;
          const label = delta === 0 ? '100%' : delta > 0 ? `+${delta}%` : `${delta}%`;
          return (
            <button
              key={delta}
              onClick={() => handlePreset(delta)}
              className={`px-3 py-1.5 rounded-lg text-sm font-bold border transition-all
                ${active
                  ? 'bg-fuschia border-fuschia text-white'
                  : 'border-dark-border text-gray-300 hover:border-blue hover:text-blue bg-dark-card'
                }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Slider */}
      <div className="flex items-center gap-3">
        <span className="text-gray-500 text-xs w-8 text-right">80%</span>
        <input
          type="range"
          min={80}
          max={120}
          value={tempo}
          onChange={handleSlider}
          className="flex-1 accent-blue h-2 cursor-pointer"
        />
        <span className="text-gray-500 text-xs w-10">120%</span>
      </div>

      {/* Numeric input */}
      <div className="flex items-center justify-center gap-3">
        <label className="text-gray-400 text-sm">Exact tempo:</label>
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={80}
            max={120}
            value={tempo}
            onChange={handleNumeric}
            className="w-20 bg-dark-card border border-dark-border rounded-lg px-3 py-1.5 text-center text-white font-bold text-lg focus:outline-none focus:border-blue"
          />
          <span className="text-gray-400">%</span>
        </div>
      </div>
    </div>
  );
}
