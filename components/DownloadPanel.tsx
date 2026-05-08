'use client';

import { Slot } from '@/components/SpeedSlots';

interface Props {
  slots: Slot[];
  hasFile: boolean;
  onDownloadAll: () => void;
  isEncoding: boolean;
  encodingProgress: number;
  encodingLabel: string;
}

export default function DownloadPanel({
  slots,
  hasFile,
  onDownloadAll,
  isEncoding,
  encodingProgress,
  encodingLabel,
}: Props) {
  const filledCount = slots.filter(s => s.tempo !== null).length;
  const canDownload = hasFile && filledCount > 0 && !isEncoding;

  return (
    <div className="flex flex-col gap-3">
      {isEncoding ? (
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-sm text-gray-400">
            <span>{encodingLabel}</span>
            <span>{Math.round(encodingProgress * 100)}%</span>
          </div>
          <div className="w-full h-2 bg-dark-border rounded-full overflow-hidden">
            <div
              className="h-full bg-fuschia transition-all duration-200 rounded-full"
              style={{ width: `${encodingProgress * 100}%` }}
            />
          </div>
          <p className="text-center text-xs text-fuschia font-bold animate-pulse">
            ⚠️ Do Not Close This Tab — encoding in progress
          </p>
        </div>
      ) : (
        <button
          onClick={onDownloadAll}
          disabled={!canDownload}
          className={`w-full py-4 rounded-xl font-bold text-lg transition-all
            ${canDownload
              ? 'bg-blue text-dark-base hover:opacity-90 shadow-lg shadow-blue/20'
              : 'bg-dark-card border border-dark-border text-gray-600 cursor-not-allowed'
            }`}
        >
          {!hasFile
            ? 'Upload a song first'
            : filledCount === 0
            ? 'Save at least 1 speed slot'
            : `Download ${filledCount} Practice Speed${filledCount > 1 ? 's' : ''} — $1.99`}
        </button>
      )}
    </div>
  );
}
