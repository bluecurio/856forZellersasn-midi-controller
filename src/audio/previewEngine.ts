/**
 * previewEngine.ts
 *
 * Simulates the 856's playback using the Web Audio API.
 * Uses a lookahead scheduler (setInterval + Web Audio clock) to loop
 * indefinitely until stop() is called.
 *
 * Parameter interpretations (0–127 CC values → audio meaning):
 *  position   : start offset within the recording (0 = start, 127 = end)
 *  length     : playback duration as fraction of one loop cycle
 *  pitchCoarse: semitone shift, ±24 semitones around center (64)
 *  pitchFine  : cent shift, ±50 cents around center (64)
 *  gain       : amplitude scale 0–1
 *  envelope   : attack/decay time as fraction of event duration (0=instant, 127=20%)
 *  repeats    : 1–9 events per loop cycle
 *  offset     : loop-relative time of the first event (0–1 of loop duration)
 *  freeDelta  : spacing multiplier between repeats
 *  swing      : timing nudge on odd-numbered repeats (±10% of spacing)
 *  skip       : advances recording read position each cycle (long-term drift)
 */

import type { NoteSetState } from '../types/pedal';

const COARSE_SEMITONE_RANGE = 24;
/** How far ahead (seconds) to schedule audio events */
const LOOKAHEAD_SECS = 0.4;
/** How often (ms) the scheduler runs to fill the lookahead window */
const SCHEDULE_INTERVAL_MS = 100;

function ccToPitchRate(coarse: number, fine: number): number {
  const semitones = ((coarse - 64) / 64) * COARSE_SEMITONE_RANGE;
  const cents = ((fine - 64) / 63) * 50;
  return Math.pow(2, (semitones + cents / 100) / 12);
}

interface NoteEvent {
  timeOffset:   number;  // seconds into the loop cycle
  playbackRate: number;
  gainValue:    number;
  recordOffset: number;  // seconds into the audio buffer
  playDuration: number;  // seconds
  envTime:      number;  // attack/release ramp (seconds)
}

function computeEvents(
  ns: NoteSetState,
  loopDuration: number,
  audioDuration: number,
): NoteEvent[] {
  const repeatCount = Math.max(1, Math.round((ns.repeats / 127) * 8) + 1);
  const spacingScale = 0.5 + (ns.freeDelta / 127);
  const baseSpacing = (loopDuration / repeatCount) * spacingScale;
  const offsetSecs = (ns.offset / 127) * loopDuration;

  const recordOffset = Math.min(
    (ns.position / 127) * audioDuration,
    Math.max(0, audioDuration - 0.05),
  );
  const rawDuration = Math.max(0.02, (ns.length / 127) * loopDuration);
  const maxAvailable = Math.max(0.02, audioDuration - recordOffset);
  const playDuration = Math.min(rawDuration, maxAvailable);
  const envTime = (ns.envelope / 127) * 0.20 * playDuration;
  const gainValue = ns.gain / 127;

  const events: NoteEvent[] = [];
  for (let rep = 0; rep < repeatCount; rep++) {
    const swingShift = rep % 2 === 1 ? (ns.swing / 127) * 0.1 * baseSpacing : 0;
    const timeOffset = (offsetSecs + rep * baseSpacing + swingShift) % loopDuration;
    const slot = rep % 3;
    const coarse = [ns.pitchCoarse1, ns.pitchCoarse2, ns.pitchCoarse3][slot];
    const fine   = [ns.pitchFine1,   ns.pitchFine2,   ns.pitchFine3][slot];
    events.push({
      timeOffset,
      playbackRate: ccToPitchRate(coarse, fine),
      gainValue,
      recordOffset,
      playDuration,
      envTime,
    });
  }
  return events;
}

function scheduleEvent(
  ctx: AudioContext,
  masterGain: GainNode,
  audioBuffer: AudioBuffer,
  evt: NoteEvent,
  skipAdvance: number,
  when: number,
): AudioBufferSourceNode {
  const skipOffset = skipAdvance % Math.max(0.01, audioBuffer.duration - evt.recordOffset);
  const actualOffset = Math.min(evt.recordOffset + skipOffset, audioBuffer.duration - 0.02);
  const actualDuration = Math.min(evt.playDuration, audioBuffer.duration - actualOffset);
  if (actualDuration <= 0) return ctx.createBufferSource(); // no-op dummy

  const source = ctx.createBufferSource();
  source.buffer = audioBuffer;
  source.playbackRate.value = Math.max(0.05, Math.min(8, evt.playbackRate));

  const gain = ctx.createGain();
  const g = Math.max(0, Math.min(1, evt.gainValue));

  if (evt.envTime > 0.005) {
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(g, when + evt.envTime);
    const releaseStart = when + actualDuration - evt.envTime;
    if (releaseStart > when + evt.envTime) {
      gain.gain.setValueAtTime(g, releaseStart);
    }
    gain.gain.linearRampToValueAtTime(0, when + actualDuration);
  } else {
    gain.gain.setValueAtTime(g, when);
    gain.gain.setValueAtTime(0, when + actualDuration);
  }

  source.connect(gain);
  gain.connect(masterGain);
  source.start(when, actualOffset, actualDuration);
  return source;
}

export interface PreviewHandle {
  stop: () => void;
}

/**
 * Start a looping audio preview. Runs until stop() is called.
 * Uses a lookahead scheduler so the loop plays seamlessly without
 * pre-allocating a fixed number of cycles.
 */
export function schedulePreview(
  ctx: AudioContext,
  audioBuffer: AudioBuffer,
  noteSets: NoteSetState[],
  bpm: number,
): PreviewHandle {
  const loopDuration = 60 / bpm;

  // Master gain — fade in at start, fade out on stop
  const masterGain = ctx.createGain();
  const startTime = ctx.currentTime + 0.05;
  masterGain.gain.setValueAtTime(0, startTime);
  masterGain.gain.linearRampToValueAtTime(1, startTime + 0.04);
  masterGain.connect(ctx.destination);

  // Pre-compute per-note-set events (static for this session)
  const allEvents = noteSets.map((ns) =>
    computeEvents(ns, loopDuration, audioBuffer.duration),
  );

  let nextCycleStart = startTime;
  let cycleIndex = 0;
  let stopped = false;
  const activeSources: AudioBufferSourceNode[] = [];

  function scheduleCycles() {
    if (stopped) return;
    // Schedule all cycles whose start time falls within the lookahead window
    while (nextCycleStart < ctx.currentTime + LOOKAHEAD_SECS) {
      const cycleStart = nextCycleStart;
      const cycle = cycleIndex;

      noteSets.forEach((ns, nsIdx) => {
        const events = allEvents[nsIdx];
        const skipAdvance =
          ((ns.skip / 127) * 0.5 * audioBuffer.duration * cycle) % audioBuffer.duration;

        events.forEach((evt) => {
          const when = cycleStart + evt.timeOffset;
          const src = scheduleEvent(ctx, masterGain, audioBuffer, evt, skipAdvance, when);
          activeSources.push(src);
        });
      });

      nextCycleStart += loopDuration;
      cycleIndex++;
    }
  }

  scheduleCycles();
  const intervalId = window.setInterval(scheduleCycles, SCHEDULE_INTERVAL_MS);

  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(intervalId);
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0, now + 0.06);
      activeSources.forEach((s) => {
        try { s.stop(now + 0.07); } catch { /* already stopped */ }
      });
    },
  };
}
