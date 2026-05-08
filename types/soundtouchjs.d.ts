declare module 'soundtouchjs' {
  export class SoundTouch {
    tempo: number;
    pitch: number;
    rate: number;
  }

  export class SimpleFilter {
    constructor(source: unknown, pipe: SoundTouch);
    extract(target: Float32Array, numFrames: number): number;
    sourceSound: unknown;
  }

  export function getWebAudioNode(
    context: AudioContext,
    filter: SimpleFilter,
    onEnd?: (samplesExtracted: number) => void,
    bufferSize?: number
  ): ScriptProcessorNode;
}
