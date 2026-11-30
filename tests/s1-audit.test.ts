import { test } from "bun:test";
import { generateSeasonWorld, snowIceMask, roadEdgeDist } from "../src/lib/game/seasonWorld";
test("s1 audit", () => {
  const w = generateSeasonWorld("s1");
  const roads = w.roads;
  const edge = (x: number, z: number) => roadEdgeDist(roads, x, z);
  const ice = (x: number, z: number) => snowIceMask(x, z, w.map.terrain(x, z), w.map.iceClear?.(x, z) ?? 1);
  // glb pieces (houses, landmarks) on the tarmac
  const onRoad = w.glb.filter((g) => (g.role === "building" || g.role === "landmark") && edge(g.x, g.z) < 0.5);
  console.log("glb buildings/landmarks:", w.glb.filter((g) => g.role === "building" || g.role === "landmark").length, "ON ROAD:", onRoad.length, onRoad.slice(0, 5).map((g) => `${g.name}@${Math.round(g.x)},${Math.round(g.z)}`).join(" | "));
  const bOn = w.buildings.filter((b) => edge(b.x, b.z) < 0.5);
  console.log("procedural buildings:", w.buildings.length, "ON ROAD:", bOn.length);
  console.log("POIs on a road (centre within road):", w.pois.filter((p) => edge(p.x, p.z) < 0.5).map((p) => p.name + "@" + Math.round(p.x) + "," + Math.round(p.z)).join(", "));
  const treeIce = w.trees.filter((t) => ice(t.x, t.z) > 0.35);
  console.log("trees:", w.trees.length, "on ice (>0.35):", treeIce.length, " glb trees on ice:", w.glb.filter((g) => g.role === "tree" && ice(g.x, g.z) > 0.35).length, "/", w.glb.filter((g) => g.role === "tree").length);
  // ice sampled along roads
  let roadIce = 0, roadN = 0;
  for (const s of roads) for (let t = 0; t <= 1; t += 0.1) { const x = s.x1 + (s.x2 - s.x1) * t, z = s.z1 + (s.z2 - s.z1) * t; roadN++; if (ice(x, z) > 0.3) roadIce++; }
  console.log("road samples on ice:", roadIce, "/", roadN);
  // ice near roads (within 12 of the edge)
  let near = 0, nearN = 0;
  for (const s of roads) for (let t = 0; t <= 1; t += 0.1) for (const off of [-9, 9]) { const nx = -(s.z2 - s.z1), nz = s.x2 - s.x1, L = Math.hypot(nx, nz) || 1; const x = s.x1 + (s.x2 - s.x1) * t + (nx / L) * off, z = s.z1 + (s.z2 - s.z1) * t + (nz / L) * off; nearN++; if (ice(x, z) > 0.3) near++; }
  console.log("roadside (9u) samples on ice:", near, "/", nearN);
  console.log("ponds:", w.ponds.length, "ponds touching a road:", w.ponds.filter((p) => edge(p.x, p.z) < p.r).length, " trees in ponds:", w.trees.filter((t) => w.ponds.some((p) => Math.hypot(t.x - p.x, t.z - p.z) < p.r + 1)).length);
  console.log("map", w.map.sizeKm ?? "", "wallR", w.map.wallR, "pois", w.pois.length, "roads", roads.length);
});
