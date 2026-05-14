'use client';

interface Props {
  tempo: number;
  onChange: (tempo: number) => void;
}

function clamp(v: number) {
  return Math.min(120, Math.max(80, v));
}

export default function TempoControls({ tempo, onChange }: Props) {
  function handleSlider(e: React.ChangeEvent<HTMLInputElement>) {
    onChange(Number(e.target.value));
  }

  function handleNumeric(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Number(e.target.value);
    if (!isNaN(v)) onChange(clamp(v));
  }

  return (
    <div className="flex flex-col gap-4">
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
