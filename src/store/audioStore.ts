import { create } from 'zustand';
import type { DecodedAudio } from '../audio/audioProcessor';

interface AudioStore {
  audio: DecodedAudio | null;
  isDecoding: boolean;
  decodeError: string | null;

  setAudio: (audio: DecodedAudio) => void;
  setDecoding: (v: boolean) => void;
  setDecodeError: (msg: string | null) => void;
  clearAudio: () => void;
}

export const useAudioStore = create<AudioStore>((set) => ({
  audio: null,
  isDecoding: false,
  decodeError: null,

  setAudio: (audio) => set({ audio, decodeError: null }),
  setDecoding: (isDecoding) => set({ isDecoding }),
  setDecodeError: (decodeError) => set({ decodeError, isDecoding: false }),
  clearAudio: () => set({ audio: null, decodeError: null }),
}));
