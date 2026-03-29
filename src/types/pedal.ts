// ─── Enums (as const objects for erasableSyntaxOnly compatibility) ────────────

export const RecordMode = {
  FREE: 0,
  REB:  1,   // R=B
  AREC: 2,
} as const;
export type RecordMode = typeof RecordMode[keyof typeof RecordMode];

export const FeedbackState = {
  OFF:     0,
  N1_ONLY: 1,
  ALL:     2,
} as const;
export type FeedbackState = typeof FeedbackState[keyof typeof FeedbackState];

export const StrideMode = {
  ABS:    'ABS',
  STRIDE: 'STRIDE',
  UNI:    'UNI',
} as const;
export type StrideMode = typeof StrideMode[keyof typeof StrideMode];

// ─── Per-note-set CC offsets (relative to note base) ─────────────────────────

export const NOTE_CC = {
  PITCH_FINE_1:   0,
  PITCH_FINE_2:   1,
  PITCH_FINE_3:   2,
  ENVELOPE:       3,
  LENGTH:         4,
  PITCH_COARSE_1: 5,
  PITCH_COARSE_2: 6,
  PITCH_COARSE_3: 7,
  GAIN:           8,
  POSITION:       9,
  STRIDE:         10,
  OFFSET:         11,
  FADE:           12,
  FREE_DELTA:     13,
  REPEATS:        14,
  STRIDE_RESET:   15,
  PLAYBACK:       16,
  SWING:          17,
} as const;

export const NOTE_BASE = [0, 18, 36] as const; // N1, N2, N3

// ─── Global CCs ───────────────────────────────────────────────────────────────

export const GLOBAL_CC = {
  TEMPO_COARSE:    54,
  TEMPO_FINE:      55,
  TEMPO_SCALE:     56,
  TEMPO_NUDGE:     57,
  PRESET_STORE:    58,
  PRESET_RECALL:   59,
  RECORD:          60,
  PLAY:            61,
  RECORD_MODE:     62,
  FEEDBACK:        63,
  STRIDE_RESET_N1: 64,
  STRIDE_RESET_N2: 65,
  STRIDE_RESET_N3: 66,
} as const;

// ─── Per-note-set state ────────────────────────────────────────────────────────

export interface NoteSetState {
  pitchFine1:   number;  // 0–127, center=64 (±50 cents)
  pitchFine2:   number;
  pitchFine3:   number;
  envelope:     number;  // 0–127
  length:       number;  // 0–127
  pitchCoarse1: number;  // 0–127
  pitchCoarse2: number;
  pitchCoarse3: number;
  gain:         number;  // 0–127
  position:     number;  // 0–127
  stride:       number;  // 0–127
  offset:       number;  // 0–127
  fade:         number;  // 0–127
  freeDelta:    number;  // 0–127
  repeats:      number;  // 0–127
  strideReset:  number;  // 0–3
  playback:     number;  // 0–127
  swing:        number;  // 0–127
}

export const DEFAULT_NOTE_SET: NoteSetState = {
  pitchFine1:   64,
  pitchFine2:   64,
  pitchFine3:   64,
  envelope:     64,
  length:       127,
  pitchCoarse1: 64,
  pitchCoarse2: 64,
  pitchCoarse3: 64,
  gain:         100,
  position:     0,
  stride:       64,
  offset:       0,
  fade:         64,
  freeDelta:    64,
  repeats:      0,
  strideReset:  0,
  playback:     0,
  swing:        0,
};

// ─── Global state ─────────────────────────────────────────────────────────────

export interface GlobalState {
  tempoCoarse:  number;  // 0–127 → 11–60 BPM
  tempoFine:    number;  // 0–127, center=64 (±10 BPM)
  tempoScale:   number;  // 0–127, center=64
  recordMode:   RecordMode;
  feedback:     FeedbackState;
  isRecording:  boolean;
  isPlaying:    boolean;
}

export const DEFAULT_GLOBAL: GlobalState = {
  tempoCoarse:  64,   // ~140 LPM midpoint
  tempoFine:    64,
  tempoScale:   64,
  recordMode:   RecordMode.REB,
  feedback:     FeedbackState.OFF,
  isRecording:  false,
  isPlaying:    false,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Convert CC 54 value (0–127) to Loops/Minute (40–240) */
export function tempoCoarseToBpm(cc: number): number {
  return Math.round(40 + (cc / 127) * 200);
}

/** Convert CC 55 fine value (0–127, center=64) to ±10 LPM offset */
export function tempoFineToBpmOffset(cc: number): number {
  return ((cc - 64) / 63) * 10;
}

/** Total effective BPM from both tempo CCs */
export function effectiveBpm(coarse: number, fine: number): number {
  return Math.max(1, tempoCoarseToBpm(coarse) + tempoFineToBpmOffset(fine));
}

/** Tooltip descriptions for each note CC field */
export const NOTE_CC_LABELS: Record<keyof NoteSetState, { label: string; tip: string }> = {
  length:       { label: 'Length',         tip: 'Sample length from loop start to full loop duration.' },
  position:     { label: 'Position',       tip: 'Start position of the sample within the recording.' },
  stride:       { label: 'Stride',         tip: 'Rate of position advancement per note repetition (in STRIDE mode).' },
  repeats:      { label: 'Repeats',        tip: 'Number of times the sample repeats per loop cycle.' },
  playback:     { label: 'Playback',        tip: 'Playback rate — controls how often this note fires: every loop, every 2nd, 3rd, or 4th loop.' },
  swing:        { label: 'Swing',          tip: 'Timing offset applied to alternating repeats.' },
  offset:       { label: 'Offset',         tip: 'Playback start offset relative to the BEAT (loop start) marker.' },
  freeDelta:    { label: 'Delta',          tip: 'Spacing between repeats (in FREE mode), or fine tempo adjust (in N1/QUANT mode).' },
  pitchCoarse1: { label: 'Pitch C 1',      tip: 'Coarse pitch for repeat position 1 (wider range than physical knob).' },
  pitchCoarse2: { label: 'Pitch C 2',      tip: 'Coarse pitch for repeat position 2.' },
  pitchCoarse3: { label: 'Pitch C 3',      tip: 'Coarse pitch for repeat position 3.' },
  pitchFine1:   { label: 'Pitch F 1',      tip: 'Fine pitch (±50 cents) for repeat position 1.' },
  pitchFine2:   { label: 'Pitch F 2',      tip: 'Fine pitch (±50 cents) for repeat position 2.' },
  pitchFine3:   { label: 'Pitch F 3',      tip: 'Fine pitch (±50 cents) for repeat position 3.' },
  gain:         { label: 'Gain',           tip: 'Output volume for this note set.' },
  envelope:     { label: 'Envelope',       tip: 'Attack/decay shape of each sample playback event.' },
  fade:         { label: 'Fade',           tip: 'Fade direction and amount applied across repeats.' },
  strideReset:  { label: 'Stride Reset',   tip: '0=reset accumulator, 1=disable note stride, 2=disable repeat stride, ≥3=all.' },
};
