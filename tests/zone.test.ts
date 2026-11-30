import { test, expect } from "bun:test";
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";
import { GameEngine } from "../src/lib/game/engine";
const look: any = { fac: "protester", outfit: "", skin: "#e0b890", shirt: "#444", pants: "#333", shoe: "#222", hair: "#222", hairStyle: "short", cap: false, capColor: "#000", glasses: false, age: "young", girl: false };
const mk = (seed: number, seat?: number) => new GameEngine(generateSeasonWorld("s1") as any, look, () => {}, seed, seat, "match") as any;
test("every circle sits fully inside the one before it", () => {
  for (let i = 0; i < 40; i++) {
    const e = mk(1000 + i);
    const c = e.zoneCircles;
    expect(c.length).toBe(e.M.zoneRadii.length);
    for (let k = 1; k < c.length; k++) {
      const d = Math.hypot(c[k].x - c[k - 1].x, c[k].z - c[k - 1].z);
      expect(d + c[k].r).toBeLessThanOrEqual(c[k - 1].r + 1.5);   // contained (1.5u rounding slack)
    }
    expect(Math.hypot(c[1].x, c[1].z) + c[1].r).toBeLessThanOrEqual(e.M.wallR);
  }
});
test("solo matches roll different zones, relay sessions share them", () => {
  const solo = [mk(7), mk(7), mk(7)].map((e) => JSON.stringify(e.zoneCircles[3]));
  expect(new Set(solo).size).toBeGreaterThan(1);                   // random per solo match
  const a = mk(424242, 0), b = mk(424242, 3);
  expect(JSON.stringify(a.zoneCircles)).toBe(JSON.stringify(b.zoneCircles)); // identical for every seat in a room
  expect(JSON.stringify(a.zoneCircles)).not.toBe(JSON.stringify(mk(424243, 0).zoneCircles));
});
test("centres really move (not always the middle)", () => {
  let offs = 0;
  for (let i = 0; i < 20; i++) { const c = mk(77 + i).zoneCircles; if (Math.hypot(c[3].x, c[3].z) > 20) offs++; }
  expect(offs).toBeGreaterThan(15);
});
test("white circle, eta and sweep", () => {
  const e = mk(5);
  e.mode = "match"; e.phase = "day"; e.phaseT = 110; e.elapsed = 10;
  expect(e.zoneWhite()).toEqual(e.zoneCircles[1]);                 // the first safe zone is known from the start
  expect(Math.round(e.zoneEta().secs)).toBe(110 + 16 + 75);         // day + dusk + night until the dawn shrink
  e.phase = "night"; e.phaseT = 30; expect(Math.round(e.zoneEta().secs)).toBe(30);
  const before = { ...e.zoneCircle() };
  e.shrinkZone();                                                    // dawn: the wall starts closing
  expect(e.zoneLevel).toBe(1);
  expect(e.zoneShrinking()).toBe(true);
  expect(e.zoneWhite()).toEqual(e.zoneCircles[1]);                  // while sweeping, white = where it is heading
  e.elapsed += 11;                                                   // halfway
  const mid = e.zoneCircle();
  expect(mid.r).toBeLessThan(before.r); expect(mid.r).toBeGreaterThan(e.zoneCircles[1].r);
  e.elapsed += 30;                                                   // settled
  expect(e.zoneShrinking()).toBe(false);
  expect(e.zoneCircle()).toEqual(e.zoneCircles[1]);
  expect(e.zoneWhite()).toEqual(e.zoneCircles[2]);                  // the next one is now marked
  const pull = e.zonePull(e.zoneCircles[1].x + 5000, e.zoneCircles[1].z, 10);
  expect(Math.hypot(pull.x - e.zoneCircles[1].x, pull.z - e.zoneCircles[1].z)).toBeCloseTo(e.zoneCircles[1].r - 10, 0);
});
test("final circle: no more shrink, no white circle", () => {
  const e = mk(9); e.mode = "match"; e.zoneLevel = e.zoneCircles.length - 1;
  expect(e.zoneWhite()).toBeNull(); expect(e.zoneEta()).toBeNull();
});
