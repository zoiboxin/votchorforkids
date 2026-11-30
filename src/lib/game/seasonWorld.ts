/**
 * 🗺️ SEASON WORLDGEN — the themed battle-royale arenas.
 *
 * Every season (see seasons.ts) generates its own arena: a capital town at
 * the heart, ring roads and eight radials threading the map, 17 named POIs
 * (villages, landmarks, farms) dressed with the kit's vendored GLB pieces,
 * themed tree lines, boulder fields, camps, ponds and lamp-lit avenues. The
 * same deterministic stream builds physics (boxes/circles/grid) and the
 * renderer's placement lists, so what you see is what you collide with.
 *
 * The play field is a disc of `def.sizeKm / 2` km radius (S1 Christmas
 * Village is a tight 2×2 km village arena; every other season spans 4×4 km)
 * — walls, dropship route, safe-zone ladder and spawn rings all scale from
 * the MapInfo attached to the world (see mapInfo.ts).
 */
import { buildColliderGrid, type BoxCollider, type Building, type Car, type CircleCollider, type Rock, type Tree, type World, type Camp, type Flower, type Field, type Lamp, type Bench, type Sign, type Pond, type FloorProp } from "./worldgen";
import { mulberry32, range } from "./rng";
import { SEASON_ZONE_RADII, type MapInfo } from "./mapInfo";
import { CAR_ROOF_TOP, VEHICLE_AXLE, VEHICLE_AXLE_R, type Zone } from "./constants";
import { SEASON_BY_ID, type SeasonDef } from "./seasons";
import { SEASON_ASSETS, type SeasonAssetDef } from "./seasonAssets";

export interface SeasonPoi {
  name: string;
  x: number; z: number;
  /** keep-out radius (buildings + plaza) */
  r: number;
  /** terrain height the whole POI sits on */
  h: number;
  type: "capital" | "town" | "landmark" | "farm";
}

export interface RoadSeg {
  x1: number; z1: number; x2: number; z2: number; w: number;
  /** legacy flat profile (kept in sync = (h1+h2)/2) for non-seasonal readers */
  h: number;
  /** ⛰️ terrain height at each END — the road GRADES between them (chunk
   *  chains share endpoints, so the tarmac never terraces at chunk joints) */
  h1?: number; h2?: number;
}

/** the road surface height at parameter t∈[0,1] along a segment — the graded
 *  profile when the segment carries endpoint heights, else its flat legacy h */
export const roadProfileH = (seg: RoadSeg, t: number): number =>
  seg.h1 !== undefined && seg.h2 !== undefined
    ? seg.h1 + (seg.h2 - seg.h1) * t
    : seg.h;

/** one vendored kit piece placed in the world — the renderer spawns clones.
 *  `dy` lifts hung dressing (light runs, wreaths, stockings) off the ground. */
export interface GlbPlace {
  file: string; name: string;
  role: "building" | "landmark" | "tree" | "prop" | "gate" | "vehicle";
  x: number; z: number; rot: number; s: number; h: number;
  dy?: number;
}

export interface SeasonWorld extends World {
  map: MapInfo;
  seasonId: string;
  def: SeasonDef;
  pois: SeasonPoi[];
  roads: RoadSeg[];
  glb: GlbPlace[];
}

/* ---------------- ❄ snow & ice surface ---------------- */
const sm01 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0 = powder snow … 1 = bare glazed ice. Frozen ponds ~50-140 u across where a
 *  warped low-frequency field peaks, biased toward hollows (meltwater pools and
 *  refreezes). SHARED by the ground shader and the footstep surface lookup so
 *  what you see is what you hear. `h` = terrain height at the point.
 *  `clear` (0..1, see MapInfo.iceClear) keeps ice OFF roads, plazas and their
 *  verges — the glazed sheet used to run straight across the tarmac and read as
 *  a flooded road. */
export function snowIceMask(x: number, z: number, h: number, clear = 1): number {
  if (clear <= 0) return 0;
  const f = Math.sin(x * 0.0105 + Math.sin(z * 0.006) * 2.0) * Math.sin(z * 0.0128 - Math.cos(x * 0.0071) * 1.8)
          + 0.45 * Math.sin(x * 0.027 + 1.3) * Math.sin(z * 0.031 - 0.4);
  const low = 1 - sm01(-1.5, 1.5, h);
  return sm01(0.7, 0.88, f + low * 0.18) * clear;
}
/** distance from (x,z) to the nearest road EDGE (≤ 0 = on the tarmac) */
export function roadEdgeDist(segs: readonly { x1: number; z1: number; x2: number; z2: number; w: number }[], x: number, z: number): number {
  let best = Infinity;
  for (const seg of segs) {
    const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
    const L2 = vx * vx + vz * vz || 1;
    const t = Math.min(1, Math.max(0, ((x - seg.x1) * vx + (z - seg.z1) * vz) / L2));
    const d = Math.hypot(x - (seg.x1 + vx * t), z - (seg.z1 + vz * t)) - seg.w / 2;
    if (d < best) best = d;
  }
  return best;
}

/* ---------------- 🌄 terrain ---------------- */

const smooth01 = (k: number) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };

/** rolling hills for the big arenas — cheap (5 sin pairs + a valley carve),
 *  flat near POIs & roads. The layered octaves read as REAL countryside:
 *  broad ridges (~600 u wavelength), rolling mounds (~180 u) and a fine bumpy
 *  skin (~55 u) — mountains stay in the rim band, villages stay buildable. */
function makeSeasonTerrain(pois: SeasonPoi[], roads: RoadSeg[], wallR: number, snow = false, v: { ox: number; oz: number; amp: number } = { ox: 0, oz: 0, amp: 1 }) {
  /* ❄ wind-sculpted SNOW DRIFTS — snow seasons only. Real snowfields are never
   * flat: the wind piles sharp-crested drifts (sastrugi) with soft hollows in
   * between. Domain-warped ridged waves (~45–110 u apart, well above the ground
   * mesh's ~9 u grid so every crest is resolved) add ≈ ±0.6 u of relief. This
   * is part of the SHARED terrain function — the mesh, the soles of every soul
   * and the cars all ride it — and POI plateaus / road profiles still flatten
   * it where the village needs level ground. */
  const ridge = (u: number) => 1 - Math.abs(Math.sin(u)); // soft valleys, crisp crests
  const drifts = (x: number, z: number) => {
    const wx = x + 38 * Math.sin(z * 0.011 + 0.7), wz = z + 38 * Math.sin(x * 0.009 - 1.2);
    return 0.52 * (ridge(wx * 0.047 + wz * 0.026 + 0.9) - 0.5)
         + 0.26 * (ridge(wz * 0.083 - wx * 0.031 + 2.1) - 0.5)
         + 0.1 * Math.sin(x * 0.131 + 0.4) * Math.sin(z * 0.117 - 0.9);
  };
  const base = (x: number, z: number) => (snow ? drifts(x, z) : 0) + v.amp * hills(x + v.ox, z + v.oz);
  const hills = (x: number, z: number) =>
    3.1 * Math.sin(x * 0.0031 + z * 0.0027) * Math.cos(x * 0.0018 - z * 0.0035) +
    1.55 * Math.sin(x * 0.0063 + 1.7) * Math.sin(z * 0.0057 + 0.6) +
    0.9 * Math.sin(x * 0.0115 - z * 0.0092 + 2.4) * Math.cos(x * 0.0071 + z * 0.0121) +
    0.5 * Math.sin(x * 0.0231 + z * 0.0197) * Math.sin(z * 0.0263 - 1.1) +
    0.18 * Math.sin(x * 0.0621 + 0.8) * Math.sin(z * 0.0553 - 0.4);
  const rimStart = wallR * 0.89, rimBand = wallR * 0.16;
  // ⛰️ the rim rises gently toward the wall so the boundary reads as hills —
  // part of the NATURAL ground: POI plateau heights & road endpoint profiles
  // bake it in (a village on the rim band sits on rimmed ground, flat)
  const rimmed = (x: number, z: number): number => {
    const h = base(x, z);
    const r = Math.hypot(x, z);
    return r > rimStart ? h + smooth01((r - rimStart) / rimBand) * 10 : h;
  };
  const terrain = (x: number, z: number): number => {
    let h = rimmed(x, z);
    // 🛣️ roads grade FIRST (their tarmac profile slopes between endpoint
    // heights — one flat strip would trench through the hills like a canal,
    // and per-chunk flat heights would terrace at every chunk joint)
    for (const seg of roads) {
      const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
      const L2 = vx * vx + vz * vz || 1;
      let t = ((x - seg.x1) * vx + (z - seg.z1) * vz) / L2;
      if (t <= -0.05 || t >= 1.05) continue; // quick reject past the ends
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = seg.x1 + vx * t, cz = seg.z1 + vz * t;
      const d = Math.hypot(x - cx, z - cz);
      // 🛣️ a 12 u graded shoulder (was 2.5) — the ground eases from the tarmac
      // profile out to the wild terrain across a band the GROUND MESH can
      // actually resolve: the old razor-thin blend vanished between grid
      // vertices, so the rendered road floated above the land on a sheer cliff
      const half = seg.w / 2 + 12;
      if (d < half) {
        const rh = roadProfileH(seg, t);
        h = rh + (h - rh) * smooth01((d - seg.w / 2) / 12);
      }
    }
    // 🏘️ POIs sit on shared plateaus — applied AFTER the roads so a village
    // square stays truly flat (roads still grade into its skirt outside the
    // core, and stub roads end ON the plateau height anyway). The CLOSEST
    // POI relative to its size owns the point: overlapping village skirts
    // never fight over a plaza corner.
    let own: SeasonPoi | undefined, ownK = Infinity;
    for (const p of pois) {
      const dx = x - p.x, dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      const reach = (p.r + 8) * (p.r + 8);
      if (d2 < reach) {
        const k = Math.sqrt(d2) / p.r;
        if (k < ownK) { ownK = k; own = p; }
      }
    }
    if (own) h = own.h + (h - own.h) * smooth01((ownK - 0.55) / (0.45 + 8 / own.r));
    return h;
  };
  return { base: rimmed, terrain };
}

/** distance from a point to a road segment's centreline */
function roadDist(x: number, z: number, seg: RoadSeg): number {
  const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
  const L2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((x - seg.x1) * vx + (z - seg.z1) * vz) / L2));
  return Math.hypot(x - (seg.x1 + vx * t), z - (seg.z1 + vz * t));
}

/** approximate solid footprints for vendored kit pieces (half extents + height) */
function kitFootprint(role: GlbPlace["role"], rnd: () => number): { w: number; d: number; h: number; stand: boolean } {
  switch (role) {
    case "building": return { w: range(rnd, 3.8, 5.6), d: range(rnd, 3.8, 5.6), h: range(rnd, 6.5, 10), stand: true };
    case "landmark": return { w: range(rnd, 4.6, 7), d: range(rnd, 4.6, 7), h: range(rnd, 9, 14), stand: true };
    case "tree": return { w: 0.7, d: 0.7, h: 5, stand: false };
    default: return { w: range(rnd, 0.8, 1.3), d: range(rnd, 0.8, 1.3), h: 1.4, stand: false };
  }
}

const cache = new Map<string, SeasonWorld>();

/**
 * Build (and cache) a season arena. Deterministic per season id: every client
 * regenerates a byte-identical world (S1: 2×2 km · others: 4×4 km) with no
 * network exchange.
 */
export function generateSeasonWorld(seasonId: string): SeasonWorld {
  const hit = cache.get(seasonId);
  if (hit) return hit;
  const def = SEASON_BY_ID[seasonId] ?? SEASON_BY_ID.s1;
  const seed = 0x51ea50 ^ [...seasonId].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
  const rnd = mulberry32(seed);
  /* 🗺 per-season LAYOUT: every season past S1 turns the same village network by its own angles, pushes the middle ring in or out and re-seeds the hills, so the 26 arenas are different places (S1 keeps its tuned map). A separate RNG, so nothing else in the generator shifts. */
  const vr = mulberry32(seed ^ 0x9e3779b1);
  const own = seasonId !== "s1";
  const variant = own
    ? { rotA: range(vr, 0, Math.PI * 2), rotB: range(vr, 0, Math.PI * 2), rotC: range(vr, 0, Math.PI * 2), rotR: range(vr, 0, Math.PI / 4), bScale: range(vr, 0.86, 1.14), ox: range(vr, -4000, 4000), oz: range(vr, -4000, 4000), amp: range(vr, 0.75, 1.4) }
    : { rotA: 0, rotB: 0, rotC: 0, rotR: 0, bScale: 1, ox: 0, oz: 0, amp: 1 };
  const pal = def.pal;

  /* ---- arena scale: S1 is a tight 2×2 km village, the rest span 4×4 km.
   * Distances scale with K; POI footprints stay village-sized so the map
   * reads DENSER, not simply smaller. ---- */
  const KM = def.sizeKm ?? 4;
  const K = KM / 4;
  const WALL_R = 2000 * K;

  /* ---- POI layout: capital + 3 rings of named settlements ----
   * Footprints tighten on small arenas (PR = clamp(K, 0.62, 1)): S1's 2×2 km
   * map keeps village-SIZED villages — a capital plaza that spans a 260 m
   * circle reads as an empty field, not a town. */
  const PR = Math.max(0.62, Math.min(1, K));
  const names = def.poiNames;
  const pois: SeasonPoi[] = [];
  const pushPoi = (name: string, x: number, z: number, r: number, type: SeasonPoi["type"]) =>
    pois.push({ name, x, z, r: r * PR, h: 0, type }); // h filled after terrain exists
  pushPoi(names[0] ?? "Capital", 0, 0, 130, "capital");
  const ringA: [number, SeasonPoi["type"], number][] = [
    [520, "town", 62], [520 + 90, "town", 58], [520 + 180, "town", 60], [520 + 270, "town", 56],
  ];
  const ringB: [number, SeasonPoi["type"], number][] = [
    [1080, "town", 66], [1080 + 60, "landmark", 58], [1080 + 120, "farm", 62],
    [1080 + 180, "town", 60], [1080 + 240, "landmark", 54], [1080 + 300, "farm", 64],
  ];
  const ringC: [number, SeasonPoi["type"], number][] = [
    [1620, "landmark", 60], [1620 + 60, "town", 56], [1620 + 120, "landmark", 52],
    [1620 + 180, "town", 58], [1620 + 240, "landmark", 52], [1620 + 300, "town", 54],
  ];
  let ni = 1;
  const nameNext = () => names[ni++ % names.length] ?? `Settlement ${ni}`;
  /* 🛣 ring A and ring C towns used to be centred EXACTLY on their ring road, so the
   * landmark / anchor house at the plaza centre stood in the middle of the tarmac.
   * Alternate them just inside / outside the ring so the road skirts the plaza. */
  const offRing = (i: number, pr: number) => (i % 2 ? 1 : -1) * (pr * PR + 15);
  for (let i = 0; i < ringA.length; i++) {
    const [r, type, pr] = ringA[i];
    const a = (i / ringA.length) * Math.PI * 2 + range(rnd, -0.08, 0.08) + variant.rotA;
    const rr = r * K + offRing(i, pr);
    pushPoi(nameNext(), Math.cos(a) * rr, Math.sin(a) * rr, pr, type);
  }
  for (let i = 0; i < ringB.length; i++) {
    const [r, type, pr] = ringB[i];
    const a = (i / ringB.length) * Math.PI * 2 + range(rnd, -0.1, 0.1) + 0.31 + variant.rotB;
    pushPoi(nameNext(), Math.cos(a) * r * K * variant.bScale, Math.sin(a) * r * K * variant.bScale, pr, type);
  }
  for (let i = 0; i < ringC.length; i++) {
    const [r, type, pr] = ringC[i];
    const a = (i / ringC.length) * Math.PI * 2 + range(rnd, -0.12, 0.12) + 0.52 + variant.rotC;
    const rr = r * K + offRing(i, pr);
    pushPoi(nameNext(), Math.cos(a) * rr, Math.sin(a) * rr, pr, type);
  }

  /* ---- roads: 8 radials + 2 ring roads + POI stubs ----
   * ⛰️ radials are SUBDIVIDED into ~120 u chunks so every chunk grades to its
   * own hill height — one flat strip would trench through the rolling hills
   * like a canal (the terrain function flattens toward each segment's own h). */
  const roads: RoadSeg[] = [];
  const radials: number[] = [];
  // 🚗 ring-road segments (traffic lanes) — parked cars keep OFF their tarmac
  const ringSegs = new Set<RoadSeg>();
  const chunk = 120 * Math.max(0.7, K);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + range(rnd, -0.06, 0.06) + variant.rotR;
    radials.push(a);
    const r0 = 150, r1 = WALL_R - 40;
    const n = Math.max(1, Math.round((r1 - r0) / chunk));
    let px = Math.cos(a) * r0, pz = Math.sin(a) * r0;
    for (let k = 1; k <= n; k++) {
      const rr = r0 + ((r1 - r0) * k) / n;
      const nx = Math.cos(a) * rr, nz = Math.sin(a) * rr;
      roads.push({ x1: px, z1: pz, x2: nx, z2: nz, w: 11, h: 0 });
      px = nx; pz = nz;
    }
  }
  const ringRoad = (r: number) => {
    const N = Math.max(16, Math.round((2 * Math.PI * r) / chunk));
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      const seg: RoadSeg = { x1: Math.cos(a0) * r, z1: Math.sin(a0) * r, x2: Math.cos(a1) * r, z2: Math.sin(a1) * r, w: 10, h: 0 };
      ringSegs.add(seg);
      roads.push(seg);
    }
  };
  ringRoad(520 * K);
  ringRoad(1620 * K);
  /* 🛣 safety net: a town whose plaza overlaps a radial / ring road is slid sideways until
   * the tarmac skirts its edge (some ring-B / ring-C angles landed ON a radial) */
  for (const p of pois) {
    if (p.type === "capital") continue;
    for (let pass = 0; pass < 4; pass++) {
      let near: RoadSeg | null = null, nd = Infinity;
      for (const seg of roads) { const d = roadDist(p.x, p.z, seg) - seg.w / 2; if (d < nd) { nd = d; near = seg; } }
      const want = p.r + 14;
      if (!near || nd >= want) break;
      const vx = near.x2 - near.x1, vz = near.z2 - near.z1;
      const L2 = vx * vx + vz * vz || 1;
      const t = Math.max(0, Math.min(1, ((p.x - near.x1) * vx + (p.z - near.z1) * vz) / L2));
      let ox = p.x - (near.x1 + vx * t), oz = p.z - (near.z1 + vz * t);
      let ol = Math.hypot(ox, oz);
      if (ol < 0.5) { const sl = Math.sqrt(L2); ox = -vz / sl; oz = vx / sl; ol = 1; } // dead centre — step off perpendicular
      const push = want - nd;
      p.x += (ox / ol) * push; p.z += (oz / ol) * push;
    }
  }
  for (const p of pois) {
    const pr = Math.hypot(p.x, p.z);
    if (pr < 200) continue; // the capital already owns every radial head
    // stub from the POI edge to the nearest radial
    let best = radials[0], bd = Infinity;
    for (const a of radials) {
      const rx = Math.cos(a), rz = Math.sin(a);
      const d = Math.abs(p.x * rz - p.z * rx); // perpendicular distance to the ray
      if (d < bd) { bd = d; best = a; }
    }
    const rx = Math.cos(best), rz = Math.sin(best);
    const along = p.x * rx + p.z * rz;
    // stop the stub at the plaza's edge ring (0.4 r from the centre) so the centrepiece never stands on the tarmac
    const sx = rx * along, sz = rz * along;
    const sl = Math.hypot(p.x - sx, p.z - sz);
    const stop = p.r * 0.4;
    if (sl > stop + 6) roads.push({ x1: sx, z1: sz, x2: sx + ((p.x - sx) / sl) * (sl - stop), z2: sz + ((p.z - sz) / sl) * (sl - stop), w: 8, h: 0 });
  }

  /* ---- terrain (needs POI heights) ---- */
  const { base, terrain } = makeSeasonTerrain(pois, roads, WALL_R, !!def.pal.snow, variant);
  for (const p of pois) p.h = base(p.x, p.z);
  // ⛰️ every road carries a graded profile: its END heights (snapped to a POI
  // plateau when the end lands inside one — stub roads melt INTO the square,
  // never step onto it). Chunk chains share endpoints, so heights chain
  // seamlessly around radials and the ring roads.
  const endH = (x: number, z: number): number => {
    for (const p of pois) {
      if (Math.hypot(x - p.x, z - p.z) < p.r * 0.75) return p.h;
    }
    return base(x, z);
  };
  for (const seg of roads) {
    seg.h1 = endH(seg.x1, seg.z1);
    seg.h2 = endH(seg.x2, seg.z2);
    seg.h = (seg.h1 + seg.h2) / 2;
  }

  /* ❄ ice clearance: 0 on / beside roads and inside plazas, easing to 1 further out */
  const iceClear = (x: number, z: number): number => {
    let f = sm01(14, 34, roadEdgeDist(roads, x, z));
    if (f <= 0) return 0;
    for (const p of pois) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < p.r * 1.7) f = Math.min(f, sm01(p.r * 1.05, p.r * 1.7, d));
    }
    return f;
  };
  const visibleIce = (x: number, z: number): number => snowIceMask(x, z, terrain(x, z), iceClear(x, z));
  /* ---- buildings ---- */
  const buildings: Building[] = [];
  const glb: GlbPlace[] = [];
  const assets = SEASON_ASSETS[def.id] ?? [];

  const addBuilding = (x: number, z: number, w: number, d: number, h: number, kind: Building["kind"]) => {
    const wall = pal.wall[Math.floor(rnd() * pal.wall.length)];
    const roof = pal.roof[Math.floor(rnd() * pal.roof.length)];
    buildings.push({
      x, z, w, d, h, color: wall, roof, kind, awn: rnd() < 0.5 ? 1 : 0, fz: 1,
    });
  };

  /**
   * a cluster of kit buildings + procedural filler around a POI centre —
   * arranged like the KIT COMPOSITION (the polyfork editor scene the kit
   * was photographed in): the iconic centrepiece dead centre, the big anchor
   * building right behind it, kit shops huddled close FACING the square, a
   * dressed market row ringing the centrepiece, garland lamps, hung light
   * runs on every shop and stall front, yard dressing filling the garden
   * band, gate arches over the avenues and a DENSE pine ring closing the
   * skyline — the plaza never reads as an empty field.
   */
  const buildPoi = (p: SeasonPoi) => {
    const cap = p.type === "capital";
    const n = cap ? 26 : p.type === "town" ? 12 : p.type === "farm" ? 5 : 7;
    const kitB = assets.filter((a) => a.role === "building");
    const kitL = assets.filter((a) => a.role === "landmark");
    const kitP = assets.filter((a) => a.role === "prop");
    const kitT = assets.filter((a) => a.role === "tree");
    // themed families for the structured plaza dressing
    const stallLike = kitB.filter((a) => /stall|stand|market|kiosk/i.test(a.name));
    const propStalls = kitP.filter((a) => /stall|stand|market|cart|booth|kiosk|well|stage|bench|table/i.test(a.name));
    const shopPool = kitB.filter((a) => !stallLike.includes(a));
    const lampLike = kitP.filter((a) => /lamp|post/i.test(a.name) && !/path|marker|sign/i.test(a.name));
    const archLike = assets.filter((a) => (a.role === "prop" || a.role === "gate") && /arch|gate|entrance/i.test(a.name));
    // 🎄 signature dressing pieces (absent from a kit → that dressing skips)
    const pick = (re: RegExp): SeasonAssetDef | undefined => assets.find((a) => re.test(a.name));
    const icicleRun = pick(/icicle light/i);
    const garlandRun = pick(/porch rail garland/i);
    const stockingSet = pick(/hung stocking/i);
    const wreath = pick(/door wreath/i);
    const candle = pick(/window candle/i);
    const pathMarkers = pick(/path markers/i);
    const laneTile = pick(/lane tile/i);
    const rinkTile = pick(/ice rink tile/i);
    const rinkBoard = pick(/rink board/i);
    const skates = pick(/ice skates/i);
    const sleigh = pick(/sleigh/i);
    const plough = pick(/snowplough/i);
    const snowman = pick(/snowman/i);
    const snowballs = pick(/snowball/i);
    const fort = pick(/snow fort/i);
    const inflatable = pick(/inflatable/i);
    const wireReindeer = pick(/wireframe reindeer/i);
    const lawnBall = pick(/ornament ball/i);
    const presentBig = pick(/big wrapped present/i);
    const presentPile = pick(/present pile/i);
    const sack = pick(/sack of toys/i);
    const mailbox = pick(/letters-to-santa/i);
    const gingerbread = pick(/gingerbread/i);
    const treeRack = pick(/tree rack/i);
    const baler = pick(/netting baler/i);
    const lotStand = pick(/tree lot stand/i);
    const nettedBundle = pick(/netted tree bundle/i);
    const workbench = pick(/toy workbench/i);
    const wrapTable = pick(/wrapping table/i);
    const toyShelf = pick(/toy shelf/i);
    const treatTable = pick(/treat table/i);
    const signPost = pick(/sign post/i);

    const place = (a: SeasonAssetDef | undefined, x: number, z: number, rot: number, dy?: number) => {
      if (!a || a.role === "terrain") return; // ground programs are never spawned as props
      if (a.role === "building" || a.role === "landmark") { // no house straddles the tarmac: its footprint must clear every road edge
        const pad = a.role === "landmark" ? 7 : 4.5;
        for (const seg of roads) if (roadDist(x, z, seg) < seg.w / 2 + pad) return;
      }
      if (def.pal.snow && (a.role === "tree" || a.role === "building" || a.role === "landmark") && visibleIce(x, z) > 0.2) return; // nothing is planted on / built into the glaze
      glb.push({ file: a.file, name: a.name, role: a.role, x, z, rot, s: 1, h: terrain(x, z), dy });
    };
    // a piece's FRONT face is +Z; offset d metres out of its front wall
    const front = (x: number, z: number, rot: number, d: number): [number, number] => [x + Math.sin(rot) * d, z + Math.cos(rot) * d];
    const clearOfRoads = (x: number, z: number, pad: number) => {
      for (const seg of roads) if (roadDist(x, z, seg) < seg.w / 2 + pad) return false;
      return true;
    };
    const angGap = (a: number, b: number, gap: number) => {
      const d = Math.abs(((a - b) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2));
      return Math.min(d, Math.PI * 2 - d) < gap;
    };
    // keep-out list so signature pieces never end up inside filler houses
    const taken: { x: number; z: number; r: number }[] = [];
    let anchor: { x: number; z: number; rot: number } | null = null;
    // workshop bearing (jittered once, reused by the market arc so the stall
    // row always faces AWAY from the anchor building)
    const bA = Math.PI + range(rnd, -0.35, 0.35);

    // ---- the centre ----
    if (p.type === "landmark" && kitL.length > 0) {
      const a = kitL[Math.floor(rnd() * kitL.length)];
      place(a, p.x, p.z + range(rnd, -4, 4), rnd() * Math.PI * 2);
    } else if (cap && kitL.length > 0) {
      // 🎄 kit-composition centre: the iconic tree dead centre, the big
      // anchor building right behind it (the editor-scene workshop row)
      const centre = kitL.find((a) => /tree|skeleton|pyramid|moai|tower|dome|flag|statue|kiosco|fountain|carousel|lighthouse|throne|keep|shrine|obelisk|mausoleum|well/i.test(a.name)) ?? kitL[0];
      place(centre, p.x, p.z, rnd() * Math.PI * 2);
      const back = kitL.find((a) => a.file !== centre.file) ?? centre;
      const bx = p.x + Math.cos(bA) * p.r * 0.26, bz = p.z + Math.sin(bA) * p.r * 0.26;
      const brot = Math.atan2(p.x - bx, p.z - bz);
      place(back, bx, bz, brot);
      anchor = { x: bx, z: bz, rot: brot };
    } else if (p.type === "town") {
      // villages ring a kit tree on their square (christmas kits carry one)
      place(kitL.find((a) => /tree/i.test(a.name)) ?? kitT[0], p.x, p.z, rnd() * Math.PI * 2);
    }

    // ---- kit shops huddled tight around the plaza, facing the centre ----
    const kitCount = cap ? Math.min(7, n) : p.type === "town" ? 5 : 4;
    const shops = shopPool.length > 0 ? shopPool : kitB;
    for (let i = 0; i < Math.min(kitCount, n); i++) {
      if (shops.length === 0) break;
      const a = shops[Math.floor(rnd() * shops.length)];
      const ang = (i / kitCount) * Math.PI * 2 + range(rnd, -0.2, 0.2) + (cap ? 0.9 : 0.35);
      const dist = p.r * (cap ? range(rnd, 0.3, 0.42) : p.type === "town" ? range(rnd, 0.34, 0.48) : range(rnd, 0.4, 0.55));
      const gx = p.x + Math.cos(ang) * dist, gz = p.z + Math.sin(ang) * dist;
      const rot = Math.atan2(p.x - gx, p.z - gz) + range(rnd, -0.16, 0.16);
      place(a, gx, gz, rot);
      taken.push({ x: gx, z: gz, r: 6 });
      // hung dressing on the shop front (the kit's light-strung eaves look)
      const fd = (a.fd ?? 4) / 2 + 0.3;
      if (cap || p.type === "town") {
        const [fx, fz] = front(gx, gz, rot, fd);
        place(garlandRun, fx, fz, rot, 0.8);
        if (cap) {
          place(wreath, fx, fz, rot, 2.15);
          const rx = Math.cos(rot), rz = -Math.sin(rot);
          place(candle, fx + rx * 0.95, fz + rz * 0.95, rot, 1.55);
          place(candle, fx - rx * 0.95, fz - rz * 0.95, rot, 1.55);
          place(icicleRun, fx, fz, rot, (a.th ?? 7) * 0.42);
        }
      }
    }

    // ---- market row ringing the centrepiece ----
    // stalls arc the side OPPOSITE the anchor building so the row never
    // clips it, and the tree stays framed between the row and the workshop
    const stallN = cap ? 6 : p.type === "town" ? 3 : 0;
    const stallPieces = stallLike.length > 0 ? stallLike : propStalls;
    for (let i = 0; i < stallN && stallPieces.length > 0; i++) {
      const a = stallPieces[i % stallPieces.length];
      const base = anchor ? Math.atan2(anchor.z - p.z, anchor.x - p.x) + Math.PI : 0.5;
      const ang = anchor
        ? base + ((i / (stallN - 1)) - 0.5) * 3.4
        : (i / stallN) * Math.PI * 2 + 0.5;
      const dist = p.r * (cap ? 0.19 : 0.24);
      const px = p.x + Math.cos(ang) * dist, pz = p.z + Math.sin(ang) * dist;
      const rot = Math.atan2(p.x - px, p.z - pz);
      place(a, px, pz, rot);
      taken.push({ x: px, z: pz, r: 3.4 });
      const fd = (a.fd ?? 4) / 2 + 0.25;
      const [fx, fz] = front(px, pz, rot, fd);
      place(icicleRun, fx, fz, rot, 2.45);
      place(garlandRun, fx, fz, rot, 0.8);
      if (i % 2 === 0) place(stockingSet, fx, fz, rot, 1.6);
      if (i % 3 === 0) { const [tx, tz] = front(px, pz, rot, fd + 1.1); place(treatTable, tx, tz, rot); }
    }

    // ---- lamps, gate arches, lane dressing ----
    // lamps ring INSIDE the shop band (between stalls and shops), clear of walls
    const lampN = cap ? 6 : p.type === "town" ? 3 : 0;
    for (let i = 0; i < lampN && lampLike.length > 0; i++) {
      const a = lampLike[i % lampLike.length];
      const ang = (i / lampN) * Math.PI * 2 + 0.95;
      const dist = p.r * (cap ? 0.245 : 0.3);
      const lx = p.x + Math.cos(ang) * dist, lz = p.z + Math.sin(ang) * dist;
      if (taken.some((t) => Math.hypot(lx - t.x, lz - t.z) < t.r + 1.5)) continue;
      place(a, lx, lz, ang + Math.PI);
      taken.push({ x: lx, z: lz, r: 1.2 });
    }
    const archAngs = cap ? [0.3, 0.3 + Math.PI] : [Math.atan2(p.z, p.x)];
    for (let i = 0; i < archAngs.length && archLike.length > 0; i++) {
      const a = archLike[i % archLike.length];
      const ang = archAngs[i];
      const px = p.x + Math.cos(ang) * p.r * 0.62, pz = p.z + Math.sin(ang) * p.r * 0.62;
      place(a, px, pz, Math.PI / 2 - ang); // width axis ⟂ the road it spans
      taken.push({ x: px, z: pz, r: 3.5 }); // fillers keep the gateway clear
      if (pathMarkers) {
        for (let t = 0.3; t < 0.56; t += 0.05) {
          const side = Math.round(t * 40) % 2 === 0 ? 1 : -1;
          const mx = p.x + Math.cos(ang) * p.r * t + Math.cos(ang + Math.PI / 2) * 5.6 * side;
          const mz = p.z + Math.sin(ang) * p.r * t + Math.sin(ang + Math.PI / 2) * 5.6 * side;
          if (taken.some((tk) => Math.hypot(mx - tk.x, mz - tk.z) < tk.r + 1.4)) continue;
          place(pathMarkers, mx, mz, Math.PI / 2 - ang);
          taken.push({ x: mx, z: mz, r: 1.2 });
        }
      }
      if (laneTile) {
        for (let k = 0; k < 3; k++) {
          const t = 0.66 + k * 0.05;
          const lx = p.x + Math.cos(ang) * p.r * t, lz = p.z + Math.sin(ang) * p.r * t;
          place(laneTile, lx, lz, Math.PI / 2 - ang);
          taken.push({ x: lx, z: lz, r: 1.5 });
        }
      }
    }

    // ---- yard dressing fills the garden band (a lived-in village) ----
    const yardKit = [snowman, fort, inflatable, wireReindeer, lawnBall, gingerbread, mailbox, presentPile, sack].filter(Boolean) as SeasonAssetDef[];
    const yardN = cap ? 14 : p.type === "town" ? 8 : 4;
    for (let i = 0; i < yardN && yardKit.length > 0; i++) {
      const a = yardKit[i % yardKit.length];
      const ang = rnd() * Math.PI * 2;
      const dist = p.r * range(rnd, cap ? 0.44 : 0.5, 0.72);
      const yx = p.x + Math.cos(ang) * dist, yz = p.z + Math.sin(ang) * dist;
      if (!clearOfRoads(yx, yz, 3)) continue;
      if (taken.some((t) => Math.hypot(yx - t.x, yz - t.z) < t.r + 2)) continue;
      place(a, yx, yz, rnd() * Math.PI * 2);
      taken.push({ x: yx, z: yz, r: 2 }); // filler houses keep their distance
    }

    // ---- kit prop sprinkle across the whole POI band ----
    // every kit owns signature clutter (barrels & cones, crates, pots, crates
    // of fish…) — the yard dressing above only handles christmas kits, so this
    // general sprinkle dresses EVERY season's villages and no band reads bare
    const sprinkle = cap ? 12 : p.type === "town" ? 7 : p.type === "farm" ? 5 : 6;
    const clutter = kitP.filter((a) => !a.noCol); // ground tiles & light runs only make sense in their structured slots
    for (let i = 0; i < sprinkle && clutter.length > 0; i++) {
      const a = clutter[Math.floor(rnd() * clutter.length)];
      if (a.role === "terrain") continue;
      const ang = rnd() * Math.PI * 2;
      const dist = p.r * range(rnd, 0.3, 0.82);
      const px = p.x + Math.cos(ang) * dist, pz = p.z + Math.sin(ang) * dist;
      if (!clearOfRoads(px, pz, 2.6)) continue;
      if (taken.some((t) => Math.hypot(px - t.x, pz - t.z) < t.r + 1.4)) continue;
      place(a, px, pz, rnd() * Math.PI * 2);
      taken.push({ x: px, z: pz, r: 1.3 });
    }

    // 🏺 ANCIENT EGYPT has no published kit, so its identity is built here: a great pyramid on the capital plaza with four obelisks round it, a small pyramid in every landmark village and an obelisk in every other one (kind 7, drawn by SeasonBuildings)
    if (seasonId === "s20") {
      const mk = (x: number, z: number, w: number, h: number) => { buildings.push({ x, z, w, d: w, h, color: 0xdcc58e, roof: 0xe6cf98, kind: 7, awn: 0, fz: 1 }); taken.push({ x, z, r: w * 1.45 + 3 }); };
      if (cap) {
        mk(p.x, p.z, 24, 34);
        for (let i = 0; i < 4; i++) { const oa = i * Math.PI / 2 + Math.PI / 4; mk(p.x + Math.cos(oa) * p.r * 0.62, p.z + Math.sin(oa) * p.r * 0.62, 2.2, 15); }
      } else if (p.type === "landmark") mk(p.x, p.z, 9, 13);
      else mk(p.x, p.z, 2.1, 13);
    }
    // ---- procedural filler homes/shops on the outer band ----
    const forI = cap ? 20 : p.type === "town" ? 10 : p.type === "farm" ? 5 : 6;
    for (let i = 0; i < forI; i++) {
      const ang = rnd() * Math.PI * 2;
      const dist = p.r * range(rnd, 0.5, 0.74);
      const bx = p.x + Math.cos(ang) * dist, bz = p.z + Math.sin(ang) * dist;
      // keep clear of the stub road entrance and signature pieces
      let clear = clearOfRoads(bx, bz, 4) && !taken.some((t) => Math.hypot(bx - t.x, bz - t.z) < t.r + 4.5);
      if (!clear) continue;
      const w = range(rnd, 3.6, 6.2), d = range(rnd, 3.6, 6.2);
      const kind: Building["kind"] = p.type === "farm" ? (rnd() < 0.6 ? 6 : 2) : rnd() < 0.34 ? 2 : rnd() < 0.6 ? 1 : 0;
      const h = kind === 2 ? range(rnd, 3.2, 4.4) : kind === 0 ? range(rnd, 7, cap && i % 6 === 0 ? (KM < 4 ? 13 : 30) : 14) : range(rnd, 4, 7.5);
      addBuilding(bx, bz, w, d, h, kind);
    }

    // 🎄 capital signature set — the kit composition's hero pieces
    // (angles dodge the shop ring's starting bearing so nothing overlaps)
    if (cap) {
      // ice rink off the shop gaps: 2×2 tiles, boards all round
      if (rinkTile && rinkBoard) {
        const ra = 0.45;
        const rx = p.x + Math.cos(ra) * p.r * 0.36, rz = p.z + Math.sin(ra) * p.r * 0.36;
        for (const [ox, oz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]] as const) place(rinkTile, rx + ox, rz + oz, 0);
        for (const [ox, oz, rr] of [
          [-2, -4.15, 0], [2, -4.15, 0], [-2, 4.15, 0], [2, 4.15, 0],
          [-4.15, -2, Math.PI / 2], [-4.15, 2, Math.PI / 2], [4.15, -2, Math.PI / 2], [4.15, 2, Math.PI / 2],
        ] as const) place(rinkBoard, rx + ox, rz + oz, rr);
        place(skates, rx - 5.6, rz + 3.4, rnd() * Math.PI * 2);
        place(snowballs, rx + 5.4, rz - 3.6, rnd() * Math.PI * 2);
        taken.push({ x: rx, z: rz, r: 7 });
      }
      // sleigh parked before the workshop + the elf workyard beside it
      if (anchor) {
        const [sx, sz] = front(anchor.x, anchor.z, anchor.rot, 7.94 / 2 + 3.6 / 2 + 3.2);
        place(sleigh, sx, sz, anchor.rot + 0.3);
        const rx = Math.cos(anchor.rot), rz = -Math.sin(anchor.rot);
        place(workbench, anchor.x + rx * 8.5, anchor.z + rz * 8.5, anchor.rot + Math.PI / 2);
        const [wx, wz] = front(anchor.x + rx * 8.5, anchor.z + rz * 8.5, anchor.rot + Math.PI / 2, 2.1);
        place(wrapTable, wx, wz, anchor.rot);
        place(toyShelf, anchor.x + rx * 11.5, anchor.z + rz * 11.5, anchor.rot - 0.4);
        place(sack, anchor.x + rx * 6.2, anchor.z + rz * 6.2, rnd() * Math.PI * 2);
        taken.push({ x: anchor.x, z: anchor.z, r: 10 });
      }
      // presents under the tree
      for (let i = 0; i < 5; i++) {
        const pa = (i / 5) * Math.PI * 2 + 0.4;
        const pd = 3.4 + (i % 2) * 1.3;
        place(i % 2 === 0 ? presentPile : presentBig, p.x + Math.cos(pa) * pd, p.z + Math.sin(pa) * pd, pa + Math.PI / 2);
      }
      // tree lot by the west avenue (angle sits between shop-ring spokes)
      if (treeRack && baler && lotStand) {
        const ta = 4.05;
        const tx = p.x + Math.cos(ta) * p.r * 0.5, tz = p.z + Math.sin(ta) * p.r * 0.5;
        place(treeRack, tx, tz, ta + Math.PI / 2);
        place(baler, tx + Math.cos(ta + Math.PI / 2) * 4.4, tz + Math.sin(ta + Math.PI / 2) * 4.4, ta);
        place(lotStand, tx - Math.cos(ta + Math.PI / 2) * 4.6, tz - Math.sin(ta + Math.PI / 2) * 4.6, ta - 0.5);
        for (let i = 0; i < 3; i++) place(nettedBundle, tx + range(rnd, -3.5, 3.5), tz + range(rnd, 3.2, 5.2), rnd() * Math.PI * 2);
        taken.push({ x: tx, z: tz, r: 7 });
      }
      // the north-pole sign greets the main avenue
      if (signPost) {
        const sa = 0.3;
        const sx2 = p.x + Math.cos(sa) * p.r * 0.52, sz2 = p.z + Math.sin(sa) * p.r * 0.52;
        place(signPost, sx2, sz2, Math.PI / 2 - sa + Math.PI);
        taken.push({ x: sx2, z: sz2, r: 2.5 });
      }
    }

    // ---- dense kit pine ring closing the village silhouette ----
    const rimTrees = cap ? 30 : p.type === "town" ? 16 : p.type === "farm" ? 8 : 12;
    for (let i = 0; i < rimTrees && kitT.length > 0; i++) {
      const a = kitT[Math.floor(rnd() * kitT.length)];
      const ang = (i / rimTrees) * Math.PI * 2 + range(rnd, -0.09, 0.09);
      if (cap && (angGap(ang, 0.3, 0.26) || angGap(ang, 0.3 + Math.PI, 0.26))) continue; // avenues stay open
      const dist = p.r * range(rnd, 0.8, 1.04);
      const tx = p.x + Math.cos(ang) * dist, tz = p.z + Math.sin(ang) * dist;
      if (!clearOfRoads(tx, tz, 3.5)) continue;
      place(a, tx, tz, rnd() * Math.PI * 2);
    }
  };
  for (const p of pois) buildPoi(p);

  /* ---- trees (themed pool indexes) — K-scaled field, denser per km² ---- */
  const trees: Tree[] = [];
  const nFoliage = def.foliage.length;
  const poolOf = (): number => {
    const x = rnd();
    return x < 0.68 ? 0 : x < 0.93 ? (nFoliage > 1 ? 1 : 0) : (nFoliage > 2 ? 2 : 0);
  };
  // 🌲 S1's tight arena packs the woods — no empty meadows between villages
  const TREE_COUNT = Math.round(1500 * K * 1.35 * (def.id === "s1" ? 2.0 : 1));
  for (let i = 0; i < TREE_COUNT; i++) {
    const r = Math.sqrt(rnd()) * (WALL_R - 40);
    const a = rnd() * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (r > WALL_R - 55) continue; // off the playable rim
    let blocked = false;
    for (const p of pois) if (Math.hypot(x - p.x, z - p.z) < p.r + 5) { blocked = true; break; }
    if (blocked) continue;
    for (const seg of roads) if (roadDist(x, z, seg) < seg.w / 2 + 5) { blocked = true; break; }
    if (blocked) continue;
    if (def.pal.snow && visibleIce(x, z) > 0.12) continue; // trees don't stand in the frozen ponds
    // dense forest bands mid-field, thinner near the rim
    const density = r < WALL_R * 0.35 ? 0.72 : r < WALL_R * 0.75 ? 0.94 : 0.85;
    if (rnd() > density) continue;
    trees.push({ x, z, r: 0.62, s: range(rnd, 0.85, 1.4), kind: poolOf() as Tree["kind"] });
  }

  /* ---- 🚗 parked cars — the village fleet along every big road + plaza lot ----
   * The town island parks a car every ~48 u along its streets; the season maps
   * do the same on their radial + ring roads (never on the narrow POI stubs),
   * nose-in toward the tarmac, alternating kerb sides. The capital gets a real
   * market parking row facing the square. Kit-bodied types only (the season
   * renderer draws every car from the polyfork Retro Cars Kit — no town-GLB
   * taxis/hearses stream on seasonal maps). Colliders land with the rest below. */
  const cars: Car[] = [];
  const SEASON_FLEET: readonly number[] = [0, 0, 1, 1, 2, 2, 3, 3, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 10, 5, 5, 4, 4]; // 23 long: coprime with the 7-stride, so bus 4, jeep 5 and taxi 10 all appear
  /** ON the tarmac or overlapping a junction/stub mouth — a kerb-side
   *  shoulder-parked car sits at roadDist ≈ w/2 + 2.9 from its OWN segment, an
   *  ON-tarmac parked car (radials only — the ring roads carry traffic) sits at
   *  w/2 − 2.7, so `own` is skipped for it and the thresholds judge only the
   *  OTHER segments (junctions, stub mouths, crossing tarmac). */
  const carBlocked = (x: number, z: number, own?: RoadSeg): boolean => {
    for (const seg of roads) {
      if (seg === own) continue;
      const d = roadDist(x, z, seg);
      if (d < seg.w / 2 + 1.2) return true; // on another road's tarmac
      if (d < seg.w / 2 + 5.5) {
        // near the kerb of ANOTHER segment → this is a junction or stub mouth
        for (const o of roads) {
          if (o === seg || o === own) continue;
          if (roadDist(x, z, o) < o.w / 2 + 6.5) return true;
        }
      }
    }
    return false;
  };
  /** the inner plaza itself — buildings, stalls & the landmark keep this clear */
  const inPlaza = (x: number, z: number): boolean => {
    for (const p of pois) if (Math.hypot(x - p.x, z - p.z) < p.r * 0.42) return true;
    return false;
  };
  for (const seg of roads) {
    if (seg.w < 9) continue; // the 8-wide POI stubs stay pedestrian
    const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
    const L = Math.hypot(vx, vz);
    if (L < 40) continue;
    const step = 62 * K;
    const n = Math.min(Math.floor(L / step), seg.w >= 10.5 ? 2 : 1);
    const ux = vx / L, uz = vz / L;
    const heading = Math.atan2(vx, vz);
    // 🅿️ radials park ON the tarmac kerb-side (parallel) — all four wheels ride
    // the smooth graded road profile, so the body never half-clips the slab at
    // the old off-road shoulder spot (the wagon nose buried into the tarmac).
    // Ring roads carry the through-traffic fleet, so their cars stay on the
    // grass shoulder where the jam-braking look-ahead can't snag them.
    const onTarmac = !ringSegs.has(seg);
    const kerb = onTarmac ? seg.w / 2 - 2.7 : seg.w / 2 + 2.9;
    let side = 1;
    for (let k = 1; k <= n; k++, side = -side) {
      const t = k / (n + 1);
      const off = side * kerb;
      const cx = seg.x1 + vx * t - uz * off, cz = seg.z1 + vz * t + ux * off;
      if (Math.hypot(cx, cz) > WALL_R - 30) continue;
      if (carBlocked(cx, cz, onTarmac ? seg : undefined) || inPlaza(cx, cz)) continue;
      // 🎲 ONE jitter scalar along the road — the old twin range() calls drew
      // TWO different randoms (one per axis), scattering every car up to ~3 u
      // ACROSS the kerb: on-tarmac parking drifted half off the slab, ring
      // shoulder cars wandered toward the traffic lanes.
      const j = range(rnd, -3, 3);
      cars.push({
        x: cx + ux * j, z: cz + uz * j,
        rot: heading + (side > 0 ? 0 : Math.PI), c: cars.length % 8,
        t: SEASON_FLEET[(cars.length * 7 + 3) % SEASON_FLEET.length],
      });
    }
  }
  // 🎄 capital market lot — a row of nose-in parking facing the square
  if (pois.length > 0) {
    const cap = pois[0];
    for (let i = 0; i < 6; i++) {
      const a = 2.16 + i * 0.14;
      const d = cap.r * 0.72;
      const px = cap.x + Math.cos(a) * d, pz = cap.z + Math.sin(a) * d;
      if (carBlocked(px, pz)) continue;
      cars.push({ x: px, z: pz, rot: a + Math.PI, c: (i + 2) % 8, t: SEASON_FLEET[(i * 5 + 1) % SEASON_FLEET.length] });
    }
    // 🚜 one farm pickup parked by each farm's field gate
    for (const p of pois) {
      if (p.type !== "farm") continue;
      const a = Math.atan2(p.z, p.x);
      const px = p.x + Math.cos(a) * p.r * 0.5, pz = p.z + Math.sin(a) * p.r * 0.5;
      if (carBlocked(px, pz) || inPlaza(px, pz)) continue;
      cars.push({ x: px, z: pz, rot: a + Math.PI / 2, c: 6, t: 3 });
    }
  }
  // 🧊 fleet budget — 300+ kit-car clones burst the 4 GB sandbox's draw call
  // pool; decimate deterministically down to ~150 (every Nth car stays, so the
  // kerb rows keep their rhythm instead of clumping)
  if (cars.length > 150) {
    const keep = Math.ceil(cars.length / 150);
    for (let i = cars.length - 1; i >= 0; i--) {
      if (i % keep !== 0) cars.splice(i, 1);
    }
  }

  /* ---- rocks, ponds, camps, lamps, fields, flowers ---- */
  const rocks: Rock[] = [];
  for (let i = 0; i < Math.round(90 * K * 1.2); i++) {
    const r = Math.sqrt(rnd()) * (WALL_R - 100), a = rnd() * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    let blocked = false;
    for (const p of pois) if (Math.hypot(x - p.x, z - p.z) < p.r + 6) { blocked = true; break; }
    if (!blocked) for (const seg of roads) if (roadDist(x, z, seg) < seg.w / 2 + 4) { blocked = true; break; }
    if (!blocked) rocks.push({ x, z, s: range(rnd, 0.7, 1.6) });
  }
  const ponds: Pond[] = [];
  for (let i = 0; i < Math.max(1, Math.round(2 * K)); i++) {
    const a = rnd() * Math.PI * 2, r = range(rnd, WALL_R * 0.45, WALL_R * 0.85);
    ponds.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, r: range(rnd, 10, 16) });
  }
  const camps: Camp[] = [];
  for (let i = 0; i < Math.max(2, Math.round(3 * K)); i++) {
    const a = rnd() * Math.PI * 2, r = range(rnd, WALL_R * 0.6, WALL_R * 0.92);
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    const tents = [0, 1, 2].map(() => {
      const ta = rnd() * Math.PI * 2, td = range(rnd, 3.2, 5.4);
      return { dx: Math.cos(ta) * td, dz: Math.sin(ta) * td, rot: Math.atan2(-Math.cos(ta), -Math.sin(ta)), c: Math.floor(rnd() * 3), s: range(rnd, 0.9, 1.2) };
    });
    camps.push({
      x: cx, z: cz, rot: rnd() * Math.PI * 2, tents,
      logs: [0, 1, 2, 3].map((k) => { const la = (k / 4) * Math.PI * 2 + 0.4; return { dx: Math.cos(la) * 2.1, dz: Math.sin(la) * 2.1, rot: la + Math.PI / 2 }; }),
      crates: [{ dx: range(rnd, -2, 2), dz: range(rnd, -2, 2), rot: rnd() * 3 }],
      pole: { dx: -3.2, dz: 2.8 },
      kit: { picnic: [], leanTo: null, outhouse: null, barrel: null },
    });
  }
  const lamps: Lamp[] = [];
  for (const seg of roads) {
    if (seg.w < 9) continue; // lamp only the big roads
    const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
    const L = Math.hypot(vx, vz);
    const step = 105 * Math.max(0.6, K);
    const n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const ox = -vz / L, oz = vx / L;
      const side = k % 2 === 0 ? 1 : -1;
      lamps.push({ x: seg.x1 + vx * t + ox * side * (seg.w / 2 + 1.2), z: seg.z1 + vz * t + oz * side * (seg.w / 2 + 1.2) });
    }
  }
  const benches: Bench[] = [];
  const fields: Field[] = [];
  const flowers: Flower[] = [];
  for (const p of pois) {
    if (p.type !== "farm") continue;
    for (let i = 0; i < 3; i++) {
      const a = rnd() * Math.PI * 2, d = p.r * range(rnd, 0.7, 1.1);
      fields.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, w: range(rnd, 10, 16), d: range(rnd, 7, 11), rot: rnd() * Math.PI, crop: Math.floor(rnd() * 4) });
    }
  }
  for (let i = 0; i < Math.round(220 * K * 1.3); i++) {
    const r = Math.sqrt(rnd()) * (WALL_R - 100), a = rnd() * Math.PI * 2;
    flowers.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, c: Math.floor(rnd() * 3), s: range(rnd, 0.7, 1.2) });
  }
  const signs: Sign[] = [];
  for (const p of pois) {
    const pr = Math.hypot(p.x, p.z);
    if (pr < 200) continue;
    const a = Math.atan2(p.z, p.x);
    const d = pr - p.r - 4;
    signs.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, rot: a + Math.PI, text: p.name, c: 0 });
  }
  const ferns: FloorProp[] = [];
  const tufts: FloorProp[] = [];
  const bushes: FloorProp[] = [];
  for (let i = 0; i < Math.round(160 * K * 1.3); i++) {
    const r = Math.sqrt(rnd()) * (WALL_R - 100), a = rnd() * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const fp: FloorProp = { x, z, rot: rnd() * Math.PI * 2, s: range(rnd, 0.7, 1.3), c: Math.floor(rnd() * 3) };
    (i % 3 === 0 ? ferns : i % 3 === 1 ? tufts : bushes).push(fp);
  }

  /* ---- colliders: trees FIRST (tree i = circle i), rocks right after ---- */
  const boxes: BoxCollider[] = buildings.map((b) => ({
    x: b.x, z: b.z, w: b.w, d: b.d, h: b.h,
    top: b.kind === 2 || b.kind === 6 ? b.h + (b.kind === 6 ? 3.4 : 2.3) * 0.55 : b.h + 0.9,
  }));
  const circles: CircleCollider[] = trees.map(({ x, z, r }) => ({ x, z, r }));
  const rockCi: number[] = [];
  rocks.forEach((rk, i) => {
    rockCi.push(circles.length);
    circles.push({ x: rk.x, z: rk.z, r: 0.8 * rk.s, rock: i, top: terrain(rk.x, rk.z) + 0.85 * rk.s });
  });
  // kit pieces: solid boxes for buildings/landmarks (standable roofs), posts
  // for props, discs for parked vehicles — the asset table's measured metrics
  // (fw/fd/fh/cr/noCol) win over the random fallback whenever present
  const kitRnd = mulberry32(seed ^ 0x9e3779b9);
  const assetByFile = new Map(assets.map((a) => [a.file, a]));
  for (const g of glb) {
    const a = assetByFile.get(g.file);
    if (a?.noCol || g.role === "gate") continue; // cosmetic dressing — walk through
    if (a?.cr !== undefined) { circles.push({ x: g.x, z: g.z, r: a.cr }); continue; }
    const fp = kitFootprint(g.role, kitRnd);
    if (g.role === "building" || g.role === "landmark") {
      const w = a?.fw ?? fp.w, d = a?.fd ?? fp.d, h = a?.fh ?? fp.h;
      boxes.push({ x: g.x, z: g.z, w, d, h, top: h + 0.4 });
    } else if (g.role === "vehicle") {
      circles.push({ x: g.x, z: g.z, r: 1.2 });
    } else if (g.role === "prop") {
      circles.push({ x: g.x, z: g.z, r: fp.w });
    } else {
      circles.push({ x: g.x, z: g.z, r: 0.55 });
    }
  }
  // 🚗 every parked car is two axle discs (front + rear, tagged with its car
  // index) — solid metal the player can't walk through, a STANDABLE roof to
  // hop on (the engine's drive system moves these along when a car is driven)
  cars.forEach((c, ci) => {
    const fx = Math.sin(c.rot), fz = Math.cos(c.rot);
    const ax = VEHICLE_AXLE[c.t % VEHICLE_AXLE.length], rr = VEHICLE_AXLE_R[c.t % VEHICLE_AXLE_R.length];
    circles.push({ x: c.x - fx * ax, z: c.z - fz * ax, r: rr, car: ci, top: terrain(c.x - fx * ax, c.z - fz * ax) + CAR_ROOF_TOP });
    circles.push({ x: c.x + fx * ax, z: c.z + fz * ax, r: rr, car: ci, top: terrain(c.x + fx * ax, c.z + fz * ax) + CAR_ROOF_TOP });
  });
  for (const l of lamps) circles.push({ x: l.x, z: l.z, r: 0.3 });
  for (const s of signs) circles.push({ x: s.x, z: s.z, r: 0.45 });
  for (const cp of camps) {
    circles.push({ x: cp.x, z: cp.z, r: 0.95 });
    for (const t of cp.tents) circles.push({ x: cp.x + t.dx, z: cp.z + t.dz, r: 1.55 });
    for (const cr of cp.crates) circles.push({ x: cp.x + cr.dx, z: cp.z + cr.dz, r: 0.55, top: terrain(cp.x + cr.dx, cp.z + cr.dz) + 0.9 });
    if (cp.pole) circles.push({ x: cp.x + cp.pole.dx, z: cp.z + cp.pole.dz, r: 0.3 });
  }
  for (const pd of ponds) circles.push({ x: pd.x, z: pd.z, r: pd.r * 0.82 }); // wade-into-the-edge shallow ring

  /* ---- MapInfo — everything scales off the arena size ---- */
  const wallR = WALL_R;
  const cityR = 1650 * K;
  const zones = (x: number, z: number): Zone => {
    const r = Math.hypot(x, z);
    return r < wallR * 0.3 ? "City" : r < wallR * 0.56 ? "Farmland" : r < wallR * 0.82 ? "Jungle" : "Deep Jungle";
  };
  const map: MapInfo = {
    id: def.id,
    name: def.title,
    seasonal: true,
    wallR,
    cityR,
    farmR: 1780 * K,
    deepR: 1860 * K,
    jungleR: 1940 * K,
    mountInner: 1500 * K,
    mountOuter: 1740 * K,
    zoneRadii: SEASON_ZONE_RADII.map((r) => Math.round(r * K)),
    dropOuter: 2400 * K,
    autoEjectR: 1650 * K,
    // ✈️ cruise above the ridged rim skyline (S1's tight arena raises the
    // range up to ~151 u — the ship must clear every summit on its crossing)
    dropAlt: KM < 4 ? 160 : 150,
    ringR: 520 * K,
    terrain,
    zones,
    snow: !!def.pal.snow,
    roadSegs: roads,
    iceClear: def.pal.snow ? iceClear : undefined,
  };

  const world: SeasonWorld = {
    buildings,
    trees,
    rocks,
    rockCi,
    flowers,
    boxes,
    circles,
    cars,
    lamps,
    benches,
    fields,
    silos: [],
    umbrellas: [],
    signs,
    windmills: [],
    camps,
    ponds,
    ferns,
    tufts,
    shrooms: [],
    bushes,
    wilds: [],
    stumps: [],
    logs: [],
    reeds: [],
    pads: [],
    stones: [],
    spires: [],
    cabins: [],
    ranger: null,
    lookout: null,
    trucks: [],
    bridges: [],
    docks: [],
    boats: [],
    kiosks: [],
    trailPosts: [],
    trails: [],
    birdhouses: [],
    handcarts: [],
    chopBlocks: [],
    firewood: [],
    woodsheds: [],
    insectProps: [],
    grid: buildColliderGrid(boxes, circles),
    map,
    seasonId: def.id,
    def,
    pois,
    roads,
    glb,
  };
  cache.set(seasonId, world);
  return world;
}
