import { LoopVisualizer } from '../components/LoopVisualizer';
import { NoteSetPanel } from '../components/NoteSetPanel';
import { GlobalPanel } from '../components/GlobalPanel';

export function ControllerPage() {
  return (
    <main className="controller-page flex flex-col flex-1 overflow-hidden min-h-0">
      <LoopVisualizer />
      <div className="note-panels flex flex-1 overflow-hidden divide-x divide-black/10 min-h-0">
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
    </main>
  );
}
