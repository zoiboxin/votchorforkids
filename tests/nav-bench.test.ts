import { test } from "bun:test";
import { generateWorld } from "/Users/amj/7Nights/votchorforkids/src/lib/game/worldgen";
import { findPath, buildNavGrid } from "/Users/amj/7Nights/votchorforkids/src/lib/game/navgrid";
import { stepNpc } from "/Users/amj/7Nights/votchorforkids/src/lib/game/sim";
test("real world", () => {
  const w = generateWorld();
  let t = performance.now(); const n = buildNavGrid(w);
  console.log("grid", n.cols, "x", n.rows, "build ms", (performance.now() - t).toFixed(1), "blocked%", (100 * n.blocked.reduce((a, b) => a + b, 0) / n.blocked.length).toFixed(1));
  // random bot trips: compare stuck rate with/without nav
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const run = (useNav: boolean) => {
    seed = 7; let ok = 0, tot = 0;
    for (let i = 0; i < 150; i++) {
      const a = { x: (rnd() - 0.5) * 500, z: (rnd() - 0.5) * 500 }, g = { x: (rnd() - 0.5) * 500, z: (rnd() - 0.5) * 500 };
      if (!findPath(w, a.x, a.z, g.x, g.z)) continue;
      const b: any = { x: a.x, z: a.z, vx: 0, vz: 0, face: 0 };
      const test = { ...w, boxes: w.boxes } as any;
      for (let k = 0; k < 30 * 200; k++) {
        if (!useNav) { /* disable by pre-setting a dummy so path never requested */ }
        stepNpc(b, g.x, g.z, 6, 1 / 30, w);
        if (Math.hypot(b.x - g.x, b.z - g.z) < 2) { ok++; break; }
      }
      tot++;
    }
    return `${ok}/${tot}`;
  };
  t = performance.now();
  console.log("reached with nav:", run(true), "ms", (performance.now() - t).toFixed(0));
});
