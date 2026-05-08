export async function detectBpm(audioBuffer: AudioBuffer): Promise<number> {
  const sampleRate = audioBuffer.sampleRate;
  const data = audioBuffer.getChannelData(0);

  // Split audio into 50ms energy windows
  const windowSize = Math.floor(sampleRate * 0.05);
  const energies: number[] = [];

  for (let i = 0; i + windowSize < data.length; i += windowSize) {
    let energy = 0;
    for (let j = 0; j < windowSize; j++) {
      energy += data[i + j] * data[i + j];
    }
    energies.push(energy / windowSize);
  }

  // Detect peaks above 1.5× average energy
  const avg = energies.reduce((a, b) => a + b, 0) / energies.length;
  const threshold = avg * 1.5;
  const peakTimes: number[] = [];

  for (let i = 1; i < energies.length - 1; i++) {
    if (
      energies[i] > threshold &&
      energies[i] > energies[i - 1] &&
      energies[i] > energies[i + 1]
    ) {
      peakTimes.push((i * windowSize) / sampleRate);
    }
  }

  if (peakTimes.length < 4) return 120;

  // Build histogram of inter-peak intervals
  const intervals: number[] = [];
  for (let i = 1; i < peakTimes.length; i++) {
    intervals.push(peakTimes[i] - peakTimes[i - 1]);
  }

  const counts = new Map<number, number>();
  for (const iv of intervals) {
    const key = Math.round(iv * 20) / 20; // round to nearest 0.05s
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  let bestInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  let maxCount = 0;
  for (const [iv, count] of counts) {
    if (count > maxCount) {
      maxCount = count;
      bestInterval = iv;
    }
  }

  let bpm = Math.round(60 / bestInterval);

  // Fold into 60–180 BPM range
  while (bpm < 60) bpm *= 2;
  while (bpm > 180) bpm = Math.round(bpm / 2);

  return bpm;
}
