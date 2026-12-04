// STARLIGHT SURVEY — audio.js
// Tiny synthesized sound effects via WebAudio. No audio files are loaded.
// The context is created lazily on the first user gesture; everything is muted
// until then, and M toggles sound on/off.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (e) { /* audio is cosmetic; never break the game */ }
}

export const sfx = {
  click() { tone(660, 0.07, 'square', 0.05); },
  thrust() { tone(140, 0.12, 'sawtooth', 0.02, 0, 90); },
  scanTick() { tone(880, 0.05, 'sine', 0.05); },
  scanDone() { tone(523, 0.12, 'sine', 0.09); tone(784, 0.18, 'sine', 0.09, 0.1); tone(1047, 0.24, 'sine', 0.07, 0.2); },
  pickup() { tone(740, 0.09, 'triangle', 0.08); tone(1108, 0.14, 'triangle', 0.07, 0.07); },
  hit() { tone(180, 0.22, 'sawtooth', 0.12, 0, 60); },
  dock() { tone(392, 0.12, 'sine', 0.07); tone(587, 0.16, 'sine', 0.07, 0.1); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'sine', 0.09, i * 0.14)); },
  fail() { [330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, i * 0.16)); },
};
