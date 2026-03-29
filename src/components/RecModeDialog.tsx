import { useAudioStore } from '../store/audioStore';
import { usePedalStore } from '../store/pedalStore';
import { RecordMode } from '../types/pedal';

export function RecModeDialog() {
  const { audio, pendingRecModePrompt, clearRecModePrompt } = useAudioStore();
  const { global, setRecordMode } = usePedalStore();

  // Only show if there's a fresh file and the mode isn't already R=B
  if (!pendingRecModePrompt || global.recordMode === RecordMode.REB) {
    if (pendingRecModePrompt) clearRecModePrompt(); // already in R=B, dismiss silently
    return null;
  }

  const duration = audio?.duration.toFixed(1) ?? '?';

  const handleYes = () => {
    setRecordMode(RecordMode.REB);
    clearRecModePrompt();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.55)' }}
    >
      <div className="bg-surface-0 border border-black/15 rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4 flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-mono font-bold text-brand-blue uppercase tracking-wider">
            Set Rec Mode to R=B?
          </span>
          <p className="text-xs font-mono text-black/75 leading-relaxed">
            Your sample is <span className="text-black/95">{duration}s</span>. In the current mode
            (FREE), the pedal's tempo controls loop length — the sample may be cut off or looped
            before it finishes.
          </p>
          <p className="text-xs font-mono text-black/75 leading-relaxed">
            <span className="text-brand-mint font-bold">R=B</span> sets the loop length from your recording,
            so the full sample plays on each cycle.
          </p>
        </div>

        <div className="flex gap-3 justify-end">
          <button
            onClick={clearRecModePrompt}
            className="px-4 py-1.5 rounded text-xs font-mono uppercase tracking-wider text-black/65 hover:text-black/95 bg-surface-2 hover:bg-surface-3 transition-colors"
          >
            Keep FREE
          </button>
          <button
            onClick={handleYes}
            className="px-4 py-1.5 rounded text-xs font-mono uppercase tracking-wider text-black bg-brand-mint hover:brightness-95 transition-all"
          >
            Switch to R=B
          </button>
        </div>
      </div>
    </div>
  );
}
