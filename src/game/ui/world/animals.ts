// The animals Mochi meets. All of them look towards +z. What the player has to tell apart (long nose, bushy tail, stripes) is exaggerated.
import { Color, ConeGeometry, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { coatOf, egg, eyes, limb, nose, sculpt } from './sculpt';
import { ball, matte } from './shapes';

/** How far outside an egg-shaped patch a point is. */
const patch = (x: number, y: number, z: number, c: [number, number, number], r: [number, number, number]) => (Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]) - 1) * Math.min(...r);
/** Between two values: below 0 inside. */
const between = (v: number, a: number, b: number) => Math.max(a - v, v - b);

/** Fox: long nose, big ears, bushy tail with a white tip, dark socks. */
export function fox(): Group {
  const g = new Group(), clay = sculpt('fox', '#ee7a2f', [
    egg([0, 0.31, -0.07], [0.15, 0.15, 0.23]), egg([0, 0.34, 0.08], [0.14, 0.17, 0.12]),
    limb([0.085, 0.27, 0.09], [0.085, 0.05, 0.11], 0.06, 0.044, 0.05, true), egg([0.085, 0.036, 0.135], [0.05, 0.036, 0.065], 0.03, true),
    limb([0.09, 0.25, -0.2], [0.09, 0.05, -0.21], 0.085, 0.044, 0.05, true), egg([0.09, 0.036, -0.185], [0.05, 0.036, 0.065], 0.03, true),
    egg([0, 0.59, 0.13], [0.2, 0.17, 0.17]), limb([0.11, 0.545, 0.14], [0.235, 0.5, 0.1], 0.095, 0.02, 0.06, true),
    limb([0, 0.54, 0.25], [0, 0.52, 0.4], 0.085, 0.034, 0.06), limb([0.115, 0.69, 0.1], [0.165, 0.92, 0.08], 0.085, 0.014, 0.03, true, 0.55),
    limb([0, 0.33, -0.25], [0.04, 0.36, -0.42], 0.055, 0.09), limb([0.04, 0.36, -0.42], [0.08, 0.56, -0.53], 0.09, 0.135), limb([0.08, 0.56, -0.53], [0.05, 0.84, -0.47], 0.135, 0.012),
  ], (x, y, z, brush) => {
    const a = Math.abs(x), white = '#fff6ea', dark = '#4a2a26';
    if (z < -0.3) { brush(0.665 - y + 0.02 * Math.sin(x * 60), white, 0.03); return; }
    brush(patch(x, y, z, [0, 0.33, 0.2], [0.105, 0.2, 0.12]), white, 0.03);
    if (z > 0.02 && y > 0.4) brush(Math.max(y - (0.535 + a * 0.12 - Math.max(0, z - 0.3) * 0.1), 0.16 - z - a * 0.3), white, 0.022);
    if (y > 0.7) { brush(Math.max(patch(a, y, 0, [0.138, 0.77, 0], [0.042, 0.1, 1]) * 1, 0.1 - z), '#ffe3cf', 0.018); brush(0.865 - y, dark, 0.04); }
    brush(y - 0.13, dark, 0.05);
  });
  g.add(coatOf(clay), eyes(clay, [0, 0.59, 0.13], [0.52, 0.12, 0.8], 0.033), nose(clay, [0, 0.53, 0.3], [0, 0.06, 1], 0.031));
  return g;
}

/** Hedgehog: pointed nose, a coat full of spikes; no tail, no stripes. */
export function hedgehog(): Group {
  const g = new Group(), clay = sculpt('hedgehog', '#5d4336', [
    egg([0, 0.25, -0.07], [0.225, 0.205, 0.245]), egg([0, 0.225, 0.13], [0.155, 0.145, 0.14], 0.06), limb([0, 0.215, 0.23], [0, 0.235, 0.405], 0.078, 0.022, 0.06),
    egg([0.115, 0.34, 0.14], [0.046, 0.05, 0.024], 0.02, true), egg([0.095, 0.036, 0.12], [0.05, 0.036, 0.075], 0.03, true), egg([0.105, 0.036, -0.16], [0.05, 0.036, 0.075], 0.03, true),
    limb([0.13, 0.17, 0.13], [0.1, 0.12, 0.22], 0.04, 0.034, 0.03, true), limb([0.09, 0.14, 0.08], [0.095, 0.04, 0.1], 0.05, 0.036, 0.04, true), limb([0.1, 0.14, -0.16], [0.105, 0.04, -0.17], 0.055, 0.036, 0.04, true),
  ], (x, y, z, brush) => {
    brush(Math.min(0.09 + Math.max(0, y - 0.3) * 0.5 - z, y - 0.09), '#f0d3ab', 0.03);
    brush(patch(Math.abs(x), y, z, [0.105, 0.2, 0.23], [0.035, 0.026, 0.05]), '#f2a58f', 0.03);
    brush(patch(Math.abs(x), y, z, [0.115, 0.345, 0.17], [0.024, 0.028, 0.03]), '#d99a80', 0.015);
  });
  const count = 560, spikes = new InstancedMesh(new ConeGeometry(0.0125, 0.115, 6).translate(0, 0.04, 0), matte('#ffffff', { roughness: 0.6 }), count), up = new Vector3(0, 1, 0), tones = ['#4a352b', '#7a5a47', '#5f4638', '#c09c78', '#8d6b55'].map((c) => new Color(c));
  for (let i = 0; i < count; i++) {
    const y = 1 - 1.32 * ((i + 0.5) / count), a = i * 2.39996, r = Math.sqrt(1 - y * y), out = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r), at = clay.hit([0, 0.25, -0.07], [out.x, out.y, out.z]);
    const size = at.z > 0.075 + Math.max(0, at.y - 0.3) * 0.5 ? 0 : 0.8 + ((i * 7) % 10) / 22;
    out.z -= 0.85; out.y += 0.1; out.normalize();
    spikes.setMatrixAt(i, new Matrix4().compose(at, new Quaternion().setFromUnitVectors(up, out), new Vector3(size, size, size))); spikes.setColorAt(i, tones[i % 5]);
  }
  spikes.castShadow = spikes.receiveShadow = true;
  g.add(coatOf(clay), spikes, eyes(clay, [0, 0.24, 0.13], [0.55, 0.32, 0.75], 0.027), nose(clay, [0, 0.225, 0.3], [0, 0.08, 1], 0.031));
  return g;
}

/** Chipmunk: flat round face with full cheeks, stripes, a tail that curls up behind it, and an acorn. */
export function chipmunk(): Group {
  const g = new Group(), fur = '#bf7a48', cream = '#fbe8ca', dark = '#3d2620', clay = sculpt('chipmunk', fur, [
    egg([0, 0.24, -0.02], [0.165, 0.2, 0.155]), egg([0.11, 0.13, 0.02], [0.085, 0.1, 0.12], 0.05, true), egg([0.1, 0.032, 0.13], [0.05, 0.032, 0.09], 0.03, true),
    egg([0, 0.55, 0.04], [0.185, 0.165, 0.165], 0.04), egg([0.105, 0.495, 0.11], [0.09, 0.08, 0.085], 0.05, true), egg([0, 0.51, 0.19], [0.05, 0.036, 0.034], 0.03),
    egg([0.128, 0.71, 0.02], [0.052, 0.062, 0.025], 0.025, true), limb([0.135, 0.34, 0.06], [0.05, 0.285, 0.17], 0.045, 0.035, 0.03, true),
    limb([0, 0.1, -0.14], [0.03, 0.16, -0.32], 0.05, 0.09), limb([0.03, 0.16, -0.32], [0.06, 0.48, -0.39], 0.09, 0.12), limb([0.06, 0.48, -0.39], [0.05, 0.76, -0.33], 0.12, 0.125), limb([0.05, 0.76, -0.33], [0.05, 0.82, -0.2], 0.125, 0.05),
  ], (x, y, z, brush) => {
    const a = Math.abs(x);
    if (z < -0.19 + Math.max(0, y - 0.6) * 0.3) { const c = Math.abs(x - 0.05); brush(0.095 - c, cream, 0.05); brush(c - 0.034, dark, 0.03); return; }
    if (y < 0.405) {
      const turn = Math.atan2(a, -z - 0.02), ends = Math.max(0.09 - y, y - 0.4);
      for (const [from, to, color] of [[-1, 0.13, dark], [0.75, 1, dark], [1, 1.32, cream], [1.32, 1.58, dark]] as const) brush(Math.max(between(turn, from, to) * 0.16, ends), color, 0.012);
      brush(Math.max(patch(x, y, z, [0, 0.24, 0.15], [0.1, 0.16, 0.09]), y - 0.4), cream, 0.025);
      return;
    }
    // Cream above and below the eye, a dark line through it, three lines over the head
    const line = 0.565 + (0.16 - z) * 0.28;
    if (a > 0.045) { brush(Math.max(between(y, line - 0.065, line + 0.062), z - 0.2), cream, 0.012); brush(Math.max(between(y, line - 0.016, line + 0.018), z - 0.2), dark, 0.012); }
    brush(Math.max(a - 0.016, 0.6 - y), dark, 0.012); brush(Math.max(between(a, 0.05, 0.072), 0.645 - y), dark, 0.012);
    brush(patch(a, y, z, [0.09, 0.47, 0.18], [0.09, 0.055, 0.09]), cream, 0.025);
    brush(patch(a, y, z, [0.128, 0.715, 0.05], [0.028, 0.036, 0.03]), '#f0ab92', 0.014);
  });
  g.add(coatOf(clay), eyes(clay, [0, 0.55, 0.04], [0.56, 0.15, 0.8], 0.036), nose(clay, [0, 0.52, 0.1], [0, 0.04, 1], 0.019, '#8a4a44'));
  g.add(ball(0.055, '#d1954a', 0, 0.29, 0.215, [0.9, 1.15, 0.9]), ball(0.06, '#7a4a26', 0, 0.335, 0.215, [1, 0.5, 1]), ball(0.012, '#5f3a20', 0, 0.372, 0.215));
  return g;
}

/** Badger: low and broad, long nose, bold black and white stripes on its face and along its back. */
export function badger(): Group {
  const g = new Group(), white = '#fffaf0', black = '#22212a', clay = sculpt('badger', '#98a1ac', [
    egg([0, 0.29, -0.12], [0.215, 0.185, 0.275]), egg([0, 0.31, 0.05], [0.17, 0.165, 0.14]),
    limb([0.125, 0.2, 0.08], [0.125, 0.05, 0.1], 0.078, 0.058, 0.05, true), egg([0.125, 0.038, 0.135], [0.06, 0.038, 0.075], 0.03, true),
    limb([0.13, 0.2, -0.27], [0.13, 0.05, -0.27], 0.085, 0.058, 0.05, true), egg([0.13, 0.038, -0.24], [0.06, 0.038, 0.075], 0.03, true),
    egg([0, 0.465, 0.17], [0.175, 0.15, 0.165], 0.05), limb([0, 0.43, 0.27], [0, 0.4, 0.45], 0.1, 0.05, 0.06), egg([0.13, 0.59, 0.1], [0.05, 0.05, 0.03], 0.025, true),
    limb([0, 0.33, -0.36], [0, 0.4, -0.49], 0.06, 0.028),
  ], (x, y, z, brush) => {
    const a = Math.abs(x);
    if (y > 0.545 && a > 0.085 && z < 0.16) { brush(-1, black); brush(0.622 - y, white, 0.012); return; }
    if (y < 0.33 + z * 0.35 && z < 0.24 || z < 0.075) {
      if (y > 0.2) for (const [from, to, color] of [[-1, 0.034, white], [0.034, 0.086, black], [0.086, 0.128, white], [0.128, 0.172, black]] as const) brush(Math.max(between(a, from, to), 0.24 - y), color, 0.01);
      brush(y - 0.16, black, 0.05); brush(Math.max(y - 0.31, 0.12 - z), black, 0.03);
      return;
    }
    brush(-1, white);
    const along = clamp01((z - 0.1) / 0.36); // the stripe gets narrower towards the nose
    brush(Math.max(between(a, 0.042 - along * 0.012, 0.128 - along * 0.075), 0.425 - y - along * 0.02), black, 0.01);
  });
  g.add(coatOf(clay, 0.25), eyes(clay, [0, 0.475, 0.17], [0.5, 0.3, 0.75], 0.027, '#f4efe6'), nose(clay, [0, 0.405, 0.36], [0, 0.1, 1], 0.041));
  return g;
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Water animals. */
export function duck(young: boolean): Group {
  const g = new Group(), coat = young ? '#ffd84d' : '#c0a184', clay = sculpt(young ? 'duckling' : 'duck', coat, [
    egg([0, 0.085, -0.02], [0.13, 0.1, 0.185]), limb([0, 0.11, -0.13], [0, 0.2, -0.25], 0.07, 0.012), egg([0.105, 0.115, -0.04], [0.04, 0.065, 0.135], 0.02, true),
    limb([0, 0.13, 0.09], [0, 0.24, 0.12], 0.075, 0.058, 0.05), egg([0, 0.28, 0.13], [0.088, 0.084, 0.09], 0.03), egg([0, 0.262, 0.225], [0.044, 0.016, 0.058], 0.012),
  ], (x, y, z, brush) => {
    if (z > 0.2 && y > 0.22) { brush(0.212 - z, '#ff9d2e', 0.01); return; }
    if (young) { brush(Math.max(0.095 - Math.abs(x), z - 0.08), '#f7c632', 0.03); return; }
    const neck = y + z * 0.12;
    brush(Math.max(0.19 - neck, 0.02 - z), '#17805a', 0.012); brush(Math.max(between(neck, 0.176, 0.196), 0.02 - z), '#ffffff', 0.01); brush(Math.max(neck - 0.176, 0.05 - z), '#8a5138', 0.03);
    brush(Math.max(0.105 - Math.abs(x), z - 0.09, y - 0.16), '#94735a', 0.02); brush(Math.max(between(z, -0.115, -0.075), 0.11 - Math.abs(x)), '#3d6fd0', 0.01); brush(z + 0.17, '#5d4638', 0.03);
  }, 0.01);
  g.add(coatOf(clay, 0.2), eyes(clay, [0, 0.29, 0.13], [0.75, 0.2, 0.55], 0.016));
  return g;
}
export function frog(): Group {
  const g = new Group(), clay = sculpt('frog', '#83cb3d', [
    egg([0, 0.085, 0], [0.115, 0.08, 0.12]), egg([0.055, 0.155, 0.05], [0.042, 0.042, 0.042], 0.02, true), egg([0.105, 0.05, -0.05], [0.045, 0.045, 0.08], 0.02, true),
    limb([0.075, 0.06, 0.07], [0.1, 0.015, 0.11], 0.024, 0.02, 0.02, true), egg([0.13, 0.012, 0.02], [0.03, 0.013, 0.055], 0.02, true),
  ], (x, y, z, brush) => {
    brush(Math.max(y - 0.085, 0.045 - z), '#eef8bd', 0.02); brush(patch(Math.abs(x), y, z, [0.05, 0.155, -0.045], [0.022, 0.03, 0.03]), '#4f9a2c', 0.012); brush(patch(x, y, z, [0, 0.16, -0.02], [0.02, 0.03, 0.03]), '#4f9a2c', 0.012);
    brush(Math.max(between(y, 0.082, 0.089), 0.07 - z), '#3f7a24', 0.008);
  }, 0.008);
  g.add(coatOf(clay, 0.1), eyes(clay, [0.055, 0.16, 0.05], [0.35, 0.25, 0.9], 0.021));
  return g;
}
export function fish(): Group {
  const g = new Group(), clay = sculpt('fish', '#ff8a3c', [
    egg([0, 0, 0], [0.065, 0.095, 0.17]), limb([0, 0, -0.14], [0, 0.085, -0.27], 0.035, 0.03, 0.03), limb([0, 0, -0.14], [0, -0.085, -0.27], 0.035, 0.03, 0.03),
    limb([0, 0.08, 0.02], [0, 0.13, -0.08], 0.03, 0.016, 0.03), limb([0.05, -0.02, 0.03], [0.11, -0.04, -0.04], 0.02, 0.018, 0.02, true),
  ], (x, y, z, brush) => { brush(y + 0.035, '#ffe0b8', 0.05); brush(between(z, 0.055, 0.085), '#fff8ee', 0.01); brush(between(z, -0.075, -0.045), '#fff8ee', 0.01); brush(z + 0.21, '#ffc27a', 0.05); void x; }, 0.009);
  g.add(coatOf(clay, 0.2), eyes(clay, [0, 0.015, 0.09], [0.9, 0.2, 0.35], 0.018));
  return g;
}
