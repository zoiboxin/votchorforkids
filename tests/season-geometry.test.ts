import { test, expect } from "bun:test";
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";
import { SEASONS } from "../src/lib/game/seasons";
import { buildNavGrid } from "../src/lib/game/navgrid";
import { resolve } from "../src/lib/game/worldgen";

/* Per-season map geometry audit: terrain relief, village flatness, road grades, and whether every
 * village can actually be walked to from the capital. Prints one row per season (run with -t "rows"). */
const rows: string[] = [];
const bad: string[] = [];
test("rows", () => {
  for (const s of SEASONS) {
    const w: any = generateSeasonWorld(s.id);
    const R = w.map.wallR as number, T = w.map.terrain as (x: number, z: number) => number;
    // relief + steepness over a 120 u grid
    let lo = Infinity, hi = -Infinity, steep = 0, n = 0, sea = 0;
    for (let x = -R; x <= R; x += 120) for (let z = -R; z <= R; z += 120) {
      if (Math.hypot(x, z) > R) continue;
      const h = T(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); n++;
      const g = Math.max(Math.abs(T(x + 6, z) - h), Math.abs(T(x, z + 6) - h)) / 6;
      if (g > 0.7) steep++;
      if (h < -2) sea++;
    }
    // village flatness: biggest height change across each POI's ring
    let worstFlat = 0, worstName = "";
    for (const p of w.pois) {
      const h0 = T(p.x, p.z);
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2, d = Math.abs(T(p.x + Math.cos(a) * p.r * 0.8, p.z + Math.sin(a) * p.r * 0.8) - h0);
        if (d > worstFlat) { worstFlat = d; worstName = p.name; }
      }
    }
    // road grade
    let worstGrade = 0, roadLen = 0;
    for (const r of w.roads) {
      const len = Math.hypot(r.x2 - r.x1, r.z2 - r.z1); roadLen += len;
      for (let k = 0; k < 8; k++) {
        const t0 = k / 8, t1 = (k + 1) / 8;
        const h0 = T(r.x1 + (r.x2 - r.x1) * t0, r.z1 + (r.z2 - r.z1) * t0), h1 = T(r.x1 + (r.x2 - r.x1) * t1, r.z1 + (r.z2 - r.z1) * t1);
        worstGrade = Math.max(worstGrade, Math.abs(h1 - h0) / Math.max(1, len / 8));
      }
    }
    const cap0 = w.pois[0];
    // flood-fill the walkable grid from the capital: which villages and what share of the open ground connect?
    const g = buildNavGrid(w); const cs = 2;
    const idx = (x: number, z: number) => Math.floor((z - g.z0) / cs) * g.cols + Math.floor((x - g.x0) / cs);
    const seen = new Uint8Array(g.cols * g.rows); const stack: number[] = [];
    let startI = -1;
    for (let d = 0; d < 60 && startI < 0; d += 2) for (let k = 0; k < 12 && startI < 0; k++) { const i = idx(cap0.x + Math.cos(k) * d, cap0.z + Math.sin(k) * d); if (!g.blocked[i]) startI = i; }
    stack.push(startI); seen[startI] = 1;
    while (stack.length) { const c = stack.pop()!; const cx = c % g.cols, cz = (c / g.cols) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= g.cols || z >= g.rows) continue; const ni = z * g.cols + x; if (!g.blocked[ni] && !seen[ni]) { seen[ni] = 1; stack.push(ni); } } }
    let freeIn = 0, reachIn = 0;
    for (let z = -R + 20; z < R - 20; z += 8) for (let x = -R + 20; x < R - 20; x += 8) { if (Math.hypot(x, z) > R - 20) continue; const i = idx(x, z); if (g.blocked[i]) continue; freeIn++; if (seen[i]) reachIn++; }
    const unreachable: string[] = []; const longest = 0;
    for (const p of w.pois) { let ok = false; for (let k = 0; k < 24 && !ok; k++) for (const f of [0.3, 0.6]) { const i = idx(p.x + Math.cos(k * 0.26) * p.r * f, p.z + Math.sin(k * 0.26) * p.r * f); if (seen[i]) { ok = true; break; } } if (!ok) unreachable.push(p.name); }
    const islands = 100 - (100 * reachIn) / Math.max(1, freeIn);
    if (islands > 3) bad.push(`${s.id}: ${islands.toFixed(1)}% of open ground is cut off from the capital`);
    if (unreachable.length) bad.push(`${s.id}: unreachable from the capital: ${unreachable.join(", ")}`);
    if (worstGrade > 0.35) bad.push(`${s.id}: a road climbs ${(worstGrade * 100).toFixed(0)}% grade`);
    if (worstFlat > 4) bad.push(`${s.id}: ${worstName} is on a ${worstFlat.toFixed(1)} u slope`);
    rows.push(`${s.id.padEnd(4)} relief ${lo.toFixed(0)}..${hi.toFixed(0)}  steep ${(100 * steep / n).toFixed(0)}%  low<-2 ${(100 * sea / n).toFixed(0)}%  villageSlope ${worstFlat.toFixed(1)} (${worstName})  roadGrade ${(worstGrade * 100).toFixed(0)}%  roads ${(roadLen / 1000).toFixed(1)}km  cutOff ${islands.toFixed(1)}%  unreachable ${unreachable.length}`);
  }
  console.log("\n" + rows.join("\n"));
  if (bad.length) console.log("\nBAD\n" + bad.join("\n"));
  expect(bad).toEqual([]);
}, 600000);
