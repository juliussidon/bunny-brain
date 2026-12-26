// All sounds are calculated, like the models: no files to load, no licences. The owner chose each one by ear (2026-12-26),
// so the numbers below are settled. How loud they are next to each other is checked in synth.test.ts; new sounds are offered as samples first (scripts/make-game-sounds.mjs).
export const RATE = 44100;
/** Of everything together; the samples use it too, so that they sound like the game. */
export const VOLUME = 1.25;
export type Stereo = [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>];
const TAU = 2 * Math.PI, NOTE = { C4: 261.63, E4: 329.63, G4: 392, A3: 220, D4: 293.66, C5: 523.25, E5: 659.25, G5: 783.99, C6: 1046.5 };

function studio(length: number, seed = 7) {
  const b: Stereo = [new Float32Array(Math.ceil(length * RATE)), new Float32Array(Math.ceil(length * RATE))];
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const put = (i: number, v: number, pan: number) => { if (i >= 0 && i < b[0].length) { b[0][i] += v * Math.sqrt(1 - pan); b[1][i] += v * Math.sqrt(1 + pan); } };
  /** Something struck: partials as [ratio, loudness, seconds to fade]. */
  function strike(t: number, f: number, gain: number, parts: number[][], attack = 0.003, pan = 0, click = 0) {
    const n = Math.round(t * RATE), long = Math.max(...parts.map((q) => q[2])) * 5 * RATE; let low = 0;
    for (let i = 0; i < long; i++) {
      const s = i / RATE; let v = 0;
      for (const [ratio, a, fade] of parts) v += a * Math.exp(-s / fade) * Math.sin(TAU * f * ratio * s);
      v *= Math.min(1, s / attack);
      if (click && s < 0.02) { low += 0.25 * (rnd() - low); v += low * click * Math.exp(-s / 0.004); }
      put(n + i, v * gain, pan);
    }
  }
  const kalimba = (t: number, f: number, gain: number, pan = 0) => strike(t, f, gain, [[1, 1, 0.42 * Math.sqrt(440 / f)], [1.004, 0.25, 0.5], [2, 0.13, 0.2], [5.42, 0.09, 0.05], [8.9, 0.03, 0.02]], 0.002, pan, 0.5);
  const marimba = (t: number, f: number, gain: number, pan = 0) => strike(t, f, gain, [[1, 1, 0.24 * Math.sqrt(440 / f)], [3.93, 0.16, 0.06], [9.2, 0.05, 0.018]], 0.002, pan, 0.35);
  /** Filtered noise whose pitch moves from f0 to f1; `shape(k from 0 to 1, seconds)` = loudness. */
  function noise(t: number, long: number, f0: number, f1: number, q: number, gain: number, shape: (k: number, s: number) => number, pan = 0) {
    const n = Math.floor(t * RATE); let low = 0, band = 0;
    for (let i = 0; i < long * RATE; i++) {
      const k = i / (long * RATE), c = 2 * Math.sin((Math.PI * Math.min(f0 * (f1 / f0) ** k, 9000)) / RATE), x = rnd();
      low += c * band; band += c * (x - low - band / q);
      put(n + i, band * gain * shape(k, i / RATE), pan);
    }
  }
  function glide(t: number, long: number, f0: number, f1: number, gain: number, fade: number, pan = 0) {
    const n = Math.floor(t * RATE); let phase = 0;
    for (let i = 0; i < long * RATE; i++) { const k = i / (long * RATE), s = i / RATE; phase += (TAU * f0 * (f1 / f0) ** k) / RATE; put(n + i, gain * Math.sin(phase) * Math.min(1, s / 0.004) * Math.exp(-s / fade) * Math.min(1, (1 - k) * 10), pan); }
  }
  /** A small warm room around it. */
  function room(wet = 0.18, size = 1, back = 0.76) {
    const lines = [1129, 1367, 1597, 1823].map((d) => new Float32Array(Math.round(d * size))), soft = [0, 0, 0, 0];
    for (let i = 0; i < b[0].length; i++) {
      const o = lines.map((l) => l[i % l.length]), sum = (o[0] + o[1] + o[2] + o[3]) / 2, x = (b[0][i] + b[1][i]) * 0.35;
      for (let j = 0; j < 4; j++) { soft[j] += 0.35 * ((o[j] - sum) * back + x - soft[j]); lines[j][i % lines[j].length] = soft[j]; }
      b[0][i] += wet * (o[0] + o[2]); b[1][i] += wet * (o[1] + o[3]);
    }
  }
  /** Loudest point at `peak`, end faded out. */
  function done(peak: number, fadeOut = true): Stereo {
    let top = 0; for (const c of b) for (const v of c) top = Math.max(top, Math.abs(v));
    const n = b[0].length; for (const c of b) for (let i = 0; i < n; i++) c[i] *= (peak / top) * (fadeOut ? Math.min(1, (n - i) / (RATE * 0.06)) : 1);
    return b;
  }
  return { b, rnd, strike, kalimba, marimba, noise, glide, room, done };
}
const fade = (attack: number, long: number) => (k: number, s: number) => Math.min(1, s / attack) * Math.exp(-s / long) * Math.min(1, (1 - k) * 12);
const swell = (k: number) => Math.sin(Math.PI * k) ** 2;

export const SOUNDS = {
  button() { const s = studio(0.5); s.strike(0.01, NOTE.C6, 0.2, [[1, 1, 0.06], [2, 0.1, 0.03]], 0.004); s.room(); return s.done(0.128); },
  start() { const s = studio(1.8); [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5].forEach((f, i) => s.kalimba(0.01 + i * 0.075, f, 0.34 + 0.04 * i, -0.3 + i * 0.2)); s.room(); return s.done(0.351); },
  jump() { const s = studio(0.7); s.glide(0.01, 0.2, 330, 700, 0.26, 0.09); s.noise(0.01, 0.2, 700, 2600, 1.1, 0.09, fade(0.03, 0.07)); s.room(); return s.done(0.185); },
  missed() { const s = studio(1.6); s.marimba(0.01, NOTE.E4, 0.45, -0.1); s.marimba(0.16, NOTE.D4, 0.42); s.marimba(0.33, NOTE.A3, 0.5, 0.1); s.room(); return s.done(0.263); },
  won() {
    const s = studio(3);
    ([[0, NOTE.G4], [0.13, NOTE.C5], [0.26, NOTE.E5], [0.39, NOTE.G5], [0.6, NOTE.E5], [0.74, NOTE.C6]] as const).forEach(([t, f], i) => s.kalimba(0.01 + t, f, 0.42, -0.3 + i * 0.12));
    for (const f of [NOTE.C4, NOTE.G4, NOTE.E4]) s.kalimba(0.75, f, 0.3);
    s.room(); return s.done(0.502);
  },
  mochi() { const s = studio(0.6); for (const [t, f] of [[0, 880], [0.1, 1050]]) s.glide(0.01 + t, 0.08, f, f * 1.1, 0.16, 0.04); s.room(); return s.done(0.209); },
  water() {
    const s = studio(1.2); s.noise(0.01, 0.5, 2600, 700, 0.8, 0.32, fade(0.006, 0.1)); s.noise(0.06, 0.5, 4200, 1800, 1, 0.1, fade(0.03, 0.14), 0.3);
    for (const [t, f] of [[0.1, 420], [0.17, 560], [0.27, 480], [0.38, 690]]) s.glide(0.01 + t, 0.08, f, f * 1.7, 0.2, 0.035, s.rnd() * 0.4);
    s.room(0.08, 0.6, 0.6); return s.done(0.312);
  },
  /** Wood over grass; it simply comes to rest, without a knock. */
  crate() { const s = studio(0.9); for (let i = 0; i < 10; i++) s.noise(0.01 + i * 0.052 + s.rnd() * 0.008, 0.07, 420 + s.rnd() * 90, 300, 2.2, 0.26 * Math.min(1, (10 - i) / 4), fade(0.012, 0.026)); s.room(0.08, 0.6, 0.6); return s.done(0.263); },
  /** The gate slides into the earth or up again: only wood on wood, no note in it. */
  gate() {
    const s = studio(0.8);
    s.noise(0.01, 0.46, 260, 380, 1.3, 0.13, swell);
    for (let i = 0; i < 7; i++) s.noise(0.05 + i * 0.055 + s.rnd() * 0.012, 0.06, 520 + s.rnd() * 120, 380, 1.8, 0.09 * Math.sin(Math.PI * ((i + 1) / 8)), fade(0.01, 0.02));
    s.room(0.08, 0.6, 0.6); return s.done(0.115);
  },
  bump() { const s = studio(0.5); s.noise(0.01, 0.16, 260, 120, 0.9, 0.5, fade(0.004, 0.035)); s.noise(0.01, 0.06, 900, 500, 1, 0.1, fade(0.003, 0.012)); s.room(0.08, 0.6, 0.6); return s.done(0.419); },
  puff() { const s = studio(1); s.noise(0.01, 0.6, 900, 260, 0.7, 0.3, fade(0.03, 0.13)); s.room(0.12, 1, 0.7); return s.done(0.191); },
  right() { const s = studio(0.8); s.kalimba(0.01, NOTE.G5, 0.3); s.room(); return s.done(0.128); },
  pick() { const s = studio(0.5); s.noise(0.01, 0.1, 600, 1500, 1.2, 0.12, fade(0.01, 0.03)); s.glide(0.07, 0.09, 260, 620, 0.3, 0.035); s.room(0.1, 0.7, 0.6); return s.done(0.228); },
  knock() { const s = studio(0.8); for (const t of [0, 0.15, 0.3]) { s.noise(0.01 + t, 0.07, 520, 380, 2.4, 0.5, fade(0.002, 0.014)); s.noise(0.01 + t, 0.09, 210, 170, 1.6, 0.4, fade(0.003, 0.022)); } s.room(0.12, 0.7, 0.65); return s.done(0.586); },
  key() { const s = studio(1); [[0, NOTE.E5 * 2], [0.07, NOTE.G5 * 2], [0.13, NOTE.E5 * 2.25]].forEach(([t, f], i) => s.strike(0.01 + t, f, 0.12, [[1, 1, 0.12], [2.76, 0.2, 0.05]], 0.003, i * 0.2 - 0.2)); s.room(); return s.done(0.124); },
  heart() { const s = studio(1); s.marimba(0.01, NOTE.E4, 0.3); s.marimba(0.13, NOTE.C4, 0.3); s.room(); return s.done(0.196); },
  learned() { const s = studio(1.6); [NOTE.C5, NOTE.E5, NOTE.G5].forEach((f, i) => s.kalimba(0.01 + i * 0.1, f, 0.32, i * 0.2 - 0.2)); s.room(); return s.done(0.288); },
  bell() { const s = studio(1.6); for (const [t, f] of [[0, NOTE.E5], [0.24, NOTE.C5]]) s.strike(0.01 + t, f, 0.3, [[1, 1, 0.4], [2, 0.22, 0.2], [3.01, 0.07, 0.09]], 0.006); s.room(); return s.done(0.138); },
} as const;
export type Sound = keyof typeof SOUNDS;

/** One cricket, now and then. */
export function cricket(n: number): Stereo {
  const s = studio(0.9), f = n ? 4400 : 4000; for (let i = 0; i < 3; i++) s.glide(0.01 + i * 0.06, 0.045, f, f * 1.01, 0.013, 0.02);
  s.room(0.25, 1.3, 0.8); return s.done(0.039);
}
/** Made to be repeated: the end is laid over the beginning. */
function endless(long: number, more: number, [l, r]: Stereo): Stereo {
  const n = Math.round(long * RATE), out: Stereo = [new Float32Array(n), new Float32Array(n)], over = Math.round(more * RATE);
  for (let i = 0; i < n; i++) { out[0][i] = l[i] + (i < over ? l[n + i] ?? 0 : 0); out[1][i] = r[i] + (i < over ? r[n + i] ?? 0 : 0); }
  return out;
}
/** A whole meadow of crickets, far away and without a pause. */
export function crickets(): Stereo {
  const long = 8, more = 1.5, s = studio(long + more, 33);
  for (const [f, every, from, gain, pan] of [[3900, 0.5, 0, 1, -0.6], [4250, 0.4, 0.13, 0.7, 0.55], [4600, 0.64, 0.3, 0.55, 0.05], [3700, 0.8, 0.45, 0.6, 0.8]])
    for (let i = 0; i < Math.round(long / every); i++) { const t = 0.02 + from + i * every + s.rnd() * 0.02, v = gain * (0.75 + 0.25 * s.rnd()); for (let k = 0; k < 3; k++) s.glide(t + k * 0.055, 0.05, f, f * 1.008, 0.012 * v, 0.03, pan); }
  s.room(0.4, 1.4, 0.84); return endless(long, more, s.done(0.03, false));
}
/** Murmuring water. */
export function stream(): Stereo {
  const long = 7, more = 1.5, s = studio(long + more, 21), edge = (k: number) => { const t = k * (long + more); return Math.sqrt(Math.min(1, t / more, (long + more - t) / more)); };
  for (const pan of [-0.5, 0.5]) { s.noise(0, long + more, 620, 680, 0.8, 0.05, edge, pan); s.noise(0, long + more, 1900, 1750, 0.9, 0.014, edge, -pan); }
  for (let i = 0; i < 46; i++) { const f = 380 + Math.abs(s.rnd()) * 520; s.glide(0.1 + Math.abs(s.rnd()) * (long + more - 0.4), 0.09, f, f * 1.45, 0.007 + 0.007 * Math.abs(s.rnd()), 0.04, s.rnd() * 0.6); }
  return endless(long, more, s.done(0.06, false));
}
