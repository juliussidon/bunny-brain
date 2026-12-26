// Everything leafy: trees, bushes and hedges. Real little leaves on a dark core, lighter where the sun reaches them.
import { BufferAttribute, BufferGeometry, Color, CatmullRomCurve3, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ball, clamp, matte, mesh } from './shapes';

type Rand = () => number;
/** From the shade to the sunlit side. */
export type Leaves = readonly [string, string, string];
export const LEAVES = {
  fresh: ['#2c7a45', '#5cb552', '#b5e36f'], deep: ['#1d6150', '#38966a', '#86cf86'], hedge: ['#1f6b43', '#3f9c4f', '#93d165'],
  blossom: ['#c25f86', '#f297b4', '#ffdbe4'], berry: ['#256b45', '#3f9d55', '#8fd073'],
} satisfies Record<string, Leaves>;

const RIM = 10;
/** One leaf: round with a hint of a tip along +z, its rim bent down so that it hugs the crown. */
function leafShape(): BufferGeometry {
  const g = new BufferGeometry(), points = [0, 0.05, 0], index: number[] = [];
  for (let i = 0; i < RIM; i++) {
    const a = (i / RIM) * Math.PI * 2, tip = i === 0 ? 1.16 : 1;
    points.push(Math.sin(a) * 0.43, -0.045, Math.cos(a) * 0.5 * tip);
    index.push(0, 1 + i, 1 + ((i + 1) % RIM));
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(Array.from({ length: RIM + 1 }, () => [0, 1, 0]).flat()), 3)); // all alike: soft light instead of glitter
  g.setIndex(index);
  return g;
}
/** `face` = where the light thinks the leaf points: like the whole crown, so that it looks like one round shape. */
interface Spot { at: Vector3; out: Vector3; face?: Vector3; size: number; light: number }
const UP = new Vector3(0, 1, 0);
function leafy(spots: Spot[], tones: Leaves, rand: Rand): InstancedMesh {
  const m = new InstancedMesh(leafShape(), new MeshStandardMaterial({ roughness: 0.75, side: DoubleSide }), spots.length);
  const [dark, middle, light] = tones.map((c) => new Color(c)), color = new Color(), turn = new Quaternion(), tilt = new Quaternion(), matrix = new Matrix4(), side = new Vector3();
  spots.forEach(({ at, out, size, light: l }, i) => {
    side.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.55); // nearly flat on the crown: one soft shape instead of loose scraps
    tilt.setFromUnitVectors(UP, side.add(out).normalize()); turn.setFromAxisAngle(UP, rand() * 6.28);
    m.setMatrixAt(i, matrix.compose(at, tilt.multiply(turn), new Vector3(size, size, size)));
    const k = clamp(l + (rand() - 0.5) * (spots[i].face ? 0.09 : 0.15));
    m.setColorAt(i, k < 0.5 ? color.lerpColors(dark, middle, k * 2) : color.lerpColors(middle, light, k * 2 - 1));
  });
  if (spots.every((s) => s.face)) {
    m.geometry.setAttribute('face', new InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => s.face!.toArray())), 3));
    m.material.onBeforeCompile = (s) => {
      s.vertexShader = `attribute vec3 face;\n${s.vertexShader}`.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  transformedNormal = normalMatrix * face;');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = nonPerturbedNormal = normalize( vNormal );');
    };
  }
  m.receiveShadow = true; // the core throws the shadow
  return m;
}

/** Always the same row of random numbers. */
export const dice = (seed: number): Rand => { let s = seed * 7919 + 17; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

export type Blob = readonly [x: number, y: number, z: number, r: number];
/** A leafy cloud made of several round ones. */
export function clump(blobs: readonly Blob[], tones: Leaves, rand: Rand, leaf = 0.15): Group {
  const g = new Group(), spots: Spot[] = [], core = matte(tones[0]);
  const low = Math.min(...blobs.map(([, y, , r]) => y - r)), high = Math.max(...blobs.map(([, y, , r]) => y + r));
  const size = blobs.reduce((n, b) => n + b[3], 0), middle = blobs.reduce((v, [x, y, z, r]) => v.addScaledVector(new Vector3(x, y, z), r / size), new Vector3());
  for (const [x, y, z, r] of blobs) {
    g.add(mesh(new SphereGeometry(r * 0.93, 18, 14), core, x, y, z));
    const count = Math.round((r * r * 19) / (leaf * leaf));
    for (let i = 0; i < count; i++) {
      const up = 1 - (2 * (i + 0.5)) / count, a = i * 2.39996 + rand() * 0.5, w = Math.sqrt(1 - up * up);
      const out = new Vector3(Math.cos(a) * w, up, Math.sin(a) * w), at = out.clone().multiplyScalar(r * (0.95 + rand() * 0.1)).add(new Vector3(x, y, z));
      if (at.y < 0.02 || blobs.some((b) => b[0] !== x && at.distanceTo(new Vector3(b[0], b[1], b[2])) < b[3] * 0.86)) continue;
      spots.push({ at, out, face: at.clone().sub(middle).normalize().multiplyScalar(0.6).addScaledVector(out, 0.4).normalize(), size: leaf * (0.8 + rand() * 0.5), light: 0.1 + 0.42 * ((at.y - low) / (high - low)) + 0.38 * clamp(out.y * 0.8 + out.x * -0.2 + 0.35) });
    }
  }
  g.add(leafy(spots, tones, rand));
  return g;
}

/** Trimmed hedge: a soft box full of leaves, with small white flowers. */
export function hedge(rand: Rand, width = 0.96): Group {
  const g = new Group(), w = width / 2, h = 0.98, d = 0.42, spots: Spot[] = [];
  g.add(mesh(new RoundedBoxGeometry(width - 0.05, h - 0.02, d * 2 - 0.05, 4, 0.13), matte(LEAVES.hedge[0]), 0, h / 2 - 0.02, 0));
  const face = (n: number, make: () => [Vector3, Vector3]) => { for (let i = 0; i < n; i++) { const [at, out] = make(); spots.push({ at, out, size: 0.12 + rand() * 0.06, light: 0.08 + 0.45 * clamp(at.y / h) + (out.y > 0.5 ? 0.33 : 0.05) }); } };
  /** Rounds the edges off. */
  const round = (x: number, y: number, z: number): [Vector3, Vector3] => {
    const r = 0.13, inner = new Vector3(Math.max(-w + r, Math.min(w - r, x)), Math.min(h - r, y), Math.max(-d + r, Math.min(d - r, z))), out = new Vector3(x, y, z).sub(inner);
    if (out.lengthSq() < 1e-6) out.set(0, 1, 0); out.normalize();
    return [inner.addScaledVector(out, r + (rand() - 0.5) * 0.03), out];
  };
  const pm = () => (rand() * 2 - 1);
  face(150, () => round(pm() * w, h, pm() * d));
  for (const s of [-1, 1]) { face(130, () => round(pm() * w, rand() * h, s * d)); face(110, () => round(s * w, rand() * h, pm() * d)); }
  g.add(leafy(spots, LEAVES.hedge, rand));
  for (let i = 0; i < 5; i++) { const f = ball(0.032, '#ffffff', pm() * w * 0.8, 0.25 + rand() * 0.6, d + 0.03); f.castShadow = false; g.add(f); }
  return g;
}

export function bush(rand: Rand, size: number, tones: Leaves, flowers?: string): Group {
  const blobs: Blob[] = [[0, 0.24, 0, 0.36], [0.34, 0.16, 0.06, 0.25], [-0.32, 0.17, 0.04, 0.26], [0.1, 0.4, -0.06, 0.24]], g = clump(blobs, tones, rand, 0.105);
  if (flowers) for (let i = 0; i < 9; i++) { const [x, y, z, r] = blobs[i % 4], a = rand() * 3.1, up = 0.25 + rand() * 0.6, w = Math.sqrt(1 - up * up); const f = ball(0.037, flowers, x + Math.cos(a) * w * r * 1.06, y + up * r * 1.06, z + Math.sin(a) * w * r * 1.06); f.castShadow = false; g.add(f); }
  g.scale.setScalar(size); g.rotation.y = (rand() - 0.5) * 0.8;
  return g;
}

/** A slightly bent trunk with a branch and a crown of leaves. */
export function tree(rand: Rand, height: number, tones: Leaves): Group {
  const g = new Group(), bark = matte('#8d6146'), lean = (rand() - 0.5) * 0.24, h = height;
  const limb = (points: [number, number, number][], r: number) => {
    const t = new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 12, r, 9), p = t.getAttribute('position');
    const curve = new CatmullRomCurve3(points.map((q) => new Vector3(...q)));
    for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 10) / 12, c = curve.getPointAt(k), thin = 1.35 - 0.75 * k; p.setXYZ(i, c.x + (p.getX(i) - c.x) * thin, p.getY(i), c.z + (p.getZ(i) - c.z) * thin); }
    t.computeVertexNormals();
    g.add(mesh(t, bark));
  };
  limb([[0, -0.03, 0], [lean * 0.3, h * 0.3, 0.02], [lean, h * 0.72, 0]], 0.085);
  limb([[lean * 0.4, h * 0.34, 0], [0.17 + lean * 0.4, h * 0.5, 0.05], [0.27, h * 0.66, 0.08]], 0.042);
  const crown = clump([[lean, h * 0.86, 0, 0.46], [lean + 0.35, h * 0.72, 0.1, 0.31], [lean - 0.34, h * 0.74, 0.08, 0.32], [lean + 0.08, h * 0.86 + 0.33, 0.02, 0.3], [lean - 0.04, h * 0.76, 0.3, 0.29]], tones, rand, 0.125);
  g.add(crown);
  return g;
}
