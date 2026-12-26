import { CapsuleGeometry, Color, Group, type Material, type Mesh, MeshPhysicalMaterial, SphereGeometry, TorusGeometry } from 'three';
import type { Step } from '../../sim/types';
import { CATCH, LEVEL_HEIGHT } from './models';
import { carrot } from './vegetables';
import { edge } from './look';
import { coatOf, egg, eyes, limb, nose, sculpt } from './sculpt';
import { mesh } from './shapes';

/** Where the bush stands in which it hides, in front of the path. */
export const BUSH_Z = 0.86;
export type Mood = 'idle' | 'happy' | 'puzzled' | 'dizzy' | 'wet' | 'munch' | 'refuse' | 'greet';
const ease = (p: number) => p * p * (3 - 2 * p);
const SINK = 0.42; // how deep the rabbit sits in the water
const RAVINE = 1.7; // how deep it drops into the ravine
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const FACING = Math.PI / 2 - 0.12; // walks to the right, turned a little towards the player

/** Soft, slightly velvety surface. */
const soft = (color: string, sheen = 0.6) =>
  new MeshPhysicalMaterial({ color, roughness: 0.75, sheen, sheenRoughness: 0.5, sheenColor: new Color('#ffffff') });
const rimmed = (m: Mesh) => { edge(m.material as Material); return m; };
const glossy = (color: string) => new MeshPhysicalMaterial({ color, roughness: 0.18, clearcoat: 1 });

export function createRabbit(colors = { fur: '#fbf3e8', light: '#fffaf2', scarf: '#ff5f3a' }) {
  const group = new Group();   // position on the island
  const body = new Group();    // squash, tilt, height
  group.add(body);
  group.scale.setScalar(1.32);
  const fur = edge(soft(colors.fur, 0.3)), light = edge(soft(colors.light, 0.3)), pink = soft('#ee8d8c', 0.1), scarf = soft(colors.scarf, 0.2), dark = glossy('#1c1a22');
  const ball = (r: number) => new SphereGeometry(r, 28, 22);
  const part = (geometry: ConstructorParameters<typeof SphereGeometry> | number, material: MeshPhysicalMaterial, at: [number, number, number], scale: [number, number, number] = [1, 1, 1]) => {
    const m = mesh(typeof geometry === 'number' ? ball(geometry) : new SphereGeometry(...geometry), material, ...at);
    m.scale.set(...scale);
    return m;
  };

  const id = colors.fur + colors.light, coat = (name: string, lumps: Parameters<typeof sculpt>[2], paint: Parameters<typeof sculpt>[3]) => { const clay = sculpt(`rabbit ${name} ${id}`, colors.fur, lumps, paint, 0.016); return { clay, skin: rimmed(coatOf(clay, 0.3)) }; };
  body.add(coat('body', [
    egg([0, 0.29, -0.03], [0.245, 0.25, 0.26], 0.08), egg([0, 0.43, 0.03], [0.165, 0.17, 0.16], 0.1), egg([0, 0.23, -0.31], [0.095, 0.095, 0.085], 0.03),
  ], (x, y, z, brush) => { brush((Math.hypot(x / 0.15, (y - 0.33) / 0.2) - 1) * 0.15 + Math.max(0, 0.08 - z), colors.light, 0.05); brush(z + 0.29, colors.light, 0.04); }).skin);
  const hind = [-1, 1].map((side) => {
    const g = new Group();
    g.position.set(side * 0.17, 0.2, -0.05);
    g.add(coat('leg', [egg([0, 0, 0], [0.115, 0.145, 0.155]), egg([0, -0.153, 0.12], [0.072, 0.046, 0.165], 0.06)], (_x, y, z, brush) => brush(Math.max(y + 0.1, 0.02 - z), colors.light, 0.05)).skin);
    body.add(g);
    return g;
  });
  const paws = [-1, 1].map((side) => {
    const g = new Group();
    g.position.set(side * 0.13, 0.43, 0.13);
    g.add(coat('paw', [limb([0, -0.01, 0.01], [0, -0.17, 0.035], 0.05, 0.056)], (_x, y, _z, brush) => brush(y + 0.14, colors.light, 0.05)).skin);
    body.add(g);
    return g;
  });
  const collar = mesh(new TorusGeometry(0.165, 0.052, 14, 32), scarf, 0, 0.53, 0.02);
  collar.rotation.x = Math.PI / 2 + 0.12;
  const knot = mesh(new CapsuleGeometry(0.045, 0.13, 6, 12), scarf, 0.1, 0.45, 0.2);
  knot.rotation.set(-0.25, 0, 0.3); knot.scale.z = 0.6;
  body.add(collar, knot);

  const head = new Group();
  head.position.set(0, 0.73, 0.06);
  body.add(head);
  const face = coat('head', [
    egg([0, 0.01, -0.01], [0.245, 0.22, 0.225], 0.06), egg([0.1, -0.06, 0.09], [0.135, 0.11, 0.125], 0.08, true), egg([0.044, -0.072, 0.2], [0.062, 0.05, 0.055], 0.025, true),
  ], (x, y, z, brush) => {
    brush((Math.hypot(Math.abs(x) / 0.12, (y + 0.08) / 0.075) - 1) * 0.075 + Math.max(0, 0.12 - z), colors.light, 0.04);
    brush((Math.hypot((Math.abs(x) - 0.178) / 0.05, (y + 0.062) / 0.034) - 1) * 0.034 + Math.max(0, 0.08 - z), '#f7b0a8', 0.045);
  });
  head.add(face.skin, eyes(face.clay, [0, 0, 0], [0.5, 0.17, 0.82], 0.05), nose(face.clay, [0, -0.028, 0.1], [0, 0, 1], 0.03, '#ee8d8c'));
  const ears = [-1, 1].map((side) => {
    const g = new Group();
    g.position.set(side * 0.1, 0.19, -0.03);
    g.add(coat('ear', [limb([0, 0, 0], [0, 0.2, 0], 0.052, 0.08, 0.03, false, 0.5), limb([0, 0.2, 0], [0, 0.375, -0.01], 0.08, 0.045, 0.03, false, 0.5)], (x, y, z, brush) => brush(Math.max((Math.hypot(x / 0.045, (y - 0.2) / 0.19) - 1) * 0.045, 0.012 - z), '#f3a09c', 0.02)).skin);
    head.add(g);
    return g;
  });

  const snack = carrot(0.42);
  snack.position.set(0, 0.42, 0.33); snack.rotation.set(-1.15, 0, 0);
  body.add(snack);

  const stars = new Group();
  stars.position.y = 1.42;
  for (let i = 0; i < 4; i++) stars.add(part(0.04, glossy('#ffd75e'), [Math.cos(i * 1.57) * 0.28, 0, Math.sin(i * 1.57) * 0.28]));
  body.add(stars);

  function neutral() {
    body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1);
    head.rotation.set(-0.12, 0, 0);
    group.rotation.y = FACING;
    stars.visible = snack.visible = false;
    ears.forEach((e, i) => e.rotation.set(-0.08, 0, i ? -0.14 : 0.14));
    for (const p of paws) p.rotation.set(-0.25, 0, 0);
    hind.forEach((h) => { h.rotation.set(0, 0, 0); h.position.y = 0.2; });
  }

  /** Upright on two legs, feet always near the ground: clearly not a jump. */
  function walk(p: number, strides = 2) {
    const phase = p * Math.PI * 2 * strides;
    const swing = Math.sin(phase);
    hind.forEach((h, i) => { const s = i ? -swing : swing; h.rotation.x = -s * 0.95; h.position.y = 0.2 + Math.max(0, Math.cos(phase + (i ? Math.PI : 0))) * 0.06; });
    paws.forEach((w, i) => { w.rotation.x = -0.25 + (i ? -swing : swing) * 0.7; });
    body.rotation.z = swing * 0.1;
    body.rotation.x = 0.07;
    head.rotation.z = -swing * 0.05;
    ears.forEach((e) => { e.rotation.x = -0.14 + Math.abs(swing) * 0.1; });
    return p;
  }

  /** One big jump: crouch, stretch through the air, land softly. */
  function leap(p: number, height: number) {
    const air = clamp((p - 0.14) / 0.7);
    const arc = Math.sin(air * Math.PI);
    const crouch = p < 0.14 ? p / 0.14 : p > 0.84 ? Math.sin(((p - 0.84) / 0.16) * Math.PI) : 0;
    const flying = air > 0 && air < 1 ? 1 : 0;
    body.position.y = arc * height;
    body.scale.set(1 + crouch * 0.07, 1 - crouch * 0.16 + arc * 0.05, 1 + crouch * 0.05 + arc * 0.1);
    body.rotation.x = flying * (air - 0.42) * 0.75;
    for (const h of hind) h.rotation.x = arc * 1.05;
    for (const w of paws) w.rotation.x = -0.25 - arc * 0.95;
    for (const e of ears) e.rotation.x = -0.08 - arc * 0.75 + crouch * 0.2;
    return ease(air);
  }

  /** What the rabbit does at a station, turned towards it. */
  function work(action: Step['action'], k: number) {
    const swing = Math.sin(k * Math.PI), beat = Math.sin(k * Math.PI * 6);
    group.rotation.y = FACING + 0.75 * clamp(k * 5);
    if (action === 'hide') { // hops into the bush; only the ears look out
      const into = clamp(k / 0.25), out = clamp((k - 0.8) / 0.2), deep = clamp((k - 0.2) * 9) * (1 - clamp((k - 0.76) * 9));
      group.position.z += (BUSH_Z - 0.16) * (ease(into) - ease(out));
      body.position.y = (Math.sin(into * Math.PI) + Math.sin(out * Math.PI)) * 0.42 - deep * 0.72;
      group.rotation.y += (0.35 - group.rotation.y) * clamp(deep); // both ears towards the player
      ears[0].rotation.z = 0.14 + Math.max(0, Math.sin(k * 30)) * 0.35 * deep;
      return;
    }
    if (action === 'wave') { paws[1].rotation.set(-2.7 * swing, 0, beat * 0.5 * swing); head.rotation.z = -0.12 * swing; return; }
    if (action === 'knock') { paws[1].rotation.x = -1.5 - Math.max(0, beat) * 0.5; body.rotation.x = 0.1; return; }
    if (action === 'ring') { paws[1].rotation.x = -2.9 * swing; body.scale.y = 1 + 0.08 * swing; return; }
    for (const w of paws) w.rotation.x = -0.25 - (action === 'pick' ? 1 : 1.9) * swing;
    body.rotation.x = action === 'pick' ? 0.5 * swing : 0.08 * swing;
  }

  let middle = 0; // number of the lane at z = 0
  return {
    group,
    setStartLane(lane: number) { middle = lane; },
    /** Pose during a step; `p` runs from 0 to 1. */
    move(step: Step, p: number) {
      const { x, toX, y, toY, action, event, hit } = step;
      const z = step.lane - middle, toZ = step.toLane - middle;
      const aside = action === 'left' ? -1 : action === 'right' ? 1 : 0; // left is away from the camera
      neutral();
      group.position.set(x, y * LEVEL_HEIGHT, z);
      if (aside) group.rotation.y = FACING - aside * (Math.PI / 2 - 0.12) * ease(clamp(Math.min(p, event === 'fell' ? p : 1 - p) * 5));
      if (event === 'worked' || event === 'mistake') {
        const part = action === 'hide' ? 0.75 : 0.5, q = event === 'worked' ? p / part : p;
        if (q < 1) { if (action) work(action, q); else { group.rotation.y = FACING + 0.6 * clamp(q * 4); head.rotation.z = 0.2 * Math.sin(q * Math.PI); } return; }
      }
      if (event === 'worked' || event === 'passed') { // a glance at the station, then on
        const from = event === 'worked' ? (action === 'hide' ? 0.75 : 0.5) : 0.22, q = clamp((p - from) / (1 - from));
        if (q > 0) walk(q); else head.rotation.y = Math.sin((p / from) * Math.PI) * 0.5;
        group.position.x = x + (toX - x) * q;
        return;
      }
      if (event === 'gaveUp') { this.rest('puzzled', p); return; }
      if (event === 'waiting') { ears[1].rotation.z = -0.14 - Math.sin(p * Math.PI) * 0.3; head.rotation.y = Math.sin(p * Math.PI) * 0.25; return; }
      if (event === 'ate' || event === 'grabbed') { // bends down to the ground in front of it
        const down = Math.sin(clamp(p * 1.1) * Math.PI);
        body.rotation.x = 0.55 * down;
        for (const w of paws) w.rotation.x = -0.25 - 0.9 * down;
        if (event === 'ate') head.rotation.x = 0.25 * down + Math.sin(p * 40) * 0.07;
        return;
      }
      if (event === 'bumped') {
        const forward = Math.sin(clamp(p * 1.2) * Math.PI);
        if (action === 'jump') body.position.y = Math.sin(clamp(p * 1.5) * Math.PI) * 0.55; else walk(p, 1);
        if (aside) group.position.z = z + aside * forward * 0.27;
        else group.position.x = x + forward * (hit === 'gate' ? 0.14 : 0.27);
        body.rotation.x = p > 0.42 ? -0.35 * forward : 0.15 * forward;
        for (const e of ears) e.rotation.x = p > 0.42 ? 0.6 * forward : -0.5 * forward;
        stars.visible = p > 0.45;
        return;
      }
      if (event === 'pushed' || event === 'strained') {
        walk(p, event === 'pushed' ? 2 : 3);
        for (const w of paws) w.rotation.x = -1.45;
        body.rotation.x = 0.24;
        group.position.x = event === 'pushed' ? x + (toX - x) * p : x + 0.06;
        return;
      }
      // Splashing down takes the last part of the step
      const q = event === 'fell' ? clamp(p / 0.7) : p;
      if (action === 'jump') {
        const far = toX - x > 1 || toY > y;
        const along = leap(q, far ? 1.15 : 0.85);
        group.position.x = x + (toX - x) * along;
        group.position.y = (y + (toY - y) * ease(clamp(along * 1.5))) * LEVEL_HEIGHT;
      } else {
        const along = walk(q);
        group.position.x = x + (toX - x) * along;
        group.position.z = z + (toZ - z) * along;
        group.position.y = (y + (toY - y) * q) * LEVEL_HEIGHT;
      }
      if (event === 'fell') group.position.y -= clamp((p - 0.62) / 0.3) ** (hit === 'cliff' ? 2 : 1) * (hit === 'cliff' ? RAVINE : SINK);
    },
    /** Pose between steps; `t` in seconds. */
    rest(mood: Mood, t: number) {
      neutral();
      if (mood === 'idle') {
        body.scale.y = 1 + Math.sin(t * 2.6) * 0.012;
        head.rotation.y = Math.sin(t * 0.8) * 0.2;
        const twitch = Math.max(0, Math.sin(t * 1.7) - 0.86) * 5;
        ears[1].rotation.z -= twitch * 0.35;
      }
      if (mood === 'happy') {
        // Catches the carrot, does a "binky" (the happy jump of rabbits), nibbles, and so on
        group.rotation.y = 0.62;
        if (t < CATCH) { for (const w of paws) w.rotation.x = -2.5; head.rotation.x = -0.45; body.scale.y = 1 + 0.06 * Math.sin((t / CATCH) * Math.PI); return; }
        const beat = ((t - CATCH + 1.72) % 2.6) / 2.6;
        snack.visible = true;
        for (const w of paws) w.rotation.x = -1.25;
        if (beat > 0.68) {
          const q = (beat - 0.68) / 0.32;
          body.position.y = Math.sin(q * Math.PI) * 0.5;
          group.rotation.y += Math.sin(q * Math.PI * 2) * 0.5;
          for (const h of hind) h.rotation.x = Math.sin(q * Math.PI) * 0.9;
          for (const e of ears) e.rotation.x = -Math.sin(q * Math.PI) * 0.6;
        } else {
          head.rotation.x = 0.1 + Math.sin(t * 22) * 0.035;
        }
      }
      if (mood === 'greet') { // looks at the player and waves from time to time
        const w = t % 5, up = clamp(Math.min(w, 2.2 - w) * 4);
        group.rotation.y = 0.62;
        body.scale.y = 1 + Math.sin(t * 2.6) * 0.012;
        head.rotation.set(-0.16, 0, 0.09 * up + Math.sin(t * 0.9) * 0.03);
        paws[1].rotation.set(-0.25 - 2.45 * up, 0, (0.35 + Math.sin(t * 11) * 0.38) * up);
        ears[0].rotation.z += Math.max(0, Math.sin(t * 1.7) - 0.86) * 1.8;
      }
      if (mood === 'munch') {
        group.rotation.y = 0.35;
        body.rotation.x = 0.12;
        head.rotation.x = 0.16 + Math.sin(t * 24) * 0.05;
        for (const w of paws) w.rotation.x = -1.3;
      }
      if (mood === 'refuse') {
        group.rotation.y = 0.35;
        head.rotation.y = Math.sin(t * 15) * 0.38;
        ears.forEach((e, i) => { e.rotation.z = i ? -0.4 : 0.4; });
      }
      if (mood === 'puzzled') {
        const k = clamp(t * 3);
        group.rotation.y = 0.8;
        head.rotation.z = 0.24 * k;
        ears[0].rotation.z = 0.14 + 1.15 * k;
        paws[1].rotation.x = -0.25 - 0.9 * k;
      }
      if (mood === 'wet') {
        body.position.y = Math.sin(t * 2.2) * 0.025;
        body.rotation.z = Math.sin(t * 26) * 0.012; // shivers
        ears.forEach((e, i) => { e.rotation.z = i ? -1.0 : 1.0; });
        for (const w of paws) w.rotation.x = -0.9;
      }
      if (mood === 'dizzy') {
        stars.visible = true; stars.rotation.y = t * 3.5;
        head.rotation.z = Math.sin(t * 2.6) * 0.14;
        ears.forEach((e, i) => { e.rotation.z = i ? -0.85 : 0.85; });
      }
    },
  };
}
