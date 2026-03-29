import { create } from 'zustand';
import type { DecodedAudio } from '../audio/audioProcessor';

interface AudioStore {
  audio: DecodedAudio | null;
  isDecoding: boolean;
  decodeError: string | null;
  pendingRecModePrompt: boolean;

  setAudio: (audio: DecodedAudio) => void;
  setDecoding: (v: boolean) => void;
  setDecodeError: (msg: string | null) => void;
  clearAudio: () => void;
  clearRecModePrompt: () => void;
}

export const useAudioStore = create<AudioStore>((set) => ({
  audio: null,
  isDecoding: false,
  decodeError: null,
  pendingRecModePrompt: false,

  setAudio: (audio) => set({ audio, decodeError: null, isDecoding: false, pendingRecModePrompt: true }),
  setDecoding: (isDecoding) => set({ isDecoding }),
  setDecodeError: (decodeError) => set({ decodeError, isDecoding: false }),
  clearAudio: () => set({ audio: null, decodeError: null }),
  clearRecModePrompt: () => set({ pendingRecModePrompt: false }),
}));
