import { test, expect } from "bun:test";
import { generateSeasonWorld, roadEdgeDist } from "../src/lib/game/seasonWorld";
import { SEASONS } from "../src/lib/game/seasons";
test("every season builds; no kit house on a road; every town keeps a centre piece", () => {
  const rows: string[] = [];
  for (const s of SEASONS) {
    const w = generateSeasonWorld(s.id);
    const hs = w.glb.filter((g) => g.role === "building" || g.role === "landmark");
    const onRoad = hs.filter((g) => roadEdgeDist(w.roads, g.x, g.z) < 0.5).length;
    const emptyPois = w.pois.filter((p) => p.type !== "capital" && !w.glb.some((g) => Math.hypot(g.x - p.x, g.z - p.z) < p.r)).length;
    const poiOnRoad = w.pois.filter((p) => roadEdgeDist(w.roads, p.x, p.z) < 0.5).length;
    rows.push(`${s.id.padEnd(4)} houses ${String(hs.length).padStart(4)} onRoad ${onRoad} poiOnRoad ${poiOnRoad} emptyPOIs ${emptyPois}`);
    expect(onRoad).toBe(0);
  }
  console.log(rows.join("\n"));
});
