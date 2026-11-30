"use client";
import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GameEngine, MagicEvent } from "@/lib/game/engine";
import type { PowerKind } from "@/lib/game/constants";
/* ---------------- ✨ MAGIC FX: super-power pickup / cast / fade ----------------
 * The old effect was a burst of flat coloured quads (the same "paper confetti" every hit uses).
 * This one is built from LIGHT:
 *   • glowing sparkles: soft additive points with a star flare, that spiral and fly (one draw call);
 *   • a ground RUNE CIRCLE and expanding SHOCKWAVE rings (procedural shaders, no textures);
 *   • a LIGHT PILLAR that rises from the spot;
 *   • an AURA of orbiting motes around you for as long as a power is active.
 * Every power has its own palette and motion (see LOOKS / AURA). Events arrive in engine.magicQueue. */
interface Look { cols: string[]; pillar: number; ring: number; spiral: number; burst: number; fountain: number }
const LOOKS: Record<PowerKind, Look> = {
  sonic:  { cols: ["#7ff3ff", "#22d3ee", "#e6ffff", "#ffffff"], pillar: 1, ring: 1.15, spiral: 80, burst: 60, fountain: 0 },
  jump:   { cols: ["#b6ff5a", "#84cc16", "#fff7a0", "#ffffff"], pillar: 1, ring: 1, spiral: 60, burst: 40, fountain: 46 },
  blink:  { cols: ["#d8a8ff", "#c084fc", "#ff8cf0", "#ffffff"], pillar: 1.1, ring: 1, spiral: 100, burst: 50, fountain: 0 },
  morph:  { cols: ["#ffd166", "#ff9ad0", "#9affc8", "#8fd0ff", "#ffffff"], pillar: 1, ring: 1, spiral: 90, burst: 60, fountain: 0 },
  magnet: { cols: ["#ff7b8f", "#6fb4ff", "#ffffff", "#ffb3c0"], pillar: 0.9, ring: 1.1, spiral: 80, burst: 40, fountain: 0 },
};
/** aura while a power is active: spawn rate (/s), orbit radius, rise, spin, size, lifetime, inward = streams IN (magnet) */
const AURA: Record<PowerKind, { rate: number; rad: [number, number]; rise: number; spin: [number, number]; size: number; ttl: number; inward?: boolean }> = {
  sonic:  { rate: 46, rad: [0.6, 1.1], rise: 0.4, spin: [6, 9], size: 0.13, ttl: 0.5 },
  jump:   { rate: 28, rad: [0.5, 0.95], rise: 2.6, spin: [1.5, 3], size: 0.16, ttl: 0.9 },
  blink:  { rate: 24, rad: [0.7, 1.25], rise: 1.7, spin: [-2.6, 2.6], size: 0.15, ttl: 1.2 },
  morph:  { rate: 32, rad: [0.6, 1.15], rise: 1.9, spin: [2, 4.5], size: 0.16, ttl: 1.1 },
  magnet: { rate: 36, rad: [1.9, 2.8], rise: 0, spin: [1.5, 3], size: 0.13, ttl: 0.9, inward: true },
};
const MAXP = 760;
const MAXR = 10, MAXL = 5;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* particle motion kinds */
const K_BALLISTIC = 0, K_INWARD = 1, K_ORBIT = 2, K_SWIRL = 3;
const RING_VS = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RING_FS = /* glsl */ `
  uniform float uProg; uniform vec3 uColor; uniform float uKind; uniform float uRot; uniform float uAlpha;
  varying vec2 vUv;
  const float TAU = 6.2831853;
  float tri(float a, float r){ float k = TAU / 3.0; return cos(floor(0.5 + a / k) * k - a) * r; }
  void main(){
    vec2 p = (vUv - 0.5) * 2.0; float r = length(p);
    if (r > 1.0) discard;
    float a = atan(p.y, p.x) + uRot;
    float v = 0.0;
    if (uKind < 0.5) {                       // shockwave ring
      float rr = uProg * 0.96;
      float w = 0.06 + 0.05 * (1.0 - uProg);
      float d = abs(r - rr);
      v = smoothstep(w, 0.0, d) * (1.0 - uProg) + smoothstep(0.24, 0.0, d) * 0.18 * (1.0 - uProg);
    } else {                                 // rune circle: rings, dashes, hexagram, chevrons
      float reveal = smoothstep(0.0, 0.3, uProg) * (1.0 - smoothstep(0.62, 1.0, uProg));
      float rings = smoothstep(0.028, 0.0, abs(r - 0.94)) + 0.8 * smoothstep(0.02, 0.0, abs(r - 0.80)) + 0.7 * smoothstep(0.014, 0.0, abs(r - 0.30));
      float ticks = smoothstep(0.022, 0.0, abs(r - 0.87)) * step(0.5, fract(a * 18.0 / TAU)) * 0.8;
      float s1 = smoothstep(0.02, 0.0, abs(tri(a, r) - 0.5));
      float s2 = smoothstep(0.02, 0.0, abs(tri(a + TAU / 6.0, r) - 0.5));
      float star = max(s1, s2) * step(r, 0.8);
      float glyph = step(0.5, fract(a * 6.0 / TAU + r * 3.0)) * smoothstep(0.035, 0.0, abs(r - 0.62)) * 0.6;
      float glow = smoothstep(0.95, 0.2, r) * 0.045;
      v = (rings + ticks + star + glyph + glow) * reveal;
    }
    gl_FragColor = vec4(uColor, clamp(v, 0.0, 1.0) * uAlpha);
  }`;
const PILLAR_VS = /* glsl */ `varying float vY; varying vec3 vN; varying vec3 vV;
  void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const PILLAR_FS = /* glsl */ `uniform vec3 uColor; uniform float uAlpha; varying float vY; varying vec3 vN; varying vec3 vV;
  void main(){
    float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.3);
    float a = uAlpha * edge * pow(1.0 - vY, 1.4) * smoothstep(0.0, 0.06, vY);
    gl_FragColor = vec4(uColor, a);
  }`;
interface RingState { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; t: number; ttl: number; delay: number; scale: number; spin: number; alpha: number }
interface PillarState { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; t: number; ttl: number; h: number; r: number; alpha: number }

export function MagicFx({ engine }: { engine: GameEngine }) {
  const S = useMemo(() => {
    /* ---- sparkle points ---- */
    const pos = new Float32Array(MAXP * 3), col = new Float32Array(MAXP * 4), size = new Float32Array(MAXP), star = new Float32Array(MAXP);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("aStar", new THREE.BufferAttribute(star, 1));
    const pmat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 600 } },
      vertexShader: /* glsl */ `
        attribute vec4 aColor; attribute float aSize; attribute float aStar; uniform float uScale;
        varying vec4 vColor; varying float vStar;
        void main(){
          vColor = aColor; vStar = aStar;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * uScale / max(0.1, -mv.z), 0.0, 220.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vColor; varying float vStar;
        void main(){
          vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 7.0);
          float halo = pow(1.0 - d, 2.0) * 0.55;
          float spike = (exp(-abs(c.x) * 38.0) + exp(-abs(c.y) * 38.0)) * (1.0 - d) * 0.9 * vStar;
          float a = clamp(core + halo + spike, 0.0, 1.0) * vColor.a;
          gl_FragColor = vec4(vColor.rgb + core * 0.6, a);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, pmat);
    points.frustumCulled = false;
    points.renderOrder = 12;
    /* particle simulation state (struct-of-arrays) */
    const P = {
      life: new Float32Array(MAXP), ttl: new Float32Array(MAXP), kind: new Uint8Array(MAXP),
      x: new Float32Array(MAXP), y: new Float32Array(MAXP), z: new Float32Array(MAXP),
      vx: new Float32Array(MAXP), vy: new Float32Array(MAXP), vz: new Float32Array(MAXP),
      g: new Float32Array(MAXP), drag: new Float32Array(MAXP),
      ang: new Float32Array(MAXP), spin: new Float32Array(MAXP), rad: new Float32Array(MAXP), rise: new Float32Array(MAXP),
      cx: new Float32Array(MAXP), cy: new Float32Array(MAXP), cz: new Float32Array(MAXP), follow: new Uint8Array(MAXP),
      size0: new Float32Array(MAXP), star: new Float32Array(MAXP),
      r: new Float32Array(MAXP), gC: new Float32Array(MAXP), b: new Float32Array(MAXP),
      next: 0, alive: 0, dirty: false,
    };
    /* ---- ground rings & light pillars ---- */
    const group = new THREE.Group();
    group.add(points);
    const ringGeo = new THREE.PlaneGeometry(2, 2); ringGeo.rotateX(-Math.PI / 2);
    const rings: RingState[] = [];
    for (let i = 0; i < MAXR; i++) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uProg: { value: 0 }, uColor: { value: new THREE.Color("#ffffff") }, uKind: { value: 0 }, uRot: { value: 0 }, uAlpha: { value: 1 } },
        vertexShader: RING_VS, fragmentShader: RING_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 11;
      group.add(mesh);
      rings.push({ mesh, mat, t: 0, ttl: 0, delay: 0, scale: 1, spin: 0, alpha: 1 });
    }
    const pillarGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); pillarGeo.translate(0, 0.5, 0);
    const pillars: PillarState[] = [];
    for (let i = 0; i < MAXL; i++) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color("#ffffff") }, uAlpha: { value: 1 } },
        vertexShader: PILLAR_VS, fragmentShader: PILLAR_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(pillarGeo, mat);
      mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 10;
      group.add(mesh);
      pillars.push({ mesh, mat, t: 0, ttl: 1, h: 6, r: 0.6, alpha: 1 });
    }
    return { geo, pmat, points, P, group, rings, pillars, ringNext: 0, pillarNext: 0, auraT: 0, time: 0, tmpC: new THREE.Color(), vec: new THREE.Vector2() };
  }, []);

  useFrame((state, dt0) => {
    const dt = Math.min(0.05, dt0);
    S.time += dt;
    const { P } = S;
    const terrain = engine.M.terrain;
    const pl = engine.player;
    const cam = state.camera as THREE.PerspectiveCamera;
    S.pmat.uniforms.uScale.value = (state.gl.getDrawingBufferSize(S.vec).y) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov || 60) / 2));

    /* ---------- spawn helpers ---------- */
    const spawn = (kind: number, x: number, y: number, z: number, col: THREE.Color, ttl: number, size: number, starAmt = 1): number => {
      const i = P.next; P.next = (P.next + 1) % MAXP;
      P.kind[i] = kind; P.life[i] = ttl; P.ttl[i] = ttl; P.x[i] = x; P.y[i] = y; P.z[i] = z;
      P.vx[i] = P.vy[i] = P.vz[i] = 0; P.g[i] = 0; P.drag[i] = 1;
      P.ang[i] = 0; P.spin[i] = 0; P.rad[i] = 0; P.rise[i] = 0; P.follow[i] = 0;
      P.cx[i] = x; P.cy[i] = y; P.cz[i] = z;
      P.size0[i] = size; P.star[i] = starAmt;
      P.r[i] = col.r; P.gC[i] = col.g; P.b[i] = col.b;
      return i;
    };
    const pick = (cols: string[]) => S.tmpC.set(cols[(Math.random() * cols.length) | 0]);
    const addRing = (x: number, y: number, z: number, color: string, kind: 0 | 1, scale: number, ttl: number, delay = 0, alpha = 1) => {
      const r = S.rings[S.ringNext]; S.ringNext = (S.ringNext + 1) % MAXR;
      r.t = 0; r.ttl = ttl; r.delay = delay; r.scale = scale; r.alpha = alpha; r.spin = kind === 1 ? rnd(0.6, 1.1) * (Math.random() < 0.5 ? -1 : 1) : 0;
      r.mat.uniforms.uKind.value = kind; (r.mat.uniforms.uColor.value as THREE.Color).set(color);
      r.mesh.position.set(x, y + 0.07, z); r.mesh.scale.setScalar(scale);
      r.mesh.visible = delay <= 0; r.mat.uniforms.uProg.value = 0;
    };
    const addPillar = (x: number, y: number, z: number, color: string, h: number, rad: number, ttl: number, alpha = 1) => {
      const l = S.pillars[S.pillarNext]; S.pillarNext = (S.pillarNext + 1) % MAXL;
      l.t = 0; l.ttl = ttl; l.h = h; l.r = rad; l.alpha = alpha;
      (l.mat.uniforms.uColor.value as THREE.Color).set(color);
      l.mesh.position.set(x, y, z); l.mesh.visible = true;
    };

    /* ---------- drain engine events ---------- */
    for (const ev of engine.magicQueue.splice(0) as MagicEvent[]) {
      const look = LOOKS[ev.pk]; if (!look) continue;
      const gy = ev.y ?? terrain(ev.x, ev.z);
      const c0 = look.cols[0];
      if (ev.mode === "pickup") {
        // the gem bursts into a halo of light that spirals into whoever collected it
        addPillar(ev.x, gy, ev.z, c0, 5.5, 0.45, 0.9, 0.8);
        addRing(ev.x, gy, ev.z, c0, 0, 3.4 * look.ring, 0.8, 0, 0.9);
        const tx = ev.tx ?? pl.x, tz = ev.tz ?? pl.z, ty = (ev.tx !== undefined ? terrain(tx, tz) : pl.y) + 1.1;
        for (let k = 0; k < 58; k++) {
          const a = rnd(0, Math.PI * 2), r = rnd(0.5, 1.7);
          const i = spawn(K_INWARD, ev.x + Math.cos(a) * r, gy + rnd(0.1, 1.6), ev.z + Math.sin(a) * r, pick(look.cols), rnd(0.75, 1.25), rnd(0.13, 0.24));
          P.ang[i] = a; P.spin[i] = rnd(6, 10) * (Math.random() < 0.85 ? 1 : -1); P.rad[i] = r; P.rise[i] = P.y[i];
          P.cx[i] = tx; P.cy[i] = ty; P.cz[i] = tz; P.follow[i] = ev.tx === undefined ? 1 : 0;
        }
        for (let k = 0; k < 18; k++) { // a little stardust floating up from where the gem was
          const a = rnd(0, Math.PI * 2), sp = rnd(0.5, 2);
          const i = spawn(K_BALLISTIC, ev.x, gy + 0.6, ev.z, pick(look.cols), rnd(0.7, 1.2), rnd(0.1, 0.18));
          P.vx[i] = Math.cos(a) * sp; P.vz[i] = Math.sin(a) * sp; P.vy[i] = rnd(0.6, 2.2); P.g[i] = -0.8; P.drag[i] = 0.96;
        }
        const f = spawn(K_BALLISTIC, ev.x, gy + 0.9, ev.z, S.tmpC.set("#ffffff"), 0.25, 2.4, 0); // flash
        P.g[f] = 0;
      } else if (ev.mode === "cast") {
        // the power is unleashed: rune circle, light pillar, shockwaves, a spiral of sparks and a burst
        addRing(ev.x, gy, ev.z, c0, 1, 3.4, 1.7, 0, 0.9);
        addRing(ev.x, gy, ev.z, look.cols[2] ?? c0, 0, 5.0 * look.ring, 0.9, 0, 0.8);
        addRing(ev.x, gy, ev.z, c0, 0, 6.6 * look.ring, 1.1, 0.14, 0.5);
        addPillar(ev.x, gy, ev.z, c0, 9 * look.pillar, 0.5, 1.3, 0.7);
        for (let k = 0; k < look.spiral; k++) {
          const a = rnd(0, Math.PI * 2), r = rnd(0.7, 2.1);
          const i = spawn(K_SWIRL, ev.x + Math.cos(a) * r, gy + 0.1, ev.z + Math.sin(a) * r, pick(look.cols), rnd(0.9, 1.7), rnd(0.12, 0.24));
          P.ang[i] = a; P.spin[i] = rnd(4, 7.5) * (ev.pk === "blink" ? -1 : 1); P.rad[i] = r; P.rise[i] = rnd(2.6, 4.6);
          P.cx[i] = ev.x; P.cy[i] = gy + 0.1; P.cz[i] = ev.z;
        }
        for (let k = 0; k < look.burst; k++) {
          const a = rnd(0, Math.PI * 2), sp = rnd(3, 8.5);
          const i = spawn(K_BALLISTIC, ev.x, gy + 1.0, ev.z, pick(look.cols), rnd(0.55, 1.1), rnd(0.1, 0.2));
          P.vx[i] = Math.cos(a) * sp; P.vz[i] = Math.sin(a) * sp; P.vy[i] = rnd(0.5, 4.5); P.g[i] = 1.5; P.drag[i] = 0.93;
        }
        for (let k = 0; k < look.fountain; k++) { // kangaroo leap: a fountain straight up
          const a = rnd(0, Math.PI * 2), sp = rnd(0, 1.4);
          const i = spawn(K_BALLISTIC, ev.x, gy + 0.2, ev.z, pick(look.cols), rnd(0.8, 1.3), rnd(0.12, 0.22));
          P.vx[i] = Math.cos(a) * sp; P.vz[i] = Math.sin(a) * sp; P.vy[i] = rnd(6, 11); P.g[i] = 11; P.drag[i] = 0.99;
        }
        const f = spawn(K_BALLISTIC, ev.x, gy + 1.1, ev.z, S.tmpC.set("#ffffff"), 0.26, 3.0, 0);
        P.g[f] = 0;
      } else if (ev.mode === "fade") {
        addRing(ev.x, gy, ev.z, c0, 0, 3.4, 0.9, 0, 0.55);
        for (let k = 0; k < 26; k++) {
          const a = rnd(0, Math.PI * 2), r = rnd(0.2, 1.2);
          const i = spawn(K_BALLISTIC, ev.x + Math.cos(a) * r, gy + rnd(0.2, 2.0), ev.z + Math.sin(a) * r, pick(look.cols), rnd(0.8, 1.4), rnd(0.09, 0.16), 0.6);
          P.vx[i] = rnd(-0.4, 0.4); P.vz[i] = rnd(-0.4, 0.4); P.vy[i] = rnd(-0.2, 0.6); P.g[i] = 0.5; P.drag[i] = 0.97; // motes drift down and out
        }
      } else if (ev.mode === "vanish") {
        // the traveller folds into a point of light
        addRing(ev.x, gy, ev.z, c0, 1, 2.6, 0.9, 0, 0.9);
        for (let k = 0; k < 44; k++) {
          const a = rnd(0, Math.PI * 2), r = rnd(0.6, 1.8);
          const i = spawn(K_INWARD, ev.x + Math.cos(a) * r, gy + rnd(0.1, 2.0), ev.z + Math.sin(a) * r, pick(look.cols), rnd(0.35, 0.6), rnd(0.12, 0.22));
          P.ang[i] = a; P.spin[i] = rnd(8, 13); P.rad[i] = r; P.rise[i] = P.y[i];
          P.cx[i] = ev.x; P.cy[i] = gy + 1.0; P.cz[i] = ev.z; P.follow[i] = 0;
        }
      } else if (ev.mode === "arrive") {
        addPillar(ev.x, gy, ev.z, c0, 6.5, 0.6, 0.8, 0.9);
        addRing(ev.x, gy, ev.z, c0, 0, 5.2, 0.7, 0, 1);
        for (let k = 0; k < 56; k++) {
          const a = rnd(0, Math.PI * 2), sp = rnd(2.5, 7);
          const i = spawn(K_BALLISTIC, ev.x, gy + 1.0, ev.z, pick(look.cols), rnd(0.5, 0.95), rnd(0.1, 0.2));
          P.vx[i] = Math.cos(a) * sp; P.vz[i] = Math.sin(a) * sp; P.vy[i] = rnd(0, 3.5); P.g[i] = 1; P.drag[i] = 0.92;
        }
        const f = spawn(K_BALLISTIC, ev.x, gy + 1.0, ev.z, S.tmpC.set("#ffffff"), 0.24, 2.4, 0);
        P.g[f] = 0;
      }
    }

    /* ---------- aura while a power is active ---------- */
    const act = engine.activePower;
    if (act && AURA[act] && !engine.deploy && !engine.drive) {
      const A = AURA[act], look = LOOKS[act];
      S.auraT += dt * A.rate;
      while (S.auraT >= 1) {
        S.auraT -= 1;
        const a = rnd(0, Math.PI * 2), r = rnd(A.rad[0], A.rad[1]);
        const baseY = pl.y + rnd(0.05, 1.6);
        const i = spawn(A.inward ? K_INWARD : K_ORBIT, pl.x + Math.cos(a) * r, baseY, pl.z + Math.sin(a) * r, pick(look.cols), A.ttl * rnd(0.8, 1.2), A.size * rnd(0.8, 1.3));
        P.ang[i] = a; P.spin[i] = rnd(A.spin[0], A.spin[1]); P.rad[i] = r; P.rise[i] = A.rise; P.follow[i] = 1;
        P.cx[i] = pl.x; P.cy[i] = pl.y + 1.0; P.cz[i] = pl.z;
        if (A.inward) P.rise[i] = baseY; // inward streams keep their start height
      }
    } else S.auraT = 0;

    /* ---------- advance particles ---------- */
    let alive = 0;
    const posA = S.geo.attributes.position.array as Float32Array;
    const colA = S.geo.attributes.aColor.array as Float32Array;
    const sizA = S.geo.attributes.aSize.array as Float32Array;
    const strA = S.geo.attributes.aStar.array as Float32Array;
    for (let i = 0; i < MAXP; i++) {
      if (P.life[i] <= 0) {
        if (colA[i * 4 + 3] !== 0) { colA[i * 4 + 3] = 0; sizA[i] = 0; P.dirty = true; }
        continue;
      }
      P.life[i] -= dt;
      const t = 1 - Math.max(0, P.life[i]) / P.ttl[i];
      const k = P.kind[i];
      if (k === K_BALLISTIC) {
        P.vx[i] *= P.drag[i]; P.vz[i] *= P.drag[i]; P.vy[i] = P.vy[i] * (P.drag[i] > 0.985 ? 1 : P.drag[i]) - P.g[i] * dt;
        P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt;
      } else if (k === K_INWARD) {
        // spiral in toward a (possibly moving) target, accelerating as it closes
        if (P.follow[i]) { P.cx[i] = pl.x; P.cy[i] = pl.y + 1.05; P.cz[i] = pl.z; }
        P.ang[i] += P.spin[i] * dt;
        const e = t * t;                                  // slow start, fast finish
        const r = P.rad[i] * (1 - e);
        P.x[i] = P.cx[i] + Math.cos(P.ang[i]) * r;
        P.z[i] = P.cz[i] + Math.sin(P.ang[i]) * r;
        P.y[i] = P.rise[i] + (P.cy[i] - P.rise[i]) * e;
      } else if (k === K_ORBIT) {
        // orbit the player, drifting upward
        P.ang[i] += P.spin[i] * dt;
        if (P.follow[i]) { P.cx[i] = pl.x; P.cz[i] = pl.z; }
        P.x[i] = P.cx[i] + Math.cos(P.ang[i]) * P.rad[i];
        P.z[i] = P.cz[i] + Math.sin(P.ang[i]) * P.rad[i];
        P.y[i] += P.rise[i] * dt;
      } else { // K_SWIRL: rise in a widening spiral around a fixed centre
        P.ang[i] += P.spin[i] * dt;
        const r = P.rad[i] * (1 + t * 0.5);
        P.x[i] = P.cx[i] + Math.cos(P.ang[i]) * r;
        P.z[i] = P.cz[i] + Math.sin(P.ang[i]) * r;
        P.y[i] = P.cy[i] + easeOut(t) * P.rise[i];
      }
      if (P.life[i] <= 0) { colA[i * 4 + 3] = 0; sizA[i] = 0; P.dirty = true; continue; }
      alive++;
      const tw = 0.78 + 0.22 * Math.sin(S.time * 22 + i * 1.7);        // twinkle
      const fadeIn = Math.min(1, t / 0.1), fadeOut = Math.pow(1 - t, 1.15);
      const a = fadeIn * fadeOut;
      posA[i * 3] = P.x[i]; posA[i * 3 + 1] = P.y[i]; posA[i * 3 + 2] = P.z[i];
      colA[i * 4] = P.r[i]; colA[i * 4 + 1] = P.gC[i]; colA[i * 4 + 2] = P.b[i]; colA[i * 4 + 3] = a;
      sizA[i] = P.size0[i] * tw * (k === K_INWARD ? 0.7 + 0.5 * t : 1 - 0.35 * t) * (P.star[i] === 0 ? (1 + t * 1.6) : 1);
      strA[i] = P.star[i];
    }
    P.alive = alive;
    if (alive > 0 || P.dirty) {
      (S.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (S.geo.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
      (S.geo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
      (S.geo.attributes.aStar as THREE.BufferAttribute).needsUpdate = true;
      P.dirty = false;
    }
    S.points.visible = alive > 0 || P.dirty;

    /* ---------- rings & pillars ---------- */
    for (const r of S.rings) {
      if (r.ttl <= 0) continue;
      if (r.delay > 0) { r.delay -= dt; if (r.delay <= 0) r.mesh.visible = true; continue; }
      r.t += dt;
      const prog = r.t / r.ttl;
      if (prog >= 1) { r.mesh.visible = false; r.ttl = 0; continue; }
      r.mat.uniforms.uProg.value = prog;
      r.mat.uniforms.uAlpha.value = r.alpha;
      r.mat.uniforms.uRot.value += r.spin * dt;
    }
    for (const l of S.pillars) {
      if (!l.mesh.visible) continue;
      l.t += dt;
      const prog = l.t / l.ttl;
      if (prog >= 1) { l.mesh.visible = false; continue; }
      const rise = easeOut(Math.min(1, prog * 3.2));
      l.mesh.scale.set(l.r * (1 + 0.5 * sm(0.3, 1, prog)), l.h * rise, l.r * (1 + 0.5 * sm(0.3, 1, prog)));
      l.mat.uniforms.uAlpha.value = l.alpha * Math.pow(1 - prog, 1.3);
    }
  });
  return <primitive object={S.group} />;
}
