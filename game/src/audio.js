// audio.js — every sound is synthesised with WebAudio, no audio files.
// A small helper builds short envelopes (blips, sweeps, noise) so the game
// stays fully offline. Audio starts only after the first key press, as the
// browser requires, and M toggles mute.

let ctx = null;
let muted = false;
let noiseBuffer = null;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration, never fatal */ }
}

function noise(dur, vol, filterFreq) {
  if (!ctx || muted || !noiseBuffer) return;
  try {
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  } catch { /* sound is decoration, never fatal */ }
}

export const sfx = {
  // Two-note gobble: the turkey's war cry.
  gobble() {
    tone(520, 0.09, 'square', 0.10, 340);
    setTimeout(() => tone(640, 0.12, 'square', 0.10, 380), 110);
  },
  flap() { noise(0.12, 0.12, 900); },
  dash() { noise(0.18, 0.14, 1600); },
  pickup() {
    tone(880, 0.08, 'sine', 0.12);
    setTimeout(() => tone(1318, 0.12, 'sine', 0.12), 70);
  },
  pie() {
    tone(660, 0.1, 'sine', 0.12);
    setTimeout(() => tone(880, 0.1, 'sine', 0.12), 90);
    setTimeout(() => tone(1108, 0.16, 'sine', 0.12), 180);
  },
  knife() { noise(0.22, 0.16, 2600); },
  sizzle() { noise(0.5, 0.10, 4200); },
  hurt() {
    tone(300, 0.25, 'sawtooth', 0.14, 90);
    noise(0.2, 0.12, 500);
  },
  caught() {
    tone(392, 0.18, 'sawtooth', 0.14, 392);
    setTimeout(() => tone(311, 0.18, 'sawtooth', 0.14, 311), 170);
    setTimeout(() => tone(233, 0.4, 'sawtooth', 0.14, 180), 340);
  },
  stage() {
    tone(523, 0.1, 'triangle', 0.12);
    setTimeout(() => tone(659, 0.1, 'triangle', 0.12), 100);
    setTimeout(() => tone(784, 0.18, 'triangle', 0.12), 200);
  },
  win() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.13), i * 130));
  },
};
