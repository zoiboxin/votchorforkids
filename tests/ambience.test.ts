import { test, expect } from "bun:test";
import { AMBIENCE } from "../src/lib/game/ambience";
import { SEASONS } from "../src/lib/game/seasons";
import { AMB_EVENT_NAMES, playAmbEvent } from "../src/lib/game/audio";

test("every season (and the lobby town) has its own quiet soundscape", () => {
  const missing = [...SEASONS.map((s) => s.id), "lobby"].filter((id) => !AMBIENCE[id]);
  expect(missing).toEqual([]);
});
test("every profile only uses elements that have a synthesiser, at low levels", () => {
  const bad: string[] = [];
  for (const [id, p] of Object.entries(AMBIENCE)) {
    if (!p.beds.length) bad.push(`${id}: no bed`);
    for (const b of p.beds) if (b.level <= 0 || b.level > 0.05) bad.push(`${id}: bed level ${b.level} is not a quiet background`);
    for (const [e, d, n] of p.events) { if (!AMB_EVENT_NAMES.includes(e)) bad.push(`${id}: unknown element ${e}`); if (d < 0 || n < 0 || d > 12 || n > 12) bad.push(`${id}: ${e} rate ${d}/${n} per minute is too busy`); }
  }
  expect(bad).toEqual([]);
});
test("snow seasons get wind and no crickets or cicadas; jungle and farm seasons get birds", () => {
  for (const id of ["s1", "s9"]) {
    const p = AMBIENCE[id];
    expect(p.beds.some((b) => b.type === "bandpass" && b.f >= 400 && b.f <= 600)).toBe(true);
    expect(p.events.some(([e]) => e === "cricket" || e === "cicada")).toBe(false);
  }
  for (const id of ["s16", "s14", "s4"]) expect(AMBIENCE[id].events.some(([e, d]) => e === "bird" && d >= 5)).toBe(true);
});
test("each element can be triggered without throwing (silent with no audio device)", () => {
  for (const e of AMB_EVENT_NAMES) expect(() => playAmbEvent(e as never)).not.toThrow();
});
