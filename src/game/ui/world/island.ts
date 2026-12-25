// The floating island: turf with cut-outs for the water, layered rock underneath, grass that moves in the wind.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, ExtrudeGeometry, IcosahedronGeometry, MeshStandardMaterial, Path, Shape, type Mesh, type WebGLProgramParametersWithUniforms } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, mesh } from './shapes';

type Point = [x: number, z: number];
/** Smooth random hills between 0 and 1, the same for the same place. */
export function hills(x: number, y: number): number {
  const at = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
export const NOISE = `
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y); }`;
/** Lighter and darker patches of meadow; grass and ground share them, so the blades grow out of the ground. */
const MEADOW = `${NOISE}
  vec3 meadow(vec2 p) { float n = noise2(p * 0.55) * 0.65 + noise2(p * 1.9) * 0.35; return mix(vec3(0.115, 0.375, 0.09), vec3(0.33, 0.6, 0.13), smoothstep(0.25, 0.75, n)); }`;

export function turf(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 0.95 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = `varying vec3 vSpot;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = `varying vec3 vSpot;\n${MEADOW}\n${s.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = meadow(vSpot.xz);');
  };
  return m;
}
/** One blade: bent, pointed, lit from above like the ground it stands on. */
export function blade(): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.017, 0, 0, 0.017, 0, 0, -0.012, 0.5, 0.05, 0.012, 0.5, 0.05, 0, 1, 0.2]), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(Array.from({ length: 5 }, () => [0, 1, 0]).flat()), 3));
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  return g;
}
export function grass(wind: { value: number }): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 0.9, side: DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = `uniform float uWind; varying vec2 vSpot; varying float vHigh;\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vSpot = root.xz; vHigh = position.y;`).replace('#include <project_vertex>', `
      transformed.x += sin(uWind * 1.7 + root.x * 1.2 + root.z * 1.7) * 0.22 * position.y * position.y;
      #include <project_vertex>`);
    s.fragmentShader = `varying vec2 vSpot; varying float vHigh;\n${MEADOW}\n${s.fragmentShader}`
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);') // both sides alike
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = meadow(vSpot) * mix(0.86, 1.45, vHigh) + vec3(0.05, 0.05, 0.0) * vHigh;');
  };
  return m;
}
export type Shader = WebGLProgramParametersWithUniforms;

/** Outline of a rectangle with round corners, always the same number of points. */
export function outline(x0: number, x1: number, z0: number, z1: number, radius: number, perSide = 26, perCorner = 7): Point[] {
  const r = Math.max(0.001, Math.min(radius, (x1 - x0) / 2, (z1 - z0) / 2)), out: Point[] = [];
  const corner = (cx: number, cz: number, a0: number) => { for (let i = 0; i <= perCorner; i++) { const a = a0 + (i / perCorner) * (Math.PI / 2); out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
  const side = (a: Point, b: Point) => { for (let i = 1; i < perSide; i++) out.push([a[0] + ((b[0] - a[0]) * i) / perSide, a[1] + ((b[1] - a[1]) * i) / perSide]); };
  corner(x1 - r, z1 - r, 0); side([x1 - r, z1], [x0 + r, z1]);
  corner(x0 + r, z1 - r, Math.PI / 2); side([x0, z1 - r], [x0, z0 + r]);
  corner(x0 + r, z0 + r, Math.PI); side([x0 + r, z0], [x1 - r, z0]);
  corner(x1 - r, z0 + r, Math.PI * 1.5); side([x1, z0 + r], [x1, z1 - r]);
  return out;
}
const draw = <T extends Path>(path: T, points: Point[]): T => { points.forEach(([x, z], i) => (i ? path.lineTo(x, -z) : path.moveTo(x, -z))); path.closePath(); return path; };
/** A slab of turf with a soft edge. The outline is where its soft edge ends. */
export function sod(points: Point[], holes: Point[][], height: number, soft: number, top: number): BufferGeometry {
  const s = draw(new Shape(), points); s.holes.push(...holes.map((h) => draw(new Path(), h)));
  const g = new ExtrudeGeometry(s, { depth: height - soft * 2, bevelThickness: soft, bevelSize: soft, bevelOffset: -soft, bevelSegments: 5 });
  g.rotateX(-Math.PI / 2).translate(0, top - height + soft, 0);
  return toCreasedNormals(g, 0.8);
}

const EARTH = ['#c98c5e', '#b06f4b', '#8f5a4d', '#6f5264', '#544a70'].map((c) => new Color(c));
/** Faceted rock from one ring of points to the next, coloured in layers. `depth` runs from 0 to 1 downwards. */
function rockface(rings: { points: Point[]; y: (x: number, z: number) => number; depth: number }[], tones = EARTH): Mesh {
  const at: number[] = [], colors: number[] = [], c = new Color();
  const corner = (ring: (typeof rings)[number], i: number): [number, number, number] => { const [x, z] = ring.points[i % ring.points.length]; return [x, ring.y(x, z), z]; };
  const face = (a: number[], b: number[], d: number[], depth: number) => {
    const n = hills(a[0] * 1.7 + 9, a[1] * 2.3 + a[2]) - 0.5, k = clamp(depth + n * 0.22) * (tones.length - 1), i = Math.min(tones.length - 2, Math.floor(k));
    c.lerpColors(tones[i], tones[i + 1], k - i).multiplyScalar(1 + n * 0.16);
    for (const p of [a, b, d]) { at.push(...p); colors.push(c.r, c.g, c.b); }
  };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < rings[j].points.length; i++) {
    const a = corner(rings[j], i), b = corner(rings[j], i + 1), d = corner(rings[j + 1], i), e = corner(rings[j + 1], i + 1), depth = (rings[j].depth + rings[j + 1].depth) / 2;
    face(a, b, d, depth); face(b, e, d, depth);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  g.computeVertexNormals();
  return mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: DoubleSide }));
}
const rough = (points: Point[], amount: number, seed: number): Point[] => {
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length, cz = points.reduce((s, p) => s + p[1], 0) / points.length;
  return points.map(([x, z]) => { const k = (hills(x * 1.9 + seed, z * 1.9 - seed) - 0.5) * amount, l = Math.hypot(x - cx, z - cz) || 1; return [x + ((x - cx) / l) * k, z + ((z - cz) / l) * k]; });
};
/** What hangs below the meadow: gets narrower and ends in jagged points. */
export function underside(x0: number, x1: number, z0: number, z1: number, radius: number, top: number, seed: number): Mesh {
  const half = Math.min(x1 - x0, z1 - z0) / 2, deep = Math.min(3, 1.1 + half * 0.8), steps = 8;
  return rockface(Array.from({ length: steps + 1 }, (_, j) => {
    const f = j / steps, inset = 0.06 + (half - 0.12) * f ** 1.9 * 0.99;
    return { depth: f, points: rough(outline(x0 + inset, x1 - inset, z0 + inset, z1 - inset, Math.max(0.05, radius - inset * 0.7), 16, 4), j ? 0.34 * (1 - f * 0.5) : 0.04, seed + j * 3.7), y: (x: number, z: number) => top - deep * f * (0.55 + 0.65 * hills(x * 0.8 + seed, z * 0.4)) };
  }));
}
/** The steep side of a higher part of the island. */
export function cliff(x0: number, x1: number, z0: number, z1: number, radius: number, bottom: number, top: number, seed: number): Mesh {
  const steps = 5;
  return rockface(Array.from({ length: steps + 1 }, (_, j) => ({ depth: (j / steps) * 0.55, points: rough(outline(x0, x1, z0, z1, radius, 14, 4), j ? 0.13 : 0, seed + j * 2.3), y: (x: number, z: number) => top - ((top - bottom) * j) / steps + (j && j < steps ? (hills(x * 2.2 + j * 5, z * 2.2) - 0.5) * 0.14 : 0) })));
}

const STONE = [new Color('#7c8798'), new Color('#a9b4c0')], MOSS = [new Color('#4f9c46'), new Color('#86c95a')];
/** A boulder with flat faces, mossy on top when `moss` is above 0. */
export function boulder(rand: () => number, r: number, moss = 0, flat = 0.82): Mesh {
  const g = new IcosahedronGeometry(r, 2), p = g.getAttribute('position'), seed = rand() * 50, colors = new Float32Array(p.count * 3), c = new Color();
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r], k = 0.82 + 0.36 * hills(x * 1.3 + seed, y * 1.3 + z * 1.7 + seed); p.setXYZ(i, x * r * k, y * r * k * flat, z * r * k); }
  g.computeVertexNormals();
  const n = g.getAttribute('normal');
  for (let i = 0; i < p.count; i += 3) {
    const mid = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, h = hills(mid * 9 + seed, i * 0.37), green = moss > 0 && n.getY(i) > 1.05 - moss * 0.62 + (h - 0.5) * 0.3;
    c.lerpColors(green ? MOSS[0] : STONE[0], green ? MOSS[1] : STONE[1], h);
    for (let q = 0; q < 3; q++) c.toArray(colors, (i + q) * 3);
  }
  g.setAttribute('color', new BufferAttribute(colors, 3));
  return mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true }));
}
