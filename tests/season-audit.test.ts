import { test } from "bun:test";
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";
import { SEASONS } from "../src/lib/game/seasons";
import { GameEngine } from "../src/lib/game/engine";
import { isKitType } from "../src/lib/game/cars/kit";
import { VEHICLE_LABELS } from "../src/lib/game/constants";
const look: any = { fac: "protester", outfit: "", skin: "#e0b890", shirt: "#444", pants: "#333", shoe: "#222", hair: "#222", hairStyle: "short", cap: false, capColor: "#000", glasses: false, age: "young", girl: false };
test("season parity audit", () => {
  const rows: string[] = [];
  const typeTotals: Record<number, number> = {};
  for (const s of SEASONS) {
    const w: any = generateSeasonWorld(s.id);
    const e: any = new GameEngine(w, look, () => {}, 4242, 0, "match");
    const M = e.M;
    const ct: Record<number, number> = {}; for (const c of w.cars) ct[c.t] = (ct[c.t] ?? 0) + 1;
    for (const c of w.cars) typeTotals[c.t] = (typeTotals[c.t] ?? 0) + 1;
    const kitCars = w.cars.filter((c: any) => isKitType(c.t)).length;
    const inMap = (o: any) => Math.hypot(o.x, o.z) < M.wallR;
    const glbBy: Record<string, number> = {}; for (const g of w.glb) glbBy[g.role] = (glbBy[g.role] ?? 0) + 1;
    rows.push([
      s.id.padEnd(4), `${(M.wallR * 2 / 1000).toFixed(0)}km`.padEnd(4), `pois ${String(w.pois.length).padStart(2)}`,
      `cars ${String(w.cars.length).padStart(3)} (kit ${String(kitCars).padStart(3)}, types ${Object.keys(ct).length})`,
      `traffic ${e.traffic.length}`, `tools ${String(e.toolEnts.length).padStart(2)}`, `gems ${String(e.powers.length).padStart(2)}`, `items ${String(e.items.length).padStart(3)}`,
      `lic ${e.licenses.length}`, `cops ${String(e.cops.length).padStart(2)}`, `vans ${e.vans.length}`, `votes ${e.votes?.length ?? "-"}`, `camps ${w.camps.length}`,
      `glb ${Object.entries(glbBy).map(([k, v]) => `${k[0]}${v}`).join("/")}`,
      `copsOut ${e.cops.filter((c: any) => !inMap(c)).length} vansOut ${e.vans.filter((c: any) => !inMap(c)).length}`,
    ].join(" | "));
  }
  console.log(rows.join("\n"));
  console.log("\nparked-car body types across all 27 seasons:", Object.entries(typeTotals).map(([t, n]) => `${t}:${VEHICLE_LABELS[+t]} ×${n}`).join(", "));
});
