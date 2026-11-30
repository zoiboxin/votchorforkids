/**
 * 🗺️ SEASON WORLD VIEW — the renderer for the 4×4 km seasonal arenas.
 *
 * Mirrors WorldView's architecture for the season maps: palette-driven Env
 * (day/dusk/night from the season def), a heightfield ground that follows the
 * season terrain exactly (what you walk is what you see), merged road strips,
 * instanced building/tree/lamp pools, POI plazas, kit GLB landmarks, rim
 * mountains and a static cull root — everything the lobby renderer does,
 * sized for the big map (far plane 2600, fog stretch, distance culling).
 */
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as BufferGeometryUtils from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { GameEngine } from "@/lib/game/engine";
import { nightFactor } from "@/lib/game/sim";
import { registerCullRoot, resetCullRoots, tickStaticCull } from "@/lib/game/staticCull";
import { enableGlbCulling } from "@/lib/game/glbCull";
import { preloadSeasonModels, seasonModelSize, spawnSeasonModel } from "@/lib/game/seasonModels";
import { SEASON_ASSETS, type SeasonAssetDef } from "@/lib/game/seasonAssets";
import { isKitType, kitWheelR, makeKitCar } from "@/lib/game/cars/kit";
import { buildMountainGeometry, clearPeaks, HILL_COLS, ROCK_COLS, type Peak } from "@/lib/game/mountainShapes";
import { mulberry32, range } from "@/lib/game/rng";
import { snowIceMask, type SeasonWorld } from "@/lib/game/seasonWorld";
import { makeCarLamps, setHeadlightNight } from "./headlights";
import { GlbFleet } from "./GlbFleet";
import { PoliceStations, PoliceVans } from "./WorldView";
import type { SeasonDef, SeasonPalette, FoliageKind } from "@/lib/game/seasons";

/* ------------------------- environment ------------------------- */

function SeasonEnv({ clockRef, pal }: { clockRef: React.MutableRefObject<number>; pal: SeasonPalette }) {
  const { scene } = useThree();
  useEffect(() => {
    const vc = (window as unknown as { __vc?: Record<string, unknown> }).__vc;
    if (vc) vc.scene = scene;
  }, [scene]);
  const hemi = useRef<THREE.HemisphereLight>(null!);
  const sun = useRef<THREE.DirectionalLight>(null!);
  const sky = useMemo(() => new THREE.Color(), []);
  const horizon = useMemo(() => new THREE.Color(), []);
  const fog = useMemo(() => new THREE.Fog(pal.skyDay, 160, 1500), [pal]);
  const DAY = useMemo(() => new THREE.Color(pal.skyDay), [pal]);
  const DUSK = useMemo(() => new THREE.Color(pal.skyDusk), [pal]);
  // the dusk split — polyfork's relight: the ZENITH goes deep blue-violet while
  // the horizon band burns warm orange; two different colours, not one tint
  const DUSK_HOR = useMemo(() => new THREE.Color(pal.fogDusk ?? pal.skyDusk), [pal]);
  const NIGHT = useMemo(() => new THREE.Color(pal.skyNight), [pal]);
  const FOG_DAY = useMemo(() => new THREE.Color(pal.fogDay), [pal]);
  const FOG_NIGHT = useMemo(() => new THREE.Color(pal.fogNight), [pal]);
  const SUN_DAY = useMemo(() => new THREE.Color(pal.sunDay), [pal]);
  const SUN_DUSK = useMemo(() => new THREE.Color(pal.sunDusk ?? pal.sunDay), [pal]);
  const SUN_NIGHT = useMemo(() => new THREE.Color(pal.sunNight ?? pal.sunDay), [pal]);
  const PI2 = Math.PI * 2;
  const SNOW_SKY = useMemo(() => new THREE.Color(0xf2f7ff), []);
  useFrame(() => {
    const clock = clockRef.current;
    const n = nightFactor(clock);
    const h = Math.sin(PI2 * (clock - 0.25));
    // wide dusk band (polyfork's relight holds a real sunset phase, not a snap):
    // |h| < 0.3125 ≈ 10% of the rotation each for dawn & dusk glow
    const dk = Math.max(0, 1 - Math.abs(h) * 3.2);
    // 🌇 golden hour: the light warms well BEFORE the sun touches the horizon
    // (|h| < 0.45, not just the last sliver) so the snow blushes amber/pink
    // through the whole sunset & sunrise instead of flipping straight to blue
    const gold = Math.max(0, 1 - Math.abs(h) * 2.2);
    sky.copy(DAY).lerp(NIGHT, n);
    if (dk > 0) sky.lerp(DUSK, dk * 0.6);
    scene.background = sky;
    // the horizon band reads by its horizon, not its overhead color. The band
    // first takes the day-pale / dusk-orange tint, then SINKS toward the navy
    // night fog — but the dusk band holds the ember glow while the zenith
    // darkens (real sunsets: the horizon stays lit long after the blue goes).
    horizon.copy(sky).lerp(dk > 0 ? DUSK_HOR : FOG_DAY, 0.42 + dk * 0.45).lerp(FOG_NIGHT, n * (1 - dk * 0.6));
    fog.color.copy(horizon);
    // the big map breathes: day fog opens past the capital skyline, night
    // closes to a claustrophobic pocket just like the town island
    fog.far = n > 0.5 ? 300 : 1500;
    scene.fog = fog;
    hemi.current.intensity = 0.34 + 0.5 * (1 - n);
    if (pal.snow) {
      // ❄ snow is a MIRROR for skylight: a fresh snowfield bounces most of the
      // light it gets, so winter days read bright and near-white — the saturated
      // sky-blue hemi tinted the whole field navy. Whiten the sky fill and lift
      // the day intensities (night stays moonlit and cold).
      hemi.current.color.copy(DAY).lerp(SNOW_SKY, 0.65 * (1 - n)).lerp(DUSK_HOR, gold * 0.35 * (1 - n));
      hemi.current.groundColor.set(pal.ground);
      hemi.current.intensity = 0.42 + 1.05 * (1 - n);
    }
    // ☀️→🌙 the sun warms to amber as it sets, then the MOON takes the shift:
    // cold blue light at night (the kit editor's night preset), brighter than
    // the old flat 0.2 so the snowfield reads under starlight
    sun.current.color.copy(SUN_DAY).lerp(SUN_DUSK, Math.min(1, gold * 1.15)).lerp(SUN_NIGHT, n);
    sun.current.intensity = (0.2 + 0.95 * (1 - n) + n * 0.35) * (pal.snow ? 1 + 0.45 * (1 - n) : 1);
    sun.current.position.set(Math.cos(PI2 * (clock - 0.25)) * 400, Math.max(30, h * 300), 120);
  });
  return (
    <>
      <hemisphereLight ref={hemi} args={[pal.skyDay, pal.ground, 0.8]} />
      <directionalLight ref={sun} args={[pal.sunDay, 1]} />
      <SeasonSkyDome clockRef={clockRef} pal={pal} zenith={sky} horizon={horizon} />
      <Stars clockRef={clockRef} />
      <SeasonClouds clockRef={clockRef} />
      {pal.snow && <SeasonSnow clockRef={clockRef} />}
    </>
  );
}

/* ---------------- gradient sky dome + sun & moon discs ---------------- */

const SKY_VERT = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const SKY_FRAG = /* glsl */ `
  uniform vec3 topColor;
  uniform vec3 horizonColor;
  varying vec3 vWorld;
  void main() {
    // 0 at the horizon band, 1 straight up — the dome IS the gradient
    float k = clamp(vWorld.y / 900.0, 0.0, 1.0);
    vec3 c = mix(horizonColor, topColor, smoothstep(0.0, 0.62, k));
    // a gentle brightening right at the horizon line (atmospheric thickness)
    c += horizonColor * 0.14 * (1.0 - smoothstep(0.0, 0.18, k));
    gl_FragColor = vec4(c, 1.0);
  }
`;

function SeasonSkyDome({ clockRef, pal, zenith, horizon }: {
  clockRef: React.MutableRefObject<number>;
  pal: SeasonPalette;
  zenith: THREE.Color;
  horizon: THREE.Color;
}) {
  const { camera } = useThree();
  const dome = useRef<THREE.Mesh>(null!);
  const sunDisc = useRef<THREE.Mesh>(null!);
  const moon = useRef<THREE.Mesh>(null!);
  const sunGlow = useRef<THREE.Sprite>(null!);
  const uniforms = useMemo(() => ({
    topColor: { value: new THREE.Color(pal.skyDay) },
    horizonColor: { value: new THREE.Color(pal.fogDay) },
  }), [pal]);
  const PI2 = Math.PI * 2;
  const glowTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,244,214,0.9)");
    grad.addColorStop(0.35, "rgba(255,236,190,0.32)");
    grad.addColorStop(1, "rgba(255,230,170,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useFrame(() => {
    const clock = clockRef.current;
    const n = nightFactor(clock);
    // the dome rides WITH the camera (a skybox) — the far plane never clips it,
    // and the gradient stays put however far out into the arena you roam
    dome.current.position.copy(camera.position);
    uniforms.topColor.value.copy(zenith);
    uniforms.horizonColor.value.copy(horizon);
    // ☀️ the sun rides its real direction (same clock the light uses) — a disc
    // low at dawn/dusk, high at noon; 🌙 the moon sits opposite, fading in at night
    const h = Math.sin(PI2 * (clock - 0.25));
    const sx = Math.cos(PI2 * (clock - 0.25)) * 1500;
    const sy = Math.max(60, h * 1100);
    const dir = new THREE.Vector3(sx, sy, 320).normalize();
    sunDisc.current.position.copy(camera.position).addScaledVector(dir, 2000);
    sunDisc.current.visible = n < 0.75 && h > -0.12;
    if (sunGlow.current) {
      sunGlow.current.position.copy(sunDisc.current.position);
      sunGlow.current.visible = sunDisc.current.visible;
      (sunGlow.current.material as THREE.SpriteMaterial).opacity = Math.max(0, 0.8 - n) * 0.7;
    }
    const mDir = new THREE.Vector3(-Math.cos(PI2 * (clock - 0.25)) * 1200, Math.max(160, -h * 900), -420).normalize();
    moon.current.position.copy(camera.position).addScaledVector(mDir, 1950);
    moon.current.visible = n > 0.25;
  });
  return (
    <group>
      <mesh ref={dome} frustumCulled={false} renderOrder={-10}>
        <sphereGeometry args={[2300, 32, 20]} />
        <shaderMaterial
          vertexShader={SKY_VERT}
          fragmentShader={SKY_FRAG}
          uniforms={uniforms}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      {/* the sun — a warm disc + soft additive halo */}
      <mesh ref={sunDisc} frustumCulled={false} renderOrder={-9}>
        <sphereGeometry args={[46, 14, 12]} />
        <meshBasicMaterial color={pal.sunDay} fog={false} />
      </mesh>
      <sprite ref={sunGlow} scale={[560, 560, 1]} frustumCulled={false} renderOrder={-9}>
        <spriteMaterial map={glowTex} transparent opacity={0.6} depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {/* the moon — a pale disc with a darker crater bite, high in the night sky */}
      <mesh ref={moon} frustumCulled={false} renderOrder={-9}>
        <sphereGeometry args={[30, 14, 12]} />
        <meshBasicMaterial color="#e8ecf4" fog={false} />
      </mesh>
    </group>
  );
}

/* ---------------- star dome + clouds ---------------- */

function Stars({ clockRef }: { clockRef: React.MutableRefObject<number> }) {
  const mat = useRef<THREE.PointsMaterial>(null!);
  const geo = useMemo(() => {
    const N = 480;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const el = Math.random() * 0.9 + 0.08;
      const r = 2300;
      pos[i * 3] = Math.cos(a) * Math.cos(el) * r;
      pos[i * 3 + 1] = Math.sin(el) * r;
      pos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useFrame(() => {
    const n = nightFactor(clockRef.current);
    mat.current.opacity = n * 0.95;
    mat.current.visible = n > 0.05;
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      {/* fog={false} — the night fog closes to a 300 u pocket; without this the
          whole star dome would wash out exactly when it should shine */}
      <pointsMaterial ref={mat} color="#e8ecff" size={7} sizeAttenuation transparent opacity={0} depthWrite={false} fog={false} />
    </points>
  );
}

function SeasonClouds({ clockRef }: { clockRef: React.MutableRefObject<number> }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const mat = useRef<THREE.MeshLambertMaterial>(null!);
  const seeds = useMemo(
    () => Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2 * 2.399963;
      const r = 300 + ((i * 137) % 1700);
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 170 + ((i * 53) % 90), s: 14 + ((i * 31) % 22) };
    }),
    [],
  );
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    seeds.forEach((c, i) => {
      m.makeScale(c.s, c.s * 0.42, c.s);
      m.setPosition(c.x, c.y, c.z);
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [seeds]);
  useFrame(() => {
    const n = nightFactor(clockRef.current);
    mat.current.color.setScalar(0.62 + 0.38 * (1 - n));
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, seeds.length]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshLambertMaterial ref={mat} color="#ffffff" transparent opacity={0.82} />
    </instancedMesh>
  );
}

/* ---------------- ❄️ falling snow (camera-following particle field) ---------------- */

function SeasonSnow({ clockRef }: { clockRef: React.MutableRefObject<number> }) {
  const { camera } = useThree();
  const snowMat = useRef<THREE.PointsMaterial>(null!);
  const N = 1500;
  const FIELD = 130;   // flakes live in a disc this wide around the camera
  const TOP = 46;      // spawn ceiling above the camera
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return g;
  }, []);
  const state = useMemo(() =>
    Array.from({ length: N }, () => ({
      a: Math.random() * Math.PI * 2,
      d: Math.sqrt(Math.random()) * FIELD,
      y: Math.random() * TOP,
      fall: 1.7 + Math.random() * 1.9,
      sway: Math.random() * Math.PI * 2,
      swayAmp: 0.35 + Math.random() * 0.8,
      drift: 0.35 + Math.random() * 0.7,
    })), []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, Math.max(0.001, dtRaw));
    const n = nightFactor(clockRef.current);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    const windX = Math.sin(clockRef.current * 0.14) * 0.9;
    for (let i = 0; i < N; i++) {
      const s = state[i];
      s.y -= s.fall * dt;
      s.sway += dt * 1.4;
      if (s.y < -6) { s.y = TOP * (0.75 + Math.random() * 0.25); s.a = Math.random() * Math.PI * 2; s.d = Math.sqrt(Math.random()) * FIELD; }
      const flakeX = cx + Math.cos(s.a) * s.d + Math.sin(s.sway) * s.swayAmp + windX * s.drift * 3;
      const flakeZ = cz + Math.sin(s.a) * s.d + Math.cos(s.sway * 0.8) * s.swayAmp;
      arr[i * 3] = flakeX;
      arr[i * 3 + 1] = cy + s.y - 8;
      arr[i * 3 + 2] = flakeZ;
    }
    pos.needsUpdate = true;
    if (snowMat.current) snowMat.current.opacity = 0.52 + 0.3 * n; // a touch denser after dark
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial ref={snowMat} color="#ffffff" size={0.26} sizeAttenuation transparent opacity={0.65} depthWrite={false} />
    </points>
  );
}

/* ---------------- heightfield ground ---------------- */

/** ❄ tileable procedural textures for snow & ice — canvas-generated (no assets),
 *  seeded so every client sees the same ground. grain = snow crystals, bump =
 *  micro relief, crack = hairline fractures in the frozen glaze. */
function makeSnowTextures() {
  if (typeof document === "undefined") return null;
  const rnd = mulberry32(0x5170);
  const mk = (draw: (g: CanvasRenderingContext2D, n: number) => void, srgb: boolean) => {
    const n = 256, cv = document.createElement("canvas");
    cv.width = cv.height = n;
    const g = cv.getContext("2d")!;
    draw(g, n);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // wrap-safe blob: drawn at the 9 tile offsets so edges tile seamlessly
  const blob = (g: CanvasRenderingContext2D, n: number, x: number, y: number, r: number, col: string) => {
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  };
  const grain = mk((g, n) => {
    g.fillStyle = "#f3f7fb"; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 70; i++) blob(g, n, rnd() * n, rnd() * n, 14 + rnd() * 34, rnd() < 0.5 ? "rgba(196,214,234,0.12)" : "rgba(255,255,255,0.30)");
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() < 0.55 ? "rgba(255,255,255,0.55)" : "rgba(150,178,208,0.28)";
      g.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 1.2, 1 + rnd() * 1.2);
    }
  }, true);
  const bump = mk((g, n) => {
    g.fillStyle = "#808080"; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 160; i++) blob(g, n, rnd() * n, rnd() * n, 6 + rnd() * 22, rnd() < 0.5 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.35)");
    for (let i = 0; i < 1800; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.3)"; g.fillRect(rnd() * n, rnd() * n, 1.4, 1.4); }
  }, false);
  const crack = mk((g, n) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, n, n);
    g.lineCap = "round";
    for (let i = 0; i < 9; i++) { // a fracture + its branches, wrapped through the tile edges
      let x = rnd() * n, y = rnd() * n, a = rnd() * Math.PI * 2;
      const walk = (len: number, w: number, depth: number) => {
        for (let k = 0; k < len; k++) {
          const nx = x + Math.cos(a) * 7, ny = y + Math.sin(a) * 7;
          g.strokeStyle = `rgba(255,255,255,${0.35 + 0.4 * w})`; g.lineWidth = 0.6 + w * 1.2;
          for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(nx + ox, ny + oy); g.stroke(); }
          x = nx; y = ny; a += (rnd() - 0.5) * 0.7;
          if (depth < 2 && rnd() < 0.12) { const sx = x, sy = y, sa = a; a += (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.7); walk(5 + Math.floor(rnd() * 7), w * 0.6, depth + 1); x = sx; y = sy; a = sa; }
        }
      };
      walk(18 + Math.floor(rnd() * 12), 1, 0);
    }
  }, false);
  return { grain, bump, crack };
}

function SeasonGround({ world }: { world: SeasonWorld }) {
  const pal = world.def.pal;
  const snow = !!pal.snow;
  const { geo, size } = useMemo(() => {
    // the mesh hugs the arena: a 2×2 km village grounds on a ~2.7 km plate,
    // the 4×4 maps keep the old ~4.7 km one. Grid pitch tracks ~11 u so the
    // fine terrain octaves AND the 7 u road shoulders stay visible (what you
    // walk is what you see — the physics samples the SAME terrain function;
    // the old fixed 220 grid left ~21 u cells on the 4 km maps, wide enough
    // for a soul to vanish knee-deep into a rendered hill the physics ignores).
    const SIZE = Math.max(2700, world.map.wallR * 2 + 700);
    const SEG = Math.min(480, Math.max(230, Math.round(SIZE / 9)));
    const g = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const ice = new Float32Array(pos.count); // 0 = powder snow … 1 = bare glazed ice
    const c1 = new THREE.Color(pal.ground);
    const c2 = new THREE.Color(pal.ground2);
    const dirt = new THREE.Color(pal.dirt);
    const iceCol = new THREE.Color(0xa9cde4);   // clear glaze (sky-tinted, not navy)
    const iceLite = new THREE.Color(0xdcecf6);  // frosted rim
    const hollowCol = new THREE.Color(0xd6e2ee); // faint cool shadow in drift troughs
    const white = new THREE.Color(0xffffff);
    const tmp = new THREE.Color();
    const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = world.map.terrain(x, z);
      pos.setY(i, h);
      // patchwork: two noise bands pick ground vs ground2, road edges go dirt;
      // hilltops catch a brighter tint (snow settles on the crests)
      const n1 = Math.sin(x * 0.013 + z * 0.017) + Math.sin(x * 0.005 - z * 0.008);
      const n2 = Math.sin(x * 0.041 + z * 0.037) * 0.5;
      tmp.copy(c1).lerp(c2, Math.min(1, Math.max(0, n1 * 0.5 + 0.5)));
      if (snow) {
        // ❄ frozen ponds & glazed flats — blobs of bare ice where a low-frequency
        // field peaks, biased to hollows (meltwater pools, refreezes). Field =
        // two warped sine products (≈ 60–160 u blobs), thresholded to a soft edge.
        const m = snowIceMask(x, z, h, world.map.iceClear?.(x, z) ?? 1); // shared with the footstep surface lookup
        ice[i] = m;
        if (m > 0) { tmp.lerp(iceLite, Math.min(1, m * 1.6)); tmp.lerp(iceCol, Math.max(0, m - 0.35) * 1.45); }
        if (n2 > 0.42) tmp.lerp(dirt, 0.16 * (1 - m)); // windblown crust, subtler than the old mud tint
      } else if (n2 > 0.42) tmp.lerp(dirt, 0.35);
      if (h > 4) tmp.lerp(c2, Math.min(0.4, (h - 4) * 0.06));
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    if (snow) {
      // 🌬 second pass — LOCAL relief (height vs the average of the ring 3 cells
      // away) so drift troughs fill with cold blue shadow and crests stay crisp
      // white, whatever the broad hill under them does
      const W = SEG + 1, K = 3;
      for (let r = K; r < SEG + 1 - K; r++) for (let c = K; c < SEG + 1 - K; c++) {
        const i = r * W + c;
        const avg = (pos.getY(i - K) + pos.getY(i + K) + pos.getY(i - K * W) + pos.getY(i + K * W)) * 0.25;
        const rel = pos.getY(i) - avg;                 // + crest, − hollow
        const hol = sm(0.05, 0.5, -rel) * (1 - ice[i]);
        const cr = sm(0.05, 0.35, rel) * (1 - ice[i]);
        tmp.setRGB(colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]);
        tmp.lerp(hollowCol, 0.45 * hol).lerp(white, 0.4 * cr);
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    if (snow) g.setAttribute("aIce", new THREE.BufferAttribute(ice, 1));
    g.computeVertexNormals();
    return { geo: g, size: SIZE };
  }, [world, pal, snow]);
  const mat = useMemo(() => {
    if (!snow) return null;
    const tex = makeSnowTextures();
    if (!tex) return null;
    const rep = (t: THREE.Texture, tile: number) => { t.repeat.set(size / tile, size / tile); };
    rep(tex.grain, 9); rep(tex.bump, 5);
    // Phong keeps the same diffuse brightness as the other seasons' Lambert
    // ground (Standard read as dark navy without an env map) and still gives
    // the ice a real specular glint from the sun / moon
    const m = new THREE.MeshPhongMaterial({
      vertexColors: true, map: tex.grain, bumpMap: tex.bump, bumpScale: 0.9,
      specular: new THREE.Color(0xeaf4ff), shininess: 70,
    });
    // glazed ice: low roughness (sun/moon glints), hairline cracks and a sparse
    // crystal glitter, all driven by the per-vertex ice mask
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uCrack = { value: tex.crack };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aIce;\nvarying float vIce;\nvarying vec2 vXZ;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvIce = aIce; vXZ = position.xz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uCrack;\nvarying float vIce;\nvarying vec2 vXZ;\nfloat h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }")
        .replace("#include <color_fragment>", "#include <color_fragment>\nfloat crk = texture2D(uCrack, vXZ / 52.0).r * smoothstep(0.35, 0.8, vIce);\ndiffuseColor.rgb *= 1.0 - crk * 0.32;")
        .replace("#include <specularmap_fragment>", "float specularStrength = mix(0.04, 0.9, smoothstep(0.3, 0.8, vIce));")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat gl = step(0.9972, h21(floor(vXZ * 5.0)));\ntotalEmissiveRadiance += vec3(0.55, 0.62, 0.7) * gl * (0.25 + 0.75 * vIce);");
    };
    return m;
  }, [snow, size]);
  return (
    // sits EXACTLY on the physics ground (y=0 = terrain(x,z)) — the old -0.08
    // offset left every soul hovering a hair above the snow
    <mesh geometry={geo} receiveShadow frustumCulled={false}>
      {mat ? <primitive object={mat} attach="material" /> : <meshLambertMaterial vertexColors />}
    </mesh>
  );
}

/* ---------------- roads + plazas ---------------- */

/** 🛣❄ a winter road: dark wet asphalt showing through in the tyre ruts, packed
 *  grey slush between them, patchy snow cover, ploughed banks along both edges
 *  and glossy wet ruts that catch the light. Procedural (uv: u across, v metres). */
function makeWinterRoadMaterial() {
  const m = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: new THREE.Color(0xdde8f4), shininess: 80 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vRoad;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoad = uv;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec2 vRoad;
float rh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), f.x), f.y); }
float wetK;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{
  float u = vRoad.x, v = vRoad.y;
  float big = rn(vec2(u * 3.0, v * 0.08));                       // long patches of cover
  float mid = rn(vec2(u * 14.0, v * 0.6));
  float fine = rh(floor(vec2(u * 90.0, v * 9.0)));
  float wob = (mid - 0.5) * 0.035 + (rn(vec2(v * 0.15, 3.0)) - 0.5) * 0.03; // ruts wander
  float rut = 0.0;
  for (int k = 0; k < 4; k++) {
    float c = k == 0 ? 0.2 : k == 1 ? 0.36 : k == 2 ? 0.64 : 0.8;
    rut = max(rut, 1.0 - smoothstep(0.022, 0.05, abs(u - c + wob)));
  }
  float edge = 1.0 - smoothstep(0.05, 0.13 + 0.06 * mid, min(u, 1.0 - u));
  vec3 asphalt = vec3(0.20, 0.22, 0.25) * (0.85 + 0.3 * fine);
  vec3 slush = vec3(0.62, 0.66, 0.71) * (0.92 + 0.12 * fine);
  vec3 snow = vec3(0.92, 0.94, 0.97);
  float cover = smoothstep(0.42, 0.72, big + (mid - 0.5) * 0.3);  // 0 = scraped bare · 1 = packed snow
  vec3 col = mix(mix(asphalt * 1.25, slush, 0.55), mix(slush, snow, 0.6), cover);
  col = mix(col, asphalt, rut * (1.0 - cover * 0.55));            // tyres scrape the ruts dark
  col = mix(col, snow, edge);
  diffuseColor.rgb = col;
  wetK = rut * (1.0 - edge) * (1.0 - cover * 0.6);
}`)
      .replace("#include <specularmap_fragment>", "float specularStrength = 0.06 + wetK * 0.85;");
  };
  return m;
}

function SeasonRoads({ world }: { world: SeasonWorld }) {
  const pal = world.def.pal;
  const { roadGeo, lineGeo, plazaGeo, shoulderGeo } = useMemo(() => {
    const strips: THREE.BufferGeometry[] = [];
    const lines: THREE.BufferGeometry[] = [];
    const shoulders: THREE.BufferGeometry[] = [];
    const snowy = !!pal.snow;
    const field = new THREE.Color(pal.ground);
    const dirtC = new THREE.Color(pal.dirt);
    const bankDirty = snowy ? new THREE.Color(0xc6ced8) : dirtC;
    const bank = snowy ? new THREE.Color(0xe4eaf1) : dirtC;
    if (!snowy) field.copy(dirtC);
    const terrain = world.map.terrain;
    for (const seg of world.roads) {
      const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
      const L = Math.hypot(vx, vz) || 1;
      const nx = -vz / L, nz = vx / L;
      const hw = seg.w / 2;
      // ⛰️ the tarmac SAMPLES THE PHYSICS TERRAIN at every corner — the same
      // function the ground mesh and the soles of every soul follow (its road
      // grading rides the h1→h2 profile AND yields to POI plateaus where stub
      // roads melt into a village square). Rendering a raw chord here used to
      // leave the tarmac floating above / sunk under the graded land.
      const y1 = terrain(seg.x1 + nx * hw, seg.z1 + nz * hw) + 0.07;
      const y2 = terrain(seg.x1 - nx * hw, seg.z1 - nz * hw) + 0.07;
      const y3 = terrain(seg.x2 + nx * hw, seg.z2 + nz * hw) + 0.07;
      const y4 = terrain(seg.x2 - nx * hw, seg.z2 - nz * hw) + 0.07;
      const quad = new THREE.BufferGeometry();
      quad.setAttribute("position", new THREE.BufferAttribute(new Float32Array([
        seg.x1 + nx * hw, y1, seg.z1 + nz * hw,
        seg.x2 + nx * hw, y3, seg.z2 + nz * hw,
        seg.x2 - nx * hw, y4, seg.z2 - nz * hw,
        seg.x1 - nx * hw, y2, seg.z1 - nz * hw,
      ]), 3));
      quad.setIndex([0, 1, 2, 0, 2, 3]);
      // u = across (0 → 1, +normal side first) · v = metres along the run
      quad.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 0, L, 1, L, 1, 0]), 2));
      quad.computeVertexNormals();
      strips.push(quad);
      // 🛣️ graded dirt shoulders — ribbons of quads hugging the same curve the
      // terrain function blends along (road profile → wild ground across 12 u,
      // sampled every ~14 u along the run so midspan hills never open a gap).
      // They visually BRIDGE the tarmac edge into the ground mesh, so the road
      // can never read as a floating slab on a cliff.
      for (const side of [1, -1]) {
        for (const [d0, d1] of [[hw, hw + 4], [hw + 4, hw + 12.5]] as const) {
          const SUBS = Math.max(1, Math.round(L / 14));
          for (let q = 0; q < SUBS; q++) {
            const ta = q / SUBS, tb = (q + 1) / SUBS;
            const pts: number[] = [];
            const cols: number[] = [];
            for (const [t, d] of [[ta, d0], [tb, d0], [tb, d1], [ta, d1]] as const) {
              // ❄ shoulders fade from a grey ploughed snowbank at the tarmac
              // edge to the open snowfield, so they never read as slabs
              const c = d <= hw + 0.01 ? bankDirty : d <= hw + 4.01 ? bank : field;
              cols.push(c.r, c.g, c.b);
              const px = seg.x1 + vx * t + nx * side * d;
              const pz = seg.z1 + vz * t + nz * side * d;
              // every shoulder vertex rides the SAME physics terrain — the
              // skirt can never drift from what walkers and cars stand on
              pts.push(px, terrain(px, pz) + (d === d0 ? 0.05 : 0.02), pz);
            }
            const sk = new THREE.BufferGeometry();
            sk.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
            sk.setAttribute("color", new THREE.BufferAttribute(new Float32Array(cols), 3));
            sk.setIndex([0, 1, 2, 0, 2, 3]);
            sk.computeVertexNormals();
            shoulders.push(sk);
          }
        }
      }
      // dashed centre line on the big roads — each dash rides the terrain too
      if (seg.w >= 9) {
        const n = Math.floor(L / 22);
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = t0 + 0.35 / n;
          const q = new THREE.BufferGeometry();
          const w0 = 0.35;
          const xa0 = seg.x1 + vx * t0, za0 = seg.z1 + vz * t0;
          const xa1 = seg.x1 + vx * t1, za1 = seg.z1 + vz * t1;
          const yA = terrain(xa0, za0) + 0.12;
          const yB = terrain(xa1, za1) + 0.12;
          q.setAttribute("position", new THREE.BufferAttribute(new Float32Array([
            xa0 + nx * w0, yA, za0 + nz * w0,
            xa1 + nx * w0, yB, za1 + nz * w0,
            xa1 - nx * w0, yB, za1 - nz * w0,
            xa0 - nx * w0, yA, za0 - nz * w0,
          ]), 3));
          q.setIndex([0, 1, 2, 0, 2, 3]);
          lines.push(q);
        }
      }
    }
    const plazas: THREE.BufferGeometry[] = [];
    for (const p of world.pois) {
      const disc = new THREE.CircleGeometry(p.type === "capital" ? 26 : 15, 22);
      disc.rotateX(-Math.PI / 2);
      disc.translate(p.x, p.h + 0.09, p.z);
      plazas.push(disc);
    }
    return {
      roadGeo: mergeGeometries(strips),
      lineGeo: mergeGeometries(lines),
      plazaGeo: mergeGeometries(plazas),
      shoulderGeo: mergeGeometries(shoulders),
    };
  }, [world, pal]);
  const roadMat = useMemo(() => (pal.snow ? makeWinterRoadMaterial() : null), [pal.snow]);
  return (
    <group>
      {shoulderGeo && <mesh geometry={shoulderGeo} frustumCulled={false}><meshLambertMaterial vertexColors side={THREE.DoubleSide} /></mesh>}
      {roadGeo && <mesh geometry={roadGeo} frustumCulled={false}>{roadMat ? <primitive object={roadMat} attach="material" /> : <meshLambertMaterial color={pal.road} />}</mesh>}
      {lineGeo && <mesh geometry={lineGeo} frustumCulled={false}><meshBasicMaterial color={pal.roadLine} transparent={!!pal.snow} opacity={pal.snow ? 0.55 : 1} /></mesh>}
      {plazaGeo && <mesh geometry={plazaGeo} frustumCulled={false}><meshLambertMaterial color={pal.plaza} /></mesh>}
    </group>
  );
}

/* ---------------- procedural buildings (instanced pools) ---------------- */

function SeasonBuildings({ world }: { world: SeasonWorld }) {
  const pal = world.def.pal;
  const B = world.buildings;
  // ❄️ snow seasons dust every roof white — the palette roof tint lerps toward
  // fresh snow so the village reads like the kit preview at a glance
  const SNOW_ROOF = useMemo(() => new THREE.Color("#eef4fa"), []);
  const roofOf = useMemo(() => {
    const cache = new Map<number, THREE.Color>();
    return (hex: number): THREE.Color => {
      let c = cache.get(hex);
      if (!c) {
        c = new THREE.Color(hex);
        if (pal.snow) c.lerp(SNOW_ROOF, 0.55);
        cache.set(hex, c);
      }
      return c;
    };
  }, [pal, SNOW_ROOF]);
  const wallRef = useRef<THREE.InstancedMesh>(null!);
  const flatRef = useRef<THREE.InstancedMesh>(null!);
  const pyrRef = useRef<THREE.InstancedMesh>(null!);
  const doorRef = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const col = new THREE.Color();
    let fi = 0, pi = 0, di = 0;
    B.forEach((b, i) => {
      const y = world.map.terrain(b.x, b.z);
      // 🏺 kind 7 = Egyptian monument: a pyramid (wide: low plinth + stepped-sided cone) or an obelisk (slim shaft + pyramidion)
      const mon = b.kind === 7, bigPyr = mon && b.w >= 6;
      const wallH = bigPyr ? 1.4 : b.h;
      m.compose(
        new THREE.Vector3(b.x, y + wallH / 2, b.z),
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0),
        new THREE.Vector3(b.w * 2, wallH, b.d * 2),
      );
      wallRef.current.setMatrixAt(i, m);
      wallRef.current.setColorAt(i, col.set(b.color));
      if (mon) {
        const rise = bigPyr ? b.h : b.w * 1.7;
        m.compose(
          new THREE.Vector3(b.x, y + wallH + rise / 2, b.z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4),
          new THREE.Vector3(b.w * 2.83, rise, b.w * 2.83),
        );
        pyrRef.current.setMatrixAt(pi++, m);
        pyrRef.current.setColorAt(pi - 1, col.set(b.roof));
        return;
      }
      if (b.kind === 2 || b.kind === 6) {
        const rise = b.kind === 6 ? 3.4 : 2.3;
        m.compose(
          new THREE.Vector3(b.x, y + b.h + rise / 2, b.z),
          q.identity(),
          new THREE.Vector3(b.w * 2.18, rise, b.d * 2.18),
        );
        pyrRef.current.setMatrixAt(pi++, m);
        pyrRef.current.setColorAt(pi - 1, col.copy(roofOf(b.roof)));
      } else {
        m.compose(
          new THREE.Vector3(b.x, y + b.h + 0.35, b.z),
          q.identity(),
          new THREE.Vector3(b.w * 2.16, 0.7, b.d * 2.16),
        );
        flatRef.current.setMatrixAt(fi++, m);
        flatRef.current.setColorAt(fi - 1, col.copy(roofOf(b.roof)));
        // door slab faces +z
        m.compose(
          new THREE.Vector3(b.x, y + 1.05, b.z + b.d + 0.02),
          q.identity(),
          new THREE.Vector3(b.w * 0.5, 2.1, 0.18),
        );
        doorRef.current.setMatrixAt(di++, m);
        doorRef.current.setColorAt(di - 1, col.copy(roofOf(b.roof)));
      }
    });
    flatRef.current.count = fi;
    pyrRef.current.count = pi;
    doorRef.current.count = di;
    [wallRef, flatRef, pyrRef, doorRef].forEach((r) => {
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
    });
  }, [world, B, roofOf]);
  return (
    <group>
      <instancedMesh ref={wallRef} args={[undefined, undefined, Math.max(1, B.length)]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={flatRef} args={[undefined, undefined, Math.max(1, B.length)]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={pyrRef} args={[undefined, undefined, Math.max(1, B.length)]} frustumCulled={false}>
        <coneGeometry args={[0.5, 1, 4]} />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={doorRef} args={[undefined, undefined, Math.max(1, B.length)]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshLambertMaterial />
      </instancedMesh>
    </group>
  );
}

/* ---------------- themed tree pools ---------------- */

/* ---------------- 🌲 trees — one welded model per species ----------------
 * Every tree is ONE merged, vertex-coloured mesh in tree-local space (trunk +
 * branches + crown), instanced with a single matrix: translate · yaw · lean ·
 * scale. The old version placed trunk and crown as separate instances — the
 * lean tilted only the trunk (crowns hovered off its tip), pine tier 2 sat on
 * the needle-thin tip of tier 1 and oak canopies started above the trunk top,
 * so tops read as floating. Welded, nothing can drift apart.
 * Roots are sunk 0.6 u below the terrain sample so slopes never show a gap. */
type TreeBuild = { geo: THREE.BufferGeometry; stumpH: number };

function paint(g: THREE.BufferGeometry, fn: (x: number, y: number, z: number, ny: number, out: THREE.Color) => void) {
  const ng = g.index ? g.toNonIndexed() : g;
  ng.computeVertexNormals();
  const pos = ng.attributes.position as THREE.BufferAttribute;
  const nrm = ng.attributes.normal as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    fn(pos.getX(i), pos.getY(i), pos.getZ(i), nrm.getY(i), c);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  ng.setAttribute("color", new THREE.BufferAttribute(col, 3));
  ng.deleteAttribute("uv");
  return ng;
}

function buildTree(kind: FoliageKind, pal: SeasonPalette, seed: number): TreeBuild {
  const rnd = mulberry32(seed);
  const snow = !!pal.snow;
  const bark = new THREE.Color(pal.trunk), barkDark = bark.clone().multiplyScalar(0.7);
  const leaf = new THREE.Color(pal.crown), leaf2 = new THREE.Color(pal.crown2);
  const leafDark = leaf.clone().multiplyScalar(0.78);
  const white = new THREE.Color(0xf3f7fc);
  const parts: THREE.BufferGeometry[] = [];
  /** tapered trunk/branch from a to b */
  const limb = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, r0: number, r1: number, seg = 6) => {
    const dir = new THREE.Vector3(bx - ax, by - ay, bz - az);
    const L = dir.length();
    const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1);
    g.translate(0, L / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    g.translate(ax, ay, az);
    parts.push(paint(g, (_x, y, _z, ny, o) => { o.copy(bark).lerp(barkDark, 0.5 + 0.5 * Math.sin(y * 7)); if (snow && ny > 0.6) o.lerp(white, 0.7); }));
  };
  /** root flare: a squat cone hugging the ground */
  const flare = (r: number) => {
    const g = new THREE.ConeGeometry(r, 0.9, 7, 1, true);
    g.translate(0, -0.15, 0);
    parts.push(paint(g, (_x, _y, _z, _n, o) => o.copy(barkDark)));
  };
  /** jagged, droopy cone tier (conifers) */
  const tier = (y0: number, h: number, r: number) => {
    const g = new THREE.ConeGeometry(r, h, 11, 3);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const k = (h / 2 - y) / h; // 0 tip → 1 rim
      if (k > 0.98) { // rim: ragged branch tips that droop
        const f = 0.8 + rnd() * 0.42;
        pos.setX(i, pos.getX(i) * f); pos.setZ(i, pos.getZ(i) * f);
        pos.setY(i, y - rnd() * 0.32 * h);
      } else if (k > 0.3) {
        const f = 0.92 + rnd() * 0.16;
        pos.setX(i, pos.getX(i) * f); pos.setZ(i, pos.getZ(i) * f);
      }
    }
    g.rotateY(rnd() * Math.PI);
    g.translate(0, y0 + h / 2, 0);
    parts.push(paint(g, (_x, y, _z, ny, o) => {
      const k = Math.min(1, Math.max(0, (y - y0) / h)); // 0 rim … 1 tip
      o.copy(leafDark).lerp(leaf, Math.min(1, k * 1.6)).lerp(leaf2, Math.max(0, k - 0.6));
      if (ny < -0.2) o.copy(leafDark).multiplyScalar(0.8); // the shaded underside
      if (snow) {
        // snow loads the upper face of every tier and frosts the branch tips
        // (the drooped rim faces are what you see from above — they carry it too)
        const load = ny > 0.3 ? 0.15 + k * 0.6 + (rnd() < 0.3 ? 0.35 : 0) : 0;
        if (load > 0) o.lerp(white, Math.min(0.9, load));
      }
    }));
  };
  /** lumpy canopy blob (deciduous) */
  const lump = (x: number, y: number, z: number, r: number, base: THREE.Color, base2: THREE.Color) => {
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(r, 1);
    g.deleteAttribute("normal"); g.deleteAttribute("uv");
    g = mergeVerts(g);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const f = 0.82 + rnd() * 0.3;
      pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f * 0.88, pos.getZ(i) * f);
    }
    g.translate(x, y, z);
    parts.push(paint(g, (_x, yy, _z, ny, o) => {
      o.copy(base).multiplyScalar(0.7).lerp(base2, Math.min(1, Math.max(0, (yy - (y - r)) / (2 * r))));
      if (ny < -0.3) o.multiplyScalar(0.75);
      if (snow && ny > 0.45) o.lerp(white, 0.82);
    }));
  };
  let stumpH = 0.55;
  switch (kind) {
    case "pine":
    case "cypress": {
      const slim = kind === "cypress" ? 0.55 : 1;
      flare(0.5);
      limb(0, -0.6, 0, 0, 6.2, 0, 0.3, 0.07, 7);
      const tiers = kind === "cypress" ? 6 : 5;
      for (let k = 0; k < tiers; k++) {
        const f = k / tiers;
        tier(1.05 + k * (5.6 / tiers) * 0.95, (2.5 - f * 1.1) * (kind === "cypress" ? 0.95 : 1), (1.95 - f * 1.45) * slim);
      }
      break;
    }
    case "oak":
    case "sakura": {
      const pink = kind === "sakura";
      const c1 = pink ? new THREE.Color(pal.crown) : leaf, c2 = pink ? new THREE.Color(pal.crown2) : leaf2;
      flare(0.55);
      limb(0, -0.6, 0, 0.1, 3.6, 0, 0.34, 0.2, 7);
      const blobs: [number, number, number, number][] = [];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + rnd() * 0.6;
        const rr = k === 0 ? 0 : 0.95 + rnd() * 0.5;
        blobs.push([Math.cos(a) * rr, 4.0 + rnd() * 1.1 + (k === 0 ? 0.9 : 0), Math.sin(a) * rr, 1.05 + rnd() * 0.45]);
      }
      // branches grow INTO the lumps — the canopy is held up, never floating
      for (const [x, y, z] of blobs.slice(1, 5)) limb(0.08, 2.9, 0, x * 0.8, y - 0.2, z * 0.8, 0.14, 0.06, 5);
      for (const [x, y, z, r] of blobs) lump(x, y, z, r, c1, c2);
      break;
    }
    case "palm": {
      flare(0.42);
      // curved trunk: segments bending progressively
      let x = 0, y = -0.6, a = 0;
      for (let k = 0; k < 6; k++) {
        a += 0.06; const L = 1.05;
        const nx = x + Math.sin(a) * L, ny = y + Math.cos(a) * L;
        limb(x, y, 0, nx, ny, 0, 0.24 - k * 0.02, 0.22 - k * 0.02, 6);
        x = nx; y = ny;
      }
      for (let k = 0; k < 8; k++) { // drooping fronds
        const ang = (k / 8) * Math.PI * 2 + rnd() * 0.3;
        const g = new THREE.ConeGeometry(0.32, 2.6, 4, 1);
        g.scale(1, 1, 0.25);
        g.translate(0, 1.3, 0);
        g.rotateZ(-Math.PI / 2 + 0.55 + rnd() * 0.35);
        g.rotateY(ang);
        g.translate(x, y + 0.1, 0);
        parts.push(paint(g, (_x, _y, _z, ny, o) => { o.copy(leaf).lerp(leaf2, 0.5); if (ny < 0) o.multiplyScalar(0.7); }));
      }
      stumpH = 0.7;
      break;
    }
    case "cactus": {
      const green = (g: THREE.BufferGeometry) => parts.push(paint(g, (_x, _y, _z, ny, o) => { o.copy(leaf).lerp(leafDark, ny < 0 ? 0.5 : 0); if (snow && ny > 0.7) o.lerp(white, 0.8); }));
      const col = (x: number, y0: number, h: number, r: number) => { const g = new THREE.CapsuleGeometry(r, h, 3, 8); g.translate(x, y0 + h / 2 + r, 0); green(g); };
      col(0, -0.6, 3.4, 0.36);
      const arm = (side: number, y: number, h: number) => {
        const g = new THREE.CylinderGeometry(0.2, 0.2, 0.7, 7); g.rotateZ(Math.PI / 2); g.translate(side * 0.55, y, 0); green(g);
        col(side * 0.9, y - 0.2, h, 0.22);
      };
      arm(1, 1.4, 1.1); arm(-1, 2.0, 0.8);
      stumpH = 0;
      break;
    }
    case "bamboo": {
      for (let k = 0; k < 4; k++) {
        const ox = (rnd() - 0.5) * 0.7, oz = (rnd() - 0.5) * 0.7, h = 3.6 + rnd() * 1.6;
        const g = new THREE.CylinderGeometry(0.08, 0.1, h + 0.6, 6, 4);
        g.translate(ox, h / 2 - 0.3, oz);
        parts.push(paint(g, (_x, y, _z, _n, o) => { o.copy(leaf2).lerp(leafDark, (Math.floor(y * 2) % 2) * 0.25); }));
        for (let j = 0; j < 3; j++) {
          const lf = new THREE.ConeGeometry(0.12, 0.9, 3, 1); lf.rotateZ(Math.PI / 2 + 0.4); lf.rotateY(rnd() * 6.28);
          lf.translate(ox, h - 0.6 - j * 0.5, oz);
          parts.push(paint(lf, (_x, _y, _z, _n, o) => o.copy(leaf)));
        }
      }
      stumpH = 0;
      break;
    }
    default: { // dead / bare
      flare(0.45);
      limb(0, -0.6, 0, 0, 3.4, 0, 0.3, 0.1, 6);
      for (let k = 0; k < 5; k++) {
        const a = rnd() * Math.PI * 2, y0 = 1.6 + rnd() * 1.6;
        limb(0, y0, 0, Math.cos(a) * (0.9 + rnd()), y0 + 0.8 + rnd() * 0.8, Math.sin(a) * (0.9 + rnd()), 0.1, 0.03, 4);
      }
    }
  }
  const geo = mergeGeometries(parts.map((g) => { const n = g.clone(); for (const k of Object.keys(n.attributes)) if (k !== "position" && k !== "normal" && k !== "color") n.deleteAttribute(k); return n; }))!;
  geo.computeBoundingSphere();
  return { geo, stumpH };
}
/** weld duplicate vertices (so jittering a lump never cracks it open) */
function mergeVerts(g: THREE.BufferGeometry): THREE.BufferGeometry {
  return BufferGeometryUtils.mergeVertices(g, 1e-4);
}

function SeasonTrees({ world, engine }: { world: SeasonWorld; engine: GameEngine }) {
  const pal = world.def.pal;
  const foliage = world.def.foliage;
  const byPool = useMemo(() => {
    const lists: { i: number; x: number; z: number; s: number }[][] = foliage.map(() => []);
    world.trees.forEach((t, i) => {
      const k = Math.min(t.kind, foliage.length - 1);
      lists[k].push({ i, x: t.x, z: t.z, s: t.s });
    });
    return lists;
  }, [world, foliage]);
  return (
    <group>
      {foliage.map((kind, k) => (
        <TreePool key={k} kind={kind} pal={pal} items={byPool[k]} terrain={world.map.terrain} engine={engine} seed={k * 7919 + 13} />
      ))}
    </group>
  );
}

function TreePool({ kind, pal, items, terrain, engine, seed }: {
  kind: FoliageKind; pal: SeasonPalette; items: { i: number; x: number; z: number; s: number }[];
  terrain: (x: number, z: number) => number; engine: GameEngine; seed: number;
}) {
  // two variants per species so a forest isn't a clone army
  const builds = useMemo(() => [buildTree(kind, pal, seed), buildTree(kind, pal, seed + 101)], [kind, pal, seed]);
  const refs = [useRef<THREE.InstancedMesh>(null!), useRef<THREE.InstancedMesh>(null!)];
  const stump = useRef<THREE.InstancedMesh>(null!);
  const ver = useRef(-1);
  const N = Math.max(1, items.length);
  const mat = useMemo(() => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), []);
  const pose = useMemo(() => items.map((t) => {
    const r = mulberry32(Math.floor(t.x * 73.1 + t.z * 19.7) | 0);
    const lean = kind === "palm" ? 0.12 : 0.035;
    return {
      v: r() < 0.5 ? 0 : 1,
      yaw: r() * Math.PI * 2,
      leanX: (r() - 0.5) * 2 * lean, leanZ: (r() - 0.5) * 2 * lean,
      tint: 0.86 + r() * 0.22,
      hue: (r() - 0.5) * 0.03,
    };
  }), [items, kind]);
  const apply = () => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const pos = new THREE.Vector3(), scl = new THREE.Vector3();
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    const col = new THREE.Color();
    const counts = [0, 0];
    let sk = 0;
    items.forEach((t, j) => {
      const P = pose[j];
      const felled = engine.felled.has(t.i);
      const y = terrain(t.x, t.z);
      e.set(P.leanX, P.yaw, P.leanZ, "YXZ"); q.setFromEuler(e);
      pos.set(t.x, y, t.z);
      const sc = t.s * (kind === "pine" ? 0.95 : kind === "cypress" ? 0.9 : 1);
      scl.set(sc, sc, sc);
      m.compose(pos, q, scl);
      const mesh = refs[P.v].current;
      const slot = counts[P.v]++;
      mesh.setMatrixAt(slot, felled ? zero : m);
      col.setRGB(1, 1, 1).offsetHSL(P.hue, 0, 0).multiplyScalar(P.tint);
      mesh.setColorAt(slot, col);
      if (felled && builds[0].stumpH > 0) {
        // 🪓 felled → a sawn stump stays behind
        m.compose(pos.set(t.x, y + builds[0].stumpH * 0.5 * sc - 0.3, t.z), q.identity(), scl.set(0.55 * sc, builds[0].stumpH * sc + 0.3, 0.55 * sc));
        stump.current.setMatrixAt(sk++, m);
      }
    });
    refs.forEach((r, k) => {
      r.current.count = counts[k];
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
    });
    stump.current.count = sk;
    stump.current.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => { apply(); ver.current = engine.fellVersion; }, [items, pose, builds, terrain, engine]);
  useFrame(() => {
    if (engine.fellVersion === ver.current) return;
    ver.current = engine.fellVersion;
    apply();
  });
  return (
    <group>
      {builds.map((b, k) => (
        <instancedMesh key={k} ref={refs[k]} args={[b.geo, mat, N]} frustumCulled={false} castShadow={false} />
      ))}
      <instancedMesh ref={stump} args={[undefined, undefined, N]} frustumCulled={false}>
        <cylinderGeometry args={[0.32, 0.42, 1, 8]} />
        <meshLambertMaterial color={pal.trunk} />
      </instancedMesh>
    </group>
  );
}

/* ---------------- rocks, lamps, fields, flowers, camps, ponds, signs ---------------- */

function SeasonRocks({ world, engine }: { world: SeasonWorld; engine: GameEngine }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const ver = useRef(-1);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    world.rocks.forEach((rk, i) => {
      const y = world.map.terrain(rk.x, rk.z);
      e.set(0, rk.s * 2.4, 0); q.setFromEuler(e);
      m.compose(new THREE.Vector3(rk.x, y + 0.5 * rk.s, rk.z), q, new THREE.Vector3(1.45 * rk.s, 1.1 * rk.s, 1.35 * rk.s));
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ver.current = engine.fellVersion;
  }, [world, engine]);
  useFrame(() => {
    if (engine.fellVersion === ver.current) return;
    ver.current = engine.fellVersion;
    const m = new THREE.Matrix4();
    world.rocks.forEach((rk, i) => {
      const broken = (engine as unknown as { brokenRocks?: Set<number> }).brokenRocks?.has(i);
      const s = broken ? 0 : 1;
      const y = world.map.terrain(rk.x, rk.z);
      m.makeScale(s, s, s);
      m.setPosition(rk.x, y + 0.5 * rk.s, rk.z);
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, world.rocks.length)]} frustumCulled={false}>
      <dodecahedronGeometry args={[0.75, 0]} />
      <meshLambertMaterial color="#8a8a86" />
    </instancedMesh>
  );
}

/* ---------------- 🎄 the village lights up after dark ----------------
 * The kit's hung dressing (icicle runs, string lights, window candles),
 * garland lamp posts and lit yard pieces carry warm additive glows that
 * fade in with nightfall — the editor's night preset look, where the whole
 * village twinkles under the moon. Fog stays ON: the night fog colour is
 * near-black, so additive glows fade into darkness with distance for free. */
function SeasonDressingGlows({ world, clockRef }: { world: SeasonWorld; clockRef: React.MutableRefObject<number> }) {
  const LIT = /icicle|string light|candle|lamp|wreath|reindeer|inflatable|stocking/i;
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,214,150,0.95)");
    grad.addColorStop(0.4, "rgba(255,190,110,0.38)");
    grad.addColorStop(1, "rgba(255,170,80,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  const spots = useMemo(() => {
    const out: { x: number; y: number; z: number; s: number; ph: number }[] = [];
    for (const g of world.glb) {
      if (!LIT.test(g.name)) continue;
      out.push({ x: g.x, y: g.h + (g.dy ?? 0) + 0.45, z: g.z, s: /lamp/i.test(g.name) ? 2.6 : 1.8, ph: (g.x * 7.3 + g.z * 3.1) % (Math.PI * 2) });
      if (out.length >= 140) break;
    }
    return out;
  }, [world]);
  const sprs = useRef<THREE.Sprite[]>([]);
  useFrame((state) => {
    const n = nightFactor(clockRef.current);
    // day: all glows hidden (zero draw cost) — night: only the ones near the
    // camera render; a distant glow is sub-pixel anyway, and keeping the
    // concurrent additive quads low keeps software-GL fill rate sane
    const cam = state.camera.position;
    const t = state.clock.elapsedTime;
    sprs.current.forEach((s, i) => {
      if (!s) return;
      const sp = spots[i];
      const near = n > 0.02 && Math.abs(sp.x - cam.x) + Math.abs(sp.z - cam.z) < 90;
      s.visible = near;
      if (!near) return;
      const tw = 0.78 + 0.22 * Math.sin(t * (1.1 + (i % 5) * 0.23) + sp.ph);
      (s.material as THREE.SpriteMaterial).opacity = n * 0.8 * tw;
    });
  });
  return (
    <group>
      {spots.map((s, i) => (
        <sprite
          key={i} ref={(o) => { if (o) sprs.current[i] = o; }}
          position={[s.x, s.y, s.z]} scale={[s.s, s.s, 1]}
          visible={false} renderOrder={4}
        >
          <spriteMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} />
        </sprite>
      ))}
    </group>
  );
}

function SeasonLamps({ world, clockRef }: { world: SeasonWorld; clockRef: React.MutableRefObject<number> }) {
  const pal = world.def.pal;
  const headMat = useRef<THREE.MeshBasicMaterial>(null!);
  const glowMat = useRef<THREE.SpriteMaterial>(null!);
  const N = Math.max(1, world.lamps.length);
  const pole = useRef<THREE.InstancedMesh>(null!);
  const head = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    world.lamps.forEach((l, i) => {
      const y = world.map.terrain(l.x, l.z);
      m.compose(new THREE.Vector3(l.x, y + 2.3, l.z), new THREE.Quaternion(), new THREE.Vector3(0.16, 4.6, 0.16));
      pole.current.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(l.x, y + 4.85, l.z), new THREE.Quaternion(), new THREE.Vector3(0.55, 0.42, 0.55));
      head.current.setMatrixAt(i, m);
    });
    pole.current.instanceMatrix.needsUpdate = true;
    head.current.instanceMatrix.needsUpdate = true;
  }, [world]);
  useFrame(() => {
    const n = nightFactor(clockRef.current);
    const on = n > 0.35;
    headMat.current.color.set(on ? pal.accent : 0x555555);
    if (glowMat.current) glowMat.current.opacity = on ? 0.5 : 0;
  });
  return (
    <group>
      <instancedMesh ref={pole} args={[undefined, undefined, N]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshLambertMaterial color="#3c3c40" />
      </instancedMesh>
      <instancedMesh ref={head} args={[undefined, undefined, N]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial ref={headMat} color={pal.accent} />
      </instancedMesh>
    </group>
  );
}

function SeasonFields({ world }: { world: SeasonWorld }) {
  const pal = world.def.pal;
  const CROPS = [pal.crown, pal.crown2, pal.plaza, pal.dirt];
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const col = new THREE.Color();
    world.fields.forEach((f, i) => {
      const y = world.map.terrain(f.x, f.z);
      q.setFromAxisAngle(up, f.rot);
      m.compose(new THREE.Vector3(f.x, y + 0.16, f.z), q, new THREE.Vector3(f.w, 0.3, f.d));
      ref.current.setMatrixAt(i, m);
      ref.current.setColorAt(i, col.set(CROPS[f.crop % CROPS.length]));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [world, pal]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, world.fields.length)]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}

function SeasonFlowers({ world }: { world: SeasonWorld }) {
  const COLORS = [0xf0d858, 0xe86a8a, 0xe8e8f0];
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    world.flowers.forEach((f, i) => {
      const y = world.map.terrain(f.x, f.z);
      m.compose(new THREE.Vector3(f.x, y + 0.14, f.z), new THREE.Quaternion(), new THREE.Vector3(0.34 * f.s, 0.22 * f.s, 0.34 * f.s));
      ref.current.setMatrixAt(i, m);
      ref.current.setColorAt(i, col.set(COLORS[f.c % COLORS.length]));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [world]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, world.flowers.length)]} frustumCulled={false}>
      <sphereGeometry args={[0.5, 5, 4]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}

function SeasonCamps({ world, clockRef }: { world: SeasonWorld; clockRef: React.MutableRefObject<number> }) {
  const pal = world.def.pal;
  const fire = useRef<THREE.Group>(null!);
  useFrame(() => {
    const n = nightFactor(clockRef.current);
    const flick = n > 0.3 ? 0.85 + Math.sin(performance.now() * 0.02) * 0.12 : 0.12;
    fire.current?.children.forEach((c) => {
      const mesh = c as THREE.Mesh;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      if (mat?.opacity !== undefined) mat.opacity = flick;
    });
  });
  return (
    <group>
      {world.camps.map((cp, i) => {
        const y = world.map.terrain(cp.x, cp.z);
        return (
          <group key={i}>
            <mesh position={[cp.x, y + 0.2, cp.z]}>
              <cylinderGeometry args={[0.95, 1.1, 0.4, 8]} />
              <meshLambertMaterial color="#5c5c58" />
            </mesh>
            <mesh position={[cp.x, y + 0.55, cp.z]}>
              <sphereGeometry args={[0.42, 6, 5]} />
              <meshBasicMaterial color={pal.accent} transparent opacity={0.85} />
            </mesh>
            {cp.tents.map((t, k) => {
              const ty = world.map.terrain(cp.x + t.dx, cp.z + t.dz);
              return (
                <mesh key={k} position={[cp.x + t.dx, ty + 0.95 * t.s, cp.z + t.dz]} rotation-y={t.rot}>
                  <coneGeometry args={[1.55 * t.s, 1.9 * t.s, 5]} />
                  <meshLambertMaterial color={["#c46a3c", "#3c7858", "#7a6a9c"][t.c % 3]} />
                </mesh>
              );
            })}
            {cp.crates.map((cr, k) => {
              const cy = world.map.terrain(cp.x + cr.dx, cp.z + cr.dz);
              return (
                <mesh key={k} position={[cp.x + cr.dx, cy + 0.45, cp.z + cr.dz]} rotation-y={cr.rot}>
                  <boxGeometry args={[0.9, 0.9, 0.9]} />
                  <meshLambertMaterial color="#8a6a3c" />
                </mesh>
              );
            })}
            {cp.pole && (
              <mesh position={[cp.x + cp.pole.dx, y + 2.2, cp.z + cp.pole.dz]}>
                <cylinderGeometry args={[0.08, 0.08, 4.4, 5]} />
                <meshLambertMaterial color="#3c3c40" />
              </mesh>
            )}
          </group>
        );
      })}
      <group ref={fire} />
    </group>
  );
}

function SeasonPonds({ world }: { world: SeasonWorld }) {
  const pal = world.def.pal;
  return (
    <group>
      {world.ponds.map((pd, i) => {
        const y = world.map.terrain(pd.x, pd.z);
        return (
          <mesh key={i} position={[pd.x, y + 0.12, pd.z]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[pd.r, 26]} />
            <meshLambertMaterial color={pal.water} transparent opacity={0.92} />
          </mesh>
        );
      })}
    </group>
  );
}

function SeasonSigns({ world }: { world: SeasonWorld }) {
  const pal = world.def.pal;
  return (
    <group>
      {world.signs.map((s, i) => {
        const y = world.map.terrain(s.x, s.z);
        return (
          <group key={i} position={[s.x, y, s.z]} rotation-y={s.rot}>
            <mesh position={[0, 1.1, 0]}>
              <cylinderGeometry args={[0.09, 0.09, 2.2, 5]} />
              <meshLambertMaterial color="#4a3c2c" />
            </mesh>
            <mesh position={[0, 2.3, 0]}>
              <boxGeometry args={[1.7, 0.7, 0.12]} />
              <meshLambertMaterial color={pal.accent} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* ---------------- 🚗 the season fleet (polyfork Retro Cars Kit) ----------------
 * Parked cars from world.cars, the cruising ring traffic, the car YOU drive,
 * bot-driven rides and mirrored remote cars — every body drawn from the kit's
 * parametric models (real-world scale, +Z nose, named wheel/steer parts we
 * spin every frame). Beams share one additive material so after-dark headlights
 * cost nothing extra. */

interface SeasonCarRig {
  src: "park" | "traffic";
  i: number;
  t: number;
  obj: THREE.Group;
  wheels: THREE.Object3D[];
  steer: THREE.Object3D[];
  beams: THREE.Object3D[]; // soft beams + lens glows (see headlights.ts)
  spin: number;
  lastX: number;
  lastZ: number;
  y: number;
}

function SeasonCars({ world, engine, clockRef }: { world: SeasonWorld; engine: GameEngine; clockRef: React.MutableRefObject<number> }) {
  const terrain = world.map.terrain;
  const rigs = useMemo<SeasonCarRig[]>(() => {
    const out: SeasonCarRig[] = [];
    const build = (src: "park" | "traffic", i: number, t: number, c: number, x: number, z: number) => {
      const r = makeKitCar(t, c);
      if (!r) return;
      // 🔆 soft beams + glowing headlamp / tail-lamp lenses — parked cars keep them off (engine off),
      // driven / traffic rides light them after dark
      const beams = makeCarLamps(r.obj);
      out.push({ src, i, t, obj: r.obj, wheels: r.wheels, steer: r.steer, beams, spin: 0, lastX: x, lastZ: z, y: terrain(x, z) + 0.05 });
    };
    world.cars.forEach((c, i) => { if (isKitType(c.t)) build("park", i, c.t, c.c, c.x, c.z); });
    engine.traffic.forEach((t, i) => { if (isKitType(t.t)) build("traffic", i, t.t, t.c, t.x, t.z); });
    return out;
  }, [world, engine]);

  useFrame(({ camera }, dtRaw) => {
    const dt = Math.min(0.05, Math.max(0.001, dtRaw));
    const d = engine.drive;
    const nf = nightFactor(clockRef.current);
    setHeadlightNight(nf);
    for (const k of rigs) {
      let x: number, z: number, rot: number, steerA = 0, lit = false, driven = false;
      if (k.src === "park") {
        const c = world.cars[k.i];
        if (!c) continue;
        if (d && d.ci === k.i) {
          x = d.vx; z = d.vz; rot = d.vrot; steerA = d.steerVis; driven = true;
          k.spin = -d.spin;
          lit = nf > 0.14 && (d.lights ?? true);
        } else if (engine.botDriven.has(k.i)) {
          x = c.x; z = c.z; rot = c.rot; driven = true;
          k.spin += Math.hypot(c.x - k.lastX, c.z - k.lastZ) / kitWheelR(k.t);
          lit = nf > 0.14;
        } else if (engine.remoteDriven.has(k.i)) {
          const st = engine.remoteDriven.get(k.i)!;
          x = c.x; z = c.z; rot = c.rot; driven = true;
          k.spin += Math.hypot(c.x - k.lastX, c.z - k.lastZ) / kitWheelR(k.t);
          lit = st.lights && nf > 0.14;
        } else {
          x = c.x; z = c.z; rot = c.rot;
        }
      } else {
        const t = engine.traffic[k.i];
        if (!t) continue;
        x = t.x; z = t.z; rot = t.rot;
        k.spin += (t.spCur ?? t.sp) * t.r * dt / kitWheelR(k.t);
        lit = nf > 0.14;
      }
      k.lastX = x; k.lastZ = z;
      // 🏔️ the body rides the season terrain — eased tighter when driven so
      // rolling over the hills never leaves the wheels floating (+0.05 so the
      // tyres kiss the tarmac slab instead of sinking a hair under it)
      const gy = terrain(x, z) + 0.05;
      k.y += (gy - k.y) * Math.min(1, dt * (driven ? 14 : 7));
      k.obj.position.set(x, k.y, z);
      k.obj.rotation.y = rot;
      // 📉 distance cull — the big map's fog eats rides beyond the draw-in line,
      // and 100+ kit cars × ~6 meshes would still rasterise on the software GPU
      const dx = x - camera.position.x, dz = z - camera.position.z;
      const vis = driven || dx * dx + dz * dz < 560 * 560;
      if (k.obj.visible !== vis) k.obj.visible = vis;
      for (const w of k.wheels) w.rotation.x = k.spin;
      for (const s of k.steer) s.rotation.y = steerA;
      if (k.beams[0].visible !== lit) for (const b of k.beams) b.visible = lit;
    }
  });

  return (
    <group>
      {rigs.map((k, i) => <primitive object={k.obj} key={i} />)}
    </group>
  );
}

/* ---------------- 🔦 headlight pools: real light on the road ahead of driven cars ----------------
 * The town map lights the road ahead of a driven car; the season maps only had the additive cones, so
 * driving at night lit nothing. Two always-on spotlights (intensity 0 when idle: toggling `visible`
 * would recompile every material) follow the car YOU drive and one teammate's car. */
function SeasonHeadlightPool({ world, engine, clockRef }: { world: SeasonWorld; engine: GameEngine; clockRef: React.MutableRefObject<number> }) {
  const terrain = world.map.terrain;
  const lights = useMemo(() => Array.from({ length: 2 }, () => {
    const l = new THREE.SpotLight(0xffe6b0, 0, 44, 0.52, 0.75, 1.25);
    l.castShadow = false;
    return { light: l, target: new THREE.Object3D() };
  }), []);
  useEffect(() => {
    lights.forEach((x) => { x.light.target = x.target; });
    (window as unknown as { __vcLights?: unknown }).__vcLights = lights; // debug/test hook (like __vc)
  }, [lights]);
  useFrame(() => {
    const nf = nightFactor(clockRef.current);
    const beam = (i: number, on: boolean, x: number, z: number, rot: number) => {
      const { light, target } = lights[i];
      if (!on) { light.intensity = 0; return; }
      const sn = Math.sin(rot), cs = Math.cos(rot);
      const y = terrain(x, z);
      light.position.set(x + sn * 1.6, y + 1.0, z + cs * 1.6);
      target.position.set(x + sn * 16, terrain(x + sn * 16, z + cs * 16), z + cs * 16);
      light.intensity = 55 * Math.min(1, nf * 1.3);
    };
    const d = engine.drive;
    beam(0, !!d && nf > 0.12 && (d.lights ?? true), d?.vx ?? 0, d?.vz ?? 0, d?.vrot ?? 0);
    let i = 1;
    for (const [ci, st] of engine.remoteDriven) {
      if (i > 1) break;
      const c = world.cars[ci];
      if (!c || !st.lights || nf <= 0.12) continue;
      beam(i, true, c.x, c.z, c.rot);
      i++;
    }
    for (; i <= 1; i++) lights[i].light.intensity = 0;
  });
  return (
    <>
      {lights.map((x, i) => (
        <group key={i}>
          <primitive object={x.light} />
          <primitive object={x.target} />
        </group>
      ))}
    </>
  );
}
/* ---------------- kit GLB pieces ---------------- */

function SeasonGlbs({ world }: { world: SeasonWorld }) {
  const seasonId = world.seasonId;
  const [, bump] = useState(0);
  const mounted = useRef(false);
  // 🧊 LAZY SPAWN — the arena places ~230 kit pieces; cloning them ALL at mount
  // burst-loads the main thread on the 4 GB sandbox. Instead, pieces materialise
  // only when the camera comes within range (checked 3×/s; already-spawned clones
  // stay mounted — the static culler hides them beyond the fog line).
  const [spawned, setSpawned] = useState<Set<number>>(() => new Set());
  const camRef = useRef(new THREE.Vector3());
  useEffect(() => {
    mounted.current = true;
    preloadSeasonModels(seasonId, () => {
      if (mounted.current) bump((v) => v + 1);
    });
    return () => { mounted.current = false; };
  }, [seasonId]);
  useFrame(({ camera }) => {
    camRef.current.copy(camera.position);
    // 🐢 trickle — at most 3 kit pieces materialise per pass (3 passes/s), so
    // approaching a dense POI streams its props over ~a second instead of
    // cloning 40 models inside one frame on the 4 GB sandbox
    const inRange: number[] = [];
    world.glb.forEach((g, i) => {
      if (spawned.has(i)) return;
      const d2 = (g.x - camRef.current.x) ** 2 + (g.z - camRef.current.z) ** 2;
      if (d2 < 460 * 460) inRange.push(i);
    });
    if (inRange.length > 0) {
      const take = inRange.slice(0, 3);
      const next = new Set(spawned);
      take.forEach((i) => next.add(i));
      setSpawned(next);
    }
  });
  const TARGET_H: Record<string, number> = { building: 7.5, landmark: 11.5, tree: 5.2, prop: 1.9, gate: 6, vehicle: 2.6 };
  // 📐 per-asset metrics — kits that ship measured heights (th) keep their
  // AUTHORED proportions (the 17 m workshop towers over 3 m stalls exactly
  // like the kit composition); other seasons fall back to role defaults
  const METRIC = useMemo(() => {
    const m = new Map<string, SeasonAssetDef>();
    for (const a of SEASON_ASSETS[seasonId] ?? []) m.set(a.file, a);
    return m;
  }, [seasonId]);
  return (
    <group>
      {world.glb.map((g, i) => {
        if (!spawned.has(i)) return null;
        const size = seasonModelSize(seasonId, g.file);
        const ready = size.y > 1.01;
        const th = METRIC.get(g.file)?.th ?? TARGET_H[g.role] ?? 1.9;
        const scale = ready ? th / Math.max(1, size.y) : 0.001;
        const obj = ready ? spawnSeasonModel(seasonId, g.file) : null;
        if (!obj) return null;
        enableGlbCulling(obj);
        return (
          <primitive key={i} object={obj} position={[g.x, g.h + (g.dy ?? 0), g.z]} rotation-y={g.rot} scale={scale} />
        );
      })}
    </group>
  );
}

/* ---------------- rim mountains + boundary ---------------- */

function SeasonRim({ world }: { world: SeasonWorld }) {
  const pal = world.def.pal;
  // 🏔️ one merged ridged range from the shared mountainShapes builder — fluted
  // concave slopes, asymmetric flanks, off-centre twin summits and per-face
  // rock/snow colouring — instead of the old 6-sided cone spikes. Deterministic
  // per season id, so every client regrows the identical skyline.
  const geo = useMemo(() => {
    const R = world.map.wallR;
    const seed = (0x51ea50 ^ [...world.seasonId].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) ^ 0x51515;
    const r = mulberry32(seed);
    // skyline scale — the tight S1 arena reads its range BIG; big maps cap a
    // little above the old cone fence (their fog hides anything taller anyway)
    const HS = Math.min(1.35, Math.max(0.9, R / 1000));
    // major summits — heights cluster by sector so some directions are huge
    // snowy massifs and others low shoulders, never a uniform spike fence.
    // S1 keeps every summit under the dropship's 160 u cruise altitude
    // (worst case: 0.91 apex fraction × 168 h ≈ 153 + jitter — 7 u of air).
    // WIDE bases make each major read as a massif, not an isoceles triangle.
    const majors: Peak[] = Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2 + range(r, -0.06, 0.06);
      const cl = 0.5 + 0.5 * Math.sin(2 * a + 1.7) * Math.sin(3 * a + 0.6); // 0..1
      const h = (78 + cl * 80 + range(r, -8, 8)) * HS;
      const d = R + 95 + cl * 55 + range(r, -20, 20);
      const w = (110 + cl * 90 + range(r, -20, 20)) * Math.max(1, HS * 0.8);
      return {
        x: Math.cos(a) * d, z: Math.sin(a) * d, h, w,
        rot: range(r, 0, Math.PI * 2),
        sx: range(r, 0.78, 1.22), sz: range(r, 0.78, 1.22),
        ci: i % ROCK_COLS.length, tint: range(r, -0.045, 0.055),
        // winter grips snow from mid-slope (steep crags stay rocky); the rest
        // only dust the tops
        snow: pal.snow ? range(r, 0.26, 0.44) : h > 150 ? range(r, 0.55, 0.68) : range(r, 0.72, 0.9),
        seed: 11 + i * 3.17,
        k: range(r, 1.25, 1.85),
        skew: range(r, 0.14, 0.3),
        amp: [range(r, 0.18, 0.34), range(r, 0.1, 0.19), range(r, 0.05, 0.12)],
        ph: [range(r, 0, 6.28), range(r, 0, 6.28), range(r, 0, 6.28), range(r, 0, 6.28), range(r, 0, 6.28)],
        jit: range(r, 0.18, 0.32),
        topT: range(r, 0.6, 0.85),
        green: false,
      };
    });
    // shoulder peaks — hug the majors so the ring fuses into a CONNECTED
    // range (isolated cones is exactly the triangle look we killed)
    const shoulders: Peak[] = [];
    majors.forEach((m, i) => {
      const nSh = r() < 0.5 ? 3 : r() < 0.85 ? 2 : 1;
      for (let k = 0; k < nSh; k++) {
        const a = Math.atan2(m.z, m.x) + (k === 0 ? 1 : -1) * range(r, 0.012, 0.042);
        const d = Math.hypot(m.x, m.z) + range(r, -34, 42);
        const h = m.h * range(r, 0.5, 0.82);
        shoulders.push({
          x: Math.cos(a) * d, z: Math.sin(a) * d, h,
          w: m.w * range(r, 0.66, 1.0),
          rot: range(r, 0, Math.PI * 2),
          sx: range(r, 0.85, 1.18), sz: range(r, 0.85, 1.18),
          ci: (i + k + 1) % ROCK_COLS.length, tint: range(r, -0.04, 0.05),
          snow: pal.snow ? range(r, 0.3, 0.5) : h > 90 ? range(r, 0.62, 0.76) : range(r, 0.8, 0.95),
          seed: 71 + i * 7.7 + k * 2.9,
          k: range(r, 1.2, 1.7),
          skew: range(r, 0.1, 0.24),
          amp: [range(r, 0.15, 0.28), range(r, 0.09, 0.17), range(r, 0.04, 0.11)],
          ph: [range(r, 0, 6.28), range(r, 0, 6.28), range(r, 0, 6.28), range(r, 0, 6.28), range(r, 0, 6.28)],
          jit: range(r, 0.15, 0.26),
          topT: range(r, 0.62, 0.88),
          green: false,
        });
      }
    });
    // snow-dusted foothills — a DENSE overlapping band hugging the wall, so
    // the skyline never falls to nothing between massifs (always outside the
    // playable ring)
    const hills: Peak[] = Array.from({ length: 64 }, (_, i) => {
      const a = (i / 64) * Math.PI * 2 + range(r, -0.03, 0.03), d = R + range(r, 30, 95);
      return {
        x: Math.cos(a) * d, z: Math.sin(a) * d,
        h: range(r, 34, 58) * HS, w: range(r, 60, 100) * Math.max(1, HS * 0.7),
        rot: range(r, 0, Math.PI * 2),
        sx: range(r, 0.85, 1.2), sz: range(r, 0.85, 1.2),
        ci: i % HILL_COLS.length, tint: range(r, -0.05, 0.06),
        snow: pal.snow ? range(r, 0.45, 0.75) : 2,
        seed: 211 + i * 5.3,
        k: range(r, 0.5, 0.62),
        skew: range(r, 0.08, 0.18),
        amp: [range(r, 0.12, 0.22), range(r, 0.08, 0.16), range(r, 0.05, 0.1)],
        ph: [range(r, 0, 6.28), range(r, 0, 6.28), range(r, 0, 6.28), range(r, 0, 6.28), range(r, 0, 6.28)],
        jit: range(r, 0.16, 0.24),
        topT: range(r, 0.82, 0.92),
        green: !pal.snow,
      };
    });
    const peaks = [...majors, ...shoulders, ...hills];
    // base rings stay beyond the wall — the boundary clamps the player long
    // before the first slope
    clearPeaks(peaks, R + 34);
    return buildMountainGeometry(peaks, { snow: pal.snow });
  }, [world, pal.snow]);

  const mat = useMemo(() => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), []);
  return (
    <group>
      <mesh geometry={geo} material={mat} frustumCulled={false} />
      {/* the hard boundary band — matches the wall clamp at wallR */}
      <mesh position={[0, 6, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[world.map.wallR - 3, world.map.wallR + 4, 96, 1]} />
        <meshBasicMaterial color={pal.dirt} transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ---------------- POI name boards (billboards above plazas) ---------------- */

function SeasonPoiBoards({ world }: { world: SeasonWorld }) {
  const pal = world.def.pal;
  return (
    <group>
      {world.pois.map((p, i) => {
        const y = world.map.terrain(p.x, p.z);
        return (
          <mesh key={i} position={[p.x, y + 7.5, p.z]}>
            <sphereGeometry args={[0.3, 6, 5]} />
            <meshBasicMaterial color={pal.accent} />
          </mesh>
        );
      })}
    </group>
  );
}

/* ---------------- culler + root ---------------- */

function SeasonStaticCuller({ staticRef }: { staticRef: React.RefObject<THREE.Group | null> }) {
  useEffect(() => {
    registerCullRoot(staticRef.current, false, 2.6);
    return () => resetCullRoots();
  }, [staticRef]);
  useFrame((s, dtRaw) => {
    tickStaticCull(s.camera, Math.min(0.1, dtRaw));
  });
  return null;
}

export function SeasonWorldView({ clockRef, engine }: { clockRef: React.MutableRefObject<number>; engine: GameEngine }) {
  const world = engine.world as SeasonWorld;
  const staticRoot = useRef<THREE.Group>(null);
  const __scene = useThree((s) => s.scene);
  useEffect(() => {
    (window as unknown as { __scene?: THREE.Scene }).__scene = __scene;
    return () => { (window as unknown as { __scene?: THREE.Scene }).__scene = undefined; };
  }, [__scene]);
  return (
    <>
      <SeasonEnv clockRef={clockRef} pal={world.def.pal} />
      <SeasonGround world={world} />
      <SeasonRoads world={world} />
      <SeasonRim world={world} />
      <group ref={staticRoot}>
        <SeasonBuildings world={world} />
        <SeasonTrees world={world} engine={engine} />
        <SeasonGlbs world={world} />
        <SeasonRocks world={world} engine={engine} />
        <SeasonLamps world={world} clockRef={clockRef} />
        <SeasonDressingGlows world={world} clockRef={clockRef} />
        <SeasonFields world={world} />
        <SeasonFlowers world={world} />
        <SeasonCamps world={world} clockRef={clockRef} />
        <SeasonPonds world={world} />
        <SeasonSigns world={world} />
        <SeasonPoiBoards world={world} />
      </group>
      {/* 🚗 the fleet moves — parked rows, ring traffic, YOUR ride, bot & remote
          drivers. Outside the static cull root: the culler hides whole groups,
          which would fight a driven car that's always in view. */}
      <SeasonCars world={world} engine={engine} clockRef={clockRef} />
      <PoliceStations stations={engine.stations} terrain={world.map.terrain} />
      <PoliceVans engine={engine} terrain={world.map.terrain} />
      <GlbFleet engine={engine} terrain={world.map.terrain} clockRef={clockRef} />
      <SeasonHeadlightPool world={world} engine={engine} clockRef={clockRef} />
      <SeasonStaticCuller staticRef={staticRoot} />
    </>
  );
}
