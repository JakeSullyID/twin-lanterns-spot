// Twin Lanterns sound: tiny WebAudio synth — no audio files, no network.
// Every cue is oscillators + gain envelopes: chimes for finds, a soft thud
// for mistakes, a shimmer for hints, and a little fanfare for a cleared scene.

let ctx = null;
let muted = false;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', vol = 0.16) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + at;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const sound = {
  unlock() { ensure(); },
  get muted() { return muted; },
  toggleMute() { muted = !muted; return muted; },
  click() { tone(660, 0, 0.08, 'triangle', 0.08); },
  // A find rings brighter as the streak grows.
  found(streak = 1) {
    const base = 740 + Math.min(streak, 8) * 45;
    tone(base, 0, 0.22, 'sine', 0.18);
    tone(base * 1.335, 0.07, 0.26, 'sine', 0.16);
    tone(base * 2, 0.14, 0.34, 'triangle', 0.10);
  },
  wrong() {
    tone(196, 0, 0.22, 'sawtooth', 0.07);
    tone(147, 0.05, 0.28, 'sawtooth', 0.06);
  },
  hint() {
    [1180, 1560, 2090].forEach((f, i) => tone(f, i * 0.09, 0.3, 'sine', 0.07));
  },
  levelClear() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.4, 'triangle', 0.15));
  },
  win() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.14, 0.5, 'triangle', 0.16));
    tone(1568, 1.0, 0.9, 'sine', 0.12);
  },
  lose() {
    [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.45, 'triangle', 0.13));
  },
};
