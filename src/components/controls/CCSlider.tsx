/**
 * Slider display modes:
 *  percent  — unipolar 0–127 shown as 0–100%
 *  bipolar  — 0–127, center=64, shown as -100%…+100%, fills from center outward
 *  semitone — 0–127, center=64, snaps to ±12 semitone steps, shows "+3 st" / "+1 oct"
 *  cents    — 0–127, center=64, snaps to ±50 cent steps, shows "+12¢"
 *  playback — 4 sticky steps (0/42/85/127), shown as "every loop" / "1/2 loops" etc.
 *  spread   — continuous 0–127, maps to 1/64–1 loop fraction, tick marks at quantized positions
 *  repeats  — snaps to 17 integer steps (0–16), shown as plain integer
 */
export type SliderMode = 'percent' | 'bipolar' | 'semitone' | 'cents' | 'playback' | 'spread' | 'repeats';

// ─── Repeats (0–16 integer steps) ────────────────────────────────────────────
const REPEATS_MAX = 16;

export function ccToRepeats(cc: number): number {
  return Math.max(0, Math.min(REPEATS_MAX, Math.round(cc * REPEATS_MAX / 127)));
}

function repeatsToCc(n: number): number {
  return Math.round(n * 127 / REPEATS_MAX);
}

// ─── Playback steps ───────────────────────────────────────────────────────────
const PLAYBACK_CC = [0, 42, 85, 127] as const;

function snapToPlayback(v: number): number {
  return [...PLAYBACK_CC].reduce((best, s) =>
    Math.abs(s - v) < Math.abs(best - v) ? s : best
  );
}

function playbackIndex(v: number): number {
  const snapped = snapToPlayback(v);
  return PLAYBACK_CC.findIndex((s) => s === snapped);
}

// ─── Spread ───────────────────────────────────────────────────────────────────
// Range: 1/64 of loop length (CC 0) → 1 full loop (CC 127).
// Quantized reference points: [1/16, 1/12, 1/8, 1/6, 1/4, 1/3, 1/2, 3/4].
const SPREAD_MIN = 1 / 64;
const SPREAD_MAX = 1.0;

export const SPREAD_QUANT = [
  { label: '1/16', frac: 1 / 16 },
  { label: '1/12', frac: 1 / 12 },
  { label: '1/8',  frac: 1 / 8  },
  { label: '1/6',  frac: 1 / 6  },
  { label: '1/4',  frac: 1 / 4  },
  { label: '1/3',  frac: 1 / 3  },
  { label: '1/2',  frac: 1 / 2  },
  { label: '3/4',  frac: 3 / 4  },
] as const;

export function ccToSpreadFrac(cc: number): number {
  return SPREAD_MIN + (cc / 127) * (SPREAD_MAX - SPREAD_MIN);
}

function spreadFracToCC(frac: number): number {
  return ((frac - SPREAD_MIN) / (SPREAD_MAX - SPREAD_MIN)) * 127;
}

// ─── Snap raw CC value to the nearest quantised position ─────────────────────

export function snapCC(v: number, mode: SliderMode): number {
  if (mode === 'semitone') {
    const st = Math.round(((v - 64) / 64) * 12);
    const clamped = Math.max(-12, Math.min(12, st));
    return Math.round(64 + (clamped / 12) * 64);
  }
  if (mode === 'cents') {
    const c = Math.round(((v - 64) / 63) * 50);
    const clamped = Math.max(-50, Math.min(50, c));
    return Math.round(64 + (clamped / 50) * 63);
  }
  if (mode === 'playback') {
    return snapToPlayback(v);
  }
  if (mode === 'repeats') {
    return repeatsToCc(ccToRepeats(v));
  }
  return v; // percent, bipolar, spread — free drag
}

// ─── Format a CC value for display ───────────────────────────────────────────

export function formatCC(v: number, mode: SliderMode): string {
  switch (mode) {
    case 'percent':
      return `${Math.round((v / 127) * 100)}%`;

    case 'bipolar': {
      const pct = Math.round(((v - 64) / 64) * 100);
      return `${pct >= 0 ? '+' : ''}${pct}%`;
    }

    case 'semitone': {
      const st = Math.round(((v - 64) / 64) * 12);
      if (st === 0)   return '0';
      if (st ===  12) return '+1 oct';
      if (st === -12) return '−1 oct';
      return `${st > 0 ? '+' : ''}${st} st`;
    }

    case 'cents': {
      const c = Math.round(((v - 64) / 63) * 50);
      return `${c >= 0 ? '+' : ''}${c}¢`;
    }

    case 'playback': {
      const idx = playbackIndex(v);
      return idx === 0 ? 'plays every loop' : `once every ${idx + 1} loops`;
    }

    case 'repeats':
      return String(ccToRepeats(v));

    case 'spread': {
      const frac = ccToSpreadFrac(v);
      const nearest = [...SPREAD_QUANT].reduce((best, q) =>
        Math.abs(q.frac - frac) < Math.abs(best.frac - frac) ? q : best
      );
      const isClose = Math.abs(nearest.frac - frac) < 0.015;
      return isClose ? `${nearest.label} loop` : `~${nearest.label}`;
    }
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

interface CCSliderProps {
  label: string;
  sublabel?: string;    // small grey hint text shown after the label
  tip?: string;
  value: number;        // always internal 0–127 CC value
  defaultValue?: number;
  mode?: SliderMode;
  onChange: (value: number) => void;
  className?: string;
}

export function CCSliderFull({
  label,
  sublabel,
  tip,
  value,
  defaultValue,
  mode = 'percent',
  onChange,
  className = '',
}: CCSliderProps) {
  const isBipolar = mode === 'bipolar' || mode === 'semitone' || mode === 'cents';
  const valuePct  = (value / 127) * 100;
  const centerPct = 50;

  // Track fill
  const fillLeft  = isBipolar ? Math.min(centerPct, valuePct) : 0;
  const fillWidth = isBipolar
    ? Math.abs(centerPct - valuePct)
    : mode === 'playback'
      ? (playbackIndex(value) / (PLAYBACK_CC.length - 1)) * 100
    : mode === 'repeats'
      ? (ccToRepeats(value) / REPEATS_MAX) * 100
      : valuePct; // percent and spread both fill left→right

  const handleChange = (raw: number) => onChange(snapCC(raw, mode));
  const handleDoubleClick = () => {
    if (defaultValue !== undefined) onChange(defaultValue);
  };

  return (
    <label
      className={`cc-slider flex flex-col gap-1 cursor-pointer group ${className}`}
      title={tip}
    >
      <div className="flex items-center justify-between select-none">
        <div className="flex items-baseline gap-1.5">
          <span className="text-xs font-mono text-black/65 uppercase tracking-wider">
            {label}
          </span>
          {sublabel && (
            <span className="text-[10px] font-mono text-black/45 lowercase">
              {sublabel}
            </span>
          )}
        </div>
        <span className="text-xs font-mono text-brand-blue/80 tabular-nums min-w-[5.5rem] text-right">
          {formatCC(value, mode)}
        </span>
      </div>

      <div className="relative flex items-center h-4" onDoubleClick={handleDoubleClick}>
        {/* Spread tick marks — reference lines at quantized fractions */}
        {mode === 'spread' && SPREAD_QUANT.map((q) => {
          const pct = (spreadFracToCC(q.frac) / 127) * 100;
          return (
            <div
              key={q.label}
              className="absolute pointer-events-none"
              style={{
                left:       `${pct}%`,
                top:        '2px',
                width:      '1px',
                height:     '12px',
                background: 'rgba(0,0,0,0.18)',
              }}
            />
          );
        })}

        <div className="w-full h-1 rounded-full bg-surface-3 pointer-events-none">
          {/* Center marker for bipolar modes */}
          {isBipolar && (
            <div className="absolute left-1/2 top-0 h-full w-px bg-black/20" />
          )}
          {/* Playback mode step markers */}
          {mode === 'playback' && [1, 2].map((i) => (
            <div
              key={i}
              className="absolute top-0 h-full w-px bg-black/15"
              style={{ left: `${(i / (PLAYBACK_CC.length - 1)) * 100}%` }}
            />
          ))}
          {/* Fill */}
          <div
            className="absolute top-0 h-full rounded-full bg-brand-blue"
            style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
          />
        </div>
        <input
          type="range"
          min={0}
          max={127}
          step={1}
          value={value}
          onChange={(e) => handleChange(Number(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer"
        />
      </div>
    </label>
  );
}
