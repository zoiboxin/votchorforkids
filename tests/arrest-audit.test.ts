import { test } from "bun:test";
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";
import { generateWorld } from "../src/lib/game/worldgen";
import { GameEngine } from "../src/lib/game/engine";
const look: any = { fac: "protester", outfit: "", skin: "#e0b890", shirt: "#444", pants: "#333", shoe: "#222", hair: "#222", hairStyle: "short", cap: false, capColor: "#000", glasses: false, age: "young", girl: false };
function run(label: string, world: any, mode: "match" | "lobby") {
  const e: any = new GameEngine(world, look, () => {}, 99, undefined, mode);
  e.start(); e.deploy = null; e.invulnT = 0;
  // a player near the middle of the arena; nearest cop makes the arrest
  e.player.x = 40; e.player.z = 40;
  const cop = e.cops[0]; cop.x = 42; cop.z = 40;
  e.catchPlayer(cop);
  const log: string[] = [];
  let lockedAt = -1, releasedAt = -1, maxStall = 0;
  for (let t = 0; t < 240 / 0.05; t++) {
    e.update(0.05);
    for (const v of e.vans) maxStall = Math.max(maxStall, v.stallT ?? 0);
    if (lockedAt < 0 && e.arrest === "locked") lockedAt = e.elapsed;
    if (lockedAt >= 0 && e.arrest === "free") { releasedAt = e.elapsed; break; }
    if (t % 400 === 0) log.push(`t${Math.round(e.elapsed)} ${e.arrest}${e.vans.filter((v: any) => v.prisoner).length ? " (van carrying)" : ""} stall${maxStall.toFixed(1)}`);
  }
  console.log(`${label}: arrest=${e.arrest} lockedAt=${lockedAt.toFixed?.(0)} releasedAt=${releasedAt.toFixed?.(0)} maxVanStall=${maxStall.toFixed(1)}s station#${e.arrestStation} | ${log.join(" → ")}`);
}
test("arrest flow on the town island vs season arenas", () => {
  run("TOWN  ", generateWorld(), "match");
  for (const id of ["s1", "s2", "s9", "s20"]) run(id.padEnd(6), generateSeasonWorld(id), "match");
});
