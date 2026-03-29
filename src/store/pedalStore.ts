import { create } from 'zustand';
import { sendCC as engineSendCC, sendNote as engineSendNote } from '../midi/midiEngine';
import type {
  NoteSetState,
  GlobalState,
} from '../types/pedal';
import {
  DEFAULT_NOTE_SET,
  DEFAULT_GLOBAL,
  NOTE_BASE,
  NOTE_CC,
  GLOBAL_CC,
  RecordMode,
  FeedbackState,
} from '../types/pedal';


// ─── Key mapping: NoteSetState field → NOTE_CC offset ─────────────────────────

const NOTE_FIELD_TO_CC: Record<keyof NoteSetState, number> = {
  pitchFine1:   NOTE_CC.PITCH_FINE_1,
  pitchFine2:   NOTE_CC.PITCH_FINE_2,
  pitchFine3:   NOTE_CC.PITCH_FINE_3,
  envelope:     NOTE_CC.ENVELOPE,
  length:       NOTE_CC.LENGTH,
  pitchCoarse1: NOTE_CC.PITCH_COARSE_1,
  pitchCoarse2: NOTE_CC.PITCH_COARSE_2,
  pitchCoarse3: NOTE_CC.PITCH_COARSE_3,
  gain:         NOTE_CC.GAIN,
  position:     NOTE_CC.POSITION,
  stride:       NOTE_CC.STRIDE,
  offset:       NOTE_CC.OFFSET,
  fade:         NOTE_CC.FADE,
  freeDelta:    NOTE_CC.FREE_DELTA,
  repeats:      NOTE_CC.REPEATS,
  strideReset:  NOTE_CC.STRIDE_RESET,
  playback:     NOTE_CC.PLAYBACK,
  swing:        NOTE_CC.SWING,
};

// ─── Store shape ──────────────────────────────────────────────────────────────

interface PedalStore {
  // MIDI connection
  midiOutput: MIDIOutput | null;
  midiChannel: number; // 1–16
  setMidiOutput: (output: MIDIOutput | null) => void;
  setMidiChannel: (ch: number) => void;

  // Per-note-set state (indices 0=N1, 1=N2, 2=N3)
  noteSets: [NoteSetState, NoteSetState, NoteSetState];
  setNoteField: (noteIndex: 0 | 1 | 2, field: keyof NoteSetState, value: number) => void;

  // Global state
  global: GlobalState;
  setGlobalField: <K extends keyof GlobalState>(field: K, value: GlobalState[K]) => void;

  // Transport helpers (convenience wrappers that also send MIDI)
  toggleRecord: () => void;
  togglePlay: () => void;
  setRecordMode: (mode: RecordMode) => void;
  setFeedback: (state: FeedbackState) => void;
  storePreset: (preset: 0 | 1 | 2) => void;
  recallPreset: (preset: 0 | 1 | 2) => void;

  // Raw send helpers
  sendCC: (cc: number, value: number) => void;
  sendNote: (note: number, velocity: number) => void;
}

// ─── Store implementation ─────────────────────────────────────────────────────

export const usePedalStore = create<PedalStore>((set, get) => ({
  midiOutput: null,
  midiChannel: 1,
  setMidiOutput: (output) => set({ midiOutput: output }),
  setMidiChannel: (ch) => set({ midiChannel: ch }),

  noteSets: [
    { ...DEFAULT_NOTE_SET },
    { ...DEFAULT_NOTE_SET },
    { ...DEFAULT_NOTE_SET },
  ],

  setNoteField: (noteIndex, field, value) => {
    const { midiOutput, midiChannel, noteSets } = get();
    const updated = noteSets.map((ns, i) =>
      i === noteIndex ? { ...ns, [field]: value } : ns,
    ) as [NoteSetState, NoteSetState, NoteSetState];
    set({ noteSets: updated });
    if (midiOutput) {
      const cc = NOTE_BASE[noteIndex] + NOTE_FIELD_TO_CC[field];
      engineSendCC(midiOutput, midiChannel, cc, value);
    }
  },

  global: { ...DEFAULT_GLOBAL },

  setGlobalField: (field, value) => {
    set((s) => ({ global: { ...s.global, [field]: value } }));
  },

  sendCC: (cc, value) => {
    const { midiOutput, midiChannel } = get();
    if (midiOutput) engineSendCC(midiOutput, midiChannel, cc, value);
  },

  sendNote: (note, velocity) => {
    const { midiOutput, midiChannel } = get();
    if (midiOutput) engineSendNote(midiOutput, midiChannel, note, velocity);
  },

  toggleRecord: () => {
    const { global, sendCC } = get();
    const next = !global.isRecording;
    set((s) => ({ global: { ...s.global, isRecording: next } }));
    sendCC(GLOBAL_CC.RECORD, next ? 127 : 0);
  },

  togglePlay: () => {
    const { global, sendCC } = get();
    const next = !global.isPlaying;
    set((s) => ({ global: { ...s.global, isPlaying: next } }));
    sendCC(GLOBAL_CC.PLAY, next ? 127 : 0);
  },

  setRecordMode: (mode) => {
    set((s) => ({ global: { ...s.global, recordMode: mode } }));
    get().sendCC(GLOBAL_CC.RECORD_MODE, mode);
  },

  setFeedback: (state) => {
    set((s) => ({ global: { ...s.global, feedback: state } }));
    get().sendCC(GLOBAL_CC.FEEDBACK, state);
  },

  storePreset: (preset) => {
    get().sendCC(GLOBAL_CC.PRESET_STORE, preset);
  },

  recallPreset: (preset) => {
    get().sendCC(GLOBAL_CC.PRESET_RECALL, preset);
  },
}));
