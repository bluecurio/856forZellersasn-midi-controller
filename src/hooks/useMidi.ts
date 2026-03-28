import { useEffect, useState } from 'react';
import {
  requestMidiAccess,
  getMidiOutputs,
  getMidiInputs,
  onMidiStateChange,
} from '../midi/midiEngine';

export type MidiStatus = 'unavailable' | 'denied' | 'connected' | 'disconnected';

interface UseMidiReturn {
  status: MidiStatus;
  outputs: MIDIOutput[];
  inputs: MIDIInput[];
  refresh: () => void;
}

export function useMidi(): UseMidiReturn {
  const [status, setStatus] = useState<MidiStatus>('disconnected');
  const [outputs, setOutputs] = useState<MIDIOutput[]>([]);
  const [inputs, setInputs] = useState<MIDIInput[]>([]);

  const refresh = () => {
    setOutputs(getMidiOutputs());
    setInputs(getMidiInputs());
  };

  useEffect(() => {
    if (!navigator.requestMIDIAccess) {
      setStatus('unavailable');
      return;
    }

    requestMidiAccess().then((access) => {
      if (!access) {
        setStatus('denied');
        return;
      }
      setStatus('connected');
      refresh();
    });

    const unsub = onMidiStateChange(() => {
      refresh();
    });

    return unsub;
  }, []);

  return { status, outputs, inputs, refresh };
}
