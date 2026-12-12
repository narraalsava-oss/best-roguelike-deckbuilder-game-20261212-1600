// audio.js — every sound is synthesized with WebAudio; no audio files.
// Muted until the first user gesture (browser autoplay rules), and silent
// in screenshot mode.

let ctx = null;
let enabled = true;
export function setAudioEnabled(v) { enabled = v; }
function ac() {
  if (!enabled) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator(), gain = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noiseBurst(dur, vol = 0.2, freq = 900, delay = 0) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const len = Math.max(1, (dur * a.sampleRate) | 0);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const filter = a.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const gain = a.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(t0);
}

export const sfx = {
  card: () => { noiseBurst(0.12, 0.10, 1800); tone(520, 0.09, 'triangle', 0.07, 760); },
  hit: () => { noiseBurst(0.16, 0.22, 500); tone(140, 0.18, 'sawtooth', 0.10, 60); },
  bigHit: () => { noiseBurst(0.35, 0.3, 320); tone(90, 0.4, 'sawtooth', 0.16, 40); },
  block: () => tone(300, 0.14, 'square', 0.06, 420),
  vent: () => { noiseBurst(0.5, 0.28, 2400); tone(880, 0.45, 'sine', 0.10, 180); },
  brine: () => { tone(660, 0.2, 'sine', 0.08, 330); tone(495, 0.25, 'sine', 0.06, 247, 0.08); },
  hurt: () => tone(220, 0.22, 'sawtooth', 0.12, 110),
  heal: () => { tone(523, 0.18, 'sine', 0.09); tone(784, 0.28, 'sine', 0.09, null, 0.1); },
  coin: () => { tone(988, 0.09, 'square', 0.05); tone(1319, 0.16, 'square', 0.05, null, 0.07); },
  power: () => { tone(392, 0.3, 'triangle', 0.1); tone(587, 0.35, 'triangle', 0.1, null, 0.12); },
  turn: () => tone(440, 0.1, 'triangle', 0.06, 554),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.11, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.16)),
  click: () => tone(700, 0.05, 'triangle', 0.05),
  bubble: () => tone(300 + Math.random() * 500, 0.12, 'sine', 0.03, 900),
};
