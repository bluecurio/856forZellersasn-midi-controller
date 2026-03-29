import { useCallback, useEffect, useRef, useState } from 'react';
import { schedulePreview } from '../audio/previewEngine';
import { useAudioStore } from '../store/audioStore';
import { usePedalStore } from '../store/pedalStore';
import { effectiveBpm, RecordMode } from '../types/pedal';
import type { NoteSetState } from '../types/pedal';

interface UseAudioPreviewReturn {
  isPreviewing: boolean;
  canPreview: boolean;
  startPreview: () => void;
  stopPreview: () => void;
}

export function useAudioPreview(): UseAudioPreviewReturn {
  const [isPreviewing, setIsPreviewing] = useState(false);
  const ctxRef    = useRef<AudioContext | null>(null);
  const handleRef = useRef<{ stop: () => void } | null>(null);

  const { audio } = useAudioStore();
  const { noteSets, global } = usePedalStore();

  const computeLoopDuration = (
    tempoCoarse: number,
    tempoFine: number,
    recordMode: number,
    audioDuration: number | null,
  ) => recordMode === RecordMode.REB && audioDuration !== null
    ? audioDuration
    : 60 / effectiveBpm(tempoCoarse, tempoFine);

  // Always-current refs — the scheduler reads these on every tick so
  // parameter changes take effect within the next ~100ms interval.
  const noteSetsRef      = useRef<NoteSetState[]>([...noteSets]);
  const loopDurationRef  = useRef(
    computeLoopDuration(global.tempoCoarse, global.tempoFine, global.recordMode, audio?.duration ?? null)
  );

  useEffect(() => { noteSetsRef.current = [...noteSets]; }, [noteSets]);
  useEffect(() => {
    loopDurationRef.current = computeLoopDuration(
      global.tempoCoarse, global.tempoFine, global.recordMode, audio?.duration ?? null
    );
  }, [global.tempoCoarse, global.tempoFine, global.recordMode, audio]);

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

    setIsPreviewing(true);
    handleRef.current = schedulePreview(
      ctx,
      audioBuffer,
      () => noteSetsRef.current,
      () => loopDurationRef.current,
    );
  }, [audio]); // audio change restarts; param changes go through refs

  // If the audio file is replaced while previewing, restart with the new buffer
  useEffect(() => {
    if (isPreviewing) {
      startPreview();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio]);

  useEffect(() => {
    return () => {
      handleRef.current?.stop();
      ctxRef.current?.close();
    };
  }, []);

  return { isPreviewing, canPreview, startPreview, stopPreview };
}
