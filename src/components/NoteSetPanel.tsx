import { usePedalStore } from '../store/pedalStore';
import type { NoteSetState } from '../types/pedal';
import { NOTE_CC_LABELS, DEFAULT_NOTE_SET, GLOBAL_CC } from '../types/pedal';
import { CCSliderFull } from './controls/CCSlider';
import type { SliderMode } from './controls/CCSlider';
import { CCButton } from './controls/CCButton';

interface NoteSetPanelProps {
  noteIndex: 0 | 1 | 2;
}

const NOTE_LABELS = ['N1', 'N2', 'N3'] as const;

const NOTE_BORDER = [
  'border-brand-blue',
  'border-brand-rose',
  'border-brand-yellow',
] as const;
const NOTE_HEADING = [
  'text-brand-blue',
  'text-brand-rose',
  'text-brand-yellow-dark',
] as const;

// Display mode per field
const FIELD_MODE: Record<keyof NoteSetState, SliderMode> = {
  pitchCoarse1: 'semitone',
  pitchCoarse2: 'semitone',
  pitchCoarse3: 'semitone',
  pitchFine1:   'cents',
  pitchFine2:   'cents',
  pitchFine3:   'cents',
  freeDelta:    'percent',
  stride:       'bipolar',
  fade:         'bipolar',
  length:       'percent',
  repeats:      'repeats',
  offset:       'percent',
  playback:     'playback',
  swing:        'percent',
  gain:         'percent',
  envelope:     'percent',
  position:     'percent',
  strideReset:  'percent',
};

function slider(
  field: keyof NoteSetState,
  label: string,
  ns: NoteSetState,
  onChange: (field: keyof NoteSetState, value: number) => void,
  tip?: string,
) {
  return (
    <CCSliderFull
      key={field}
      label={label}
      tip={tip ?? NOTE_CC_LABELS[field].tip}
      value={ns[field]}
      defaultValue={DEFAULT_NOTE_SET[field]}
      mode={FIELD_MODE[field]}
      onChange={(v) => onChange(field, v)}
    />
  );
}

export function NoteSetPanel({ noteIndex }: NoteSetPanelProps) {
  const { noteSets, setNoteField, sendCC } = usePedalStore();
  const ns = noteSets[noteIndex];
  const isN1 = noteIndex === 0;

  // Show all 3 pitch slots only for N2/N3 when repeats > 0
  const showAllPitchSlots = !isN1 && ns.repeats > 0;

  const handleChange = (field: keyof NoteSetState, value: number) => {
    setNoteField(noteIndex, field, value);
    // Sync pitch slots 2 & 3 to slot 1 while they're not independently shown
    if (!showAllPitchSlots) {
      if (field === 'pitchCoarse1') {
        setNoteField(noteIndex, 'pitchCoarse2', value);
        setNoteField(noteIndex, 'pitchCoarse3', value);
      } else if (field === 'pitchFine1') {
        setNoteField(noteIndex, 'pitchFine2', value);
        setNoteField(noteIndex, 'pitchFine3', value);
      }
    }
  };

  const handleStrideReset = () => {
    const cc = [GLOBAL_CC.STRIDE_RESET_N1, GLOBAL_CC.STRIDE_RESET_N2, GLOBAL_CC.STRIDE_RESET_N3][noteIndex];
    sendCC(cc, 0);
    setNoteField(noteIndex, 'strideReset', 0);
  };

  return (
    <section className={`note-set-panel note-set-panel--n${noteIndex + 1} flex flex-col bg-surface-1 border-t-2 ${NOTE_BORDER[noteIndex]} min-w-0`}>
      {/* Header */}
      <header className="note-set-panel__header flex items-center justify-between px-3 py-2 border-b border-black/8">
        <span className={`note-set-panel__label text-sm font-mono font-bold ${NOTE_HEADING[noteIndex]}`}>
          {NOTE_LABELS[noteIndex]}
        </span>
        <CCButton
          label="Stride Reset"
          tip="Reset the stride accumulator to zero (sends CC 64/65/66)"
          onClick={handleStrideReset}
          className="text-[10px] py-0.5 px-2"
        />
      </header>

      {/* All parameters in one flat list */}
      <div className="note-set-panel__body flex flex-col gap-0 overflow-y-auto flex-1">
        <div className="param-group px-3 py-2">
          <div className="param-group__fields flex flex-col gap-2">

            {slider('gain',     'Gain (Volume)',   ns, handleChange)}
            {slider('length',   'Length',   ns, handleChange)}
            {slider('envelope', 'Envelope', ns, handleChange)}

            {/* Pitch — slot 1 always shown; slots 2 & 3 slide in for N2/N3 with repeats */}
            <CCSliderFull
              label="Pitch - Coarse"
              tip={NOTE_CC_LABELS.pitchCoarse1.tip}
              value={ns.pitchCoarse1}
              defaultValue={DEFAULT_NOTE_SET.pitchCoarse1}
              mode="semitone"
              onChange={(v) => handleChange('pitchCoarse1', v)}
            />
            <CCSliderFull
              label="Pitch - Fine"
              tip={NOTE_CC_LABELS.pitchFine1.tip}
              value={ns.pitchFine1}
              defaultValue={DEFAULT_NOTE_SET.pitchFine1}
              mode="cents"
              onChange={(v) => handleChange('pitchFine1', v)}
            />

            {!isN1 && (
              <div
                className="pitch-slots overflow-hidden transition-all duration-300 ease-in-out"
                style={{ maxHeight: showAllPitchSlots ? '320px' : '0px' }}
              >
                <div className="pitch-slots__body flex flex-col gap-2 pt-2 border-t border-black/8 mt-1">
                  <div className="pitch-slot__label text-[10px] font-mono text-black/40 tracking-widest uppercase">
                    Slot 2 &nbsp;·&nbsp; repeats 2, 5, 8…
                  </div>
                  <CCSliderFull
                    label="Pitch - Coarse"
                    tip={NOTE_CC_LABELS.pitchCoarse2.tip}
                    value={ns.pitchCoarse2}
                    defaultValue={DEFAULT_NOTE_SET.pitchCoarse2}
                    mode="semitone"
                    onChange={(v) => handleChange('pitchCoarse2', v)}
                  />
                  <CCSliderFull
                    label="Pitch - Fine"
                    tip={NOTE_CC_LABELS.pitchFine2.tip}
                    value={ns.pitchFine2}
                    defaultValue={DEFAULT_NOTE_SET.pitchFine2}
                    mode="cents"
                    onChange={(v) => handleChange('pitchFine2', v)}
                  />
                  <div className="pitch-slot__label text-[10px] font-mono text-black/40 tracking-widest uppercase mt-1">
                    Slot 3 &nbsp;·&nbsp; repeats 3, 6, 9…
                  </div>
                  <CCSliderFull
                    label="Pitch - Coarse"
                    tip={NOTE_CC_LABELS.pitchCoarse3.tip}
                    value={ns.pitchCoarse3}
                    defaultValue={DEFAULT_NOTE_SET.pitchCoarse3}
                    mode="semitone"
                    onChange={(v) => handleChange('pitchCoarse3', v)}
                  />
                  <CCSliderFull
                    label="Pitch - Fine"
                    tip={NOTE_CC_LABELS.pitchFine3.tip}
                    value={ns.pitchFine3}
                    defaultValue={DEFAULT_NOTE_SET.pitchFine3}
                    mode="cents"
                    onChange={(v) => handleChange('pitchFine3', v)}
                  />
                </div>
              </div>
            )}

            {slider('position', 'Position', ns, handleChange)}
            {slider('stride',   'Stride',   ns, handleChange)}

            {/* Repeats & Repeat Spread — N2/N3 only */}
            {!isN1 && slider('repeats',   'Repeats',        ns, handleChange)}
            {!isN1 && slider('freeDelta', 'Repeat Spread',  ns, handleChange)}
            {!isN1 && slider('fade',     'Repeat Fade',    ns, handleChange)}
            
            {slider('playback', 'Playback',    ns, handleChange)}
            {slider('swing',    'Swing',       ns, handleChange)}
            {slider('offset',   'Clock Offset', ns, handleChange)}

          </div>
        </div>
      </div>
    </section>
  );
}
