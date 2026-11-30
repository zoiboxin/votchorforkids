import { test, expect } from "bun:test";
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";
import { SEASONS } from "../src/lib/game/seasons";
import { GameEngine } from "../src/lib/game/engine";
import { resolve } from "../src/lib/game/worldgen";
import { FREE_FLEET_TYPES, SEASON_RENDERS_PLANES, seasonCarRenderer } from "../src/lib/game/fleet";
import { ITEMS, POWERS, TOOLS, TOOL_SPAWN, SHOP_VEHICLE_TYPES, VEHICLE_LABELS } from "../src/lib/game/constants";
/* ================= SEASON PARITY CONTRACT =================
 * The same game in every season: only the map, the look and where things sit may change.
 * Every season (S1-S27) is built headless and held to the same list. A failure names the season and the rule. */
const look: any = { fac: "protester", outfit: "", skin: "#e0b890", shirt: "#444", pants: "#333", shoe: "#222", hair: "#222", hairStyle: "short", cap: false, capColor: "#000", glasses: false, age: "young", girl: false };
const free = (e: any, o: { x: number; z: number }, r = 0.45) => { const q = { x: o.x, z: o.z }; resolve(q, r, e.world); return Math.abs(q.x - o.x) < 0.06 && Math.abs(q.z - o.z) < 0.06; };
const all = SEASONS.map((s) => {
  const world: any = generateSeasonWorld(s.id);
  const e: any = new GameEngine(world, look, () => {}, 4242, 0, "match");
  return { id: s.id, world, e, areaKm2: Math.PI * (e.M.wallR / 1000) ** 2 };
});
const fails: string[] = [];
const must = (cond: boolean, msg: string) => { if (!cond) fails.push(msg); };

test("§1 loot: the same things to find in every season", () => {
  const dens: Record<string, number[]> = { tools: [], items: [], gems: [] };
  for (const { id, e, areaKm2 } of all) {
    const toolKinds = new Set(e.toolEnts.map((t: any) => t.kind));
    for (const t of TOOLS) if (TOOL_SPAWN[t.kind] > 0) must(toolKinds.has(t.kind), `${id}: no ${t.kind} anywhere on the map`);
    const gemKinds = new Set(e.powers.map((p: any) => POWERS[p.def].kind));
    for (const p of POWERS) must(gemKinds.has(p.kind), `${id}: no ${p.kind} gem`);
    const itemDefs = new Set(e.items.map((i: any) => i.def));
    must(itemDefs.size >= ITEMS.length * 0.7, `${id}: only ${itemDefs.size}/${ITEMS.length} snack kinds`);
    must(e.licenses.length >= 8, `${id}: ${e.licenses.length} licence cards`);
    for (const o of [...e.toolEnts, ...e.powers, ...e.items, ...e.licenses]) {
      must(Math.hypot(o.x, o.z) < e.M.wallR, `${id}: a pickup lies outside the arena`);
      must(free(e, o), `${id}: a pickup sits inside a wall/tree/car at ${Math.round(o.x)},${Math.round(o.z)}`);
    }
    dens.tools.push(e.toolEnts.length / areaKm2); dens.items.push(e.items.length / areaKm2); dens.gems.push(e.powers.length / areaKm2);
  }
  // tools and snacks scale with the arena (gems stay rare on purpose, so they are not density-matched)
  for (const k of ["tools", "items"]) {
    const lo = Math.min(...dens[k]), hi = Math.max(...dens[k]);
    must(hi / lo <= 1.4, `${k} density per km² differs ${(hi / lo).toFixed(2)}× between seasons (${lo.toFixed(1)} → ${hi.toFixed(1)}), limit 1.4×`);
  }
  expect(fails.filter((f) => /pickup|kinds|gem|licence|anywhere|density/.test(f))).toEqual([]);
});

test("§2 vehicles: the full free fleet exists and every body can be seen", () => {
  const bad: string[] = [];
  for (const { id, world, e } of all) {
    const parked = new Map<number, number>(); for (const c of world.cars) parked.set(c.t, (parked.get(c.t) ?? 0) + 1);
    const traffic = new Set<number>(e.traffic.map((t: any) => t.t));
    for (const t of FREE_FLEET_TYPES) if ((parked.get(t) ?? 0) < 1) bad.push(`${id}: no parked ${VEHICLE_LABELS[t]}`);
    for (const t of [4, 5, 10]) if (!traffic.has(t)) bad.push(`${id}: no ${VEHICLE_LABELS[t]} in ring traffic`);
    for (const t of [...parked.keys(), ...traffic]) if (!seasonCarRenderer(t)) bad.push(`${id}: ${VEHICLE_LABELS[t]} (type ${t}) is in the world but no season renderer draws it`);
  }
  // the shop garage: every purchasable vehicle must be drawable wherever it spawns
  for (const t of SHOP_VEHICLE_TYPES) if (!seasonCarRenderer(t)) bad.push(`shop garage: ${VEHICLE_LABELS[t]} (type ${t}) is invisible on season arenas`);
  expect([...new Set(bad)].slice(0, 40)).toEqual([]);
});

test("§3 law: four police stations on free ground inside villages, and an arrest completes", () => {
  const bad: string[] = [];
  for (const { id, world, e } of all) {
    const st: any[] = e.stations ?? [];
    if (st.length !== 4) { bad.push(`${id}: ${st.length} police stations (want 4)`); continue; }
    for (const s of st) {
      const village = world.pois.find((p: any) => Math.hypot(s.x - p.x, s.z - p.z) < p.r * 1.25);
      if (!village) bad.push(`${id}: station "${s.name}" is not inside a village`);
      if (!free(e, s, 3)) bad.push(`${id}: station "${s.name}" sits inside a wall/tree`);
    }
  }
  expect(bad.slice(0, 30)).toEqual([]);
});

test("§3b law: the arrest flow completes in under a minute on every season", () => {
  const bad: string[] = [];
  for (const { id, world } of all) {
    const e: any = new GameEngine(world, look, () => {}, 99, undefined, "match");
    e.start(); e.deploy = null; e.invulnT = 0;
    e.player.x = 40; e.player.z = 40; e.cops[0].x = 42; e.cops[0].z = 40;
    e.catchPlayer(e.cops[0]);
    let done = -1;
    for (let t = 0; t < 70 / 0.05 && done < 0; t++) { e.update(0.05); if (e.arrest === "free" && e.elapsed > 5) done = e.elapsed; }
    if (done < 0 || done > 60) bad.push(`${id}: arrest not finished after 70 s (state ${e.arrest})`);
  }
  expect(bad).toEqual([]);
}, 180000);

test("§4 aviation: no plane is solid but invisible", () => {
  const bad = all.filter(({ e }) => e.planes.length > 0 && !SEASON_RENDERS_PLANES).map(({ id, e }) => `${id}: ${e.planes.length} planes are simulated with solid colliders but season arenas do not draw them`);
  expect(bad.slice(0, 3)).toEqual([]);
});

test("§5 delivery point: inside the arena, near the capital, on free ground", () => {
  const bad: string[] = [];
  for (const { id, world, e } of all) {
    const b = e.ballot;
    if (!b) { bad.push(`${id}: no per-map delivery point (engine.ballot)`); continue; }
    const cap = world.pois[0];
    if (Math.hypot(b.x - cap.x, b.z - cap.z) > cap.r * 1.2) bad.push(`${id}: delivery point is ${Math.round(Math.hypot(b.x - cap.x, b.z - cap.z))}u from the capital`);
    if (!free(e, b, 2)) bad.push(`${id}: delivery point sits inside a wall/tree`);
  }
  expect(bad.slice(0, 30)).toEqual([]);
});
