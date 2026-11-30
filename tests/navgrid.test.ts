import { test, expect } from "bun:test";
import { findPath, invalidateNav } from "../src/lib/game/navgrid";
import { buildColliderGrid } from "../src/lib/game/worldgen";
import type { World } from "../src/lib/game/worldgen";
const mk = (boxes: any[], circles: any[] = []) => ({ boxes, circles, grid: buildColliderGrid(boxes, circles) }) as unknown as World;
test("routes around a wall", () => {
  const w = mk([{ x: 0, z: 0, w: 2, d: 30 }]);
  const p = findPath(w, -10, 0, 10, 0)!;
  expect(p).not.toBeNull();
  expect(p.length).toBeGreaterThan(1);
  expect(p[p.length - 1]).toEqual({ x: 10, z: 0 });
  expect(Math.max(...p.map((q) => Math.abs(q.z)))).toBeGreaterThan(14);
});
test("straight line when clear", () => {
  const w = mk([{ x: 0, z: 50, w: 2, d: 2 }]);
  expect(findPath(w, -10, 0, 10, 0)!.length).toBe(1);
});
test("null when walled in", () => {
  const w = mk([{ x: 0, z: 0, w: 20, d: 2 }, { x: 0, z: 40, w: 20, d: 2 }, { x: -20, z: 20, w: 2, d: 22 }, { x: 20, z: 20, w: 2, d: 22 }]);
  expect(findPath(w, 0, 20, 0, 80)).toBeNull();
});
test("perf on big grid", () => {
  const boxes = []; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) boxes.push({ x: i * 67.5 + 33, z: j * 67.5 + 33, w: 25, d: 25 });
  const w = mk(boxes); invalidateNav(w);
  findPath(w, -300, -300, 0, 0);
  const t = performance.now(); for (let i = 0; i < 20; i++) findPath(w, -300, -300 + i, 300, 300); 
  console.log("avg ms/path", ((performance.now() - t) / 20).toFixed(2));
});
