import { NavLink } from 'react-router-dom';
import { useMidi } from '../hooks/useMidi';
import type { MidiStatus } from '../hooks/useMidi';
import { usePedalStore } from '../store/pedalStore';

const statusColors: Record<MidiStatus, string> = {
  unavailable:  'bg-brand-pink',
  denied:       'bg-brand-yellow-dark',
  connected:    'bg-brand-mint',
  disconnected: 'bg-black/20',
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
    <header className="device-bar flex items-center gap-4 px-4 py-2 bg-surface-1 border-b border-black/10 flex-wrap">
      {/* MIDI status */}
      <div className="midi-status flex items-center gap-2">
        <div className={`midi-status__indicator w-2 h-2 rounded-full ${statusColors[status]}`} />
        <span className="midi-status__label text-xs font-mono text-black/65">{statusLabels[status]}</span>
      </div>

      {/* Device selector */}
      <div className="midi-device-selector flex items-center gap-2">
        <label className="text-xs font-mono text-black/50 uppercase tracking-wider">
          Output
        </label>
        <select
          className="bg-surface-2 text-black text-xs font-mono rounded px-2 py-1 border border-black/15 focus:outline-none focus:border-brand-blue"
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
      <div className="midi-channel-selector flex items-center gap-2">
        <label className="text-xs font-mono text-black/50 uppercase tracking-wider">
          Ch
        </label>
        <select
          className="bg-surface-2 text-black text-xs font-mono rounded px-2 py-1 border border-black/15 focus:outline-none focus:border-brand-blue w-16"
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

      {/* App nav */}
      <nav className="app-nav ml-auto flex items-center gap-4">
        <NavLink
          to="/about"
          className={({ isActive }) =>
            `app-nav__link text-xs font-mono tracking-widest uppercase transition-colors ${
              isActive ? 'text-brand-blue' : 'text-black/50 hover:text-black/80'
            }`
          }
        >
          About
        </NavLink>
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `app-nav__link text-xs font-mono tracking-widest uppercase transition-colors ${
              isActive ? 'text-brand-blue/50' : 'text-black/50 hover:text-black/80'
            }`
          }
        >
          856 for Zellersasn Controller
        </NavLink>
      </nav>
    </header>
  );
}
