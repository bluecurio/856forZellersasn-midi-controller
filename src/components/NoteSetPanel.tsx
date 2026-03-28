import { usePedalStore } from '../store/pedalStore';
import type { NoteSetState } from '../types/pedal';
import { NOTE_CC_LABELS } from '../types/pedal';
import { CCSliderFull } from './controls/CCSlider';
import type { SliderMode } from './controls/CCSlider';
import { CCButton } from './controls/CCButton';
import { GLOBAL_CC } from '../types/pedal';

interface NoteSetPanelProps {
  noteIndex: 0 | 1 | 2;
}

const NOTE_LABELS = ['N1', 'N2', 'N3'] as const;

const NOTE_BORDER = [
  'border-brand-cyan',
  'border-brand-mint',
  'border-brand-orange',
] as const;
const NOTE_HEADING = [
  'text-brand-cyan',
  'text-brand-mint',
  'text-brand-orange',
] as const;

// Display mode per field
const FIELD_MODE: Record<keyof NoteSetState, SliderMode> = {
  pitchCoarse1: 'semitone',
  pitchCoarse2: 'semitone',
  pitchCoarse3: 'semitone',
  pitchFine1:   'cents',
  pitchFine2:   'cents',
  pitchFine3:   'cents',
  freeDelta:    'bipolar',
  stride:       'bipolar',
  fade:         'bipolar',
  length:       'percent',
  repeats:      'percent',
  offset:       'percent',
  skip:         'percent',
  swing:        'percent',
  gain:         'percent',
  envelope:     'percent',
  position:     'percent',
  strideReset:  'percent',
};

const GROUPS: { title: string; fields: (keyof NoteSetState)[] }[] = [
  {
    title: 'Timing',
    fields: ['length', 'repeats', 'freeDelta', 'offset', 'skip', 'swing'],
  },
  {
    title: 'Pitch',
    fields: ['pitchCoarse1', 'pitchCoarse2', 'pitchCoarse3', 'pitchFine1', 'pitchFine2', 'pitchFine3'],
  },
  {
    title: 'Dynamics',
    fields: ['gain', 'envelope', 'fade'],
  },
  {
    title: 'Position',
    fields: ['position', 'stride'],
  },
];

export function NoteSetPanel({ noteIndex }: NoteSetPanelProps) {
  const { noteSets, setNoteField, sendCC } = usePedalStore();
  const ns = noteSets[noteIndex];

  const handleChange = (field: keyof NoteSetState, value: number) => {
    setNoteField(noteIndex, field, value);
  };

  const handleStrideReset = () => {
    const cc = [GLOBAL_CC.STRIDE_RESET_N1, GLOBAL_CC.STRIDE_RESET_N2, GLOBAL_CC.STRIDE_RESET_N3][noteIndex];
    sendCC(cc, 0);
    setNoteField(noteIndex, 'strideReset', 0);
  };

  return (
    <div className={`flex flex-col bg-surface-1 border-t-2 ${NOTE_BORDER[noteIndex]} min-w-0`}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
        <span className={`text-sm font-mono font-bold ${NOTE_HEADING[noteIndex]}`}>
          {NOTE_LABELS[noteIndex]}
        </span>
        <CCButton
          label="Stride Reset"
          tip="Reset the stride accumulator to zero (sends CC 64/65/66)"
          onClick={handleStrideReset}
          className="text-[10px] py-0.5 px-2"
        />
      </div>

      {/* Parameter groups */}
      <div className="flex flex-col gap-0 overflow-y-auto flex-1">
        {GROUPS.map((group) => (
          <div key={group.title} className="px-3 py-2 border-b border-white/5">
            <div className="text-[10px] font-mono text-white/20 uppercase tracking-widest mb-2">
              {group.title}
            </div>
            <div className="flex flex-col gap-2">
              {group.fields.map((field) => {
                const meta = NOTE_CC_LABELS[field];
                return (
                  <CCSliderFull
                    key={field}
                    label={meta.label}
                    tip={meta.tip}
                    value={ns[field]}
                    mode={FIELD_MODE[field]}
                    onChange={(v) => handleChange(field, v)}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
