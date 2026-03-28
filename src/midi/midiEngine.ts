// Web MIDI API wrapper for the 856 for Zellersasn

export interface MidiEngine {
  outputs: MIDIOutput[];
  inputs: MIDIInput[];
  selectedOutput: MIDIOutput | null;
  sendCC: (channel: number, cc: number, value: number) => void;
  sendNote: (channel: number, note: number, velocity: number) => void;
}

let midiAccess: MIDIAccess | null = null;
let listeners: Array<() => void> = [];

function notify() {
  listeners.forEach((l) => l());
}

export async function requestMidiAccess(): Promise<MIDIAccess | null> {
  if (!navigator.requestMIDIAccess) return null;
  try {
    midiAccess = await navigator.requestMIDIAccess({ sysex: false });
    midiAccess.onstatechange = notify;
    return midiAccess;
  } catch {
    return null;
  }
}

export function getMidiOutputs(): MIDIOutput[] {
  if (!midiAccess) return [];
  return Array.from(midiAccess.outputs.values());
}

export function getMidiInputs(): MIDIInput[] {
  if (!midiAccess) return [];
  return Array.from(midiAccess.inputs.values());
}

export function onMidiStateChange(cb: () => void): () => void {
  listeners.push(cb);
  return () => {
    listeners = listeners.filter((l) => l !== cb);
  };
}

export function sendCC(output: MIDIOutput, channel: number, cc: number, value: number): void {
  // channel is 1-indexed; MIDI status byte is 0-indexed
  const status = 0xb0 | ((channel - 1) & 0x0f);
  output.send([status, cc & 0x7f, value & 0x7f]);
}

export function sendNote(
  output: MIDIOutput,
  channel: number,
  note: number,
  velocity: number,
): void {
  const status = 0x90 | ((channel - 1) & 0x0f);
  output.send([status, note & 0x7f, velocity & 0x7f]);
}
