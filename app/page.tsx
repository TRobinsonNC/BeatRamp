'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';

import TabWarning from '@/components/TabWarning';
import AudioUploader from '@/components/AudioUploader';
import BpmIndicator from '@/components/BpmIndicator';
import TempoControls from '@/components/TempoControls';
import SpeedSlots, { Slot } from '@/components/SpeedSlots';
import DownloadPanel from '@/components/DownloadPanel';

import { decodeFile, playAt, stopPlayback } from '@/lib/audioEngine';
import { detectBpm } from '@/lib/bpmDetector';
import { buildFilename, encodeAndDownload } from '@/lib/mp3Encoder';
import { processOffline } from '@/lib/audioEngine';

// WaveSurfer uses the DOM — load only in the browser
const WaveformDisplay = dynamic(() => import('@/components/WaveformDisplay'), { ssr: false });
const PaymentModal = dynamic(() => import('@/components/PaymentModal'), { ssr: false });

const EMPTY_SLOTS: Slot[] = [{ tempo: null }, { tempo: null }, { tempo: null }];

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [fileName, setFileName] = useState('');
  const [bpm, setBpm] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [tempo, setTempo] = useState(100);
  const [slots, setSlots] = useState<Slot[]>(EMPTY_SLOTS);
  const [playingSlot, setPlayingSlot] = useState<number | null>(null);
  const [isPreviewingCurrent, setIsPreviewingCurrent] = useState(false);

  const [showPayment, setShowPayment] = useState(false);
  const [isEncoding, setIsEncoding] = useState(false);
  const [encodingProgress, setEncodingProgress] = useState(0);
  const [encodingLabel, setEncodingLabel] = useState('');

  async function handleFile(f: File) {
    stopPlayback();
    setPlayingSlot(null);
    setLoadError(null);
    setIsLoading(true);
    setBpm(null);
    setAudioBuffer(null);
    setFile(null);
    setSlots(EMPTY_SLOTS);
    setIsPreviewingCurrent(false);

    try {
      const buffer = await decodeFile(f);
      setAudioBuffer(buffer);
      setFile(f);
      setFileName(f.name);
      const detected = await detectBpm(buffer);
      setBpm(detected);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load file.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleSaveSlot(index: number) {
    setSlots(prev => {
      const next = [...prev];
      next[index] = { tempo };
      return next;
    });
  }

  function handleClearSlot(index: number) {
    setSlots(prev => {
      const next = [...prev];
      next[index] = { tempo: null };
      return next;
    });
  }

  function handlePreviewCurrent() {
    if (!audioBuffer) return;
    if (isPreviewingCurrent) {
      stopPlayback();
      setIsPreviewingCurrent(false);
      return;
    }
    stopPlayback();
    setPlayingSlot(null);
    setIsPreviewingCurrent(true);
    playAt(audioBuffer, tempo, () => setIsPreviewingCurrent(false));
  }

  function handlePreviewSlot(index: number) {
    if (!audioBuffer) return;
    if (playingSlot === index) {
      stopPlayback();
      setPlayingSlot(null);
      return;
    }
    const slotTempo = slots[index].tempo;
    if (slotTempo === null) return;
    stopPlayback();
    setIsPreviewingCurrent(false);
    setPlayingSlot(index);
    playAt(audioBuffer, slotTempo, () => setPlayingSlot(null));
  }

  function handleTempoChange(newTempo: number) {
    setTempo(newTempo);
  }

  async function handlePaymentSuccess() {
    setShowPayment(false);
    await runDownloads();
  }

  async function runDownloads() {
    if (!audioBuffer) return;

    const filledSlots = slots
      .map((s, i) => ({ ...s, index: i }))
      .filter(s => s.tempo !== null);

    stopPlayback();
    setPlayingSlot(null);
    setIsEncoding(true);

    for (let i = 0; i < filledSlots.length; i++) {
      const slot = filledSlots[i];
      const tempoVal = slot.tempo!;
      setEncodingLabel(`Encoding speed ${i + 1} of ${filledSlots.length}…`);

      const { left, right, sampleRate } = await processOffline(
        audioBuffer,
        tempoVal,
        p => setEncodingProgress((i + p) / filledSlots.length)
      );

      const name = buildFilename(fileName, tempoVal);
      encodeAndDownload(left, right, sampleRate, name);

      setEncodingProgress((i + 1) / filledSlots.length);
    }

    setIsEncoding(false);
    setEncodingProgress(0);
    setEncodingLabel('');
  }

  const onWaveformReady = useCallback(() => {}, []);

  const hasFile = !!audioBuffer;
  const showWarning = hasFile || isEncoding || showPayment;

  return (
    <div className="min-h-screen flex flex-col">
      <TabWarning active={showWarning} urgent={isEncoding || showPayment} />

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-8 flex flex-col gap-8">

        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-black tracking-tight">
            <span className="text-blue">Beat</span><span className="text-fuschia">Ramp</span>
          </h1>
          <p className="text-gray-400 mt-1 text-sm">Practice at your speed. Download at your tempo.</p>
        </div>

        {/* Upload */}
        <section className="flex flex-col gap-3">
          <AudioUploader onFile={handleFile} disabled={isLoading || isEncoding} />
          {isLoading && (
            <p className="text-center text-blue text-sm animate-pulse">Analyzing your song…</p>
          )}
          {loadError && (
            <div className="rounded-xl border border-red-500 bg-dark-card p-4 text-sm text-red-400">
              <p className="font-bold mb-1">Could not load this file</p>
              <p>{loadError}</p>
            </div>
          )}
        </section>

        {/* Waveform */}
        {file && (
          <WaveformDisplay file={file} onReady={onWaveformReady} />
        )}

        {/* BPM + Tempo controls — only show once audio is loaded */}
        {hasFile && bpm && (
          <>
            <BpmIndicator originalBpm={bpm} tempoPercent={tempo} />

            <section className="bg-dark-card rounded-xl border border-dark-border p-5 flex flex-col gap-5">
              <h2 className="text-blue font-bold text-lg">Set Your Practice Tempo</h2>
              <TempoControls tempo={tempo} onChange={handleTempoChange} />
              <button
                onClick={handlePreviewCurrent}
                className={`w-full py-2.5 rounded-lg font-bold text-sm border transition-all
                  ${isPreviewingCurrent
                    ? 'bg-fuschia border-fuschia text-white'
                    : 'border-blue text-blue hover:bg-blue hover:text-dark-base'
                  }`}
              >
                {isPreviewingCurrent ? '⏹ Stop Preview' : '▶ Preview at this tempo'}
              </button>
            </section>

            <SpeedSlots
              slots={slots}
              currentTempo={tempo}
              originalBpm={bpm}
              playingSlot={playingSlot}
              onSave={handleSaveSlot}
              onPreview={handlePreviewSlot}
              onClear={handleClearSlot}
            />

            <DownloadPanel
              slots={slots}
              hasFile={hasFile}
              onDownloadAll={() => setShowPayment(true)}
              isEncoding={isEncoding}
              encodingProgress={encodingProgress}
              encodingLabel={encodingLabel}
            />
          </>
        )}

        {/* Footer */}
        <footer className="text-center text-blue text-xs pb-4">
          All audio processing happens in your browser — your music is never uploaded anywhere.
        </footer>
      </main>

      {showPayment && (
        <PaymentModal
          onSuccess={handlePaymentSuccess}
          onClose={() => setShowPayment(false)}
        />
      )}
    </div>
  );
}
