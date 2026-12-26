// The finer points of the light: tinted shadows, colour from the meadow, a calm edge around Mochi.
import { ShaderChunk, type Material } from 'three';

const add = (find: string, make: (found: string) => string) => {
  const old = ShaderChunk.lights_fragment_begin;
  if (!old.includes(find)) { console.warn('look.ts: three.js has changed, light stays plain'); return; }
  ShaderChunk.lights_fragment_begin = old.replace(find, make);
};
/** A little violet light stays where the sun does not reach, instead of plain dark. */
add('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', () =>
  'directLight.color *= mix( vec3( 0.06, 0.035, 0.25 ), vec3( 1.0 ), ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]');
add('vDirectionalShadowCoord[ i ] ) : 1.0;', () => 'vDirectionalShadowCoord[ i ] ) : 1.0 );');
/** What stands on the meadow gets some of its green from below, less and less with the height. */
add('#if defined( RE_IndirectSpecular )', (found) => `#if defined( RE_IndirectDiffuse )
  {
    vec3 up = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
    float high = cameraPosition.y + dot( geometryPosition, up );
    float below = clamp( 0.45 - 0.75 * dot( geometryNormal, up ), 0.0, 1.0 );
    irradiance += vec3( 0.42, 0.72, 0.2 ) * 1.5 * below * smoothstep( -0.12, 0.02, high ) * ( 1.0 - smoothstep( 0.1, 1.15, high ) );
  }
#endif
${found}`);

/** Darkens the very rim of white fur a touch and cools it, so that it does not melt into the bright sky. */
export function edge<M extends Material>(material: M): M {
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rim = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
      outgoingLight *= mix( vec3( 1.0 ), vec3( 0.66, 0.77, 0.93 ), smoothstep( 0.5, 1.0, rim ) );
      #include <opaque_fragment>`);
  };
  return material;
}
