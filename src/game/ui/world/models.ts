// All models are built from simple shapes in code: no files to load, no licences.
// Style: soft and rounded, a small meadow island in the morning mist.
import {
  AdditiveBlending, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, Group, InstancedMesh, LatheGeometry,
  Material, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Quaternion, RingGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cratesOf, gateClosed, groundAt, lampsAt, startLane } from '../../sim/run';
import type { Level, Step } from '../../sim/types';
import { bush, hedge, LEAVES, tree, type Leaves, dice } from './foliage';
import { capSkin, fungus, gillSkin, stemSkin } from './fungi';
import { blade, boulder, cliff, grass, outline, sod, turf, underside } from './island';
import { fuse } from './fuse';
import { contact, type Patch } from './ground';
import { litSkin, shine } from './lights';
import { glow, mesh } from './shapes';
import { DECOR, type Decor } from './decor';
import { SCENERY } from './scenery';
import { LAMP_Z, lampOffsets } from './spots';
import { carrot } from './vegetables';
import { banks, buildStream, CUT, GUESTS, pondEdge, pondShape, pool, puddle, wet, type Course } from './water';

/** Height of one crate, the unit of `y` in the simulation. */
export const LEVEL_HEIGHT = 0.78;
/** Seconds until the winner has the carrot, and where its paws hold it, seen from its feet. */
export const CATCH = 0.42;
const PAWS = { x: 0.25, y: 0.56, z: 0.36 };
const GRASS = -0.05;                       // the stepping stones stand out a little; their top is at 0

/** Lanes lie side by side; the rabbit's left is away from the camera. */
export const laneZ = (level: Level, lane: number) => lane - startLane(level);

const PETALS = { white: new Color('#ffffff'), pink: new Color('#ffb3cc'), lilac: new Color('#c9b8ff'), yellow: new Color('#ffe07a') };
/** Same level, same decoration: a tiny seeded random generator. */
function randomFor(seed: number) {
  let s = seed * 7919 + 17;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
const matte = (color: string, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.82, ...extra });

function instances(geometry: BufferGeometry, material: Material, matrices: Matrix4[], tint?: (i: number) => Color): InstancedMesh {
  const m = new InstancedMesh(geometry, material, matrices.length);
  matrices.forEach((matrix, i) => { m.setMatrixAt(i, matrix); if (tint) m.setColorAt(i, tint(i)); });
  m.castShadow = m.receiveShadow = true;
  return m;
}
const Y = new Vector3(0, 1, 0);
const place = (x: number, y: number, z: number, scale: [number, number, number] = [1, 1, 1], turn = 0) =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(Y, turn), new Vector3(...scale));

function rock(rand: () => number): Group {
  const g = new Group(), big = boulder(rand, 0.4, 0.75, 0.88), small = boulder(rand, 0.15, 0.4), pebble = boulder(rand, 0.09, 0);
  big.position.y = 0.24; big.rotation.y = rand() * 6; small.position.set(0.32, 0.06, 0.25); pebble.position.set(-0.3, 0.03, 0.3);
  g.add(big, small, pebble);
  return g;
}

function mushroom(size: number, color: string): Group {
  const g = new Group();
  g.add(fungus(capSkin(color), gillSkin(), stemSkin(), size * 7 + color.length, 0.8).group);
  g.scale.setScalar(size);
  return g;
}

function burrow(rand: () => number, wind: { value: number }): Group {
  const g = new Group(), dome = new SphereGeometry(0.92, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), wood = matte('#a9683a'), stone = matte('#cfd3d6');
  const mound = mesh(dome, turf()); mound.scale.set(1, 0.92, 0.82);
  // Grass and flowers on the roof
  const blades: Matrix4[] = [], up = new Vector3(0, 1, 0), lean = new Quaternion(), turn = new Quaternion();
  for (let i = 0; i < 420; i++) {
    const a = rand() * 6.28, h = 0.16 + rand() * 0.84, w = Math.sqrt(1 - h * h), n = new Vector3(Math.cos(a) * w, h, Math.sin(a) * w), at = new Vector3(n.x * 0.92, n.y * 0.846, n.z * 0.754);
    if (at.z > 0.5 && Math.abs(at.x) < 0.5 && at.y < 0.72) continue;
    lean.setFromUnitVectors(up, n.lerp(up, 0.5).normalize()).multiply(turn.setFromAxisAngle(up, rand() * 6.28));
    const size = 0.09 + rand() * 0.1; blades.push(new Matrix4().compose(at, lean, new Vector3(1, size, size)));
  }
  g.add(mound, instances(blade(), grass(wind), blades));
  for (let i = 0; i < 6; i++) { const a = 1 + i * 0.9, f = mesh(new SphereGeometry(0.035, 10, 8), matte(['#ffffff', '#ffd1dc', '#ffe27a'][i % 3]), Math.cos(a) * 0.52, 0.76, Math.sin(a) * 0.36); f.castShadow = false; g.add(f); }
  // Round door with a frame of wood and a ring of stones, light inside
  const door = new Group();
  door.position.set(0, 0.27, 0.76); door.rotation.x = -0.24;
  const hole = mesh(new CircleGeometry(0.36, 48), new MeshBasicMaterial({ color: '#2b1822' })), inside = mesh(new CircleGeometry(0.27, 40), new MeshBasicMaterial({ color: '#4d2a2a' }), 0, -0.05, 0.004), lit = glow('#ffab52', 0.62, 0.5);
  hole.castShadow = inside.castShadow = false; lit.position.set(0, -0.06, 0.03);
  door.add(hole, inside, lit, mesh(new TorusGeometry(0.37, 0.06, 14, 48), wood, 0, 0, 0.01));
  for (let i = 0; i < 11; i++) { const a = -0.35 + (i / 10) * (Math.PI + 0.7), s = mesh(new RoundedBoxGeometry(0.15, 0.13, 0.15, 3, 0.045), stone, Math.cos(a) * 0.485, Math.sin(a) * 0.485, -0.02); s.rotation.z = a + (rand() - 0.5) * 0.25; s.scale.setScalar(0.88 + rand() * 0.24); door.add(s); }
  // A crooked little chimney
  const pipe = mesh(new CylinderGeometry(0.075, 0.09, 0.34, 14), matte('#c9795a'), -0.4, 0.82, -0.12), top = mesh(new CylinderGeometry(0.105, 0.105, 0.06, 14), matte('#a55a44'), -0.42, 1.0, -0.12);
  pipe.rotation.z = top.rotation.z = 0.1;
  const vent = new Object3D(); vent.name = 'chimney'; vent.position.set(-0.425, 1.05, -0.12); // smoke rises here
  g.add(door, pipe, top, vent);
  g.rotation.y = 0.35;
  return g;
}

function crate(): Group {
  const g = new Group();
  const size = LEVEL_HEIGHT - 0.02, h = size / 2;
  const wood = matte('#d99a5b'), frame = matte('#a9683a');
  g.add(mesh(new RoundedBoxGeometry(size - 0.06, size - 0.06, size - 0.06, 4, 0.04), wood, 0, h, 0));
  const beam = (w: number, hh: number, d: number, x: number, y: number, z: number) => g.add(mesh(new RoundedBoxGeometry(w, hh, d, 3, 0.025), frame, x, y, z));
  for (const y of [0.06, size - 0.06]) for (const s of [-1, 1]) { beam(size, 0.12, 0.09, 0, y, s * (h - 0.045)); beam(0.09, 0.12, size, s * (h - 0.045), y, 0); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) beam(0.11, size, 0.11, x * (h - 0.055), h, z * (h - 0.055));
  g.add(contact([{ x: 0, y: 0, z: 0, w: 1.12 }], 0.5));
  return g;
}

function gate(): { group: Group; bars: Group; paint(color: Color): void } {
  const group = new Group(), bars = new Group();
  const wood = matte('#b9774a'), pale = matte('#f1dcc0'), soft = new Color(), white = new Color('#ffffff');
  const light = litSkin('#ff5a4a'), lights: ReturnType<typeof shine>[] = [], iron = matte('#59463c');
  for (const z of [-0.54, 0.54]) {
    group.add(mesh(new RoundedBoxGeometry(0.17, 1.02, 0.17, 3, 0.035), wood, 0, 0.46, z), mesh(new RoundedBoxGeometry(0.24, 0.12, 0.24, 3, 0.03), matte('#aab3bc'), 0, 0.02, z), mesh(new RoundedBoxGeometry(0.23, 0.06, 0.23, 3, 0.02), iron, 0, 0.99, z));
    const lamp = mesh(new SphereGeometry(0.125, 26, 20), light.material, 0, 1.15, z), halo = shine(0.95, 1.15, 0);
    lamp.castShadow = false; halo.group.position.z = z; lights.push(halo);
    group.add(lamp, halo.group, mesh(new CylinderGeometry(0.085, 0.06, 0.05, 18), iron, 0, 1.04, z), mesh(new CylinderGeometry(0.02, 0.05, 0.03, 14), iron, 0, 1.275, z));
  }
  for (const y of [0.26, 0.66]) bars.add(mesh(new RoundedBoxGeometry(0.055, 0.1, 0.92, 3, 0.02), wood, 0.03, y, 0));
  [0.74, 0.82, 0.86, 0.82, 0.74].forEach((h, i) => { const z = -0.36 + i * 0.18; bars.add(mesh(new RoundedBoxGeometry(0.05, h, 0.135, 3, 0.02), pale, -0.02, 0.06 + h / 2, z)); });
  group.add(bars);
  return { group, bars, paint(color) { light.set(0.85, `#${color.getHexString()}`, `#${soft.copy(color).lerp(white, 0.06).getHexString()}`); for (const l of lights) { l.tint(color); l.set(1, 0.24); } } };
}

/** A key, lying flat along x. */
export function doorKey(): Group {
  const g = new Group(), gold = matte('#ffc93d', { roughness: 0.25, metalness: 0.35, emissive: '#a86b00', emissiveIntensity: 0.35 });
  g.add(mesh(new TorusGeometry(0.12, 0.042, 14, 28), gold, -0.18, 0, 0), mesh(new CapsuleGeometry(0.036, 0.36, 8, 14), gold, 0.12, 0, 0));
  g.children[1].rotation.z = Math.PI / 2;
  for (const [x, h] of [[0.2, 0.12], [0.29, 0.15]]) g.add(mesh(new RoundedBoxGeometry(0.05, h, 0.05, 3, 0.015), gold, x, -h / 2, 0));
  return g;
}

/** Mushroom that lights up; `glow` is 0 to 1. */
function lampMushroom(seed: number): { group: Group; set(glow: number): void } {
  const cap = litSkin('#5d6485', true), gills = litSkin('#8d8fa8', true), { group, hat, flakes } = fungus(cap.material, gills.material, stemSkin(), seed, 1.15), light = shine(0.95, 0.36, 0.95);
  const spots = flakes.material as MeshStandardMaterial, pale = new Color('#fffbe8'), dull = new Color('#a9adc4');
  spots.emissive.set('#fff2b8');
  group.add(light.group);
  // Off: small, slate blue, cap hanging. On: cap lifts and glows from inside.
  return { group, set(k) { cap.set(k * 0.8, '#ff7f12', '#ffcf4d'); gills.set(k * 1.1, '#ffb347', '#ffd98a'); light.set(k, 0.42); spots.color.lerpColors(dull, pale, k); spots.emissiveIntensity = k * 0.9; hat.scale.set(0.86 + k * 0.16, 0.92 + k * 0.1, 0.86 + k * 0.16); } };
}

export interface Land {
  group: Group; length: number;
  /** Edges of the island. */
  back: number; front: number;
  /** Highest point, so the camera can fit everything. */
  top: number;
  animate(seconds: number, dt: number): void;
  setGoalVisible(visible: boolean, lane?: number): void;
  /** The carrot at the end of a lane jumps up (0 to 1), then drops into the winner's paws. */
  tossGoal(lane: number, up: number): void;
  dropGoal(lane: number): void;
  /** Gates and mushrooms as they are at this step. */
  /** True if a gate right in front of `x` opens or closes now. */
  begin(t: number, x?: number): boolean;
  /** Things the rabbit moves during a step; `p` runs from 0 to 1. */
  progress(step: Step, p: number): void;
  reset(): void;
}

export function buildLand(level: Level): Land {
  const rand = randomFor(level.id);
  const group = new Group();
  const length = level.rows[0].length;
  const cells = level.rows.flatMap((row, lane) => [...row].map((tile, x) => ({ tile, x, lane, z: laneZ(level, lane) })));
  const farLane = laneZ(level, 0), nearLane = laneZ(level, level.rows.length - 1);
  // What lies beside the path needs room between the path and the scenery
  const { left, right } = level.edges ?? {};
  const farScene = farLane - (left ? 1.1 : 0), nearScene = nearLane + (right ? 1.1 : 0);
  const BACK = farScene - 2.55, FRONT = right === 'cliff' ? nearLane + 0.6 : nearScene + 2.05;
  const cx = (length - 1) / 2, cz = (BACK + FRONT) / 2;
  const width = length + 0.9, depth = FRONT - BACK;
  const between = (a: number, b: number) => a + rand() * (b - a);

  // The island: meadow, earth, rock underneath
  // A ravine on the far side splits it in two; a ravine on the near side is simply where it ends.
  const parts = left === 'cliff' ? [[BACK, farScene - 0.55], [farLane - 0.6, FRONT]] : [[BACK, FRONT]];

  // A higher part of the island. It ends right in front of the path, so it never hides the rabbit.
  const ledge = level.ledgeFrom ?? Infinity, ledgeFront = 0.56;
  const heightAt = (x: number, z: number) => (x > ledge - 0.5 && z < ledgeFront ? 2 * LEVEL_HEIGHT : 0);
  if (level.ledgeFrom !== undefined) {
    const from = ledge - 0.5, w = length - 0.22 - from, d = ledgeFront - BACK - 0.12, z = (ledgeFront + BACK + 0.12) / 2;
    group.add(cliff(from + 0.06, from + w - 0.06, z - d / 2 + 0.06, z + d / 2 - 0.06, 0.45, GRASS - 0.1, GRASS + 2 * LEVEL_HEIGHT - 0.12, level.id));
    group.add(mesh(sod(outline(from, from + w, z - d / 2, z + d / 2, 0.5), [], 0.26, 0.09, GRASS + 2 * LEVEL_HEIGHT), turf()));
  }

  // Water: a stream across the island, or a pond with lily pads
  const wind = { value: 0 }, courses: Course[] = []; // the clock for wind and water
  const streams = [...new Set(cells.filter((c) => c.tile === 'S' || c.tile === 'o').map((c) => c.x))].sort((a, b) => a - b);
  if (streams.length) {
    const lo = streams[0] - 0.5, hi = streams[streams.length - 1] + 0.5;
    courses.push({ flow: 'z', from: BACK, to: FRONT, lo, hi, calm: [farLane - 0.62, nearLane + 0.62], bend: lo + hi < length ? 1 : -1 });
  }
  for (const [side, z, outer] of [[left, farLane - 1.02, -1], [right, nearLane + 1.02, 1]] as const) if (side === 'stream') courses.push({ flow: 'x', from: cx - width / 2, to: cx + width / 2, lo: z - 0.46, hi: z + 0.46, calm: [0, 0], bend: 0, outer });
  const rivers = courses.map((c, i) => buildStream(c, GUESTS[(level.id + i) % GUESTS.length], rand, GRASS, wind)); // neighbouring levels never look alike
  for (const r of rivers) group.add(r.group);
  const lilies = Object.keys(level.lamps ?? {}).map(Number);
  const pond = lilies.length ? { x0: lilies[0] - 0.55, x1: lilies[lilies.length - 1] + 0.5, z0: -0.58, z1: 0.62 } : null;
  if (pond) {
    const { x0, x1, z0, z1 } = pond;
    const bed = mesh(sod(pondShape(x0, x1, z0, z1, 0.3), [], 0.3, 0.02, GRASS - 0.09), matte('#dcbf8b')), r = (z1 - z0) / 2;
    group.add(bed, pool(pondShape(x0, x1, z0, z1, 0.1), x0 + r, x1 - r, (z0 + z1) / 2, GRASS - 0.035, wind), pondEdge(x0 + 0.3, x1 - 0.3, z1 + 0.14, rand, GRASS));
  }
  const inWater = (x: number, z: number, margin: number) => courses.some((c) => wet(c, x, z, margin)) || (!!pond && x > pond.x0 - margin && x < pond.x1 + margin && z > pond.z0 - margin && z < pond.z1 + margin);

  // The meadow, cut open where there is water, and the rock below it
  const X0 = cx - width / 2, X1 = cx + width / 2, sorted = [...courses].sort((a, b) => a.lo - b.lo);
  for (const [z0, z1] of parts) {
    const round = left === 'cliff' && z1 === FRONT ? 0.4 : 1.35, flow = sorted[0]?.flow ?? 'z';
    const [s0, s1, t0, t1] = flow === 'z' ? [X0, X1, z0, z1] : [z0, z1, X0, X1], r = Math.min(round, (s1 - s0) * 0.47, (t1 - t0) * 0.47);
    const edge = (course: Course | undefined, sign: 1 | -1): [number, number][] => {
      if (course) return Array.from({ length: 41 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / 40, [lo, hi] = banks(course, t); return [sign > 0 ? hi + CUT : lo - CUT, t]; });
      const s = sign > 0 ? s0 : s1, arc = (c: number, a: (q: number) => number): [number, number][] => Array.from({ length: 11 }, (_, i) => { const q = a(i / 10) * (Math.PI / 2); return [s + sign * r * (1 - Math.sin(q)), c + (c > (t0 + t1) / 2 ? 1 : -1) * r * Math.cos(q)]; });
      return [...arc(t0 + r, (q) => q), ...arc(t1 - r, (q) => 1 - q)];
    };
    for (let i = 0; i <= sorted.length; i++) {
      const points = [...edge(sorted[i - 1], 1), ...edge(sorted[i], -1).reverse()].map(([s, t]) => (flow === 'z' ? [s, t] : [t, s]) as [number, number]);
      const here = pond && points.some(([x]) => x < pond.x0) && points.some(([x]) => x > pond.x1);
      group.add(mesh(sod(points, here ? [pondShape(pond.x0, pond.x1, pond.z0, pond.z1, CUT)] : [], 0.3, 0.1, GRASS), turf()));
    }
    group.add(underside(X0, X1, z0, z1, round, GRASS - 0.2, level.id * 3.1));
  }

  // Stepping stones
  const pad = new RoundedBoxGeometry(0.9, 0.2, 0.9, 5, 0.09);
  const paved = cells.filter(({ tile, x }) => tile !== 'S' && tile !== 'o' && !level.lamps?.[x]);
  const stones = paved.map(({ x, z }) => place(x, groundAt(level, x) * LEVEL_HEIGHT - 0.1, z, [0.95 + rand() * 0.06, 1, 0.95 + rand() * 0.06], (rand() - 0.5) * 0.09));
  const creams = [new Color('#ffe9c9'), new Color('#f3d5aa')];
  group.add(instances(pad, matte('#ffffff', { roughness: 0.7 }), stones, (i) => creams[(paved[i].x + paved[i].lane) % 2].clone().multiplyScalar(0.93 + rand() * 0.1)));
  for (const { tile, x, z } of cells) if (tile === 'o') group.add(mesh(new CylinderGeometry(0.36, 0.44, 0.32, 9), matte('#a3aebb', { flatShading: true }), x, -0.13, z));

  /** Random spot on the meadow, never on the path and away from the round corners. */
  const spot = (): [number, number] => {
    for (let i = 0; i < 20; i++) { const [x, z] = anySpot(); if (!inWater(x, z, 0.2) && Math.abs(x - (level.foxAt ?? -9)) > 0.45 && Math.abs(z - ledgeFront) + (x > ledge - 0.7 ? 0 : 9) > 0.15) return [x, z]; }
    return [-0.3, right === 'cliff' ? farScene - 1 : nearScene + 1.2];
  };
  const anySpot = (): [number, number] => {
    const z = right === 'cliff' || rand() < 0.5 ? between(BACK + 0.35, farScene - 0.62) : between(nearScene + 0.62, FRONT - 0.35);
    const edge = Math.abs(z - cz) > depth / 2 - 1 ? 0.55 : 0.1;
    return [between(-0.6 + edge, length - 0.4 - edge), z];
  };

  /** Nothing grows through a blanket or a book. */
  const flat = (SCENERY[level.id]?.items ?? []).filter(([what]) => what === 'picnic' || what === 'books'), covered = (x: number, z: number) => flat.some(([what, fx, fz, s]) => Math.abs(x - fx - (what === 'books' ? 0.2 * s : 0)) < 0.72 * s && Math.abs(z - (fz < 0 ? farScene : nearScene) - fz) < (what === 'books' ? 0.32 : 0.62) * s);
  const blades: Matrix4[] = [];
  for (let i = 0; i < length * 62; i++) {
    const [x, z] = spot(), tall = rand() < 0.16 ? 1.7 : 1, y = GRASS + heightAt(x, z) - 0.01;
    for (let b = 0; b < 6; b++) { const h = between(0.09, 0.19) * tall, tuft = place(x + between(-0.1, 0.1), y, z + between(-0.1, 0.1), [1.1, h, h], rand() * 6.28); if (!covered(x, z)) blades.push(tuft); }
  }
  const lawn = instances(blade(), grass(wind), blades); lawn.castShadow = false;
  group.add(lawn);

  const stems: Matrix4[] = [], blooms: Matrix4[] = [], hearts: Matrix4[] = [];
  const flower = (x: number, z: number, h: number) => {
    const y0 = GRASS + heightAt(x, z);
    stems.push(place(x, y0 + h / 2, z, [1, h, 1]));
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; blooms.push(place(x + Math.cos(a) * 0.042, y0 + h, z + Math.sin(a) * 0.042, [1, 0.5, 1])); }
    hearts.push(place(x, y0 + h + 0.012, z));
  };
  const plan = SCENERY[level.id]?.length === length ? SCENERY[level.id].items : null, roll = dice(level.id + 40), tints: Color[] = [];
  /** Behind the path or in front of it, see scenery.ts. */
  const depthOf = (z: number) => (z < 0 ? farScene : nearScene) + z;
  if (plan) for (const [what, x, z, n] of plan) {
    if (!(what in PETALS)) continue;
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.4) / n); flower(x + Math.cos(a) * r * 0.5, depthOf(z) + Math.sin(a) * r * 0.27, 0.15 + roll() * 0.13); tints.push(PETALS[what as keyof typeof PETALS]); }
  } else {
    let patch = spot();
    for (let i = 0; i < length * 4; i++) {
      if (i % 5 === 0) patch = spot(); // flowers like company
      const near: [number, number] = [patch[0] + between(-0.3, 0.3), patch[1] + between(-0.22, 0.22)], free = near[1] > nearScene + 0.6 ? near[1] < FRONT - 0.25 : near[1] < farScene - 0.6 && near[1] > BACK + 0.25;
      const [x, z] = free && !inWater(near[0], near[1], 0.2) && heightAt(...near) === heightAt(...patch) ? near : spot();
      flower(x, z, between(0.14, 0.26)); tints.push(Object.values(PETALS)[Math.floor(i / 5) % 4]);
    }
  }
  group.add(instances(new CylinderGeometry(0.009, 0.009, 1, 5), matte('#5fae5c'), stems));
  group.add(instances(new SphereGeometry(0.034, 10, 8), matte('#ffffff'), blooms, (i) => tints[Math.floor(i / 5)]));
  group.add(instances(new SphereGeometry(0.024, 10, 8), matte('#ffc94d'), hearts));

  // Scenery: the rabbit's home behind the start, trees and bushes behind the path, mushrooms in front
  const dark: Patch[] = []; // where things touch the ground
  const home = burrow(rand, wind), small = level.lamps || level.stations;
  const hidden = left === 'hedge'; // it would cover the door, so there Mochi lives in front of the path
  if (hidden) home.position.set(0.95, GRASS, nearScene + 1.2);
  else home.position.set(small ? -0.12 : 0.55, GRASS, farScene - (small ? 1.62 : 1.55));
  if (small || hidden) home.scale.setScalar(0.82); // mushrooms and stations need the space next to it
  group.add(home);
  dark.push({ x: home.position.x, y: GRASS, z: home.position.z + 0.05, w: small || hidden ? 2.05 : 2.5, d: small || hidden ? 1.8 : 2.2 });
  const addTree = (kind: Leaves, x: number, z: number, height: number, size: number, r: () => number) => {
    const t = tree(r, height, kind), y = GRASS + heightAt(x, z);
    t.position.set(x, y, z); t.rotation.y = (r() - 0.5) * 1.2; t.scale.setScalar(size);
    group.add(t);
    dark.push({ x, y, z, w: 1.3 * size, d: 1.1 * size }, { x, y, z, w: 0.46 * size }); // shade of the crown, foot of the trunk
  };
  const addBush = (tones: Leaves, x: number, z: number, size: number, r: () => number, flowers?: string) => {
    const b = bush(r, size, tones, flowers), y = GRASS + heightAt(x, z);
    b.position.set(x, y, z);
    group.add(b);
    dark.push({ x, y, z, w: 1.45 * size, d: 1.05 * size });
  };
  const addMushrooms = (color: string, x: number, z: number, family: number[][]) => {
    for (const [dx, dz, s] of family) {
      const m = mushroom(s, color);
      m.position.set(x + dx, GRASS, z + dz);
      group.add(m);
      dark.push({ x: x + dx, y: GRASS, z: z + dz, w: 0.5 * s });
    }
  };
  if (plan) for (const [what, x, z0, size] of plan) {
    const z = depthOf(z0);
    if (what === 'blossom' || what === 'deep' || what === 'fresh') addTree(LEAVES[what], x, z, 1.15 + roll() * 0.2, size, roll);
    else if (what === 'bush' || what === 'shrub' || what === 'rose') addBush(what === 'shrub' ? LEAVES.fresh : LEAVES.deep, x, z, size * 1.15, roll, what === 'rose' ? '#ffd3e2' : undefined);
    else if (what in DECOR) {
      const [w, build] = DECOR[what as Decor], thing = new Group(), y = GRASS + heightAt(x, z);
      thing.add(fuse(build(roll))); thing.position.set(x, y, z); thing.scale.setScalar(size); group.add(thing);
      dark.push({ x, y, z, w: w * size, d: w * size * 0.75 });
    } else if (what === 'red' || what === 'orange') addMushrooms(what === 'red' ? '#f4553f' : '#ff9436', x, z, [[0, 0, size], [0.38, 0.12, size * 0.58], [-0.27, 0.22, size * 0.42]]);
  } else {
    let blossoms = false; // one tree in bloom on every island is enough
    for (let x = 2.6; x < length - 0.6; x += between(1.5, 2.1)) {
      if (Math.abs(x - (level.foxAt ?? -9)) < 1 || inWater(x, farScene - 1.8, 0.5) || Math.abs(x - ledge + 0.5) < 0.5) continue;
      if (rand() < 0.6) {
        const kind: Leaves = blossoms ? (rand() < 0.5 ? LEAVES.fresh : LEAVES.deep) : LEAVES.blossom;
        blossoms ||= kind === LEAVES.blossom;
        addTree(kind, x, farScene + between(-1.95, -1.6), between(1.1, 1.5), 1, rand);
      } else addBush(rand() < 0.5 ? LEAVES.deep : LEAVES.fresh, x, farScene - 1.7, between(0.95, 1.25), rand, rand() < 0.5 ? '#ffd3e2' : undefined);
    }
    // Not in the training level: there, mushrooms mean something
    if (!level.senses.includes('size') && right !== 'cliff') for (let x = between(0.8, 1.6); x < length - 0.8; x += between(1.9, 3)) {
      if (Math.abs(x - (level.foxAt ?? -9)) < 1 || inWater(x, nearScene + 1.35, 0.4)) continue;
      addMushrooms(rand() < 0.5 ? '#f4553f' : '#ff9436', x, nearScene + 1.35, [[0, 0, between(0.95, 1.3)], [0.24, 0.16, 0.65]]);
    }
  }

  // Beside the path: a hedge, or a low fence wherever the rabbit could step aside
  if (left === 'hedge') for (let x = 0; x < length; x++) { const h = hedge(rand); h.position.set(x, 0, farLane - 1); h.scale.x = 1.06; group.add(h); dark.push({ x, y: GRASS, z: farLane - 1, w: 1.5, d: 1.3 }); }
  if (!level.edges && !level.stations && level.actions.some((a) => a === 'left' || a === 'right')) {
    const pale = matte('#e8cfa8'), posts: Matrix4[] = [], rails: Matrix4[] = [];
    for (const z of [farLane - 0.6, nearLane + 0.6]) for (let x = -0.5; x < length; x++) {
      if (!inWater(x, z, 0)) dark.push({ x, y: GRASS, z, w: 0.26 });
      if (!inWater(x, z, 0)) posts.push(place(x, 0.12, z, [1, between(0.95, 1.1), 1], rand()));
      if (x < length - 1 && !inWater(x + 0.5, z, 0)) for (const y of [0.1, 0.25]) rails.push(place(x + 0.5, y + between(-0.012, 0.012), z));
    }
    group.add(instances(new CylinderGeometry(0.046, 0.056, 0.46, 8), pale, posts), instances(new RoundedBoxGeometry(1.02, 0.062, 0.034, 2, 0.014), pale, rails));
  }

  // Path contents
  const goalX = length - 1, goalY = groundAt(level, goalX) * LEVEL_HEIGHT;
  cells.forEach(({ tile, x, z }) => {
    if (tile !== 'P') return;
    group.add(puddle(x, z, wind, !!level.lamps || !!level.gates));
  });
  const crates = cratesOf(level).map(({ x, lane }) => { const c = crate(); group.add(c); return { x, z: laneZ(level, lane), c }; });
  const gates = Object.keys(level.gates ?? {}).map(Number).map((x) => {
    const g = gate();
    g.group.position.set(x - 0.5, 0, 0);
    group.add(g.group);
    return { ...g, x, open: 0, target: 0 };
  });
  // Locked gates open for a rabbit that carries the key
  const locks = cells.filter((c) => c.tile === 'L').map(({ x, z, lane }) => {
    const g = gate(), lock = new Group(), gold = matte('#ffc93d', { roughness: 0.3, metalness: 0.3 });
    lock.add(mesh(new RoundedBoxGeometry(0.08, 0.24, 0.28, 3, 0.04), gold), mesh(new TorusGeometry(0.09, 0.028, 10, 20, Math.PI), gold, 0, 0.12, 0));
    lock.children[1].rotation.y = Math.PI / 2; lock.position.set(-0.08, 0.5, 0);
    g.bars.add(lock); g.paint(new Color('#ffb930'));
    g.group.position.set(x - 0.5, 0, z);
    group.add(g.group);
    return { bars: g.bars, x, lane };
  });
  const pads = lilies.map((x) => {
    const lily = new Group();
    const leaf = mesh(new CylinderGeometry(0.43, 0.4, 0.05, 40, 1, false, 0.25, Math.PI * 2 - 0.5), matte('#3f9f58', { roughness: 0.5 }), 0, -0.02, 0);
    leaf.rotation.y = rand() * 6;
    lily.add(leaf);
    lily.position.x = x;
    group.add(lily);
    const pair = lampOffsets(level.lamps![x][0].length).map((dx) => {
      const m = lampMushroom(x * 1.7 + dx * 9);
      m.group.position.set(x + dx, GRASS, LAMP_Z);
      group.add(m.group);
      return { ...m, glow: 0, target: 0 };
    });
    return { x, lily, pair };
  });
  for (const { tile, x, z } of cells) if (tile === 'R' || tile === 'H') { const r = tile === 'R' ? rock(rand) : hedge(rand); r.position.set(x, 0, z); group.add(r); dark.push({ x, y: 0, z, w: tile === 'R' ? 1.15 : 1.25, d: tile === 'R' ? 1.05 : 1.2 }); }
  for (const x of [...gates.map((g) => ({ x: g.x, z: 0 })), ...locks.map((l) => ({ x: l.x, z: laneZ(level, l.lane) }))]) for (const s of [-0.54, 0.54]) dark.push({ x: x.x - 0.5, y: GRASS, z: x.z + s, w: 0.5 });
  group.add(contact(dark));
  // One carrot at the end of every lane
  const prizes = level.rows.map((row, lane) => {
    const z = laneZ(level, lane), prize = carrot(1.15);
    prize.position.set(goalX, goalY + 0.62, z);
    const halo = mesh(new RingGeometry(0.27, 0.35, 48), new MeshBasicMaterial({ color: '#ff9c4a', transparent: true, opacity: 0.8 }), goalX, goalY + 0.012, z);
    halo.rotation.x = -Math.PI / 2; halo.castShadow = false;
    if (row.endsWith('G')) group.add(prize, halo);
    return { prize, halo, up: 0, drop: 0, z };
  });

  // Floating specks of light, a nod to the signals on the other side
  const specks = instances(new SphereGeometry(0.018, 8, 6), new MeshBasicMaterial({ color: '#fff3c9', transparent: true, opacity: 0.85, blending: AdditiveBlending }), Array.from({ length: Math.round(length * 1.5) }, () => new Matrix4()));
  specks.castShadow = false;
  const homes = Array.from({ length: specks.count }, () => ({ x: between(-0.8, length), y: between(1.5, 2.6), z: between(BACK, farScene), a: rand() * 6 }));
  const drift = (seconds: number) => {
    homes.forEach((h, i) => specks.setMatrixAt(i, place(h.x + Math.sin(seconds * 0.4 + h.a) * 0.25, h.y + Math.sin(seconds * 0.7 + h.a * 2) * 0.16, h.z)));
    specks.instanceMatrix.needsUpdate = true;
  };
  specks.frustumCulled = false;
  drift(0);
  group.add(specks);

  function begin(t: number, x = -9): boolean {
    let moves = false;
    for (const g of gates) { const target = gateClosed(level, g.x, t) ? 0 : 1; moves ||= target !== g.target && g.x > x && g.x <= x + 2; g.target = target; }
    for (const { x, pair } of pads) lampsAt(level, x, t).forEach((on, i) => { pair[i].target = on ? 1 : 0; });
    return moves;
  }
  const red = new Color('#ff2414'), green = new Color('#08e05c'), tone = new Color();
  function settle(amount: number) {
    for (const g of gates) {
      g.open += (g.target - g.open) * amount;
      g.bars.position.y = -g.open * 1.02; // sinks into the ground
      g.bars.visible = g.open < 0.97;
      g.paint(tone.lerpColors(red, green, g.open));
    }
    for (const { pair } of pads) for (const m of pair) { m.glow += (m.target - m.glow) * amount; m.set(m.glow); }
  }
  function reset() {
    for (const { x, z, c } of crates) c.position.set(x, 0, z);
    for (const { lily } of pads) lily.position.y = 0;
    for (const { bars } of locks) { bars.position.y = 0; bars.visible = true; }
    begin(0);
    settle(1);
  }
  const crateAt = (x: number, z: number) => crates.find(({ c }) => Math.abs(c.position.x - x) < 0.01 && c.position.z === z && c.position.y > -0.1)?.c;
  let moving: Group | undefined;
  reset();

  return {
    group, length, begin, reset, back: BACK, front: FRONT,
    top: level.ledgeFrom === undefined ? 1.35 : 2.75,
    progress(step, p) {
      if (step.crate) {
        const { from, to, sinks } = step.crate;
        moving ??= crateAt(from, laneZ(level, step.lane));
        if (!moving) return;
        moving.position.x = from + (to - from) * p;
        const fall = Math.min(1, Math.max(0, (p - 0.72) / 0.28));
        moving.position.y = sinks ? -(LEVEL_HEIGHT - 0.055) * fall * fall : 0;
        if (p >= 1) moving = undefined;
      }
      if (step.toX > step.x && step.hit !== 'lock') for (const l of locks) if (l.lane === step.toLane && l.x === step.toX) { l.bars.position.y = -1.05 * Math.min(1, p * 3.5); l.bars.visible = p < 0.28; }
      if (step.hit === 'lily') {
        const pad = pads.find((l) => l.x === step.toX);
        if (pad) pad.lily.position.y = -0.5 * Math.min(1, Math.max(0, (p - 0.62) / 0.3));
      }
    },
    animate(seconds, dt) {
      settle(1 - Math.exp(-dt * 14));
      wind.value = seconds;
      drift(seconds);
      for (const r of rivers) r.animate(seconds);
      for (const p of prizes) {
        const { prize, halo, up, z } = p, top = 0.66 + 1.35 * (1 - (1 - up) ** 2);
        if (p.drop) p.drop = Math.min(1, p.drop + dt / CATCH);
        const k = p.drop ** 1.7;
        prize.rotation.y = seconds * 1.1 + up * 7;
        prize.position.set(goalX + PAWS.x * k, goalY + (p.drop ? top + (PAWS.y - top) * k : top + Math.sin(seconds * 2.2) * 0.05 * (1 - up)), z + PAWS.z * k);
        prize.scale.setScalar(1.15 + (0.55 - 1.15) * k);
        if (p.drop >= 1) prize.visible = false;
        halo.visible = prize.visible && !up;
        halo.scale.setScalar(1 + Math.sin(seconds * 2.2) * 0.08);
      }
    },
    setGoalVisible(visible, lane) { prizes.forEach((p, i) => { if (lane === undefined || lane === i) { p.prize.visible = p.halo.visible = visible; p.up = p.drop = 0; } }); },
    tossGoal(lane, up) { if (prizes[lane]) prizes[lane].up = up; },
    dropGoal(lane) { const p = prizes[lane]; if (p) { p.up = 1; p.drop = 0.001; } },
  };
}

export function disposeAll(root: Object3D) {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat()) m.dispose();
    if (o instanceof InstancedMesh) o.dispose();
  });
}
