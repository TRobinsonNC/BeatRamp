'use client';

import { useRef, useState } from 'react';

interface Props {
  onFile: (file: File) => void;
  disabled?: boolean;
}

export default function AudioUploader({ onFile, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFile(file);
    e.target.value = '';
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  }

  return (
    <label
      htmlFor="audio-upload"
      onDragOver={e => { e.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={disabled ? undefined : onDrop}
      className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-all
        ${disabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer hover:border-blue hover:bg-dark-hover'}
        ${dragging ? 'border-blue bg-dark-hover scale-[1.01]' : 'border-dark-border'}`}
    >
      <input
        id="audio-upload"
        ref={inputRef}
        type="file"
        accept=".mp3,.wav,.flac,.m4a,audio/*"
        onChange={onInputChange}
        className="hidden"
        disabled={disabled}
      />
      <div className="text-4xl">🎵</div>
      <p className="text-blue font-bold text-lg">Drop your song here</p>
      <p className="text-gray-400 text-sm">or click to browse</p>
      <p className="text-gray-500 text-xs">MP3 · WAV · FLAC · M4A</p>
    </label>
  );
}
