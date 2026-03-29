/**
 * loopModel.ts
 *
 * Computes the visual positions of note events for the LoopVisualizer.
 * Each "row" in the visualizer represents one loop cycle.
 * This models how the 856 distributes sample playback within and across loops.
 */

import type { NoteSetState } from '../types/pedal';

export interface NoteEvent {
  /** Fractional position within the loop (0.0–1.0) */
  position: number;
  /** Fractional length of the sample (0.0–1.0) */
  length: number;
  /** Coarse pitch for this repeat slot (0–127, center=64) */
  pitchCoarse: number;
  /** Fine pitch for this repeat slot (0–127, center=64) */
  pitchFine: number;
}

export interface LoopRow {
  /** Row index (loop cycle number) */
  row: number;
  /** Events in this row */
  events: NoteEvent[];
}

/**
 * Generates the note events for `numRows` loop cycles based on the note set parameters.
 *
 * Modelling decisions (simplified from hardware):
 * - POSITION (CC+9): base start position (0=start, 127=end of loop)
 * - LENGTH (CC+4): fraction of the loop the sample occupies
 * - REPEATS (CC+14): number of additional repeats within the loop (0=once, 127=many)
 * - PLAYBACK (CC+16): how often the note fires (0=every loop, 127=every 4th loop)
 * - OFFSET (CC+11): shifts all events relative to beat marker
 * - SWING (CC+17): time offset applied to even-numbered repeats
 * - Pitch slots 1/2/3 cycle through pitchCoarse1/2/3 and pitchFine1/2/3 for each repeat
 */
export function computeLoopRows(ns: NoteSetState, numRows: number): LoopRow[] {
  const rows: LoopRow[] = [];

  // Length at zero means this note set is disabled — show nothing
  if (ns.length === 0) return Array.from({ length: numRows }, (_, row) => ({ row, events: [] }));

  // Normalize 0–127 to 0.0–1.0
  const basePos = ns.position / 127;
  const sampleLen = Math.max(0.01, ns.length / 127);
  const repeatCount = Math.floor((ns.repeats / 127) * 8) + 1; // 1–9 repeats
  const skipAmount = (ns.playback / 127) * 0.5; // max 50% skip per cycle
  const offsetFrac = ns.offset / 127;
  const swingFrac = (ns.swing / 127) * 0.1; // max ±10% swing

  const pitchCoarseSlots = [ns.pitchCoarse1, ns.pitchCoarse2, ns.pitchCoarse3];
  const pitchFineSlots = [ns.pitchFine1, ns.pitchFine2, ns.pitchFine3];

  for (let row = 0; row < numRows; row++) {
    // Skip advances position each cycle, wraps at 1.0
    const skipOffset = (skipAmount * row) % 1.0;
    const events: NoteEvent[] = [];

    for (let rep = 0; rep < repeatCount; rep++) {
      // Spread repeats evenly across the loop
      const spacing = 1.0 / repeatCount;
      const swingShift = rep % 2 === 1 ? swingFrac : 0;

      let pos = (basePos + skipOffset + offsetFrac + rep * spacing + swingShift) % 1.0;
      if (pos < 0) pos += 1.0;

      const pitchSlot = rep % 3;
      events.push({
        position: pos,
        length: sampleLen,
        pitchCoarse: pitchCoarseSlots[pitchSlot],
        pitchFine: pitchFineSlots[pitchSlot],
      });
    }

    rows.push({ row, events });
  }

  return rows;
}
