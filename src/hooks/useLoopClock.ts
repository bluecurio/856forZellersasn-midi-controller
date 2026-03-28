import { useEffect, useRef, useState } from 'react';
import { effectiveBpm } from '../types/pedal';

interface UseLoopClockReturn {
  /** 0.0–1.0 position within the current loop cycle */
  phase: number;
  /** Current loop count since play started */
  loopCount: number;
  /** Whether the clock is running */
  running: boolean;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

export function useLoopClock(tempoCoarse: number, tempoFine: number): UseLoopClockReturn {
  const [phase, setPhase] = useState(0);
  const [loopCount, setLoopCount] = useState(0);
  const [running, setRunning] = useState(false);

  const startTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const loopCountRef = useRef(0);

  const bpm = effectiveBpm(tempoCoarse, tempoFine);
  const loopDurationMs = (60 / bpm) * 1000;
  const loopDurationMsRef = useRef(loopDurationMs);
  loopDurationMsRef.current = loopDurationMs;

  const tick = (now: number) => {
    if (startTimeRef.current === null) {
      startTimeRef.current = now;
    }
    const elapsed = now - startTimeRef.current;
    const duration = loopDurationMsRef.current;
    const rawPhase = (elapsed % duration) / duration;
    const currentLoop = Math.floor(elapsed / duration);

    if (currentLoop > loopCountRef.current) {
      loopCountRef.current = currentLoop;
      setLoopCount(currentLoop);
    }

    setPhase(rawPhase);
    rafRef.current = requestAnimationFrame(tick);
  };

  const start = () => {
    if (running) return;
    setRunning(true);
    startTimeRef.current = null;
    loopCountRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);
  };

  const stop = () => {
    setRunning(false);
    cancelAnimationFrame(rafRef.current);
  };

  const reset = () => {
    stop();
    setPhase(0);
    setLoopCount(0);
    loopCountRef.current = 0;
  };

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return { phase, loopCount, running, start, stop, reset };
}
