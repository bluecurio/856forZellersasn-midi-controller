// ─── Helpers ─────────────────────────────────────────────────────────────────

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mb-14">
      <h2 className="text-brand-blue font-mono text-xl font-bold uppercase tracking-widest mb-6 pb-2 border-b border-black/10">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Sub({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="text-black/55 font-mono text-xs uppercase tracking-widest mb-3">{title}</h3>
      {children}
    </div>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-black/65 text-sm leading-relaxed mb-3">{children}</p>;
}

function ParamTable({ rows }: { rows: { name: string; range: string; desc: string }[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs font-mono border-collapse mb-4">
        <thead>
          <tr className="border-b border-black/10">
            <th className="text-left py-1.5 pr-4 text-black/45 uppercase tracking-wider font-normal w-28">Param</th>
            <th className="text-left py-1.5 pr-4 text-black/45 uppercase tracking-wider font-normal w-28">Range</th>
            <th className="text-left py-1.5 text-black/45 uppercase tracking-wider font-normal">Description</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-b border-black/8">
              <td className="py-1.5 pr-4 text-brand-blue">{r.name}</td>
              <td className="py-1.5 pr-4 text-black/55">{r.range}</td>
              <td className="py-1.5 text-black/65">{r.desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function AboutPage() {
  return (
    <div className="flex-1 overflow-y-auto bg-surface-0">
      <div className="max-w-3xl mx-auto px-8 py-12">

        {/* ── 1. The Device ───────────────────────────────────────────────── */}
        <Section id="device" title="1. The Device">

          <Sub title="Overview">
            <P>
              The <span className="text-black font-semibold">856 for Zellersasn</span> is a looper and sample
              sequencer made by{' '}
              <a href="https://mtlasm.blogspot.com/" target="_blank" rel="noreferrer" className="text-brand-blue underline underline-offset-2 hover:text-brand-blue-light">Montreal Assembly</a>, a small Canadian manufacturer
              known for highly unconventional effects pedals. Rather than recording a loop and
              playing it back unchanged, the 856 takes slices of a recording and plays them back
              in programmable rhythms, at different pitches, from different positions — making it
              part looper, part sample sequencer, and part glitch machine.
            </P>
            <P>
              The pedal is notoriously esoteric (which is what most people love about it). Parameters interact with each other in
              non-obvious ways, and many features only become apparent after extended experimentation
              or close reading of the manual. This site exists to make those parameters visible and immediately adjustable.
            </P>
            <P>
              The manual for firmware v1.6 (the version this site targets) is available at{' '}
              <a
                href="https://mtlasm.blogspot.com/p/856-for-zellersasn-firmware-update.html"
                target="_blank"
                rel="noreferrer"
                className="text-brand-blue underline underline-offset-2 hover:text-brand-blue-light"
              >
                mtlasm.blogspot.com
              </a>
              .
            </P>
          </Sub>

          <Sub title="Hardware">
            <ParamTable rows={[
              { name: 'Audio I/O',  range: 'Mono',         desc: 'Single instrument input, single amplifier output.' },
              { name: 'MIDI I/O',   range: 'DIN 5-pin',    desc: 'MIDI In receives controller data; MIDI Out passes all incoming messages through (daisy-chain).' },
              { name: 'USB',        range: 'Mini-USB',      desc: 'Firmware updates only — not used for audio or MIDI.' },
              { name: 'Power',      range: '9V DC, 300mA',  desc: 'Negative tip centre. Centre-positive supplies will damage the unit.' },
              { name: 'Loop limit', range: '20 seconds',    desc: 'Maximum recorded loop duration. The 856 will stop recording after 20 s.' },
            ]} />
          </Sub>

          <Sub title="Recording Modes">
            <P>
              The record mode determines how a new recording interacts with the pedal's internal
              tempo. It is set by the <span className="text-black font-semibold">R Mode</span> switch (or CC 62).
            </P>
            <ParamTable rows={[
              { name: 'FREE',  range: 'CC 62 = 0', desc: 'Recording does not set the tempo. Tempo is controlled independently via the TMPO knob or CC 54/55.' },
              { name: 'R=B',   range: 'CC 62 = 1', desc: 'The length of the recording becomes the tempo. N2/N3 gains are reduced during recording to avoid feedback chaos.' },
              { name: 'AREC',  range: 'CC 62 = 2', desc: 'Auto-repeated recording at the initial loop length. New loops are quantised to the existing period, enabling overdubbing.' },
            ]} />
          </Sub>

          <Sub title="Note Sets (N1 / N2 / N3)">
            <P>
              The 856 has three independent note sets, each of which independently controls how a
              slice of the recorded audio is triggered and manipulated. N1 has a special role: in
              BAR mode it controls the global tempo, whereas N2 and N3 always control per-note
              repeat counts. All three note sets share the same underlying recording but can address
              completely different regions of it simultaneously.
            </P>
          </Sub>

          <Sub title="Footswitches">
            <ParamTable rows={[
              { name: 'Left FS',  range: '—', desc: 'Starts and stops recording. Maximum 20 seconds. The REC LED lights while recording.' },
              { name: 'Right FS', range: '—', desc: 'Initiates and pauses playback. The PLAY LED lights during playback. The BEAT LED flashes at the loop tempo.' },
            ]} />
          </Sub>

          <Sub title="MIDI Channel Selection">
            <P>
              The MIDI channel is selected at power-up while holding the UNI switch. The channel
              (1–16) is encoded across four switches (N1/N2/N3, FREE/R=B/AREC,
              FREE/QUANT/SKIP, P1/P2/P3) in binary. The selected channel is confirmed via
              the LED binary display at startup.
            </P>
          </Sub>

          <Sub title="MIDI Clock">
            <P>
              The 856 can follow external MIDI clock (24 PPQN). Hold the UNI switch to view the
              current sync mode: LED 1 = internal timing, LED 2 = external MIDI clock. Press PLAY
              while holding UNI to toggle. In external clock mode, no playback occurs until a MIDI
              clock signal is received.
            </P>
          </Sub>

        </Section>

        {/* ── 2. This Site ────────────────────────────────────────────────── */}
        <Section id="site" title="2. This Site">

          <Sub title="What it does">
            <P>
              This site is a browser-based MIDI controller for the 856. It sends MIDI Control
              Change (CC) messages directly to the pedal over USB using the{' '}
              <span className="text-black font-semibold">Web MIDI API</span>. Every parameter the 856 exposes
              over MIDI is available here as a labelled slider or button, organised by note set.
            </P>
            <P>
              The site also accepts dropped audio files (WAV, MP3, FLAC, AIFF, OGG, M4A) and uses
              them to drive a <span className="text-black font-semibold">loop visualiser</span> and a
              browser-side <span className="text-black font-semibold">audio preview</span> that simulates the
              pedal's playback in real time as you adjust parameters.
            </P>
          </Sub>

          <Sub title="Browser requirements">
            <P>
              The Web MIDI API is only supported in <span className="text-black font-semibold">Chromium-based
              browsers</span> (Chrome, Edge, Opera, Brave). Firefox and Safari do not support it.
              When you first open the site the browser will ask for MIDI device permission — you
              must grant this for the controller to function.
            </P>
          </Sub>

          <Sub title="Connecting the 856">
            <P>
              Connect the 856 to your computer via a USB MIDI interface (the pedal's USB port is
              for firmware only). Use the <span className="text-black font-semibold">Output</span> dropdown in
              the header to select the correct MIDI output device, and the{' '}
              <span className="text-black font-semibold">Ch</span> selector to choose the MIDI channel the pedal
              is configured to receive on.
            </P>
          </Sub>

          <Sub title="Loop Visualiser">
            <P>
              The full-width canvas at the top of the controller shows the current loop.
              Each coloured band represents one note set — when it fires within the cycle and how long it plays.
            </P>
            <P>
              <span className="text-brand-blue font-semibold">Blue = N1</span>,{' '}
              <span className="text-brand-rose font-semibold">pink = N2</span>,{' '}
              <span className="text-brand-yellow-dark font-semibold">yellow = N3</span>. The{' '}
              <span className="text-black font-semibold">Playback</span> parameter is particularly useful to watch
              here: it advances the sample-read position each cycle, causing blocks to drift
              across the loop — a pattern that is essentially invisible when only listening.
            </P>
            <P>
              If an audio file has been dropped, the waveform of the recording is drawn behind the
              blocks at low opacity, giving a visual anchor for position and length settings.
            </P>
            <P>
              The vertical line is a playhead that animates at the current BPM when playback
              is active (driven by the tempo settings, not MIDI clock).
            </P>
          </Sub>

          <Sub title="Audio Preview">
            <P>
              Drop any audio file onto the page to load it as the source material. Files longer
              than 20 seconds are automatically trimmed at the 856's hardware limit.
            </P>
            <P>
              The <span className="text-black font-semibold">▶ Preview</span> button in the visualiser header
              plays a browser-side simulation of what the 856 would do with the current settings.
              The preview loops continuously and updates within ~100 ms whenever a parameter
              changes — no need to stop and restart.
            </P>
          </Sub>

          {/* Per-note-set parameters */}
          <Sub title="Note Set Parameters (N1 / N2 / N3)">
            <P>Each note set maps to 18 MIDI CCs. N1 uses CCs 0–17, N2 uses CCs 18–35, N3 uses CCs 36–53.</P>

            <div className="text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2 mt-4">Timing</div>
            <ParamTable rows={[
              { name: 'Length',   range: '0–100%',       desc: 'How long each sample event plays, as a fraction of one loop cycle. 100% = the full loop duration.' },
              { name: 'Repeats',  range: '0–100%',       desc: 'Number of sample triggers within one loop cycle. 0% = 1 trigger; 100% = up to 9 triggers evenly spaced.' },
              { name: 'Delta',    range: '−100%–+100%',  desc: 'Adjusts the spacing between repeats. Centre (0%) = even spacing. Positive values widen the spacing; negative values narrow it.' },
              { name: 'Offset',   range: '0–100%',       desc: 'Delays the first trigger relative to the BEAT marker (loop start). 0% = fires immediately on BEAT; 100% = fires just before the next BEAT.' },
              { name: 'Playback', range: '0–100%',       desc: 'Advances the sample read-position each loop cycle. 0% = no drift; higher values cause the playback position to creep forward across cycles, creating evolving textures. Most clearly visible in the loop visualiser.' },
              { name: 'Swing',    range: '0–100%',       desc: 'Applies a timing nudge to every other repeat, producing a swung or shuffled rhythm.' },
            ]} />

            <div className="text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2 mt-4">Pitch</div>
            <ParamTable rows={[
              { name: 'Pitch C 1', range: '−2 oct–+2 oct', desc: 'Coarse pitch transposition applied to repeat slot 1 (and every 3rd repeat after that). Snaps to semitone steps.' },
              { name: 'Pitch C 2', range: '−2 oct–+2 oct', desc: 'Coarse pitch for repeat slot 2.' },
              { name: 'Pitch C 3', range: '−2 oct–+2 oct', desc: 'Coarse pitch for repeat slot 3.' },
              { name: 'Pitch F 1', range: '−50¢–+50¢',     desc: 'Fine pitch (cents) for repeat slot 1. Adds up to ±50 cents on top of the coarse value.' },
              { name: 'Pitch F 2', range: '−50¢–+50¢',     desc: 'Fine pitch for repeat slot 2.' },
              { name: 'Pitch F 3', range: '−50¢–+50¢',     desc: 'Fine pitch for repeat slot 3.' },
            ]} />

            <div className="text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2 mt-4">Dynamics</div>
            <ParamTable rows={[
              { name: 'Gain',     range: '0–100%',       desc: 'Output amplitude for this note set. 0% = silent; 100% = full level.' },
              { name: 'Envelope', range: '0–100%',       desc: 'Attack and release shape of each triggered event. The attack and release ramps are offset — attack peaks at centre-CCW, release peaks at centre-CW.' },
              { name: 'Fade',     range: '−100%–+100%',  desc: 'Applies a volume fade across the repeats within a cycle. Negative = fade out; positive = fade in; centre = no fade.' },
            ]} />

            <div className="text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2 mt-4">Position</div>
            <ParamTable rows={[
              { name: 'Position', range: '0–100%',       desc: 'The start point for the sample slice within the recording. 0% = beginning of the recording; 100% = end.' },
              { name: 'Stride',   range: '−100%–+100%',  desc: 'In STRIDE mode: the rate at which the read-position advances with each note. Centre = no advancement; positive = forward; negative = reverse.' },
            ]} />

            <div className="text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2 mt-4">Other</div>
            <ParamTable rows={[
              { name: 'Stride Reset', range: 'button',  desc: 'Sends CC 64/65/66 (value 0) to reset the stride accumulator on the pedal. Use this to snap back to the base position after stride has drifted.' },
            ]} />
          </Sub>

          {/* Global parameters */}
          <Sub title="Global Parameters">

            <div className="text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2">Transport</div>
            <ParamTable rows={[
              { name: '● REC',   range: 'CC 60', desc: 'Sends CC 60 value 127 to start recording, or value 0 to stop. Mirrors the left footswitch.' },
              { name: '▶ PLAY',  range: 'CC 61', desc: 'Sends CC 61 value 127 to start playback, or value 0 to pause. Mirrors the right footswitch.' },
            ]} />

            <div className="text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2 mt-4">Tempo</div>
            <P>
              The 856's tempo is set independently of the recording length in FREE mode. In R=B and
              AREC modes the recording itself defines the period, but tempo CCs can still nudge it.
            </P>
            <ParamTable rows={[
              { name: 'Coarse',  range: '0–100% → 11–60 BPM', desc: 'Sets the primary tempo. 0% = 11 BPM; 100% = 60 BPM. This is the dominant tempo control (CC 54).' },
              { name: 'Fine',    range: '−100%–+100% → ±10 BPM', desc: 'Adds a ±10 BPM offset to the coarse tempo for micro-adjustments (CC 55).' },
              { name: 'Scale',   range: '−100%–+100%',  desc: 'Scales the tempo — equivalent to turning the delta knob in N1/QUANT mode (CC 56).' },
              { name: 'Nudge −', range: 'CC 57 = 0',    desc: 'Sends a single downward tempo nudge. Useful for re-synchronising to an external source.' },
              { name: 'Nudge +', range: 'CC 57 = 127',  desc: 'Sends a single upward tempo nudge.' },
            ]} />

            <div className="text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2 mt-4">Recording Mode</div>
            <ParamTable rows={[
              { name: 'FREE',  range: 'CC 62 = 0', desc: 'Recording does not affect tempo.' },
              { name: 'R=B',   range: 'CC 62 = 1', desc: 'Recording length sets the tempo.' },
              { name: 'AREC',  range: 'CC 62 = 2', desc: 'Auto-repeated recording for overdubbing.' },
            ]} />

            <div className="text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2 mt-4">Feedback (FBK)</div>
            <ParamTable rows={[
              { name: 'Off',  range: 'CC 63 = 0', desc: 'No feedback. Each new recording replaces the previous one.' },
              { name: 'N1',   range: 'CC 63 = 1', desc: 'Feedback on N1 only. The N1 playback is fed back into the input during recording.' },
              { name: 'All',  range: 'CC 63 = 2', desc: 'Feedback on all note sets. Use with care — this can build quickly into noise.' },
            ]} />

            <div className="text-[10px] font-mono text-black/45 uppercase tracking-widest mb-2 mt-4">Presets</div>
            <P>
              The 856 stores three parameter snapshots (PRE1, PRE2, PRE3). Store saves the current
              state; Recall restores it. Corresponds to the physical STR-RCL switch.
            </P>
            <ParamTable rows={[
              { name: 'PRE1 Store',   range: 'CC 58 = 0', desc: 'Save current parameters to preset slot 1.' },
              { name: 'PRE1 Recall',  range: 'CC 59 = 0', desc: 'Restore parameters from preset slot 1.' },
              { name: 'PRE2 Store',   range: 'CC 58 = 1', desc: 'Save to preset slot 2.' },
              { name: 'PRE2 Recall',  range: 'CC 59 = 1', desc: 'Restore from preset slot 2.' },
              { name: 'PRE3 Store',   range: 'CC 58 = 2', desc: 'Save to preset slot 3.' },
              { name: 'PRE3 Recall',  range: 'CC 59 = 2', desc: 'Restore from preset slot 3.' },
            ]} />
          </Sub>

        </Section>
      </div>
    </div>
  );
}
