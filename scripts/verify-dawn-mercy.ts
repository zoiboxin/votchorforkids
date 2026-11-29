/**
 * verify-dawn-mercy.ts — headless verification of the 🩸 DAWN MERCY ladder:
 *   • night N dawn: UNFED turned souls do NOT die (nights 1-6) — their max
 *     life burns to DAWN_LIFE_PCT[N] (80% → 60% → 50% → 40% → 30% → 20%)
 *   • night 7 dawn: the unfed DIE (the last night takes its due)
 *   • fed turned souls keep their life & survive every dawn
 *   • the PLAYER branch: unfed possessed player survives with burned life +
 *     a WARNING toast naming the next rung; night 7 unfed = death
 *   • the old dawn alive-cap & dusk cull are GONE (no "wall's shadow",
 *     no "Sunrise reveals" clockwork deaths)
 * Run: bun scripts/verify-dawn-mercy.ts
 */
// browser shims FIRST — the engine's audio/GLB modules no-op without DOM
(globalThis as Record<string, unknown>).document = { hidden: true, addEventListener: () => {}, getElementById: () => null };
(globalThis as Record<string, unknown>).window = globalThis;
(globalThis as Record<string, unknown>).location = new URL("http://127.0.0.1:3000/");
(globalThis as Record<string, unknown>).Request = class { url: string; constructor(url: string, _init?: unknown) { this.url = url; } };
(globalThis as Record<string, unknown>).requestAnimationFrame = (cb: (t: number) => void) => setTimeout(() => cb(Date.now()), 16);

import { generateWorld } from "../src/lib/game/worldgen";
import { GameEngine, type Crew } from "../src/lib/game/engine";
import { CREW_COUNT, CREW_HP, DAWN_LIFE_PCT, NIGHTS_TOTAL, randomAppearance } from "../src/lib/game/constants";
import type { OwnedGear } from "../src/lib/game/shop";

const toasts: string[] = [];
const toast = (m: string) => { toasts.push(m); };

const world = generateWorld();
const look = randomAppearance(() => 0.5);
const gear = { license: false, tools: [], powers: [], snacks: [] } as unknown as OwnedGear;
// 🌐 NOTE: no seat arg — seat >= 0 flips mp mode and the solo-only branches skip
const eng = new GameEngine(world, look, toast, 77);
eng.reset(look, gear);
eng.start();

let fails = 0;
const ok = (cond: boolean, label: string, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}${extra ? `  (${extra})` : ""}`);
  if (!cond) fails++;
};

/** drive the phase machine from wherever it is to the START of `phase` */
function forcePhase(p: "day" | "dusk" | "night" | "dawn") {
  const e = eng as unknown as { phase: string; phaseT: number };
  for (let guard = 0; guard < 400 && e.phase !== p; guard++) {
    e.phaseT = 0.01;
    eng.update(1 / 30);
  }
  ok(e.phase === p, `phase machine reached "${p}"`, `phase=${e.phase} nightNo=${eng.nightNo}`);
}

/** dusk helper: reach dusk (choosePossessed has run) and override the roster.
 *  Every living soul is snapped INSIDE the wall first — the shrinking safe zone
 *  withers stragglers during the forced ticks and that's legit gameplay, not
 *  a clockwork dawn kill; the test keeps the lobby whole on purpose. */
function duskWithRoster(turnedCi: number[], fedCi: number[]) {
  // 🧱 snap EVERYONE inside the wall BEFORE any forced ticks — some seeds spawn
  // stragglers beyond the day-1 ring and the legit drain would muddy the count
  const zR0 = eng.zoneRadius() - 12;
  for (const c of eng.crew) {
    const d0 = Math.hypot(c.x, c.z) || 1;
    if (d0 > zR0) { c.x = (c.x / d0) * zR0 * 0.8; c.z = (c.z / d0) * zR0 * 0.8; }
    c.zombieTonight = false; c.fed = 0;
  }
  forcePhase("dusk");
  const e = eng as unknown as { possessed: number[]; youPossessed: boolean };
  // deterministic override: clear the drawn roster, install OURS
  e.possessed = [...turnedCi];
  for (const i of turnedCi) {
    eng.crew[i].zombieTonight = true;
    eng.crew[i].alive = true; // the roster may include the already-dead — keep the test pure
    eng.crew[i].fed = fedCi.includes(i) ? 1 : 0;
  }
  e.youPossessed = false;
}

const aliveCrew = () => eng.crew.filter((c) => c.alive).length;

/* ---------- 1. the ladder: nights 1-6 unfed = withered, NOT dead ---------- */
const turned = [0, 1, 2];   // crew 0 & 1 feed, crew 2 never does
const fed = [0, 1];
const expect = [0.8, 0.6, 0.5, 0.4, 0.3, 0.2]; // after nights 1..6
for (let n = 1; n <= 6; n++) {
  toasts.length = 0;
  eng.nightNo = n;
  duskWithRoster(turned, fed);
  (eng as unknown as { endNight: (e: boolean) => void }).endNight(false);
  const c2 = eng.crew[2];
  ok(c2.alive, `night ${n}: the UNFED contestant SURVIVES the dawn`, `lifePct=${c2.lifePct} hp=${c2.hp.toFixed(1)}/${CREW_HP}`);
  ok(c2.lifePct === expect[n - 1], `night ${n}: unfed life burned to ${Math.round(expect[n - 1] * 100)}%`, `got ${c2.lifePct}`);
  ok(c2.hp <= CREW_HP * expect[n - 1] + 1e-6, `night ${n}: hp capped at the burned max`, `hp=${c2.hp.toFixed(1)} cap=${(CREW_HP * expect[n - 1]).toFixed(1)}`);
  ok(eng.crew[0].lifePct === 1 && eng.crew[1].lifePct === 1, `night ${n}: the FED keep their whole life`, `lifePct=${eng.crew[0].lifePct}`);
  ok(toasts.some((t) => t.includes("never fed") && t.includes(`${Math.round(expect[n - 1] * 100)}%`)), `night ${n}: the dawn WARNING toast names the burn`, toasts.find((t) => t.includes("never fed"))?.slice(0, 70));
}
ok(aliveCrew() === CREW_COUNT, "nobody was clockwork-killed at any dawn (dawn cap is gone — full 99-bot house)", `${aliveCrew()} alive of ${CREW_COUNT}`);
ok(!toasts.some((t) => t.includes("wall's shadow") || t.includes("Sunrise reveals")), "no dusk-cull / dawn-cap toasts anywhere");

/* ---------- 2. night 7: the unfed DIE at last ---------- */
toasts.length = 0;
eng.nightNo = NIGHTS_TOTAL;
duskWithRoster(turned, fed);
(eng as unknown as { endNight: (e: boolean) => void }).endNight(false);
ok(!eng.crew[2].alive, "night 7: the UNFED contestant DIES (the last night takes its due)");
ok(eng.crew[0].alive && eng.crew[1].alive, "night 7: the FED still live");
ok(toasts.some((t) => t.includes("crumbled at sunrise")), "night 7: crumble toast shown");

/* ---------- 3. the PLAYER branch: warning + burned life, night 7 = death ---------- */
toasts.length = 0;
eng.nightNo = 1;
duskWithRoster(turned, fed);
const pe = eng as unknown as { youPossessed: boolean; youFed: number; lost: boolean; lifePct: number };
pe.youPossessed = true;
pe.youFed = 0;
pe.lost = false;
(eng as unknown as { endNight: (e: boolean) => void }).endNight(false);
ok(pe.lifePct === 0.8 && !pe.lost, "night 1: unfed POSSESSED PLAYER survives with 80% life", `lifePct=${pe.lifePct} lost=${pe.lost}`);
ok(toasts.some((t) => t.includes("you did NOT survive") && t.includes("80%")), "night 1: the player's WARNING toast names the burn + next price");

toasts.length = 0;
eng.nightNo = 3;
duskWithRoster(turned, fed);
pe.youPossessed = true;
pe.youFed = 0;
pe.lost = false;
(eng as unknown as { endNight: (e: boolean) => void }).endNight(false);
ok(pe.lifePct === 0.5 && !pe.lost, "night 3: player unfed again → 50% life (night-keyed ladder)", `lifePct=${pe.lifePct}`);
ok(toasts.some((t) => t.includes("40%")), "night 3: the warning names the NEXT rung (40%)");

toasts.length = 0;
eng.nightNo = NIGHTS_TOTAL;
duskWithRoster(turned, fed);
pe.youPossessed = true;
pe.youFed = 0;
pe.lost = false;
(eng as unknown as { endNight: (e: boolean) => void }).endNight(false);
ok(pe.lost, "night 7: the unfed possessed PLAYER DIES (last night = death)", `lost=${pe.lost}`);
ok(toasts.some((t) => t.includes("sunrise crumbles")), "night 7: player crumble toast shown");

/* ---------- 4. feeding saves the player's life at every dawn ---------- */
toasts.length = 0;
eng.nightNo = 1;
duskWithRoster(turned, fed);
pe.youPossessed = true;
pe.youFed = 2;
pe.lost = false;
pe.lifePct = 1;
(eng as unknown as { endNight: (e: boolean) => void }).endNight(false);
ok(!pe.lost && pe.lifePct === 1, "fed player wakes human with whole life", `lifePct=${pe.lifePct} lost=${pe.lost}`);

/* ---------- 5. the heals respect the burn (eat / regen / campfire caps) ---------- */
pe.lifePct = 0.2;
pe.lost = false;
pe.youFed = 0;
(eng as unknown as { hp: number }).hp = 5;
(eng as unknown as { eatSnack?: (i: number) => void });
// direct cap probe: the maxHp helper itself
const maxHp = (eng as unknown as { maxHp(): number });
ok(Math.abs(maxHp.maxHp() - 20) < 1e-9, "maxHp() honours the dawn-mercy burn", `maxHp=${maxHp.maxHp()}`);

/* ---------- 6. the ladder constant is exactly what the user asked ---------- */
ok(JSON.stringify(DAWN_LIFE_PCT) === JSON.stringify([1, 0.8, 0.6, 0.5, 0.4, 0.3, 0.2, 0]),
  "DAWN_LIFE_PCT = 80/60/50/40/30/20/DEATH", JSON.stringify(DAWN_LIFE_PCT));

console.log(fails === 0 ? "\n🩸 DAWN MERCY — ALL CHECKS PASS" : `\n${fails} CHECK(S) FAILED`);
process.exit(fails === 0 ? 0 : 1);
