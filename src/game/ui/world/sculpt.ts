// Modelling clay: round shapes that melt into each other become one smooth surface, with the coat painted on.
import { BufferAttribute, BufferGeometry, Color, Group, MeshPhysicalMaterial, SphereGeometry, Vector3, type Mesh } from 'three';
import { clamp, mesh } from './shapes';

type Triple = [number, number, number];
/** A lump of clay: signed distance, how softly it melts into the rest, and its bounds. */
interface Lump { at(x: number, y: number, z: number): number; soft: number; low: Triple; high: Triple }

const length = (a: number, b: number, c: number) => Math.sqrt(a * a + b * b + c * c); // much faster than Math.hypot
const mirrored = (l: Lump, both: boolean): Lump => (both ? { ...l, at: (x, y, z) => l.at(Math.abs(x), y, z), low: [-l.high[0], l.low[1], l.low[2]] } : l);
/** Egg with three radii. `both` = the same again on the other side. */
export function egg(c: Triple, r: Triple, soft = 0.05, both = false): Lump {
  return mirrored({ soft, low: [c[0] - r[0], c[1] - r[1], c[2] - r[2]], high: [c[0] + r[0], c[1] + r[1], c[2] + r[2]], at(x, y, z) {
    const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = length(a, b, d), g = length(a / r[0], b / r[1], d / r[2]);
    return g < 1e-6 ? -Math.min(...r) : (k * (k - 1)) / g;
  } }, both);
}
/** Limb from `a` to `b` with a radius at each end; `thin` flattens it from front to back. */
export function limb(a: Triple, b: Triple, r0: number, r1: number, soft = 0.05, both = false, thin = 1): Lump {
  const d: Triple = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) / thin], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, r = Math.max(r0, r1);
  return mirrored({ soft, low: [0, 1, 2].map((i) => Math.min(a[i], b[i]) - r) as Triple, high: [0, 1, 2].map((i) => Math.max(a[i], b[i]) + r) as Triple, at(x, y, z) {
    const p = x - a[0], q = y - a[1], s = (z - a[2]) / thin, k = clamp((p * d[0] + q * d[1] + s * d[2]) / l);
    return (length(p - d[0] * k, q - d[1] * k, s - d[2] * k) - r0 - (r1 - r0) * k) * (thin < 1 ? thin + (1 - thin) * 0.4 : 1);
  } }, both);
}

const known = new Map<string, Color>();
const tone = (hex: string) => { let c = known.get(hex); if (!c) known.set(hex, (c = new Color(hex))); return c; };
/** Brush: `paint(where, colour)`; `where` below 0 is inside the painted patch, in world units. */
export type Brush = (where: number, color: string, blur?: number) => void;
export type Coat = (x: number, y: number, z: number, brush: Brush) => void;
export interface Clay { geometry: BufferGeometry; /** Where a ray from inside meets the surface. */ hit(from: Triple, way: Triple): Vector3 }

const done = new Map<string, Clay>();
/** Finished shapes are kept: every animal is only modelled once. */
export function sculpt(name: string, base: string, lumps: Lump[], coat: Coat = () => {}, cell = 0.013): Clay {
  const old = done.get(name);
  if (old) return old;
  const field = (x: number, y: number, z: number, near = lumps) => {
    let d = 9;
    for (const l of near) { const e = l.at(x, y, z), k = l.soft, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
    return d;
  };
  const low = [0, 1, 2].map((i) => Math.min(...lumps.map((l) => l.low[i])) - 0.035), size = [0, 1, 2].map((i) => Math.ceil((Math.max(...lumps.map((l) => l.high[i])) + 0.035 - low[i]) / cell / 4) * 4 + 1);
  const [nx, ny, nz] = size, value = new Float32Array(nx * ny * nz).fill(1), id = (i: number, j: number, k: number) => i + nx * (j + ny * k), at = (n: number, i: number) => low[n] + i * cell;
  // Only blocks close to the surface are looked at closely, and only with the lumps that matter there
  const bx = Math.ceil(nx / 4), by = Math.ceil(ny / 4), matter: Lump[][] = [], block = (i: number, j: number, k: number) => (i >> 2) + bx * ((j >> 2) + by * (k >> 2));
  for (let k = 0; k < nz; k += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) {
    const x = at(0, i + 1.5), y = at(1, j + 1.5), z = at(2, k + 1.5), d = field(x, y, z), far = Math.abs(d) > cell * 7;
    const near = far ? lumps : lumps.filter((l) => l.at(x, y, z) - d < l.soft * 2 + cell * 11);
    matter[block(i, j, k)] = near;
    for (let c = k; c < Math.min(nz, k + 4); c++) for (let b = j; b < Math.min(ny, j + 4); b++) for (let a = i; a < Math.min(nx, i + 4); a++) value[id(a, b, c)] = far ? d : field(at(0, a), at(1, b), at(2, c), near);
  }
  // One point in every small cube the surface runs through, then faces between neighbouring cubes
  const points: number[] = [], normals: number[] = [], colors: number[] = [], index: number[] = [], own = new Int32Array(nx * ny * nz).fill(-1), n = new Vector3(), color = new Color(), e = cell * 0.4;
  const brush: Brush = (where, hex, blur = 0.014) => { const k = clamp(0.5 - where / blur); if (k > 0) color.lerp(tone(hex), k); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let inside = 0;
    for (let c = 0; c < 8; c++) if (value[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) inside++;
    if (!inside || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, count = 0;
    for (let c = 0; c < 8; c++) for (const axis of [1, 2, 4]) {
      if (c & axis) continue;
      const o = c | axis, u = value[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))], v = value[id(i + (o & 1), j + ((o >> 1) & 1), k + (o >> 2))];
      if (u < 0 === v < 0) continue;
      const t = u / (u - v); count++;
      sx += (c & 1) + (axis === 1 ? t : 0); sy += ((c >> 1) & 1) + (axis === 2 ? t : 0); sz += (c >> 2) + (axis === 4 ? t : 0);
    }
    const x = at(0, i + sx / count), y = at(1, j + sy / count), z = at(2, k + sz / count);
    const near = matter[block(i, j, k)], here = field(x, y, z, near);
    n.set(field(x + e, y, z, near) - here, field(x, y + e, z, near) - here, field(x, y, z + e, near) - here).normalize();
    own[id(i, j, k)] = points.length / 3; points.push(x, y, z); normals.push(n.x, n.y, n.z);
    color.copy(tone(base)); coat(x, y, z, brush); colors.push(color.r, color.g, color.b);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = value[id(i, j, k)] < 0;
    for (const [di, dj, dk, a, b, c] of [[1, 0, 0, id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j - 1, k)], [0, 1, 0, id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k - 1)], [0, 0, 1, id(i - 1, j - 1, k), id(i, j - 1, k), id(i - 1, j, k)]]) {
      if (value[id(i + di, j + dj, k + dk)] < 0 === inside) continue;
      const p = own[a], q = own[b], r = own[c], s = own[id(i, j, k)];
      if (inside) index.push(p, q, r, q, s, r); else index.push(p, r, q, q, r, s);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3)); geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3)); geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  geometry.setIndex(index);
  const clay: Clay = { geometry, hit(from, way) {
    const p = new Vector3(...from), w = new Vector3(...way).normalize();
    for (let i = 0; i < 400 && field(p.x, p.y, p.z) < 0; i++) p.addScaledVector(w, 0.002);
    return p;
  } };
  done.set(name, clay);
  return clay;
}

/** Short soft fur: the edges catch the light. */
export const coatOf = (clay: Clay, sheen = 0.45): Mesh => mesh(clay.geometry, new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.78, sheen, sheenRoughness: 0.45, sheenColor: new Color('#fff4e4') }));
const shiny = () => new MeshPhysicalMaterial({ color: '#17131c', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 });
/** Two shiny eyes on the surface, looking the way they point, each with a big and a small reflection. */
export function eyes(clay: Clay, from: Triple, way: Triple, r: number, ring?: string): Group {
  const g = new Group(), dark = shiny();
  for (const s of [-1, 1]) {
    const p = clay.hit(from, way), out = new Vector3(...way).normalize(), eye = new Group();
    const ballOf = (size: number, material: MeshPhysicalMaterial, x: number, y: number, z: number, deep = 0.32) => { const m = mesh(new SphereGeometry(size, 22, 16), material, x, y, z); m.scale.z = deep; m.castShadow = false; eye.add(m); };
    const white = new MeshPhysicalMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.3 });
    if (ring) ballOf(r * 1.32, new MeshPhysicalMaterial({ color: ring, roughness: 0.7 }), 0, 0, -r * 0.08, 0.28);
    ballOf(r, dark, 0, 0, 0); ballOf(r * 0.3, white, r * 0.28, r * 0.36, r * 0.26); ballOf(r * 0.14, white, -r * 0.32, -r * 0.3, r * 0.27);
    eye.scale.y = 1.12; eye.position.set(p.x * s, p.y, p.z); eye.lookAt(p.x * s + out.x * s, p.y + out.y, p.z + out.z);
    g.add(eye);
  }
  return g;
}
export function nose(clay: Clay, from: Triple, way: Triple, r: number, color = '#1d1820'): Mesh {
  const p = clay.hit(from, way), m = mesh(new SphereGeometry(r, 20, 14), new MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 0.8 }), p.x, p.y, p.z);
  m.scale.set(1.25, 0.88, 0.8); m.castShadow = false;
  return m;
}
