// Mushrooms of the training level: size and colour show exactly the two values the network sees.
import { CapsuleGeometry, Color, Group, MeshStandardMaterial, SphereGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Shroom } from '../../train/learn';
import { berryColor, CAP } from '../train/picture';
import { clump, dice, LEAVES } from './foliage';
import { capSkin, fungus, gillSkin, stemSkin } from './fungi';
import { mesh } from './shapes';

const PALE = new Color(CAP.pale), RED = new Color(CAP.red);

/** The redder, the more it looks like a toadstool: flakes only on reddish ones. */
function shroom(seed = 1) {
  const group = new Group();
  const cap = capSkin('#ffffff'), { group: body, flakes } = fungus(cap, gillSkin(), stemSkin(), seed, 1.25), one = new Color();
  group.add(body);
  return { group, show(s: Shroom, zoom = 1) { cap.color.copy(one.lerpColors(PALE, RED, s.red)); flakes.count = Math.round(13 * Math.min(1, Math.max(0, (s.red - 0.12) / 0.45))); group.scale.setScalar((0.65 + s.size * 0.95) * zoom); group.visible = true; } };
}

function berry(_seed = 1): ReturnType<typeof shroom> {
  const group = new Group(), skin = new MeshStandardMaterial({ roughness: 0.25 }), leaf = new MeshStandardMaterial({ color: '#4f9a4a', roughness: 0.8 });
  group.add(mesh(new SphereGeometry(0.21, 28, 20), skin, 0, 0.21, 0), mesh(new CapsuleGeometry(0.018, 0.1, 6, 8), leaf, 0, 0.46, 0));
  for (let i = 0; i < 5; i++) { const a = i * 1.257, l = mesh(new SphereGeometry(0.07, 12, 8), leaf, Math.cos(a) * 0.08, 0.41, Math.sin(a) * 0.08); l.scale.set(1.2, 0.3, 0.7); l.rotation.y = -a; group.add(l); }
  return { group, show(s: Shroom, zoom = 1) { skin.color.set(berryColor(s)); group.scale.setScalar((0.65 + s.size * 0.75) * zoom); group.visible = true; } };
}

/** Floating tick or cross above a tested mushroom. */
export function mark(ok: boolean) {
  const group = new Group(), color = ok ? '#0b9f6e' : '#ee3f67';
  const material = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35 });
  const bar = (length: number, x: number, y: number, turn: number) => { const m = mesh(new RoundedBoxGeometry(length, 0.075, 0.06, 3, 0.03), material, x, y); m.rotation.z = turn; m.castShadow = false; group.add(m); };
  if (ok) { bar(0.17, -0.09, -0.03, -0.8); bar(0.32, 0.075, 0.025, 0.85); } else { bar(0.32, 0, 0, 0.785); bar(0.32, 0, 0, -0.785); }
  group.rotation.y = 0.55;
  group.scale.setScalar(1.6);
  group.visible = false;
  return group;
}

export function createShrooms(parent: Group, berries = false) {
  const make = berries ? berry : shroom, example = make();
  example.group.position.set(1.1, 0, 0);
  const row = Array.from({ length: 8 }, (_, i) => {
    const m = make(i * 1.3 + 0.4), good = mark(true), bad = mark(false);
    m.group.position.set(i + 1, -0.05, 0.98);
    good.position.set(i + 1, 1.0, 0.98); bad.position.copy(good.position);
    parent.add(m.group, good, bad);
    return { ...m, good, bad };
  });
  parent.add(example.group);
  // The two bushes the berries come from
  if (berries) for (const [x, blue] of [[2.2, false], [6.2, true]] as const) {
    const bush = clump([[0, 0.34, 0, 0.42], [-0.36, 0.24, 0.06, 0.3], [0.37, 0.25, 0.04, 0.31], [0.05, 0.6, -0.04, 0.29]], blue ? LEAVES.deep : LEAVES.berry, dice(blue ? 8 : 4), 0.11);
    const ripe = new MeshStandardMaterial({ color: berryColor({ size: 0.5, red: 0.5, blue }), roughness: 0.25 });
    for (const [bx, by, bz] of [[-0.4, 0.3, 0.35], [-0.17, 0.46, 0.38], [0.08, 0.3, 0.42], [0.28, 0.47, 0.3], [0.48, 0.24, 0.32], [0.02, 0.72, 0.22], [-0.24, 0.16, 0.36]]) bush.add(mesh(new SphereGeometry(0.07, 14, 12), ripe, bx * 1.06, by * 1.03, bz * 1.1));
    bush.position.set(x, -0.05, -1.1); bush.scale.setScalar(1.2); parent.add(bush);
  }
  const clear = () => { example.group.visible = false; for (const m of row) m.group.visible = m.good.visible = m.bad.visible = false; };
  clear();
  return {
    clear,
    example(s: Shroom) { clear(); example.show(s, 1.5); },
    test(list: Shroom[]) { clear(); list.forEach((s, i) => row[i].show(s)); },
    /** Ticks and crosses for all at once, while the player turns the weights. */
    judge(right: boolean[]) { right.forEach((ok, i) => { row[i].good.visible = ok; row[i].bad.visible = !ok; }); },
    result(i: number, eaten: boolean, right: boolean) { row[i].group.visible = !eaten; row[i].good.visible = right; row[i].bad.visible = !right; },
  };
}
