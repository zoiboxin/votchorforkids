import { test, expect } from "bun:test";
import { generateSeasonWorld } from "../src/lib/game/seasonWorld";
import { GameEngine } from "../src/lib/game/engine";

const look: any = { fac: "protester", outfit: "", skin: "#e0b890", shirt: "#444", pants: "#333", shoe: "#222", hair: "#222", hairStyle: "short", cap: false, capColor: "#000", glasses: false, age: "young", girl: false };
const make = (id: string) => { const e: any = new GameEngine(generateSeasonWorld(id), look, () => {}, 4242, 0, "match"); e.reset(look); e.start(); return e; };

test("after you fall the camera rides with someone else, even while the others are still in the sky", () => {
  for (const id of ["s1", "s2", "s9", "s20"]) {
    const e = make(id);
    e.queueJump(); e.update(0.05);              // the player leaves the ship; every bot is still aboard
    e.deploy = null; e.invulnT = 0; e.hp = 0;
    for (let i = 0; i < 80; i++) e.update(0.05); // 4 s: past the death fall
    expect(e.lost).toBe(true);
    expect(e.spectating).toBe(true);
    expect(e.specName.length).toBeGreaterThan(0);
    const f = e.specFocus();
    expect(f).not.toBeNull();
    expect(Number.isFinite(f.y)).toBe(true);
    expect(e.deathPlace).toBe(100);
  }
});

test("next and previous cycle the living in a stable order, and the camera follows the ground", () => {
  const e = make("s2");
  e.queueJump(); e.update(0.05); e.deploy = null; e.invulnT = 0; e.hp = 0;
  for (let i = 0; i < 80; i++) e.update(0.05);
  const first = e.specKey;
  e.nextSpec(); const second = e.specKey;
  expect(second).not.toBe(first);
  e.prevSpec();
  expect(e.specKey).toBe(first);
  // a full lap returns to the start
  const n = e.specTargets().length;
  for (let i = 0; i < n; i++) e.nextSpec();
  expect(e.specKey).toBe(first);
  // a watched bot that falls hands the camera to the next soul
  const idx = e.crew.findIndex((c: any) => `c${c.id}` === e.specKey);
  if (idx >= 0) e.crew[idx].alive = false;
  const f = e.specFocus();
  expect(f).not.toBeNull();
  expect(e.specKey).not.toBe(first);
});
