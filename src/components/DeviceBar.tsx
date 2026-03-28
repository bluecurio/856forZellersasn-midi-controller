import { useMidi } from '../hooks/useMidi';
import type { MidiStatus } from '../hooks/useMidi';
import { usePedalStore } from '../store/pedalStore';

const statusColors: Record<MidiStatus, string> = {
  unavailable:  'bg-brand-pink',
  denied:       'bg-brand-orange',
  connected:    'bg-brand-mint',
  disconnected: 'bg-white/20',
};

const statusLabels: Record<MidiStatus, string> = {
  unavailable:  'Web MIDI not supported (use Chrome/Edge)',
  denied:       'MIDI access denied',
  connected:    'MIDI ready',
  disconnected: 'No MIDI access yet',
};

export function DeviceBar() {
  const { status, outputs } = useMidi();
  const { midiOutput, midiChannel, setMidiOutput, setMidiChannel } = usePedalStore();

  return (
    <div className="flex items-center gap-4 px-4 py-2 bg-surface-1 border-b border-white/5 flex-wrap">
      {/* Status indicator */}
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${statusColors[status]}`} />
        <span className="text-xs font-mono text-white/50">{statusLabels[status]}</span>
      </div>

      {/* Device selector */}
      <div className="flex items-center gap-2">
        <label className="text-xs font-mono text-white/30 uppercase tracking-wider">
          Output
        </label>
        <select
          className="bg-surface-2 text-white text-xs font-mono rounded px-2 py-1 border border-white/10 focus:outline-none focus:border-brand-cyan"
          value={midiOutput?.id ?? ''}
          onChange={(e) => {
            const out = outputs.find((o) => o.id === e.target.value) ?? null;
            setMidiOutput(out);
          }}
        >
          <option value="">— select device —</option>
          {outputs.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </div>

      {/* Channel selector */}
      <div className="flex items-center gap-2">
        <label className="text-xs font-mono text-white/30 uppercase tracking-wider">
          Ch
        </label>
        <select
          className="bg-surface-2 text-white text-xs font-mono rounded px-2 py-1 border border-white/10 focus:outline-none focus:border-brand-cyan w-16"
          value={midiChannel}
          onChange={(e) => setMidiChannel(Number(e.target.value))}
        >
          {Array.from({ length: 16 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
      </div>

      {/* App title */}
      <div className="ml-auto">
        <span className="text-xs font-mono text-brand-cyan/40 tracking-widest uppercase">
          856 for Zellersasn Controller
        </span>
      </div>
    </div>
  );
}
