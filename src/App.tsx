import { DeviceBar } from './components/DeviceBar';
import { LoopVisualizer } from './components/LoopVisualizer';
import { NoteSetPanel } from './components/NoteSetPanel';
import { GlobalPanel } from './components/GlobalPanel';
import { AudioDropOverlay } from './components/AudioDropOverlay';
import { useAudioDrop } from './hooks/useAudioDrop';

export default function App() {
  const { isDragging } = useAudioDrop();

  return (
    <div className="flex flex-col h-screen bg-surface-0 text-white overflow-hidden">
      {/* Full-viewport drag-and-drop overlay */}
      <AudioDropOverlay isDragging={isDragging} />

      {/* Top bar: MIDI device + channel */}
      <DeviceBar />

      {/* Loop visualizer — full width */}
      <LoopVisualizer />

      {/* Bottom panels: N1 | N2 | N3 | Global */}
      <div className="flex flex-1 overflow-hidden divide-x divide-white/5 min-h-0">
        <div className="flex-1 overflow-y-auto min-w-0">
          <NoteSetPanel noteIndex={0} />
        </div>
        <div className="flex-1 overflow-y-auto min-w-0">
          <NoteSetPanel noteIndex={1} />
        </div>
        <div className="flex-1 overflow-y-auto min-w-0">
          <NoteSetPanel noteIndex={2} />
        </div>
        <div className="w-56 overflow-y-auto flex-shrink-0">
          <GlobalPanel />
        </div>
      </div>
    </div>
  );
}
