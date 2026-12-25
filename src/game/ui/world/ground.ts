// Soft dark patches where things touch the ground. Painted, not calculated, so they cost next to nothing on phones.
import { CanvasTexture, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three';

/** Middle of the patch on the ground and its size. */
export interface Patch { x: number; y: number; z: number; w: number; d?: number }
let soft: CanvasTexture | null = null; // drawn once, used by all
function patch(): CanvasTexture {
  if (soft) return soft;
  const c = document.createElement('canvas'), ctx = c.getContext('2d')!; c.width = c.height = 128;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [[0, 1], [0.45, 0.86], [0.66, 0.46], [0.84, 0.13], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return (soft = new CanvasTexture(c));
}
export function contact(list: Patch[], opacity = 0.5): InstancedMesh {
  const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const m = new InstancedMesh(flat, new MeshBasicMaterial({ map: patch(), color: '#0d2a1c', transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), list.length);
  list.forEach(({ x, y, z, w, d = w }, i) => m.setMatrixAt(i, new Matrix4().makeScale(w, 1, d).setPosition(x, y + 0.008, z)));
  return m;
}
