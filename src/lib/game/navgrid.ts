import type { World } from "./worldgen";
/* ---------------- 🧭 navgrid — A* over the static collider layout ----------------
 * The world is axis-aligned boxes + discs on a flat plane, so a coarse occupancy
 * grid + A* gives the same "walk AROUND the building" result a Recast navmesh
 * would, with no WASM and fully deterministic. Built lazily once per world from
 * STATIC colliders only (parked cars, planes and builder pieces move — the
 * steering whiskers keep handling those).
 */
const CS = 2;          // nav cell size (world units)
const AGENT_R = 0.7;   // bot radius (0.4) + margin, baked into the blocked mask
const MAX_EXPAND = 6000;

export interface NavGrid { x0: number; z0: number; cols: number; rows: number; blocked: Uint8Array }
const cache = new WeakMap<World, NavGrid>();

export function buildNavGrid(world: World): NavGrid {
  const g = world.grid;
  const x0 = g.x0, z0 = g.z0;
  const cols = Math.ceil((g.cols * g.cs) / CS), rows = Math.ceil((g.rows * g.cs) / CS);
  const blocked = new Uint8Array(cols * rows);
  const fillRect = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    const cx0 = Math.max(0, Math.floor((minX - x0) / CS)), cx1 = Math.min(cols - 1, Math.floor((maxX - x0) / CS));
    const cz0 = Math.max(0, Math.floor((minZ - z0) / CS)), cz1 = Math.min(rows - 1, Math.floor((maxZ - z0) / CS));
    for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) blocked[cz * cols + cx] = 1;
  };
  for (const b of world.boxes) fillRect(b.x - b.w - AGENT_R, b.x + b.w + AGENT_R, b.z - b.d - AGENT_R, b.z + b.d + AGENT_R);
  const nav = { x0, z0, cols, rows, blocked };
  for (const c of world.circles) {
    if (isDynamic(c) || c.r <= 0.05) continue;
    fillCircle(nav, c.x, c.z, c.r + AGENT_R);
  }
  return nav;
}
const isDynamic = (c: { car?: number; plane?: number; build?: number }) => c.car !== undefined || c.plane !== undefined || c.build !== undefined;
function fillCircle(n: NavGrid, x: number, z: number, r: number, into: Uint8Array = n.blocked): void {
  const cx0 = Math.max(0, Math.floor((x - r - n.x0) / CS)), cx1 = Math.min(n.cols - 1, Math.floor((x + r - n.x0) / CS));
  const cz0 = Math.max(0, Math.floor((z - r - n.z0) / CS)), cz1 = Math.min(n.rows - 1, Math.floor((z + r - n.z0) / CS));
  const rr = r + CS * 0.5;
  for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) {
    const px = n.x0 + (cx + 0.5) * CS - x, pz = n.z0 + (cz + 0.5) * CS - z;
    if (px * px + pz * pz <= rr * rr) into[cz * n.cols + cx] = 1;
  }
}
function navOf(world: World): NavGrid {
  let n = cache.get(world);
  if (!n) { n = buildNavGrid(world); cache.set(world, n); }
  return n;
}
/** drop the cached grid (call when static colliders change, e.g. match reset) */
export function invalidateNav(world: World): void { cache.delete(world); }

/** nearest unblocked cell to (cx,cz) within a few rings, or -1 */
function freeCell(n: NavGrid, blk: Uint8Array, cx: number, cz: number): number {
  cx = Math.max(0, Math.min(n.cols - 1, cx)); cz = Math.max(0, Math.min(n.rows - 1, cz));
  if (!blk[cz * n.cols + cx]) return cz * n.cols + cx;
  for (let r = 1; r <= 6; r++) {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x = cx + dx, z = cz + dz;
      if (x < 0 || z < 0 || x >= n.cols || z >= n.rows) continue;
      if (!blk[z * n.cols + x]) return z * n.cols + x;
    }
  }
  return -1;
}
/** grid line-of-sight (supercover-ish Bresenham) — true when no blocked cell lies between */
function los(n: NavGrid, blk: Uint8Array, a: number, b: number): boolean {
  let x0 = a % n.cols, z0 = (a / n.cols) | 0;
  const x1 = b % n.cols, z1 = (b / n.cols) | 0;
  const dx = Math.abs(x1 - x0), dz = Math.abs(z1 - z0);
  const sx = x0 < x1 ? 1 : -1, sz = z0 < z1 ? 1 : -1;
  let err = dx - dz;
  for (;;) {
    if (blk[z0 * n.cols + x0]) return false;
    if (x0 === x1 && z0 === z1) return true;
    const e2 = err * 2;
    // step diagonally only when both side cells are free (no corner cutting)
    if (e2 > -dz && e2 < dx) {
      if (blk[z0 * n.cols + x0 + sx] || blk[(z0 + sz) * n.cols + x0]) return false;
    }
    if (e2 > -dz) { err -= dz; x0 += sx; }
    if (e2 < dx) { err += dx; z0 += sz; }
  }
}
const SQ2 = Math.SQRT2;
/**
 * Path from (sx,sz) to (tx,tz) as world-space waypoints (start excluded, goal
 * included), or null when unreachable / too far to search. Smoothed with
 * line-of-sight so bots cut corners instead of tracing grid steps.
 */
export function findPath(world: World, sx: number, sz: number, tx: number, tz: number): { x: number; z: number }[] | null {
  const n = navOf(world);
  // per-call overlay: today's parked/driven cars, grounded planes and builder pieces
  const blk = n.blocked.slice();
  for (const c of world.circles) {
    if (!isDynamic(c) || c.r <= 0.05 || c.air) continue;
    fillCircle(n, c.x, c.z, c.r + AGENT_R, blk);
  }
  const s = freeCell(n, blk, Math.floor((sx - n.x0) / CS), Math.floor((sz - n.z0) / CS));
  const t = freeCell(n, blk, Math.floor((tx - n.x0) / CS), Math.floor((tz - n.z0) / CS));
  if (s < 0 || t < 0) return null;
  if (s === t) return [{ x: tx, z: tz }];
  const N = n.cols * n.rows;
  const gScore = new Float32Array(N).fill(Infinity);
  const from = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  // binary min-heap of [f, idx]
  const hf: number[] = [], hi: number[] = [];
  const push = (f: number, i: number) => {
    let k = hf.length; hf.push(f); hi.push(i);
    while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hf[k] = hf[p]; hi[k] = hi[p]; k = p; }
    hf[k] = f; hi[k] = i;
  };
  const pop = (): number => {
    const top = hi[0], lf = hf.pop()!, li = hi.pop()!;
    const len = hf.length;
    if (len > 0) {
      let k = 0;
      for (;;) {
        let c = 2 * k + 1; if (c >= len) break;
        if (c + 1 < len && hf[c + 1] < hf[c]) c++;
        if (hf[c] >= lf) break;
        hf[k] = hf[c]; hi[k] = hi[c]; k = c;
      }
      hf[k] = lf; hi[k] = li;
    }
    return top;
  };
  const tcx = t % n.cols, tcz = (t / n.cols) | 0;
  const h = (i: number) => { const dx = Math.abs((i % n.cols) - tcx), dz = Math.abs(((i / n.cols) | 0) - tcz); return (dx + dz + (SQ2 - 2) * Math.min(dx, dz)); };
  gScore[s] = 0; push(h(s), s);
  let expanded = 0, found = false;
  while (hf.length) {
    const cur = pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (cur === t) { found = true; break; }
    if (++expanded > MAX_EXPAND) return null;
    const cx = cur % n.cols, cz = (cur / n.cols) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const x = cx + dx, z = cz + dz;
      if (x < 0 || z < 0 || x >= n.cols || z >= n.rows) continue;
      const ni = z * n.cols + x;
      if (blk[ni] || closed[ni]) continue;
      if (dx && dz && (blk[cz * n.cols + x] || blk[z * n.cols + cx])) continue; // no corner cutting
      const g = gScore[cur] + (dx && dz ? SQ2 : 1);
      if (g < gScore[ni]) { gScore[ni] = g; from[ni] = cur; push(g + h(ni), ni); }
    }
  }
  if (!found) return null;
  const cells: number[] = [];
  for (let c = t; c !== -1; c = from[c]) cells.push(c);
  cells.reverse();
  // string-pull: keep only cells needed to preserve line of sight
  const out: number[] = [];
  let anchor = 0;
  for (let i = 2; i < cells.length; i++) {
    if (!los(n, blk, cells[anchor], cells[i])) { out.push(cells[i - 1]); anchor = i - 1; }
  }
  out.push(cells[cells.length - 1]);
  const pts = out.map((c) => ({ x: n.x0 + ((c % n.cols) + 0.5) * CS, z: n.z0 + (((c / n.cols) | 0) + 0.5) * CS }));
  pts[pts.length - 1] = { x: tx, z: tz }; // end exactly on the goal
  return pts;
}
