/**
 * audioProcessor.ts
 *
 * Decodes any browser-supported audio file, downmixes to mono,
 * and enforces the 856's 20-second maximum loop length.
 */

/** 856 hardware constraint: max 20 seconds per loop */
export const MAX_LOOP_SECONDS = 20;

export const SUPPORTED_EXTENSIONS = /\.(wav|mp3|ogg|flac|aif|aiff|m4a|webm|mp4|opus)$/i;

export function isAudioFile(file: File): boolean {
  return file.type.startsWith('audio/') || SUPPORTED_EXTENSIONS.test(file.name);
}

export interface DecodedAudio {
  /** Mono PCM samples, normalized to [-1, 1] */
  samples: Float32Array;
  /** Sample rate of the decoded audio */
  sampleRate: number;
  /** Duration in seconds (after trimming) */
  duration: number;
  /** Original duration before any trimming */
  originalDuration: number;
  /** True if the file was longer than MAX_LOOP_SECONDS and was truncated */
  wasTrimmed: boolean;
  /** Original file name */
  filename: string;
}

/** Downmix a multi-channel AudioBuffer to mono Float32Array */
function downmixToMono(buf: AudioBuffer): Float32Array {
  const len = buf.length;
  const out = new Float32Array(len);
  const numChannels = buf.numberOfChannels;
  for (let ch = 0; ch < numChannels; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      out[i] += data[i];
    }
  }
  if (numChannels > 1) {
    for (let i = 0; i < len; i++) {
      out[i] /= numChannels;
    }
  }
  return out;
}

export async function decodeAudioFile(file: File): Promise<DecodedAudio> {
  const arrayBuffer = await file.arrayBuffer();

  const ctx = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(arrayBuffer);
  } finally {
    ctx.close();
  }

  const originalDuration = decoded.duration;
  const sampleRate = decoded.sampleRate;
  const maxSamples = Math.floor(MAX_LOOP_SECONDS * sampleRate);
  const wasTrimmed = decoded.length > maxSamples;

  // Downmix to mono
  let samples = downmixToMono(decoded);

  // Trim to max loop length
  if (wasTrimmed) {
    samples = samples.slice(0, maxSamples);
  }

  return {
    samples,
    sampleRate,
    duration: samples.length / sampleRate,
    originalDuration,
    wasTrimmed,
    filename: file.name,
  };
}
