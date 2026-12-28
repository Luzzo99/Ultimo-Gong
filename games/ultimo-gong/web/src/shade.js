// The edge of a shadow. The renderer's own filter takes five samples on a small disk turned by noise: from close by, the edge shows
// the squares of the shadow map and a grain on top. This one weighs every texel of a window by how much of it lies under a tent,
// with four samples for a 3×3 window or nine for a 5×5 one (the hardware blends four texels in each): a smooth edge, no grain,
// and the small window costs less than what it replaces. A light whose shadow.radius is above 1.5 asks for the wide window:
// it is a number given to the shader, so the choice can change from one picture to the next without making any shader again.
import * as THREE from 'three';

const FROM = 'vec2 texelSize = vec2( 1.0 ) / shadowMapSize;', TO = ') * 0.2;', IN = 'float getShadow( sampler2DShadow shadowMap';
const T = (u, v) => `texture( shadowMap, vec3( base + vec2( ${u}, ${v} ), shadowCoord.z ) )`;
const TENT = /* glsl */`vec2 smUv = shadowCoord.xy * shadowMapSize, smPx = 1.0 / shadowMapSize, base = floor( smUv + 0.5 ), st = smUv + 0.5 - base;
				base = ( base - 0.5 ) * smPx;
				if ( shadowRadius > 1.5 ) {
					vec3 uw = vec3( 4.0 - 3.0 * st.x, 7.0, 1.0 + 3.0 * st.x ), vw = vec3( 4.0 - 3.0 * st.y, 7.0, 1.0 + 3.0 * st.y );
					vec3 u = vec3( ( 3.0 - 2.0 * st.x ) / uw.x - 2.0, ( 3.0 + st.x ) / 7.0, st.x / uw.z + 2.0 ) * smPx.x;
					vec3 v = vec3( ( 3.0 - 2.0 * st.y ) / vw.x - 2.0, ( 3.0 + st.y ) / 7.0, st.y / vw.z + 2.0 ) * smPx.y;
					shadow = (
						vw.x * ( uw.x * ${T('u.x', 'v.x')} + uw.y * ${T('u.y', 'v.x')} + uw.z * ${T('u.z', 'v.x')} ) +
						vw.y * ( uw.x * ${T('u.x', 'v.y')} + uw.y * ${T('u.y', 'v.y')} + uw.z * ${T('u.z', 'v.y')} ) +
						vw.z * ( uw.x * ${T('u.x', 'v.z')} + uw.y * ${T('u.y', 'v.z')} + uw.z * ${T('u.z', 'v.z')} )
					) / 144.0;
				} else {
					vec2 uw = vec2( 3.0 - 2.0 * st.x, 1.0 + 2.0 * st.x ), vw = vec2( 3.0 - 2.0 * st.y, 1.0 + 2.0 * st.y );
					vec2 u = vec2( ( 2.0 - st.x ) / uw.x - 1.0, st.x / uw.y + 1.0 ) * smPx.x, v = vec2( ( 2.0 - st.y ) / vw.x - 1.0, st.y / vw.y + 1.0 ) * smPx.y;
					shadow = ( vw.x * ( uw.x * ${T('u.x', 'v.x')} + uw.y * ${T('u.y', 'v.x')} ) + vw.y * ( uw.x * ${T('u.x', 'v.y')} + uw.y * ${T('u.y', 'v.y')} ) ) / 16.0;
				}`;

/** The renderer's `shadowmap_pars_fragment` with the tent filter in the place of its own, for the shadows of spot and sun lights.
 *  A chunk that is not the one this was written for comes back as it is: the shadows then stay the renderer's own. */
export function tent(chunk) {
  const f = chunk.indexOf(IN), a = f < 0 ? -1 : chunk.indexOf(FROM, f), b = a < 0 ? -1 : chunk.indexOf(TO, a), end = f < 0 ? -1 : chunk.indexOf('return mix(', f);
  return a < 0 || b < 0 || b > end ? chunk : chunk.slice(0, a) + TENT + chunk.slice(b + TO.length);
}

/** The map of a lamp, made as the renderer makes it but for its colour: nobody reads it, so it has one byte for each point and not four. */
export function shadowMap(size) {
  const map = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, type: THREE.UnsignedByteType }), d = (map.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType));
  return Object.assign(d, { format: THREE.DepthFormat, compareFunction: THREE.LessEqualCompare, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), map;
}
