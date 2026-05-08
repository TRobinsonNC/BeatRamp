'use client';

interface Props {
  active: boolean;
  urgent?: boolean;
}

export default function TabWarning({ active, urgent = false }: Props) {
  if (!active) return null;

  return (
    <div
      className={`w-full py-2 px-4 text-center text-sm font-bold tracking-wide transition-colors ${
        urgent
          ? 'bg-fuschia text-white animate-pulse'
          : 'bg-dark-card border border-fuschia text-fuschia'
      }`}
    >
      ⚠️ Do Not Close This Tab — your audio work will be lost
    </div>
  );
}
