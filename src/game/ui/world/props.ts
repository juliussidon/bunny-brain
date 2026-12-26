// Things that belong to single levels: everyday stations beside the path, the fox, clover and flags.
import { CapsuleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, type SpriteMaterial } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { keyOf } from '../../sim/run';
import type { ActionId, Level, SenseId, Step } from '../../sim/types';
import { badger, chipmunk, fox, hedgehog } from './animals';
import { clump, dice, LEAVES } from './foliage';
import { fuse } from './fuse';
import { sod, turf } from './island';
import { litSkin, shine, unlit } from './lights';
import { doorKey, laneZ } from './models';
import { BUSH_Z } from './rabbit';
import { ball, box, clamp, cone, haze, matte, mesh } from './shapes';
import { mark } from './shrooms';
import { FOX_STEP, STATION } from './spots';
import { carrot } from './vegetables';

interface Thing { group: Group; /** `k` from 0 to 1 while the rabbit acts. */ act?(action: ActionId | null, k: number, right: boolean): void; animate?(seconds: number): void }
const FRONT = Math.PI / 2; // cones point up; this turns them towards the camera

function bush(seed: number): Group {
  const g = clump([[0, 0.24, 0.06, 0.4], [-0.32, 0.18, 0.02, 0.29], [0.32, 0.18, 0.02, 0.29], [-0.16, 0.42, 0.16, 0.22], [0.18, 0.4, 0.17, 0.23], [0.01, 0.2, -0.16, 0.34]], LEAVES.fresh, dice(seed), 0.11);
  for (const [x, y, z] of [[-0.3, 0.4, 0.27], [0.08, 0.3, 0.47], [0.38, 0.33, 0.26]]) g.add(ball(0.035, '#ffd1dc', x, y, z));
  return g;
}

/** Loose earth: a mound with clods, so the root seems to push it up. */
function earth(seed: number): Group {
  const g = new Group(), rand = dice(seed);
  g.add(ball(0.34, '#7a4f35', 0, -0.03, 0, [1.1, 0.4, 0.8]));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.15 + rand() * 0.21, s = 0.028 + rand() * 0.035; g.add(ball(s, ['#8a5b3e', '#6d452f', '#98694a'][i % 3], Math.cos(a) * r * 1.1, 0.105 - r * r * 0.75, Math.sin(a) * r * 0.8, [1.15, 0.75, 1])); }
  return fuse(g);
}
function carrotPlant(seen: SenseId[]): Thing {
  const group = new Group(), grown = seen.includes('grown'), ripe = seen.includes('orange');
  // The same carrot as at the goal; an unripe one is pale, a young one small
  const plant = new Group(), root = carrot(grown ? 1.3 : 0.72, ripe ? '#ff8226' : '#cbd99a', ripe ? '#58b565' : '#7cc873', grown ? 9 : 5);
  plant.add(root);
  if (seen.includes('worm')) {
    // It looks out of a hole in the shoulder
    const worm = new Group(), pink = ['#ff8fba', '#f774a6'];
    worm.add(ball(0.05, '#7a3b22', 0, 0, 0, [1, 1, 0.4]));
    for (let i = 0; i < 9; i++) { const k = i / 8, a = k * 2.5; worm.add(ball(0.041 - Math.abs(k - 0.75) * 0.008, pink[i % 2], 0.085 - Math.cos(a) * 0.085, Math.sin(a) * 0.115, 0.03 + k * 0.05)); }
    const face = new Group(); face.add(ball(0.05, '#ff9dc3', 0, 0, 0));
    for (const s of [-1, 1]) face.add(ball(0.013, '#1c1a22', s * 0.02, 0.012, 0.043), ball(0.0045, '#ffffff', s * 0.02 + 0.004, 0.018, 0.054));
    face.position.set(0.165, 0.055, 0.092); worm.add(face);
    const size = grown ? 1.3 : 0.72; worm.position.set(0.05 * size, 0.015 * size, 0.165 * size); worm.scale.setScalar(1.12); plant.add(fuse(worm));
  }
  const rest = grown ? 0.2 : 0.13; plant.position.y = rest; plant.rotation.set(0.04, 0.4, -0.05);
  group.add(earth(seen.length * 5 + (grown ? 2 : 1)), plant);
  return { group, act(action, k) { plant.position.y = rest + (action === 'pick' ? k * 0.85 : 0); plant.visible = !(action === 'pick' && k >= 1); } };
}
function bed(seen: SenseId[]): Thing {
  const group = new Group(), dry = new Color('#d3ad80'), wet = new Color('#54352a');
  const soil = matte('#ffffff'), thirsty = seen.includes('dry');
  group.add(box(0.84, 0.2, 0.62, '#a9683a', 0, 0.06, 0), mesh(new RoundedBoxGeometry(0.72, 0.1, 0.5, 4, 0.03), soil, 0, 0.14, 0));
  if (seen.includes('seedling')) group.add(mesh(new CapsuleGeometry(0.018, 0.14, 6, 8), matte('#7ed36c'), 0, 0.27, 0), ball(0.06, '#8fe07a', -0.06, 0.37, 0, [1.3, 0.5, 0.8]), ball(0.06, '#8fe07a', 0.06, 0.38, 0, [1.3, 0.5, 0.8]));
  else { const plant = clump([[0, 0.12, 0, 0.19], [0.05, 0.22, 0.04, 0.14], [-0.13, 0.1, 0.04, 0.12]], LEAVES.fresh, dice(5), 0.085); plant.position.y = 0.18; group.add(plant); }
  const cloud = new Group(), drops: Group = new Group();
  if (seen.includes('rain')) {
    for (const [r, x, y, z] of [[0.17, -0.25, 1.42, 0], [0.24, -0.04, 1.49, 0], [0.18, 0.2, 1.44, 0], [0.12, 0.36, 1.4, 0.02], [0.15, 0.06, 1.42, 0.13], [0.13, -0.16, 1.41, 0.12]]) cloud.add(ball(r, '#aab7c9', x, y, z, [1.1, 0.88, 1]));
    for (let i = 0; i < 9; i++) { const d = mesh(new CapsuleGeometry(0.014, 0.1, 4, 8), matte('#5fc3ff', { emissive: '#2f8fd8', emissiveIntensity: 0.4 }), -0.28 + (i % 5) * 0.14, 0, i % 2 ? 0.1 : -0.08); d.castShadow = false; drops.add(d); }
  }
  const roof = new Group(), splash = new Group();
  roof.add(cone(0.52, 0.26, '#ff9f43', 0, 0.86, 0), mesh(new CylinderGeometry(0.018, 0.018, 0.6, 10), matte('#8a5a3a'), 0, 0.5, -0.2));
  for (let i = 0; i < 8; i++) splash.add(ball(0.035, '#5fc3ff', -0.24 + i * 0.07, 0, (i % 3) * 0.1 - 0.1));
  group.add(cloud, drops, roof, splash);
  return {
    group,
    act(action, k) {
      soil.color.lerpColors(dry, wet, thirsty ? (action === 'water' ? k : 0) : 1);
      roof.visible = action === 'cover' && k > 0; roof.scale.setScalar(0.3 + 0.7 * k);
      splash.visible = action === 'water' && k > 0 && k < 1;
      splash.children.forEach((d, i) => { d.position.y = 0.95 - ((k * 2 + i * 0.13) % 1) * 0.7; });
    },
    animate(s) { drops.children.forEach((d, i) => { d.position.y = 1.25 - ((s * 1.3 + i * 0.37) % 1) * 0.95; }); },
  };
}
function visitor(seen: SenseId[]): Thing {
  const group = new Group(), has = (id: SenseId) => seen.includes(id), shelter = bush(seen.length + 3);
  const animal = has('stripes') ? (has('tail') ? chipmunk() : badger()) : has('tail') ? fox() : hedgehog();
  animal.rotation.y = -0.5; animal.scale.setScalar(1.25);
  shelter.position.set(-1.25, 0, 0.95 + BUSH_Z); // right beside the rabbit, see createProps
  group.add(animal, shelter);
  // Whoever Mochi rightly hides from is gone in a puff of smoke before he comes out again
  const smoke = Array.from({ length: 16 }, (_, i) => { const s = haze(['#f4f1f7', '#dcd8e6', '#ffffff'][i % 3], 1, 0); s.visible = false; group.add(s); return { s, a: i * 2.4, r: 0.12 + 0.34 * Math.sqrt(i / 16), y: 0.16 + ((i * 7) % 16) / 16 * 0.75 }; });
  let since = -1, now = 0; // when the smoke began; -1 = not at all
  return {
    group,
    act(action, k, right) {
      if (action !== 'hide' || !right) { animal.visible = true; since = -1; for (const { s } of smoke) s.visible = false; return; }
      if (k > 0.72 && since < 0) since = now;
      if (k >= 1) animal.visible = false;
    },
    animate(s) {
      now = s;
      animal.scale.y = 1.25 + Math.sin(s * 2.4) * 0.02;
      if (since < 0 || (!smoke[0].s.visible && s - since > 1)) return;
      const age = (s - since) / 1.15, grow = 1 - (1 - clamp(age * 4)) ** 3;
      if (age > 0.16) animal.visible = false; // hidden by now
      for (const { s: puff, a, r, y } of smoke) {
        puff.visible = age > 0 && age < 1;
        puff.position.set(Math.cos(a) * r * (0.5 + grow * 0.7 + age * 0.35), y + age * 0.32, 0.12 + Math.sin(a) * r * 0.6);
        puff.scale.setScalar(0.35 + grow * 0.6 + age * 0.35);
        (puff.material as SpriteMaterial).opacity = clamp(age * 14) * (1 - clamp((age - 0.35) / 0.65)) * 0.95;
      }
    },
  };
}
function letter(seen: SenseId[]): Thing {
  const group = new Group(), envelope = new Group();
  group.add(mesh(new CylinderGeometry(0.035, 0.045, 0.5, 12), matte('#8a5a3a'), 0, 0.2, 0), box(0.5, 0.05, 0.2, '#b9774a', 0, 0.46, 0));
  envelope.add(box(0.66, 0.44, 0.045, '#fff6e4', 0, 0, 0, 0.02));
  for (const s of [-1, 1]) { const fold = box(0.36, 0.014, 0.012, '#cdb68c', s * 0.155, 0.1, 0.026, 0.004); fold.rotation.z = s * 0.62; envelope.add(fold); }
  const stamps = ([['stampRed', '#e8372c'], ['stampBlue', '#2f7bff'], ['stampGold', '#ffb81f']] as const).filter(([id]) => seen.includes(id));
  stamps.forEach(([, color], i) => envelope.add(box(0.14, 0.16, 0.03, '#ffffff', (i - (stamps.length - 1) / 2) * 0.19, -0.09, 0.022, 0.01), box(0.11, 0.13, 0.03, color, (i - (stamps.length - 1) / 2) * 0.19, -0.09, 0.03, 0.01)));
  group.add(envelope);
  const far: Partial<Record<ActionId, number>> = { near: 0.8, mid: 1.7, far: 3 };
  return { group, act(action, k) {
    const way = (action && far[action]) || 0;
    envelope.position.set(way * k * 0.35, 0.72 + way * k * 0.5, -way * k); envelope.rotation.set(-0.12, k * way * 2, 0);
    envelope.visible = !(way && k >= 1);
  } };
}
function door(seen: SenseId[]): Thing {
  const group = new Group(), leaf = new Group(), mound = mesh(new SphereGeometry(0.66, 32, 20), turf(), 0, 0.1, -0.34), wood = matte('#8a5532'), iron = matte('#4c4350', { roughness: 0.45, metalness: 0.4 }), stone = matte('#c9ccd2');
  mound.scale.set(1.05, 1.42, 0.6);
  // Round-topped door between stones; behind it, it is warm and bright
  const arch = (w: number, h: number) => { const s = new Shape(); s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, w, Math.PI, 0, true); s.lineTo(w, 0); s.closePath(); return s; };
  const inside = mesh(new ShapeGeometry(arch(0.25, 0.42), 20), unlit('#ffbe63'), 0, 0.02, 0.068), room = mesh(new ShapeGeometry(arch(0.29, 0.44), 20), unlit('#5a2f28'), 0, 0.01, 0.062);
  inside.castShadow = room.castShadow = false;
  group.add(mound, mesh(new ExtrudeGeometry(arch(0.33, 0.44), { depth: 0.2, bevelEnabled: false, curveSegments: 20 }), wood, 0, 0, -0.145), room, inside);
  for (let i = 0; i < 13; i++) {
    const up = i < 3 ? [-0.36, 0.07 + i * 0.145] : i > 9 ? [0.36, 0.07 + (12 - i) * 0.145] : [-Math.cos(((i - 2.5) / 7) * Math.PI) * 0.365, 0.45 + Math.sin(((i - 2.5) / 7) * Math.PI) * 0.365];
    const s = mesh(new RoundedBoxGeometry(0.115, 0.13, 0.15, 3, 0.035), stone, up[0], up[1], 0.05); s.rotation.z = i < 3 || i > 9 ? 0 : Math.PI / 2 - ((i - 2.5) / 7) * Math.PI; s.scale.setScalar(0.92 + ((i * 5) % 4) * 0.045); group.add(s);
  }
  leaf.position.set(-0.27, 0.02, 0.1);
  [-0.205, -0.068, 0.068, 0.205].forEach((x, i) => { const h = 0.42 + Math.sqrt(0.274 ** 2 - x * x); leaf.add(mesh(new RoundedBoxGeometry(0.134, h, 0.05, 3, 0.014), matte(['#d98d4c', '#cf8143'][i % 2]), 0.27 + x, h / 2, 0)); });
  for (const y of [0.13, 0.43]) leaf.add(mesh(new RoundedBoxGeometry(0.4, 0.045, 0.02, 2, 0.008), iron, 0.2, y, 0.03));
  const ring = mesh(new TorusGeometry(0.038, 0.011, 8, 20), matte('#ffcf57', { roughness: 0.3, metalness: 0.4 }), 0.44, 0.27, 0.045); leaf.add(ring);
  group.add(leaf);
  // Three lamps on a shelf above the door
  group.add(mesh(new RoundedBoxGeometry(0.72, 0.06, 0.13, 3, 0.022), wood, 0, 0.93, 0.07));
  (['codeLeft', 'codeMid', 'codeRight'] as const).forEach((id, i) => {
    const on = seen.includes(id), x = (i - 1) * 0.235, glass = litSkin('#46506c'), bulb = mesh(new SphereGeometry(0.1, 24, 18), glass.material, x, 1.085, 0.08), halo = shine(0.6, 1.085, 0);
    glass.set(on ? 0.85 : 0, '#ff8a14', '#ffd65c'); halo.set(on ? 1 : 0, 0.5); halo.group.position.set(x, 0, 0.08); bulb.castShadow = false; bulb.scale.y = 1.12;
    group.add(bulb, halo.group, mesh(new CylinderGeometry(0.052, 0.07, 0.045, 18), iron, x, 0.975, 0.08));
  });
  return { group, act(_, k, right) { leaf.rotation.y = right ? -1.5 * clamp(k * 1.6 - 0.6) : 0; } };
}
/** A trodden path across the meadow. */
function trail(x: number) {
  const side = (s: 1 | -1) => Array.from({ length: 40 }, (_, i): [number, number] => { const z = -2.15 + (i / 39) * 4.05, end = Math.sqrt(1 - Math.min(1, Math.abs(z + 0.12) / 2.03) ** 8); return [x + s * (0.02 + end * (0.27 + 0.07 * Math.sin(z * 4.1 + s) + 0.03 * Math.sin(z * 9 + s * 2))), z]; });
  const m = mesh(sod([...side(1), ...side(-1).reverse()], [], 0.03, 0.008, -0.03), matte('#cfa877')); m.castShadow = false;
  return m;
}
const BUILD = { carrots: carrotPlant, beds: bed, visitors: visitor, letters: letter, doors: door };

export function createProps(parent: Group, level: Level) {
  const stations = (level.stations?.list ?? []).map(({ seen }, i) => {
    const thing = BUILD[level.stations!.kind](seen), good = mark(true), bad = mark(false);
    thing.group.position.set(i + STATION.dx, -0.05, STATION.z); // not right behind the rabbit
    good.position.set(i + 1.25, level.stations!.kind === 'doors' ? 1.5 : 1.35, -0.9); bad.position.copy(good.position);
    parent.add(thing.group, good, bad);
    return { ...thing, good, bad };
  });
  // The fox crosses the path on its own little trail
  const walker = level.foxAt === undefined ? null : { group: fox(), x: level.foxAt };
  const foxTurn = (from: number, to: number) => (to === from ? (to === 0 ? -FRONT : to > 0 ? Math.PI : 0) : to > from ? 0 : Math.PI);
  if (walker) { walker.group.scale.setScalar(1.35); parent.add(walker.group, trail(walker.x)); }
  const keySpot = keyOf(level), key = keySpot ? doorKey() : null;
  if (key) { key.scale.setScalar(1.25); parent.add(key); }
  let carried = false;
  const clovers: { leaf: Group; x: number; lane: number }[] = [];
  const flags = new Map<number, Group>();
  level.rows.forEach((row, lane) => [...row].forEach((tile, x) => {
    const z = laneZ(level, lane);
    if (tile === 'K') for (const [dx, dz] of [[0, 0], [0.22, 0.16], [-0.2, 0.18], [0.16, -0.2], [-0.18, -0.16]]) {
      const leaf = new Group();
      for (let i = 0; i < 3; i++) leaf.add(ball(0.075, i % 2 ? '#2f9a4f' : '#3fb85f', Math.cos(i * 2.1) * 0.07, 0.13, Math.sin(i * 2.1) * 0.07, [1, 0.4, 1]));
      leaf.position.set(x + dx, 0, z + dz);
      parent.add(leaf); clovers.push({ leaf, x, lane });
    }
  }));
  const layKey = (x: number, z: number) => { key?.position.set(x, 0.16, z + 0.12); key?.rotation.set(-0.9, 0.5, 0); };
  function rest() {
    walker?.group.position.set(walker.x, -0.05, 2 * FOX_STEP); walker?.group.rotation.set(0, foxTurn(2, 2), 0);
    carried = false;
    if (keySpot) layKey(keySpot.x, laneZ(level, keySpot.lane));
    for (const { leaf } of clovers) leaf.scale.setScalar(1);
  }
  function reset() {
    for (const s of stations) { s.act?.(null, 0, false); s.good.visible = s.bad.visible = false; }
    rest();
  }
  reset();
  return {
    reset,
    progress(step: Step, p: number) {
      const s = stations[step.t];
      if (s && step.event !== 'won') {
        const right = step.event !== 'mistake';
        s.act?.(step.action, clamp(p / 0.45), right);
        s.good.visible = right && p > 0.45; s.bad.visible = !right && p > 0.45;
      }
      if (walker && step.fox) {
        const { from, to } = step.fox, k = clamp(p / 0.75), g = walker.group;
        g.position.set(walker.x, -0.05 + (to === from ? 0 : Math.abs(Math.sin(k * Math.PI * 3)) * 0.05), (from + (to - from) * k) * FOX_STEP);
        g.rotation.y = foxTurn(from, to);
        if (step.hit === 'fox') { const q = clamp((p - 0.35) / 0.3); g.position.x -= 0.5 * q; g.position.y += Math.sin(q * Math.PI) * 0.4; g.position.z *= 1 - q; g.rotation.y += (-FRONT - g.rotation.y) * q; }
      }
      if (step.event === 'ate') for (const c of clovers) if (c.x === step.x && c.lane === step.lane) c.leaf.scale.setScalar(1 - 0.85 * Math.sin(p * Math.PI));
      if (key) {
        const x = step.x + (step.toX - step.x) * p, z = laneZ(level, step.lane) + (step.toLane - step.lane) * p;
        if (step.key) carried = (step.key === 'up') === p > 0.5;
        if (carried) { key.position.set(x, 2.15 + (step.event === 'jumped' ? Math.sin(p * Math.PI) * 0.8 : 0), z); key.rotation.set(0, -0.3, 0); }
        else if (step.key) layKey(step.x, laneZ(level, step.lane));
      }
    },
    animate(seconds: number) { for (const s of stations) s.animate?.(seconds); if (walker) walker.group.scale.y = 1.35 + Math.sin(seconds * 2.2) * 0.02; },
    setFlags(tiles: number[]) {
      for (const [x, g] of flags) g.visible = tiles.includes(x);
      for (const x of tiles) if (!flags.has(x)) {
        const g = new Group();
        g.add(mesh(new CylinderGeometry(0.022, 0.022, 0.95, 10), matte('#f1dcc0'), 0, 0.42, 0), box(0.36, 0.24, 0.03, '#ff5f3a', 0.19, 0.76, 0, 0.012));
        g.position.set(x, -0.05, 0.66);
        parent.add(g); flags.set(x, g);
      }
    },
  };
}
