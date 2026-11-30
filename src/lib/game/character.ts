import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { AGE_STATS, ITEMS, POLICE_UNIFORM, policeOutfitOf, type Appearance } from "./constants";
import { loadGlbTemplate, makeGlbInstance, crossToGlb, setGlbLocomotion, glbApplyBone, glbHipsTo, glbOvEase, tintGlbZombie, POLICE_CHAR, type GlbInstance } from "./glbCharacters";
import { CLIPS, PUNCH_CYCLE, SWORD_CYCLE, glbActUpdate, glbActLegDamp, glbActName, glbWantAct, glbStopAct, glbWarmClip, glbEdge, glbCycleNext, glbEnsureClips, glbClipReady } from "./clipLibrary";
import { isWeaponKind, loadWeaponTemplate, makeWeaponInstance, weaponReady, WEAPON_FILES } from "./weapons";

/* ------------------------------------------------------------------ */
/* Shared caches + merged-geometry "buckets"                           */
/*                                                                     */
/* Every character is assembled from primitives, but all static parts  */
/* of an animated group are BAKED into a single merged geometry with   */
/* vertex colours — one draw call per group instead of 15+.            */
/* ------------------------------------------------------------------ */
const geoCache = new Map<string, THREE.BufferGeometry>();

function G<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key);
  if (!g) geoCache.set(key, (g = make()));
  return g as T;
}

/* --- cel-shaded gradient map (4 soft steps) shared by all toon mats --- */
let gradientMap: THREE.DataTexture | null = null;
function getGradient(): THREE.DataTexture {
  if (!gradientMap) {
    const steps = new Uint8Array([110, 160, 210, 255]);
    gradientMap = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
    gradientMap.minFilter = THREE.NearestFilter;
    gradientMap.magFilter = THREE.NearestFilter;
    gradientMap.generateMipmaps = false;
    gradientMap.needsUpdate = true;
  }
  return gradientMap;
}

let TOON_VC: THREE.MeshToonMaterial | null = null;
let BASIC_VC: THREE.MeshBasicMaterial | null = null;
function toonVC(): THREE.MeshToonMaterial {
  if (!TOON_VC) TOON_VC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: getGradient() });
  return TOON_VC;
}
function basicVC(): THREE.MeshBasicMaterial {
  if (!BASIC_VC) BASIC_VC = new THREE.MeshBasicMaterial({ vertexColors: true });
  return BASIC_VC;
}

const sphere = (r: number, w = 12, h = 10, ps = 0, pl = Math.PI * 2, ts = 0, tl = Math.PI) =>
  G(`s${r},${w},${h},${ps},${pl},${ts},${tl}`, () => new THREE.SphereGeometry(r, w, h, ps, pl, ts, tl));
const capsule = (r: number, len: number) => G(`c${r},${len}`, () => new THREE.CapsuleGeometry(r, len, 4, 10));
const box = (w: number, h: number, d: number) => G(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const cyl = (rt: number, rb: number, h: number, seg = 10) => G(`y${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
const cone = (r: number, h: number, seg = 8) => G(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg));
const torus = (r: number, t: number, arc = Math.PI) => G(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 6, 14, arc));

const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();

/** Collects primitives and merges them into one vertex-coloured mesh. */
class Bucket {
  parts: THREE.BufferGeometry[] = [];
  add(
    geo: THREE.BufferGeometry, color: string, unlit: boolean,
    x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1,
  ) {
    const g = geo.clone();
    _m4.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    g.applyMatrix4(_m4);
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv" && k !== "color") g.deleteAttribute(k);
    this.parts.push(g);
  }
  mesh(kind: "toon" | "basic"): THREE.Mesh | null {
    if (!this.parts.length) return null;
    const merged = mergeGeometries(this.parts, false);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    if (!merged) return null;
    merged.clearGroups();
    const mesh = new THREE.Mesh(merged, kind === "toon" ? toonVC() : basicVC());
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    return mesh;
  }
}

/* face palette (shared across characters — used with vertex colours) */
const EYE_B = "#1c1410";
const IRIS = "#4a2c14";
const GLINT = "#ffffff";
const SMILE = "#5a2418";
const TONGUE = "#ff7d92";
const GOLD = "#ffd447";

/** Darkened hex variant for cuffs/collars so outfits read layered. */
const shade = (hex: string, f: number) => `#${new THREE.Color(hex).multiplyScalar(f).getHexString()}`;
/** Soft blend toward another colour — hair shine, tinted brows… */
const mix = (hex: string, to: string, t: number) => `#${new THREE.Color(hex).lerp(new THREE.Color(to), t).getHexString()}`;
const LASH = "#241a12";

/** 🌟 hair shine lift — lightening jet-black hair toward white the same amount
 *  as blonde turns the highlight into a flat GREY patch that reads like a
 *  bald-spot beret (seen from the front on every dark-haired survivor).
 *  Scale the lift by hair luminance: dark hair gets a subtle warm gleam,
 *  light hair keeps the full anime shine. */
const hairShine = (hex: string) => {
  const c = new THREE.Color(hex);
  const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  return mix(hex, "#fff2d6", lum < 0.22 ? 0.13 : lum < 0.45 ? 0.22 : 0.32);
};

/* ------------------------------------------------------------------ */
/* Blob shadow (one shared radial texture)                             */
/* ------------------------------------------------------------------ */
let shadowTex: THREE.CanvasTexture | null = null;
function getShadowTex(): THREE.CanvasTexture {
  if (shadowTex) return shadowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(0,0,0,0.34)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}
export function blobShadow(r = 0.55): THREE.Mesh {
  const m = new THREE.Mesh(
    G("shadowPlane", () => new THREE.PlaneGeometry(1, 1)),
    new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.setScalar(r * 2);
  m.position.y = 0.11;
  return m;
}

/* ------------------------------------------------------------------ */
/* Face — huge glossy eyes, blinking lids, brows, ears, smile.         */
/* Static pieces go into the buckets; only lids/brows stay separate.   */
/* ------------------------------------------------------------------ */
const LID_OPEN = -1.35;
const LID_CLOSED = 0.5;
const lidGeo = () => sphere(0.115, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);

function addFace(
  head: THREE.Group, skin: string, toon: Bucket, unlit: Bucket,
  lids: THREE.Group[], brows: THREE.Group[],
  opts: { droopy?: boolean; scale?: number; freckles?: boolean; girl?: boolean; hairCol?: string },
) {
  const s = opts.scale ?? 1;

  for (const side of [-1, 1]) {
    const ex = side * 0.155 * s;
    // white of the eye + iris + pupil + glints (unlit so they always pop)
    unlit.add(sphere(0.105 * s, 10, 8), "#ffffff", true, ex, 0.03 * s, 0.315 * s, 0, 0, 0, 1, 1.32, 0.5);
    unlit.add(sphere(0.062 * s, 8, 6), IRIS, true, ex, 0.028 * s, 0.36 * s, 0, 0, 0, 1, 1.25, 0.45);
    unlit.add(sphere(0.041 * s, 6, 5), mix(IRIS, "#c88a4a", 0.55), true, ex, 0.026 * s, 0.372 * s, 0, 0, 0, 1, 1.1, 0.42); // warm inner iris — two-tone depth
    unlit.add(sphere(0.031 * s, 6, 5), EYE_B, true, ex, 0.022 * s, 0.393 * s);
    unlit.add(sphere(0.018 * s, 6, 5), GLINT, true, ex + 0.022 * s, 0.062 * s, 0.402 * s);
    unlit.add(sphere(0.009 * s, 5, 4), GLINT, true, ex - 0.024 * s, -0.005 * s, 0.402 * s);

    // 🌸 anime upper lash-line — a slim dark arc tracing the top rim of the eye
    // (outer corner swept up a touch). Defines the gaze so the eyes read at ANY
    // distance, and doubles as closed-eye lashes while the lid blinks over it.
    if (!opts.droopy) {
      const lashArc = torus(0.107 * s, 0.016 * s, Math.PI).clone();
      unlit.add(lashArc, LASH, true, ex, 0.032 * s, 0.375 * s, 0, 0, side * 0.06);
    }

    // 👁️ girls' lashes — three tiny lashes sweep down the outer corner
    if (opts.girl && !opts.droopy)
      for (let l = 0; l < 3; l++)
        unlit.add(sphere((0.017 - l * 0.003) * s, 5, 4), LASH, true,
          ex + side * (0.078 + l * 0.03) * s, (0.118 - l * 0.036) * s, (0.302 - l * 0.014) * s);

    // eyelid — animated dome that blinks
    const lid = new THREE.Group();
    lid.position.set(ex, 0.03 * s, 0.315 * s);
    const dome = new THREE.Mesh(lidGeo(), new THREE.MeshToonMaterial({ color: skin, gradientMap: getGradient() }));
    dome.scale.set(1.02, 1.34, 0.62);
    lid.add(dome);
    lid.rotation.x = opts.droopy ? -0.35 : LID_OPEN;
    head.add(lid);
    lids.push(lid);

    // brow — chunky capsule, sits proud of the hairline; tinted to match the
    // hair so blondes/reds stop wearing near-black brows
    const brow = new THREE.Group();
    brow.position.set(ex, 0.19 * s, 0.385 * s);
    const bGeo = capsule(0.024 * s, 0.09 * s).clone();
    bGeo.rotateZ(Math.PI / 2);
    const bm = new THREE.Mesh(bGeo, new THREE.MeshToonMaterial({ color: opts.droopy ? "#2a3218" : shade(opts.hairCol ?? "#241a12", 0.52), gradientMap: getGradient() }));
    brow.add(bm);
    brow.rotation.z = side * -0.08;
    head.add(brow);
    brows.push(brow);

    // solid blush dot — soft rosy cheeks
    toon.add(sphere(0.055 * s, 8, 6), "#ff9fb2", false, side * 0.25 * s, -0.12 * s, 0.285 * s, 0, 0, 0, 1.5, 0.95, 0.5);
  }

  // button nose
  toon.add(sphere(0.045 * s, 8, 6), skin, false, 0, -0.045 * s, 0.395 * s, 0, 0, 0, 1.1, 0.9, 0.9);

  // kid freckles — three tiny dots per cheek
  if (opts.freckles)
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        unlit.add(sphere(0.011 * s, 5, 4), "#c08552", true, side * (0.2 + (i % 2) * 0.07) * s, (-0.075 - Math.floor(i / 2) * 0.035) * s, 0.315 * s);

  // big open smile — arc + tiny tongue (unlit, always readable)
  const smileGeo = torus(0.095 * s, 0.023 * s, Math.PI).clone();
  smileGeo.rotateX(0.12);
  smileGeo.rotateZ(Math.PI);
  unlit.add(smileGeo, SMILE, true, 0, -0.145 * s, 0.36 * s);
  unlit.add(sphere(0.038 * s, 8, 6), TONGUE, true, 0, -0.175 * s, 0.375 * s, 0, 0, 0, 1.1, 0.55, 0.6);

  // ears
  for (const side of [-1, 1])
    toon.add(sphere(0.085 * s, 8, 6), skin, false, side * 0.385 * s, 0.01 * s, -0.02 * s, 0, 0, 0, 0.42, 0.85, 0.72);
}

/* ------------------------------------------------------------------ */
/* Character builder — chibi toon style, ~13 draw calls each           */
/* ------------------------------------------------------------------ */
export interface CharRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  legs: THREE.Group[];
  arms: THREE.Group[];
  carried: THREE.Group;
  brows: THREE.Group[];
  lids: THREE.Group[];
}

export function buildCharacter(a: Appearance, opts: { police?: boolean; zombie?: boolean; /** contest zombies keep their identity shirt — you recognize WHO turned */ keepShirt?: boolean; mustache?: boolean; shadow?: boolean } = {}): THREE.Group {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const police = !!opts.police, zombie = !!opts.zombie;
  /* ---------- police squad outfit (hero page) ----------
     city = classic peaked cap · traffic = white + hi-viz band · commando = helmet + plate
     army = beret + bandolier · riot = helmet + visor + big pads · detective = hair + glasses */
  const outfit = police ? policeOutfitOf(a.outfit).id : "";
  const isTraffic = outfit === "traffic", isCommando = outfit === "commando";
  const isArmy = outfit === "army", isRiot = outfit === "riot", isDetective = outfit === "detective";
  const shirt = police ? (a.shirt || POLICE_UNIFORM.shirt) : zombie ? (opts.keepShirt ? a.shirt : "#77874f") : a.shirt;
  const pants = police ? (a.pants || POLICE_UNIFORM.pants) : zombie ? "#49513c" : a.pants;
  const skin = zombie ? "#93c06f" : a.skin;
  const hairCol = zombie ? "#3d4d2a" : a.age === "old" ? "#dcdcdc" : a.hair;
  const style = a.hairStyle;

  const bodyToon = new Bucket(), bodyUnlit = new Bucket();
  const headToon = new Bucket(), headUnlit = new Bucket();
  const armB: Bucket[] = [new Bucket(), new Bucket()];
  const legB: Bucket[] = [new Bucket(), new Bucket()];
  const civvie = !police && !zombie;

  /* torso */
  bodyToon.add(capsule(0.28, 0.42), shirt, false, 0, 1.2, 0);
  bodyToon.add(cyl(0.3, 0.31, 0.2, 12), pants, false, 0, 0.84, 0);
  if (police) {
    // duty belt — every squad wears one
    bodyToon.add(cyl(0.315, 0.315, 0.09, 12), shade(pants, 0.72), false, 0, 1.02, 0);
    if (isCommando || isRiot) {
      // tactical vest / plate carrier with chunky shoulder pads
      bodyToon.add(box(0.52, 0.42, 0.5), isRiot ? "#2a313a" : "#14161c", false, 0, 1.22, 0);
      bodyUnlit.add(box(0.16, 0.12, 0.03), isRiot ? "#8fb6c9" : "#3a4150", true, 0, 1.32, 0.27);
      for (const sd of [-1, 1]) bodyToon.add(box(0.24, 0.1, 0.3), isRiot ? "#22272e" : "#101216", false, sd * 0.3, 1.5, 0);
    } else {
      // shiny gold badge + shoulder straps
      bodyUnlit.add(cyl(0.055, 0.055, 0.02), GOLD, true, 0.16, 1.34, 0.26, Math.PI / 2);
      for (const sd of [-1, 1]) bodyToon.add(box(0.16, 0.05, 0.24), shade(pants, 0.9), false, sd * 0.26, 1.5, 0);
      if (isTraffic) {
        // glowing hi-viz band over the white uniform shirt
        bodyToon.add(cyl(0.325, 0.325, 0.08, 12), "#ffd23f", false, 0, 1.14, 0);
        bodyToon.add(cyl(0.329, 0.329, 0.032, 12), "#e8e8e8", false, 0, 1.22, 0);
      } else if (isArmy) {
        // diagonal bandolier across the chest
        bodyToon.add(box(0.09, 0.6, 0.05), "#3a4429", false, 0.05, 1.28, 0.25, 0, 0, -0.45);
      } else if (isDetective) {
        // plainclothes trench coat — lapel collar, coat skirt, buttons
        bodyToon.add(cyl(0.292, 0.3, 0.09, 12), shade(shirt, 0.85), false, 0, 1.44, 0);
        bodyToon.add(cyl(0.305, 0.315, 0.24, 12), shade(shirt, 0.92), false, 0, 0.72, 0);
        for (const yy of [1.32, 1.18, 1.04]) bodyUnlit.add(cyl(0.026, 0.026, 0.02), "#3a3128", true, 0, yy, 0.29, Math.PI / 2);
      }
    }
  } else if (civvie) {
    bodyToon.add(cyl(0.292, 0.3, 0.07, 12), "#ffffff", false, 0, 1.28, 0);
    // raised crew-neck collar
    bodyToon.add(cyl(0.265, 0.3, 0.085, 12), "#ffffff", false, 0, 1.505, 0);
    // shirt buttons
    bodyUnlit.add(cyl(0.028, 0.028, 0.022), "#4a3520", true, 0, 1.36, 0.283, Math.PI / 2);
    bodyUnlit.add(cyl(0.028, 0.028, 0.022), "#4a3520", true, 0, 1.15, 0.286, Math.PI / 2);
    // belt + gold buckle
    bodyToon.add(cyl(0.305, 0.315, 0.09, 12), "#3a2c1e", false, 0, 0.95, 0);
    bodyUnlit.add(box(0.1, 0.075, 0.035), GOLD, true, 0, 0.95, 0.302);
  }
  if (zombie) {
    bodyToon.add(box(0.16, 0.14, 0.02), "#5a6840", false, 0.15, 1.22, 0.27);
    bodyToon.add(box(0.13, 0.1, 0.02), "#5a6840", false, -0.18, 1.05, 0.27);
  }

  /* head */
  const head = new THREE.Group();
  head.position.set(0, 1.84, 0);
  body.add(head);
  headToon.add(sphere(0.4, 16, 13), skin, false, 0, 0, 0, 0, 0, 0, 1, 0.95, 0.94);
  const lids: THREE.Group[] = [], brows: THREE.Group[] = [];
  addFace(head, skin, headToon, headUnlit, lids, brows, { droopy: zombie, scale: 1.05, freckles: civvie && a.age === "kid", girl: !!a.girl, hairCol });

  if (zombie) {
    headUnlit.add(sphere(0.05, 8, 6), TONGUE, true, 0.03, -0.24, 0.37, 0, 0, 0, 0.8, 0.5, 1.3);
    headUnlit.add(box(0.06, 0.05, 0.03), "#f8f4e8", true, -0.07, -0.2, 0.38);
  }
  if (opts.mustache && !zombie) {
    // mustache follows the hair colour (grey for elders) instead of every man
    // wearing the same near-black lip-warmer
    headToon.add(capsule(0.024, 0.1), a.age === "old" ? "#dcdcdc" : shade(hairCol, 0.52), false, 0, -0.1, 0.38, 0, 0, Math.PI / 2);
  }

  /* hair — hidden under the uniform cap, but the detective's hair shows off-duty */
  if (style !== "bald" && (!police || isDetective)) {
    if (style === "mohawk") {
      for (let i = 0; i < 5; i++) {
        const z = 0.26 - i * 0.13;
        headToon.add(cone(0.075, 0.26 - Math.abs(i - 2) * 0.05, 6), hairCol, false, 0, 0.4 - Math.abs(i - 2) * 0.012, z, (2 - i) * 0.14);
      }
      headToon.add(sphere(0.41, 12, 9, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.36), hairCol, false, 0, 0.01, 0);
    } else if (style === "curly") {
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2;
        headToon.add(sphere(i % 2 ? 0.16 : 0.13, 8, 6), hairCol, false, Math.cos(ang) * 0.24, 0.3 + (i % 3) * 0.05, Math.sin(ang) * 0.24 - 0.04);
      }
      headToon.add(sphere(0.17, 8, 6), hairCol, false, 0, 0.42, -0.05);
    } else if (style === "afro") {
      // big rounded cloud with puffy lobes — reads great from any angle
      headToon.add(sphere(0.46, 12, 9), hairCol, false, 0, 0.17, -0.03, 0, 0, 0, 1.12, 0.94, 1.08);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        headToon.add(sphere(i % 2 ? 0.16 : 0.13, 8, 6), hairCol, false,
          Math.cos(ang) * 0.3, 0.24 + (i % 3) * 0.07, Math.sin(ang) * 0.28 - 0.05);
      }
      headToon.add(sphere(0.2, 9, 7), hairCol, false, 0, 0.5, -0.06);
      // crown shine — the puff catches a soft light up top
      headToon.add(sphere(0.26, 10, 6), hairShine(hairCol), false, 0, 0.52, -0.02, 0, 0, 0, 1.4, 0.5, 1.0);
    } else {
      const domeTheta = style === "bowl" ? Math.PI * 0.62 : Math.PI * 0.5;
      headToon.add(sphere(0.425, 14, 10, 0, Math.PI * 2, 0, domeTheta), hairCol, false, 0, 0.045, style === "bowl" ? 0.03 : 0, 0, 0, 0, 1.04, style === "bowl" ? 1.02 : 1.06, 1.04);
      // nape skirt — hair wraps the BACK of the head down to the collar (the old
      // dome stopped at the equator, leaving every guy bald-backed from behind)
      headToon.add(sphere(0.43, 12, 8, Math.PI * 1.5 - 1.15, 2.3, Math.PI * 0.3, Math.PI * 0.42), hairCol, false, 0, 0.02, -0.01, 0, 0, 0, 1.02, 1.0, 1.02);
      // crown shine — a lighter patch catches the light, anime-style
      // (lift scales with hair colour — see hairShine: no grey beret on black hair)
      headToon.add(sphere(0.24, 10, 6), hairShine(hairCol), false, 0, 0.375, 0.06, 0, 0, 0, 1.34, 0.44, 1.0);
      if (style === "spiky") {
        for (let i = 0; i < 6; i++) {
          const ang = i * 1.35;
          headToon.add(cone(0.085, 0.24, 6), hairCol, false, Math.cos(ang) * 0.19, 0.4, Math.sin(ang) * 0.19 - 0.04, Math.sin(i * 1.3) * 0.35, 0, Math.cos(i * 1.7) * 0.35);
        }
      }
      if (style === "bowl") {
        for (let i = -2; i <= 2; i++)
          headToon.add(sphere(0.062, 7, 5), hairCol, false, i * 0.105, 0.21, 0.37);
      }
      if (style === "ponytail") {
        headToon.add(sphere(0.11, 8, 6), hairCol, false, 0, 0.05, -0.42);
        headToon.add(sphere(0.085, 8, 6), hairCol, false, 0, -0.16, -0.46);
        headToon.add(sphere(0.06, 8, 6), hairCol, false, 0, -0.32, -0.42);
        if (a.girl) headUnlit.add(sphere(0.055, 7, 5), "#ff5a7a", true, 0.1, 0.12, -0.4);
      }
      if (style === "twintails") {
        for (const sd of [-1, 1]) {
          headToon.add(sphere(0.1, 8, 6), hairCol, false, sd * 0.47, 0.13, -0.14);
          headToon.add(sphere(0.08, 8, 6), hairCol, false, sd * 0.53, -0.01, -0.16);
          headToon.add(sphere(0.06, 8, 6), hairCol, false, sd * 0.57, -0.13, -0.13);
          headUnlit.add(sphere(0.05, 7, 5), "#ff5a7a", true, sd * 0.38, 0.28, -0.1);
        }
      }
      if (style === "bun") {
        // tidy top-knot with a little bow tie
        headToon.add(sphere(0.155, 9, 7), hairCol, false, 0, 0.5, -0.1);
        headToon.add(sphere(0.09, 8, 6), hairCol, false, 0, 0.4, -0.07);
        headUnlit.add(sphere(0.045, 7, 5), "#ff5a7a", true, 0, 0.4, -0.02);
      }
      // long back-hair for girls — a soft lobe behind the head
      if (a.girl)
        headToon.add(sphere(0.42, 12, 9), hairCol, false, 0, -0.02, -0.07, 0, 0, 0, 1.0, 1.04, 0.98);
    }
  }

  /* headgear — the squad identity lives here */
  if (police && isDetective) {
    // detective works plainclothes: no hat, hair + glasses speak instead
  } else if (police && (isCommando || isRiot)) {
    // combat helmet — deep dome with a rim band, no brim
    headToon.add(sphere(0.44, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.75), a.capColor || "#101216", false, 0, 0.1, 0);
    headToon.add(cyl(0.446, 0.453, 0.07, 14), "#0b0d11", false, 0, 0.08, 0);
    if (isCommando) {
      // night-vision mount stub on the front
      headToon.add(box(0.12, 0.09, 0.06), "#0b0d11", false, 0, 0.32, 0.4);
    } else {
      // riot visor — a curved shield over the eyes
      headUnlit.add(box(0.52, 0.16, 0.05), "#9fc3d8", true, 0, 0.06, 0.4);
    }
  } else if (police && isArmy) {
    // beret — squashed dome tilted over one eye, little stalk on top
    headToon.add(sphere(0.43, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.1), a.capColor || "#3e4f30", false, 0.05, 0.17, -0.02, 0, 0, 0.32, 1.06, 0.6, 1.06);
    headUnlit.add(cyl(0.035, 0.035, 0.05), "#2c3a22", true, 0.1, 0.42, -0.02);
  } else if (police) {
    // classic peaked cap (City Police + Traffic Police) — colour follows the outfit
    const capCol = a.capColor || "#1c2a4e";
    headToon.add(sphere(0.415, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2.35), capCol, false, 0, 0.13, 0);
    headToon.add(cyl(0.2, 0.28, 0.045, 12), isTraffic ? "#333a46" : "#10182e", false, 0, 0.24, 0.32, -0.32);
    headUnlit.add(cyl(0.05, 0.05, 0.025), GOLD, true, 0, 0.4, 0.26, Math.PI / 2);
    headToon.add(cyl(0.418, 0.424, 0.08, 14), shade(capCol, 0.45), false, 0, 0.15, 0);
  } else if (a.cap && !zombie) {
    const capCol = a.capColor || a.shirt;
    headToon.add(sphere(0.415, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2.35), capCol, false, 0, 0.13, 0);
    headToon.add(cyl(0.2, 0.28, 0.045, 12), capCol, false, 0, 0.24, 0.32, -0.32);
    // little white front-panel highlight so custom cap colors pop
    headUnlit.add(sphere(0.05, 7, 5), "#ffffff", true, 0, 0.42, 0.3);
  }

  /* glasses — the detective always wears them; elders get them automatically (unless bald) */
  const wantGlasses = police ? isDetective : !zombie && (a.glasses || (a.age === "old" && style !== "bald"));
  if (wantGlasses) {
    for (const sd of [-1, 1]) {
      headUnlit.add(torus(0.082, 0.014, Math.PI * 2), "#333333", true, sd * 0.155, 0.03, 0.385);
      // faint glass lens so it reads clearly up close
      headToon.add(cyl(0.07, 0.07, 0.012, 10), "#bfe3ff", true, sd * 0.155, 0.03, 0.388, Math.PI / 2);
    }
    headUnlit.add(box(0.1, 0.014, 0.014), "#333333", true, 0, 0.03, 0.385);
  }

  /* arms — sleeve + cuff + mitten hand merged per arm */
  for (const i of [0, 1]) {
    const sd = i === 0 ? -1 : 1;
    armB[i].add(capsule(0.098, 0.3), shirt, false, 0, -0.18, 0);
    armB[i].add(cyl(0.107, 0.107, 0.05, 10), shade(shirt, 0.78), false, 0, -0.36, 0);
    armB[i].add(sphere(0.115, 9, 7), skin, false, 0, -0.45, 0, 0, 0, 0, 1, 0.96, 1);
  }
  const arms: THREE.Group[] = [];
  for (const i of [0, 1]) {
    const sd = i === 0 ? -1 : 1;
    const arm = new THREE.Group();
    arm.position.set(sd * 0.37, 1.44, 0);
    const m = armB[i].mesh("toon");
    if (m) arm.add(m);
    body.add(arm);
    arms.push(arm);
  }

  /* legs — pants + chunky sneaker (colored upper, toe cap, white sole) */
  for (const i of [0, 1]) {
    const sd = i === 0 ? -1 : 1;
    legB[i].add(capsule(0.115, 0.42), pants, false, 0, -0.28, 0);
    legB[i].add(sphere(0.15, 9, 7), zombie ? "#3a3a2a" : a.shoe, false, 0, -0.66, 0.06, 0, 0, 0, 1, 0.72, 1.45);
    legB[i].add(sphere(0.1, 8, 6), "#f8f4e8", false, 0, -0.68, 0.19, 0, 0, 0, 0.9, 0.5, 0.7);
    legB[i].add(sphere(0.15, 8, 6), "#efe9dc", false, 0, -0.735, 0.05, 0, 0, 0, 1.04, 0.34, 1.5);
  }
  const legs: THREE.Group[] = [];
  for (const i of [0, 1]) {
    const sd = i === 0 ? -1 : 1;
    const leg = new THREE.Group();
    leg.position.set(sd * 0.15, 0.86, 0);
    const m = legB[i].mesh("toon");
    if (m) leg.add(m);
    body.add(leg);
    legs.push(leg);
  }

  /* bake the merged meshes */
  const bm = bodyToon.mesh("toon"); if (bm) body.add(bm);
  const bu = bodyUnlit.mesh("basic"); if (bu) body.add(bu);
  const hm = headToon.mesh("toon"); if (hm) head.add(hm);
  const hu = headUnlit.mesh("basic"); if (hu) head.add(hu);

  root.scale.setScalar(AGE_STATS[a.age].scale);
  if (opts.shadow) root.add(blobShadow(0.64));
  const rig: CharRig = { root, body, head, legs, arms, carried: new THREE.Group(), brows, lids };
  root.userData.rig = rig;
  root.userData.look = { ...a };
  root.userData.blink = { next: 1.5 + Math.random() * 3, t: -1, amt: 0 };
  if (zombie) head.rotation.z = 0.16;
  // 🧍 Polyfork cast upgrade — a look with a character slug (or any police
  // uniform) swaps the cartoon body for a rigged, clip-animated GLB human the
  // moment its file lands. Until then the cartoon body stands in, so crowds
  // never pop in empty. Zombies stay hand-built — they're supposed to look wrong.
  const wantChar = zombie ? "" : opts.police ? POLICE_CHAR : (a.char ?? "");
  if (wantChar) attachGlbBody(root, wantChar);
  return root;
}

export const rigOf = (g: THREE.Object3D): CharRig => g.userData.rig as CharRig;

/* ------------------------------------------------------------------ */
/* 🪓 Arms in hand — low-poly tool meshes gripped by the right arm      */
/* Built from the same merged vertex-colour buckets as the characters   */
/* so they share the cel-shaded look (and draw in one call).            */
/* ------------------------------------------------------------------ */
export type HeldToolKind = "axe" | "sword" | "hammer" | "builder" | "armsword" | "handaxe" | "dagger" | "spear";

/** A tool mesh in "grip space": the origin is where the fist closes,
 *  the handle runs UP (+Y) so the head sits above the hand at rest. */
export function buildToolMesh(kind: HeldToolKind): THREE.Group {
  /* ⚔️ shop-forged weapons — real Polyfork GLB steel (cached at boot) */
  if (isWeaponKind(kind) && weaponReady(kind)) {
    const inst = makeWeaponInstance(kind);
    if (inst) {
      const g = new THREE.Group();
      g.add(inst);
      g.userData.swingStyle = (inst.userData.swingStyle as string) ?? "chop";
      g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = false; o.receiveShadow = false; } });
      return g;
    }
  }
  const b = new Bucket();
  const wood = "#8a5a33", woodDk = "#6e4526", steel = "#b8c4d0", steelHi = "#e4ebf3";
  if (kind === "axe") {
    b.add(cyl(0.032, 0.042, 0.6, 8), wood, false, 0, 0.24, 0);
    b.add(cyl(0.045, 0.045, 0.05, 8), woodDk, false, 0, 0.03, 0); // grip wrap
    b.add(box(0.055, 0.2, 0.1), steel, false, 0, 0.58, 0.05);     // head block
    b.add(box(0.048, 0.24, 0.06), steelHi, false, 0, 0.58, 0.115); // blade edge
    b.add(box(0.05, 0.12, 0.06), steel, false, 0, 0.47, -0.01);    // neck
  } else if (kind === "sword") {
    b.add(cyl(0.03, 0.036, 0.16, 8), "#4a2f1d", false, 0, 0.02, 0);
    b.add(cyl(0.052, 0.052, 0.03, 8), GOLD, true, 0, 0.05, 0);     // pommel
    b.add(box(0.2, 0.035, 0.055), GOLD, true, 0, 0.13, 0);         // cross-guard
    b.add(box(0.06, 0.6, 0.022), steel, false, 0, 0.45, 0);        // blade
    b.add(box(0.028, 0.5, 0.03), steelHi, true, 0, 0.45, 0.008);   // fuller shine
    b.add(box(0.032, 0.09, 0.016), steelHi, false, 0, 0.79, 0, 0, 0, 0, 1, 1, 1); // tip
  } else if (kind === "hammer") {
    b.add(cyl(0.034, 0.042, 0.5, 8), wood, false, 0, 0.19, 0);
    b.add(box(0.34, 0.15, 0.15), "#6b7280", false, 0, 0.46, 0);    // mallet head
    b.add(box(0.36, 0.05, 0.16), "#9aa5b1", false, 0, 0.46, 0);    // face bands
  } else if (isWeaponKind(kind)) {
    // ⚔️ steel placeholder while the weapon's GLB streams in — a stick of the
    // right length so the hand never looks empty; setHeldTool swaps the real
    // model in the moment the file lands
    const len = kind === "spear" ? 1.9 : kind === "armsword" ? 0.95 : kind === "handaxe" ? 0.6 : 0.35;
    b.add(cyl(0.03, 0.036, len, 8), steel, false, 0, len / 2 - 0.06, 0);
    b.add(cyl(0.038, 0.038, 0.05, 8), steelHi, false, 0, len - 0.12, 0);
  } else { // builder — a chunky wrench
    b.add(box(0.07, 0.44, 0.035), "#c0c8d4", false, 0, 0.16, 0);   // shaft
    b.add(cyl(0.085, 0.085, 0.04, 10), "#d5dce6", false, 0, 0.4, 0, 0, 0, Math.PI / 2); // head ring
    b.add(box(0.05, 0.09, 0.04), "#c0c8d4", false, 0, 0.465, 0.045); // open jaw
    b.add(box(0.05, 0.09, 0.04), "#c0c8d4", false, 0, 0.465, -0.045);
  }
  const g = new THREE.Group();
  const m = b.mesh("toon");
  if (m) g.add(m);
  // ⚔️ steel placeholders inherit their weapon's swing style so a spear that
  // lands mid-swing never snaps from a chop arc to a lunge
  if (isWeaponKind(kind)) g.userData.swingStyle = WEAPON_FILES[kind].swingStyle ?? "chop";
  g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = false; o.receiveShadow = false; } });
  return g;
}

/** Attach a tool mesh to a character's right hand (removes the previous one).
 *  Returns the attached group or null when kind is null. GLB weapons that are
 *  still streaming attach as a simple steel placeholder and SWAP to the real
 *  model the moment their file lands (same kind still held). */
export function setHeldTool(character: THREE.Object3D, kind: HeldToolKind | null): THREE.Group | null {
  const prev = character.userData.heldTool as THREE.Object3D | undefined;
  if (prev) {
    prev.removeFromParent();
    character.userData.heldTool = undefined;
  }
  character.userData.heldKind = kind ?? null;
  if (!kind) return null;
  // 🗡️ a shop weapon whose file hasn't landed yet — fetch it, then re-seat
  if (isWeaponKind(kind) && !weaponReady(kind)) {
    void loadWeaponTemplate(kind)
      .then(() => {
        if (character.userData.heldKind === kind) setHeldTool(character, kind);
      })
      .catch(() => { /* placeholder stick stays — network lost */ });
  }
  const tool = buildToolMesh(kind);
  const glb = character.userData.glb as GlbInstance | undefined;
  if (glb?.handBone) {
    // 🧍 rigged body — the tool rides the named hand socket, so it follows the
    // walk/idle animation through every bone pose. The mount below is the
    // AUTHOR-CALIBRATED grip, measured off the Mythic vault's own
    // attach-held-rapier (grip 4.4 cm from the wrist, blade running along the
    // fingers, guard level with the palm) — the exact convention the shipped
    // elf renders use, so a held sword/gear grips like the reference art in
    // EVERY pose (idle, walk, sword guard, attack lunges). Verified in the
    // grip lab against the elf's baked rapier across Idle / Sword idle /
    // Sword attack. The swing overlay composes ON TOP of this mount
    // (userData.mountQuat + restPos) — never overwrite tool.rotation here.
    tool.position.set(0.066, 0.082, -0.053);
    tool.rotation.set(Math.PI, -0.684, 1.588);
    glb.handBone.add(tool);
  } else {
    const rig = rigOf(character);
    if (!rig) return null;
    tool.position.set(0, -0.5, 0.03); // in the fist
    tool.rotation.set(-0.5, 0, 0);    // head tilted forward, ready stance
    rig.arms[1].add(tool);
  }
  character.userData.heldTool = tool;
  // 🎬 swing-overlay anchors for the GLB path — the mount quat is the grip
  // rotation above (re-derived here so the overlay never depends on live
  // euler state); restPos is where thrust weapons lunge from.
  tool.userData.mountQuat = new THREE.Quaternion().setFromEuler(tool.rotation.clone());
  tool.userData.restPos = tool.position.clone();
  return tool;
}

/* ------------------------------------------------------------------ */
/* 🧍 Polyfork GLB bodies — async upgrade inside the same character root */
/* ------------------------------------------------------------------ */

/** Swap the rigged GLB body into a cartoon character root once its file
 *  arrives. The cartoon body stays visible until then (no empty-air souls
 *  while the cast streams in), then hides and the rig takes over. The pose
 *  entry point (poseCharacter) reroutes to the clip mixer automatically.
 *  🧟 zombieSeed — rot the GLB sickly green (the TURNED wear their former
 *  selves, just… dead). tintMix — wash strength override (the Grimlight
 *  denizen skins take a light 0.22 wash so their kit identity survives). */
export function attachGlbBody(root: THREE.Object3D, slug: string, opts: { zombieSeed?: number; tintMix?: number } = {}): void {
  if (!slug) return;
  void (async () => {
    let inst: GlbInstance | null = null;
    try {
      await loadGlbTemplate(slug);
      inst = makeGlbInstance(slug, 1); // age scale rides the root transform
    } catch {
      return; // offline / failed — the cartoon body is already standing there
    }
    if (!inst) return;
    // wait until the mesh is actually mounted (primitive attached) — cap ~10 s
    for (let i = 0; i < 600 && !root.parent; i++) {
      await new Promise((r) => requestAnimationFrame(r));
    }
    if (!root.parent || root.userData.glb) return;
    if (opts.zombieSeed != null) tintGlbZombie(inst, opts.zombieSeed, opts.tintMix);
    const rig = root.userData.rig as { body: THREE.Object3D } | undefined;
    if (rig) rig.body.visible = false; // cartoon stand-in steps aside
    root.add(inst.body);
    root.userData.glb = inst;
    // re-seat any tool requested while the cartoon body was on stage
    const kind = root.userData.heldKind as HeldToolKind | null | undefined;
    if (kind) setHeldTool(root, kind);
  })();
}

/** 🧍 Clip-driven pose for rigged bodies — the GLB twin of poseCharacter.
 *  Locomotion blends continuously (Idle ⇄ Walk ⇄ JOG ⇄ Run) and the 🎬
 *  Polyfork action library (clipLibrary.ts) owns the big states with the
 *  REAL streamed clips — jump + jump-in-air, double-jump flip set, punch
 *  jab/cross/hook cycles, Sword idle + sword attack/slash cycles on held
 *  blades, knockback, get-up, pick up, eating, dance and the full zombie
 *  shamble/attack family — with the original procedural BONE overlays kept
 *  as the clip-free fallback underneath. Cartoon pose opts (flips, squash,
 *  faints, cuffs, tool swings) keep working. */
/* ---------------- 🎬 the Polyfork action library -----------------------
 * Tool kinds whose attack arc is owned by a REAL sword clip (the arm clip
 * sweeps the blade riding the hand socket — the procedural chop is skipped);
 * clip name sets for the per-overlay guards; the shamble swap for the TURNED;
 * the high-traffic clips warmed on every body's first pose (fetches are
 * global + cached, per-instance builds are trivial track constructions). */
const SWORDISH_KINDS: ReadonlySet<string> = new Set(["sword", "armsword", "dagger"]);
const PUNCH_CLIPS: ReadonlySet<string> = new Set(PUNCH_CYCLE);
const SWORD_CLIPS: ReadonlySet<string> = new Set([...SWORD_CYCLE, CLIPS.swordDash, CLIPS.swordBlock]);
/** body pitch of the flat belly-to-earth freefall (rad, 90 deg = horizontal) */
const SKY_FLAT = 1.5;
const AIR_CLIPS: ReadonlySet<string> = new Set([CLIPS.jumpStart, CLIPS.jumpAir, CLIPS.flipStart, CLIPS.flipAir]);
const ZOMBIE_LOCO: readonly string[] = [CLIPS.zombieIdle, CLIPS.zombieWalk];
const WARM_CLIPS: readonly string[] = [
  CLIPS.jumpStart, CLIPS.jumpAir, CLIPS.punchJab, CLIPS.swordIdle, CLIPS.swordAttack,
  ...SWORD_CYCLE, CLIPS.swordDash, CLIPS.swordBlock,
  CLIPS.knockback, CLIPS.zombieAttack, CLIPS.zombieIdle, CLIPS.zombieWalk,
];

/* swing-overlay scratch (module-level — poseGlbCharacter is single-threaded) */
const _X_AXIS = new THREE.Vector3(1, 0, 0);
const _SWING_AXIS_Y = new THREE.Vector3(0, 1, 0);
const _swingQ = new THREE.Quaternion();
const _swingV = new THREE.Vector3();

/** ?noclips=1 — diagnostic kill switch: skips the whole clip activity layer
 *  and keeps every procedural overlay (bisects animation hangs).
 *  ?nowarm=1 — skip the per-body warm pass only. ?noedge=1 — skip the edge
 *  one-shots (jump/punch/knockback) but keep the hold-clips (sword idle etc). */
const CLIPS_OFF = typeof window !== "undefined" && window.location.search.includes("noclips");
const NO_WARM = typeof window !== "undefined" && window.location.search.includes("nowarm");
const NO_EDGE = typeof window !== "undefined" && window.location.search.includes("noedge");
const NO_JUMP = typeof window !== "undefined" && window.location.search.includes("nojump");
const NO_PUNCH = typeof window !== "undefined" && window.location.search.includes("nopunch");

function poseGlbCharacter(g: THREE.Object3D, st: GlbInstance, speed: number, t: number, o: PoseOpts): void {
  const gs = (g.userData.gaitGlb ??= { lastT: t }) as { lastT: number; warmed?: boolean; airSwap?: string | null };
  const dt = Math.min(0.1, Math.max(0, t - gs.lastT));
  gs.lastT = t;

  /* ---------------- 🎬 clip activities (one slot, priority order) --------
   * One activity clip may own the body at a time: while it plays its weight
   * eases to 1 and the locomotion trio is damped by the same amount. Every
   * request FALLS BACK to the procedural overlays below until (or forever,
   * if) its clip lands — the game never blocks on a clip. */
  const actW = CLIPS_OFF ? 0 : glbActUpdate(st, dt);
  const actN = CLIPS_OFF ? null : glbActName(st);

  if (!CLIPS_OFF && !NO_WARM && !gs.warmed) {
    gs.warmed = true;
    for (const n of WARM_CLIPS) glbWarmClip(st, n);
  }

  // rising edges — computed EVERY frame so the per-instance memory stays fresh
  const swingEdge = CLIPS_OFF ? false : glbEdge(st, "swing", o.swing ?? 0);
  const atkEdge = CLIPS_OFF ? false : glbEdge(st, "attack", o.attack ?? 0);
  const airEdge = CLIPS_OFF ? false : glbEdge(st, "air", !!o.airborne);
  const flipEdge = CLIPS_OFF ? false : glbEdge(st, "flip", o.flip ?? 0);
  const eatEdge = CLIPS_OFF ? false : glbEdge(st, "eat", !!o.eat);
  const pickEdge = CLIPS_OFF ? false : glbEdge(st, "pickup", !!o.pickup);
  const hurtEdge = CLIPS_OFF ? false : glbEdge(st, "hurt", !!o.hurt);

  const bareHand = !g.userData.heldTool;
  const heldKind = g.userData.heldKind as string | null | undefined;
  const swordish = !bareHand && !!heldKind && SWORDISH_KINDS.has(heldKind);
  // 🪂 sustained air is a LOCOMOTION-name swap (Jump in air replaces Walk/Run
  // in the proven setGlbLocomotion path — zero per-frame wants, zero activity
  // switching), never a loop activity: at 100-body scale the want-churn was
  // pathological. Takeoff/landing stay edge-driven one-shots (punch-class).

  // priority chain — the first state that claims the body owns the slot
  let claimed = false;
  /** 👣 moving on foot → action clips layer over the upper body only (legs keep striding) */
  const moving = speed > 1.1 && !o.airborne;
  if (!CLIPS_OFF) {
  if (o.skydive || o.chute) {
    // the dive and the canopy hang own the body: no standing Jump-in-air clip, no leftover air swap
    if (actN) glbStopAct(st);
    for (const n of [CLIPS.jumpAir, CLIPS.flipAir]) { const a = st.actions[n]; if (a) a.setEffectiveWeight(0); }
    gs.airSwap = null;
  } else if (o.drive || o.bike || o.death) {
    if (actN) glbStopAct(st); // hard poses keep their procedural ownership
    gs.airSwap = null;
  } else if ((o.getup ?? 0) > 0 || actN === CLIPS.getUp) {
    // 🪫 the real stand-up one-shot — it outlives the engine's getup timer
    claimed = glbWantAct(st, CLIPS.getUp, { loop: false, fade: 0.1 });
  } else if (o.airborne && !NO_JUMP) {
    if (o.flip != null && o.flip > 0) {
      // 🤸 DOUBLE JUMP — Flip jump start one-shot at takeoff, the flip AIR
      // clip swaps into the walk/run slots while the flip lasts
      if (flipEdge) claimed = glbWantAct(st, CLIPS.flipStart, { loop: false, fade: 0.06 });
      if (glbClipReady(st, CLIPS.flipAir)) {
        glbEnsureClips(st, [CLIPS.flipAir]);
        if (gs.airSwap && gs.airSwap !== CLIPS.flipAir) {
          const prev = st.actions[gs.airSwap]; // 🛬 zero the outgoing swap — an abandoned
          if (prev) prev.setEffectiveWeight(0); //    hot air pose would blend over the ground trio forever
        }
        gs.airSwap = CLIPS.flipAir;
        claimed = true;
      }
    } else {
      // 🦘 JUMP — Jump start one-shot at the airborne edge, Jump in air rides
      // the locomotion swap while the body flies
      if (airEdge) claimed = glbWantAct(st, CLIPS.jumpStart, { loop: false, fade: 0.06 });
      if (glbClipReady(st, CLIPS.jumpAir)) {
        glbEnsureClips(st, [CLIPS.jumpAir]);
        if (gs.airSwap && gs.airSwap !== CLIPS.jumpAir) {
          const prev = st.actions[gs.airSwap]; // 🛬 zero the outgoing swap (flip → plain air handover)
          if (prev) prev.setEffectiveWeight(0);
        }
        gs.airSwap = CLIPS.jumpAir;
        if (!claimed) claimed = true;
      }
    }
  } else if (gs.airSwap) {
    // 🛬 just landed from a clip-swap jump — zero BOTH swap actions' weight
    // (a mid-air handover can leave an earlier one hot; the trio-zeroing loop
    // only covers Idle/Walk/Run), then flip landers play the real landing
    // one-shot; plain jumpers let the squash sell it
    for (const n of [CLIPS.jumpAir, CLIPS.flipAir]) {
      const a = st.actions[n];
      if (a) a.setEffectiveWeight(0);
    }
    const wasFlip = gs.airSwap === CLIPS.flipAir;
    gs.airSwap = null;
    if (wasFlip && !NO_EDGE) claimed = glbWantAct(st, CLIPS.flipLand, { loop: false, fade: 0.09 });
  }
  if (!claimed && !NO_EDGE && hurtEdge) {
    // 🛡️ hurt while holding a blade → the real Sword block (a parry read);
    // bare hands take the knockback stagger
    claimed = glbWantAct(st, swordish ? CLIPS.swordBlock : CLIPS.knockback, { loop: false, fade: 0.07, upper: moving });
  }
  if (!claimed && !NO_EDGE && atkEdge) claimed = glbWantAct(st, CLIPS.zombieAttack, { loop: false, fade: 0.06, upper: moving });
  if (!claimed && !NO_EDGE && !NO_PUNCH && (o.swing ?? 0) > 0 && !o.detained) {
    if (bareHand && swingEdge) claimed = glbWantAct(st, glbCycleNext(st, PUNCH_CYCLE), { loop: false, fade: 0.055, upper: moving });
    else if (swordish && swingEdge) {
      // ⚔️ attack types: striking ON THE MOVE (a running slash) plays the real
      // Sword dash lunge; standing hits rotate the six-attack combo cycle
      const onTheMove = speed > 4.8 && !o.airborne;
      claimed = glbWantAct(
        st,
        onTheMove ? CLIPS.swordDash : glbCycleNext(st, SWORD_CYCLE),
        { loop: false, fade: 0.05, upper: moving && !onTheMove },
      );
    }
  }
  if (!claimed && !NO_EDGE && pickEdge && speed < 3) claimed = glbWantAct(st, CLIPS.pickUp, { loop: false, fade: 0.12 });
  if (!claimed && !NO_EDGE && eatEdge) claimed = glbWantAct(st, CLIPS.eating, { loop: false, fade: 0.12, upper: moving });
  if (!claimed) {
    if (o.dance) claimed = glbWantAct(st, CLIPS.dance, { fade: 0.18 });
    else if (actN === CLIPS.dance) glbStopAct(st);
  }
  if (!claimed) {
    // ⚔️ the sword GUARD STANCE — standing with a blade plays the real
    // Sword idle instead of plain Idle, so held steel reads held
    if (swordish && !o.airborne && !o.zombie && speed < 0.35) claimed = glbWantAct(st, CLIPS.swordIdle, { fade: 0.22 });
    else if (actN === CLIPS.swordIdle) glbStopAct(st);
  }
  }

  // 🧟 zombie locomotion — the shamble swap (Zombie idle/walk) once streamed;
  // the procedural hunch overlay below only covers the clip-free fallback
  const zReady = !CLIPS_OFF && o.zombie ? glbEnsureClips(st, ZOMBIE_LOCO) : false;
  const flipClipOwns = gs.airSwap === CLIPS.flipAir;

  // clip pick — continuous weights by speed (jog = Walk+Run mix), damped by
  // the activity weight so an owning clip eases the legs out underneath;
  // while a hard pose owns the body (drive / death / get-up) the legs keep
  // feeding the mixer but the overlay slerps over them, so transitions stay smooth
  setGlbLocomotion(st, o.drive || o.bike || o.death || o.getup || o.skydive || o.chute ? Math.min(speed, 0.3) : speed, {
    damp: CLIPS_OFF ? 0 : glbActLegDamp(st),
    ...(o.zombie && zReady ? { idleClip: CLIPS.zombieIdle, walkClip: CLIPS.zombieWalk, runClip: "Run" }
      : gs.airSwap ? { walkClip: gs.airSwap, runClip: gs.airSwap } : {}),
  });
  st.mixer.update(dt); // callers only pose VISIBLE bodies — free animation LOD

  const body = st.body;
  body.rotation.set(0, 0, 0);
  body.position.set(0, 0, 0);
  // landing squash-and-stretch (same curve as the cartoon bodies)
  const sq = o.squash ? Math.sin(Math.min(1, o.squash) * Math.PI) * 0.16 : 0;
  body.scale.set(
    st.baseScale * (1 + sq * 0.7),
    st.baseScale * (1 - sq),
    st.baseScale * (1 + sq * 0.7),
  );

  // 🪂 SKYDIVE: belly-to-earth freefall. The whole body pitches about the hips (flat "hover" with no
  // input, nose-down when diving forward, arched back when braking) and banks into turns; the arms
  // spread, the legs trail and split, the head looks ahead. All of it rides bone overlays, so the
  // standing Jump-in-air clip no longer plays here.
  if (o.skydive) {
    const { fw, bk } = o.skydive;
    const th = SKY_FLAT + (fw > 0 ? 0.62 * fw : 0.3 * fw);
    body.rotation.set(th, bk * 0.42, 0);
    body.position.y = st.hip * (1 - Math.cos(th));
    body.position.z = -st.hip * Math.sin(th);
  } else if (o.chute) {
    // 🪂 under canopy the body hangs upright from the risers and sways into turns
    body.rotation.set(-0.05, 0, -o.chute.bk * 0.1 + Math.sin(t * 1.3) * 0.025);
  }
  /* ---------------- procedural bone overlays (in priority order) -------- */

  // ☠️ DEATH — limbs go loose while the root tips over & sinks (the caller
  // rotates/sinks the root; this overlay sells the collapse on the bones)
  if (o.death != null && o.death > 0) {
    const d = Math.min(1, o.death);
    const loose = d * d * (3 - 2 * d);
    glbApplyBone(st, "LeftArm", -0.3 * loose, 0, 0.95 * loose, loose);
    glbApplyBone(st, "RightArm", -0.15 * loose, 0, -1.05 * loose, loose);
    glbApplyBone(st, "LeftForeArm", -0.35 * loose, 0, 0.2 * loose, loose);
    glbApplyBone(st, "RightForeArm", -0.2 * loose, 0, -0.25 * loose, loose);
    glbApplyBone(st, "LeftUpLeg", -0.3 * loose, 0, 0.22 * loose, loose);
    glbApplyBone(st, "RightUpLeg", -0.12 * loose, 0, -0.3 * loose, loose);
    glbApplyBone(st, "LeftLeg", 0.5 * loose, 0, 0, loose);
    glbApplyBone(st, "RightLeg", 0.34 * loose, 0, 0, loose);
    glbApplyBone(st, "Head", 0.16 * loose, 0, 0.26 * loose, loose);
    glbApplyBone(st, "Spine", 0.06 * loose, 0, 0.1 * loose, loose);
  }

  // 🪫 GET UP — the real "Get up" clip owns the body when it's ready; this
  // procedural crouched push-off only covers the clip-free fallback
  if (o.getup != null && o.getup > 0 && !(actN === CLIPS.getUp && actW > 0.2)) {
    const c = Math.min(1, o.getup);              // 1 = down · 0 = standing
    const amt = glbOvEase(st, "getup", Math.min(1, c * 2.4), dt);
    glbHipsTo(st, 1 - 0.4 * c, amt);
    glbApplyBone(st, "Spine", 0.5 * c, 0, 0, amt);
    glbApplyBone(st, "Spine1", 0.22 * c, 0, 0, amt);
    glbApplyBone(st, "Head", 0.3 * c, 0, 0, amt);
    glbApplyBone(st, "LeftUpLeg", -1.12 * c, 0, 0.1 * c, amt);
    glbApplyBone(st, "RightUpLeg", -0.85 * c, 0, -0.12 * c, amt);
    glbApplyBone(st, "LeftLeg", 1.5 * c, 0, 0, amt);
    glbApplyBone(st, "RightLeg", 1.36 * c, 0, 0, amt);
    glbApplyBone(st, "LeftArm", -0.45 * c, 0, 0.2 * c, amt);
    glbApplyBone(st, "RightArm", -0.6 * c, 0, -0.22 * c, amt);
    glbApplyBone(st, "LeftForeArm", -0.25 * c, 0, 0, amt);
    glbApplyBone(st, "RightForeArm", -0.3 * c, 0, 0, amt);
  }

  // 🚗 DRIVE — seated at the wheel: hips sink, thighs go horizontal, shins
  // drop, arms reach the rim. Static hold, blended over whatever the mixer
  // was playing when the door shut.
  if (o.drive) {
    const amt = glbOvEase(st, "drive", 1, dt);
    glbHipsTo(st, 0.56, amt);
    glbApplyBone(st, "Spine", 0.1, 0, 0, amt);
    glbApplyBone(st, "Spine1", 0.06, 0, 0, amt);
    glbApplyBone(st, "Head", 0.07, 0, 0, amt);
    glbApplyBone(st, "LeftUpLeg", -1.5, 0, 0.08, amt);
    glbApplyBone(st, "RightUpLeg", -1.44, 0, -0.1, amt);
    glbApplyBone(st, "LeftLeg", 1.36, 0, 0, amt);
    glbApplyBone(st, "RightLeg", 1.3, 0, 0, amt);
    glbApplyBone(st, "LeftFoot", -0.3, 0, 0, amt);
    glbApplyBone(st, "RightFoot", -0.26, 0, 0, amt);
    glbApplyBone(st, "LeftArm", -1.18, 0, 0.2, amt);
    glbApplyBone(st, "RightArm", -1.14, 0, -0.22, amt);
    glbApplyBone(st, "LeftForeArm", -0.38, 0, 0, amt);
    glbApplyBone(st, "RightForeArm", -0.34, 0, 0, amt);
  }

  // 🏍️ RIDE — astride the bike: knees grip the tank, shins tuck back, arms
  // reach forward-down to the handlebars, torso leans into the wind. A
  // static hold like the Drive pose — the machine does the moving.
  if (o.bike) {
    const amt = glbOvEase(st, "bike", 1, dt);
    glbHipsTo(st, 0.62, amt);
    glbApplyBone(st, "Spine", 0.34, 0, 0, amt);
    glbApplyBone(st, "Spine1", 0.12, 0, 0, amt);
    glbApplyBone(st, "Head", -0.18, 0, 0, amt); // eyes up — the spine lean tips the head down
    glbApplyBone(st, "LeftUpLeg", -1.15, 0, 0.42, amt);
    glbApplyBone(st, "RightUpLeg", -1.1, 0, -0.44, amt);
    glbApplyBone(st, "LeftLeg", 0.92, 0, 0.06, amt);
    glbApplyBone(st, "RightLeg", 0.9, 0, -0.06, amt);
    glbApplyBone(st, "LeftFoot", -0.32, 0, 0, amt);
    glbApplyBone(st, "RightFoot", -0.3, 0, 0, amt);
    glbApplyBone(st, "LeftArm", -1.42, 0, 0.5, amt);
    glbApplyBone(st, "RightArm", -1.38, 0, -0.52, amt);
    glbApplyBone(st, "LeftForeArm", -0.2, 0, 0.1, amt);
    glbApplyBone(st, "RightForeArm", -0.18, 0, -0.1, amt);
  }

  // 🕺 DANCE — the real Dance clip owns the body when streamed; the
  // procedural shimmy covers the fallback
  if (o.dance && !(actN === CLIPS.dance && actW > 0.2)) {
    const amt = glbOvEase(st, "dance", 1, dt);
    const b = t * 6.6;                          // the beat (~1 Hz pairs)
    glbHipsTo(st, 0.955 + Math.abs(Math.sin(b)) * 0.045, amt);
    glbApplyBone(st, "Hips", 0, Math.sin(b * 0.5) * 0.22, 0, amt);
    glbApplyBone(st, "Spine", 0.05, -Math.sin(b * 0.5) * 0.26, Math.sin(b) * 0.05, amt);
    glbApplyBone(st, "Spine1", 0, -Math.sin(b * 0.5) * 0.14, 0, amt);
    glbApplyBone(st, "Head", 0.04, Math.sin(b * 0.5 + 0.5) * 0.3, -Math.sin(b) * 0.07, amt);
    glbApplyBone(st, "LeftArm", -2.2 + Math.sin(b) * 0.6, 0, 0.55, amt);
    glbApplyBone(st, "RightArm", -0.55 - Math.cos(b) * 0.5, 0, -0.5, amt);
    glbApplyBone(st, "LeftForeArm", -0.85 - Math.sin(b) * 0.3, 0, 0, amt);
    glbApplyBone(st, "RightForeArm", -0.6 + Math.cos(b) * 0.3, 0, 0, amt);
  }

  // 👋 WAVE — right arm high, forearm flapping hello; a little head tilt
  if (o.wave) {
    const amt = glbOvEase(st, "wave", 1, dt);
    glbApplyBone(st, "RightArm", -2.72, 0, -0.28, amt);
    glbApplyBone(st, "RightForeArm", 0, 0, Math.sin(t * 7.6) * 0.55, amt);
    glbApplyBone(st, "Head", 0, 0, -0.13, amt);
    glbApplyBone(st, "LeftArm", 0.08, 0, 0.1, amt);
  }

  // 🙌 CHEER — both arms thrown up, little victory hops, face to the sky
  if (o.cheer) {
    const amt = glbOvEase(st, "cheer", 1, dt);
    glbHipsTo(st, 0.94 + Math.abs(Math.sin(t * 5.2)) * 0.1, amt);
    glbApplyBone(st, "LeftArm", -2.85, 0, 0.42, amt);
    glbApplyBone(st, "RightArm", -2.85, 0, -0.42, amt);
    glbApplyBone(st, "LeftForeArm", -0.3, 0, 0, amt);
    glbApplyBone(st, "RightForeArm", -0.3, 0, 0, amt);
    glbApplyBone(st, "Head", -0.24, 0, 0, amt);
    glbApplyBone(st, "Spine", -0.07, 0, 0, amt);
  }

  // 🪂 SKYDIVE pose — spread-eagle "box position": arms wide, legs trailing and split, chest arched, head up
  if (o.skydive) {
    const amt = glbOvEase(st, "skydive", 1, dt);
    const { fw, bk } = o.skydive;
    const fl = Math.sin(t * 8.5) * 0.05;               // wind flutter in the limbs
    const tuck = Math.max(0, fw);                      // diving forward pulls the arms in and the legs together
    const arm = 1.25 - 0.55 * tuck;
    glbApplyBone(st, "Spine", -0.2 - 0.12 * Math.max(0, -fw), 0, 0, amt);
    glbApplyBone(st, "Spine1", -0.14, 0, 0, amt);
    glbApplyBone(st, "Head", -0.6 + 0.3 * tuck, 0, 0, amt);
    glbApplyBone(st, "LeftArm", 0.2 + fl - 0.5 * tuck, 0, arm - bk * 0.12, amt);
    glbApplyBone(st, "RightArm", 0.2 - fl - 0.5 * tuck, 0, -(arm + bk * 0.12), amt);
    glbApplyBone(st, "LeftForeArm", -0.3 + fl, 0, 0, amt);
    glbApplyBone(st, "RightForeArm", -0.3 - fl, 0, 0, amt);
    glbApplyBone(st, "LeftUpLeg", 0.3 + fl, 0, 0.3 - 0.22 * tuck, amt);
    glbApplyBone(st, "RightUpLeg", 0.3 - fl, 0, -(0.3 - 0.22 * tuck), amt);
    glbApplyBone(st, "LeftLeg", 0.6 - fl, 0, 0, amt);
    glbApplyBone(st, "RightLeg", 0.45 + fl, 0, 0, amt);
  } else glbOvEase(st, "skydive", 0, dt);
  // 🪂 UNDER CANOPY — hands on the risers above the head, legs hanging a little forward and bent
  if (o.chute) {
    const amt = glbOvEase(st, "chute", 1, dt);
    const sw = Math.sin(t * 1.6) * 0.06;
    glbApplyBone(st, "LeftArm", -2.55, 0, 0.3, amt);
    glbApplyBone(st, "RightArm", -2.55, 0, -0.3, amt);
    glbApplyBone(st, "LeftForeArm", -0.45, 0, 0, amt);
    glbApplyBone(st, "RightForeArm", -0.45, 0, 0, amt);
    glbApplyBone(st, "LeftUpLeg", -0.42 + sw, 0, 0.06, amt);
    glbApplyBone(st, "RightUpLeg", -0.3 - sw, 0, -0.06, amt);
    glbApplyBone(st, "LeftLeg", 0.7 + sw, 0, 0, amt);
    glbApplyBone(st, "RightLeg", 0.55 - sw, 0, 0, amt);
    glbApplyBone(st, "Head", -0.2, 0, 0, amt);
    glbApplyBone(st, "Spine", 0.04, 0, 0, amt);
  } else glbOvEase(st, "chute", 0, dt);
  // 🦘 JUMP — the Jump start one-shot owns takeoff and the Jump in air swap
  // owns sustained flight; this rise⇄fall bone overlay covers the fallback
  // (blended by vertical speed like the cartoon air pose)
  if (o.airborne && !gs.airSwap && !(actN != null && AIR_CLIPS.has(actN) && actW > 0.2)) {
    const amt = glbOvEase(st, "jump", 1, dt);
    const upB = Math.min(1, Math.max(0, ((o.vy ?? 0) + 1.8) / 3.6)); // 1 = rising
    const A = (bone: string, rise: number, fall: number, rz = 0) =>
      glbApplyBone(st, bone, rise + (fall - rise) * (1 - upB), 0, rz, amt);
    A("LeftArm", -2.5, -1.05, 0.5);
    A("RightArm", -2.5, -1.05, -0.5);
    glbApplyBone(st, "LeftForeArm", -0.3, 0, 0, amt);
    glbApplyBone(st, "RightForeArm", -0.3, 0, 0, amt);
    A("LeftUpLeg", -0.9, -0.5);
    A("RightUpLeg", -0.25, -0.18);
    glbApplyBone(st, "LeftLeg", 1.2, 0.6, 0, amt);
    glbApplyBone(st, "RightLeg", 0.55, 0.4, 0, amt);
    glbApplyBone(st, "Spine", -0.1 + 0.16 * (1 - upB), 0, 0, amt);
    glbApplyBone(st, "Head", -0.12 * upB + 0.1 * (1 - upB), 0, 0, amt);
  } else {
    glbOvEase(st, "jump", 0, dt);
  }

  // 🥊 FIGHT — the real Punch jab/cross/hook clips own bare-hand attacks when
  // streamed (one alternating one-shot per swing); the procedural jab covers
  // the fallback: windup behind → straight thrust with a torso twist → settle
  if (o.swing != null && o.swing > 0 && !o.drive && bareHand && !(actN != null && PUNCH_CLIPS.has(actN) && actW > 0.2)) {
    const sw = Math.min(1, o.swing);
    const amt = glbOvEase(st, "fight", Math.min(1, sw * 6), dt);
    if (sw < 0.2) {
      const k = sw / 0.2;                       // windup — pull back
      glbApplyBone(st, "RightArm", 0.5 * k, -0.3 * k, -0.12 * k, amt);
      glbApplyBone(st, "RightForeArm", 1.35 * k, 0, 0, amt);
      glbApplyBone(st, "Spine1", 0, 0.32 * k, 0, amt);
    } else if (sw < 0.42) {
      const k = (sw - 0.2) / 0.22;              // the strike — thrust forward
      glbApplyBone(st, "RightArm", 0.5 + (-1.55 - 0.5) * k * k, 0.12, -0.05, amt);
      glbApplyBone(st, "RightForeArm", 1.35 * (1 - k) - 0.1 * k, 0, 0, amt);
      glbApplyBone(st, "Spine1", 0, -0.42 * k, 0, amt);
    } else {
      const k = sstep(0, 1, (sw - 0.42) / 0.58); // settle back to guard
      glbApplyBone(st, "RightArm", -1.55 + 0.55 * k, 0, -0.05, amt);
      glbApplyBone(st, "RightForeArm", -0.1 + 1.15 * k, 0, 0, amt);
      glbApplyBone(st, "Spine1", 0, -0.42 + 0.42 * k, 0, amt);
    }
    // left arm guards the face through the whole exchange
    glbApplyBone(st, "LeftArm", -1.35, 0, 0.3, amt);
    glbApplyBone(st, "LeftForeArm", 1.5, 0, 0, amt);
  } else {
    glbOvEase(st, "fight", 0, dt);
  }

  if (o.detained) {
    // cuffed slump — the rig can't tuck the legs, so sink + lean sells it
    body.position.y = -0.34 * st.baseScale;
    body.rotation.x = 0.14;
  } else if (o.faint != null && o.faint > 0) {
    const w = o.faint;
    const wob = Math.sin(t * 9) * 0.18 * w;
    body.rotation.set(-0.55 * w - 0.08, wob * 0.5, wob);
    body.position.y = -0.2 * w * st.baseScale;
    body.position.z = -0.12 * w;
  } else if (o.airborne && o.flip && o.flip > 0 && !flipClipOwns) {
    // mid-air front flip — the Flip jump clip owns the spin when it plays;
    // this whole-body rotation around the hip pivot is the fallback
    const p = 1 - Math.min(1, o.flip);
    const th = Math.PI * 2 * p;
    body.rotation.x = th;
    body.position.y = st.hip * (1 - Math.cos(th));
    body.position.z = -st.hip * Math.sin(th);
  }

  // 🧟 ZOMBIE SHAMBLE — the real Zombie idle/walk clips ARE the shamble when
  // streamed (the locomotion trio swaps to them above); this hunch overlay
  // (spine curl, lolling head, questing arms, dragging stride caps) covers
  // the fallback. Sits UNDER the attack overlay.
  if (o.zombie && !zReady) {
    const ph = o.phase ?? 0;
    const amt = glbOvEase(st, "zombie", 1, dt);
    glbHipsTo(st, 0.93, amt);
    glbApplyBone(st, "Spine", 0.26, 0, Math.sin(t * 1.9 + ph) * 0.07, amt);
    glbApplyBone(st, "Spine1", 0.15, Math.sin(t * 1.3 + ph) * 0.05, 0, amt);
    glbApplyBone(st, "Head", 0.18, Math.sin(t * 1.7 + ph) * 0.2, 0.12, amt);
    glbApplyBone(st, "LeftArm", -1.24, 0, 0.26, amt);
    glbApplyBone(st, "RightArm", -1.04, 0, -0.32, amt);
    glbApplyBone(st, "LeftForeArm", -0.42, 0, 0.08, amt);
    glbApplyBone(st, "RightForeArm", -0.2, 0, -0.1, amt);
    glbApplyBone(st, "LeftUpLeg", -0.1, 0, 0.07, amt);
    glbApplyBone(st, "RightUpLeg", 0.07, 0, -0.12, amt);
    const walkA = st.actions.Walk;
    if (walkA && walkA.getEffectiveTimeScale() > 0.82) walkA.setEffectiveTimeScale(0.82);
    const runA = st.actions.Run;
    if (runA && runA.getEffectiveTimeScale() > 0.88) runA.setEffectiveTimeScale(0.88);
  }

  // 🧟 ATTACK — the real Zombie attack clip owns the lunge when streamed;
  // the procedural lunge-bite covers the fallback: both arms snap ahead with
  // a torso lurch, peak mid-swing, then recover (driven by zb.attackT, 1→0
  // over 0.5 s)
  if (o.attack != null && o.attack > 0 && !(actN === CLIPS.zombieAttack && actW > 0.2)) {
    const p = 1 - Math.min(1, o.attack);
    const amt = glbOvEase(st, "attack", Math.min(1, p * 9), dt);
    const lunge = Math.sin(Math.min(1, p / 0.72) * Math.PI);
    glbApplyBone(st, "Spine", 0.1 + lunge * 0.2, 0, 0, amt);
    glbApplyBone(st, "LeftArm", -1.3 - lunge * 0.6, 0, 0.14, amt);
    glbApplyBone(st, "RightArm", -1.1 - lunge * 0.66, 0, -0.16, amt);
    glbApplyBone(st, "LeftForeArm", -0.34 + lunge * 0.14, 0, 0, amt);
    glbApplyBone(st, "RightForeArm", -0.18 + lunge * 0.12, 0, 0, amt);
    glbApplyBone(st, "Head", 0.08 + lunge * 0.16, 0, 0, amt);
  } else {
    glbOvEase(st, "attack", 0, dt);
  }

  // ⚔️ swing — the tool (riding the hand socket) whistles through the chop arc;
  // between swings it eases back to the author-calibrated grip mount (bare-hand
  // fights use the bone-level punch overlay above instead). SWORD kinds hand
  // the arc to the real Sword clips when they own the arm — the blade rides
  // the hand bone untouched through the streamed slash. THRUST weapons (the
  // spear) lunge straight ahead — a 2.1 m shaft chopping overhead clips the
  // ground. The arc COMPOSES onto the mount quaternion (guard-axis rotation),
  // so a chop/sweep never fights the calibrated grip.
  const tool = g.userData.heldTool as THREE.Object3D | undefined;
  const swordClipOwns = swordish && actN != null && SWORD_CLIPS.has(actN) && actW > 0.2;
  if (tool && !swordClipOwns) {
    const mountQ = tool.userData.mountQuat as THREE.Quaternion | undefined;
    const restPos = tool.userData.restPos as THREE.Vector3 | undefined;
    const thrust = tool.userData.swingStyle === "thrust";
    if (mountQ && restPos) {
      if (o.swing != null && o.swing > 0) {
        const sw = Math.min(1, o.swing);
        if (thrust) {
          // windup → LUNGE → recover — the shaft shoves through the fist,
          // along the mount's own shaft axis (tool-local +Y in socket space)
          _swingV.copy(_SWING_AXIS_Y).applyQuaternion(mountQ); // shaft axis (socket space)
          let amt: number;
          if (sw < 0.18) {
            amt = -0.14 * (sw / 0.18);                       // pulled back
          } else if (sw < 0.4) {
            const k = (sw - 0.18) / 0.22;
            amt = -0.14 + 0.72 * k * k;                      // the lunge
          } else {
            amt = 0.58 * (1 - sstep(0, 1, (sw - 0.4) / 0.6)); // settle back
          }
          tool.position.copy(restPos).addScaledVector(_swingV, amt);
          tool.quaternion.copy(mountQ);
          body.rotation.y += Math.sin(sw * Math.PI) * -0.1; // tighter torso twist
        } else {
          // chop arc around the mount's guard axis — wind up behind the head,
          // strike forward-down, settle back to the natural grip (deltas are
          // the same sweep the old base-anchored euler arc traced)
          let th: number;
          if (sw < 0.12) {
            th = -2.05 * (sw / 0.12);                 // wind up behind the head
          } else if (sw < 0.35) {
            const k = (sw - 0.12) / 0.23;
            th = -2.05 + 3.65 * k * k;                // the strike
          } else {
            th = 1.6 * (1 - sstep(0, 1, (sw - 0.35) / 0.65)); // settle back
          }
          tool.quaternion.copy(mountQ).multiply(_swingQ.setFromAxisAngle(_X_AXIS, th));
          tool.position.copy(restPos);
          body.rotation.y += Math.sin(sw * Math.PI) * -0.18; // torso twist substitute
        }
      } else {
        tool.quaternion.copy(mountQ); // the author-calibrated ready grip
        tool.position.copy(restPos);
      }
    }
  }
}


/* ------------------------------------------------------------------ */
/* Posing — walk / run / jump / idle / sit + auto-blink & expressions  */
/* ------------------------------------------------------------------ */
export interface PoseOpts { phase?: number; /** 🪂 belly-to-earth freefall: smoothed forward (-1..1) and right (-1..1) steering */ skydive?: { fw: number; bk: number }; /** 🪂 hanging under the canopy; bk = right steering (-1..1) */ chute?: { bk: number }; airborne?: boolean; detained?: boolean; zombie?: boolean; /** 🧟 1 → 0 lunge-bite countdown — plays the zombie ATTACK overlay while > 0 */ attack?: number; /** 😱 fleeing a horror — arms thrown up, flailing, glancing over the shoulder */ panic?: boolean; vy?: number; flip?: number; squash?: number; faint?: number; /** 0..1 progress of an arm swing (axe chop / sword slash / beast claw) — 0 = none */ swing?: number; /** 🕺 emotes — dance loops until canceled, wave says hello, cheer celebrates */ dance?: boolean; wave?: boolean; cheer?: boolean; /** 🚗 seated at the wheel (rigged bodies only — the car hides cartoon sit poses) */ drive?: boolean; /** 🏍️ astride the bike — knees in, arms to the bars, torso leaning */ bike?: boolean; /** ☠️ 0..1 death collapse progress — limbs go loose while the root tips over */ death?: number; /** 🪫 get-up timer (1 → 0): crouched push-off unfolding to standing */ getup?: number; /** 🎬 clip-library extras (GLB bodies): 🩸 fresh damage flash → Knockback one-shot */ hurt?: boolean; /** 🍽 fresh lastGain window → Eating one-shot */ eat?: boolean; /** 🧰 world tool just pocketed → Pick up one-shot */ pickup?: boolean; }

/** All channels poseCharacter drives — computed as targets, blended, then applied. */
interface PoseCh {
  by: number; brx: number; bry: number; brz: number; bsx: number; bsy: number;
  hy: number; hrx: number; hry: number; hrz: number;
  l0: number; l1: number; a0x: number; a1x: number; a0z: number; a1z: number;
}
const POSE_KEYS: (keyof PoseCh)[] = ["by", "brx", "bry", "brz", "bsx", "bsy", "hy", "hrx", "hry", "hrz", "l0", "l1", "a0x", "a1x", "a0z", "a1z"];
const mixCh = (a: PoseCh, b: PoseCh, t: number, out: PoseCh): PoseCh => {
  for (const k of POSE_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
};
const sstep = (a: number, b: number, x: number) => {
  const p = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return p * p * (3 - 2 * p);
};
const _ground: PoseCh = { by: 0, brx: 0, bry: 0, brz: 0, bsx: 1, bsy: 1, hy: 0, hrx: 0, hry: 0, hrz: 0, l0: 0, l1: 0, a0x: 0, a1x: 0, a0z: 0, a1z: 0 };
const _stride: PoseCh = { ..._ground };
const _air: PoseCh = { ..._ground };

function updateBlink(g: THREE.Object3D, rig: CharRig, t: number) {
  const st = g.userData.blink as { next: number; t: number; amt: number } | undefined;
  if (!st || rig.lids.length < 2) return;
  if (st.t < 0) st.t = t;
  if (t >= st.next) { st.t = t; st.next = t + 1.6 + Math.random() * 3.4; }
  const p = (t - st.t) / 0.16;
  st.amt = p >= 1 ? 0 : Math.sin(Math.min(1, p) * Math.PI);
  const rot = LID_OPEN + (LID_CLOSED - LID_OPEN) * st.amt;
  rig.lids[0].rotation.x = rot;
  rig.lids[1].rotation.x = rot;
}

export function poseCharacter(g: THREE.Object3D, speed: number, t: number, o: PoseOpts = {}) {
  // 🧍 rigged GLB body attached? The clip mixer owns locomotion — same entry
  // point, same opts, every call site keeps working unchanged.
  const glb = g.userData.glb as GlbInstance | undefined;
  if (glb) {
    poseGlbCharacter(g, glb, speed, t, o);
    return;
  }
  const rig = rigOf(g);
  if (!rig) return;
  const { legs, arms, body, head } = rig;
  const phase = o.phase ?? 0;
  const HEAD_Y = 1.84;
  const FLIP_PIVOT = 0.98; // hip height — pivot for the double-jump flip

  updateBlink(g, rig, t);

  if (rig.brows.length === 2) {
    const sad = o.detained ? 0.3 : 0;
    rig.brows[0].rotation.z = -0.08 + sad;
    rig.brows[1].rotation.z = 0.08 - sad;
    const lift = o.detained ? -0.015 : Math.min(0.03, speed * 0.004);
    rig.brows[0].position.y = 0.19 + lift;
    rig.brows[1].position.y = 0.19 + lift;
  }

  /* ---- per-character gait state -------------------------------------
   * The stride phase is INTEGRATED over time (ph += dt·freq). The old
   * code computed the phase as t·freq with t = absolute clock seconds,
   * so every speed change (start walking, walk→run, takeoff, landing)
   * teleported the phase by hundreds of radians — limbs scrambled for a
   * moment and only looked right once speed settled. Integrating keeps
   * the stride continuous no matter how speed changes.                 */
  const st = (g.userData.gait ??= { lastT: t, ph: phase, air: 0 });
  const dt = Math.min(0.1, Math.max(0, t - st.lastT));
  st.lastT = t;
  st.ph += dt * (5.4 + speed * 1.45);
  // ground ⇄ air crossfade (~0.1 s) — no snapping on takeoff / landing
  st.air += ((o.airborne ? 1 : 0) - st.air) * Math.min(1, dt * 22);
  const airB = st.air;

  if (o.detained) {
    body.position.y = -0.34 + Math.sin(t * 2.2 + phase) * 0.015;
    body.position.z = 0;
    body.rotation.x = 0.12;
    body.rotation.y = 0;
    body.rotation.z = 0;
    head.position.y = HEAD_Y;
    legs[0].rotation.x = legs[1].rotation.x = -1.4;
    arms[0].rotation.x = arms[1].rotation.x = 0.3;
    arms[0].rotation.z = 0.15; arms[1].rotation.z = -0.15;
    head.rotation.x = 0.32;
    body.scale.y = 1;
    return;
  }

  // 🪂 skydive / canopy hang for the cartoon rig (same poses as the rigged body)
  if (o.skydive || o.chute) {
    body.scale.y = 1;
    head.position.y = HEAD_Y;
    if (o.skydive) {
      const { fw, bk } = o.skydive;
      const th = SKY_FLAT + (fw > 0 ? 0.62 * fw : 0.3 * fw);
      const fl = Math.sin(t * 8.5) * 0.05;
      body.rotation.set(th, bk * 0.42, 0);
      body.position.y = FLIP_PIVOT * (1 - Math.cos(th));
      body.position.z = -FLIP_PIVOT * Math.sin(th);
      legs[0].rotation.set(0.3 + fl, 0, 0.3); legs[1].rotation.set(0.3 - fl, 0, -0.3);
      arms[0].rotation.set(0.2 + fl, 0, 1.25); arms[1].rotation.set(0.2 - fl, 0, -1.25);
      head.rotation.set(-0.6, 0, 0);
    } else if (o.chute) {
      body.rotation.set(-0.05, 0, -o.chute.bk * 0.1 + Math.sin(t * 1.3) * 0.025);
      body.position.y = 0; body.position.z = 0;
      legs[0].rotation.set(-0.42, 0, 0.06); legs[1].rotation.set(-0.3, 0, -0.06);
      arms[0].rotation.set(-2.55, 0, 0.3); arms[1].rotation.set(-2.55, 0, -0.3);
      head.rotation.set(-0.2, 0, 0);
    }
    return;
  }
  // car bonk: tipsy wobble while the dizzy stars orbit (o.faint runs 1 → 0)
  if (o.faint != null && o.faint > 0) {
    const w = o.faint;
    const wob = Math.sin(t * 9) * 0.18 * w;
    body.rotation.set(-0.55 * w - 0.08, wob * 0.5, wob);
    body.position.y = -0.2 * w;
    body.position.z = -0.12 * w;
    body.scale.set(1 + 0.06 * w, 1 - 0.07 * w, 1 + 0.06 * w);
    head.position.y = HEAD_Y;
    head.rotation.set(0.38 * w, wob * 2.4, wob * 1.6); // lolling head
    legs[0].rotation.x = -0.55 * w; legs[1].rotation.x = -0.38 * w;
    arms[0].rotation.x = 0.55 * w; arms[1].rotation.x = 0.45 * w;
    arms[0].rotation.z = 0.75 * w; arms[1].rotation.z = -0.75 * w; // arms splayed — "whoa!"
    return;
  }

  // mid-air front flip after a double jump — one hard-cut cartoon move
  if (o.airborne && o.flip && o.flip > 0) {
    const p = 1 - Math.min(1, o.flip);        // 0 → 1 through the flip
    const th = Math.PI * 2 * p;               // head leads forward → a true FRONT flip
    body.rotation.x = th;
    body.rotation.y = 0;
    body.rotation.z = 0;
    // spin around the waist, not the feet: shift the body so the pivot stays
    // fixed at hip height (the offset vanishes exactly at 0 and 2π — seamless)
    body.position.y = FLIP_PIVOT * (1 - Math.cos(th));
    body.position.z = -FLIP_PIVOT * Math.sin(th);
    legs[0].rotation.x = -1.5; legs[1].rotation.x = -1.25; // tight tuck
    arms[0].rotation.x = -1.15; arms[1].rotation.x = -1.15;
    arms[0].rotation.z = 0.32; arms[1].rotation.z = -0.32;
    head.position.y = HEAD_Y;
    head.rotation.set(0, 0, 0);
    body.scale.set(0.96, 1.05, 0.96);
    return;
  }

  // 🏍️ RIDE — astride the bike (cartoon cast): sink the whole body (legs ride
  // INSIDE the body group) so the hips land on the saddle, knees grip the
  // tank, arms reach the bars, torso leans in. The cartoon bodies never play
  // the car Drive pose (sealed roofs hide them), but a bike is fully open —
  // an invisible or floating rider would both read as broken.
  if (o.bike) {
    body.position.y = -0.78;
    body.position.z = 0.12;
    body.rotation.set(0.3, 0, 0);
    body.scale.set(1, 1, 1);
    head.position.y = HEAD_Y;
    head.rotation.set(0.08, 0, 0);
    legs[0].rotation.x = -1.15; legs[1].rotation.x = -1.05;
    legs[0].rotation.z = 0.34; legs[1].rotation.z = -0.36; // knees hugging the tank
    arms[0].rotation.x = -1.32; arms[1].rotation.x = -1.28;
    arms[0].rotation.z = 0.28; arms[1].rotation.z = -0.3;  // hands to the bars
    return;
  }

  /* ---- ground pose: idle ⇄ walk ⇄ run, blended continuously -------- */
  const sp = Math.min(1.6, speed / 4.5);
  const b = Math.sin(t * 2 + phase);          // slow breathing (fixed freq — safe)
  // idle targets
  _ground.by = b * 0.02;
  _ground.brx = 0; _ground.bry = 0;
  _ground.brz = Math.sin(t * 0.7 + phase) * 0.022; // gentle weight shift
  _ground.bsx = 1; _ground.bsy = 1 + b * 0.014;
  _ground.hy = HEAD_Y + b * 0.012;
  _ground.hrx = 0;
  _ground.hry = Math.sin(t * 0.6 + phase) * 0.16;
  _ground.hrz = Math.sin(t * 0.9 + phase) * 0.03;
  _ground.l0 = 0; _ground.l1 = 0;
  _ground.a0x = b * 0.07; _ground.a1x = -b * 0.07;
  _ground.a0z = 0.09 + b * 0.02; _ground.a1z = -0.09 - b * 0.02;
  // stride targets (integrated phase — smooth through any speed change)
  const freq = st.ph;
  const k = Math.sin(freq) * sp * 0.98;
  const runB = sstep(6.8, 9.2, speed);        // smooth walk → run lean/pump
  const pump = 0.9 + runB * 0.28;
  const bounce = Math.abs(Math.cos(freq));
  _stride.by = bounce * 0.06 * sp;
  _stride.brx = Math.min(0.3, sp * 0.13) + runB * 0.14;
  _stride.bry = 0;
  _stride.brz = Math.sin(freq) * 0.035 * sp;  // hip roll adds life
  _stride.bsx = 1 + bounce * 0.02 * sp;
  _stride.bsy = 1 - bounce * 0.035 * sp;
  _stride.hy = HEAD_Y + bounce * 0.045 * sp;  // head bobs on stride
  _stride.hrx = -0.05 * sp - runB * 0.08;
  _stride.hry = 0;
  _stride.hrz = Math.sin(freq) * 0.035 * sp;
  _stride.l0 = k; _stride.l1 = -k;
  _stride.a0x = -k * pump; _stride.a1x = k * pump;
  _stride.a0z = 0.12; _stride.a1z = -0.12;
  mixCh(_ground, _stride, sstep(0.05, 0.55, sp), _ground); // idle → stride

  /* ---- air pose: launch ⇄ fall, blended by vertical speed ----------- */
  const upB = sstep(-1.6, 1.6, o.vy ?? 0);    // 1 = rising · 0 = falling
  // rise pose: arms thrown up, legs trailing, body stretched
  _stride.by = 0; _stride.brx = -0.12; _stride.bry = 0.1; _stride.brz = 0;
  _stride.bsx = 0.96; _stride.bsy = 1.07;
  _stride.hy = HEAD_Y; _stride.hrx = 0; _stride.hry = 0; _stride.hrz = 0;
  _stride.l0 = -0.75; _stride.l1 = 0.45;
  _stride.a0x = -2.6; _stride.a1x = -2.4; _stride.a0z = 0.3; _stride.a1z = -0.3;
  // fall pose: superhero arms out, legs reaching for the ground
  _air.by = 0; _air.brx = 0.06; _air.bry = 0.1; _air.brz = 0;
  _air.bsx = 1.02; _air.bsy = 0.97;
  _air.hy = HEAD_Y; _air.hrx = 0; _air.hry = 0; _air.hrz = 0;
  _air.l0 = -0.5; _air.l1 = 0.3;
  _air.a0x = -0.85; _air.a1x = -0.85; _air.a0z = 1.15; _air.a1z = -1.15;
  mixCh(_air, _stride, upB, _air);            // no snap at the apex
  mixCh(_ground, _air, airB, _ground);        // ground ⇄ air crossfade

  if (o.zombie) {
    /* 🧟 shambling gait — game-feel character pass: hunched questing arms, one
     * stiffer than the other; head lolls side to side; the bad leg drags at
     * half swing so the lurch reads at any distance (rides the stride phase
     * so the drag stays synced with the feet). */
    _ground.a0x = -1.45 + Math.sin(t * 3 + phase) * 0.16;
    _ground.a1x = -1.35 + Math.sin(t * 3 + phase + 1.1) * 0.16;
    _ground.a0z = 0.14; _ground.a1z = -0.22;
    _ground.brz = Math.sin(t * 2.4 + phase) * 0.09;
    _ground.brx = Math.max(_ground.brx, 0.1) + 0.08; // hunched forward
    _ground.hrx = 0.14;
    _ground.hrz = Math.sin(t * 1.7 + phase) * 0.15;
    _ground.l0 = _ground.l0 * 0.95;
    _ground.l1 = _ground.l1 * 0.4 - 0.14; // the drag leg trails below the hip
  }

  // 😱 blind panic: arms thrown overhead flailing fast, head snapping back and
  // forth, hunched sprint — reads instantly even in the player's periphery
  if (o.panic && !o.detained) {
    const fl = Math.sin(t * 12 + phase);
    _ground.a0x = -2.5 + fl * 0.35;
    _ground.a1x = -2.5 - fl * 0.35;
    _ground.a0z = 0.55 + fl * 0.1; _ground.a1z = -0.55 - fl * 0.1;
    _ground.hry = Math.sin(t * 5 + phase) * 0.5; // glances back over the shoulder
    _ground.hrz = Math.sin(t * 10 + phase) * 0.06;
    _ground.brx = Math.max(_ground.brx, 0.22);   // hunched sprint
  }

  // landing squash-and-stretch: peaks mid-way, eases back to 1
  const sq = o.squash ? Math.sin(Math.min(1, o.squash) * Math.PI) * 0.16 : 0;
  body.position.y = _ground.by - sq * 0.35;
  body.position.z = 0; // clear any residue if a flip was interrupted by landing
  body.rotation.set(_ground.brx, _ground.bry, _ground.brz);
  body.scale.set(_ground.bsx * (1 + sq * 0.7), _ground.bsy * (1 - sq), _ground.bsx * (1 + sq * 0.7));
  head.position.y = _ground.hy;
  head.rotation.set(_ground.hrx, _ground.hry, _ground.hrz);
  legs[0].rotation.x = _ground.l0; legs[1].rotation.x = _ground.l1;
  arms[0].rotation.x = _ground.a0x; arms[1].rotation.x = _ground.a1x;
  arms[0].rotation.z = _ground.a0z; arms[1].rotation.z = _ground.a1z;

  /* ---- 🎭 emotes for the cartoon rig — dance / wave / cheer ------------
   * Same spirit as the GLB overlays, painted on the simple channels so
   * Classic (paintable) heroes can party too. */
  if (o.dance) {
    const b = t * 6.6;
    arms[0].rotation.x = -2.2 + Math.sin(b) * 0.6;
    arms[1].rotation.x = -0.55 - Math.cos(b) * 0.5;
    arms[0].rotation.z = 0.55; arms[1].rotation.z = -0.5;
    body.position.y += Math.abs(Math.sin(b)) * 0.05;
    body.rotation.y = Math.sin(b * 0.5) * 0.2;
    head.rotation.y = Math.sin(b * 0.5 + 0.5) * 0.3;
    head.rotation.z = -Math.sin(b) * 0.07;
  } else if (o.wave) {
    arms[1].rotation.x = -2.72;
    arms[1].rotation.z = -0.28 - Math.sin(t * 7.6) * 0.5;
    head.rotation.z = -0.13;
  } else if (o.cheer) {
    arms[0].rotation.x = arms[1].rotation.x = -2.85;
    arms[0].rotation.z = 0.42; arms[1].rotation.z = -0.42;
    body.position.y += Math.abs(Math.sin(t * 5.2)) * 0.12;
    head.rotation.x = -0.24;
  }

  /* ---- ⚔️ arm swing — wind up → SLAM → recover, overriding the right arm ----
   * Drives axe chops, sword slashes, hammer smashes and beast claws alike.
   * The tool mesh rides the arm (setHeldTool), so it whistles through the arc. */
  if (o.swing != null && o.swing > 0) {
    const sw = Math.min(1, o.swing);
    let ax: number, az: number;
    if (sw < 0.12) {
      // snap up-behind the head — fast anticipation
      const k = sw / 0.12;
      ax = _ground.a1x + (-2.55 - _ground.a1x) * k;
      az = _ground.a1z + (-0.55 - _ground.a1z) * k;
    } else if (sw < 0.35) {
      // the strike — fast, accelerating chop down/forward (damage lands here)
      const k = (sw - 0.12) / 0.23;
      ax = -2.55 + (1.1 + 2.55) * k * k;
      az = -0.55 + 0.72 * k;
    } else {
      // settle back into the stride pose
      const k = sstep(0, 1, (sw - 0.35) / 0.65);
      ax = 1.1 + (_ground.a1x - 1.1) * k;
      az = 0.17 + (_ground.a1z - 0.17) * k;
    }
    arms[1].rotation.x = ax;
    arms[1].rotation.z = az;
    // torso twists into the blow, left arm swings for balance
    body.rotation.y += Math.sin(sw * Math.PI) * -0.3;
    arms[0].rotation.x = _ground.a0x + Math.sin(sw * Math.PI) * 0.55;
    // 💥 weight — the whole body dips into the strike and the eyes lock on:
    // sells the impact of every axe chop / hammer smash / claw swipe
    const strikeK = Math.min(1, sw / 0.35);
    body.position.y -= Math.sin(strikeK * Math.PI) * 0.07;
    head.rotation.x += Math.sin(sw * Math.PI) * 0.24;
  }
}

/* ------------------------------------------------------------------ */
/* Animals — cute cartoon quadrupeds, merged to ~6 draw calls          */
/* ------------------------------------------------------------------ */
export type AnimalKind3 = "cow" | "chicken" | "deer" | "monkey" | "dog";

/** Dog/zombie-dog coat — fur + muzzle shading, optional saddle-back patch. */
interface DogCoat { fur: string; muzzle: string; belly: string; saddle?: string }
/** Cow/deer/chicken/monkey coat — base + dark accent, optional face patch. */
interface QuadCoat { c: string; dark: string; belly: string; face?: string }

/** 🐕 street-dog coat variants — every stray looks a little different
 *  (golden lab · shepherd saddle · dark stray · grey · patched white) */
const DOG_COATS: DogCoat[] = [
  { fur: "#c99a4e", muzzle: "#e2c48a", belly: "#e2c48a" },                    // golden labrador
  { fur: "#8a6a48", muzzle: "#b59772", belly: "#c8b088", saddle: "#3d3428" }, // shepherd saddle
  { fur: "#6b4a30", muzzle: "#8a6a4a", belly: "#8a6a4a" },                    // dark brown stray
  { fur: "#b9b3ac", muzzle: "#d8d4cd", belly: "#e8e4dc" },                    // grey
  { fur: "#efe9df", muzzle: "#f7f2e8", belly: "#f7f2e8", saddle: "#8a6a48" }, // white + brown patches
];
/** 🧟 rot palettes for the zombie hounds — sickly but READABLE in the dark.
 *  The first pass used near-black rot greens that vanished into the night
 *  fog (player: "can not see them") — these sit two steps lighter so the
 *  moonlit silhouette + red eyes read from a full street away.          */
const ZOM_COATS: DogCoat[] = [
  { fur: "#8aa86a", muzzle: "#5e7345", belly: "#6d854f" },
  { fur: "#7d9a5f", muzzle: "#55683e", belly: "#64794a" },
  { fur: "#91a873", muzzle: "#627449", belly: "#6f8753" },
  { fur: "#84a068", muzzle: "#5a6d44", belly: "#69804f" },
  { fur: "#8ca26f", muzzle: "#5f7148", belly: "#70855a" },
];

/** 🐄🦌🐔🐒 per-kind coat variants — the SAME per-animal variety the stray
 *  dogs got. The Animals renderer passes each creature's `variant` index, so
 *  no two herds look cloned: four cows, four hens, three deer, three monkeys. */
const ANIMAL_COATS: Record<string, QuadCoat[]> = {
  cow: [
    { c: "#f7f2e8", dark: "#3a3a3a", belly: "#f7f2e8" },  // classic holstein — white + black patches
    { c: "#c98a4b", dark: "#7a4a26", belly: "#e0c8a8" },  // jersey brown
    { c: "#5a5a64", dark: "#34343c", belly: "#5a5a64" },  // blue-grey bull
    { c: "#e8d5b0", dark: "#8a5a3a", belly: "#e8d5b0" },  // sandy
  ],
  deer: [
    { c: "#c98a4b", dark: "#8a5a2b", belly: "#e8d5b0" },   // classic red deer
    { c: "#a86a38", dark: "#6a4426", belly: "#d8b890" },   // dark russet
    { c: "#e0b880", dark: "#9a7a48", belly: "#f0e0c0" },   // pale fallow
  ],
  chicken: [
    { c: "#fff3d6", dark: "#ffb347", belly: "#fff3d6" },   // white hen
    { c: "#c98a4b", dark: "#e0a050", belly: "#e8c8a0" },   // brown hen
    { c: "#45454e", dark: "#e0a050", belly: "#5a5a64" },   // black hen
    { c: "#e8e0d0", dark: "#d0483a", belly: "#f0ead8" },   // speckled sussex
  ],
  monkey: [
    { c: "#8a5a3a", dark: "#6a4426", belly: "#d8b088", face: "#d8b088" },
    { c: "#5f4a36", dark: "#42332a", belly: "#c8a878", face: "#c8a878" },  // dusky
    { c: "#a87850", dark: "#7a5236", belly: "#e0c098", face: "#e0c098" },  // golden
  ],
};

export function buildAnimal(kind: AnimalKind3, variant = 0, zom = false): THREE.Group {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const rig: { legs: THREE.Group[]; head: THREE.Group; body: THREE.Group; tail?: THREE.Group; wings?: THREE.Group[] } = {
    legs: [], head: new THREE.Group(), body,
  };

  // Split per branch so each side reads its own typed coat — the dog branch
  // gets a DogCoat, every other kind a QuadCoat (same objects the old single
  // `coat` union held for each kind; selection logic is unchanged).
  const dogCoat = kind === "dog"
    ? (zom ? ZOM_COATS[variant % ZOM_COATS.length] : DOG_COATS[variant % DOG_COATS.length])
    : null;
  const quadCoat = kind === "dog"
    ? null
    : ANIMAL_COATS[kind] ? ANIMAL_COATS[kind][variant % ANIMAL_COATS[kind].length] : null;
  // 🐕 the dog shape is built per-variant — non-dog kinds pick a coat variant
  const conf = kind === "dog"
    ? { c: dogCoat!.fur, s: 1.06, headY: 0.72, headZ: 0.92 }
    : {
        cow: { c: quadCoat!.c, s: 1.7, headY: 0.95, headZ: 0.85 },
        chicken: { c: quadCoat!.c, s: 1.15, headY: 0.5, headZ: 0.4 }, // 📏 bumped — was ankle-height invisible next to survivors
        deer: { c: quadCoat!.c, s: 1.45, headY: 1.0, headZ: 0.8 },
        monkey: { c: quadCoat!.c, s: 1.2, headY: 0.75, headZ: 0.55 },
      }[kind];
  const dark = kind === "dog" ? dogCoat!.muzzle : quadCoat!.dark;
  const belly = kind === "dog" ? dogCoat!.belly : quadCoat!.belly;

  const bToon = new Bucket(), bUnlit = new Bucket();
  const legB: Bucket[] = [new Bucket(), new Bucket(), new Bucket(), new Bucket()];

  if (kind === "dog") {
    // 🐕 realistic stray silhouette — a LONG deep chest tapering to a tucked
    // waist, high shoulders, slim legs and a raised curved tail
    bToon.add(sphere(0.5, 12, 9), conf.c, false, 0, 0.62, -0.04, 0, 0, 0, 0.72, 0.72, 1.5);  // main barrel
    bToon.add(sphere(0.34, 10, 8), conf.c, false, 0, 0.68, 0.44, 0, 0, 0, 0.98, 0.92, 0.85);  // deep chest
    bToon.add(sphere(0.2, 8, 6), belly, false, 0, 0.48, 0.08, 0, 0, 0, 0.85, 0.5, 1.25);      // belly line
    bToon.add(sphere(0.26, 9, 7), conf.c, false, 0, 0.66, -0.5, 0, 0, 0, 0.8, 0.78, 0.7);     // rump
    if (dogCoat?.saddle) {
      // shepherd saddle / brown patches lying over the back
      bToon.add(sphere(0.3, 9, 7), dogCoat.saddle, false, 0, 0.82, -0.06, 0, 0, 0, 0.78, 0.38, 1.2);
      bToon.add(sphere(0.16, 7, 5), dogCoat.saddle, false, 0, 0.78, 0.34, 0, 0, 0, 0.72, 0.38, 0.7);
    }
  } else {
    bToon.add(sphere(0.5, 10, 8), conf.c, false, 0, 0.62, 0, 0, 0, 0, 0.85, 0.75, 1.15);
    bToon.add(sphere(0.36, 10, 8), belly, false, 0, 0.48, 0.12, 0, 0, 0, 0.7, 0.55, 0.9);
  }

  const head = new THREE.Group();
  head.position.set(0, conf.headY, conf.headZ);
  body.add(head);
  const hToon = new Bucket(), hUnlit = new Bucket();

  if (kind === "dog") {
    // 🐕 a real dog head: rounded skull + long muzzle + black nose
    hToon.add(sphere(0.26, 12, 9), conf.c, false, 0, 0, 0, 0, 0, 0, 0.94, 0.88, 0.92);
    hToon.add(sphere(0.14, 9, 7), dogCoat!.muzzle, false, 0, -0.07, 0.24, 0, 0, 0, 0.85, 0.72, 1.7);
    hToon.add(sphere(0.055, 7, 5), "#241d18", false, 0, -0.03, 0.47);                         // nose
    hUnlit.add(torus(0.05, 0.01, Math.PI), SMILE, true, 0, -0.19, 0.38, 0, 0, Math.PI);       // mouth
    if (zom) {
      // 🧟 blood around the muzzle + a drip
      hToon.add(sphere(0.075, 7, 5), "#7a1210", false, 0, -0.14, 0.42, 0, 0, 0, 1.2, 0.7, 0.9);
      hToon.add(sphere(0.022, 5, 4), "#7a1210", false, 0.03, -0.25, 0.44);
    }
    // erect pointed ears — one torn when rotten
    for (const s of [-1, 1]) {
      const torn = zom && s < 0;
      hToon.add(cone(torn ? 0.055 : 0.075, torn ? 0.13 : 0.23, 5), torn ? "#3a4230" : dark, false,
        s * 0.17, 0.26, -0.02, -0.14, 0, s * 0.3);
    }
    // warm brown dog eyes… or glowing red coals when the dark owns them
    // (🧟 oversized 2× — the eyes are the only thing that reads at 40u in fog)
    for (const s of [-1, 1]) {
      if (zom) {
        hUnlit.add(sphere(0.095, 8, 6), "#ff3020", true, s * 0.13, 0.05, 0.21);
        hUnlit.add(sphere(0.038, 5, 4), "#ffd8b0", true, s * 0.14, 0.062, 0.262);
      } else {
        hUnlit.add(sphere(0.055, 8, 6), "#5a3b1e", true, s * 0.13, 0.06, 0.21);
        hUnlit.add(sphere(0.014, 5, 4), GLINT, true, s * 0.15, 0.085, 0.25);
      }
    }
  } else {
    hToon.add(sphere(0.3, 12, 9), conf.c, false, 0, 0, 0, 0, 0, 0, 0.95, 0.9, 1);
    hToon.add(sphere(0.16, 8, 6), kind === "cow" ? "#ffc0cb" : belly, false, 0, -0.08, 0.24, 0, 0, 0, 1, 0.75, 0.8);
    // nostrils + a tiny smile for the furry kinds
    if (kind !== "chicken") {
      hToon.add(sphere(0.024, 5, 4), dark, false, -0.055, -0.12, 0.33);
      hToon.add(sphere(0.024, 5, 4), dark, false, 0.055, -0.12, 0.33);
      hUnlit.add(torus(0.045, 0.011, Math.PI), SMILE, true, 0, -0.155, 0.3, 0, 0, Math.PI);
    }
    // big cartoon eyes with glints
    for (const s of [-1, 1]) {
      hUnlit.add(sphere(0.082, 8, 6), "#ffffff", true, s * 0.14, 0.1, 0.22, 0, 0, 0, 1, 1.25, 0.55);
      hUnlit.add(sphere(0.04, 6, 5), EYE_B, true, s * 0.145, 0.105, 0.272);
      hUnlit.add(sphere(0.014, 5, 4), GLINT, true, s * 0.16, 0.135, 0.288);
    }
  }

  if (kind === "dog" && zom) {
    // 🧟 exposed ribs poking through the rotten fur
    for (const zi of [-0.18, -0.02, 0.14]) {
      bToon.add(capsule(0.02, 0.3), "#d8d0bc", false, -0.36, 0.6, zi, 0, 0, Math.PI / 2, 1, 1, 1.6);
    }
    // a torn patch of hide showing on the flank
    bToon.add(sphere(0.16, 7, 5), "#2f3a27", false, -0.42, 0.68, 0.28, 0, 0, 0, 0.5, 0.7, 0.9);
  }
  if (kind === "cow") {
    // curved horns + soft ears
    for (const s of [-1, 1]) {
      hToon.add(cone(0.055, 0.17, 6), "#e8e0d0", false, s * 0.22, 0.27, 0, 0, 0, s * 0.85);
      hToon.add(sphere(0.09, 6, 5), quadCoat!.dark, false, s * 0.3, 0.06, -0.02, 0, 0, 0, 0.4, 0.85, 0.6);
    }
    // irregular hide spots — in the coat's own patch colour
    const spots: [number, number, number, number][] = [
      [0.28, 0.84, 0.18, 0.15], [-0.3, 0.76, -0.1, 0.17], [0.05, 0.88, -0.34, 0.13],
      [-0.18, 0.86, 0.3, 0.11], [0.22, 0.66, -0.28, 0.1], [-0.04, 0.62, 0.42, 0.09],
    ];
    for (const [sx, sy, sz, r] of spots) bToon.add(sphere(r, 7, 5), quadCoat!.dark, false, sx, sy, sz, 0, 0, 0, 1, 0.55, 1.1);
    // party collar + bell
    bToon.add(torus(0.24, 0.045, Math.PI * 2), "#e0483a", false, 0, 0.72, 0.5, -Math.PI / 2, 0, 0);
    bToon.add(sphere(0.085, 8, 6), GOLD, false, 0, 0.5, 0.64);
  }
  if (kind === "deer") {
    // branched antlers + long oval ears — antler shade follows the coat
    for (const s of [-1, 1]) {
      hToon.add(cone(0.035, 0.34, 5), quadCoat!.dark, false, s * 0.13, 0.44, -0.02, 0, 0, s * 0.4);
      hToon.add(cone(0.024, 0.2, 5), quadCoat!.dark, false, s * 0.21, 0.5, -0.04, -0.35, 0, s * 0.95);
      hToon.add(sphere(0.09, 6, 5), quadCoat!.dark, false, s * 0.27, 0.14, -0.04, 0, 0, 0, 0.4, 1.05, 0.55);
    }
    // fawn spots along the spine
    const dsp: [number, number, number][] = [[0.09, 0.9, 0.08], [-0.1, 0.92, -0.06], [0.12, 0.88, -0.22], [-0.14, 0.85, 0.14], [0.05, 0.93, -0.32]];
    for (const [sx, sy, sz] of dsp) bToon.add(sphere(0.055, 6, 5), "#fff6e8", false, sx, sy, sz, 0, 0, 0, 1, 0.55, 1.25);
  }
  if (kind === "monkey") {
    hToon.add(sphere(0.18, 8, 6), quadCoat!.face ?? "#d8b088", false, 0, 0, 0.18, 0, 0, 0, 0.8, 0.8, 0.6);
    // round saucer ears
    for (const s of [-1, 1]) {
      hToon.add(sphere(0.1, 6, 5), dark, false, s * 0.3, 0.04, -0.02, 0, 0, 0, 0.35, 0.95, 0.65);
      hToon.add(sphere(0.05, 6, 5), quadCoat!.face ?? "#d8b088", false, s * 0.33, 0.04, 0.03, 0, 0, 0, 0.35, 0.6, 0.5);
    }
    // warm belly patch
    bToon.add(sphere(0.22, 8, 6), quadCoat!.face ?? "#d8b088", false, 0, 0.56, 0.3, 0, 0, 0, 0.8, 0.95, 0.6);
  }
  if (kind === "chicken") {
    // comb now sits ON the head (three bumps), beak + wattle
    hToon.add(sphere(0.075, 6, 5), "#e8443a", false, 0, 0.27, 0.08);
    hToon.add(sphere(0.062, 6, 5), "#e8443a", false, 0, 0.28, -0.02);
    hToon.add(sphere(0.05, 6, 5), "#e8443a", false, 0, 0.25, -0.11);
    hToon.add(cone(0.05, 0.18, 5), "#ffb347", false, 0, -0.04, 0.4, Math.PI / 2);
    hToon.add(sphere(0.05, 6, 5), "#e0483a", false, 0, -0.18, 0.33);
    // fan of tail feathers
    bToon.add(cone(0.075, 0.32, 5), "#f0e6c8", false, 0, 0.84, -0.42, -0.55, 0, 0);
    bToon.add(cone(0.06, 0.26, 5), "#e0d5b8", false, -0.12, 0.8, -0.4, -0.6, 0, 0.5);
    bToon.add(cone(0.06, 0.26, 5), "#e0d5b8", false, 0.12, 0.8, -0.4, -0.6, 0, -0.5);
  }
  const legOff: [number, number][] = kind === "dog"
    ? [[-0.17, 0.42], [0.17, 0.42], [-0.17, -0.42], [0.17, -0.42]]   // slim dog stance
    : [[-0.24, 0.34], [0.24, 0.34], [-0.24, -0.34], [0.24, -0.34]];
  legOff.forEach(([x, z], i) => {
    if (kind === "chicken") legB[i].add(capsule(0.05, 0.3), "#ffb347", false, 0, -0.2, 0);
    else if (kind === "dog") {
      legB[i].add(capsule(0.055, 0.32), dark, false, 0, -0.18, 0);
      legB[i].add(sphere(0.075, 6, 5), dark, false, 0, -0.38, 0.03);  // little paw
    }
    else legB[i].add(capsule(0.075, 0.3), dark, false, 0, -0.2, 0);
  });

  legOff.forEach(([x, z], i) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.5, z);
    const m = legB[i].mesh("toon");
    if (m) leg.add(m);
    body.add(leg);
    rig.legs.push(leg);
  });

  // animatable tails (cow swish, deer flick, monkey curl, dog wag)
  if (kind === "cow" || kind === "deer" || kind === "monkey" || kind === "dog") {
    const tail = new THREE.Group();
    const tB = new Bucket();
    if (kind === "cow") {
      tB.add(capsule(0.035, 0.28), dark, false, 0, -0.17, -0.05, 0.5, 0, 0);
      tB.add(sphere(0.07, 6, 5), dark, false, 0, -0.34, -0.14);
      tail.position.set(0, 0.8, -0.42);
    } else if (kind === "deer") {
      tB.add(sphere(0.09, 6, 5), "#fff6e8", false, 0, -0.06, -0.05, 0, 0, 0, 0.75, 1.15, 0.6);
      tail.position.set(0, 0.84, -0.44);
    } else if (kind === "dog") {
      // raised, curved dog tail — a happy wag needs something to wag
      tB.add(capsule(0.042, 0.26), dark, false, 0, 0.1, -0.07, 0.85, 0, 0);
      tB.add(sphere(0.055, 6, 5), dogCoat!.muzzle, false, 0, 0.26, -0.14);
      tail.position.set(0, 0.72, -0.52);
    } else {
      const pts: [number, number, number, number][] = [[0, 0.07, -0.06, 0.055], [0, 0.23, -0.1, 0.05], [0, 0.37, -0.06, 0.045], [0, 0.45, 0.06, 0.04], [0, 0.43, 0.18, 0.034]];
      for (const [px, py, pz, r] of pts) tB.add(sphere(r, 6, 5), dark, false, px, py, pz);
      tail.position.set(0, 0.76, -0.4);
    }
    const tm = tB.mesh("toon");
    if (tm) tail.add(tm);
    body.add(tail);
    rig.tail = tail;
  }

  // chicken wings — separate pivots so they can flap
  if (kind === "chicken") {
    const wings: THREE.Group[] = [];
    for (const s of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(s * 0.3, 0.72, 0.02);
      const wB = new Bucket();
      wB.add(sphere(0.17, 8, 6), "#f7eecb", false, 0, -0.09, 0, 0, 0, 0, 0.4, 1, 1.25);
      const wm = wB.mesh("toon");
      if (wm) wing.add(wm);
      body.add(wing);
      wings.push(wing);
    }
    rig.wings = wings;
  }

  const bm = bToon.mesh("toon"); if (bm) body.add(bm);
  const hm = hToon.mesh("toon"); if (hm) head.add(hm);
  const hu = hUnlit.mesh("basic"); if (hu) head.add(hu);

  root.scale.setScalar(conf.s);
  root.userData.rig = rig;
  root.userData.kind = kind;
  if (zom) root.userData.zom = true;
  return root;
}

/** 🧟 zombie hound — the night form of a stray. Same bones, rotting flesh. */
export function buildZombieDog(variant = 0): THREE.Group {
  return buildAnimal("dog", variant, true);
}

export function poseAnimal(g: THREE.Object3D, speed: number, t: number, phase = 0) {
  const rig = g.userData.rig as {
    legs: THREE.Group[]; head: THREE.Group; body: THREE.Group; tail?: THREE.Group; wings?: THREE.Group[];
  } | undefined;
  if (!rig) return;
  const kind = g.userData.kind as AnimalKind3 | undefined;
  const zdog = kind === "dog" && g.userData.zom === true; // 🧟 zombie hound posture

  // integrated stride phase (same fix as poseCharacter — no phase jumps
  // when the animal speeds up / slows down)
  const st = (g.userData.gait ??= { lastT: t, ph: phase, idle: 0 });
  const dt = Math.min(0.1, Math.max(0, t - st.lastT));
  st.lastT = t;
  st.ph += dt * (6 + speed * 2);
  const sp = Math.min(1.4, speed / 3.5);
  // how long the animal has stood still — long enough → start grazing
  st.idle = speed < 0.5 ? Math.min(120, st.idle + dt) : 0;
  const graze = sstep(1.6, 2.6, st.idle);
  const gp = st.idle;

  // diagonal trot + gallop bounce + running lean
  const k = Math.sin(st.ph) * sp * 0.7;
  rig.legs.forEach((l, i) => { l.rotation.x = (i % 2 === 0 ? k : -k) * (i < 2 ? 1 : -1); });
  const hop = Math.abs(Math.cos(st.ph));
  const breath = (1 - graze) * Math.sin(t * 2.1 + phase);
  rig.body.position.y = hop * 0.05 * sp + breath * 0.012;
  rig.body.rotation.x = sp * 0.09 * (1 - graze) + (kind === "chicken" ? graze * 0.2 : 0)
    + (zdog ? 0.14 + Math.sin(t * 2.3 + phase) * 0.02 : 0); // 🧟 arched hunt-back
  rig.body.scale.set(1 - breath * 0.008, 1 + breath * 0.014, 1 - breath * 0.008);

  // head — stride bob + curious look-around, or dips down to graze / peck
  let dip = 0;
  if (graze > 0) {
    const cyc = kind === "chicken"
      ? Math.max(0, Math.sin(gp * 5.2))                              // quick pecks
      : Math.pow(Math.max(0, Math.sin(gp * 1.7 - 0.4)), 1.5);        // slow graze
    dip = cyc * (kind === "chicken" ? 0.75 : 0.95) * graze;
  }
  rig.head.rotation.x = -hop * 0.045 * sp * (1 - graze) + dip + (zdog ? -0.14 : 0); // 🧟 head low, stalking
  rig.head.rotation.y = zdog
    ? Math.sin(t * 3.1 + phase) * 0.2 + Math.sin(t * 7.7 + phase * 3) * 0.05       // twitchy snap-around
    : (Math.sin(t * 0.55 + phase) * 0.3 + Math.sin(t * 0.23 + phase * 2) * 0.12) * (1 - graze) * (1 - sp * 0.55);
  rig.head.rotation.z = Math.sin(t * 0.9 + phase) * 0.05 * (1 - graze);

  // tail — lazy sway while grazing, happy wag on the move, stiff when rotten
  if (rig.tail) {
    if (zdog) {
      rig.tail.rotation.y = Math.sin(t * 1.1 + phase) * 0.06;  // a rigid, slow twitch
      rig.tail.rotation.x = 0.25;                               // held low & straight
    } else {
      rig.tail.rotation.y = Math.sin(t * (graze > 0.5 ? 1.3 : 2.6 + sp * 2.4) + phase) * (graze > 0.5 ? 0.22 : 0.28 + sp * 0.2);
      rig.tail.rotation.x = hop * 0.1 * sp;
    }
  }

  // chicken wings — folded flutter at rest, rapid flap while running
  if (rig.wings) {
    const flap = sp > 0.25
      ? 0.3 + Math.abs(Math.sin(t * 21 + phase)) * 0.75
      : Math.max(0, Math.sin(t * 1.6 + phase)) * 0.18;
    rig.wings[0].rotation.z = -flap;
    rig.wings[1].rotation.z = flap;
  }
}

/* ------------------------------------------------------------------ */
/* Props: cash pile, food pickup, help bubble, name tag               */
/* ------------------------------------------------------------------ */
const _bucket = new Bucket();

/** Merged vertex-coloured 💰 cash-pile geometry (for instanced rendering) —
 *  a banded banknote bundle with loose notes and two gold coins. Replaces the
 *  old vote token: in 7Nights the town runs on MONEY. */
export function voteTokenGeometry(): THREE.BufferGeometry {
  _bucket.add(box(0.52, 0.16, 0.3), "#2f9e57", true, 0, 0.09, 0);                            // note stack
  _bucket.add(box(0.2, 0.18, 0.32), "#e6f7ec", true, 0, 0.09, 0);                            // paper band
  _bucket.add(box(0.54, 0.05, 0.32), "#41b76f", true, 0.03, 0.2, 0.02, 0.14, 0.1, 0.06);     // loose note on top
  _bucket.add(sphere(0.13, 12, 8), GOLD, true, 0.28, 0.06, 0.17, 0, 0, 0, 1, 0.45, 1);       // gold coin
  _bucket.add(sphere(0.1, 10, 8), "#e8b028", true, -0.25, 0.05, -0.15, 0, 0, 0, 1, 0.5, 1);  // second coin
  return _bucket.mesh("basic")!.geometry;
}

/**
 * Merged vertex-coloured food geometry — a distinct hand-modelled mini-food per
 * ITEMS def (apple, chocolate, cake, banana, first-aid kit, juice, power drink).
 * Models stand ~0.5u tall and are rendered via InstancedMesh.
 */
export function foodGeometry(def: number): THREE.BufferGeometry {
  const kind = ITEMS[def]?.name ?? "";
  if (kind === "Apple") {
    // crisp red apple — a plump sphere with a stem, leaf and a little glint
    _bucket.add(sphere(0.26, 12, 10), "#e0483a", false, 0, 0, 0, 0, 0, 0, 1, 0.92, 0.95);
    _bucket.add(cyl(0.026, 0.036, 0.15, 6), "#6b4a24", false, 0, 0.28, 0);
    _bucket.add(sphere(0.09, 6, 4), "#4f9e3c", false, 0.12, 0.33, 0, 0, 0, -0.55, 1.7, 0.16, 0.6);
    _bucket.add(sphere(0.03, 5, 4), "#ffffff", true, -0.1, 0.12, 0.17); // glint
  } else if (kind === "Chocolate") {
    // dark chocolate bar — studded squares with a torn silver foil wrap
    _bucket.add(box(0.44, 0.09, 0.3), "#4a2c17", false, 0, 0.045, 0);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      _bucket.add(box(0.11, 0.035, 0.075), "#5d3a20", false, -0.145 + c * 0.145, 0.1, -0.07 + r * 0.14);
    }
    _bucket.add(box(0.16, 0.12, 0.34), "#c8ccd4", true, -0.28, 0.06, 0); // torn foil end
  } else if (kind === "Cake") {
    // party cake slice — a strawberry wedge with cream frosting and a cherry
    _bucket.add(cyl(0.24, 0.24, 0.46, 3), "#f4c17a", false, 0.02, 0.13, 0, 0, 0, Math.PI / 2); // sponge
    _bucket.add(cyl(0.245, 0.245, 0.2, 3), "#fff4ec", false, 0.02, 0.2, 0, 0, 0, Math.PI / 2); // cream layer
    _bucket.add(cyl(0.24, 0.24, 0.07, 3), "#f8b9d4", false, 0.02, 0.27, 0, 0, 0, Math.PI / 2); // icing top
    _bucket.add(sphere(0.07, 8, 6), "#e0483a", false, 0.02, 0.34, 0.05); // cherry
    _bucket.add(cyl(0.014, 0.014, 0.08, 5), "#6b4a24", false, 0.02, 0.42, 0.05); // cherry stem
  } else if (kind === "Banana") {
    // a pair of ripe bananas — curved yellow arcs with brown tips
    _bucket.add(torus(0.22, 0.06, Math.PI * 0.82), "#ffd24a", false, 0, 0.07, 0, Math.PI / 2, 0, 0);
    _bucket.add(sphere(0.045, 5, 4), "#7a5a24", true, 0.22, 0.07, 0);
    _bucket.add(sphere(0.045, 5, 4), "#7a5a24", true, -0.196, 0.07, -0.104);
    _bucket.add(torus(0.18, 0.055, Math.PI * 0.82), "#ffe07a", false, -0.06, 0.07, 0.09, Math.PI / 2, 0, 0.5);
    _bucket.add(sphere(0.04, 5, 4), "#7a5a24", true, 0.11, 0.07, 0.09);
  } else if (kind === "First-aid kit") {
    // white case, red cross, carry handle and a latch
    _bucket.add(box(0.42, 0.3, 0.2), "#ffffff", true);
    _bucket.add(box(0.13, 0.045, 0.21), "#e0483a", true);
    _bucket.add(box(0.045, 0.15, 0.21), "#e0483a", true);
    _bucket.add(torus(0.07, 0.02, Math.PI), "#b8bcc4", true, 0, 0.19, 0, 0, 0, 0); // handle
    _bucket.add(box(0.06, 0.05, 0.02), "#f5c518", true, 0.17, 0.04, 0.1); // latch
  } else if (kind === "Juice") {
    // juice box — orange carton, white cap band and a bent straw
    _bucket.add(box(0.24, 0.36, 0.24), "#ffa726", false, 0, 0.18, 0);
    _bucket.add(box(0.26, 0.07, 0.26), "#fff4ec", true, 0, 0.325, 0); // cap band
    _bucket.add(sphere(0.09, 6, 4), "#ff6b35", false, 0, 0.18, 0.125); // fruit label
    _bucket.add(cyl(0.022, 0.022, 0.3, 6), "#ff5a8a", false, 0.06, 0.44, 0, 0, 0, 0.18); // straw
  } else {
    // power drink — teal soda can with a silver lid, pull-tab and a lightning label
    _bucket.add(cyl(0.13, 0.13, 0.34, 12), "#38e0c8", false, 0, 0.17, 0);
    _bucket.add(cyl(0.135, 0.135, 0.025, 12), "#c8ccd4", true, 0, 0.345, 0); // lid
    _bucket.add(box(0.05, 0.012, 0.02), "#8a8f98", true, 0.03, 0.36, 0.02); // pull tab
    _bucket.add(box(0.055, 0.16, 0.012), "#fff4ec", true, 0, 0.17, 0.132); // label bolt
    _bucket.add(sphere(0.03, 5, 4), "#ffffff", true, -0.05, 0.24, 0.11); // glint
  }
  return _bucket.mesh("basic")!.geometry;
}

/** Shared transparent blob-shadow material (for the instanced shadow pass). */
export function shadowMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false });
}

/** Shared vertex-coloured unlit material (instanced props). */
export function basicVertexMaterial(): THREE.MeshBasicMaterial {
  return basicVC();
}

/** Group-based food model (matches foodGeometry — used for non-instanced spots). */
export function buildFood(def: number): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.Mesh(foodGeometry(def), basicVC());
  g.add(m);
  return g;
}

let bubbleTex: THREE.CanvasTexture | null = null;
export function helpBubble(): THREE.Sprite {
  if (!bubbleTex) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#e0483a";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(64, 58, 44, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(52, 96); ctx.lineTo(64, 122); ctx.lineTo(76, 96);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.fillStyle = "#e0483a";
    ctx.font = "bold 64px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("!", 64, 60);
    bubbleTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, transparent: true, depthWrite: false }));
  s.scale.set(0.9, 0.9, 1);
  return s;
}

const tagCache = new Map<string, THREE.CanvasTexture>();
export function nameTag(text: string, bg = "rgba(20,24,40,0.72)"): THREE.Sprite {
  let tex = tagCache.get(text);
  if (!tex) {
    const c = document.createElement("canvas");
    const ctx0 = c.getContext("2d")!;
    ctx0.font = "bold 44px system-ui, sans-serif";
    const w = Math.ceil(ctx0.measureText(text).width) + 36;
    c.width = w; c.height = 64;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = bg;
    const r = 18;
    ctx.beginPath();
    ctx.roundRect(2, 2, w - 4, 60, r);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 44px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, 34);
    tex = new THREE.CanvasTexture(c);
    tagCache.set(text, tex);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set((tex.image.width / 64) * 0.5, 0.5, 1);
  return s;
}
