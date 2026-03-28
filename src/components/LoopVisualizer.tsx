import { useEffect, useRef, useCallback } from 'react';
import { usePedalStore } from '../store/pedalStore';
import { useAudioStore } from '../store/audioStore';
import { useLoopClock } from '../hooks/useLoopClock';
import { useAudioPreview } from '../hooks/useAudioPreview';
import { computeLoopRows } from '../utils/loopModel';
import { effectiveBpm } from '../types/pedal';
import { MAX_LOOP_SECONDS } from '../audio/audioProcessor';

const NUM_ROWS = 16;

// KKBOX palette — RGB tuples for canvas drawing
// N1: cyan #00AEDF, N2: mint #2DEBAE, N3: orange #FBB040
const NOTE_COLORS: [number, number, number][] = [
  [0,   174, 223],  // N1 — cyan
  [45,  235, 174],  // N2 — mint
  [251, 176, 64],   // N3 — orange
];

/** Build peak amplitude blocks from a Float32Array for waveform drawing */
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

export function LoopVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { noteSets, global } = usePedalStore();
  const { audio, isDecoding, decodeError, clearAudio } = useAudioStore();
  const { isPreviewing, canPreview, startPreview, stopPreview } = useAudioPreview();
  const { phase, loopCount, running, start, stop } = useLoopClock(
    global.tempoCoarse,
    global.tempoFine,
  );

  // Sync clock with play state
  useEffect(() => {
    if (global.isPlaying && !running) start();
    if (!global.isPlaying && running) stop();
  }, [global.isPlaying]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const rowH = H / NUM_ROWS;
    const pad = 2;

    ctx.clearRect(0, 0, W, H);

    // ── Background rows ──────────────────────────────────────────────────
    for (let row = 0; row < NUM_ROWS; row++) {
      const y = row * rowH;
      ctx.fillStyle = row % 2 === 0 ? '#000000' : '#080808';
      ctx.fillRect(0, y, W, rowH);
    }

    // ── Waveform (drawn once across all rows as a subtle background) ─────
    if (audio) {
      const peaks = buildPeaks(audio.samples, W);
      const halfH = H / 2;

      ctx.fillStyle = 'rgba(0, 174, 223, 0.12)';
      for (let x = 0; x < W; x++) {
        const halfBar = Math.max(1, Math.round(peaks[x] * halfH * 0.9));
        ctx.fillRect(x, halfH - halfBar, 1, halfBar * 2);
      }

      // Horizontal centre line
      ctx.strokeStyle = 'rgba(0, 174, 223, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, halfH);
      ctx.lineTo(W, halfH);
      ctx.stroke();

      // Row dividers (subtle, over the waveform)
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let row = 1; row < NUM_ROWS; row++) {
        const y = row * rowH;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
    }

    // ── Note event blocks ────────────────────────────────────────────────
    noteSets.forEach((ns, nsIdx) => {
      const rows = computeLoopRows(ns, NUM_ROWS);
      const [r, g, b] = NOTE_COLORS[nsIdx];

      rows.forEach(({ row, events }) => {
        const y = row * rowH + pad;
        const blockH = rowH - pad * 2;
        const isCurrent = running && (loopCount % NUM_ROWS) === row;

        events.forEach((evt) => {
          const x = evt.position * W;
          const w = Math.max(3, evt.length * W);

          const pitchDelta = Math.abs(evt.pitchCoarse - 64) / 64;
          const alpha = isCurrent ? 0.95 : 0.50 - pitchDelta * 0.15;

          ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
          ctx.beginPath();
          ctx.roundRect(x, y, w, blockH, 2);
          ctx.fill();

          // Fine pitch indicator
          if (evt.pitchFine !== 64) {
            const fineDelta = (evt.pitchFine - 64) / 64;
            const fineX = x + w / 2 + (fineDelta * w) / 2;
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(fineX, y);
            ctx.lineTo(fineX, y + 4);
            ctx.stroke();
          }
        });
      });
    });

    // ── Row labels ───────────────────────────────────────────────────────
    for (let row = 0; row < NUM_ROWS; row++) {
      const y = row * rowH;
      const isCurrent = running && (loopCount % NUM_ROWS) === row;
      ctx.fillStyle = isCurrent ? '#C5CC13' : '#2a2a2a';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${row + 1}`, 3, y + rowH - 4);
    }

    // ── Playhead ─────────────────────────────────────────────────────────
    if (running) {
      const px = phase * W;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();

      const currentRow = loopCount % NUM_ROWS;
      ctx.strokeStyle = 'rgba(0, 174, 223, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0, currentRow * rowH, W, rowH);
    }
  }, [phase, loopCount, running, noteSets, audio]);

  useEffect(() => { draw(); }, [draw]);

  const bpm = effectiveBpm(global.tempoCoarse, global.tempoFine).toFixed(1);

  return (
    <div className="w-full bg-surface-0 border-b border-white/5">
      {/* Header */}
      <div className="flex items-center gap-4 px-4 py-1.5 border-b border-white/5">
        <span className="text-xs font-mono text-white/30 uppercase tracking-wider">
          Loop Visualizer
        </span>
        <span className="text-xs font-mono text-white/20">
          {NUM_ROWS} cycles · {bpm} BPM
        </span>

        {/* Audio file info */}
        {isDecoding && (
          <span className="text-xs font-mono text-brand-cyan/60 animate-pulse">
            decoding…
          </span>
        )}
        {decodeError && (
          <span className="text-xs font-mono text-brand-pink/80 truncate max-w-xs" title={decodeError}>
            ⚠ {decodeError}
          </span>
        )}
        {audio && !isDecoding && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-brand-cyan/70 truncate max-w-[200px]" title={audio.filename}>
              {audio.filename}
            </span>
            <span className="text-xs font-mono text-white/30">
              {audio.duration.toFixed(2)}s
            </span>
            {audio.wasTrimmed && (
              <span
                className="text-xs font-mono text-brand-orange/80"
                title={`Original was ${audio.originalDuration.toFixed(2)}s — trimmed to 856's ${MAX_LOOP_SECONDS}s limit`}
              >
                trimmed to {MAX_LOOP_SECONDS}s
              </span>
            )}
            <button
              onClick={clearAudio}
              className="text-xs font-mono text-white/20 hover:text-brand-pink/70 transition-colors"
              title="Remove audio"
            >
              ✕
            </button>
          </div>
        )}

        <div className="flex items-center gap-3 ml-auto">
          {/* Preview button */}
          {isPreviewing ? (
            <button
              onClick={stopPreview}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono uppercase tracking-wider bg-brand-lime text-black transition-colors"
              title="Stop preview"
            >
              <span className="inline-block w-2 h-2 bg-black rounded-sm" />
              Stop Preview
            </button>
          ) : (
            <button
              onClick={startPreview}
              disabled={!canPreview}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono uppercase tracking-wider transition-colors ${
                canPreview
                  ? 'bg-surface-3 hover:bg-surface-4 text-white/70 hover:text-white'
                  : 'bg-surface-2 text-white/20 cursor-not-allowed'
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
              <div key={label} className="flex items-center gap-1">
                <div
                  className="w-2.5 h-2.5 rounded-sm"
                  style={{ background: `rgb(${r},${g},${b})` }}
                />
                <span className="text-xs font-mono text-white/40">{label}</span>
              </div>
            );
          })}
          <span className="text-xs font-mono text-brand-lime/60 ml-1">
            {running ? '▶ playing' : '■ stopped'}
          </span>
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={1600}
        height={NUM_ROWS * 24}
        className="w-full"
        style={{ height: `${NUM_ROWS * 24}px`, imageRendering: 'pixelated' }}
      />
    </div>
  );
}
