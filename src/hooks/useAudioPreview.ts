import { useCallback, useEffect, useRef, useState } from 'react';
import { schedulePreview } from '../audio/previewEngine';
import { useAudioStore } from '../store/audioStore';
import { usePedalStore } from '../store/pedalStore';
import { effectiveBpm } from '../types/pedal';

interface UseAudioPreviewReturn {
  isPreviewing: boolean;
  canPreview: boolean;
  startPreview: () => void;
  stopPreview: () => void;
}

export function useAudioPreview(): UseAudioPreviewReturn {
  const [isPreviewing, setIsPreviewing] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const handleRef = useRef<{ stop: () => void } | null>(null);

  const { audio } = useAudioStore();
  const { noteSets, global } = usePedalStore();

  const canPreview = audio !== null;

  const stopPreview = useCallback(() => {
    handleRef.current?.stop();
    handleRef.current = null;
    setIsPreviewing(false);
  }, []);

  const startPreview = useCallback(() => {
    if (!audio) return;
    if (handleRef.current) {
      handleRef.current.stop();
      handleRef.current = null;
    }

    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      ctxRef.current = new AudioContext();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    const { samples, sampleRate } = audio;
    const plain = new Float32Array(samples.length);
    plain.set(samples);
    const audioBuffer = ctx.createBuffer(1, plain.length, sampleRate);
    audioBuffer.copyToChannel(plain, 0);

    const bpm = effectiveBpm(global.tempoCoarse, global.tempoFine);

    setIsPreviewing(true);
    handleRef.current = schedulePreview(ctx, audioBuffer, [...noteSets], bpm);
  }, [audio, noteSets, global.tempoCoarse, global.tempoFine]);

  useEffect(() => {
    return () => {
      handleRef.current?.stop();
      ctxRef.current?.close();
    };
  }, []);

  return { isPreviewing, canPreview, startPreview, stopPreview };
}
