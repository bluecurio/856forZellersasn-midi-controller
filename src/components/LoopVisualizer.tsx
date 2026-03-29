import { useEffect, useRef, useCallback } from 'react';
import { usePedalStore } from '../store/pedalStore';
import { useAudioStore } from '../store/audioStore';
import { useLoopClock } from '../hooks/useLoopClock';
import { useAudioPreview } from '../hooks/useAudioPreview';
import { effectiveBpm, RecordMode } from '../types/pedal';
import type { NoteSetState } from '../types/pedal';
import { MAX_LOOP_SECONDS } from '../audio/audioProcessor';

const BAND_HEIGHT = 64;
const NUM_BANDS   = 3;

// Palette — RGB tuples for canvas drawing
// N1: blue #4FACFE, N2: rose #FA709A, N3: yellow #FEE140
const NOTE_COLORS: [number, number, number][] = [
  [79,  172, 254],  // N1 — blue
  [250, 112, 154],  // N2 — rose
  [254, 225,  64],  // N3 — yellow
];

/** Build per-pixel peak amplitudes from a Float32Array */
function buildPeaks(samples: Float32Array, numBlocks: number): Float32Array {
  const peaks = new Float32Array(numBlocks);
  const blockSize = samples.length / numBlocks;
  for (let b = 0; b < numBlocks; b++) {
    const start = Math.floor(b * blockSize);
    const end   = Math.min(Math.floor((b + 1) * blockSize), samples.length);
    let peak = 0;
    for (let i = start; i < end; i++) {
      const abs = Math.abs(samples[i]);
      if (abs > peak) peak = abs;
    }
    peaks[b] = peak;
  }
  return peaks;
}

/**
 * Draw one note-set band.
 * X-axis = position within the loop (0 → loop end).
 * Each band shows: waveform bg, playback block(s) with gain/fade/envelope,
 * label, playback-rate text, and per-band playhead.
 */
function drawBand(
  ctx:       CanvasRenderingContext2D,
  W:         number,
  bandY:     number,
  ns:        NoteSetState,
  nsIdx:     number,
  peaks:     Float32Array | null,
  phase:     number,
  loopCount: number,
): void {
  const [r, g, b] = NOTE_COLORS[nsIdx];
  const isN1 = nsIdx === 0;

  // ── Background ────────────────────────────────────────────────────────────
  ctx.fillStyle = `rgba(${r},${g},${b},0.08)`;
  ctx.fillRect(0, bandY, W, BAND_HEIGHT);

  // ── Waveform ──────────────────────────────────────────────────────────────
  if (peaks) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    const cy = bandY + BAND_HEIGHT / 2;
    for (let x = 0; x < W; x++) {
      const h = Math.max(1, Math.round(peaks[x] * BAND_HEIGHT * 0.38));
      ctx.fillRect(x, cy - h, 1, h * 2);
    }
  }

  // ── Note blocks ───────────────────────────────────────────────────────────
  if (ns.length > 0) {
    const basePos      = ns.position / 127;
    const lengthFrac   = ns.length / 127;
    const baseAlpha    = (ns.gain / 127) * 0.85;
    // FADE: per-repeat gain ramp. CCW=fade-out (loud→quiet), CW=fade-in (quiet→loud)
    const fadeDelta    = (ns.fade - 64) / 64;         // −1=fade-out, +1=fade-in
    // Envelope: piecewise attack/release fracs matching previewEngine envFracs()
    const envK         = ns.envelope / 127;
    const attackFrac   = envK < 0.25 ? 2 * envK : envK <= 0.5 ? 0.5 : envK < 0.75 ? 2 * (0.75 - envK) : 0;
    const releaseFrac  = envK < 0.3  ? 0 : envK < 0.5 ? 2.5 * (envK - 0.3) : envK <= 0.75 ? 0.5 : 2 * (1 - envK);
    const offsetFrac   = ns.offset / 127;
    const swingFrac    = (ns.swing / 127) * 0.05;
    const repeatCount  = isN1 ? 1 : Math.round(ns.repeats * 16 / 127) + 1;  // 1–17 triggers
    // Spread: absolute spacing between repeats, 1/64 → 1 full loop
    const spreadFrac   = 1 / 64 + (ns.freeDelta / 127) * (1 - 1 / 64);

    // Stride: discrete per-cycle position advance (accumulates each loop, not continuous)
    const strideRate   = ((ns.stride - 64) / 64) * 0.25;  // ±25% per loop at max
    const strideOffset = ((loopCount * strideRate % 1.0) + 1.0) % 1.0;

    const blockH = BAND_HEIGHT - 10;
    const blockY = bandY + 5;

    for (let rep = 0; rep < repeatCount; rep++) {
      const swingShift = rep % 2 === 1 ? swingFrac : 0;
      const rawPos = basePos + strideOffset + offsetFrac
                   + rep * spreadFrac
                   + swingShift;
      const pos = ((rawPos % 1.0) + 1.0) % 1.0;

      // Per-repeat gain multiplier mirrors the audio engine logic
      let gainMul = 1.0;
      if (repeatCount > 1) {
        const t = rep / (repeatCount - 1);
        gainMul = fadeDelta >= 0
          ? (1 - fadeDelta) + fadeDelta * t   // fade-in
          : 1.0 + fadeDelta * t;              // fade-out
      }
      const gainAlpha = Math.max(0, baseAlpha * gainMul);

      const bx = pos * W;
      const bw = Math.max(4, lengthFrac * W);

      // Clip to band so wrapped segments don't bleed into adjacent bands
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, bandY, W, BAND_HEIGHT);
      ctx.clip();

      // Draw the block potentially twice: once at bx, once wrapped at bx−W
      for (const ox of [0, -W]) {
        const dx = bx + ox;
        if (dx + bw < 0 || dx > W) continue;

        ctx.fillStyle = `rgba(${r},${g},${b},${gainAlpha})`;
        ctx.beginPath();
        ctx.roundRect(dx, blockY, bw, blockH, 2);
        ctx.fill();

        // ── ENVELOPE line ────────────────────────────────────────────────
        // Asymmetric trapezoid: attack and release widths are independent
        if ((attackFrac > 0.01 || releaseFrac > 0.01) && bw > 10) {
          const aw   = attackFrac  * bw;
          const rw   = releaseFrac * bw;
          const topY = blockY + 2;
          const botY = blockY + blockH - 1;

          ctx.strokeStyle = 'rgba(30,30,30,0.45)';
          ctx.lineWidth = 1.5;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(dx,            botY);   // bottom-left
          ctx.lineTo(dx + aw,       topY);   // attack ramp (aw=0 → vertical step)
          ctx.lineTo(dx + bw - rw,  topY);   // sustain plateau
          ctx.lineTo(dx + bw,       botY);   // release ramp (rw=0 → vertical step)
          ctx.stroke();
        }
      }

      ctx.restore();
    }
  }

  // ── Band label ────────────────────────────────────────────────────────────
  ctx.fillStyle = `rgba(${r},${g},${b},1.0)`;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`N${nsIdx + 1}`, 16, bandY + BAND_HEIGHT / 2);
  ctx.textBaseline = 'alphabetic';

  // ── Skip text ─────────────────────────────────────────────────────────────
  const playbackStep = Math.round((ns.playback / 127) * 3);
  if (playbackStep > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.font = '9px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`1/${playbackStep + 1} loops`, W - 6, bandY + BAND_HEIGHT - 7);
  }

  // ── Divider ───────────────────────────────────────────────────────────────
  if (nsIdx < NUM_BANDS - 1) {
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, bandY + BAND_HEIGHT);
    ctx.lineTo(W, bandY + BAND_HEIGHT);
    ctx.stroke();
  }
}

export function LoopVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { noteSets, global } = usePedalStore();
  const { audio, isDecoding, decodeError, clearAudio } = useAudioStore();
  const { isPreviewing, canPreview, startPreview, stopPreview } = useAudioPreview();
  const isREB = global.recordMode === RecordMode.REB;
  const bpm   = effectiveBpm(global.tempoCoarse, global.tempoFine);
  const loopDurationMs = isREB && audio
    ? audio.duration * 1000
    : (60 / bpm) * 1000;

  const { phase, loopCount, running, start, stop } = useLoopClock(loopDurationMs);

  // Sync clock with MIDI play state OR audio preview
  useEffect(() => {
    if ((global.isPlaying || isPreviewing) && !running) start();
    if (!global.isPlaying && !isPreviewing && running) stop();
  }, [global.isPlaying, isPreviewing]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Build waveform peaks once, shared across all bands
    const peaks = audio ? buildPeaks(audio.samples, W) : null;

    // Draw each note-set band
    noteSets.forEach((ns, nsIdx) => {
      drawBand(ctx, W, nsIdx * BAND_HEIGHT, ns, nsIdx, peaks, phase, loopCount);
    });

    // ── Global playhead (full height, white) ─────────────────────────────
    if (running) {
      const px = phase * W;
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();
    }

    // ── Per-note playback heads ───────────────────────────────────────────
    // A red vertical line + downward-triangle sigil in each band, shown only
    // while preview is active and the playhead is inside one of that note's blocks.
    if (isPreviewing && running) {
      noteSets.forEach((ns, nsIdx) => {
        if (ns.length === 0) return;
        const isN1 = nsIdx === 0;
        const bandY = nsIdx * BAND_HEIGHT;

        const basePos     = ns.position / 127;
        const lengthFrac  = ns.length / 127;
        const offsetFrac  = ns.offset / 127;
        const swingFrac   = (ns.swing / 127) * 0.05;
        const repeatCount = isN1 ? 1 : Math.round(ns.repeats * 16 / 127) + 1;
        const spreadFrac  = 1 / 64 + (ns.freeDelta / 127) * (1 - 1 / 64);
        const strideRate  = ((ns.stride - 64) / 64) * 0.25;
        const strideOffset = ((loopCount * strideRate % 1.0) + 1.0) % 1.0;

        let headVisible = false;
        for (let rep = 0; rep < repeatCount; rep++) {
          const swingShift = rep % 2 === 1 ? swingFrac : 0;
          const rawPos = basePos + strideOffset + offsetFrac + rep * spreadFrac + swingShift;
          const pos    = ((rawPos % 1.0) + 1.0) % 1.0;
          const endFrac = pos + lengthFrac;

          const inBlock = endFrac <= 1.0
            ? phase >= pos && phase < endFrac
            : phase >= pos || phase < endFrac - 1.0;

          if (inBlock) { headVisible = true; break; }
        }

        if (headVisible) {
          const px = phase * W;
          // Red vertical line spanning the full band
          ctx.strokeStyle = 'rgba(255,55,55,0.92)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px, bandY);
          ctx.lineTo(px, bandY + BAND_HEIGHT);
          ctx.stroke();
          // Downward-pointing triangle at top of band (the "sigil")
          ctx.fillStyle = 'rgba(255,55,55,0.92)';
          ctx.beginPath();
          ctx.moveTo(px - 5, bandY + 1);
          ctx.lineTo(px + 5, bandY + 1);
          ctx.lineTo(px,     bandY + 8);
          ctx.closePath();
          ctx.fill();
        }
      });
    }

    // ── Loop start marker ─────────────────────────────────────────────────
    // Thin white vertical line at x=0 with a diamond sigil at the top.
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(1, H);
    ctx.stroke();
    // Diamond sigil
    ctx.fillStyle = 'rgba(255,255,255,0.60)';
    ctx.save();
    ctx.translate(1, 7);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }, [phase, loopCount, running, noteSets, audio, isPreviewing]);

  useEffect(() => { draw(); }, [draw]);

  const loopSecs = (loopDurationMs / 1000).toFixed(2);

  return (
    <div className="loop-visualizer w-full bg-surface-0 border-b border-black/10">
      {/* Header */}
      <header className="loop-visualizer__header flex items-center gap-4 px-4 py-1.5 border-b border-black/10">
        <span className="text-xs font-mono text-black/50 uppercase tracking-wider">
          Loop
        </span>
        <span className="text-xs font-mono text-black/45">
          {isREB && audio ? `R=B` : `${bpm.toFixed(1)} LPM`} · {loopSecs}s
        </span>

        {/* Audio file info */}
        {isDecoding && (
          <span className="text-xs font-mono text-brand-blue/70 animate-pulse">
            decoding…
          </span>
        )}
        {decodeError && (
          <span className="text-xs font-mono text-brand-pink/80 truncate max-w-xs" title={decodeError}>
            ⚠ {decodeError}
          </span>
        )}
        {audio && !isDecoding && (
          <div className="audio-file-info flex items-center gap-2">
            <span className="text-xs font-mono text-brand-blue/80 truncate max-w-[200px]" title={audio.filename}>
              {audio.filename}
            </span>
            <span className="text-xs font-mono text-black/50">
              {audio.duration.toFixed(2)}s
            </span>
            {audio.wasTrimmed && (
              <span
                className="text-xs font-mono text-brand-yellow-dark"
                title={`Original was ${audio.originalDuration.toFixed(2)}s — trimmed to 856's ${MAX_LOOP_SECONDS}s limit`}
              >
                trimmed to {MAX_LOOP_SECONDS}s
              </span>
            )}
            <button
              onClick={clearAudio}
              className="text-xs font-mono text-black/40 hover:text-brand-pink/70 transition-colors"
              title="Remove audio"
            >
              ✕
            </button>
          </div>
        )}

        <div className="loop-visualizer__controls flex items-center gap-3 ml-auto">
          {/* Preview button */}
          {isPreviewing ? (
            <button
              onClick={stopPreview}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono uppercase tracking-wider bg-brand-blue text-white transition-colors"
              title="Stop preview"
            >
              <span className="inline-block w-2 h-2 bg-white rounded-sm" />
              Stop Preview
            </button>
          ) : (
            <button
              onClick={startPreview}
              disabled={!canPreview}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono uppercase tracking-wider transition-colors ${
                canPreview
                  ? 'bg-surface-3 hover:bg-surface-4 text-black/85 hover:text-black'
                  : 'bg-surface-2 text-black/40 cursor-not-allowed'
              }`}
              title={canPreview ? 'Preview audio with current settings' : 'Drop an audio file to enable preview'}
            >
              ▶ Preview
            </button>
          )}

          {/* Legend */}
          {(['N1', 'N2', 'N3'] as const).map((label, i) => {
            const [r, g, b] = NOTE_COLORS[i];
            return (
              <div key={label} className="loop-legend__item flex items-center gap-1">
                <div
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ background: `rgb(${r},${g},${b})` }}
                />
                <span className="text-xs font-mono text-black/60">{label}</span>
              </div>
            );
          })}
          <span className="text-xs font-mono text-brand-blue/60 ml-1">
            {running ? '▶ playing' : '■ stopped'}
          </span>
        </div>
      </header>

      {/* Canvas — 3 bands, each BAND_HEIGHT px tall */}
      <canvas
        ref={canvasRef}
        width={1600}
        height={BAND_HEIGHT * NUM_BANDS}
        className="loop-visualizer__canvas w-full"
        style={{ height: `${BAND_HEIGHT * NUM_BANDS}px`, imageRendering: 'pixelated' }}
      />
    </div>
  );
}
