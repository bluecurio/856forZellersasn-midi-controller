import { usePedalStore } from '../store/pedalStore';
import { GLOBAL_CC, RecordMode, FeedbackState, effectiveBpm, DEFAULT_GLOBAL } from '../types/pedal';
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
    <aside className="global-panel flex flex-col bg-surface-1 border-t-2 border-black/15 min-w-0">
      {/* Header */}
      <header className="global-panel__header flex items-center px-3 py-2 border-b border-black/8">
        <span className="text-sm font-mono font-bold text-black/85">Global</span>
        <span className="ml-auto text-xs font-mono text-brand-blue">{bpm} LPM</span>
      </header>

      <div className="global-panel__body flex flex-col gap-0 overflow-y-auto flex-1">
        {/* Transport */}
        <section className="param-group px-3 py-2 border-b border-black/8">
          <h3 className="param-group__title text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2">
            Transport
          </h3>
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
        </section>

        {/* Tempo */}
        <section className="param-group px-3 py-2 border-b border-black/8">
          <h3 className="param-group__title text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2">
            Tempo
          </h3>
          <div className="param-group__fields flex flex-col gap-2">
            <CCSliderFull
              label="Coarse"
              tip="Coarse tempo — 0=40 LPM, 127=240 LPM (CC 54)"
              value={global.tempoCoarse}
              defaultValue={DEFAULT_GLOBAL.tempoCoarse}
              mode="percent"
              onChange={(v) => {
                setGlobalField('tempoCoarse', v);
                sendCC(GLOBAL_CC.TEMPO_COARSE, v);
              }}
            />
            <CCSliderFull
              label="Fine"
              tip="Fine tempo ±10 LPM offset from coarse (CC 55)"
              value={global.tempoFine}
              defaultValue={DEFAULT_GLOBAL.tempoFine}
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
              defaultValue={DEFAULT_GLOBAL.tempoScale}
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
        </section>

        {/* Record mode */}
        <section className="param-group px-3 py-2 border-b border-black/8">
          <h3 className="param-group__title text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2">
            Rec Mode
          </h3>
          <div className="param-group__fields flex gap-1.5 flex-wrap">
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
        </section>

        {/* Feedback */}
        <section className="param-group px-3 py-2 border-b border-black/8">
          <h3 className="param-group__title text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2">
            Feedback (FBK)
          </h3>
          <div className="param-group__fields flex gap-1.5 flex-wrap">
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
        </section>

        {/* Presets */}
        <section className="param-group px-3 py-2">
          <h3 className="param-group__title text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2">
            Presets
          </h3>
          <div className="param-group__fields flex flex-col gap-1.5">
            {([0, 1, 2] as const).map((p) => (
              <div key={p} className="flex items-center gap-2">
                <span className="text-xs font-mono text-black/55 w-8">PRE{p + 1}</span>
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
        </section>
      </div>
    </aside>
  );
}
