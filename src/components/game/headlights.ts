import * as THREE from "three";
/* ---------------- 🔆 shared car-lamp kit ----------------
 * What a lit car needs after dark, built once and shared by every car renderer:
 *   • two soft BEAMS: cones that fade out along their length and toward their edges
 *     (the old flat-alpha cones showed a hard outline and doubled up where the
 *     front and back faces overlapped, which read as stiff paper cones);
 *   • a bright GLOW at each headlamp lens (the kit cars' lenses are baked into the
 *     body mesh, so nothing used to glow at all);
 *   • a dim red glow at each tail lamp.
 * Per-car lamps are plain Object3D children, so a renderer only toggles `.visible`
 * per car and calls setHeadlightNight(nf) once a frame. */
interface Assets {
  beamMat: THREE.ShaderMaterial;
  headMat: THREE.SpriteMaterial;
  tailMat: THREE.SpriteMaterial;
}
let assets: Assets | null = null;
const beamGeos = new Map<string, THREE.BufferGeometry>();

function glowTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.18, "rgba(255,255,255,0.75)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.22)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function getAssets(): Assets {
  if (assets) return assets;
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 }, uColor: { value: new THREE.Color("#ffe9b0") } },
    vertexShader: /* glsl */ `
      attribute float aT;
      varying float vT; varying vec3 vN; varying vec3 vV;
      void main() {
        vT = aT;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity; uniform vec3 uColor;
      varying float vT; varying vec3 vN; varying vec3 vV;
      void main() {
        float ndv = abs(dot(normalize(vN), normalize(vV)));
        float edge = pow(ndv, 1.5);                 // soft sides: no hard cone outline
        float fall = pow(1.0 - vT, 1.7);            // brightest at the lens, gone at the far end
        float root = smoothstep(0.0, 0.07, vT);     // no pinpoint where the apex sits
        float a = uOpacity * edge * fall * root;
        gl_FragColor = vec4(uColor * a, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
  const tex = glowTexture();
  const headMat = new THREE.SpriteMaterial({
    map: tex, color: "#fff4cf", transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  const tailMat = new THREE.SpriteMaterial({
    map: tex, color: "#ff3a2a", transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  assets = { beamMat, headMat, tailMat };
  return assets;
}
/** a cone with its apex at the origin opening toward +Z, with a 0..1 "distance along the beam" attribute */
function beamGeo(len: number, radius: number): THREE.BufferGeometry {
  const key = `${len.toFixed(2)}:${radius.toFixed(2)}`;
  let g = beamGeos.get(key);
  if (g) return g;
  g = new THREE.ConeGeometry(radius, len, 20, 1, true);
  g.rotateX(-Math.PI / 2);          // apex (+Y) → -Z, base → +Z
  g.translate(0, 0, len / 2);       // apex at the origin
  const pos = g.attributes.position;
  const t = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) t[i] = Math.min(1, Math.max(0, pos.getZ(i) / len));
  g.setAttribute("aT", new THREE.BufferAttribute(t, 1));
  beamGeos.set(key, g);
  return g;
}
/** Call once per frame with the night factor (0 day … 1 deep night) — fades every lamp in the scene. */
export function setHeadlightNight(nf: number): void {
  const a = getAssets();
  const k = Math.max(0, nf - 0.1);
  a.beamMat.uniforms.uOpacity.value = Math.min(1, k * 0.75);
  a.headMat.opacity = Math.min(1, k * 2.4);
  a.tailMat.opacity = Math.min(0.9, k * 1.6);
}
/**
 * Build the lamp objects for one car and add them to `root`: 2 beams, 2 headlamp glows, 2 tail-lamp glows.
 * All start hidden — the renderer flips `.visible` when that car's lamps are on. Returns them for toggling.
 * Positions come from the model's bounding box (a +Z nose model, like every car in the game).
 */
export function makeCarLamps(root: THREE.Object3D): THREE.Object3D[] {
  const a = getAssets();
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const nose = box.max.z, tail = box.min.z;
  const lx = Math.max(0.18, box.max.x * 0.6);
  const y = Math.min(0.95, Math.max(0.45, box.min.y + size.y * 0.3));
  const len = 9 + Math.min(3, size.z * 0.25);
  const radius = 0.9 + lx * 0.9;
  const out: THREE.Object3D[] = [];
  const geo = beamGeo(len, radius);
  for (const s of [-1, 1]) {
    const beam = new THREE.Mesh(geo, a.beamMat);
    beam.position.set(s * lx, y, nose - 0.04);
    beam.rotation.x = 0.07;            // a touch downward, like a real low beam
    beam.renderOrder = 3;
    beam.frustumCulled = false;
    beam.visible = false;
    root.add(beam);
    out.push(beam);
    const hg = new THREE.Sprite(a.headMat);
    hg.position.set(s * lx, y, nose + 0.06);
    hg.scale.set(0.95, 0.95, 1);
    hg.renderOrder = 4;
    hg.visible = false;
    root.add(hg);
    out.push(hg);
    const tg = new THREE.Sprite(a.tailMat);
    tg.position.set(s * lx * 0.95, y + 0.05, tail - 0.05);
    tg.scale.set(0.55, 0.55, 1);
    tg.renderOrder = 4;
    tg.visible = false;
    root.add(tg);
    out.push(tg);
  }
  return out;
}
