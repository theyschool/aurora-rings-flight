// Aurora Rings — Sky Courier: synthesized WebAudio. A low prop-engine hum
// that follows the throttle, ring chimes, a soft crash thud and a landing
// fanfare. No audio files; everything is oscillators and filtered noise.

let ctx = null;
let master = null;
let engineOsc = null;
let engineOsc2 = null;
let engineGain = null;
let engineFilter = null;
let muted = false;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);

  // Engine: two detuned saws through a lowpass, gain by throttle.
  engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 420;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 62;
  engineOsc2 = ctx.createOscillator();
  engineOsc2.type = 'square';
  engineOsc2.frequency.value = 124;
  const g2 = ctx.createGain();
  g2.gain.value = 0.35;
  engineOsc.connect(engineFilter);
  engineOsc2.connect(g2);
  g2.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(master);
  engineOsc.start();
  engineOsc2.start();
}

export function setEngine(throttle, speed, running) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 52 + throttle * 58 + speed * 0.22;
  engineOsc.frequency.setTargetAtTime(base, now, 0.08);
  engineOsc2.frequency.setTargetAtTime(base * 2.01, now, 0.08);
  engineFilter.frequency.setTargetAtTime(320 + throttle * 720, now, 0.1);
  engineGain.gain.setTargetAtTime(running ? 0.035 + throttle * 0.075 : 0, now, 0.12);
}

function tone(freq, at, dur, type = 'sine', vol = 0.16) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = ctx.currentTime + at;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Ring threaded: a rising two-note chime, brighter for a centred pass.
export function chime(centre) {
  tone(880, 0, 0.35, 'sine', 0.15);
  tone(1318, 0.09, 0.45, 'sine', 0.15);
  if (centre > 0.72) tone(1760, 0.18, 0.55, 'triangle', 0.14);
}

export function missBuzz() {
  tone(196, 0, 0.28, 'square', 0.05);
  tone(165, 0.12, 0.34, 'square', 0.05);
}

export function crashThud() {
  if (!ctx) return;
  const dur = 0.5;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 380;
  const gain = ctx.createGain();
  gain.gain.value = 0.5;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
  tone(72, 0, 0.55, 'sine', 0.3);
}

export function fanfare() {
  const notes = [523, 659, 784, 1046, 784, 1046];
  notes.forEach((f, i) => tone(f, i * 0.16, 0.5, 'triangle', 0.17));
  tone(1318, notes.length * 0.16, 0.9, 'sine', 0.16);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}
