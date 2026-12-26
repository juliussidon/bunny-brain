// Soft clouds around the island. They hang in the world, so they shift a little when the camera moves.
import { CanvasTexture, DataTexture, Group, LinearFilter, PerspectiveCamera, Sprite, SpriteMaterial, Vector3 } from 'three';

function puff(seed: number): CanvasTexture {
  const c = document.createElement('canvas'), ctx = c.getContext('2d')!; c.width = 512; c.height = 256;
  let s = seed * 7919 + 3; const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const blob = (x: number, y: number, r: number, color: string, a: number) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(0.55, `rgba(${color},${a * 0.75})`); g.addColorStop(1, `rgba(${color},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const lumps = Array.from({ length: 13 }, (_, i) => { const k = i / 12, high = Math.sin(k * Math.PI); return { x: 100 + k * 312 + (rand() - 0.5) * 16, y: 176 - high * (26 + rand() * 46), r: 46 + high * (26 + rand() * 20) }; });
  for (const { x, y, r } of lumps) blob(x, y + 16, r, '150,190,214', 0.55); // the shaded underside first
  for (const { x, y, r } of lumps) blob(x - 5, y - 7, r * 0.88, '255,252,244', 0.72);
  const t = new CanvasTexture(c); t.colorSpace = 'srgb';
  return t;
}
const AIR = '#b4d9e8';
/** A small island far away: pale, as if seen through a lot of air, and soft, because it is drawn big and stored tiny. */
function farIsland(seed: number): DataTexture {
  const W = 88, H = 66, canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; return x; };
  const ctx = canvas(W * 8, H * 8);
  let s = seed * 7919 + 5; const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const shape = (color: string, points: number[][]) => { ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.fill(); };
  const round = (color: string, x: number, y: number, rx: number, ry = rx) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
  // Rock: jagged below, one side in the shade
  const teeth = Array.from({ length: 11 }, (_, i) => { const k = i / 10; return [96 + k * 512, 262 + Math.sin(k * Math.PI) ** 0.8 * (150 + (i % 2 ? 46 : 0) + rand() * 24)]; });
  shape('#b07a5c', [[88, 250], ...teeth, [616, 250]]); shape('#8f5f4b', [[370, 250], ...teeth.slice(5), [616, 250]]); shape('#c58f6d', [[88, 250], ...teeth.slice(0, 4), [250, 250]]);
  round('#5f9f55', 352, 262, 268, 46); round('#93c96c', 352, 246, 268, 44); round('#b5dc80', 290, 236, 150, 20);
  /** A crown of several lumps, darker below. */
  const tree = (x: number, r: number, low: string, high: string) => { round('#7b5641', x, 236, r * 0.15, r * 0.7); const y = 236 - r * 1.35; for (const [dx, dy, k] of [[-0.5, 0.2, 0.62], [0.52, 0.22, 0.6], [0, -0.42, 0.7], [0, 0.18, 0.75]]) round(low, x + dx * r, y + dy * r, k * r); for (const [dx, dy, k] of [[-0.55, 0.02, 0.44], [0.42, 0.04, 0.42], [-0.08, -0.58, 0.5]]) round(high, x + dx * r, y + dy * r, k * r); };
  if (seed % 2) { tree(190, 50, '#3f8f5c', '#7cc37c'); tree(300, 66, '#d27f9e', '#f6bccd'); tree(486, 56, '#4d9a55', '#92cf78'); } else { tree(236, 62, '#3f8f5c', '#7cc37c'); tree(420, 50, '#4d9a55', '#92cf78'); tree(508, 38, '#3f8f5c', '#7cc37c'); }
  ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = 0.4; ctx.fillStyle = AIR; ctx.fillRect(0, 0, W * 8, H * 8);
  // Colour and outline are stored apart: otherwise the soft edge would mix with black
  const tiny = canvas(W, H), solid = canvas(W, H);
  tiny.drawImage(ctx.canvas, 0, 0, W, H);
  solid.fillStyle = AIR; solid.fillRect(0, 0, W, H); solid.drawImage(ctx.canvas, 0, 0, W, H);
  const a = tiny.getImageData(0, 0, W, H).data, rgb = solid.getImageData(0, 0, W, H).data, data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const from = (y * W + x) * 4, to = ((H - 1 - y) * W + x) * 4; for (let k = 0; k < 3; k++) data[to + k] = rgb[from + k]; data[to + 3] = a[from + 3]; }
  const t = new DataTexture(data, W, H); t.colorSpace = 'srgb'; t.magFilter = t.minFilter = LinearFilter; t.needsUpdate = true;
  return t;
}
/** Across and up, how far behind, width, how solid: in the two corners the island leaves free. */
const FAR = [[0.66, 0.44, 34, 0.36, 0.9], [-0.7, -0.24, 44, 0.24, 0.75]] as const;
/** Across and up (-1 to 1 = edge of the picture), how far behind the island, width, how solid. */
const PLACES = [
  [-0.72, 0.66, 13, 0.85, 0.85], [0.7, 0.8, 16, 0.7, 0.8], [0.1, 0.56, 24, 0.45, 0.6], [-0.82, -0.5, 11, 1.0, 0.8], [0.8, -0.46, 14, 1.05, 0.72],
  [-0.2, -0.78, 9, 1.25, 0.85], [0.55, -0.92, 8, 1.2, 0.9], [-0.9, -0.95, 8, 1.1, 0.9], [0.25, -0.58, 18, 0.7, 0.55],
] as const;

/** Other skies: where the two far islands and the first three clouds are (across, up, width). The first one is the title screen. */
const SKIES = [
  { isles: [[0.66, 0.44, 0.36], [-0.7, -0.24, 0.24]], clouds: [[-0.72, 0.66, 0.85], [0.7, 0.8, 0.7], [0.1, 0.56, 0.45]], flip: 1 },
  { isles: [[-0.6, 0.6, 0.27], [0.85, 0.2, 0.19]], clouds: [[0.66, 0.62, 0.9], [-0.86, 0.84, 0.75], [-0.18, 0.76, 0.4]], flip: -1 },
  { isles: [[0.76, 0.24, 0.25], [-0.64, -0.36, 0.34]], clouds: [[-0.42, 0.78, 0.95], [0.84, 0.6, 0.6], [-0.86, 0.36, 0.42]], flip: 1 },
  { isles: [[0.5, 0.68, 0.24], [-0.78, -0.12, 0.2]], clouds: [[-0.8, 0.46, 0.65], [0.86, 0.36, 0.72], [-0.3, 0.84, 0.6]], flip: -1 },
];

export function createSky() {
  let look = SKIES[0], nudge = 0;
  const group = new Group(), shapes = [1, 2, 3].map(puff);
  const list = PLACES.map((p, i) => { const s = new Sprite(new SpriteMaterial({ map: shapes[i % 3], transparent: true, depthWrite: false, toneMapped: false, opacity: p[4] })); s.renderOrder = -1; group.add(s); return { s, home: new Vector3(), along: new Vector3(), reach: 1 }; });
  const isles = FAR.map((p, i) => { const s = new Sprite(new SpriteMaterial({ map: farIsland(i + 1), transparent: true, depthWrite: false, toneMapped: false, opacity: p[4] })); s.renderOrder = -2; group.add(s); return { s, home: new Vector3(), rise: new Vector3() }; });
  return {
    group,
    /** Every level has its own sky, neighbours never the same; 0 = title screen. */
    vary(id: number) { look = SKIES[id % SKIES.length]; nudge = id ? Math.sin(id * 2.3) * 0.05 : 0; },
    /** Spreads the clouds over the picture as the camera sees it now. */
    place(camera: PerspectiveCamera, distance: number) {
      const right = new Vector3(), up = new Vector3(), back = new Vector3();
      camera.matrixWorld.extractBasis(right, up, back);
      FAR.forEach(([, , behind], i) => {
        const [x0, y, width] = look.isles[i], x = x0 + nudge;
        const far = distance + behind, half = Math.tan((camera.fov / 2) * (Math.PI / 180)) * far, size = half * Math.max(0.8, Math.min(1.25, camera.aspect)) * width, { s, home, rise } = isles[i];
        home.copy(camera.position).addScaledVector(back, -far).addScaledVector(right, x * half * camera.aspect).addScaledVector(up, (camera.aspect < 0.8 && y > 0 ? 0.27 : y) * half); // upright title screen: below the words
        s.position.copy(home); s.scale.set(size, size * 0.75, 1); rise.copy(up).multiplyScalar(size * 0.03);
      });
      PLACES.forEach((p, i) => {
        const [x0, y, width] = look.clouds[i] ?? [p[0] * look.flip, p[1], p[3]], x = x0 - nudge, behind = p[2];
        const far = distance + behind, half = Math.tan((camera.fov / 2) * (Math.PI / 180)) * far, wide = half * Math.min(1.25, camera.aspect), size = wide * width, { s, home, along } = list[i];
        home.copy(camera.position).addScaledVector(back, -far).addScaledVector(right, x * half * camera.aspect).addScaledVector(up, y * half);
        s.position.copy(home); s.scale.set(size, size / 2, 1); along.copy(right); list[i].reach = size * 0.09;
      });
    },
    /** Evening clouds are pink. */
    evening(on: boolean) { for (const { s } of list) s.material.color.set(on ? '#e3a5bd' : '#ffffff'); for (const { s } of isles) s.material.color.set(on ? '#a583b4' : '#ffffff'); },
    animate(seconds: number) { list.forEach(({ s, home, along, reach }, i) => s.position.copy(home).addScaledVector(along, Math.sin(seconds * 0.05 + i * 1.7) * reach)); isles.forEach(({ s, home, rise }, i) => s.position.copy(home).addScaledVector(rise, Math.sin(seconds * 0.35 + i * 2))); },
  };
}
