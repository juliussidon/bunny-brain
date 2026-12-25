// Water that lies in the ground: winding streams with waterfalls, ponds and puddles, and something different going on in each stream.
import { BufferAttribute, BufferGeometry, CapsuleGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, MeshBasicMaterial, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, Shape, TorusGeometry, Vector3 } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { duck, fish, frog } from './animals';
import { boulder, hills, NOISE } from './island';
import { ball, clamp, cone, glow, matte, mesh } from './shapes';

/** How far below the meadow the water stands, and how much wider than the water its bed is. */
const LOW = 0.035, BED = 0.1;
export const CUT = 0.17;

/** Clear at the bank, deep in the middle, with a moving line of foam. `aEdge` = distance to the bank, `aFlow` = along and across the current. */
export function waterMaterial(time: { value: number }, speed: number): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 0.16, transparent: true, depthWrite: false, side: DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time; s.uniforms.uSpeed = { value: speed };
    s.vertexShader = `attribute float aEdge; attribute vec2 aFlow; attribute float aFade; varying float vEdge; varying vec2 vFlow; varying float vFade;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = aEdge; vFlow = aFlow; vFade = aFade;');
    s.fragmentShader = `uniform float uTime, uSpeed; varying float vEdge; varying vec2 vFlow; varying float vFade;${NOISE}
      float ripple(vec2 p) { float t = uTime; return noise2(vec2(p.x * 2.6 - t * uSpeed * 2.6, p.y * 8.0)) * 0.6 + noise2(vec2(p.x * 6.0 - t * uSpeed * 7.0 + 3.0, p.y * 13.0 + t * 0.25)) * 0.4; }
      ${s.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      float wave = ripple(vFlow), rim = vEdge + (noise2(vFlow * 7.0 + uTime * 0.35) - 0.5) * 0.07;
      float deep = smoothstep(0.03, 0.4, vEdge);
      vec3 tone = mix(vec3(0.16, 0.62, 0.66), vec3(0.02, 0.27, 0.46), deep);
      tone += vec3(0.16, 0.24, 0.24) * smoothstep(0.6, 0.85, wave) * (0.35 + 0.4 * deep);
      float foam = 1.0 - smoothstep(0.03, 0.055, abs(rim - 0.075));
      foam = max(foam * 0.7, (1.0 - vFade) * smoothstep(0.42, 0.62, wave));
      diffuseColor.rgb = mix(tone, vec3(0.86, 0.97, 0.98), foam);
      diffuseColor.a = max(mix(0.12, 0.93, smoothstep(0.0, 0.26, vEdge)), foam * 0.85) * smoothstep(0.0, 0.9, vFade);`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      float w0 = ripple(vFlow); normal = normalize(normalize(vNormal) + (viewMatrix * vec4(w0 - ripple(vFlow + vec2(0.03, 0.0)), 0.0, w0 - ripple(vFlow + vec2(0.0, 0.03)), 0.0)).xyz * 0.55);`);
  };
  return m;
}
/** A net of points: `at(i, j)` gives place, distance to the bank, place in the current and how solid the water is there. */
function sheet(columns: number, rows: number, material: MeshStandardMaterial, at: (i: number, j: number) => { p: [number, number, number]; edge: number; flow: [number, number]; fade?: number }): Mesh {
  const p: number[] = [], e: number[] = [], f: number[] = [], a: number[] = [], index: number[] = [], w = columns + 1;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) { const v = at(i, j); p.push(...v.p); e.push(v.edge); f.push(...v.flow); a.push(v.fade ?? 1); if (i < columns && j < rows) { const q = j * w + i; index.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); } }
  const g = new BufferGeometry();
  for (const [name, list, n] of [['position', p, 3], ['aEdge', e, 1], ['aFlow', f, 2], ['aFade', a, 1]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(list), n));
  g.setIndex(index); g.computeVertexNormals();
  if (g.getAttribute('normal').getY(0) < 0) { g.setIndex(index.reverse()); g.computeVertexNormals(); } // the front has to face the sky
  const normal = g.getAttribute('normal'); for (let i = 0; i < normal.count; i++) if (normal.getY(i) < 0) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  const m = mesh(g, material); m.castShadow = false; m.renderOrder = 1;
  return m;
}
/** Still water inside an outline that has been drawn around the line from `x0` to `x1`. */
export function pool(points: [number, number][], x0: number, x1: number, z: number, y: number, time: { value: number }): Mesh {
  return sheet(points.length, 7, waterMaterial(time, 0.05), (i, j) => {
    const [x, pz] = points[i % points.length], cx = Math.max(x0, Math.min(x1, x)), k = j / 7, l = Math.hypot(x - cx, pz - z);
    const at: [number, number] = [x + (cx - x) * k, pz + (z - pz) * k];
    return { p: [at[0], y, at[1]], edge: l * k, flow: at };
  });
}
/** Rain water lying flat on a path tile: no rim, an uneven outline with a few drops beside it, wet stone around it and the sky in it. */
export function puddle(x: number, z: number, time: { value: number }, evening: boolean): Mesh {
  const m = new Mesh(new PlaneGeometry(1.24, 1.24).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uTime: time, uSeed: { value: x * 1.7 + z * 3.1 }, uDusk: { value: evening ? 1 : 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime, uSeed, uDusk; varying vec2 vP;${NOISE}
      float join(float a, float b) { float h = clamp(0.5 + 0.5 * (b - a) / 0.09, 0.0, 1.0); return mix(b, a, h) - 0.09 * h * (1.0 - h); }
      float spot(vec2 p, float a, float far, float r) { a += uSeed; return length((p - vec2(cos(a), sin(a)) * far) * vec2(0.88, 1.06)) - r; }
      float shape(vec2 p) {
        p = p * 0.84 + (vec2(noise2(p * 5.0 + uSeed), noise2(p * 5.0 + uSeed + 9.0)) - 0.5) * 0.08;
        float d = join(join(spot(p, 0.4, 0.13, 0.25), spot(p, 2.7, 0.17, 0.21)), join(spot(p, 4.4, 0.2, 0.15), spot(p, 1.5, 0.22, 0.13)));
        return min(d, min(spot(p, 5.5, 0.43, 0.04), 1.0));
      }
      float ring(vec2 p, float n) { // now and then a drop falls in and rings run outwards
        float t = uTime * 0.42 + n * 0.5 + uSeed, k = fract(t), c = floor(t) + n * 7.0 + uSeed;
        float d = length(p - (vec2(hash2(vec2(c, 1.0)), hash2(vec2(c, 2.0))) - 0.5) * 0.36);
        return sin(clamp((d - k * 0.32) * 70.0, -6.283, 6.283)) * (1.0 - k) * smoothstep(0.0, 0.06, k);
      }
      void main() {
        float d = shape(vP), wave = ring(vP, 0.0) + ring(vP, 1.0), water = 1.0 - smoothstep(-0.006, 0.006, d), deep = smoothstep(0.0, 0.16, -d);
        vec2 q = vP + wave * 0.012;
        vec3 sky = mix(mix(vec3(0.13, 0.47, 0.75), vec3(0.4, 0.74, 0.9), smoothstep(-0.35, 0.4, q.y - q.x * 0.5)), mix(vec3(0.05, 0.14, 0.4), vec3(0.24, 0.4, 0.72), smoothstep(-0.35, 0.4, q.y - q.x * 0.5)), uDusk);
        vec3 cloud = mix(vec3(0.93, 0.98, 1.0), vec3(0.72, 0.6, 0.86), uDusk);
        sky = mix(sky, cloud, smoothstep(0.56, 0.76, noise2(q * vec2(4.2, 7.0) + uSeed + uTime * 0.05)) * mix(0.5, 0.35, uDusk) * deep);
        sky += wave * 0.09;
        sky = mix(sky * 0.72, sky, smoothstep(0.0, 0.05, -d)); // the thin edge lets the stone through
        float damp = (1.0 - smoothstep(0.0, 0.1, d + (noise2(vP * 14.0) - 0.5) * 0.04)) * 0.42;
        gl_FragColor = vec4(mix(vec3(0.2, 0.14, 0.08), sky, water), max(damp, water * mix(0.72, 0.97, deep)));
        #include <colorspace_fragment>
      }`,
  }));
  m.position.set(x, 0.014, z); m.renderOrder = 1;
  return m;
}
/** A round-cornered pond whose bank is not quite even; `wider` moves it outwards. */
export function pondShape(x0: number, x1: number, z0: number, z1: number, wider: number): [number, number][] {
  const r = (z1 - z0) / 2, z = (z0 + z1) / 2, out: [number, number][] = [], add = (x: number, pz: number, nx: number, nz: number) => { const k = wider + (hills(x * 2.1, pz * 2.1 + 5) - 0.5) * 0.12; out.push([x + nx * k, pz + nz * k]); };
  const straight = Math.ceil((x1 - x0 - 2 * r) * 5);
  for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI; add(x1 - r + Math.cos(a) * r, z + Math.sin(a) * r, Math.cos(a), Math.sin(a)); }
  for (let i = 0; i < straight; i++) add(x1 - r - ((x1 - x0 - 2 * r) * i) / straight, z1, 0, 1);
  for (let i = 0; i < 16; i++) { const a = Math.PI / 2 + (i / 16) * Math.PI; add(x0 + r + Math.cos(a) * r, z + Math.sin(a) * r, Math.cos(a), Math.sin(a)); }
  for (let i = 0; i < straight; i++) add(x0 + r + ((x1 - x0 - 2 * r) * i) / straight, z0, 0, -1);
  return out;
}

/**
 * `flow` is the axis along which the water runs, `from`..`to` its length, `lo`..`hi` its width at the path.
 * Between `calm` it stays straight, because the rabbit crosses there. `bend` = which way it winds, 0 = only the outer bank wavers.
 */
export interface Course { flow: 'x' | 'z'; from: number; to: number; lo: number; hi: number; calm: [number, number]; bend: number; outer?: -1 | 1 }
export const GUESTS = ['log', 'frog', 'fish', 'ducks'] as const;
export type Guest = (typeof GUESTS)[number];

const smooth = (k: number) => k * k * (3 - 2 * k);
/** The two banks at a point of the course. */
export function banks(c: Course, t: number): [number, number] {
  const wave = (a: number) => 0.5 + 0.5 * Math.sin(t * a + c.lo * 3);
  if (c.outer) { const out = 0.05 + 0.2 * wave(1.9) + 0.07 * wave(4.3); return c.outer < 0 ? [c.lo - out, c.hi] : [c.lo, c.hi + out]; }
  const away = Math.max(c.calm[0] - t, t - c.calm[1], 0), k = smooth(clamp(away / 1.1)), shift = c.bend * (t < c.calm[0] ? 1 : -0.7) * 0.42 * k;
  return [c.lo + shift - k * 0.16 * wave(3.1), c.hi + shift + k * 0.16 * wave(2.3)];
}
export function wet(c: Course, x: number, z: number, margin: number): boolean {
  const [t, side] = c.flow === 'z' ? [z, x] : [x, z];
  if (t < c.from - margin || t > c.to + margin) return false;
  const [lo, hi] = banks(c, t);
  return side > lo - margin && side < hi + margin;
}
/** A flat band between the two banks, `wider` than the water on both sides. */
function band(c: Course, wider: number, height: number, top: number, ends = 0) {
  const steps = Math.ceil((c.to - c.from) * 8), soft = 0.025, points: [number, number][] = [];
  const at = (i: number) => c.from + ends + soft + ((c.to - c.from - 2 * (ends + soft)) * i) / steps;
  for (let i = 0; i <= steps; i++) points.push([banks(c, at(i))[0] - wider + soft, at(i)]);
  for (let i = steps; i >= 0; i--) points.push([banks(c, at(i))[1] + wider - soft, at(i)]);
  const s = new Shape();
  points.forEach(([side, t], i) => { const [x, y] = c.flow === 'z' ? [side, -t] : [t, -side]; if (i) s.lineTo(x, y); else s.moveTo(x, y); });
  const g = new ExtrudeGeometry(s, { depth: height - soft * 2, bevelThickness: soft, bevelSize: soft, bevelSegments: 3 });
  g.rotateX(-Math.PI / 2).translate(0, top - height + soft, 0);
  return toCreasedNormals(g, 0.7);
}

function log(length: number): Group {
  const g = new Group(), bark = matte('#8a5c3c'), cut = matte('#e6bd86');
  const trunk = mesh(new CylinderGeometry(0.135, 0.155, length, 20), bark); trunk.rotation.x = Math.PI / 2;
  g.add(trunk);
  for (const s of [-1, 1]) {
    const end = mesh(new CylinderGeometry(0.118, 0.118, 0.02, 20), cut, 0, 0, s * (length / 2)); end.rotation.x = Math.PI / 2;
    g.add(end, mesh(new TorusGeometry(0.06, 0.008, 6, 18), bark, 0, 0, s * (length / 2 + 0.01)));
  }
  g.add(ball(0.14, '#58b253', 0.02, 0.075, 0.12, [0.95, 0.6, 1.9]), ball(0.09, '#6cc26e', -0.03, 0.08, -0.27, [0.95, 0.65, 1.4]));
  const twig = mesh(new CapsuleGeometry(0.032, 0.16, 6, 10), bark, 0.12, 0.14, -0.1); twig.rotation.z = -0.7;
  g.add(twig, ball(0.055, '#8fe07a', 0.2, 0.22, -0.1, [1.4, 0.45, 0.8]), ball(0.045, '#8fe07a', 0.15, 0.25, -0.06, [0.8, 0.45, 1.3]));
  return g;
}
function lilyPad(r: number, flower: boolean): Group {
  const g = new Group(), leaf = mesh(new CylinderGeometry(r, r * 0.94, 0.025, 30, 1, false, 0.3, Math.PI * 2 - 0.6), matte('#3f9f58', { roughness: 0.5 }));
  g.add(leaf);
  if (flower) { for (let i = 0; i < 6; i++) g.add(ball(0.05, '#ff9cc4', Math.cos(i * 1.05) * 0.06, 0.05, Math.sin(i * 1.05) * 0.06, [0.8, 1.1, 0.8])); g.add(ball(0.035, '#ffd95e', 0, 0.09, 0)); }
  return g;
}
export function buildStream(course: Course, guest: Guest, rand: () => number, ground: number, time: { value: number }) {
  const group = new Group(), between = (a: number, b: number) => a + rand() * (b - a), turn = course.flow === 'z' ? 0 : Math.PI / 2;
  const top = ground - LOW;
  /** Point `k` of the way from one bank to the other. */
  const point = (t: number, k: number, y: number) => { const [lo, hi] = banks(course, t), side = lo + (hi - lo) * k; return course.flow === 'z' ? new Vector3(side, y, t) : new Vector3(t, y, side); };
  group.add(mesh(band(course, CUT + 0.05, 0.2, ground - 0.09, 0.05), matte('#dcbf8b')));
  const steps = Math.ceil((course.to - course.from) * 6), across = 12, material = waterMaterial(time, 0.32);
  const flat = (t: number, i: number) => { const [lo, hi] = banks(course, t), w = hi - lo + 2 * BED, k = i / across, side = lo - BED + w * k; return { side, edge: Math.min(k, 1 - k) * w }; };
  group.add(sheet(across, steps, material, (i, j) => { const t = course.from + ((course.to - course.from) * j) / steps, { side, edge } = flat(t, i); return { p: course.flow === 'z' ? [side, top, t] : [t, top, side], edge, flow: [t, side] }; }));
  // Where the island ends, the stream falls over the edge and turns into mist
  const drop = [[0, 0], [0.07, -0.012], [0.13, -0.06], [0.17, -0.16], [0.2, -0.4], [0.22, -0.8], [0.24, -1.25], [0.25, -1.75]], reach = [0, 0.07, 0.14, 0.25, 0.5, 0.9, 1.35, 1.85];
  group.add(sheet(across, drop.length - 1, material, (i, j) => { const { side, edge } = flat(course.to, i), [out, y] = drop[j], t = course.to + out, fan = side + (i / across - 0.5) * 0.18 * reach[j]; return { p: course.flow === 'z' ? [fan, top + y, t] : [t, top + y, fan], edge: edge + 0.03, flow: [course.to + reach[j] * 0.7, side], fade: 1 - (reach[j] / 1.85) ** 1.4 }; }));
  for (let i = 0; i < 5; i++) { const { side } = flat(course.to, 2 + i * 2), m = glow('#d9f5f4', 0.55 + rand() * 0.4, 0.16); m.position.set(...(course.flow === 'z' ? [side, top - 1.3 - rand() * 0.35, course.to + 0.3] : [course.to + 0.3, top - 1.3 - rand() * 0.35, side]) as [number, number, number]); group.add(m); }

  // Where the rabbit does not cross: stones and reeds along the banks, and the guests
  const free: [number, number][] = course.outer ? [[course.from + 0.5, course.to - 0.5]] : ([[course.from + 0.3, course.calm[0] - 0.05], [course.calm[1] + 0.05, course.to - 0.3]] as [number, number][]).filter(([a, b]) => b - a > 0.3);
  const sides = course.outer ? [course.outer] : [-1, 1];
  const stem = matte('#5f9e4a'), cattail = matte('#7a4a2c');
  for (const [a, b] of free) for (const side of sides) for (let t = a + rand() * 0.2; t < b; t += between(0.22, 0.5)) {
    const p = point(t, side < 0 ? 0 : 1, ground), out = side * between(-0.05, 0.12);
    if (course.flow === 'z') p.x += out; else p.z += out;
    if (rand() < 0.62) {
      const stone = boulder(rand, between(0.06, 0.15), 0.35, 0.7); stone.position.set(p.x, ground + 0.01, p.z);
      group.add(stone);
    } else for (let i = 0; i < 4; i++) {
      const h = between(0.28, 0.52), x = p.x + between(-0.07, 0.07), z = p.z + between(-0.07, 0.07), reed = mesh(new CapsuleGeometry(0.012, h, 4, 6), stem, x, ground + h / 2, z);
      reed.rotation.set(between(-0.14, 0.14), 0, between(-0.14, 0.14));
      group.add(reed);
      if (i < 2) { const tip = mesh(new CapsuleGeometry(0.03, 0.09, 6, 8), cattail, 0, h / 2 + 0.02, 0); reed.add(tip); }
    }
  }

  // The guest has the longest free stretch
  const [a, b] = [...free].sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0], mid = (a + b) / 2, moves: ((s: number) => void)[] = [];
  /** Swims to and fro and turns round at both ends. */
  const swim = (g: Group, k: number, offset: number) => {
    const reach = Math.max(0.1, (b - a) / 2 - 0.25), speed = 0.28 / reach;
    moves.push((s) => { const p = s * speed + offset, t = mid + Math.sin(p) * reach, way = Math.cos(p); g.position.copy(point(t, k, top - 0.01 + Math.sin(s * 2.3 + offset) * 0.008)); g.rotation.y = turn + Math.PI * (1 - smooth(clamp(way * 1.6 + 0.5))); });
    group.add(g);
  };
  if (guest === 'ducks') {
    const mother = duck(false); mother.scale.setScalar(1.25); swim(mother, 0.5, 0.9);
    for (const [k, late] of [[0.34, 0.45], [0.62, 0.1]]) { const d = duck(true); d.scale.setScalar(0.75); swim(d, k, late); }
  }
  if (guest === 'log') {
    const [lo, hi] = banks(course, mid), across = !course.outer, l = log(across ? Math.min(1.3, (hi - lo) * 0.8) : 1.25);
    l.position.copy(point(mid, 0.5, ground + 0.03)); l.rotation.y = across ? Math.PI / 2 - 0.5 : turn + 0.12;
    moves.push((s) => { l.position.y = ground + 0.03 + Math.sin(s * 1.4) * 0.012; l.rotation.z = Math.sin(s * 0.9) * 0.05; });
    group.add(l);
  }
  if (guest === 'frog') {
    const leaves = ([[mid, 0.36, 0.2, false], [mid + 0.36, 0.68, 0.15, true], [mid - 0.38, 0.62, 0.14, false]] as const).map(([t, k, r, flower]) => { const p = lilyPad(r, flower); p.position.copy(point(t, k, top + 0.01)); p.rotation.y = rand() * 6; group.add(p); return p; });
    const f = frog(); f.position.copy(leaves[0].position); group.add(f);
    f.rotation.y = 0.5;
    moves.push((s) => { const k = clamp(((s % 5) - 4.3) / 0.6); f.position.y = top + 0.02 + Math.sin(k * Math.PI) * 0.22; f.scale.y = 1 + Math.sin(s * 5) * 0.03; });
  }
  if (guest === 'fish') {
    const f = fish(), ring = mesh(new TorusGeometry(0.14, 0.012, 8, 28), new MeshBasicMaterial({ color: '#e6fbff', transparent: true })) as Mesh; ring.rotation.x = Math.PI / 2; ring.castShadow = false;
    group.add(f, ring);
    moves.push((s) => {
      const beat = s % 3.4, k = clamp(beat / 0.9), way = Math.floor(s / 3.4) % 2 ? 1 : -1, reach = Math.min(0.42, (b - a) / 2), t = (q: number) => mid + way * (q - 0.5) * 2 * reach;
      f.visible = k > 0 && k < 1; f.position.copy(point(t(k), 0.5, top - 0.12 + Math.sin(k * Math.PI) * 0.62));
      f.rotation.set((k - 0.5) * 2.4, turn + (way < 0 ? Math.PI : 0), 0, 'YXZ');
      const after = k < 1 ? k * 0.9 : beat - 0.9, wide = clamp(after / 0.9);
      ring.visible = after < 0.9 && s > 0; ring.position.copy(point(t(k < 1 ? 0 : 1), 0.5, top + 0.012)); ring.scale.setScalar(0.3 + wide * 1.1); (ring.material as MeshBasicMaterial).opacity = 1 - wide;
    });
  }
  const animate = (s: number) => { for (const move of moves) move(s); };
  animate(0);
  return { group, animate };
}

/** Stones and little plants round a pond, so that its edge does not look cut out. */
export function pondEdge(x0: number, x1: number, z: number, rand: () => number, ground: number): Group {
  const g = new Group();
  for (let x = x0 + 0.1; x < x1; x += 0.16 + rand() * 0.42) {
    const r = 0.05 + rand() * 0.07;
    if (rand() < 0.7) { const s = boulder(rand, r * 1.15, 0.35, 0.7); s.position.set(x, ground + 0.01, z + rand() * 0.12); g.add(s); }
    else for (const d of [-0.05, 0, 0.05]) g.add(ball(0.05, '#4fae5c', x + d, ground + 0.05, z + 0.06 + Math.abs(d), [0.5, 1.5, 0.5]));
  }
  return g;
}
