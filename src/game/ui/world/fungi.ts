// Mushrooms of all kinds share one shape: a stem with a skirt, a curved cap with gills below, and flakes on top.
import { BufferAttribute, BufferGeometry, Color, Group, LatheGeometry, Matrix4, InstancedMesh, MeshPhysicalMaterial, Quaternion, SphereGeometry, Vector2, Vector3, type Material } from 'three';
import { matte, mesh } from './shapes';

const CURVE: [number, number][] = [[0.001, 0.2], [0.05, 0.196], [0.1, 0.18], [0.146, 0.15], [0.18, 0.108], [0.2, 0.06], [0.206, 0.02], [0.2, -0.008], [0.186, -0.014], [0.17, -0.002]];
type Tint = [number, number, number];
/** Lathe with shading painted in. */
function shaded(points: [number, number][], shade: (y: number, a: number) => Tint, sides = 40): BufferGeometry {
  const g = new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)).reverse(), sides), p = g.getAttribute('position'), c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.set(shade(p.getY(i), Math.atan2(p.getZ(i), p.getX(i))), i * 3);
  g.setAttribute('color', new BufferAttribute(c, 3));
  return g;
}
/** Like a fresh bun: toasted on top, light towards the edge, with fine lines and a pale lip. */
const bun = (y: number, a: number): Tint => {
  const top = Math.min(1, Math.max(0, (y - 0.03) / 0.16)) ** 1.3, low = Math.min(1, Math.max(0, 1 - y / 0.075)), line = 1 + low * 0.05 * Math.cos(a * 30), lip = y < 0.004 ? 1.12 : 1;
  return [1.03 - 0.22 * top, 1.02 - 0.5 * top, 1 - 0.74 * top].map((v) => v * line * lip) as Tint;
};
const smooth = (points: [number, number][], steps: number): [number, number][] => { // rounds a rough outline off
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))], out: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < steps; k++) { const t = k / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)) as [number, number]); }
  return [...out.map(([x, y]): [number, number] => [Math.max(0.001, x), y]), points[points.length - 1]];
};
export interface Fungus { group: Group; hat: Group; flakes: InstancedMesh }
/** `cap` and `gills` bring their own colour; the cap needs vertexColors. */
export function fungus(cap: Material, gills: Material, stem: Material, seed = 1, tall = 1): Fungus {
  const group = new Group(), hat = new Group(), h = 0.25 * tall;
  const foot = mesh(new LatheGeometry(smooth([[0.001, -0.02], [0.07, -0.015], [0.088, 0.03], [0.07, 0.09 * tall], [0.054, 0.17 * tall], [0.056, h + 0.03]], 5).map(([x, y]) => new Vector2(x, y)), 26), stem);
  const skirt = mesh(new LatheGeometry(smooth([[0.055, h - 0.035], [0.075, h - 0.05], [0.098, h - 0.078], [0.09, h - 0.08], [0.056, h - 0.05]], 4).map(([x, y]) => new Vector2(x, y)).reverse(), 30), stem);
  const top = mesh(shaded(smooth(CURVE, 4), bun, 90), cap);
  // Gills: many fine folds, darker in between
  const under = mesh(shaded([[0.185, 0], [0.14, 0.014], [0.09, 0.022], [0.04, 0.02]], (_, a) => { const v = Math.round(((a + Math.PI) / (Math.PI * 2)) * 80) % 2 ? 0.72 : 1; return [v, v, v]; }, 80), gills);
  const flakes = new InstancedMesh(new SphereGeometry(1, 12, 8), matte('#fffaf0'), 13), up = new Vector3(0, 1, 0);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.39996 + seed, r = i ? 0.045 + 0.137 * Math.sqrt(i / 13) : 0.012, n = CURVE.findIndex(([x]) => x > r), [x0, y0] = CURVE[n - 1], [x1, y1] = CURVE[n], k = (r - x0) / (x1 - x0), slope = new Vector3(Math.cos(a) * (y0 - y1), x1 - x0, Math.sin(a) * (y0 - y1)).normalize();
    const size = 0.013 + 0.014 * (((i * 5 + Math.round(seed * 3)) % 7) / 6);
    flakes.setMatrixAt(i, new Matrix4().compose(new Vector3(Math.cos(a) * r, y0 + (y1 - y0) * k, Math.sin(a) * r), new Quaternion().setFromUnitVectors(up, slope), new Vector3(size * 1.15, size * 0.5, size)));
  }
  hat.position.y = h; hat.add(top, under, flakes); hat.rotation.set(0.05 * Math.sin(seed * 5), 0, 0.09 * Math.sin(seed * 3));
  group.add(foot, skirt, hat);
  return { group, hat, flakes };
}
export const capSkin = (color: string | Color) => new MeshPhysicalMaterial({ color, vertexColors: true, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35 });
export const gillSkin = () => matte('#ffeacb', { vertexColors: true });
export const stemSkin = () => matte('#fff3e0');
