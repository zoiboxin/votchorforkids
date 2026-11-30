import { test, expect } from "bun:test";
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";
import { GameEngine } from "../src/lib/game/engine";
import { resolve } from "../src/lib/game/worldgen";
import { BOT_DROP_REACH } from "../src/lib/game/constants";

const look: any = { fac: "protester", outfit: "", skin: "#e0b890", shirt: "#444", pants: "#333", shoe: "#222", hair: "#222", hairStyle: "short", cap: false, capColor: "#000", glasses: false, age: "young", girl: false };
const make = (id: string) => { const e: any = new GameEngine(generateSeasonWorld(id), look, () => {}, 4242, 0, "match"); e.reset(look); e.start(); return e; };

test("bots ride the ship, jump at their own points, dive, open a chute and land on their spot", () => {
  const bad: string[] = [];
  for (const id of ["s1", "s2", "s9", "s20", "s27"]) {
    const e = make(id);
    const bots = e.crew.filter((c: any) => c.drop);
    if (bots.length < 90) { bad.push(`${id}: only ${bots.length} bots are riding the ship`); continue; }
    // jump points are spread along the route, not bunched
    const jus = bots.map((c: any) => c.drop.ju).sort((a: number, b: number) => a - b);
    const L = e.shipPathLen();
    if (jus[jus.length - 1] - jus[0] < L * 0.5) bad.push(`${id}: jump points only span ${(((jus[jus.length - 1] - jus[0]) / L) * 100).toFixed(0)}% of the route`);
    const spot = new Map(bots.map((c: any) => [c.id, { x: c.x, z: c.z }]));
    const inSky = (c: any) => !!c.drop;
    const seen = { ship: 0, fall: 0, chute: 0 };
    let moved = 0, maxAgl = 0;
    // the player stays aboard and the AFK auto-drop ends the ride, like a real idle player
    for (let i = 0; i < 2400; i++) {
      e.update(0.05);
      for (const c of e.crew) {
        if (!c.drop) continue;
        seen[c.drop.ph as "ship" | "fall" | "chute"]++;
        const s = spot.get(c.id)!;
        if (Math.hypot(c.x - s.x, c.z - s.z) > 0.01) moved++;       // parked while in the sky
        maxAgl = Math.max(maxAgl, c.drop.y - e.M.terrain(c.drop.x, c.drop.z));
      }
      if (e.phase !== "day") break;
      if (!e.crew.some(inSky) && i > 40) break;
    }
    if (seen.fall === 0) bad.push(`${id}: no bot was ever seen in freefall`);
    if (seen.chute === 0) bad.push(`${id}: no bot was ever seen under a canopy`);
    if (moved > 0) bad.push(`${id}: ${moved} sky frames moved a parked bot body`);
    const still = e.crew.filter((c: any) => c.drop).length;
    if (still > 0) bad.push(`${id}: ${still} bots never landed`);
    if (maxAgl < 100) bad.push(`${id}: bots only reached ${maxAgl.toFixed(0)} u above ground`);
    // they land where they were headed: on free ground inside the arena
    let blocked = 0, outside = 0;
    for (const c of e.crew) {
      const s = spot.get(c.id); if (!s) continue;
      if (Math.hypot(c.x, c.z) > e.M.wallR) outside++;
      const q = { x: s.x, z: s.z }; resolve(q, 0.4, e.world);
      if (Math.abs(q.x - s.x) > 0.3 || Math.abs(q.z - s.z) > 0.3) blocked++;
    }
    if (outside) bad.push(`${id}: ${outside} bots landed outside the arena`);
    if (blocked > 2) bad.push(`${id}: ${blocked} bots landed inside walls`);
  }
  expect(bad).toEqual([]);
}, 240000);

test("a bot's landing spot is within glide reach of its jump point", () => {
  const e = make("s2");
  const path = e.deployPath;
  const len = Math.hypot(path.x1 - path.x0, path.z1 - path.z0);
  const far: string[] = [];
  for (const c of e.crew) {
    if (!c.drop) continue;
    const jx = path.x0 + ((path.x1 - path.x0) / len) * c.drop.ju, jz = path.z0 + ((path.z1 - path.z0) / len) * c.drop.ju;
    const d = Math.hypot(c.x - jx, c.z - jz);
    if (d > BOT_DROP_REACH + 20) far.push(`${c.name}: ${d.toFixed(0)}u`);
  }
  expect(far).toEqual([]);
});

test("the player cannot punch or target a bot that is still in the sky", () => {
  const e = make("s2");
  const c = e.crew.find((x: any) => x.drop);
  e.deploy = null; e.invulnT = 0;
  e.player.x = c.x + 1; e.player.z = c.z; e.player.y = e.M.terrain(e.player.x, e.player.z);
  const hp = c.hp;
  e.input.yaw = Math.PI / 2; // face the bot
  e.attack();
  for (let i = 0; i < 10; i++) e.update(0.05);
  expect(c.hp).toBe(hp);
  expect(e.nearestSoulName?.() ?? "").not.toBe(c.name);
});
