// Soft clouds around the island. They hang in the world, so they shift a little when the camera moves.
import { CanvasTexture, Group, PerspectiveCamera, Sprite, SpriteMaterial, Vector3 } from 'three';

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
/** Across and up (-1 to 1 = edge of the picture), how far behind the island, width, how solid. */
const PLACES = [
  [-0.72, 0.66, 13, 0.85, 0.85], [0.7, 0.8, 16, 0.7, 0.8], [0.1, 0.56, 24, 0.45, 0.6], [-0.82, -0.5, 11, 1.0, 0.8], [0.8, -0.46, 14, 1.05, 0.72],
  [-0.2, -0.78, 9, 1.25, 0.85], [0.55, -0.92, 8, 1.2, 0.9], [-0.9, -0.95, 8, 1.1, 0.9], [0.25, -0.58, 18, 0.7, 0.55],
] as const;

export function createSky() {
  const group = new Group(), shapes = [1, 2, 3].map(puff);
  const list = PLACES.map((p, i) => { const s = new Sprite(new SpriteMaterial({ map: shapes[i % 3], transparent: true, depthWrite: false, toneMapped: false, opacity: p[4] })); s.renderOrder = -1; group.add(s); return { s, home: new Vector3(), along: new Vector3(), reach: 1 }; });
  return {
    group,
    /** Spreads the clouds over the picture as the camera sees it now. */
    place(camera: PerspectiveCamera, distance: number) {
      const right = new Vector3(), up = new Vector3(), back = new Vector3();
      camera.matrixWorld.extractBasis(right, up, back);
      PLACES.forEach(([x, y, behind, width], i) => {
        const far = distance + behind, half = Math.tan((camera.fov / 2) * (Math.PI / 180)) * far, wide = half * Math.min(1.25, camera.aspect), size = wide * width, { s, home, along } = list[i];
        home.copy(camera.position).addScaledVector(back, -far).addScaledVector(right, x * half * camera.aspect).addScaledVector(up, y * half);
        s.position.copy(home); s.scale.set(size, size / 2, 1); along.copy(right); list[i].reach = size * 0.09;
      });
    },
    /** Evening clouds are pink. */
    evening(on: boolean) { for (const { s } of list) s.material.color.set(on ? '#e3a5bd' : '#ffffff'); },
    animate(seconds: number) { list.forEach(({ s, home, along, reach }, i) => s.position.copy(home).addScaledVector(along, Math.sin(seconds * 0.05 + i * 1.7) * reach)); },
  };
}
