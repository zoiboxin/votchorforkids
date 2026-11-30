import * as THREE from "three";
/* ---------------- 🔦 loot beacons ----------------
 * A thin, soft column of light over a pickup, so a sword or a power gem can be spotted across the arena
 * (the 0.9-unit emoji sprites disappear into the fog beyond a few dozen units). Additive, fog-free, one cheap
 * shader per beacon; callers fade it by distance and feed `uTime` for the slow shimmer. */
const geo = (() => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true);
  g.translate(0, 0.5, 0); // base at the origin, grows up
  return g;
})();
export function makeBeacon(color: string, height: number, radius: number, alpha = 0.5): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uAlpha: { value: alpha }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying float vY; varying vec3 vN; varying vec3 vV;
      void main() {
        vY = uv.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uAlpha; uniform float uTime;
      varying float vY; varying vec3 vN; varying vec3 vV;
      void main() {
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.2);
        float shimmer = 0.82 + 0.18 * sin(vY * 26.0 - uTime * 3.2);
        float a = uAlpha * edge * shimmer * pow(1.0 - vY, 1.15) * smoothstep(0.0, 0.03, vY);
        gl_FragColor = vec4(uColor, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(radius, height, radius);
  m.frustumCulled = false;
  m.renderOrder = 9;
  return m;
}
export const beaconMat = (m: THREE.Mesh): THREE.ShaderMaterial => m.material as THREE.ShaderMaterial;
