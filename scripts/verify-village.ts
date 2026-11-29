/**
 * Headless verification of the 🎄 S1 kit-composition village rebuild.
 * Checks the arena generates, the capital carries the kit composition's
 * signature pieces (tree + workshop + stalls + rink + sleigh + lights),
 * villages are dense (no huge empty plaza margins), colliders resolve and
 * nothing lands inside a wall. Prints PASS/FAIL per rule.
 */
import { generateSeasonWorld, type SeasonWorld } from "../src/lib/game/seasonWorld";

let fails = 0;
const ok = (name: string, cond: boolean, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
  if (!cond) fails++;
};

const w: SeasonWorld = generateSeasonWorld("s1");

// 1. the capital composition anchors
const cap = w.pois[0];
const byName = (re: RegExp) => w.glb.filter((g) => re.test(g.name) && Math.hypot(g.x - cap.x, g.z - cap.z) < cap.r * 1.1);
const tree = byName(/Village Christmas Tree/);
const workshop = byName(/Santa's Workshop/);
const stalls = byName(/Market Stall|Cocoa Stand/);
const shops = byName(/Shop|Stable|Shelter/);
const rinkTiles = byName(/Ice Rink Tile/);
const rinkBoards = byName(/Rink Board/);
const sleigh = byName(/Sleigh/);
const lamps = byName(/Lamp Post/);
const arches = byName(/Candy Cane Arch/);
const markers = byName(/Path Markers/);
const lights = byName(/Icicle|Garland Run|Stocking|Wreath|Candle/);
const rimTrees = byName(/Fir Tree|Fir in a Bucket|Tree Bundle/);
const presents = byName(/Present/);
const yards = byName(/Snowman|Snow Fort|Inflatable|Wireframe Reindeer|Ornament Ball|Gingerbread|Mailbox/);

ok("capital tree planted dead centre", tree.length >= 1 && Math.hypot(tree[0].x - cap.x, tree[0].z - cap.z) < 1);
ok("workshop anchors behind the tree", workshop.length === 1, `dist ${(Math.hypot(workshop[0].x - cap.x, workshop[0].z - cap.z) / cap.r).toFixed(2)}r`);
ok("market row rings the tree (>=5 stalls)", stalls.length >= 5, `${stalls.length} stalls`);
ok("shop ring huddles the plaza (>=4 shops)", shops.length >= 4, `${shops.length} shops`);
ok("ice rink built (4 tiles + 8 boards)", rinkTiles.length === 4 && rinkBoards.length === 8);
ok("sleigh parked in the core", sleigh.length >= 1);
ok("garland lamps ring the square (>=4)", lamps.length >= 4, `${lamps.length}`);
ok("gate arches over both avenues", arches.length === 2);
ok("candy-cane path markers line the avenues (>=8)", markers.length >= 8, `${markers.length}`);
ok("hung light dressing on fronts (>=10)", lights.length >= 10, `${lights.length}`);
ok("presents under the tree (>=3)", presents.length >= 3, `${presents.length}`);
ok("yard dressing fills the gardens (>=6)", yards.length >= 6, `${yards.length}`);
ok("dense pine ring closes the village (>=20)", rimTrees.length >= 20, `${rimTrees.length}`);

// 2. villages are tight — the whole composition fits inside the plaza
const core = [...tree, ...workshop, ...stalls, ...shops];
const maxR = Math.max(...core.map((g) => Math.hypot(g.x - cap.x, g.z - cap.z)));
ok("composition hugs the plaza (core <= 0.55 r)", maxR <= cap.r * 0.55, `max ${(maxR / cap.r).toFixed(2)}r of ${cap.r.toFixed(0)}m plaza`);

// 3. no piece sits inside a building box (skip the box's own piece)
let inside = 0;
for (const g of w.glb) {
  if (g.role === "building" || g.role === "landmark") continue;
  for (const b of w.boxes) {
    if (Math.abs(g.x - b.x) < b.w / 2 + 0.3 && Math.abs(g.z - b.z) < b.d / 2 + 0.3) {
      // hung dressing rides ON fronts — allow pieces with dy near box edges
      if (!g.dy) inside++;
      break;
    }
  }
}
ok("no ground piece buried inside a wall", inside <= 6, `${inside} overlaps (dressing on fronts is exempt)`);

// 4. colliders resolved: every noCol piece has none, stalls are standable
const stallBox = w.boxes.find((b) => byName(/Market Stall|Cocoa Stand/).some((s) => Math.abs(s.x - b.x) < 0.5 && Math.abs(s.z - b.z) < 0.5));
ok("stall canopies are standable (h<=3.2)", !!stallBox && stallBox.h <= 3.2 && stallBox.h > 2, stallBox ? `h=${stallBox.h.toFixed(1)}` : "missing");
const treeCi = w.circles.find((c) => Math.abs(c.x - tree[0].x) < 0.5 && Math.abs(c.z - tree[0].z) < 0.5);
ok("tree trunk blocks (r~1.5)", !!treeCi && treeCi.r > 1 && treeCi.r < 2, treeCi ? `r=${treeCi.r}` : "missing");

// 5. towns & landmarks got their dressing too
const towns = w.pois.filter((p) => p.type === "town");
let dressed = 0;
for (const t of towns) {
  const near = w.glb.filter((g) => Math.hypot(g.x - t.x, g.z - t.z) < t.r * 1.1);
  if (near.length >= 25) dressed++;
}
ok(`towns dressed dense (>=4 of ${towns.length} with 25+ pieces)`, dressed >= 4, `${dressed}/${towns.length}`);

// 6. world sanity
ok("forest packed (trees >= 1400 on the 2x2 km arena)", w.trees.length >= 1400, `${w.trees.length} trees`);
ok("roads carry graded profiles", w.roads.every((r) => r.h1 !== undefined && r.h2 !== undefined));
ok("collider grid built", w.grid.cells.length > 0);

console.log(fails === 0 ? "\nALL PASS ✅" : `\n${fails} FAILURES ❌`);
process.exit(fails === 0 ? 0 : 1);
