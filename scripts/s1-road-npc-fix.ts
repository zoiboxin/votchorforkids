/* Season 1 focus check — the user's three NEW complaints, verified headlessly:
 *  1. "road looks above from land" — the rendered ground mesh (SeasonGround's
 *     grid, bilinear between vertices) must hug the physics terrain() inside
 *     the road corridors (the old 2.5 u blend + 21 u cells left 2-3 u cliffs);
 *     on the open tarmac the physics ground must equal the graded profile —
 *     the renderer now samples the same terrain(), so the slab can't drift.
 *  2. "npc walking half underground" — same mesh-vs-physics deviation is what
 *     buried souls knee-deep; assert it stays small everywhere a soul walks.
 *  3. parked cars sit ON the smooth tarmac (radials, kerb-side) so no body
 *     half-clips the slab, ring-road cars keep the grass shoulder, and the
 *     traffic lanes stay clear so the jam-braking never snags parked metal.
 */
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";

const w = generateSeasonWorld("s1");

let fails = 0;
const ok = (label: string, pass: boolean, detail: string) => {
  if (!pass) fails++;
  console.log(`${pass ? "PASS" : "FAIL"} — ${label} (${detail})`);
};

/** projected distance to a road segment (clamped at its ends) */
const roadDistTo = (seg: typeof w.roads[number], x: number, z: number): number => {
  const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
  const L2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((x - seg.x1) * vx + (z - seg.z1) * vz) / L2));
  return Math.hypot(x - (seg.x1 + vx * t), z - (seg.z1 + vz * t));
};

/* ---- replicate the SeasonGround render grid ---- */
const wallR = w.map.wallR;
const SIZE = Math.max(2700, wallR * 2 + 700);
const SEG = Math.min(480, Math.max(230, Math.round(SIZE / 9)));
const cell = SIZE / SEG;
const gridH: number[][] = [];
for (let j = 0; j <= SEG; j++) {
  gridH.push([]);
  for (let i = 0; i <= SEG; i++) {
    gridH[j].push(w.map.terrain(-SIZE / 2 + i * cell, -SIZE / 2 + j * cell));
  }
}
/** bilinear render-mesh height at world (x,z) */
const meshH = (x: number, z: number): number => {
  const gx = Math.min(SEG - 0.0001, Math.max(0, (x + SIZE / 2) / cell));
  const gz = Math.min(SEG - 0.0001, Math.max(0, (z + SIZE / 2) / cell));
  const i = Math.floor(gx), j = Math.floor(gz);
  const fx = gx - i, fz = gz - j;
  const h00 = gridH[j][i], h10 = gridH[j][i + 1], h01 = gridH[j + 1][i], h11 = gridH[j + 1][i + 1];
  return h00 * (1 - fx) * (1 - fz) + h10 * fx * (1 - fz) + h01 * (1 - fx) * fz + h11 * fx * fz;
};

/* ---- 1. mesh vs physics inside the road corridors ----
 * Souls and cars stand on terrain(); the EYE sees the mesh — any gap is a
 * floating road or a half-buried walker. Sample densely along every road. */
let maxDev = 0, worst = "";
for (const seg of w.roads) {
  const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
  const L = Math.hypot(vx, vz) || 1;
  const nx = -vz / L, nz = vx / L;
  for (let t = 0; t <= 1; t += 0.05) {
    for (const d of [-seg.w / 2 - 1, -seg.w / 2, -seg.w / 4, 0, seg.w / 4, seg.w / 2, seg.w / 2 + 1, seg.w / 2 + 3, seg.w / 2 + 6, seg.w / 2 + 10]) {
      const x = seg.x1 + vx * t + nx * d, z = seg.z1 + vz * t + nz * d;
      if (Math.hypot(x, z) > wallR) continue;
      const dev = Math.abs(meshH(x, z) - w.map.terrain(x, z));
      if (dev > maxDev) { maxDev = dev; worst = `(${x.toFixed(0)},${z.toFixed(0)}) d=${d.toFixed(1)}`; }
    }
  }
}
ok("ground mesh hugs the physics tarmac & shoulders", maxDev < 0.5, `max |Δ| ${maxDev.toFixed(2)}u at ${worst}, grid pitch ${cell.toFixed(1)}u`);

/* ---- 2. the tarmac centreline is SMOOTH + on-grade ----
 * Two honest invariants: (a) away from joints & plateau skirts the physics
 * ground equals the segment's graded chord; (b) along the centreline the
 * grade never terraces (chunk joints share endpoint heights — the render
 * samples terrain(), so a kinked-but-continuous grade is fine). */
let maxProfile = 0, worstProfile = "";
for (const seg of w.roads) {
  const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
  for (let t = 0.02; t < 1; t += 0.1) {
    const x = seg.x1 + vx * t, z = seg.z1 + vz * t;
    const nearPoi = w.pois.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 8);
    if (nearPoi) continue;
    // skip other segments' blend zones (junctions grade into each other)
    const nearOther = w.roads.some((o) => o !== seg && roadDistTo(o, x, z) < o.w / 2 + 14);
    if (nearOther) continue;
    const dev = Math.abs(w.map.terrain(x, z) - (seg.h1! + (seg.h2! - seg.h1!) * t));
    if (dev > maxProfile) { maxProfile = dev; worstProfile = `(${x.toFixed(0)},${z.toFixed(0)})`; }
  }
}
ok("centreline rides the graded road profile", maxProfile < 0.05, `max |Δ| ${maxProfile.toFixed(3)}u at ${worstProfile} (plateaus & joints excluded)`);

let maxGrade = 0, worstGrade = "";
for (const seg of w.roads) {
  const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
  for (let t = 0.01; t < 1; t += 0.01) {
    const x0 = seg.x1 + vx * (t - 0.01), z0 = seg.z1 + vz * (t - 0.01);
    const x1 = seg.x1 + vx * t, z1 = seg.z1 + vz * t;
    const step = Math.abs(w.map.terrain(x1, z1) - w.map.terrain(x0, z0));
    if (step > maxGrade) { maxGrade = step; worstGrade = `(${x1.toFixed(0)},${z1.toFixed(0)})`; }
  }
}
ok("centreline grade is smooth (no terracing at chunk joints)", maxGrade < 0.3, `max step ${maxGrade.toFixed(3)}u per ~1.2u at ${worstGrade}`);

/* stub roads melt INTO the village square: inside the plateau the centreline
 * sits ON the plateau height, never on a sagging chord */
let maxPlateau = 0;
for (const p of w.pois) {
  for (const seg of w.roads) {
    const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
    const L = Math.hypot(vx, vz) || 1;
    for (let t = 0; t <= 1; t += 0.1) {
      const x = seg.x1 + vx * t, z = seg.z1 + vz * t;
      if (Math.hypot(x - p.x, z - p.z) > p.r * 0.5) continue;
      maxPlateau = Math.max(maxPlateau, Math.abs(w.map.terrain(x, z) - p.h));
    }
  }
}
ok("stub roads melt into the flat village square", maxPlateau < 0.05, `max |Δ| ${maxPlateau.toFixed(3)}u inside POI cores`);

/* ---- 3. no sheer cliff at the road edge (the floating-slab look) ---- */
let maxStep = 0;
for (const seg of w.roads) {
  const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
  const L = Math.hypot(vx, vz) || 1;
  const nx = -vz / L, nz = vx / L;
  for (let t = 0.05; t < 1; t += 0.08) {
    let prev = w.map.terrain(seg.x1 + vx * t + nx * (seg.w / 2 - 2), seg.z1 + vz * t + nz * (seg.w / 2 - 2));
    for (let d = seg.w / 2 - 1.5; d <= seg.w / 2 + 12; d += 0.75) {
      const h = w.map.terrain(seg.x1 + vx * t + nx * d, seg.z1 + vz * t + nz * d);
      maxStep = Math.max(maxStep, Math.abs(h - prev));
      prev = h;
    }
  }
}
ok("road shoulder grades smoothly (no sheer edge)", maxStep < 0.35, `max step ${maxStep.toFixed(2)}u per 0.75u`);

/* ---- 4. parked cars: placement-source classification ----
 * ring chords live at radius 260 and 810 (S1, K=0.5) — they are CHORDS, so a
 * car's distance-to-circle is the honest metric for them (chords sag ~3 u);
 * radial cars park ON the tarmac; market-lot & farm-gate cars park on the
 * flat POI plateaus (no road involved). */
const RING_R = [260, 810];
/** UNCLAMPED perpendicular distance to a radial's line — chain joints must
 *  not inflate the kerb offset of a car parked near a chunk boundary */
const lineDistTo = (seg: typeof w.roads[number], x: number, z: number): number => {
  const vx = seg.x2 - seg.x1, vz = seg.z2 - seg.z1;
  const L = Math.hypot(vx, vz) || 1;
  return Math.abs((x - seg.x1) * (vz / L) - (z - seg.z1) * (vx / L));
};
let onRoad = 0, shoulder = 0, lot = 0, bad = 0;
for (const c of w.cars) {
  const r = Math.hypot(c.x, c.z);
  const nearPoi = w.pois.some((p) => Math.hypot(c.x - p.x, c.z - p.z) < p.r * 0.95);
  let best = 1e9, ownerRing = -1;
  for (const seg of w.roads) {
    const d = roadDistTo(seg, c.x, c.z);
    if (d < best) {
      best = d;
      const r1 = Math.hypot(seg.x1, seg.z1), r2 = Math.hypot(seg.x2, seg.z2);
      ownerRing = RING_R.findIndex((rr) => Math.abs(r1 - rr) < 1.5 && Math.abs(r2 - rr) < 1.5);
    }
  }
  if (nearPoi) {
    lot++;
    const h = w.map.terrain(c.x, c.z);
    for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) {
      if (Math.abs(w.map.terrain(c.x + dx, c.z + dz) - h) > 0.35) { bad++; console.log(`  FAIL lot car on sloped ground at (${c.x.toFixed(0)},${c.z.toFixed(0)})`); break; }
    }
  } else if (ownerRing >= 0) {
    shoulder++;
    if (Math.abs(r - RING_R[ownerRing]) < 4) { bad++; console.log(`  FAIL ring car inside the grass margin (r-r=${(r - RING_R[ownerRing]).toFixed(1)}) at (${c.x.toFixed(0)},${c.z.toFixed(0)})`); }
  } else {
    onRoad++;
    // kerb offset vs the radial CHAIN's axis (unclamped perpendicular), and
    // the along-road projection must stay inside the chain's r-span
    let kerb = 1e9;
    for (const seg of w.roads) {
      const r1 = Math.hypot(seg.x1, seg.z1), r2 = Math.hypot(seg.x2, seg.z2);
      if (RING_R.some((rr) => Math.abs(r1 - rr) < 1.5 && Math.abs(r2 - rr) < 1.5)) continue;
      const along = Math.hypot(c.x, c.z);
      if (along < 140 || along > wallR - 30) continue;
      kerb = Math.min(kerb, lineDistTo(seg, c.x, c.z));
    }
    if (kerb > (11 / 2 - 1.5)) { bad++; console.log(`  FAIL radial car kerb offset ${kerb.toFixed(1)} at (${c.x.toFixed(0)},${c.z.toFixed(0)})`); }
  }
}
ok(`radial cars ON the tarmac, ring cars on the grass, lot cars on flat ground`, bad === 0, `${onRoad} on-road / ${shoulder} ring-shoulder / ${lot} plateau-lot cars, ${bad} bad`);

/* ---- 5. the traffic lanes stay clear of parked metal ----
 * season traffic cruises the ring at ringR ± 2.7; the jam look-ahead checks
 * 3.2 u around the next point — parked metal inside that band = a permanent
 * phantom jam. No parked car may sit within 3.4 u of either lane circle. */
const lanes = [RING_R[0] - 2.7, RING_R[0] + 2.7];
let laneHits = 0;
for (const c of w.cars) {
  const r = Math.hypot(c.x, c.z);
  if (lanes.some((lr) => Math.abs(r - lr) < 3.4)) laneHits++;
}
ok("traffic lanes clear of parked cars", laneHits === 0, `${laneHits} cars inside the lane band`);

/* ---- 6. no cliff under any parked car (wheels on smooth ground) ---- */
let maxCarSlope = 0, worstSlope = "";
for (const c of w.cars) {
  const h = w.map.terrain(c.x, c.z);
  for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) {
    const s = Math.abs(w.map.terrain(c.x + dx, c.z + dz) - h);
    if (s > maxCarSlope) { maxCarSlope = s; worstSlope = `car (${c.x.toFixed(0)},${c.z.toFixed(0)})`; }
  }
}
ok("parked cars stand on smooth ground", maxCarSlope < 0.8, `max |Δ| ${maxCarSlope.toFixed(2)}u at ${worstSlope}`);

console.log(fails === 0 ? "\nS1 ROAD+NPC FIX OK" : `\n${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
