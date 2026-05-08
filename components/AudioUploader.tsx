'use client';

import { useRef, useState } from 'react';

const ACCEPTED = ['audio/mpeg', 'audio/wav', 'audio/flac', 'audio/x-flac', 'audio/mp4', 'audio/x-m4a', 'video/mp4'];
const ACCEPTED_EXT = ['.mp3', '.wav', '.flac', '.m4a'];

interface Props {
  onFile: (file: File) => void;
  disabled?: boolean;
}

export default function AudioUploader({ onFile, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleFile(file: File) {
    const ok =
      ACCEPTED.includes(file.type) ||
      ACCEPTED_EXT.some(ext => file.name.toLowerCase().endsWith(ext));
    if (!ok) {
      alert('Please upload an MP3, WAV, FLAC, or M4A file.');
      return;
    }
    onFile(file);
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div
      onClick={() => !disabled && inputRef.current?.click()}
      onDragOver={e => { e.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={disabled ? undefined : onDrop}
      className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center cursor-pointer transition-all
        ${disabled ? 'opacity-40 cursor-not-allowed' : 'hover:border-blue hover:bg-dark-hover'}
        ${dragging ? 'border-blue bg-dark-hover scale-[1.01]' : 'border-dark-border'}`}
    >
      <input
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
    </div>
  );
}
