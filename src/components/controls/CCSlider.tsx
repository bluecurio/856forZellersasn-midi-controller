/**
 * Slider display modes:
 *  percent  — unipolar 0–127 shown as 0–100%
 *  bipolar  — 0–127, center=64, shown as -100%…+100%, fills from center outward
 *  semitone — 0–127, center=64, snaps to ±24 semitone steps, shows "+3 st" / "+1 oct"
 *  cents    — 0–127, center=64, snaps to ±50 cent steps, shows "+12¢"
 */
export type SliderMode = 'percent' | 'bipolar' | 'semitone' | 'cents';

// ─── Snap raw CC value to the nearest quantised position ─────────────────────

export function snapCC(v: number, mode: SliderMode): number {
  if (mode === 'semitone') {
    const st = Math.round(((v - 64) / 64) * 24);
    const clamped = Math.max(-24, Math.min(24, st));
    return Math.round(64 + (clamped / 24) * 64);
  }
  if (mode === 'cents') {
    const c = Math.round(((v - 64) / 63) * 50);
    const clamped = Math.max(-50, Math.min(50, c));
    return Math.round(64 + (clamped / 50) * 63);
  }
  return v;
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
      const st = Math.round(((v - 64) / 64) * 24);
      if (st === 0)   return '0';
      if (st ===  12) return '+1 oct';
      if (st === -12) return '−1 oct';
      if (st ===  24) return '+2 oct';
      if (st === -24) return '−2 oct';
      return `${st > 0 ? '+' : ''}${st} st`;
    }

    case 'cents': {
      const c = Math.round(((v - 64) / 63) * 50);
      return `${c >= 0 ? '+' : ''}${c}¢`;
    }
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

interface CCSliderProps {
  label: string;
  tip?: string;
  value: number;        // always internal 0–127 CC value
  mode?: SliderMode;
  onChange: (value: number) => void;
  className?: string;
}

export function CCSliderFull({
  label,
  tip,
  value,
  mode = 'percent',
  onChange,
  className = '',
}: CCSliderProps) {
  const isBipolar = mode !== 'percent';
  const valuePct  = (value / 127) * 100;         // 0–100 for track fill
  const centerPct = 50;                           // center = CC 64

  // Track fill: percent fills left→right; bipolar variants fill from center outward
  const fillLeft  = isBipolar ? Math.min(centerPct, valuePct) : 0;
  const fillWidth = isBipolar ? Math.abs(centerPct - valuePct) : valuePct;

  const handleChange = (raw: number) => onChange(snapCC(raw, mode));

  return (
    <label
      className={`flex flex-col gap-1 cursor-pointer group ${className}`}
      title={tip}
    >
      <div className="flex items-center justify-between select-none">
        <span className="text-xs font-mono text-white/50 uppercase tracking-wider">
          {label}
        </span>
        <span className="text-xs font-mono text-brand-cyan/70 tabular-nums min-w-[3.5rem] text-right">
          {formatCC(value, mode)}
        </span>
      </div>
      <div className="relative flex items-center h-4">
        <div className="w-full h-1 rounded-full bg-surface-3 pointer-events-none">
          {/* Center marker for bipolar modes */}
          {isBipolar && (
            <div className="absolute left-1/2 top-0 h-full w-px bg-white/20" />
          )}
          {/* Fill */}
          <div
            className="absolute top-0 h-full rounded-full bg-brand-cyan"
            style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
          />
        </div>
        <input
          type="range"
          min={0}
          max={127}
          value={value}
          onChange={(e) => handleChange(Number(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer"
        />
      </div>
    </label>
  );
}
