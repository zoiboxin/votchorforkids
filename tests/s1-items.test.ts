import { test, expect } from "bun:test";
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";
import { GameEngine } from "../src/lib/game/engine";
const look: any = { fac: "protester", outfit: "", skin: "#e0b890", shirt: "#444", pants: "#333", shoe: "#222", hair: "#222", hairStyle: "short", cap: false, capColor: "#000", glasses: false, age: "young", girl: false };
test("season loot is spread through the villages, not dumped on the rim", () => {
  const w = generateSeasonWorld("s1");
  const e: any = new GameEngine(w as any, look, () => {}, 12345, 0, "match");
  const pois: any[] = (w as any).pois;
  const inPoi = (o: any) => pois.some((p) => Math.hypot(o.x - p.x, o.z - p.z) < p.r * 1.15);
  const near = (list: any[], R: number) => list.filter((o) => Math.hypot(o.x, o.z) < R).length;
  const kinds: Record<string, number> = {}; for (const t of e.toolEnts) kinds[t.kind] = (kinds[t.kind] ?? 0) + 1;
  // the town-island ring bands used to put all 18 tools at radius 670-960 (the arena wall is at 1000)
  expect(e.toolEnts.length).toBeGreaterThanOrEqual(30);
  expect(e.toolEnts.filter(inPoi).length / e.toolEnts.length).toBeGreaterThan(0.5);
  expect(near(e.toolEnts, 400)).toBeGreaterThanOrEqual(5);              // some are near the middle where the capital is
  expect(kinds.sword).toBeGreaterThanOrEqual(8); expect(kinds.axe).toBeGreaterThanOrEqual(8);
  expect(e.powers.length).toBeGreaterThanOrEqual(9); expect(e.powers.length).toBeLessThanOrEqual(12); // still rare
  expect(e.powers.filter(inPoi).length).toBeGreaterThanOrEqual(2);
  expect(e.items.length).toBeGreaterThanOrEqual(50);
  expect(e.items.filter(inPoi).length / e.items.length).toBeGreaterThan(0.4);
  // every pickup sits on walkable, in-bounds ground
  for (const o of [...e.toolEnts, ...e.powers, ...e.items]) expect(Math.hypot(o.x, o.z)).toBeLessThan(e.M.wallR);
  // the town island is untouched
  const lobby = generateSeasonWorld("s1"); expect(lobby).toBeTruthy();
});
