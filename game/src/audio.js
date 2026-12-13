// audio.js — WebAudio synth: no files, every action has its own sound.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo, delay) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol || 0.12, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, lowpass) {
  if (muted || !ensureAudio()) return;
  const n = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass || 900;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.08); },
  step() { noiseBurst(0.05, 0.05, 500); },
  bowShot() { tone(900, 0.16, 'sawtooth', 0.05, 240); noiseBurst(0.1, 0.06, 2400); },
  meleeSwing() { noiseBurst(0.14, 0.1, 1600); tone(220, 0.1, 'triangle', 0.06, 90); },
  emberCast() { tone(320, 0.3, 'sawtooth', 0.06, 980); noiseBurst(0.25, 0.07, 1200); },
  hit() { noiseBurst(0.12, 0.16, 700); tone(140, 0.14, 'square', 0.08, 70); },
  crit() { noiseBurst(0.2, 0.2, 1000); tone(880, 0.22, 'square', 0.09, 1320); },
  miss() { tone(520, 0.18, 'sine', 0.07, 260); },
  heal() { tone(523, 0.18, 'sine', 0.09); tone(659, 0.2, 'sine', 0.09, null, 0.09);
    tone(784, 0.26, 'sine', 0.09, null, 0.18); },
  death() { tone(300, 0.45, 'triangle', 0.12, 55); noiseBurst(0.3, 0.1, 600); },
  turnBell() { tone(1046, 0.35, 'sine', 0.08); tone(1568, 0.3, 'sine', 0.04, null, 0.02); },
  foeTurn() { tone(196, 0.4, 'triangle', 0.1, 147); },
  victory() { [523, 659, 784, 1046].forEach((f, i) =>
    tone(f, 0.32, 'triangle', 0.11, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) =>
    tone(f, 0.4, 'triangle', 0.11, null, i * 0.16)); },
};
