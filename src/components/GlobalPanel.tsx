import { usePedalStore } from '../store/pedalStore';
import { GLOBAL_CC, RecordMode, FeedbackState, effectiveBpm } from '../types/pedal';
import { CCSliderFull } from './controls/CCSlider';
import { CCButton } from './controls/CCButton';

const REC_MODE_LABELS: Record<RecordMode, string> = {
  [RecordMode.FREE]: 'FREE',
  [RecordMode.REB]:  'R=B',
  [RecordMode.AREC]: 'AREC',
};

const REC_MODE_TIPS: Record<RecordMode, string> = {
  [RecordMode.FREE]: 'Recording does not affect tempo. Tempo is set via the TMPO knob.',
  [RecordMode.REB]:  'Recording length sets the tempo. Creates looping effect.',
  [RecordMode.AREC]: 'Auto-repeated recording at the initial loop length. Allows layering.',
};

const FBK_LABELS: Record<FeedbackState, string> = {
  [FeedbackState.OFF]:     'Off',
  [FeedbackState.N1_ONLY]: 'N1',
  [FeedbackState.ALL]:     'All',
};

export function GlobalPanel() {
  const {
    global,
    setGlobalField,
    sendCC,
    toggleRecord,
    togglePlay,
    setRecordMode,
    setFeedback,
    storePreset,
    recallPreset,
  } = usePedalStore();

  const bpm = effectiveBpm(global.tempoCoarse, global.tempoFine).toFixed(1);

  return (
    <div className="flex flex-col bg-surface-1 border-t-2 border-white/20 min-w-0">
      {/* Header */}
      <div className="flex items-center px-3 py-2 border-b border-white/5">
        <span className="text-sm font-mono font-bold text-white/80">Global</span>
        <span className="ml-auto text-xs font-mono text-brand-cyan">{bpm} BPM</span>
      </div>

      <div className="flex flex-col gap-0 overflow-y-auto flex-1">
        {/* Transport */}
        <div className="px-3 py-2 border-b border-white/5">
          <div className="text-[10px] font-mono text-white/20 uppercase tracking-widest mb-2">
            Transport
          </div>
          <div className="flex gap-2 flex-wrap">
            <CCButton
              label="● REC"
              tip="Start / stop recording (CC 60)"
              active={global.isRecording}
              variant="danger"
              onClick={toggleRecord}
            />
            <CCButton
              label="▶ PLAY"
              tip="Start / pause playback (CC 61)"
              active={global.isPlaying}
              variant="success"
              onClick={togglePlay}
            />
          </div>
        </div>

        {/* Tempo */}
        <div className="px-3 py-2 border-b border-white/5">
          <div className="text-[10px] font-mono text-white/20 uppercase tracking-widest mb-2">
            Tempo
          </div>
          <div className="flex flex-col gap-2">
            <CCSliderFull
              label="Coarse"
              tip="Coarse tempo — 0=11 BPM, 127=60 BPM (CC 54)"
              value={global.tempoCoarse}
              mode="percent"
              onChange={(v) => {
                setGlobalField('tempoCoarse', v);
                sendCC(GLOBAL_CC.TEMPO_COARSE, v);
              }}
            />
            <CCSliderFull
              label="Fine"
              tip="Fine tempo ±10 BPM offset from coarse (CC 55)"
              value={global.tempoFine}
              mode="bipolar"
              onChange={(v) => {
                setGlobalField('tempoFine', v);
                sendCC(GLOBAL_CC.TEMPO_FINE, v);
              }}
            />
            <CCSliderFull
              label="Scale"
              tip="Tempo scaling — like turning the delta knob in N1/QUANT mode (CC 56)"
              value={global.tempoScale}
              mode="bipolar"
              onChange={(v) => {
                setGlobalField('tempoScale', v);
                sendCC(GLOBAL_CC.TEMPO_SCALE, v);
              }}
            />
            <div className="flex gap-2">
              <CCButton
                label="Nudge −"
                tip="Nudge tempo slightly down (CC 57, value 0)"
                onClick={() => sendCC(GLOBAL_CC.TEMPO_NUDGE, 0)}
              />
              <CCButton
                label="Nudge +"
                tip="Nudge tempo slightly up (CC 57, value 127)"
                onClick={() => sendCC(GLOBAL_CC.TEMPO_NUDGE, 127)}
              />
            </div>
          </div>
        </div>

        {/* Record mode */}
        <div className="px-3 py-2 border-b border-white/5">
          <div className="text-[10px] font-mono text-white/20 uppercase tracking-widest mb-2">
            Rec Mode
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {([RecordMode.FREE, RecordMode.REB, RecordMode.AREC] as RecordMode[]).map((mode) => (
              <CCButton
                key={mode}
                label={REC_MODE_LABELS[mode]}
                tip={REC_MODE_TIPS[mode]}
                active={global.recordMode === mode}
                onClick={() => setRecordMode(mode)}
              />
            ))}
          </div>
        </div>

        {/* Feedback */}
        <div className="px-3 py-2 border-b border-white/5">
          <div className="text-[10px] font-mono text-white/20 uppercase tracking-widest mb-2">
            Feedback (FBK)
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {([FeedbackState.OFF, FeedbackState.N1_ONLY, FeedbackState.ALL] as FeedbackState[]).map((fbk) => (
              <CCButton
                key={fbk}
                label={FBK_LABELS[fbk]}
                tip={`Feedback: ${FBK_LABELS[fbk]}. 0=off, 1=N1 only, 2=all notes (CC 63)`}
                active={global.feedback === fbk}
                onClick={() => setFeedback(fbk)}
              />
            ))}
          </div>
        </div>

        {/* Presets */}
        <div className="px-3 py-2">
          <div className="text-[10px] font-mono text-white/20 uppercase tracking-widest mb-2">
            Presets
          </div>
          <div className="flex flex-col gap-1.5">
            {([0, 1, 2] as const).map((p) => (
              <div key={p} className="flex items-center gap-2">
                <span className="text-xs font-mono text-white/30 w-8">PRE{p + 1}</span>
                <CCButton
                  label="Store"
                  tip={`Store current parameters to PRE${p + 1} (CC 58, value ${p})`}
                  onClick={() => storePreset(p)}
                  className="flex-1"
                />
                <CCButton
                  label="Recall"
                  tip={`Recall parameters from PRE${p + 1} (CC 59, value ${p})`}
                  onClick={() => recallPreset(p)}
                  className="flex-1"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
