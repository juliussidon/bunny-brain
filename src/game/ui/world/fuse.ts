// Many small still parts become a few big ones: looks the same, but is much less work for the graphics card.
import { BufferAttribute, BufferGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Only for things whose parts never move or change colour on their own. */
export function fuse(source: Group): Group {
  const out = new Group(), heaps = new Map<string, { parts: BufferGeometry[]; like: Mesh }>();
  out.position.copy(source.position); out.quaternion.copy(source.quaternion); out.scale.copy(source.scale);
  source.updateMatrixWorld(true);
  const home = new Matrix4().copy(source.matrixWorld).invert(), rest: Mesh[] = [];
  source.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const m = o.material as MeshStandardMaterial, matrix = new Matrix4().multiplyMatrices(home, o.matrixWorld);
    if (o instanceof InstancedMesh || !(m instanceof MeshStandardMaterial) || m.vertexColors || m.transparent) { matrix.decompose(o.position, o.quaternion, o.scale); rest.push(o); return; }
    const from = o.geometry as BufferGeometry, g = new BufferGeometry(), n = from.getAttribute('position').count, colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) m.color.toArray(colors, i * 3);
    g.setAttribute('position', from.getAttribute('position').clone()); g.setAttribute('normal', from.getAttribute('normal').clone()); g.setAttribute('color', new BufferAttribute(colors, 3));
    g.setIndex(from.index ? [...from.index.array] : Array.from({ length: n }, (_, i) => i));
    g.applyMatrix4(matrix);
    const key = [m.roughness, m.metalness, m.side, o.castShadow].join(), heap = heaps.get(key);
    if (heap) heap.parts.push(g); else heaps.set(key, { parts: [g], like: o });
  });
  for (const { parts, like } of heaps.values()) {
    const { roughness, metalness, side } = like.material as MeshStandardMaterial, whole = new Mesh(mergeGeometries(parts), new MeshStandardMaterial({ vertexColors: true, roughness, metalness, side }));
    whole.castShadow = like.castShadow; whole.receiveShadow = true; out.add(whole);
  }
  if (rest.length) out.add(...rest);
  return out;
}
