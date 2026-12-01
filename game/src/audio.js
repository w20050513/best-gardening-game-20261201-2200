// 月光菜圃 — tiny synthesized sounds, no audio files.
// A WebAudio oscillator blip per action, created only after the first
// interaction so browsers allow it. Nothing is fetched.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }

function audioCtx() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function blip(freq, dur, type, gain, when = 0) {
  if (muted) return;
  const ac = audioCtx();
  if (ac === null) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function playPlant() { blip(520, 0.12, 'sine', 0.12); blip(780, 0.1, 'sine', 0.08, 0.06); }
export function playWater() { blip(880, 0.09, 'sine', 0.07); blip(660, 0.09, 'sine', 0.07, 0.07); blip(520, 0.12, 'sine', 0.07, 0.14); }
export function playHarvest() { blip(660, 0.1, 'triangle', 0.12); blip(880, 0.1, 'triangle', 0.12, 0.08); blip(1170, 0.16, 'triangle', 0.1, 0.16); }
export function playShoo() { blip(300, 0.14, 'square', 0.05); }
export function playHurt() { blip(180, 0.3, 'sawtooth', 0.1); blip(120, 0.35, 'sawtooth', 0.08, 0.12); }
export function playDay() { blip(440, 0.12, 'sine', 0.09); blip(554, 0.12, 'sine', 0.09, 0.1); }
export function playOver() { blip(392, 0.25, 'triangle', 0.1); blip(330, 0.25, 'triangle', 0.1, 0.22); blip(262, 0.45, 'triangle', 0.1, 0.44); }
export function playCoin() { blip(990, 0.08, 'sine', 0.08); blip(1320, 0.12, 'sine', 0.07, 0.06); }
