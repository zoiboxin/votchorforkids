import { test, expect } from "bun:test";
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";
import { SEASONS } from "../src/lib/game/seasons";
import { GameEngine } from "../src/lib/game/engine";
import { CHUTE_AUTO_ALT, CHUTE_FLARE_VY } from "../src/lib/game/constants";
import { encodeAlt, decodeAlt } from "../src/lib/game/net/protocol";

const look: any = { fac: "protester", outfit: "", skin: "#e0b890", shirt: "#444", pants: "#333", shoe: "#222", hair: "#222", hairStyle: "short", cap: false, capColor: "#000", glasses: false, age: "young", girl: false };
const newEngine = (id: string) => { const e: any = new GameEngine(generateSeasonWorld(id), look, () => {}, 4242, 0, "match"); e.reset(look); e.start(); return e; };
const agl = (e: any) => e.player.y - Math.max(e.M.terrain(e.player.x, e.player.z), 0);

test("drop: a dive steers, Space opens the chute, the canopy flares to a soft landing (every season)", () => {
  const bad: string[] = [];
  for (const s of SEASONS) {
    const e = newEngine(s.id);
    if (e.deploy?.phase !== "ship") { bad.push(`${s.id}: no ship phase at start`); continue; }
    e.queueJump();
    if (e.deploy.phase !== "fall") { bad.push(`${s.id}: Space on the ship did not jump`); continue; }
    // WASD steers the dive
    const x0 = e.player.x, z0 = e.player.z;
    e.input.f = 1; e.input.yaw = 0.7;
    for (let i = 0; i < 20; i++) e.update(0.05);
    if (Math.hypot(e.player.x - x0, e.player.z - z0) < 6) bad.push(`${s.id}: the dive barely moved with W held`);
    if ((e.deploy.fw ?? 0) < 0.5) bad.push(`${s.id}: no dive lean while holding W`);
    e.input.f = 0;
    // Space too soon after the jump does nothing; after the grace it opens the pack
    const hp0 = e.hp;
    e.deploy.ft = 0; e.queueJump();
    if (e.deploy.phase !== "fall") bad.push(`${s.id}: the chute opened inside the grace period`);
    e.deploy.ft = 5; e.queueJump();
    if (e.deploy.phase !== "chute" || e.deploy.opened !== "manual") bad.push(`${s.id}: Space did not open the chute`);
    let vyTouch = 0;
    for (let i = 0; i < 2400 && e.deploy; i++) { vyTouch = e.deploy.vy; e.update(0.05); }
    if (e.deploy) bad.push(`${s.id}: never landed`);
    if (Math.abs(vyTouch) > CHUTE_FLARE_VY + 1.2) bad.push(`${s.id}: touched down at ${vyTouch.toFixed(1)} u/s, the flare should leave about ${CHUTE_FLARE_VY}`);
    if (e.hp < hp0 - 0.01) bad.push(`${s.id}: lost ${hp0 - e.hp} hp on landing`);
  }
  expect(bad).toEqual([]);
}, 240000);

test("drop: with no Space the chute opens itself at the safe height, then the same soft landing", () => {
  const bad: string[] = [];
  for (const id of ["s1", "s2", "s9", "s20", "s27"]) {
    const e = newEngine(id);
    e.queueJump();
    let openedAgl = -1;
    for (let i = 0; i < 4000 && e.deploy; i++) {
      const before = e.deploy.phase;
      e.update(0.05);
      if (before === "fall" && e.deploy?.phase === "chute") openedAgl = agl(e);
    }
    if (e.deploy) bad.push(`${id}: never landed`);
    if (openedAgl < 0) bad.push(`${id}: the chute never opened`);
    else if (Math.abs(openedAgl - CHUTE_AUTO_ALT) > 8) bad.push(`${id}: auto-opened at ${openedAgl.toFixed(0)} u above ground, wanted about ${CHUTE_AUTO_ALT}`);
  }
  expect(bad).toEqual([]);
}, 120000);

test("drop: the altitude byte carries a full season drop (up to 160 u) and keeps ground precision", () => {
  for (const y of [0, 0.25, 1.5, 12.3, 39.9]) expect(Math.abs(decodeAlt(encodeAlt(y)) - y)).toBeLessThanOrEqual(0.25);
  for (const y of [90, 150, 160, 200]) expect(Math.abs(decodeAlt(encodeAlt(y)) - y)).toBeLessThanOrEqual(1.01);
  expect(decodeAlt(encodeAlt(-5))).toBe(0);
});
