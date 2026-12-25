// What Mochi sees is hinted at in the world in the moment its neuron fires: the bridge between both halves of the screen.
// Keep it faint (owner, 2026-12-25): it must not draw the eye away from Mochi.
import { Color, Group, Mesh, PlaneGeometry, PointLight, ShaderMaterial } from 'three';
import { LEVEL_HEIGHT } from './models';
import type { Spot } from './spots';

const MOST = 4; // so many marks at once at the most
export function createSight() {
  const group = new Group();
  const marks = Array.from({ length: MOST }, () => {
    const uniforms = { uLevel: { value: 0 }, uGrow: { value: 0 }, uColor: { value: new Color('#12d9c6') } };
    const tile = new Mesh(new PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms,
      vertexShader: 'varying vec2 vAt; void main() { vAt = (uv - 0.5) * 1.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // a thin, faint rounded frame, nothing inside
      fragmentShader: `uniform float uLevel, uGrow; uniform vec3 uColor; varying vec2 vAt;
        float frame(vec2 p, float half_) { vec2 q = abs(p) - half_ + 0.14; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.14; }
        void main() {
          float d = frame(vAt, mix(0.5, 0.47, uGrow));
          float line = 1.0 - smoothstep(0.006, 0.02, abs(d)), soft = exp(-abs(d) * 16.0) * 0.16;
          gl_FragColor = vec4(mix(uColor, vec3(0.93, 1.0, 0.98), line * 0.3), max(line * 0.55, soft) * uLevel);
          #include <colorspace_fragment>
        }`,
    }));
    tile.renderOrder = 3; tile.visible = false;
    group.add(tile);
    return { tile, uniforms };
  });
  // Two lamps that are always there: adding lights later would make every material compile again
  const lamps = [0, 1].map(() => { const l = new PointLight('#2ff5e0', 0, 2.2, 1.6); group.add(l); return l; });
  let shown = 0, level = 0, grow = 0, on = false;
  return {
    group,
    show(spots: Spot[]) {
      on = spots.length > 0;
      if (!on) return;
      shown = Math.min(MOST, spots.length); level = grow = 0;
      marks.forEach(({ tile }, i) => { const s = spots[i]; if (s) { tile.position.set(s.x, s.y * LEVEL_HEIGHT + 0.03, s.z); tile.scale.setScalar(s.size); } });
      lamps.forEach((l, i) => { const s = spots[i]; if (s) l.position.set(s.x + 0.15, s.y * LEVEL_HEIGHT + 0.95, s.z + 0.62); });
    },
    hide() { on = false; },
    clear() { on = false; level = 0; },
    animate(dt: number, still: boolean) {
      level += ((on ? 1 : 0) - level) * (still ? 1 : 1 - Math.exp(-dt * (on ? 8 : 5)));
      grow += (1 - grow) * (still ? 1 : 1 - Math.exp(-dt * 11));
      marks.forEach(({ tile, uniforms }, i) => { tile.visible = i < shown && level > 0.01; uniforms.uLevel.value = level; uniforms.uGrow.value = grow; });
      lamps.forEach((l, i) => { l.intensity = i < shown ? level * 0.7 * marks[i].tile.scale.x ** 2 : 0; });
    },
  };
}
