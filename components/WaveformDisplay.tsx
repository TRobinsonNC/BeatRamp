'use client';

import { useEffect, useRef } from 'react';
import WaveSurfer from 'wavesurfer.js';

interface Props {
  file: File | null;
  onReady?: () => void;
}

export default function WaveformDisplay({ file, onReady }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WaveSurfer | null>(null);

  useEffect(() => {
    if (!containerRef.current || !file) return;

    if (wsRef.current) {
      wsRef.current.destroy();
      wsRef.current = null;
    }

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: '#0080d0',
      progressColor: '#ff1eb8',
      height: 72,
      interact: false,
      normalize: true,
    });

    ws.loadBlob(file).then(() => onReady?.());
    wsRef.current = ws;

    return () => {
      ws.destroy();
      wsRef.current = null;
    };
  }, [file, onReady]);

  if (!file) return null;

  return (
    <div className="w-full rounded-xl overflow-hidden bg-dark-card border border-dark-border p-3">
      <div ref={containerRef} />
    </div>
  );
}
