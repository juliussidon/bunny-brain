// The simple shapes most small models are made of.
import { AdditiveBlending, CanvasTexture, ConeGeometry, Mesh, MeshStandardMaterial, NormalBlending, SphereGeometry, Sprite, SpriteMaterial, type BufferGeometry, type Material } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

type Triple = [number, number, number];
export const matte = (color: string, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.8, ...extra });
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export function mesh(geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0): Mesh {
  const m = new Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const ball = (r: number, color: string, x: number, y: number, z: number, scale: Triple = [1, 1, 1]) => { const m = mesh(new SphereGeometry(r, 22, 16), matte(color), x, y, z); m.scale.set(...scale); return m; };
export const cone = (r: number, h: number, color: string, x: number, y: number, z: number, turn: Triple = [0, 0, 0]) => { const m = mesh(new ConeGeometry(r, h, 18), matte(color), x, y, z); m.rotation.set(...turn); return m; };
export const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, r = 0.03) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), matte(color), x, y, z);
let soft: CanvasTexture | null = null; // drawn once, used by all lights
/** Light around something that shines, fading out softly. */
export const glow = (color: string, size: number, opacity: number) => dab(color, size, opacity, true);
/** The same soft dot, but it covers instead of shining: smoke and dust. */
export const haze = (color: string, size: number, opacity: number) => dab(color, size, opacity, false);
function dab(color: string, size: number, opacity: number, shines: boolean): Sprite {
  if (!soft) {
    const c = document.createElement('canvas'), ctx = c.getContext('2d')!; c.width = c.height = 64;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    soft = new CanvasTexture(c);
  }
  const s = new Sprite(new SpriteMaterial({ map: soft, color, transparent: true, opacity, blending: shines ? AdditiveBlending : NormalBlending, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
}
