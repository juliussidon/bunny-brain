// The same mushroom as in the 3D world, as a small picture: size and colour show the two values.
import type { Shroom } from '../../train/learn';

export const CAP = { pale: '#f1cd92', red: '#e0261c' };
type Look = Pick<Shroom, 'size' | 'red' | 'blue'>;
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const capColor = ({ red }: Look) => { const a = channels(CAP.pale), b = channels(CAP.red); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * red)).join(' ')})`; };
/** Berries: green, then red, then brown. The red part is exactly what counts as ripe. */
const RIPE: [number, string][] = [[0, '#5fae3a'], [0.27, '#a3c23e'], [0.35, '#ee3a34'], [0.65, '#cf1f2c'], [0.73, '#7a4a2c'], [1, '#4a3020']];
const RIPE_BLUE: typeof RIPE = [[0, '#5fae3a'], [0.27, '#7fb58c'], [0.35, '#4f8dff'], [0.65, '#3346d6'], [0.73, '#5d5348'], [1, '#3b332c']];
export function berryColor({ red, blue }: Look) {
  const RAMP = blue ? RIPE_BLUE : RIPE;
  const i = Math.max(1, RAMP.findIndex(([at]) => at >= red)), [[a, from], [b, to]] = [RAMP[i - 1], RAMP[i]], k = Math.min(1, Math.max(0, (red - a) / (b - a))), end = channels(to);
  return `rgb(${channels(from).map((v, n) => Math.round(v + (end[n] - v) * k)).join(', ')})`;
}
const zoom = ({ size }: Look) => 0.55 + size * 0.45;

export function picture(s: Look): string {
  const k = zoom(s);
  const flakes = s.red > 0.12 ? '<g fill="#fffaf0"><ellipse cx="-8" cy="-20" rx="2.600" ry="2.100"/><ellipse cx="1" cy="-27" rx="2.800" ry="1.900"/><ellipse cx="4" cy="-18" rx="2.200" ry="1.900"/><ellipse cx="11" cy="-21" rx="1.900" ry="2.200"/></g>' : '<path d="M-9-24q3-5 9-6" fill="none" stroke="#fffaf0" stroke-width="2" stroke-linecap="round" opacity=".7"/>';
  return `<svg class="shroom" viewBox="0 0 40 40" aria-hidden="true"><g transform="translate(20 37) scale(${k.toFixed(2)})"><path d="M-4.500-14c0 6-3 8-2.500 11q.5 3 7 3t7-3c.5-3-2.500-5-2.500-11z" fill="#fff3e2"/><path d="M-15-12.500q15 5 30 0l-3-2h-24z" fill="#e6cfa8"/><path d="M-17-15C-17-26-9-32 0-32s17 6 17 17q0 2.500-3 2.500-14 2.500-28 0-3 0-3-2.500z" fill="${capColor(s)}"/>${flakes}</g></svg>`;
}
export function berryPicture(s: Look): string {
  return `<svg class="shroom" viewBox="0 0 40 40" aria-hidden="true"><g transform="translate(20 37) scale(${zoom(s).toFixed(2)})"><circle cx="0" cy="-15" r="14" fill="${berryColor(s)}"/><ellipse cx="-5" cy="-19" rx="3.500" ry="2.500" fill="#fff" opacity=".45"/><path d="M0-27c-5-1-8 0-10 3 4 2 8 1 10-3zM0-27c5-1 8 0 10 3-4 2-8 1-10-3zM0-26v-7" fill="#4f9a4a" stroke="#4f9a4a" stroke-width="1.500"/></g></svg>`;
}
export function drawBerry(ctx: CanvasRenderingContext2D, s: Look, x: number, y: number, scale = 0.62) {
  ctx.fillStyle = berryColor(s); ctx.beginPath(); ctx.arc(x, y, 12 * zoom(s) * scale, 0, 7); ctx.fill();
}
/** On the map, standing at (x, y). */
export function drawShroom(ctx: CanvasRenderingContext2D, s: Look, x: number, y: number, scale = 0.62) {
  const k = zoom(s) * scale;
  ctx.fillStyle = '#fff3e2'; ctx.fillRect(x - 4 * k, y - 3 * k, 8 * k, 15 * k);
  ctx.fillStyle = capColor(s); ctx.beginPath(); ctx.arc(x, y, 16 * k, Math.PI, 0); ctx.closePath(); ctx.fill();
}
