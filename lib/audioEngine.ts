let audioCtx: AudioContext | null = null;
let currentBuffer: AudioBuffer | null = null;
let currentNode: AudioNode | null = null;
let gainNode: GainNode | null = null;
let playbackActive = false;
let previewTimer: ReturnType<typeof setTimeout> | null = null;
let fadeTimer: ReturnType<typeof setTimeout> | null = null;

const PREVIEW_LIMIT_MS = 30_000;
const FADE_DURATION_MS = 4_000;

function getAudioContext(): AudioContext {
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new AudioContext();
  }
  return audioCtx;
}

class BufferSource {
  private position = 0;
  readonly sampleRate: number;

  constructor(private buffer: AudioBuffer) {
    this.sampleRate = buffer.sampleRate;
  }

  extract(target: Float32Array, numFrames: number): number {
    const left = this.buffer.getChannelData(0);
    const right =
      this.buffer.numberOfChannels > 1
        ? this.buffer.getChannelData(1)
        : this.buffer.getChannelData(0);

    const available = Math.min(numFrames, left.length - this.position);
    if (available <= 0) return 0;

    for (let i = 0; i < available; i++) {
      target[i * 2] = left[this.position + i];
      target[i * 2 + 1] = right[this.position + i];
    }
    this.position += available;
    return available;
  }
}

export async function decodeFile(file: File): Promise<AudioBuffer> {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') await ctx.resume();

  const arrayBuffer = await file.arrayBuffer();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    currentBuffer = decoded;
    return decoded;
  } catch {
    throw new Error(
      'Could not decode this file. If it is an M4A purchased from iTunes it may be DRM-protected. ' +
        'Try an MP3, WAV, or FLAC version of the same song — those formats are never DRM-locked.'
    );
  }
}

export function stopPlayback(): void {
  if (fadeTimer) {
    clearTimeout(fadeTimer);
    fadeTimer = null;
  }
  if (previewTimer) {
    clearTimeout(previewTimer);
    previewTimer = null;
  }
  if (currentNode) {
    try { currentNode.disconnect(); } catch { /* already disconnected */ }
    currentNode = null;
  }
  if (gainNode) {
    try {
      gainNode.gain.cancelScheduledValues(0);
      gainNode.disconnect();
    } catch { /* already disconnected */ }
    gainNode = null;
  }
  playbackActive = false;
}

export async function playAt(
  buffer: AudioBuffer,
  tempoPercent: number,
  onEnd?: () => void
): Promise<void> {
  stopPlayback();

  let endFired = false;
  const fireEnd = () => {
    if (!endFired) {
      endFired = true;
      onEnd?.();
    }
  };

  const ctx = getAudioContext();
  if (ctx.state === 'suspended') ctx.resume();

  // Dynamic import keeps soundtouchjs out of the server-side bundle
  const { SoundTouch, SimpleFilter, getWebAudioNode } = await import('soundtouchjs');

  const st = new SoundTouch();
  st.tempo = tempoPercent / 100;

  const source = new BufferSource(buffer);
  const filter = new SimpleFilter(source, st);

  // Route audio through a GainNode so we can fade it out
  gainNode = ctx.createGain();
  gainNode.gain.setValueAtTime(1, ctx.currentTime);
  gainNode.connect(ctx.destination);

  const node = getWebAudioNode(ctx, filter, (samples: number) => {
    if (samples === 0 && playbackActive) {
      playbackActive = false;
      currentNode = null;
      fireEnd();
    }
  });

  node.connect(gainNode);
  currentNode = node;
  playbackActive = true;

  // Begin 4-second fade-out 4 seconds before the preview limit
  fadeTimer = setTimeout(() => {
    if (gainNode && playbackActive) {
      // Anchor the current value so the ramp starts from exactly 1.0
      gainNode.gain.setValueAtTime(1, ctx.currentTime);
      // Exponential ramp fades at a constant dB rate — sounds smooth throughout
      // (can't ramp to true 0, so target near-silence instead)
      gainNode.gain.exponentialRampToValueAtTime(
        0.0001,
        ctx.currentTime + FADE_DURATION_MS / 1000
      );
    }
    fadeTimer = null;
  }, PREVIEW_LIMIT_MS - FADE_DURATION_MS);

  // Hard stop at the limit (gain will already be at 0)
  previewTimer = setTimeout(() => {
    stopPlayback();
    fireEnd();
  }, PREVIEW_LIMIT_MS);
}

export async function processOffline(
  buffer: AudioBuffer,
  tempoPercent: number,
  onProgress: (pct: number) => void
): Promise<{ left: Float32Array; right: Float32Array; sampleRate: number }> {
  const { SoundTouch, SimpleFilter } = await import('soundtouchjs');

  const st = new SoundTouch();
  st.tempo = tempoPercent / 100;

  const source = new BufferSource(buffer);
  const filter = new SimpleFilter(source, st);

  const batchSize = 8192;
  const estimatedFrames = Math.ceil((buffer.length / tempoPercent) * 100 * 1.05);
  const samples = new Float32Array(batchSize * 2);
  let left = new Float32Array(estimatedFrames);
  let right = new Float32Array(estimatedFrames);
  let totalExtracted = 0;

  let extracted: number;
  do {
    extracted = filter.extract(samples, batchSize);

    // Grow buffers if the estimate was too small
    if (totalExtracted + extracted > left.length) {
      const newLeft = new Float32Array(left.length * 2);
      newLeft.set(left);
      left = newLeft;
      const newRight = new Float32Array(right.length * 2);
      newRight.set(right);
      right = newRight;
    }

    for (let i = 0; i < extracted; i++) {
      left[totalExtracted + i] = samples[i * 2];
      right[totalExtracted + i] = samples[i * 2 + 1];
    }
    totalExtracted += extracted;
    onProgress(Math.min(totalExtracted / estimatedFrames, 0.95));

    await new Promise(resolve => setTimeout(resolve, 0));
  } while (extracted > 0);

  onProgress(1);

  return {
    left: left.slice(0, totalExtracted),
    right: right.slice(0, totalExtracted),
    sampleRate: buffer.sampleRate,
  };
}

export function getCurrentBuffer(): AudioBuffer | null {
  return currentBuffer;
}

export function isPlaying(): boolean {
  return playbackActive;
}

export async function releaseAudioContext(): Promise<void> {
  if (audioCtx && audioCtx.state !== 'closed') {
    await audioCtx.close();
    audioCtx = null;
  }
}
