import { test, expect } from "bun:test";
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";
import { GameEngine } from "../src/lib/game/engine";
const look: any = { fac: "protester", outfit: "", skin: "#e0b890", shirt: "#444", pants: "#333", shoe: "#222", hair: "#222", hairStyle: "short", cap: false, capColor: "#000", glasses: false, age: "young", girl: false };
test("bots, townsfolk and zombies follow an OFF-CENTRE safe zone", () => {
  const e: any = new GameEngine(generateSeasonWorld("s1") as any, look, () => {}, 31337, undefined, "match");
  e.start(); e.deploy = null; e.invulnT = 9999;
  const out = (list: any[], pred: (o: any) => boolean = () => true) => { const z = e.zoneCircle(); return list.filter((o) => pred(o) && Math.hypot(o.x - z.x, o.z - z.z) > z.r + 3).length; };
  const alive = (o: any) => o.alive !== false && !o.dead;
  const rows: string[] = [];
  const N = 4;
  const worst = { crew: 0, civ: 0, zombie: 0 };
  for (let lvl = 1; lvl <= N; lvl++) {
    e.phase = "night"; e.phaseT = 0.05;                        // jump to dawn: the wall starts closing (host path)
    e.shrinkZone();
    const w = e.zoneCircles[lvl];
    for (let t = 0; t < 70 / 0.05; t++) e.update(0.05);      // 70 s of game time: the 22 s sweep + 48 s settled
    const z = e.zoneCircle();
    const crewIn = e.crew.filter((c: any) => c.alive);
    worst.crew = Math.max(worst.crew, out(crewIn)); worst.civ = Math.max(worst.civ, out(e.civs, alive)); worst.zombie = Math.max(worst.zombie, out(e.zombies, alive));
    rows.push(`lvl ${lvl}: wall centre (${Math.round(z.x)},${Math.round(z.z)}) r${Math.round(z.r)} | crew alive ${crewIn.length}, outside ${out(crewIn)} | townsfolk alive ${e.civs.filter(alive).length}, outside ${out(e.civs, alive)} | cops outside ${out(e.cops)} | zombies outside ${out(e.zombies, alive)}`);
  }
  console.log(rows.join("\n"));
  expect(worst.crew).toBe(0); expect(worst.civ).toBe(0); expect(worst.zombie).toBe(0); // nobody who is still alive is left outside the wall
});
