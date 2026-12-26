// Things that shine: glass that glows from inside, a soft halo and a pool of light on the ground.
import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, ShaderMaterial } from 'three';
import { glow } from './shapes';

/** Glass or skin with light inside: almost white where you look straight at it, coloured at the rim. */
export function litSkin(off: string, vertexColors = false) {
  const level = { value: 0 }, rim = { value: new Color('#ff8a1f') }, core = { value: new Color('#ffe9a0') }, dark = new Color(off), tint = new Color();
  const material = new MeshPhysicalMaterial({ color: off, vertexColors, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  material.onBeforeCompile = (s) => {
    s.uniforms.uLevel = level; s.uniforms.uRim = rim; s.uniforms.uCore = core;
    s.fragmentShader = `uniform float uLevel; uniform vec3 uRim, uCore;\n${s.fragmentShader}`.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float facing = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
      totalEmissiveRadiance += mix(uRim, uCore, smoothstep(0.25, 0.95, facing)) * mix(0.75, 1.25, facing) * uLevel;`);
  };
  return { material, set(k: number, color = '#ff8a1f', heart = '#ffe39a') { level.value = k; rim.value.set(color); core.value.set(heart); material.color.lerpColors(dark, tint.set(color), Math.min(1, k * 2)).multiplyScalar(1 - 0.65 * Math.min(1, k * 1.5)); } };
}
/** Halo and light on the ground around a lamp; `set` takes 0 to 1. */
export function shine(size: number, height: number, floor: number, color = '#ffab3d') {
  const group = new Group(), halo = glow(color, size, 0), air = glow(color, size * 2.3, 0) /* wide and faint: light in the evening air */, pool = new Mesh(new PlaneGeometry(floor, floor).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uColor: { value: new Color(color) }, uLevel: { value: 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uColor; uniform float uLevel; varying vec2 vAt; void main() { float d = clamp(1.0 - length(vAt), 0.0, 1.0); gl_FragColor = vec4(uColor, d * d * uLevel); }',
  }));
  halo.position.y = air.position.y = height; pool.position.y = 0.035; pool.renderOrder = 2;
  if (floor) group.add(pool);
  group.add(halo, air);
  return { group, set(k: number, strong = 0.4) { group.visible = k > 0.01; halo.material.opacity = k * strong; air.material.opacity = k * strong * 0.17; pool.material.uniforms.uLevel.value = k * 0.5; }, tint(c: Color) { halo.material.color.copy(c); air.material.color.copy(c); pool.material.uniforms.uColor.value.copy(c); } };
}
export const unlit = (color: string) => new MeshBasicMaterial({ color });
