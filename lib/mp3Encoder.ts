// lamejs ships no ESM export — require() is the only import path.
// This is a known limitation (package last published 2017, no @types).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const lamejs = require('lamejs');

function floatToInt16(float32: Float32Array): Int16Array {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return int16;
}

export function buildFilename(originalName: string, tempoPercent: number): string {
  const base = originalName.replace(/\.[^.]+$/, '');
  const offset = Math.round(tempoPercent - 100);
  const label = offset === 0 ? '100%' : offset > 0 ? `+${offset}%` : `${offset}%`;
  return `${base}_${label}.mp3`;
}

export function encodeAndDownload(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  filename: string
): void {
  const encoder = new lamejs.Mp3Encoder(2, sampleRate, 128);
  const chunks: Uint8Array[] = [];
  const blockSize = 1152;

  for (let i = 0; i < left.length; i += blockSize) {
    const l = left.subarray(i, i + blockSize);
    const r = right.subarray(i, i + blockSize);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const buf: any = encoder.encodeBuffer(floatToInt16(l), floatToInt16(r));
    if (buf.length > 0) chunks.push(new Uint8Array(buf));
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tail: any = encoder.flush();
  if (tail.length > 0) chunks.push(new Uint8Array(tail));

  // Merge all chunks into one buffer so Blob accepts a plain ArrayBuffer
  const totalLength = chunks.reduce((n, c) => n + c.length, 0);
  const merged = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.length; }

  const blob = new Blob([merged.buffer as ArrayBuffer], { type: 'audio/mpeg' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
