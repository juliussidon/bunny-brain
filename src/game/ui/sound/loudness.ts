// How loud a sound seems to the ear (as in broadcasting, ITU-R BS.1770: low tones count less, bright ones more), in dB.
import { RATE, type Stereo } from './synth.ts';

function filter(x: Float32Array, [b0, b1, b2, a0, a1, a2]: number[]): Float32Array {
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
function weigh(x: Float32Array) {
  const w = (2 * Math.PI * 1500) / RATE, A = 10 ** (4 / 40), c = Math.cos(w), al = Math.sin(w) / 1.42, r = 2 * Math.sqrt(A) * al;
  const shelf = [A * (A + 1 + (A - 1) * c + r), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - r), A + 1 - (A - 1) * c + r, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - r];
  const v = (2 * Math.PI * 38) / RATE, k = Math.cos(v), q = Math.sin(v), high = [(1 + k) / 2, -(1 + k), (1 + k) / 2, 1 + q, -2 * k, 1 - q];
  return filter(filter(x, shelf), high);
}
/** The loudest eighth of a second. */
export function loudness([l, r]: Stereo): number {
  const a = weigh(l), b = weigh(r), n = Math.round(RATE / 8), hop = Math.round(n / 4); let top = 0;
  for (let from = 0; from + n <= a.length; from += hop) { let e = 0; for (let i = from; i < from + n; i++) e += a[i] ** 2 + b[i] ** 2; top = Math.max(top, e / n); }
  return 10 * Math.log10(top + 1e-12);
}
