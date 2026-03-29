import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ControllerPage } from './pages/ControllerPage';
import { AboutPage } from './pages/AboutPage';
import { DeviceBar } from './components/DeviceBar';
import { AudioDropOverlay } from './components/AudioDropOverlay';
import { RecModeDialog } from './components/RecModeDialog';
import { useAudioDrop } from './hooks/useAudioDrop';

function Shell() {
  const { isDragging } = useAudioDrop();
  return (
    <div className="app-shell flex flex-col h-screen bg-surface-0 text-black overflow-hidden">
      <AudioDropOverlay isDragging={isDragging} />
      <RecModeDialog />
      <DeviceBar />
      <Routes>
        <Route path="/" element={<ControllerPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
