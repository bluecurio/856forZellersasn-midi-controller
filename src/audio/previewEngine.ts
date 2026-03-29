/**
 * previewEngine.ts
 *
 * Lookahead scheduler for 856 audio preview.
 * Accepts getter functions for noteSets and BPM so parameter changes made
 * while the preview is running take effect on the next scheduled cycle
 * (within ~100ms) without restarting playback.
 */

import type { NoteSetState } from '../types/pedal';

const COARSE_SEMITONE_RANGE = 12;
const LOOKAHEAD_SECS        = 0.4;   // schedule this far ahead
const SCHEDULE_INTERVAL_MS  = 100;   // how often the scheduler runs

function ccToPitchRate(coarse: number, fine: number): number {
  const semitones = ((coarse - 64) / 64) * COARSE_SEMITONE_RANGE;
  const cents     = ((fine   - 64) / 63) * 50;
  return Math.pow(2, (semitones + cents / 100) / 12);
}

interface NoteEvent {
  timeOffset:   number;
  playbackRate: number;
  gainValue:    number;
  recordOffset: number;
  playDuration: number;
  attackTime:   number;
  releaseTime:  number;
}

/**
 * Piecewise attack/release fractions from the ENV knob (0–127).
 * Based on the official env_ramp diagram:
 *   Attack:  rises 0→0.5 over knob 0–0.25, plateau 0.5 at 0.25–0.75, falls 0.5→0 at 0.75–1
 *   Release: zero until knob 0.3, rises 0→0.5 at 0.3–0.5, plateau 0.5 at 0.5–0.8, falls 0.5→0 at 0.8–1
 * Both values are fractions of playDuration (max 0.5 = half the note length).
 */
function envFracs(envelope: number): { attackFrac: number; releaseFrac: number } {
  const k = envelope / 127;

  let attackFrac: number;
  if      (k < 0.25) attackFrac = 2 * k;
  else if (k <= 0.5)  attackFrac = 0.5;
  else if (k < 0.75)  attackFrac = 2 * (0.75 - k);
  else                attackFrac = 0;

  let releaseFrac: number;
  if      (k < 0.3)  releaseFrac = 0;
  else if (k < 0.5)  releaseFrac = 2.5 * (k - 0.3);
  else if (k <= 0.75) releaseFrac = 0.5;
  else                releaseFrac = 2 * (1 - k);

  return { attackFrac, releaseFrac };
}

function computeEvents(
  ns: NoteSetState,
  loopDuration: number,
  audioDuration: number,
): NoteEvent[] {
  // Length at zero means this note set is disabled — play nothing
  if (ns.length === 0) return [];

  const repeatCount  = Math.round(ns.repeats * 16 / 127) + 1;  // display 0–16 → 1–17 triggers
  // Spread: absolute spacing between repeats, from 1/64 loop up to 1 full loop
  const spreadFrac   = 1 / 64 + (ns.freeDelta / 127) * (1 - 1 / 64);
  const baseSpacing  = spreadFrac * loopDuration;
  const offsetSecs   = (ns.offset / 127) * loopDuration;

  const recordOffset = Math.min(
    (ns.position / 127) * audioDuration,
    Math.max(0, audioDuration - 0.05),
  );
  const rawDuration  = Math.max(0.02, (ns.length / 127) * loopDuration);
  const maxAvailable = Math.max(0.02, audioDuration - recordOffset);
  const playDuration = Math.min(rawDuration, maxAvailable);
  const { attackFrac, releaseFrac } = envFracs(ns.envelope);
  const attackTime   = attackFrac  * playDuration;
  const releaseTime  = releaseFrac * playDuration;
  const baseGain     = ns.gain / 127;
  // FADE: per-repeat gain ramp across the repeat sequence.
  // CCW (fade < 64): repeats fade out — first loudest, last quietest.
  // CW  (fade > 64): repeats fade in  — first quietest, last loudest.
  const fadeDelta    = (ns.fade - 64) / 64; // −1=full fade-out, +1=full fade-in

  return Array.from({ length: repeatCount }, (_, rep) => {
    const swingShift  = rep % 2 === 1 ? (ns.swing / 127) * 0.1 * baseSpacing : 0;
    const timeOffset  = (offsetSecs + rep * baseSpacing + swingShift) % loopDuration;
    const slot        = rep % 3;
    const coarse      = [ns.pitchCoarse1, ns.pitchCoarse2, ns.pitchCoarse3][slot];
    const fine        = [ns.pitchFine1,   ns.pitchFine2,   ns.pitchFine3  ][slot];

    // Per-repeat gain multiplier — only meaningful when there are multiple repeats
    let gainMul = 1.0;
    if (repeatCount > 1) {
      const t = rep / (repeatCount - 1); // 0.0 (first) → 1.0 (last)
      gainMul = fadeDelta >= 0
        ? (1 - fadeDelta) + fadeDelta * t   // fade-in:  quiet → loud
        : 1.0 + fadeDelta * t;              // fade-out: loud  → quiet
    }
    const gainValue = Math.max(0, baseGain * gainMul);

    return { timeOffset, playbackRate: ccToPitchRate(coarse, fine), gainValue, recordOffset, playDuration, attackTime, releaseTime };
  });
}

function scheduleEvent(
  ctx: AudioContext,
  masterGain: GainNode,
  audioBuffer: AudioBuffer,
  evt: NoteEvent,
  skipAdvance: number,
  when: number,
): AudioBufferSourceNode {
  const skipOffset    = skipAdvance % Math.max(0.01, audioBuffer.duration - evt.recordOffset);
  const actualOffset  = Math.min(evt.recordOffset + skipOffset, audioBuffer.duration - 0.02);
  const actualDuration = Math.min(evt.playDuration, audioBuffer.duration - actualOffset);
  if (actualDuration <= 0) return ctx.createBufferSource();

  const source = ctx.createBufferSource();
  source.buffer             = audioBuffer;
  source.playbackRate.value = Math.max(0.05, Math.min(8, evt.playbackRate));

  const gain = ctx.createGain();
  const g    = Math.max(0, Math.min(1, evt.gainValue));

  const hasAttack  = evt.attackTime  > 0.005;
  const hasRelease = evt.releaseTime > 0.005;

  if (hasAttack || hasRelease) {
    const attackEnd    = when + evt.attackTime;
    const releaseStart = when + actualDuration - evt.releaseTime;

    gain.gain.setValueAtTime(0, when);
    if (hasAttack) {
      gain.gain.linearRampToValueAtTime(g, attackEnd);
    } else {
      gain.gain.setValueAtTime(g, when);
    }
    if (hasRelease) {
      if (releaseStart > (hasAttack ? attackEnd : when)) {
        gain.gain.setValueAtTime(g, releaseStart);
      }
      gain.gain.linearRampToValueAtTime(0, when + actualDuration);
    } else {
      gain.gain.setValueAtTime(0, when + actualDuration);
    }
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
 * Start a looping preview that reads live parameter values on every scheduling
 * tick via getter functions, so changes take effect within ~100ms without
 * restarting playback.
 *
 * @param getNoteSets      - called each tick to get the current note-set parameters
 * @param getLoopDuration  - called each tick to get the current loop duration in seconds
 */
export function schedulePreview(
  ctx: AudioContext,
  audioBuffer: AudioBuffer,
  getNoteSets: () => NoteSetState[],
  getLoopDuration: () => number,
): PreviewHandle {
  const masterGain = ctx.createGain();
  const startTime  = ctx.currentTime + 0.05;
  masterGain.gain.setValueAtTime(0, startTime);
  masterGain.gain.linearRampToValueAtTime(1, startTime + 0.04);
  masterGain.connect(ctx.destination);

  let nextCycleStart = startTime;
  let cycleIndex     = 0;
  let stopped        = false;
  // Track active sources for clean stop(); prune periodically to avoid unbounded growth
  const activeSources: AudioBufferSourceNode[] = [];

  function scheduleCycles() {
    if (stopped) return;

    // Read current params on every tick — changes are picked up here
    const noteSets     = getNoteSets();
    const loopDuration = Math.max(0.01, getLoopDuration());

    while (nextCycleStart < ctx.currentTime + LOOKAHEAD_SECS) {
      const cycleStart = nextCycleStart;
      const cycle      = cycleIndex;

      noteSets.forEach((ns) => {
        // SKIP: only fire on every Nth loop (1/2/3/4 based on playback CC)
        const playbackInterval = Math.round((ns.playback / 127) * 3) + 1;
        if (cycle % playbackInterval !== 0) return;

        const events        = computeEvents(ns, loopDuration, audioBuffer.duration);
        // Stride advances per actual play, not per cycle
        const effectiveCycle = Math.floor(cycle / playbackInterval);
        const strideFrac    = ((ns.stride - 64) / 64) * 0.25;
        const skipAdvance   = (strideFrac * audioBuffer.duration * effectiveCycle % audioBuffer.duration + audioBuffer.duration) % audioBuffer.duration;

        events.forEach((evt) => {
          const src = scheduleEvent(
            ctx, masterGain, audioBuffer, evt, skipAdvance,
            cycleStart + evt.timeOffset,
          );
          activeSources.push(src);
        });
      });

      nextCycleStart += loopDuration;
      cycleIndex++;

      // Prune stale source refs to prevent unbounded growth during long sessions
      if (activeSources.length > 300) activeSources.splice(0, 150);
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
