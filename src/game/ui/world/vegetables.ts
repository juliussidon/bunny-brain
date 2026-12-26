// Carrots: the one at the goal, those in the vegetable patch and in the basket are the same model.
import { Group, LatheGeometry, SphereGeometry, Vector2 } from 'three';
import { fuse } from './fuse';
import { matte, mesh } from './shapes';

/** The tip points down, the shoulders are at the height of the group. */
export function carrot(size: number, color = '#ff8a3c', green = '#5fbf6a', fronds = 7): Group {
  const g = new Group(), skin = matte(color, { roughness: 0.5 }), leaf = matte(green);
  // Round shoulders, a few grooves, a fine tip
  const profile = Array.from({ length: 25 }, (_, i) => { const k = i / 24, groove = [0.22, 0.4, 0.57, 0.74].some((q) => Math.abs(k - q) < 0.022) ? 0.93 : 1; return new Vector2(Math.max(0.001, 0.175 * Math.min(1, Math.sqrt(k * 9)) * (1 - k ** 1.5) * groove), 0.09 - k * 0.82); });
  g.add(mesh(new LatheGeometry(profile.reverse(), 26), skin));
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.4, out = i ? 0.45 : 0, frond = new Group();
    for (let k = 0; k < 4; k++) { const l = mesh(new SphereGeometry(0.05 - k * 0.006, 10, 8), leaf, 0, 0.08 + k * 0.075, 0); l.scale.set(1.15 - k * 0.12, 1.1, 0.55); frond.add(l); }
    frond.position.set(Math.cos(a) * 0.045, 0.05, Math.sin(a) * 0.045); frond.rotation.set(Math.sin(a) * out, -a, -Math.cos(a) * out);
    g.add(frond);
  }
  g.scale.setScalar(size);
  return fuse(g);
}
