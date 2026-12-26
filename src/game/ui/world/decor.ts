// Small lovingly made things that fill empty corners. They only decorate: nothing here may look like a part of a task.
import {
  BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, Group, InstancedMesh, LatheGeometry, Matrix4,
  MeshStandardMaterial, Quaternion, RingGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, Euler, type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clump, dice, LEAVES } from './foliage';
import { boulder } from './island';
import { matte, mesh } from './shapes';
import { carrot } from './vegetables';

type Rand = () => number;
type Triple = [number, number, number];
const at = (p: Triple, turn: Triple = [0, 0, 0], size: Triple = [1, 1, 1]) => new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...size));
/** The same piece many times in one go, each a little lighter or darker. */
function many(geometry: BufferGeometry, material: Material, list: Matrix4[], rand: Rand, vary = 0.16): InstancedMesh {
  const m = new InstancedMesh(geometry, material, list.length), c = new Color();
  list.forEach((matrix, i) => { m.setMatrixAt(i, matrix); m.setColorAt(i, c.setScalar(1 - vary / 2 + rand() * vary)); });
  m.castShadow = m.receiveShadow = true;
  return m;
}
const plank = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.3);
const tube = (points: Triple[], r: number, color: string) => mesh(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 24, r, 8), matte(color));
const put = <T extends Group>(g: T, x: number, y: number, z: number, turn = 0, size = 1): T => { g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(size); return g; };

/** Trunk with ridged bark along y; `flare` widens the foot like roots do. */
function trunk(r: number, h: number, flare: number): BufferGeometry {
  const g = new CylinderGeometry(r, r, h, 72, 10, true), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), low = Math.max(0, 0.5 - (y / h + 0.5)) * 2;
    const k = 1 + 0.045 * Math.sin(a * 17 + Math.sin(y * 9) * 0.9) + 0.02 * Math.sin(a * 31 + y * 14) + flare * low ** 2 * (0.55 + 0.45 * Math.sin(a * 5 + 1));
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
}
/** Cut wood with year rings, facing up. */
function cut(r: number): Group {
  const g = new Group(), disc = mesh(new CircleGeometry(r, 40), matte('#e9c796')), rim = mesh(new TorusGeometry(r, r * 0.07, 8, 48), matte('#8a5f42'));
  g.add(disc, rim);
  for (const k of [0.2, 0.38, 0.55, 0.7, 0.85]) { const ring = mesh(new RingGeometry(r * k - 0.006, r * k + 0.006, 40), matte('#c4935f'), r * 0.04 * (1 - k), 0, 0.002); ring.castShadow = false; g.add(ring); }
  g.rotation.x = -Math.PI / 2;
  return g;
}
const moss = (rand: Rand, r: number) => { const m = clump([[0, 0, 0, r], [r * 0.8, -r * 0.1, r * 0.2, r * 0.7], [-r * 0.7, -r * 0.1, -r * 0.1, r * 0.66]], LEAVES.fresh, rand, 0.05); m.scale.y = 0.45; return m; };

export function fern(rand: Rand): Group {
  const g = new Group(), leaves: Matrix4[] = [], leaf = new SphereGeometry(0.05, 8, 6);
  for (let f = 0; f < 8; f++) {
    const a = f * 0.785 + rand() * 0.3, long = 0.3 + rand() * 0.12;
    for (let i = 0; i < 11; i++) {
      const k = (i + 1) / 11, out = long * k, y = 0.34 * Math.sin(k * 2.2) * (long / 0.36), wide = Math.sin(Math.min(1, k * 1.15 + 0.08) * Math.PI) * 0.8 + 0.25;
      for (const s of [-1, 1]) leaves.push(at([Math.cos(a) * out - Math.sin(a) * s * 0.034 * wide, y, Math.sin(a) * out + Math.cos(a) * s * 0.034 * wide], [0, -a + s * 0.95, 0], [0.95 * wide, 0.16, 0.3]));
    }
  }
  g.add(many(leaf, matte('#5fae52'), leaves, rand, 0.3));
  return g;
}

function snail(): Group {
  const g = new Group(), shell = matte('#d98f5c', { roughness: 0.5 }), skin = matte('#b98a68');
  g.add(mesh(new CapsuleGeometry(0.03, 0.15, 6, 12), skin, 0, 0.025, 0), mesh(new SphereGeometry(0.036, 14, 10), skin, 0.1, 0.06, 0));
  g.children[0].rotation.z = Math.PI / 2;
  const house = mesh(new SphereGeometry(0.082, 22, 16), shell, -0.015, 0.105, 0); house.scale.z = 0.62; g.add(house);
  for (const [r, w] of [[0.06, 0.03], [0.022, 0.034]]) { const t = mesh(new TorusGeometry(r, w, 12, 28), r > 0.03 ? shell : matte('#f0b27c', { roughness: 0.5 }), -0.015, 0.105, 0); g.add(t); }
  for (const s of [-1, 1]) { const stalk = mesh(new CapsuleGeometry(0.006, 0.05, 4, 6), skin, 0.12, 0.105, s * 0.016); stalk.rotation.set(s * 0.3, 0, -0.3); g.add(stalk, mesh(new SphereGeometry(0.011, 8, 6), matte('#2b1c24'), 0.13, 0.135, s * 0.026)); }
  return g;
}

function stump(rand: Rand): Group {
  const g = new Group(), top = cut(0.27), side = mesh(trunk(0.27, 0.42, 0.55), matte('#94674a'), 0, 0.19, 0);
  top.position.y = 0.4;
  const twig = mesh(new CylinderGeometry(0.045, 0.06, 0.16, 12), matte('#94674a'), 0.29, 0.24, 0.1), end = cut(0.045);
  twig.rotation.z = -0.95; end.position.set(0.355, 0.287, 0.1); end.rotation.set(-Math.PI / 2, 0.62, 0);
  g.add(side, top, twig, end, put(moss(rand, 0.1), -0.2, 0.33, 0.13), put(snail(), 0.03, 0.405, 0.04, 0.5, 1.1), put(fern(rand), -0.36, 0, 0.2, 0, 0.75));
  return g;
}

function log(rand: Rand): Group {
  const g = new Group(), body = new Group(), bark = mesh(trunk(0.21, 1.15, 0), matte('#8f6448'));
  const hole = mesh(new CircleGeometry(0.15, 32), matte('#3a2422')), rim = mesh(new RingGeometry(0.145, 0.215, 40), matte('#e2bd8c')), far = cut(0.2);
  hole.position.y = rim.position.y = 0.572; hole.rotation.x = rim.rotation.x = -Math.PI / 2; far.position.y = -0.57; far.rotation.x = Math.PI / 2;
  body.add(bark, hole, rim, far); body.rotation.z = -Math.PI / 2; body.position.y = 0.17;
  const stub = mesh(new CylinderGeometry(0.05, 0.065, 0.2, 12), matte('#8f6448'), -0.2, 0.42, 0.02), end = cut(0.05);
  stub.rotation.z = 0.3; end.position.set(-0.23, 0.518, 0.02);
  g.add(body, stub, end, put(moss(rand, 0.13), 0.16, 0.35, 0.02), put(fern(rand), -0.5, 0, 0.26, 0, 0.8), put(fern(rand), 0.42, 0, -0.26, 1, 0.9));
  const stone = boulder(rand, 0.09, 0.5); stone.position.set(0.2, 0.04, 0.32); g.add(stone);
  g.rotation.y = -0.42;
  return g;
}

function well(rand: Rand): Group {
  const g = new Group(), stones: Matrix4[] = [], shingles: Matrix4[] = [], wood = matte('#a06a42');
  for (let row = 0; row < 4; row++) for (let i = 0; i < 13; i++) { const a = ((i + (row % 2) / 2) / 13) * Math.PI * 2; stones.push(at([Math.cos(a) * 0.4, 0.07 + row * 0.128, Math.sin(a) * 0.4], [0, -a, (rand() - 0.5) * 0.08], [1, 0.94 + rand() * 0.1, 0.92 + rand() * 0.12])); }
  g.add(many(new RoundedBoxGeometry(0.17, 0.125, 0.19, 3, 0.04), matte('#b9c0c8'), stones, rand, 0.3));
  g.add(mesh(new CylinderGeometry(0.33, 0.33, 0.02, 32), matte('#3f9fc4', { roughness: 0.15 }), 0, 0.36, 0), mesh(new CylinderGeometry(0.335, 0.335, 0.34, 32, 1, true), matte('#5b6673', { side: 1 }), 0, 0.3, 0));
  for (const s of [-1, 1]) g.add(mesh(plank(0.085, 0.95, 0.085), wood, s * 0.41, 0.86, 0));
  // Winch, rope and bucket
  const winch = mesh(new CylinderGeometry(0.045, 0.045, 0.94, 16), matte('#c08a5a'), 0, 1.0, 0), coil = [-0.06, -0.03, 0, 0.03, 0.06].map((x) => { const t = mesh(new TorusGeometry(0.052, 0.014, 8, 20), matte('#e9d3a4'), x, 1.0, 0); t.rotation.y = Math.PI / 2; return t; });
  winch.rotation.z = Math.PI / 2;
  const bucket = new Group(), staves: Matrix4[] = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; staves.push(at([Math.cos(a) * 0.095, 0, Math.sin(a) * 0.095], [0, -a, -0.1])); }
  bucket.add(many(plank(0.022, 0.17, 0.052), matte('#c08a5a'), staves, rand, 0.25));
  for (const y of [-0.05, 0.05]) { const hoop = mesh(new TorusGeometry(0.108 + y * 0.1, 0.009, 8, 28), matte('#7b8794', { metalness: 0.4, roughness: 0.4 }), 0, y, 0); hoop.rotation.x = Math.PI / 2; bucket.add(hoop); }
  bucket.add(mesh(new TorusGeometry(0.1, 0.008, 8, 20, Math.PI), matte('#7b8794'), 0, 0.075, 0)); bucket.position.set(0, 0.68, 0.0);
  g.add(winch, ...coil, bucket, mesh(new CylinderGeometry(0.01, 0.01, 0.2, 8), matte('#e9d3a4'), 0, 0.88, 0));
  g.add(tube([[0.46, 1, 0], [0.54, 1, 0], [0.54, 0.9, 0.05], [0.62, 0.9, 0.05]], 0.016, '#6a4a34'));
  // Roof of overlapping shingles
  for (const s of [-1, 1]) for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
    const down = 0.05 + row * 0.115; shingles.push(at([(i - 4 + (row % 2 ? 0.25 : -0.25)) * 0.125, 1.6 - down * 0.78 + 0.012 * (4 - row), s * down * 0.95], [s * 0.6, 0, (rand() - 0.5) * 0.06], [1, 1, 0.95 + rand() * 0.12]));
  }
  g.add(many(new RoundedBoxGeometry(0.12, 0.028, 0.17, 2, 0.012), matte('#d9715a'), shingles, rand, 0.32), mesh(new CapsuleGeometry(0.035, 1.05, 6, 12), matte('#b95947'), 0, 1.625, 0));
  g.children[g.children.length - 1].rotation.z = Math.PI / 2;
  g.add(put(moss(rand, 0.09), 0.3, 0.52, 0.24), put(fern(rand), -0.52, 0, 0.26, 0, 0.7));
  g.rotation.y = -0.25;
  return g;
}

function pumpkin(r: number, color: string): Group {
  const g = new Group(), skin = matte(color, { roughness: 0.5 }), ribs: Matrix4[] = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ribs.push(at([Math.cos(a) * r * 0.5, r * 0.72, Math.sin(a) * r * 0.5], [0, -a, 0], [0.6, 0.78, 0.44])); }
  g.add(many(new SphereGeometry(r, 18, 14), skin, ribs, dice(3), 0.08), tube([[0, r * 1.3, 0], [0.01, r * 1.62, 0], [r * 0.3, r * 1.85, 0.01]], r * 0.11, '#6f8f45'));
  return g;
}
/** A big lobed leaf, lying nearly flat. */
const patchLeaf = (x: number, y: number, z: number, s: number, turn: number) => { const g = new Group(), m = matte('#5da84f'); for (const [a, r] of [[0, 1], [0.95, 0.8], [-0.95, 0.8], [2, 0.62], [-2, 0.62]]) { const l = mesh(new SphereGeometry(0.07, 12, 8), m, Math.cos(a) * 0.055 * r, 0, Math.sin(a) * 0.055 * r); l.scale.set(r, 0.16, r * 0.8); l.rotation.y = -a; g.add(l); } g.position.set(x, y, z); g.rotation.set(0.35, turn, 0.15); g.scale.setScalar(s); return g; };
function pumpkins(): Group {
  const g = new Group();
  g.add(put(pumpkin(0.23, '#f59b3a'), 0, 0, 0, 0.2), put(pumpkin(0.15, '#f7b552'), 0.4, 0, 0.12, 1), put(pumpkin(0.12, '#f2e3b8'), -0.31, 0, 0.21, 2));
  g.add(tube([[-0.5, 0.02, -0.02], [-0.3, 0.07, -0.12], [0.02, 0.03, -0.27], [0.32, 0.07, -0.16], [0.6, 0.02, -0.06], [0.68, 0.06, 0.08]], 0.014, '#6f9f4a'));
  for (const [x, y, z, s, t] of [[-0.46, 0.09, 0, 1.3, 0.4], [0.26, 0.13, -0.15, 1.5, 1.6], [0.62, 0.1, -0.03, 1.2, 2.6], [-0.16, 0.1, -0.27, 1.4, 4], [0.13, 0.07, 0.29, 1.1, 5]]) g.add(patchLeaf(x, y, z, s, t));
  return g;
}

function barrow(rand: Rand): Group {
  const g = new Group(), wood = matte('#c98f5c'), dark = matte('#8f5f3e'), sides: Matrix4[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) sides.push(at([0, 0.33 + i * 0.085, s * (0.2 + i * 0.022)], [s * 0.25, 0, 0], [0.92 + i * 0.05, 1, 1]));
  g.add(many(plank(0.68, 0.08, 0.03), wood, sides, rand, 0.24));
  for (const s of [-1, 1]) { const end = mesh(plank(0.03, 0.25, 0.44), wood, s * 0.34, 0.41, 0); end.rotation.z = -s * 0.22; g.add(end); }
  g.add(mesh(plank(0.64, 0.035, 0.4), dark, 0, 0.29, 0), mesh(new SphereGeometry(0.29, 24, 14), matte('#8b6042'), 0, 0.4, 0));
  g.children[g.children.length - 1].scale.set(1.05, 0.4, 0.68);
  for (const s of [-1, 1]) { g.add(tube([[-0.86, 0.42, s * 0.24], [-0.6, 0.34, s * 0.22], [0, 0.26, s * 0.17], [0.55, 0.17, s * 0.07]], 0.022, '#8f5f3e'), mesh(new CapsuleGeometry(0.031, 0.1, 6, 12), matte('#d9715a'), -0.82, 0.41, s * 0.238)); g.children[g.children.length - 1].rotation.z = 1.28; const leg = mesh(plank(0.045, 0.3, 0.045), dark, -0.3, 0.15, s * 0.19); leg.rotation.z = -0.12; g.add(leg); }
  const wheel = new Group(); wheel.add(mesh(new TorusGeometry(0.15, 0.026, 12, 36), dark), mesh(new CylinderGeometry(0.035, 0.035, 0.1, 14), matte('#7b8794', { metalness: 0.4, roughness: 0.4 })));
  wheel.children[1].rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) { const s = mesh(plank(0.28, 0.026, 0.022), wood); s.rotation.z = i * 0.785; wheel.add(s); }
  wheel.position.set(0.52, 0.17, 0); g.add(wheel);
  g.add(put(pumpkin(0.17, '#f59b3a'), 0.1, 0.42, 0.03), put(pumpkin(0.11, '#f7b552'), -0.17, 0.43, 0.09, 1), put(pumpkin(0.1, '#f2e3b8'), -0.08, 0.44, -0.12, 2));
  g.add(patchLeaf(0.27, 0.53, 0.12, 1, 1), patchLeaf(-0.27, 0.51, -0.03, 1.1, 3));
  g.rotation.y = 0.3;
  return g;
}

/** Wicker: rods with a band woven around them. */
function wicker(rand: Rand, r: number, h: number): Group {
  const g = new Group(), bits: Matrix4[] = [], rows = Math.round(h / 0.034);
  for (let row = 0; row < rows; row++) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, k = r * (0.8 + 0.2 * (row / rows)) + ((i + row) % 2 ? 0.011 : -0.004); bits.push(at([Math.cos(a) * k, 0.02 + row * 0.034, Math.sin(a) * k], [Math.PI / 2, 0, a])); }
  g.add(many(new CapsuleGeometry(0.018, r * 0.24, 4, 8), matte('#d2a062'), bits, rand, 0.3));
  const rim = mesh(new TorusGeometry(r * 1.02, 0.024, 10, 44), matte('#b57f45'), 0, h + 0.01, 0); rim.rotation.x = Math.PI / 2;
  g.add(rim, mesh(new CylinderGeometry(r * 0.96, r * 0.78, h * 0.86, 32), matte('#7d5535'), 0, h * 0.45, 0));
  const grip = mesh(new TorusGeometry(r * 1.02, 0.02, 10, 40, Math.PI), matte('#b57f45'), 0, h, 0); grip.scale.y = 1.15; g.add(grip);
  return g;
}
function basket(rand: Rand): Group {
  const g = wicker(rand, 0.25, 0.24);
  for (const [x, z, lean, turn] of [[-0.1, 0.05, 0.5, 0.4], [0.09, 0.09, -0.45, 1.6], [0, -0.09, 0.2, 2.6], [0.13, -0.05, -0.7, 4], [-0.13, -0.08, 0.75, 5]]) { const c = carrot(0.5); c.position.set(x, 0.29, z); c.rotation.set(0.25, turn, lean); g.add(c); }
  g.rotation.y = 0.5;
  return g;
}

const book = (color: string, x: number, y: number, z: number, turn: number) => { const g = new Group(); g.add(mesh(new RoundedBoxGeometry(0.32, 0.062, 0.23, 3, 0.012), matte(color)), mesh(plank(0.31, 0.044, 0.225), matte('#fff6e2'), 0.012, 0, 0.008), mesh(plank(0.03, 0.064, 0.232), matte('#ffd98a'), -0.09, 0.0005, 0)); return put(g, x, y, z, turn); };
function books(rand: Rand): Group {
  const g = new Group();
  g.add(book('#3f74c4', 0, 0.035, 0, 0.2), book('#d95f4c', 0.01, 0.099, 0, -0.15), book('#3f9d72', -0.015, 0.163, 0.01, 0.42));
  // One lies open in the grass
  for (const s of [-1, 1]) { const page = mesh(new RoundedBoxGeometry(0.2, 0.03, 0.26, 3, 0.012), matte('#fffaf0'), 0.42 + s * 0.098, 0.05, 0.17); page.rotation.z = s * 0.16; const cover = mesh(plank(0.215, 0.014, 0.28), matte('#6f55b8'), 0.42 + s * 0.1, 0.028, 0.17); cover.rotation.z = s * 0.16; g.add(cover, page); for (let i = 0; i < 5; i++) { const l = mesh(plank(0.13 - (i === 4 ? 0.05 : 0), 0.002, 0.009), matte('#b7a992'), 0.42 + s * 0.1, 0.0675, 0.08 + i * 0.044); l.rotation.z = s * 0.16; l.castShadow = false; g.add(l); } }
  g.add(put(fern(rand), -0.32, 0, -0.08, 0, 0.6));
  return g;
}

/** Mochi's blackboard; the drawing is a small network, like the one on the other side of the screen. */
function board(rand: Rand): Group {
  const g = new Group(), top = new Group(), wood = matte('#c08a5a'), chalk = matte('#f4f7ef', { roughness: 1 });
  for (const s of [-1, 1]) { const leg = mesh(plank(0.055, 1.16, 0.05), wood, s * 0.38, 0.55, 0.05); leg.rotation.set(-0.1, 0, s * -0.07); g.add(leg); }
  const back = mesh(plank(0.05, 1.1, 0.05), wood, 0, 0.52, -0.22); back.rotation.x = 0.28; g.add(back);
  top.add(mesh(plank(0.96, 0.64, 0.05), wood), mesh(plank(0.86, 0.54, 0.05), matte('#2f5d50', { roughness: 0.95 }), 0, 0, 0.008), mesh(plank(0.8, 0.035, 0.09), wood, 0, -0.33, 0.06));
  const nodes: [number, number][] = [[-0.28, 0.13], [-0.28, -0.12], [0, 0.005], [0.28, 0.005]];
  for (const [a, b] of [[0, 2], [1, 2], [2, 3]]) { const [x0, y0] = nodes[a], [x1, y1] = nodes[b], long = Math.hypot(x1 - x0, y1 - y0) - 0.13, l = mesh(plank(long, 0.013, 0.004), chalk, (x0 + x1) / 2, (y0 + y1) / 2, 0.036); l.rotation.z = Math.atan2(y1 - y0, x1 - x0); l.castShadow = false; top.add(l); }
  for (const [x, y] of nodes) { const n = mesh(new TorusGeometry(0.052, 0.0075, 6, 28), chalk, x, y, 0.035); n.castShadow = false; top.add(n); }
  for (const [x, c] of [[-0.2, '#ffffff'], [-0.1, '#ffd98a'], [0.24, '#ffb3cc']] as const) { const p = mesh(new CapsuleGeometry(0.013, 0.06, 4, 8), matte(c), x, -0.3, 0.08); p.rotation.z = Math.PI / 2; top.add(p); }
  top.position.set(0, 0.78, 0.09); top.rotation.x = -0.1;
  g.add(top, put(fern(rand), 0.52, 0, 0.1, 0, 0.7));
  g.rotation.y = 0.28;
  return g;
}

function mailbox(rand: Rand): Group {
  const g = new Group(), red = matte('#e2695a', { roughness: 0.45 }), head = new Group();
  g.add(mesh(plank(0.09, 0.62, 0.09), matte('#a9764c'), 0, 0.3, 0), mesh(plank(0.3, 0.04, 0.24), matte('#a9764c'), 0, 0.6, 0));
  const strut = mesh(plank(0.04, 0.2, 0.04), matte('#8f5f3e'), 0.09, 0.51, 0); strut.rotation.z = -0.8; g.add(strut);
  head.add(mesh(plank(0.44, 0.18, 0.27), red, 0, 0.09, 0));
  const roof = mesh(new CylinderGeometry(0.135, 0.135, 0.44, 32, 1, false, 0, Math.PI), red, 0, 0.17, 0); roof.rotation.set(0, 0, Math.PI / 2); head.add(roof);
  const door = mesh(new CircleGeometry(0.12, 32), matte('#f7ead2'), 0.222, 0.15, 0); door.rotation.y = Math.PI / 2; door.scale.y = 1.05; head.add(door, mesh(new SphereGeometry(0.016, 10, 8), matte('#ffc93d'), 0.232, 0.2, 0));
  const flag = mesh(plank(0.016, 0.22, 0.016), matte('#fff3dc'), -0.1, 0.28, 0.145); head.add(flag, mesh(plank(0.11, 0.065, 0.014), matte('#ffd05c'), -0.05, 0.36, 0.145));
  const hood = mesh(new TorusGeometry(0.137, 0.013, 8, 28, Math.PI), matte('#fff3dc'), 0.215, 0.17, 0); hood.rotation.y = Math.PI / 2; head.add(hood);
  head.position.y = 0.62; head.rotation.y = -0.75; g.add(head);
  // A parcel at its foot
  const parcel = new Group(); parcel.add(mesh(new RoundedBoxGeometry(0.28, 0.2, 0.22, 3, 0.016), matte('#d9a86c')), mesh(new RoundedBoxGeometry(0.288, 0.208, 0.03, 2, 0.006), matte('#f7ead2')), mesh(new RoundedBoxGeometry(0.03, 0.208, 0.228, 2, 0.006), matte('#f7ead2')));
  for (const s of [-1, 1]) { const loop = mesh(new TorusGeometry(0.036, 0.011, 8, 20), matte('#f7ead2'), s * 0.038, 0.122, 0); loop.rotation.set(0.5, 0, s * 0.5); parcel.add(loop); }
  g.add(put(parcel, 0.32, 0.1, 0.16, -0.35), put(fern(rand), -0.2, 0, 0.1, 0, 0.65));
  return g;
}

function hive(rand: Rand): Group {
  const g = new Group(), straw = matte('#e8bd68', { roughness: 0.95 }), wood = matte('#a9764c');
  g.add(mesh(plank(0.62, 0.045, 0.5), wood, 0, 0.25, 0)); for (const x of [-0.24, 0.24]) for (const z of [-0.18, 0.18]) g.add(mesh(plank(0.05, 0.24, 0.05), wood, x, 0.12, z));
  const ropes: Matrix4[] = [];
  for (let row = 0; row < 9; row++) { const k = row / 9, r = 0.235 * Math.sqrt(1 - k ** 2.4) + 0.012, y = 0.31 + row * 0.056, n = Math.max(8, Math.round(r * 110)); for (let i = 0; i < n; i++) { const a = ((i + row * 0.4) / n) * Math.PI * 2; ropes.push(at([Math.cos(a) * r, y, Math.sin(a) * r], [Math.PI / 2 + 0.35, 0, a], [1, 1, 1])); } }
  g.add(many(new CapsuleGeometry(0.031, 0.036, 4, 8), straw, ropes, rand, 0.22), mesh(new LatheGeometry([[0.001, 0.8], [0.09, 0.78], [0.17, 0.68], [0.22, 0.5], [0.235, 0.28]].reverse().map(([x, y]) => new Vector2(x, y)), 28), matte('#c79648')));
  const cap = mesh(new SphereGeometry(0.128, 24, 14), straw, 0, 0.77, 0); cap.scale.y = 0.55; g.add(cap, mesh(new SphereGeometry(0.036, 14, 10), straw, 0, 0.85, 0));
  const hole = mesh(new CircleGeometry(0.052, 24), matte('#3a2422'), 0, 0.37, 0.272), ring = mesh(new TorusGeometry(0.056, 0.013, 8, 26), matte('#b98540'), 0, 0.37, 0.27); g.add(hole, ring);
  for (const [x, y, z, t] of [[0.13, 0.52, 0.215, 0.4], [-0.15, 0.6, 0.165, -0.7], [0.1, 0.3, 0.265, 1.3]]) {
    const bee = new Group(), body = mesh(new SphereGeometry(0.026, 14, 10), matte('#ffcb3d')); body.scale.set(1.45, 1, 1); bee.add(body);
    for (const s of [-0.012, 0.014]) { const stripe = mesh(new TorusGeometry(0.0245, 0.005, 6, 18), matte('#3d2b26'), s, 0, 0); stripe.rotation.y = Math.PI / 2; bee.add(stripe); }
    bee.add(mesh(new SphereGeometry(0.017, 10, 8), matte('#3d2b26'), 0.036, 0.003, 0)); for (const s of [-1, 1]) { const wing = mesh(new SphereGeometry(0.022, 10, 8), matte('#ffffff', { transparent: true, opacity: 0.75 }), -0.006, 0.026, s * 0.018); wing.scale.set(0.8, 0.2, 1.1); wing.rotation.x = -s * 0.5; bee.add(wing); }
    g.add(put(bee, x, y, z, t, 1.15));
  }
  g.add(put(fern(rand), -0.42, 0, 0.12, 0, 0.7));
  g.rotation.y = 0.3;
  return g;
}

function picnic(rand: Rand): Group {
  const g = new Group(), light = matte('#fff3e2', { roughness: 0.95 }), red = matte('#ec8a80', { roughness: 0.95 }), a: Matrix4[] = [], b: Matrix4[] = [];
  for (let x = 0; x < 8; x++) for (let z = 0; z < 6; z++) ((x + z) % 2 ? a : b).push(at([(x - 3.5) * 0.14, 0.022 + 0.008 * Math.sin(x * 1.7 + z), (z - 2.5) * 0.14]));
  const cloth = new RoundedBoxGeometry(0.142, 0.02, 0.142, 2, 0.006); g.add(many(cloth, light, a, rand, 0.04), many(cloth, red, b, rand, 0.06));
  g.add(put(wicker(rand, 0.18, 0.17), -0.26, 0.03, -0.12, 0.6), mesh(new CylinderGeometry(0.13, 0.1, 0.018, 28), matte('#ffffff', { roughness: 0.3 }), 0.17, 0.046, 0.1));
  g.add(mesh(new LatheGeometry([[0.001, 0], [0.12, 0.004], [0.125, 0.04], [0.09, 0.075], [0.001, 0.09]].map(([x, y]) => new Vector2(x, y)), 28), matte('#d99a56'), 0.17, 0.055, 0.1));
  for (let i = 0; i < 6; i++) g.add(mesh(new SphereGeometry(0.021, 10, 8), matte('#7f6fc7'), 0.17 + Math.cos(i * 1.05) * 0.055, 0.138, 0.1 + Math.sin(i * 1.05) * 0.055));
  for (const [x, z] of [[0.38, -0.16], [0.12, -0.24]]) { const cup = mesh(new CylinderGeometry(0.045, 0.036, 0.09, 22), matte('#7fb8d9', { roughness: 0.35 }), x, 0.08, z), grip = mesh(new TorusGeometry(0.026, 0.008, 8, 18), matte('#7fb8d9', { roughness: 0.35 }), x + 0.05, 0.08, z); g.add(cup, grip, mesh(new CylinderGeometry(0.038, 0.038, 0.004, 20), matte('#8a5a3a'), x, 0.121, z)); }
  g.rotation.y = 0.2;
  return g;
}

function can(rand: Rand): Group {
  const g = new Group(), tin = matte('#7fb8c9', { roughness: 0.35, metalness: 0.25 }), edge = matte('#5f97aa', { roughness: 0.35, metalness: 0.25 });
  g.add(mesh(new LatheGeometry([[0.001, 0], [0.18, 0], [0.19, 0.02], [0.175, 0.3], [0.165, 0.32], [0.15, 0.31]].map(([x, y]) => new Vector2(x, y)), 36), tin), mesh(new CylinderGeometry(0.158, 0.158, 0.01, 28), matte('#4fa8d4', { roughness: 0.15 }), 0, 0.28, 0));
  for (const [y, r] of [[0.03, 0.19], [0.21, 0.181], [0.315, 0.166]]) { const hoop = mesh(new TorusGeometry(r, 0.01, 8, 40), edge, 0, y, 0); hoop.rotation.x = Math.PI / 2; g.add(hoop); }
  g.add(tube([[0.15, 0.08, 0], [0.27, 0.14, 0], [0.36, 0.3, 0], [0.45, 0.38, 0]], 0.03, '#7fb8c9'), tube([[-0.16, 0.05, 0], [-0.3, 0.12, 0], [-0.3, 0.32, 0], [-0.12, 0.45, 0], [0.1, 0.4, 0], [0.14, 0.31, 0]], 0.017, '#5f97aa'));
  const rose = mesh(new CylinderGeometry(0.075, 0.035, 0.06, 24), edge, 0.475, 0.405, 0); rose.rotation.z = -0.85; g.add(rose);
  g.add(put(fern(rand), -0.36, 0, -0.14, 0, 0.7));
  g.rotation.y = 0.35;
  return g;
}

/** How wide the shadow on the ground is, and how to build it. */
export const DECOR = {
  stump: [1, stump], log: [1.5, log], well: [1.35, well], pumpkins: [1.15, pumpkins], barrow: [1.35, barrow], basket: [0.75, basket], books: [0.9, books],
  board: [1, board], mailbox: [0.8, mailbox], hive: [0.95, hive], picnic: [1.3, picnic], can: [0.75, can],
} as const satisfies Record<string, readonly [number, (rand: Rand) => Group]>;
export type Decor = keyof typeof DECOR;
