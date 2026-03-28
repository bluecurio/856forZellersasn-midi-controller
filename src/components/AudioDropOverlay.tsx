import { MAX_LOOP_SECONDS } from '../audio/audioProcessor';

interface AudioDropOverlayProps {
  isDragging: boolean;
}

export function AudioDropOverlay({ isDragging }: AudioDropOverlayProps) {
  if (!isDragging) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
      style={{ background: 'rgba(0,0,0,0.82)' }}
    >
      {/* Border frame */}
      <div
        className="absolute inset-4 rounded-xl border-2 border-dashed border-brand-cyan/60"
        style={{ boxShadow: '0 0 40px rgba(0,174,223,0.15) inset' }}
      />
      {/* Label */}
      <div className="flex flex-col items-center gap-3 select-none">
        <svg
          viewBox="0 0 24 24"
          className="w-12 h-12 text-brand-cyan/70"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 9l3-3m0 0l3 3m-3-3v12M5.25 15.75A2.25 2.25 0 013 13.5V6.75A2.25 2.25 0 015.25 4.5h13.5A2.25 2.25 0 0121 6.75v6.75a2.25 2.25 0 01-2.25 2.25"
          />
        </svg>
        <span className="text-lg font-mono text-brand-cyan tracking-widest uppercase">
          Drop audio file
        </span>
        <span className="text-xs font-mono text-white/40">
          WAV · MP3 · FLAC · AIFF · OGG · M4A
        </span>
        <span className="text-xs font-mono text-brand-orange/70 mt-1">
          Files longer than {MAX_LOOP_SECONDS}s will be trimmed to the 856's max loop length
        </span>
      </div>
    </div>
  );
}
