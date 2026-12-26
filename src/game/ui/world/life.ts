// Quiet life on the island: butterflies by day, fireflies in the evening, smoke from the chimney, dust under the paws.
// Few and small on purpose: nothing here may distract from the task or look like part of it.
import { Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Shape, ShapeGeometry, Sprite, Vector3 } from 'three';
import type { Land } from './models';
import { glow, haze, mesh } from './shapes';

function wing(): ShapeGeometry {
  const s = new Shape();
  s.moveTo(0, 0.02); s.bezierCurveTo(0.03, 0.13, 0.15, 0.14, 0.13, 0.05); s.bezierCurveTo(0.12, 0.01, 0.08, 0, 0.06, -0.005);
  s.bezierCurveTo(0.12, -0.03, 0.09, -0.1, 0.05, -0.085); s.bezierCurveTo(0.02, -0.075, 0.01, -0.04, 0, -0.03);
  return new ShapeGeometry(s, 8);
}
function butterfly(color: string) {
  const group = new Group(), skin = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.18, roughness: 0.7, side: DoubleSide }), shape = wing().rotateX(-Math.PI / 2);
  const wings = [1, -1].map((side) => { const w = mesh(shape, skin); w.scale.x = side; w.castShadow = false; group.add(w); return w; });
  const body = mesh(new PlaneGeometry(0.018, 0.15).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#4a3640', side: DoubleSide }), 0, 0.006, 0); body.castShadow = false;
  group.add(body); group.scale.setScalar(1.15);
  return { group, wings };
}

export function createLife(land: Land, evening: boolean, seed: number) {
  const group = new Group(), { length, back, front } = land;
  const wish = (i: number, k: number) => { const v = Math.sin(seed * 12.9 + i * 78.2 + k * 37.7) * 43758.5; return v - Math.floor(v); };
  // Behind the path one after the other, one more in front if there is meadow
  const flyers = evening ? [] : Array.from({ length: length > 9 ? 3 : 2 }, (_, i) => {
    const b = butterfly(['#ffd45e', '#ff9ec2', '#9fc4ff', '#fff3e0'][(seed + i) % 4]), ahead = i === 1 && front > 1.6;
    group.add(b.group);
    return { ...b, x: length * (0.25 + 0.5 * wish(i, 1)), z: ahead ? front - 0.75 : back + 0.9, reach: 0.9 + wish(i, 2) * 0.7, pace: 0.32 + wish(i, 3) * 0.12, a: wish(i, 4) * 6.28 };
  });
  const flies: { light: Sprite; air: Sprite; x: number; y: number; z: number; a: number }[] = evening ? Array.from({ length: Math.round(5 + length * 0.7) }, (_, i) => {
    const light = glow('#e9ff8a', 0.17, 0), ahead = wish(i, 1) < 0.4;
    const air = glow('#d8ff7a', 0.62, 0);
    group.add(light, air);
    return { light, air, x: wish(i, 2) * (length - 0.6) - 0.2, y: 0.4 + wish(i, 3) * 0.9, z: ahead ? front - 0.3 - wish(i, 4) * 0.7 : back + 0.3 + wish(i, 4) * 0.8, a: wish(i, 5) * 6.28 };
  }) : [];

  const vent = new Vector3(), chimney = land.group.getObjectByName('chimney');
  land.group.updateMatrixWorld(true);
  chimney?.getWorldPosition(vent);
  const smoke = chimney ? Array.from({ length: 5 }, () => { const s = haze(evening ? '#cdbfe6' : '#ffffff', 0.2, 0); group.add(s); return s; }) : [];
  const dust = Array.from({ length: 12 }, () => { const s = haze(evening ? '#b9a596' : '#e9d5ae', 0.2, 0); s.visible = false; group.add(s); return { s, age: 1, vx: 0, vz: 0 }; });
  let turn = 0;

  return {
    group,
    /** Little clouds where the paws touch the ground. */
    puff(at: Vector3, n: number) {
      for (let i = 0; i < n; i++) {
        const d = dust[turn = (turn + 1) % dust.length], a = (i / n) * 6.28 + turn;
        d.age = 0; d.vx = Math.cos(a) * (n > 2 ? 0.55 : 0.22) - 0.12; d.vz = Math.sin(a) * (n > 2 ? 0.4 : 0.15);
        d.s.position.set(at.x - 0.12, at.y + 0.07, at.z + 0.14); d.s.visible = true;
      }
    },
    animate(seconds: number, dt: number) {
      for (const { group: g, wings, x, z, reach, pace, a } of flyers) {
        const t = seconds * pace + a, px = x + Math.sin(t) * reach, pz = z + Math.sin(t * 1.7 + a) * 0.32;
        g.rotation.y = Math.atan2(Math.cos(t) * reach, Math.cos(t * 1.7 + a) * 0.54) + Math.PI;
        g.position.set(px, 0.85 + Math.sin(t * 2.3) * 0.2 + Math.sin(seconds * 9 + a) * 0.02, pz);
        const beat = 0.25 + Math.abs(Math.sin(seconds * 7.5 + a)) * 1.05; // wings go up and down together
        wings[0].rotation.z = beat; wings[1].rotation.z = -beat;
      }
      for (const { light, air, x, y, z, a } of flies) {
        light.position.set(x + Math.sin(seconds * 0.5 + a) * 0.35, y + Math.sin(seconds * 0.8 + a * 2) * 0.18, z + Math.cos(seconds * 0.4 + a) * 0.2);
        light.material.opacity = Math.max(0, Math.sin(seconds * 1.4 + a * 3)) ** 2 * 0.95;
        air.position.copy(light.position); air.material.opacity = light.material.opacity * 0.3;
      }
      smoke.forEach((s, i) => {
        const k = (seconds * 0.16 + i / smoke.length) % 1;
        s.position.set(vent.x + Math.sin(k * 3 + i) * 0.08 + k * 0.28, vent.y + k * 1.05, vent.z);
        s.scale.setScalar(0.13 + k * 0.36); s.material.opacity = Math.min(1, k * 6) * (1 - k) * 0.85;
      });
      for (const d of dust) if (d.s.visible) {
        d.age += dt / 0.55;
        if (d.age >= 1) { d.s.visible = false; continue; }
        d.s.position.x += d.vx * dt; d.s.position.z += d.vz * dt; d.s.position.y += 0.22 * dt;
        d.s.scale.setScalar(0.14 + d.age * 0.24); d.s.material.opacity = (1 - d.age) * 0.7;
      }
    },
    clear() { for (const d of dust) d.s.visible = false; },
  };
}

/** Petals that burst up around the winner and sail down. */
export function createPetals() {
  const COUNT = 84, tones = ['#ff8fb8', '#ff5f97', '#ffffff', '#ffcf3d', '#27d8c5', '#ff8a2f'].map((c) => new Color(c));
  const leaf = new PlaneGeometry(0.17, 0.115, 2, 1), p = leaf.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.45);
  const petals = new InstancedMesh(leaf, new MeshBasicMaterial({ side: DoubleSide, toneMapped: false }), COUNT);
  petals.frustumCulled = false; petals.visible = false;
  const list = Array.from({ length: COUNT }, (_, i) => { petals.setColorAt(i, tones[i % tones.length]); return { at: new Vector3(), v: new Vector3(), spin: 0, a: 0 }; });
  const axis = new Vector3(0.5, 0.7, 0.3).normalize(), turn = new Quaternion(), size = new Vector3(), m = new Matrix4();
  let age = Infinity;
  const LIFE = 3.4;
  return {
    mesh: petals as Mesh,
    burst(from: Vector3) {
      age = 0; petals.visible = true;
      for (const q of list) {
        const a = Math.random() * 6.28, out = 0.4 + Math.random() * 1.5;
        q.at.copy(from); q.at.y += 0.5; q.v.set(Math.cos(a) * out, 2.6 + Math.random() * 2.6, Math.sin(a) * out); q.spin = 3 + Math.random() * 7; q.a = Math.random() * 6.28;
      }
    },
    clear() { age = Infinity; petals.visible = false; },
    animate(dt: number) {
      if (!petals.visible) return;
      age += dt;
      if (age > LIFE) { petals.visible = false; return; }
      list.forEach((q, i) => {
        q.v.y = Math.max(-0.75, q.v.y - 6.2 * dt); q.v.x *= 1 - 0.9 * dt; q.v.z *= 1 - 0.9 * dt; // petals are light: they soon only sail
        q.at.addScaledVector(q.v, dt); q.at.x += Math.sin(age * 3 + q.a) * 0.22 * dt;
        m.compose(q.at, turn.setFromAxisAngle(axis, q.a + age * q.spin), size.setScalar(Math.min(1, age * 8) * Math.min(1, (LIFE - age) * 2)));
        petals.setMatrixAt(i, m);
      });
      petals.instanceMatrix.needsUpdate = true;
    },
  };
}
