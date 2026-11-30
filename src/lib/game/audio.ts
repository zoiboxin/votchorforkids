/** Lightweight WebAudio SFX — all synthesized, zero assets, zero latency.
 *
 *  Loading model (why nothing is fetched): every sound is generated on the fly,
 *  so "loading" is just getting the AudioContext running. Browsers keep it
 *  suspended until a user gesture, so the module installs ONE set of gesture
 *  listeners (pointer / key / touch) that unlock + resume it — on every page
 *  (lobby, landing, match), not only the landing screen. A shared noise buffer
 *  is built once, a compressor protects against clipping when many sounds
 *  stack, and a voice cap keeps a crowd of zombies from choking the mixer. */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let muted = false;
let sfxVol = 0.8;   // 0..1 user setting (SFX)
let musicVol = 0.7; // 0..1 user setting (music)
const MASTER_GAIN = 0.32;
const MAX_VOICES = 36;
let voices = 0;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : MASTER_GAIN;
      // soft limiter — stacked hits (claws + zombies + engine) never clip
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 6;
      comp.attack.value = 0.004; comp.release.value = 0.2;
      master.connect(comp).connect(ctx.destination);
      // one shared 4 s white-noise buffer (was: a fresh buffer allocated per hit)
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { return null; }
  }
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  return ctx;
}

/** Unlock/resume the context — safe to call any time, from any gesture. */
export function unlockAudio() { void ac(); }
export const primeAudio = unlockAudio;

if (typeof window !== "undefined") {
  const gestures = ["pointerdown", "keydown", "touchstart", "mousedown"] as const;
  const onGesture = () => {
    const c = ac();
    // keep listening until the context is really running (some browsers need >1 gesture)
    if (c && c.state === "running") gestures.forEach((g) => window.removeEventListener(g, onGesture, true));
  };
  gestures.forEach((g) => window.addEventListener(g, onGesture, { capture: true, passive: true }));
  // tab switched away and back / phone call ended → the browser may re-suspend us
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && ctx && ctx.state !== "running") void ctx.resume().catch(() => {});
  });
}

export function setMuted(m: boolean) {
  muted = m;
  if (master) master.gain.value = m ? 0 : MASTER_GAIN;
}
export const isMuted = () => muted;
/** Apply the two user volume sliders (0..1 each). */
export function setVolumes(sfx01: number, music01: number) {
  sfxVol = Math.max(0, Math.min(1, sfx01));
  musicVol = Math.max(0, Math.min(1, music01));
}

interface VoiceOpts {
  delay?: number; isMusic?: boolean;
  attack?: number;               // seconds (default 12 ms; pads use longer)
  lp?: number;                   // low-pass cutoff — softens harsh saw/square timbres
}

function voice(freq: number, dur: number, type: OscillatorType, vol: number, slideTo: number | undefined, o: VoiceOpts) {
  const c = ac();
  if (!c || !master || muted || voices >= MAX_VOICES) return;
  const isMusic = !!o.isMusic;
  // 🎲 SFX variation (audio-design: kill the "machine gun" repeat) — every sound
  // EFFECT is detuned ±3% per hit so rapid-fire repeats (claws, zombies, pickups)
  // never buzz identically. Music tones stay pinned to their pitch grid.
  const det = isMusic ? 1 : 1 + (Math.random() - 0.5) * 0.06;
  const v = vol * (isMusic ? musicVol : sfxVol) * 2.2; // scale 0..1 sliders into tone range
  if (v <= 0.001) return;
  const t0 = c.currentTime + (o.delay ?? 0);
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq * det, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo * det), t0 + dur);
  const atk = Math.min(o.attack ?? 0.012, dur * 0.6);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(v, t0 + atk);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  let out: AudioNode = osc;
  if (o.lp) {
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.lp;
    osc.connect(f); out = f;
  }
  out.connect(g).connect(master);
  voices++;
  osc.onended = () => { voices--; };
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function tone(freq: number, dur: number, type: OscillatorType, vol = 0.5, slideTo?: number, delay = 0, isMusic = false) {
  voice(freq, dur, type, vol, slideTo, { delay, isMusic });
}

type NoiseKind = "highpass" | "lowpass" | "bandpass";
/** Filtered noise burst. `hp` is the cutoff/centre in Hz; `kind` picks the filter
 *  (default high-pass — the old behaviour); `q` sharpens band-passes. */
function noise(dur: number, vol = 0.25, hp = 400, delay = 0, isMusic = false, kind: NoiseKind = "highpass", q = 0.7, slideTo?: number) {
  const c = ac();
  if (!c || !master || !noiseBuf || muted || voices >= MAX_VOICES) return;
  const v = vol * (isMusic ? musicVol : sfxVol) * 2.2;
  if (v <= 0.001) return;
  const t0 = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = kind; f.Q.value = q;
  f.frequency.setValueAtTime(hp, t0);
  if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(v, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur); // smooth decay (the old linear fade clicked)
  src.connect(f).connect(g).connect(master);
  voices++;
  src.onended = () => { voices--; };
  src.start(t0, Math.random() * 2, dur + 0.02);
}

/* ------- continuous loops (car engine, aircraft) -------
 * A loop is owned by the caller's per-frame setter. If the setter stops being
 * called (paused, match over, left the car) the loop fades out by itself. */
interface Loop {
  nodes: AudioScheduledSourceNode[]; gain: GainNode; last: number;
  set: (a: number, b: number) => void;
}
const loops: Record<string, Loop | undefined> = {};
let loopTimer: ReturnType<typeof setInterval> | null = null;

function loopWatchdog() {
  const now = performance.now();
  for (const k of Object.keys(loops)) {
    const l = loops[k];
    if (!l) continue;
    if (now - l.last > 350 || muted || document.hidden) {
      const c = ctx;
      if (c) l.gain.gain.setTargetAtTime(0, c.currentTime, 0.08);
      if (now - l.last > 1500 || (c && l.gain.gain.value < 0.0005 && now - l.last > 600)) {
        l.nodes.forEach((n) => { try { n.stop(); } catch { /* already stopped */ } });
        delete loops[k];
      }
    }
  }
  if (Object.keys(loops).length === 0 && loopTimer) { clearInterval(loopTimer); loopTimer = null; }
}

function getLoop(key: string, build: (c: AudioContext, out: GainNode) => { nodes: AudioScheduledSourceNode[]; set: (a: number, b: number) => void }): Loop | null {
  const c = ac();
  if (!c || !master || muted) return null;
  let l = loops[key];
  if (!l) {
    const gain = c.createGain();
    gain.gain.value = 0;
    gain.connect(master);
    const b = build(c, gain);
    l = { nodes: b.nodes, gain, last: performance.now(), set: b.set };
    loops[key] = l;
    if (!loopTimer) loopTimer = setInterval(loopWatchdog, 200);
  }
  l.last = performance.now();
  return l;
}

function loopGain(l: Loop, level: number) {
  if (!ctx) return;
  l.gain.gain.setTargetAtTime(Math.max(0, level) * sfxVol * 2.2, ctx.currentTime, 0.06);
}

/* ---------------- 🚗 per-vehicle engine voices ----------------
 * Every body style gets its own voice: a different fundamental, oscillator pair, filter,
 * "firing lumpiness" (a tremolo locked to the engine pitch: V8 burble, diesel clatter, tractor chug),
 * an optional whine (turbo / electric motor) and an optional rhythmic noise gate (tank tracks,
 * steam chuffs, a BMX freewheel). Gearboxes are simulated from road speed so the pitch climbs and drops
 * through the gears like a real car instead of sliding up one scale. */
interface EngineVoice {
  gears: number;                                   // 0 = single speed (electric / CVT / pedal)
  f: [number, number];                             // fundamental Hz: idle, + added at full revs
  osc: [OscillatorType, OscillatorType, number];   // wave A, wave B, B's pitch ratio vs A
  mix: [number, number];                           // level of A, B
  lp: [number, number, number, number];            // lowpass: base Hz, + per rev, + per throttle, Q
  noise: [number, number, number, number, number]; // band Hz, + per rev, gain, + per rev, + per throttle
  pulse: [number, number];                         // [divisor of f (tremolo = f / divisor Hz, 0 = smooth), depth 0..1]
  whine?: [number, number, number];                // [Hz idle, Hz full, gain]
  tick?: [number, number, number];                 // [Hz idle, Hz full, depth] rhythmic noise gate
  vol: number;
}
const EV: Record<string, EngineVoice> = {
  sedan:    { gears: 5, f: [40, 120], osc: ["sawtooth", "square", 0.5],   mix: [1, 0.8],  lp: [380, 900, 700, 1.2],   noise: [650, 1800, 0.012, 0.05, 0.03],  pulse: [0, 0],  vol: 0.1 },
  hatch:    { gears: 5, f: [52, 135], osc: ["sawtooth", "square", 1.012], mix: [1, 0.5],  lp: [520, 1200, 800, 1.4],  noise: [900, 2200, 0.015, 0.05, 0.03],  pulse: [3, 0.22], vol: 0.095 },
  van:      { gears: 5, f: [34, 88],  osc: ["sawtooth", "square", 0.5],   mix: [1, 0.9],  lp: [300, 650, 500, 1.1],   noise: [800, 1400, 0.02, 0.05, 0.04],   pulse: [4, 0.3], vol: 0.11 },
  pickup:   { gears: 6, f: [34, 95],  osc: ["sawtooth", "sawtooth", 0.5], mix: [1, 0.9],  lp: [320, 800, 800, 1.2],   noise: [550, 1400, 0.02, 0.05, 0.04],   pulse: [3, 0.2], vol: 0.11 },
  pickupgt: { gears: 6, f: [32, 112], osc: ["sawtooth", "sawtooth", 0.5], mix: [1, 1],    lp: [420, 1100, 900, 1.3],  noise: [700, 1800, 0.02, 0.06, 0.05],   pulse: [4, 0.3], vol: 0.115 },
  oldpickup:{ gears: 4, f: [30, 80],  osc: ["sawtooth", "square", 0.5],   mix: [1, 0.9],  lp: [260, 600, 500, 1.0],   noise: [500, 1100, 0.03, 0.06, 0.05],   pulse: [5, 0.38], vol: 0.11 },
  bus:      { gears: 6, f: [30, 66],  osc: ["sawtooth", "square", 0.5],   mix: [1, 1],    lp: [230, 520, 420, 1.0],   noise: [400, 900, 0.03, 0.05, 0.04],    pulse: [2, 0.45], vol: 0.12 },
  jeep:     { gears: 5, f: [31, 96],  osc: ["sawtooth", "square", 0.5],   mix: [1, 0.8],  lp: [330, 820, 700, 1.6],   noise: [1100, 2000, 0.035, 0.07, 0.05], pulse: [4, 0.3], vol: 0.105 },
  muscle:   { gears: 4, f: [30, 100], osc: ["sawtooth", "sawtooth", 0.5], mix: [1, 1],    lp: [340, 950, 900, 1.3],   noise: [500, 1300, 0.02, 0.07, 0.06],   pulse: [7, 0.5], vol: 0.13 },
  sporty:   { gears: 5, f: [44, 125], osc: ["sawtooth", "square", 0.5],   mix: [1, 0.7],  lp: [460, 1100, 800, 1.2],  noise: [800, 2000, 0.012, 0.05, 0.03],  pulse: [0, 0],  vol: 0.1 },
  coupe:    { gears: 6, f: [55, 150], osc: ["sawtooth", "square", 2],     mix: [1, 0.35], lp: [620, 1500, 900, 1.3],  noise: [1100, 2600, 0.012, 0.05, 0.03], pulse: [0, 0],  vol: 0.1 },
  gt3:      { gears: 6, f: [68, 178], osc: ["sawtooth", "square", 2],     mix: [1, 0.45], lp: [800, 2100, 1000, 1.5], noise: [1500, 3200, 0.015, 0.06, 0.04], pulse: [0, 0],  whine: [600, 1700, 0.012], vol: 0.1 },
  cab:      { gears: 5, f: [34, 95],  osc: ["sawtooth", "square", 0.5],   mix: [1, 0.9],  lp: [300, 720, 500, 1.1],   noise: [800, 1500, 0.025, 0.05, 0.04],  pulse: [4, 0.28], vol: 0.1 },
  hearse:   { gears: 4, f: [28, 78],  osc: ["sawtooth", "sawtooth", 0.5], mix: [1, 1],    lp: [210, 500, 420, 1.0],   noise: [300, 800, 0.02, 0.04, 0.03],    pulse: [6, 0.36], vol: 0.12 },
  limo:     { gears: 5, f: [32, 82],  osc: ["sawtooth", "sine", 0.5],     mix: [0.8, 1],  lp: [260, 600, 500, 0.9],   noise: [500, 1000, 0.008, 0.03, 0.02],  pulse: [0, 0],  vol: 0.09 },
  bike:     { gears: 5, f: [62, 150], osc: ["sawtooth", "square", 0.5],   mix: [1, 0.6],  lp: [700, 1700, 900, 1.3],  noise: [1400, 3000, 0.015, 0.07, 0.05], pulse: [2, 0.5], vol: 0.1 },
  sidecar:  { gears: 4, f: [48, 115], osc: ["sawtooth", "square", 0.5],   mix: [1, 0.8],  lp: [520, 1200, 800, 1.2],  noise: [1000, 2200, 0.02, 0.06, 0.05],  pulse: [2, 0.55], vol: 0.1 },
  moped:    { gears: 0, f: [95, 260], osc: ["square", "sawtooth", 1.01],  mix: [1, 0.7],  lp: [1300, 2500, 1200, 1.0], noise: [2500, 4500, 0.02, 0.05, 0.03], pulse: [0, 0], vol: 0.07 },
  tuk:      { gears: 0, f: [70, 190], osc: ["square", "sawtooth", 1.015], mix: [1, 0.6],  lp: [900, 1800, 900, 1.2],  noise: [1800, 3200, 0.03, 0.06, 0.04],  pulse: [2, 0.4], vol: 0.085 },
  escooter: { gears: 0, f: [150, 520], osc: ["sine", "triangle", 2],     mix: [0.6, 0.3], lp: [3000, 0, 0, 0.7],     noise: [3500, 0, 0.004, 0.02, 0],       pulse: [0, 0],  vol: 0.05 },
  shuttle:  { gears: 0, f: [26, 60],  osc: ["sawtooth", "sine", 0.5],     mix: [1, 1],    lp: [260, 500, 400, 1.0],   noise: [600, 1200, 0.012, 0.03, 0.02],  pulse: [0, 0],  whine: [260, 820, 0.03], vol: 0.1 },
  tractor:  { gears: 2, f: [28, 46],  osc: ["sawtooth", "square", 0.5],   mix: [1, 1],    lp: [190, 300, 260, 1.0],   noise: [300, 700, 0.03, 0.04, 0.05],    pulse: [2.5, 0.65], vol: 0.12 },
  semi:     { gears: 8, f: [28, 64],  osc: ["sawtooth", "square", 0.5],   mix: [1, 1],    lp: [220, 480, 450, 1.0],   noise: [350, 900, 0.03, 0.05, 0.05],    pulse: [3, 0.3], whine: [800, 2300, 0.02], vol: 0.13 },
  tank:     { gears: 2, f: [24, 40],  osc: ["sawtooth", "square", 0.5],   mix: [1, 1],    lp: [150, 250, 250, 1.0],   noise: [250, 500, 0.05, 0.05, 0.05],    pulse: [3, 0.5], tick: [4, 13, 0.6], vol: 0.14 },
  steam:    { gears: 0, f: [34, 48],  osc: ["sine", "triangle", 0.5],     mix: [1, 0.8],  lp: [180, 200, 150, 0.8],   noise: [2200, 3500, 0.05, 0.06, 0.03],  pulse: [0, 0],  tick: [3.5, 11, 0.9], vol: 0.1 },
  bmx:      { gears: 0, f: [60, 60],  osc: ["sine", "sine", 1],          mix: [0, 0],    lp: [1500, 0, 0, 0.7],      noise: [1800, 2500, 0.03, 0.14, 0],   pulse: [0, 0],  tick: [5, 26, 0.9], vol: 0.24 },
  kick:     { gears: 0, f: [60, 60],  osc: ["sine", "sine", 1],          mix: [0, 0],    lp: [1500, 0, 0, 0.7],      noise: [700, 1800, 0.02, 0.2, 0],     pulse: [0, 0],  vol: 0.2 },
};
/** game vehicle type (constants.ts VEHICLE_LABELS order) → engine voice */
const VEHICLE_VOICE: readonly string[] = [
  "sedan", "hatch", "van", "pickup", "bus", "jeep", "muscle", "sporty", "sedan", "coupe", "cab", "hearse",
  "sporty", "limo", "gt3", "bike", "pickup", "hatch", "tractor", "tuk", "pickupgt", "semi",
  "escooter", "shuttle", "bmx", "kick", "oldpickup", "jeep", "sidecar", "tank", "steam", "moped",
];
/** [pitch, brightness] nudges — bodies that share a voice family still get their own character */
const TUNE: Record<number, [number, number]> = {
  8: [0.9, 0.85],   // station wagon — a touch deeper and softer than the sedan
  17: [1.14, 1.12], // follow-me car — small, eager
  16: [0.93, 0.9],  // ranger pickup — heavier
  27: [1.1, 1.2],   // scout jeep — raspier
  12: [1.08, 1.18], // jackpot convertible — brighter than the plain convertible
  26: [0.94, 0.85], // marigold pickup — old and tired
  20: [1.06, 1.15], // pickup GT
  10: [1.03, 1.0],  // cab
  23: [1.0, 0.9],
};
const voiceOf = (type: number): string => VEHICLE_VOICE[((type % VEHICLE_VOICE.length) + VEHICLE_VOICE.length) % VEHICLE_VOICE.length] ?? "sedan";
/** engine revs 0..1 from road speed: a virtual gearbox, so revs climb, drop at each shift and climb again */
function revsFor(v: EngineVoice, speed01: number, thr: number): number {
  const sp = Math.max(0, Math.min(1, speed01));
  let r: number;
  if (v.gears <= 0) r = 0.1 + 0.9 * sp;
  else {
    const pos = sp * v.gears;
    const g = Math.min(v.gears - 1, Math.floor(pos));
    const within = pos - g;
    r = g === 0 ? 0.04 + 0.96 * within : 0.34 + 0.66 * within;
  }
  return Math.max(0, Math.min(1, r + thr * 0.1 * (1 - r)));
}
/** 🚗 Drive the engine loop for the vehicle you are in. Call every frame while behind the wheel.
 *  speed01 0..1 (of top speed), throttle 0..1 (pedal), type = game vehicle type (each family has its own voice). */
export function setEngineLoop(speed01: number, throttle01: number, type = 0) {
  const vid = voiceOf(type);
  const v = EV[vid] ?? EV.sedan;
  const [tp, tb] = TUNE[type] ?? [1, 1];
  const l = getLoop("car:" + type, (c, out) => {
    const a = c.createOscillator(); a.type = v.osc[0];
    const b = c.createOscillator(); b.type = v.osc[1];
    const ga = c.createGain(); ga.gain.value = v.mix[0];
    const gb = c.createGain(); gb.gain.value = v.mix[1];
    const body = c.createGain(); body.gain.value = 1 - v.pulse[1] * 0.5;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = v.lp[0]; lp.Q.value = v.lp[3];
    a.connect(ga).connect(body); b.connect(gb).connect(body); body.connect(lp).connect(out);
    const nodes: AudioScheduledSourceNode[] = [a, b];
    // 🔥 firing lumpiness — amplitude wobble locked to the pitch (V8 burble, diesel clatter, tractor chug)
    let lfo: OscillatorNode | null = null;
    if (v.pulse[0] > 0 && v.pulse[1] > 0) {
      lfo = c.createOscillator(); lfo.type = "sine"; lfo.frequency.value = v.f[0] / v.pulse[0];
      const lg = c.createGain(); lg.gain.value = v.pulse[1] * 0.5;
      lfo.connect(lg).connect(body.gain);
      nodes.push(lfo);
    }
    // 🌬 intake / road noise bed (optionally gated: freewheel ticks, steam chuffs, tank tracks)
    const n = c.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const nf = c.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = v.noise[0]; nf.Q.value = 0.8;
    const ng = c.createGain(); ng.gain.value = v.noise[2];
    n.connect(nf).connect(ng);
    nodes.push(n);
    let gate: OscillatorNode | null = null;
    if (v.tick) {
      const tg = c.createGain(); tg.gain.value = 1 - v.tick[2] * 0.5;
      gate = c.createOscillator(); gate.type = "square"; gate.frequency.value = v.tick[0];
      const gg = c.createGain(); gg.gain.value = v.tick[2] * 0.5;
      gate.connect(gg).connect(tg.gain);
      ng.connect(tg).connect(out);
      nodes.push(gate);
    } else ng.connect(out);
    // 🔔 turbo / electric-motor whine
    let wh: OscillatorNode | null = null, wg: GainNode | null = null;
    if (v.whine) {
      wh = c.createOscillator(); wh.type = "sine"; wh.frequency.value = v.whine[0];
      wg = c.createGain(); wg.gain.value = 0;
      wh.connect(wg).connect(out);
      nodes.push(wh);
    }
    nodes.forEach((x) => x.start());
    return {
      nodes,
      set: (rpm, thr) => {
        const t = c.currentTime;
        const f0 = (v.f[0] + rpm * v.f[1]) * tp;
        a.frequency.setTargetAtTime(f0, t, 0.05);
        b.frequency.setTargetAtTime(f0 * v.osc[2], t, 0.05);
        lp.frequency.setTargetAtTime((v.lp[0] + rpm * v.lp[1] + thr * v.lp[2]) * tb, t, 0.06);
        nf.frequency.setTargetAtTime(v.noise[0] + rpm * v.noise[1], t, 0.08);
        ng.gain.setTargetAtTime(v.noise[2] + rpm * v.noise[3] + thr * v.noise[4], t, 0.08);
        if (lfo) lfo.frequency.setTargetAtTime(Math.max(1.5, f0 / v.pulse[0]), t, 0.06);
        if (gate && v.tick) gate.frequency.setTargetAtTime(v.tick[0] + rpm * (v.tick[1] - v.tick[0]), t, 0.1);
        if (wh && wg && v.whine) {
          wh.frequency.setTargetAtTime(v.whine[0] + rpm * (v.whine[1] - v.whine[0]), t, 0.06);
          wg.gain.setTargetAtTime(v.whine[2] * (0.25 + rpm * 0.75) * (0.4 + thr * 0.6), t, 0.08);
        }
      },
    };
  });
  if (!l) return;
  const thr = Math.max(0, Math.min(1, throttle01));
  const rpm = revsFor(v, speed01, thr);
  l.set(rpm, thr);
  loopGain(l, v.vol * (0.7 + thr * 0.4 + rpm * 0.5));
}
/** Noise-bed loop factory: band-passed noise (+ optional fabric flutter AM). */
function noiseLoop(key: string, centre: number, q: number, flutterHz: number) {
  return getLoop(key, (c, out) => {
    const n = c.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = centre; bp.Q.value = q;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = centre * 3;
    const body = c.createGain(); body.gain.value = 0.8;
    const am = c.createOscillator(); am.frequency.value = flutterHz;
    const amg = c.createGain(); amg.gain.value = flutterHz > 0 ? 0.3 : 0;
    am.connect(amg).connect(body.gain);
    n.connect(bp).connect(lp).connect(body).connect(out);
    n.start(); am.start();
    return {
      nodes: [n, am],
      set: (a, b) => {
        const t = c.currentTime;
        bp.frequency.setTargetAtTime(centre * (0.7 + a * 0.9), t, 0.12);
        lp.frequency.setTargetAtTime(centre * (1.6 + a * 3), t, 0.12);
        am.frequency.setTargetAtTime(flutterHz * (0.7 + a * 0.8 + b * 0.3), t, 0.2);
      },
    };
  });
}

/** ✈🪂 THE DROP soundscape — call every frame during deployment.
 *  ship: inside the hold — four droning turboprops (beating low saws + blade
 *  flutter) and the airframe's wind roar. fall: the freefall slipstream rises
 *  with speed (speed01 = |vy| / terminal) and the suit flaps. chute: a softer
 *  breeze with the canopy luffing overhead. null: everything fades out. */
export function setDropAudio(phase: "ship" | "fall" | "chute" | null, speed01 = 0) {
  if (phase === "ship") {
    const l = getLoop("cabin", (c, out) => {
      const o1 = c.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 52;
      const o2 = c.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = 54.5;  // beating engine pair
      const o3 = c.createOscillator(); o3.type = "triangle"; o3.frequency.value = 104;
      const am = c.createOscillator(); am.frequency.value = 31;                          // blade-pass throb
      const amg = c.createGain(); amg.gain.value = 0.22;
      const body = c.createGain(); body.gain.value = 0.55;
      am.connect(amg).connect(body.gain);
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 340; lp.Q.value = 0.9;
      const n = c.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
      const nf = c.createBiquadFilter(); nf.type = "lowpass"; nf.frequency.value = 520;
      const ng = c.createGain(); ng.gain.value = 0.32;
      o1.connect(body); o2.connect(body); o3.connect(body); body.connect(lp).connect(out);
      n.connect(nf).connect(ng).connect(out);
      [o1, o2, o3, am, n].forEach((x) => x.start());
      return { nodes: [o1, o2, o3, am, n], set: () => {} };
    });
    if (l) loopGain(l, 0.2);
    return;
  }
  if (phase === "fall") {
    const l = noiseLoop("wind", 650, 0.6, 14);
    if (l) { l.set(speed01, 0); loopGain(l, 0.08 + speed01 * 0.24); }
    return;
  }
  if (phase === "chute") {
    const l = noiseLoop("wind", 650, 0.6, 14);
    if (l) { l.set(0.15, 0); loopGain(l, 0.06); }
    const f = noiseLoop("canopy", 260, 1.4, 4.5);  // slow canopy luffing
    if (f) { f.set(0.3, 0); loopGain(f, 0.07); }
  }
  // null → the loops simply stop being fed and the watchdog fades them out
}

/** ✈ Aircraft overhead loop. proximity01 = 0 (far / none) … 1 (right above you). */
export function setPlaneLoop(proximity01: number, prop = true) {
  const p = Math.max(0, Math.min(1, proximity01));
  if (p <= 0.01 && !loops["plane"]) return;
  const l = getLoop("plane", (c, out) => {
    const o1 = c.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = prop ? 86 : 70;
    const o2 = c.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = prop ? 91 : 74; // beating pair = prop drone
    const am = c.createOscillator(); am.frequency.value = prop ? 24 : 9;                       // blade-pass flutter
    const amg = c.createGain(); amg.gain.value = 0.25;
    const body = c.createGain(); body.gain.value = 0.5;
    am.connect(amg).connect(body.gain);
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
    const n = c.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    const nf = c.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = 600; nf.Q.value = 0.5;
    const ng = c.createGain(); ng.gain.value = 0.05;
    o1.connect(body); o2.connect(body); body.connect(lp).connect(out);
    n.connect(nf).connect(ng).connect(out);
    o1.start(); o2.start(); am.start(); n.start();
    return {
      nodes: [o1, o2, am, n],
      set: (prox) => { lp.frequency.setTargetAtTime(260 + prox * 700, c.currentTime, 0.2); nf.frequency.setTargetAtTime(400 + prox * 900, c.currentTime, 0.2); },
    };
  });
  if (!l) return;
  l.set(p, 0);
  loopGain(l, p * p * 0.22); // quadratic: distant planes are a murmur, overhead is a roar
}

export const sfx = {
  pickup: () => { tone(660, 0.09, "triangle", 0.4); tone(880, 0.12, "triangle", 0.35, undefined, 0.06); },
  // 🍎 crunchy bite + two chews (fruit / snacks)
  eat: () => {
    noise(0.05, 0.3, 2200, 0, false, "bandpass", 1.2); tone(210, 0.05, "square", 0.16, 120);
    noise(0.04, 0.2, 1500, 0.11, false, "bandpass", 1.2); noise(0.04, 0.18, 1300, 0.19, false, "bandpass", 1.2);
    tone(330, 0.07, "triangle", 0.12, 260, 0.1);
  },
  // 🥤 three glugs — a bubbling low "glug-glug-glug" then a refreshed "ahh"
  drink: () => {
    [0, 0.13, 0.27].forEach((d, i) => { tone(250 + i * 30, 0.1, "sine", 0.26, 520 + i * 40, d); noise(0.08, 0.07, 1800, d, false, "bandpass", 2); });
    tone(520, 0.3, "sine", 0.1, 400, 0.45);
  },
  // 💊 first-aid / medicine — soft rising sparkle with a warm base
  heal: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.22, "sine", 0.26, f * 1.01, i * 0.07)); tone(262, 0.4, "triangle", 0.14, undefined, 0); },
  // 🪙 cash / loot — two bright metallic pings
  coin: () => { tone(1568, 0.07, "square", 0.14); tone(2093, 0.28, "sine", 0.3, 2080, 0.06); noise(0.04, 0.08, 6000, 0.06); },
  // 🧰 tool / weapon grabbed — hollow wooden clack + metal rattle
  grab: () => { tone(160, 0.07, "triangle", 0.34, 110); noise(0.07, 0.2, 1800, 0.02, false, "bandpass", 2); tone(740, 0.1, "triangle", 0.14, undefined, 0.07); },
  // 🏆 gem/power stored — rising whoosh + sparkle (kept after the old arpeggio)
  powerUp: () => { noise(0.35, 0.12, 400, 0, false, "bandpass", 1, 3200); [784, 1175, 1568, 2349].forEach((f, i) => tone(f, 0.18, "triangle", 0.26, undefined, 0.12 + i * 0.05)); },
  // ⚡ Sonic Dash — fast zip up
  zip: () => { tone(300, 0.25, "sawtooth", 0.2, 1800); noise(0.22, 0.14, 800, 0, false, "bandpass", 1.5, 4000); },
  // 🦘 kangaroo spring — cartoon boing
  boing: () => { tone(180, 0.35, "sine", 0.36, 620); tone(360, 0.3, "triangle", 0.12, 940, 0.02); },
  // 🧲 magnet on — low hum swelling upward
  magnet: () => { tone(110, 0.5, "sawtooth", 0.18, 330, 0, false); tone(220, 0.45, "sine", 0.18, 660, 0.05); },
  /* 🏃 footsteps by SURFACE. Walking = a slower heel-then-toe roll, softer;
   * running = one quick, harder strike with more high end.
   *  • snow  — compressed crystals: a granular "crunch" (6-9 micro-bursts of
   *            band-passed noise spread over the footfall) over a dull thud
   *  • ice   — a hard, glassy "tock" with a brief scrape (the sole skids a hair)
   *  • slush — a ploughed, wet road: a low squelchy smear + tiny wet ticks
   *  • dirt  — grass / earth scuff · hard — pavement / stone tick */
  step: (run = false, surface: "snow" | "ice" | "slush" | "dirt" | "hard" = "dirt") => {
    const v = run ? 1 : 0.72;
    if (surface === "snow") {
      tone(run ? 88 : 72, run ? 0.07 : 0.09, "sine", 0.17 * v, 50);              // body weight landing
      const grains = run ? 6 : 9, span = run ? 0.07 : 0.15;
      for (let i = 0; i < grains; i++) {
        const t = (i / grains) * span + Math.random() * 0.012;
        const f = 1300 + Math.random() * 1500 + (run ? 500 : 0);
        noise(0.012 + Math.random() * 0.016, (0.05 + Math.random() * 0.07) * v, f, t, false, "bandpass", 2.2);
      }
      noise(span + 0.05, 0.035 * v, 3400, 0.01, false, "highpass");              // the airy crystal hiss
      return;
    }
    if (surface === "ice") {
      tone(1650 + Math.random() * 500, 0.018, "triangle", 0.1 * v, 900);          // glassy click
      noise(0.02, 0.12 * v, 3600, 0, false, "highpass");
      tone(105, 0.05, "sine", 0.12 * v, 70);                                      // hollow knock of the sheet
      noise(run ? 0.14 : 0.09, 0.035 * v, 2600, 0.02, false, "bandpass", 5, run ? 1500 : 1900); // sole skid
      return;
    }
    if (surface === "slush") {
      noise(run ? 0.08 : 0.11, 0.13 * v, 750, 0, false, "lowpass", 1.4, 380);    // wet smear
      tone(85, 0.06, "sine", 0.12 * v, 55);
      for (let i = 0; i < 3; i++) tone(900 + Math.random() * 700, 0.015, "sine", 0.035 * v, 500, 0.03 + i * 0.025);
      return;
    }
    tone(run ? 95 : 80, 0.07, "sine", 0.18 * v, 55);
    if (surface === "dirt") noise(0.07, 0.07 * v, 900, 0, false, "bandpass", 0.9);
    else { noise(0.04, 0.09 * v, 2400, 0, false, "bandpass", 1.5); tone(240, 0.03, "square", 0.05 * v, 150); }
  },
  // 🚪 dropship ramp — the door opens and the slipstream punches in
  jumpOut: () => {
    noise(0.9, 0.3, 300, 0, false, "bandpass", 0.7, 2600);
    noise(0.5, 0.12, 4000, 0.05, false, "highpass");
    tone(120, 0.35, "sawtooth", 0.1, 60);
  },
  // 🧱 the wall on the move — a deep grinding rumble with a glassy shimmer on
  // top; `near` 0..1 = how close the sweeping wall is to you
  wallMove: (near = 1) => {
    const v = 0.4 + 0.6 * near;
    tone(46, 1.6, "sawtooth", 0.16 * v, 38, 0, false);
    tone(69, 1.4, "sine", 0.12 * v, 55, 0.1);
    noise(1.5, 0.08 * v, 160, 0, false, "lowpass", 0.8);
    [1568, 2093, 2637].forEach((f, i) => tone(f, 0.9, "sine", 0.025 * v, f * 0.97, 0.2 + i * 0.12));
  },
  // 🪂 canopy snaps open: a fabric CRACK, the harness jolt, then the panels luffing
  chute: () => {
    noise(0.05, 0.4, 1200, 0, false, "bandpass", 0.8);
    tone(70, 0.28, "sine", 0.4, 42, 0.02);
    for (let i = 0; i < 5; i++) noise(0.05, 0.12 * (1 - i / 6), 500 + i * 60, 0.09 + i * 0.07, false, "bandpass", 1.6);
  },
  // 😮💨 pant — fast breath when stamina is gone
  pant: () => { noise(0.22, 0.07, 1400, 0, false, "bandpass", 0.8, 700); noise(0.2, 0.06, 1200, 0.3, false, "bandpass", 0.8, 600); },
  // 🥊 punch / body blow — fleshy thud
  punch: () => { tone(130, 0.1, "sine", 0.4, 60); noise(0.07, 0.2, 500, 0, false, "lowpass", 0.7); noise(0.03, 0.12, 2800, 0.005, false, "highpass"); tone(78, 0.14, "sine", 0.3, 44, 0.01); }, // + knuckle snap + chest thump
  // 😣 player takes damage
  hurt: () => { tone(330, 0.16, "sawtooth", 0.24, 170, 0, false); tone(200, 0.2, "square", 0.12, 110, 0.05); noise(0.1, 0.14, 700); },
  // 🛞 tyre skid
  skid: () => noise(0.35, 0.1, 2400, 0, false, "bandpass", 3, 1800),
  // 💥 heavy car smash
  crash: () => { tone(90, 0.4, "sawtooth", 0.4, 40); noise(0.4, 0.3, 300); noise(0.2, 0.14, 4000, 0.02); tone(1500, 0.15, "square", 0.06, 500, 0.05); },
  // 🎬 UI: soft hover tick for menu cards
  hover: () => tone(1100, 0.03, "sine", 0.07),
  // 🟢 UI: confirm / purchase / claim — warm two-note
  confirm: () => { tone(660, 0.09, "triangle", 0.3); tone(990, 0.16, "triangle", 0.3, undefined, 0.07); },
  // 🔴 UI: error / not allowed
  deny: () => { tone(220, 0.12, "square", 0.22, 160); tone(165, 0.16, "square", 0.2, 120, 0.1); },

  deliver: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, "triangle", 0.4, undefined, i * 0.07)),
  jump: () => { tone(300, 0.18, "sine", 0.3, 620); noise(0.05, 0.06, 1500); },
  jump2: () => { tone(430, 0.16, "sine", 0.3, 900); tone(620, 0.1, "triangle", 0.18, 980, 0.05); }, // double-jump whoosh
  land: () => { noise(0.09, 0.16, 700, 0, false, "bandpass", 0.8); tone(70, 0.1, "sine", 0.22, 45); },
  /** 🥾💥 hard touchdown — k 0..1 scales the thud, gravel crunch and body-slam */
  landHard: (k = 0.5) => {
    tone(62, 0.18 + 0.2 * k, "sine", 0.35 + 0.35 * k, 32);
    noise(0.14 + 0.1 * k, 0.22 + 0.2 * k, 520, 0, false, "lowpass", 0.8);
    noise(0.08, 0.12 + 0.12 * k, 2600, 0.02, false, "bandpass", 1.2);
    if (k > 0.45) tone(110, 0.12, "square", 0.18 * k, 55, 0.04);
  },
  caught: () => { tone(392, 0.3, "sawtooth", 0.3, 180); tone(311, 0.4, "sawtooth", 0.25, 140, 0.15); },
  /** 🚗💥 vehicle impact, k 0..1: light thump → metal crunch → glass + boom. Replaces the flat bonk for real crashes. */
  carCrash: (k = 0.5) => {
    tone(150 - 70 * k, 0.12 + 0.2 * k, "square", 0.3 + 0.25 * k, 60);          // body thump
    noise(0.16 + 0.22 * k, 0.22 + 0.22 * k, 420, 0, false, "lowpass", 0.8);    // low rumble
    noise(0.1 + 0.12 * k, 0.12 + 0.16 * k, 1800, 0.01, false, "bandpass", 1.4); // metal crunch
    if (k > 0.35) tone(820, 0.1, "square", 0.07 * k, 240, 0.03);               // buckling panel
    if (k > 0.6) { [3200, 4100, 5200].forEach((f, i) => tone(f, 0.12, "sine", 0.05, f * 0.7, 0.05 + i * 0.045)); noise(0.3, 0.1, 5000, 0.06, false, "highpass"); } // glass
    if (k > 0.75) tone(48, 0.55, "sine", 0.55, 28, 0.02);                      // deep boom
  },
  /** 🚗⚡ metal dragging along a wall */
  grind: () => { noise(0.22, 0.1, 1500, 0, false, "bandpass", 2.4, 3200); tone(190, 0.18, "sawtooth", 0.05, 120); },
  bonk: () => { tone(196, 0.16, "square", 0.4, 98); tone(311, 0.1, "triangle", 0.22, undefined, 0.05); noise(0.06, 0.12, 700); }, // car clonk + dizzy wobble
  rescue: () => [659, 784, 988].forEach((f, i) => tone(f, 0.14, "sine", 0.4, undefined, i * 0.08)),
  // 🧟 zombie — random between a moan, a rattling gurgle and a hungry snarl
  zombie: () => {
    const r = Math.random();
    if (r < 0.4) { tone(130 + Math.random() * 40, 0.7, "sawtooth", 0.17, 80, 0, false); noise(0.5, 0.06, 300, 0.05, false, "bandpass", 1.5, 180); }                         // moan
    else if (r < 0.75) { tone(95, 0.5, "square", 0.1, 70); tone(110, 0.5, "sawtooth", 0.12, 75, 0.03); noise(0.45, 0.1, 500, 0, false, "bandpass", 4, 260); }                // gurgle
    else { tone(210, 0.28, "sawtooth", 0.17, 120); noise(0.3, 0.16, 800, 0, false, "bandpass", 2, 400); tone(160, 0.3, "square", 0.08, 90, 0.12); }                          // snarl
  },
  alert: () => tone(740, 0.1, "square", 0.22, 988),
  siren: () => { tone(620, 0.26, "square", 0.15, 900); tone(900, 0.26, "square", 0.15, 620, 0.26); tone(620, 0.3, "square", 0.12, 900, 0.52); },
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, "triangle", 0.42, undefined, i * 0.12)),
  lose: () => [400, 340, 280, 220].forEach((f, i) => tone(f, 0.28, "sawtooth", 0.25, undefined, i * 0.16)),
  click: () => tone(700, 0.05, "triangle", 0.25),
  star: () => tone(1200, 0.2, "sine", 0.3, 400),
  // rare super-power fanfare — sparkly ascending arpeggio
  power: () => { [523, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.14, "triangle", 0.38, undefined, i * 0.06)); noise(0.3, 0.07, 3500, 0.05, false, "highpass"); },
  // teleport poof — quick rising-then-vanishing whoosh
  blink: () => { tone(980, 0.14, "sine", 0.3, 240); noise(0.1, 0.16, 1400); },
  // animal morph — silly downward wobble (you now go "moo")
  morph: () => { tone(520, 0.22, "square", 0.22, 180); tone(300, 0.28, "sawtooth", 0.18, 140, 0.16); },
  // car engine start — a happy cartoon vroom-vroom
  engine: () => { tone(70, 0.55, "sawtooth", 0.34, 210); tone(105, 0.4, "square", 0.14, 260, 0.12); noise(0.3, 0.1, 320); },
  // friendly double-beep horn (press H while driving)
  horn: () => { tone(466, 0.16, "square", 0.26); tone(466, 0.2, "square", 0.22, undefined, 0.2); },
  /** 📯 each vehicle family has its own horn */
  hornFor: (type: number) => {
    const id = voiceOf(type);
    switch (id) {
      case "bus": case "shuttle": // deep two-note air horn
        tone(233, 0.45, "sawtooth", 0.3); tone(294, 0.45, "sawtooth", 0.24); noise(0.3, 0.05, 900, 0, false, "bandpass", 1); break;
      case "semi": // big truck blast
        tone(165, 0.7, "sawtooth", 0.34); tone(207, 0.7, "sawtooth", 0.28); tone(330, 0.7, "square", 0.08); break;
      case "tank": // a low war-horn
        tone(98, 0.8, "sawtooth", 0.36); tone(147, 0.8, "square", 0.16); break;
      case "tractor": case "tuk": // goofy honk-honk
        tone(330, 0.12, "square", 0.28, 280); tone(330, 0.16, "square", 0.26, 270, 0.17); break;
      case "bike": case "sidecar": // two sharp beeps
        tone(720, 0.1, "square", 0.22); tone(720, 0.12, "square", 0.2, undefined, 0.15); break;
      case "moped": case "escooter": // thin squeaky beep
        tone(980, 0.14, "square", 0.18, 900); tone(980, 0.1, "square", 0.16, 900, 0.17); break;
      case "bmx": case "kick": // a bicycle bell
        tone(2637, 0.5, "sine", 0.22); tone(3520, 0.4, "sine", 0.12, undefined, 0.01); break;
      case "steam": // steam whistle
        tone(520, 0.9, "sine", 0.26, 500); tone(780, 0.9, "sine", 0.14, 750); noise(0.9, 0.06, 4200, 0, false, "bandpass", 2); break;
      case "hearse": // slow solemn pair
        tone(311, 0.4, "square", 0.22); tone(233, 0.5, "square", 0.2, undefined, 0.3); break;
      case "muscle": case "gt3": case "coupe": case "pickupgt": // sporty dual-tone
        tone(554, 0.18, "square", 0.24); tone(415, 0.18, "square", 0.22); tone(554, 0.24, "square", 0.22, undefined, 0.24); tone(415, 0.24, "square", 0.2, undefined, 0.24); break;
      case "van": case "pickup": case "oldpickup": case "jeep": case "cab": // truck / cab honk
        tone(392, 0.2, "square", 0.26); tone(330, 0.2, "square", 0.22); tone(392, 0.24, "square", 0.22, undefined, 0.25); tone(330, 0.24, "square", 0.2, undefined, 0.25); break;
      default: // ordinary car
        tone(466, 0.16, "square", 0.26); tone(466, 0.2, "square", 0.22, undefined, 0.2);
    }
  },
  /** 🔑 turning the key / kicking the starter — the sound of THIS vehicle waking up */
  engineStart: (type: number) => {
    const id = voiceOf(type);
    switch (id) {
      case "bmx": case "kick": // pedal / kick: a chain tick and a push-off
        noise(0.06, 0.12, 2800); noise(0.06, 0.1, 2800, 0.09); break;
      case "escooter": // electric power-up
        tone(300, 0.35, "sine", 0.2, 900); tone(600, 0.3, "triangle", 0.1, 1500, 0.05); break;
      case "bike": case "sidecar": case "moped": case "tuk": // kick-start then a rev
        noise(0.08, 0.2, 700); tone(80, 0.1, "square", 0.22, 60, 0.06); tone(70, 0.5, "sawtooth", 0.26, 260, 0.15); tone(140, 0.35, "square", 0.1, 380, 0.2); break;
      case "tractor": case "steam": // chug chug
        [0, 0.16, 0.34, 0.56].forEach((d) => { tone(50, 0.12, "sawtooth", 0.26, 38, d); noise(0.1, 0.1, 300, d); }); break;
      case "tank": case "semi": case "bus": // heavy diesel turn-over
        [0, 0.14, 0.3].forEach((d) => { tone(45, 0.16, "sawtooth", 0.3, 32, d); noise(0.14, 0.14, 260, d); }); tone(38, 0.7, "sawtooth", 0.3, 90, 0.4); break;
      case "gt3": case "coupe": case "muscle": // snarling cold start
        tone(60, 0.18, "sawtooth", 0.3, 42); tone(90, 0.6, "sawtooth", 0.36, 360, 0.12); tone(180, 0.4, "square", 0.14, 520, 0.16); noise(0.35, 0.14, 500, 0.1); break;
      default: // ordinary key-turn: a short crank then settle
        tone(55, 0.12, "sawtooth", 0.24, 45); tone(55, 0.12, "sawtooth", 0.24, 45, 0.14); tone(70, 0.55, "sawtooth", 0.34, 210, 0.3); tone(105, 0.4, "square", 0.14, 260, 0.36); noise(0.3, 0.1, 320, 0.3);
    }
  },
  // little car-door clunk when hopping in/out
  door: () => { tone(180, 0.08, "square", 0.3, 120); noise(0.05, 0.12, 500); },

  /* ------- 7 Nights — horror set ------- */
  // axe bites wood
  /** 🌲 the trunk gives way — long splintering crack */
  treeCrack: () => { noise(0.35, 0.3, 1400, 0, false, "bandpass", 1.6, 3200); tone(240, 0.3, "sawtooth", 0.16, 90); [0, 0.07, 0.15].forEach((d) => noise(0.05, 0.28, 2200, d)); },
  /** 🌲💥 timber hits the ground, k 0..1 by proximity */
  treeThud: (k = 1) => { tone(58, 0.4, "sine", 0.55 * k + 0.1, 30); noise(0.35, 0.3 * k + 0.05, 380, 0, false, "lowpass", 0.8); noise(0.25, 0.14 * k, 1800, 0.05, false, "bandpass", 1.1); },
  chop: () => { tone(180, 0.07, "square", 0.4, 90); noise(0.06, 0.28, 900); },
  // hammer smashes stone
  smash: () => { tone(120, 0.09, "square", 0.45, 60); noise(0.09, 0.3, 500); tone(300, 0.05, "triangle", 0.2, undefined, 0.04); },
  // building hammering — two quick knocks
  build: () => { tone(220, 0.06, "square", 0.32, 140); noise(0.05, 0.2, 700); tone(220, 0.06, "square", 0.3, 140, 0.14); noise(0.05, 0.18, 700, 0.14); },
  // a weapon swings through air
  swing: () => noise(0.1, 0.14, 1300),
  // blade/claw connects
  stab: () => { tone(260, 0.08, "sawtooth", 0.34, 110); noise(0.07, 0.22, 800); tone(130, 0.09, "sine", 0.22, 70, 0.01); noise(0.14, 0.15, 900, 0.03, false, "bandpass", 2.2, 450); tone(88, 0.13, "sine", 0.3, 48, 0.02); }, // + wet squelch + body thump
  // long distant wolf howl at dusk
  howl: () => { tone(240, 0.9, "sine", 0.24, 400); tone(380, 0.8, "sine", 0.14, 240, 0.35); noise(0.7, 0.05, 300, 0.1); },
  // dissonant possession sting — the spirit picks its host
  possess: () => { tone(140, 0.7, "sawtooth", 0.22, 70); tone(147, 0.7, "sawtooth", 0.18, 66); tone(520, 0.5, "square", 0.1, 90, 0.1); },
  // a survivor's dying scream
  scream: () => { tone(880, 0.34, "sawtooth", 0.3, 420); tone(660, 0.4, "triangle", 0.2, 220, 0.12); },
  // double thump — heartbeat when the beast is near
  heart: () => { tone(58, 0.1, "sine", 0.5, 44); tone(52, 0.12, "sine", 0.42, 40, 0.16); },
  // low guttural beast growl
  groan: () => { tone(96, 0.6, "sawtooth", 0.2, 62); noise(0.5, 0.08, 220, 0.05); },
  // happy double woof — a stray says hello
  bark: () => { tone(300, 0.09, "sawtooth", 0.3, 165); noise(0.05, 0.1, 600); tone(265, 0.11, "sawtooth", 0.26, 150, 0.13); noise(0.06, 0.08, 520, 0.13); },
  // hurt-dog yelp — sharp, high, falling
  whine: () => { tone(760, 0.2, "sine", 0.28, 360); tone(1020, 0.13, "triangle", 0.12, 540, 0.05); },
  // 🧟 zombie hound — low snarling rumble with a wet rasp
  zdog: () => { tone(88, 0.7, "sawtooth", 0.24, 56); tone(126, 0.5, "square", 0.09, 72, 0.1); noise(0.55, 0.11, 240, 0.08); },
  // dawn bell — relief
  bell: () => { tone(660, 0.7, "sine", 0.3, 659); tone(990, 0.5, "sine", 0.12, undefined, 0.02); },
  // 🔔 chat notification — bright two-note desk-bell "ding!" for incoming messages
  ding: () => { tone(1244, 0.14, "sine", 0.32); tone(1864, 0.22, "sine", 0.22, undefined, 0.08); },
  /* ------- 🌲 deep-jungle night — the scary set ------- */
  // owl — the classic two-note "hoo-HOO" drifting through the trees
  owl: () => { tone(486, 0.28, "sine", 0.16, 442); tone(418, 0.5, "sine", 0.18, 396, 0.34); noise(0.5, 0.014, 900, 0.3); },
  // distant big-cat growl — a low rolling rumble that makes you stop walking
  growl: () => { tone(82, 1.1, "sawtooth", 0.17, 58); tone(110, 0.9, "square", 0.05, 74, 0.12); noise(1.0, 0.07, 180, 0.05); },
  // twig snap — something just stepped on a branch behind you
  snap: () => { noise(0.045, 0.3, 1500); tone(1900, 0.03, "square", 0.1, 700); },
  // crow caw — two harsh flat rasps
  caw: () => { tone(620, 0.14, "sawtooth", 0.14, 480); tone(575, 0.18, "sawtooth", 0.12, 430, 0.2); },
  // wolf howl — long rising-falling glide, very different from the zombie wail
  wolfHowl: () => { tone(294, 0.5, "sine", 0.15, 523); tone(523, 1.1, "sine", 0.15, 349, 0.5); tone(349, 0.5, "sine", 0.08, 294, 1.5); noise(1.6, 0.02, 600, 0.3); },
  // spectral chime — the ghost stag fades from sight
  chime: () => { [1244, 1568, 1976].forEach((f, i) => tone(f, 0.8, "sine", 0.07, f * 0.985, i * 0.09, true)); noise(0.6, 0.015, 3000, 0.1); },
  /* ------- 🐄 the farm & jungle voices ------- */
  // cow moo — two low drawn-out notes
  moo: () => { tone(146, 0.5, "sawtooth", 0.14, 98); tone(98, 0.65, "sine", 0.12, 82, 0.14); },
  // chicken cluck — quick double peck
  cluck: () => { tone(880, 0.05, "square", 0.09, 660); tone(760, 0.06, "square", 0.08, 560, 0.08); },
  // monkey screech — two sharp rising rasps
  screech: () => { tone(1250, 0.16, "sawtooth", 0.09, 950); tone(1500, 0.11, "sawtooth", 0.07, 1150, 0.14); },
  // deer bleat — a wobbly mid tone
  bleat: () => { tone(520, 0.28, "sawtooth", 0.08, 470); tone(500, 0.22, "sawtooth", 0.06, 460, 0.2); },
  // angry crowd drags the accused away
  mob: () => { tone(200, 0.3, "sawtooth", 0.2, 260); noise(0.35, 0.16, 400, 0.05); tone(180, 0.3, "square", 0.14, 240, 0.18); },
};

/* ------- generative ambient music (super light) ------- */
let musicTimer: ReturnType<typeof setInterval> | null = null;
let step = 0;
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
const ROOTS = [262, 220, 294, 196];

export function startMusic() {
  const c = ac();
  if (!c || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted || document.hidden || musicVol <= 0.001) return;
    const bar = Math.floor(step / 8) % 4;
    const root = ROOTS[bar];
    if (step % 8 === 0) {
      tone(root / 2, 0.5, "sine", 0.16, undefined, 0, true);
      // warm pad: root + fifth + major tenth, slow swell so the lobby feels alive, not beepy
      [root, root * 1.5, root * 2.52].forEach((f, i) =>
        voice(f, 2.3, "sine", 0.045 - i * 0.008, undefined, { isMusic: true, attack: 0.9, lp: 1400 }));
    }
    if (step % 2 === 0) {
      const n = root * Math.pow(2, SCALE[(step * 3 + bar) % SCALE.length] / 12);
      tone(n, 0.22, "triangle", 0.07, undefined, 0, true);
    }
    if (step % 4 === 2) noise(0.03, 0.04, 3000, 0, true);
    step = (step + 1) % 32;
  }, 260);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}

/* ------- 7 Nights: the night drone — low detuned dread + wind ------- */
let droneTimer: ReturnType<typeof setInterval> | null = null;
let droneStep = 0;

/** Start the creepy night ambience (call at dusk/night, stop at dawn). */
export function startDrone() {
  const c = ac();
  if (!c || droneTimer) return;
  droneTimer = setInterval(() => {
    if (muted || document.hidden || musicVol <= 0.001) return;
    // slow breathing low drone
    if (droneStep % 6 === 0) tone(55 + (droneStep % 12 === 0 ? 3 : 0), 1.6, "sine", 0.2, 48, 0, true);
    if (droneStep % 6 === 3) tone(58, 1.4, "triangle", 0.12, 44, 0, true);
    // gusts of wind
    if (droneStep % 4 === 2) noise(1.1, 0.05 + (droneStep % 8 === 2 ? 0.03 : 0), 240, 0, true);
    // distant shriek, rare
    if (droneStep % 16 === 13) tone(1244, 0.5, "sine", 0.05, 620, 0, true);
    droneStep = (droneStep + 1) % 32;
  }, 700);
}

export function stopDrone() {
  if (droneTimer) { clearInterval(droneTimer); droneTimer = null; }
}

/* ------- 🦗 jungle insect ambience — crickets, cicadas & beetles -------
 * Original-sound synthesis, zero assets: crickets chirp with the classic
 * 3-5 pulse trains around 4 kHz, cicadas buzz in swelling waves with a
 * wobble, beetles bumble past low and slow. The engine calls setInsects()
 * every frame with an intensity from (player zone × story hour) — the
 * chorus breathes louder at night, fades to lone daytime chirps, and
 * stops entirely outside the jungle.                                        */
let insectTimer: ReturnType<typeof setInterval> | null = null;
let insectLvl = 0;      // smoothed 0..1.15 intensity
let insectTarget = 0;
let insectStep = 0;
let cicadaLeft = 0;     // seconds left in the current cicada wave

/** Drive the jungle insect chorus (0 = silent/off, 1 = full night band). */
export function setInsects(intensity01: number) {
  insectTarget = Math.max(0, Math.min(1.15, intensity01));
  if (insectTimer || insectTarget <= 0) return;
  if (!ac()) return;
  insectTimer = setInterval(insectTick, 130);
}

export function stopInsects() {
  insectTarget = 0; insectLvl = 0; cicadaLeft = 0;
  if (insectTimer) { clearInterval(insectTimer); insectTimer = null; }
}

function insectTick() {
  if (muted || document.hidden || musicVol <= 0.001) return;
  insectLvl += (insectTarget - insectLvl) * 0.12;
  if (insectLvl < 0.015) {
    if (insectTarget <= 0 && insectTimer) { clearInterval(insectTimer); insectTimer = null; }
    return;
  }
  insectStep++;
  // 🦗 crickets — the signature night sound: rapid pulse-train chirps.
  // Each chirp is 3-5 short pulses ~40 ms apart near 3.9-4.8 kHz.
  if (Math.random() < 0.15 + insectLvl * 0.5) {
    const base = 3900 + Math.random() * 900;
    const pulses = 3 + Math.floor(Math.random() * 3);
    const v = 0.045 + insectLvl * 0.05;
    for (let i = 0; i < pulses; i++) tone(base, 0.034, "sine", v, undefined, i * 0.042, true);
    // an answering cricket, a little lower and later
    if (Math.random() < 0.45) {
      const b2 = base * (0.82 + Math.random() * 0.12);
      for (let i = 0; i < pulses; i++) tone(b2, 0.03, "sine", v * 0.8, undefined, 0.5 + Math.random() * 0.4 + i * 0.044, true);
    }
  }
  // 🪰 cicadas — long buzzing waves that swell and fade with a wobble
  if (cicadaLeft <= 0 && insectLvl > 0.4 && Math.random() < 0.045 + insectLvl * 0.09) cicadaLeft = 1.8 + Math.random() * 2.4;
  if (cicadaLeft > 0) {
    cicadaLeft -= 0.13;
    if (insectStep % 2 === 0) {
      const f = 5400 + Math.sin(insectStep * 0.7) * 380 + Math.random() * 120;
      const swell = Math.sin((1.8 + 2.4 - Math.max(0, cicadaLeft)) * 1.6); // breathe in & out
      tone(f, 0.27, "sawtooth", (0.018 + insectLvl * 0.028) * Math.max(0.25, swell), f + 140, 0, true);
    }
  }
  // 🪲 beetle fly-by — a fat low bumble drifting past (mostly daylight)
  if (Math.random() < 0.012 + (1 - insectLvl) * 0.011) {
    tone(190 + Math.random() * 70, 0.9, "sawtooth", 0.03, 150 + Math.random() * 90, 0, true);
  }
}

/* ------- 🔈 season ambience: a quiet, themed background for every arena -------
 * Data lives in ambience.ts. Beds are looping noise layers (wind, surf, city hum, crowd) with a slow
 * swell; elements are random one-shots (birds, owls, bells, gulls, drums...). Everything rides the MUSIC
 * volume slider at a very low level, so it sits under the action. The engine calls setSeasonAmbience()
 * every frame; when the calls stop (pause, menu) the beds fade out on their own via the loop watchdog. */
import { AMBIENCE, type AmbBed, type AmbEvent, type AmbProfile } from "./ambience";
const A = (f: number, d: number, type: OscillatorType, vol: number, slide?: number, delay = 0, lp?: number, attack?: number) =>
  voice(f, d, type, vol, slide, { delay, isMusic: true, lp, attack });
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];
const PENTA = [0, 2, 4, 7, 9];
const hz = (root: number, semis: number) => root * Math.pow(2, semis / 12);
const AMB_FN: Record<AmbEvent, () => void> = {
  bird: () => { const b = 2300 + Math.random() * 1800; const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) A(b * (1 + i * 0.08), 0.07, "sine", 0.03, b * (1.25 + Math.random() * 0.3), i * 0.11); },
  owl: () => { A(400, 0.42, "sine", 0.05, 340, 0, 900, 0.08); A(380, 0.6, "sine", 0.05, 310, 0.62, 900, 0.08); },
  crow: () => { const n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) A(500, 0.24, "sawtooth", 0.03, 360, i * 0.34, 1700, 0.02); },
  wolf: () => { A(330, 2.6, "sine", 0.045, 560, 0, 1400, 0.7); A(560, 1.4, "sine", 0.04, 420, 1.9, 1400, 0.2); },
  gull: () => { for (let i = 0; i < 3; i++) A(1700 - i * 120, 0.32, "sine", 0.03, 950, i * 0.42, 2600, 0.03); },
  eagle: () => { A(2300, 0.8, "sine", 0.03, 1500, 0, 3200, 0.05); A(2100, 0.6, "sine", 0.025, 1400, 0.95, 3200, 0.05); },
  loon: () => { A(560, 1.3, "sine", 0.04, 880, 0, 1600, 0.25); A(880, 1.1, "sine", 0.035, 620, 1.2, 1600, 0.1); },
  frog: () => { const n = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) A(170, 0.09, "square", 0.025, 150, i * 0.16, 520, 0.01); },
  cricket: () => { const b = 3900 + Math.random() * 800; for (let i = 0; i < 4; i++) A(b, 0.034, "sine", 0.035, undefined, i * 0.042); },
  cicada: () => { for (let i = 0; i < 14; i++) A(5300 + Math.sin(i) * 300, 0.14, "sawtooth", 0.012 * Math.sin((i / 14) * Math.PI) + 0.003, 5450, i * 0.13, 6500); },
  rooster: () => { [[620, 0], [780, 0.28], [700, 0.5], [520, 0.95]].forEach(([f, d], i) => A(f, i === 3 ? 0.9 : 0.3, "sawtooth", 0.03, f * (i === 3 ? 0.6 : 1.15), d, 1500, 0.03)); },
  moo: () => { A(125, 1.2, "sawtooth", 0.04, 88, 0, 520, 0.18); },
  dog: () => { for (let i = 0; i < 2; i++) { A(430, 0.14, "sawtooth", 0.03, 260, i * 0.3, 1200, 0.01); noise(0.12, 0.012, 900, i * 0.3, true, "bandpass", 1.2); } },
  woodpecker: () => { for (let i = 0; i < 7; i++) noise(0.025, 0.03, 1500, i * 0.055, true, "bandpass", 1.5); },
  bell: () => { const f = pick([392, 440, 523]); A(f, 2.6, "sine", 0.05, undefined, 0, 2400, 0.005); A(f * 2.76, 1.5, "sine", 0.018, undefined, 0, 4000, 0.005); },
  templeBell: () => { A(196, 4.5, "sine", 0.06, 192, 0, 1200, 0.03); A(196 * 2.4, 3, "sine", 0.02, undefined, 0, 2000, 0.03); A(98, 4, "sine", 0.04, undefined, 0.05, 600, 0.05); },
  chime: () => { const n = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) A(hz(1046, pick(PENTA)), 1.6, "sine", 0.022, undefined, i * 0.22 + Math.random() * 0.1, 5000, 0.004); },
  jingle: () => { for (let i = 0; i < 9; i++) A(3200 + Math.random() * 1800, 0.07, "triangle", 0.018, undefined, i * 0.07 + Math.random() * 0.03, 7000, 0.003); },
  creak: () => { A(170, 0.7, "sawtooth", 0.02, 250, 0, 480, 0.15); },
  clink: () => { A(pick([1650, 2100, 2500]), 0.4, "sine", 0.03, undefined, 0, 6000, 0.002); noise(0.04, 0.02, 3200, 0, true, "bandpass", 2); },
  hammer: () => { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { noise(0.05, 0.03, 2400, i * 0.46, true, "bandpass", 2.2); A(1850, 0.18, "sine", 0.02, undefined, i * 0.46, 5000, 0.002); } },
  horn: () => { A(311, 1.5, "sawtooth", 0.035, undefined, 0, 700, 0.12); A(370, 1.5, "sawtooth", 0.03, undefined, 0, 700, 0.12); },
  carHorn: () => { A(330, 0.35, "square", 0.02, undefined, 0, 900, 0.01); A(415, 0.35, "square", 0.02, undefined, 0, 900, 0.01); },
  siren: () => { for (let i = 0; i < 4; i++) A(i % 2 ? 960 : 700, 0.5, "sine", 0.02, i % 2 ? 700 : 960, i * 0.5, 1800, 0.05); },
  crossing: () => { for (let i = 0; i < 8; i++) A(i % 2 ? 1060 : 1250, 0.14, "sine", 0.025, undefined, i * 0.2, 3000, 0.004); },
  drum: () => { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { A(95, 0.35, "sine", 0.06, 52, i * 0.5, 400, 0.004); noise(0.1, 0.012, 300, i * 0.5, true, "lowpass"); } },
  gong: () => { A(150, 4, "sine", 0.05, 146, 0, 900, 0.01); A(224, 3, "sine", 0.025, undefined, 0, 1200, 0.01); A(330, 2.2, "sine", 0.015, undefined, 0, 1600, 0.01); },
  pluck: () => { const r = pick([196, 220, 262]); [0, 4, 7, 12].forEach((s, i) => A(hz(r, s), 0.7, "triangle", 0.03, undefined, i * 0.05, 2400, 0.003)); },
  harp: () => { const r = pick([262, 294]); for (let i = 0; i < 6; i++) A(hz(r, PENTA[i % 5] + (i > 4 ? 12 : 0)), 1.1, "triangle", 0.025, undefined, i * 0.13, 3200, 0.004); },
  musicBox: () => { const r = 1046; for (let i = 0; i < 5; i++) A(hz(r, pick(PENTA)), 0.5, "sine", 0.02, undefined, i * 0.32, 5000, 0.004); },
  whistle: () => { A(2850, 0.5, "sine", 0.025, 2950, 0, 4000, 0.02); A(2950, 0.25, "sine", 0.02, undefined, 0.6, 4000, 0.02); },
  cheer: () => { noise(2.2, 0.02, 800, 0, true, "bandpass", 0.7, 1500); noise(1.6, 0.012, 1500, 0.4, true, "bandpass", 0.9, 2200); },
  jet: () => { noise(3.5, 0.03, 300, 0, true, "bandpass", 1.1, 1300); noise(3.5, 0.025, 1300, 3.4, true, "bandpass", 1.1, 260); },
  announce: () => { A(880, 0.5, "sine", 0.025, undefined, 0, 2500, 0.01); A(660, 0.9, "sine", 0.025, undefined, 0.45, 2500, 0.01); },
  clack: () => { noise(0.05, 0.035, 1100, 0, true, "bandpass", 3); A(230, 0.1, "triangle", 0.03, 180, 0, 700, 0.002); },
  thunder: () => { noise(3.2, 0.05, 160, 0, true, "lowpass", 0.7, 60); A(50, 2.5, "sine", 0.05, 38, 0.1, 200, 0.4); },
  flute: () => { const r = pick([392, 440]); [0, 3, 5, 3].forEach((s, i) => A(hz(r, s), 0.55, "sine", 0.025, undefined, i * 0.6, 2200, 0.1)); },
  goatBell: () => { const n = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) A(pick([780, 910, 1040]), 0.5, "sine", 0.02, undefined, i * (0.35 + Math.random() * 0.3), 3000, 0.004); },
};
/** play one ambience element on its own (previews and tests) */
export function playAmbEvent(e: AmbEvent): void { AMB_FN[e]?.(); }
let ambMap = "";
let ambProfile: AmbProfile | null = null;
let ambNight = 0, ambDuck = 1, ambLast = 0;
let ambTimer: ReturnType<typeof setInterval> | null = null;
function ambTick() {
  const now = performance.now();
  if (now - ambLast > 1500 || muted || document.hidden || musicVol <= 0.001 || !ambProfile) return;
  // 0.4 s ticks: each element fires with probability rate/min * 0.4/60, cross-faded by night factor
  for (const [ev, day, night] of ambProfile.events) {
    const perMin = (day + (night - day) * ambNight) * ambDuck;
    if (perMin > 0 && Math.random() < (perMin * 0.4) / 60) AMB_FN[ev]?.();
  }
}
function ambBed(i: number, spec: AmbBed, level: number) {
  const l = getLoop(`amb${i}`, (c, out) => {
    const n = c.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    n.loopStart = Math.random() * 2;
    const f = c.createBiquadFilter(); f.type = spec.type; f.frequency.value = spec.f; f.Q.value = spec.q;
    const body = c.createGain(); body.gain.value = 1 - spec.depth * 0.5;
    const nodes: AudioScheduledSourceNode[] = [n];
    if (spec.lfo > 0) {
      const o = c.createOscillator(); o.frequency.value = spec.lfo * (0.85 + Math.random() * 0.3);
      const og = c.createGain(); og.gain.value = spec.depth * 0.5;
      o.connect(og).connect(body.gain); o.start(); nodes.push(o);
    }
    n.connect(f).connect(body).connect(out);
    if (spec.hum) {
      const h = c.createOscillator(); h.type = "sine"; h.frequency.value = spec.hum;
      const hg = c.createGain(); hg.gain.value = 0.35;
      h.connect(hg).connect(out); h.start(); nodes.push(h);
    }
    n.start();
    return { nodes, set: () => {} };
  });
  if (l && ctx) l.gain.gain.setTargetAtTime(level * musicVol * 2.2, ctx.currentTime, 0.9);
}
/** Drive the themed background for map `id` ("lobby" or "s1".."s27"); call every frame while playing.
 *  `night01` shifts the element mix (owls, crickets) and lifts the beds slightly; `duck` (0..1) lowers
 *  everything, for example while skydiving. Pass id = null to stop. */
export function setSeasonAmbience(id: string | null, night01 = 0, duck = 1): void {
  if (!id || muted) return;
  if (id !== ambMap) { ambMap = id; ambProfile = AMBIENCE[id] ?? null; }
  const p = ambProfile;
  if (!p || !ac()) return;
  ambLast = performance.now();
  ambNight = Math.max(0, Math.min(1, night01));
  ambDuck = Math.max(0, Math.min(1, duck));
  p.beds.forEach((b, i) => ambBed(i, b, b.level * (1 + ((b.night ?? 1.25) - 1) * ambNight) * ambDuck));
  if (!ambTimer) ambTimer = setInterval(ambTick, 400);
}
export function stopSeasonAmbience(): void {
  ambLast = 0; ambMap = ""; ambProfile = null;
  if (ambTimer) { clearInterval(ambTimer); ambTimer = null; }
}
/** every ambience element that has a synthesiser (the ambience test checks the profiles against it) */
export const AMB_EVENT_NAMES: readonly string[] = Object.keys(AMB_FN);
/** debug / test: what the ambience is doing right now */
export function ambienceInfo(): { map: string; beds: number; night: number } {
  return { map: ambMap, beds: Object.keys(loops).filter((k) => k.startsWith("amb")).length, night: ambNight };
}
if (typeof window !== "undefined") (window as unknown as { __amb?: unknown }).__amb = { ambienceInfo, playAmbEvent };
