import { test, expect } from "bun:test";
import { scanText, SEED_BLOCK, SEED_FLAG, type WordRule } from "./filter";
const rules: WordRule[] = [...SEED_BLOCK.map((word) => ({ word, action: "block" })), ...SEED_FLAG.map((word) => ({ word, action: "flag" }))];
const blocked = (m: string) => scanText(m, rules)?.action === "block";
const flagged = (m: string) => scanText(m, rules)?.action === "flag";
test("catches variants the old filter missed", () => {
  for (const m of ["fuck you", "you are fucking trash", "shitty game", "f u c k", "f.u.c.k off", "fuuuuck", "fuuck", "sh!t", "sh1t", "f*ck", "b!tch", "FUCK", "ｆｕｃｋ", "fúck", "fυck", "motherfucker", "bullshit", "assholes", "kill yourself", "k y s", "kys", "go   die", "you retard", "ur a nigga", "madarchod", "bhenchod hai tu", "raped", "w h o r e"])
    expect([m, blocked(m)]).toEqual([m, true]);
});
test("leaves normal chat alone", () => {
  for (const m of ["hello everyone", "this is a class assignment", "I need to assist you", "great grape juice", "Scunthorpe", "who wants to team up?", "shiitake mushrooms", "bc I was busy", "see you at the dock", "hit the stash", "this hit was great", "classic pass", "cocktail party", "dickens novel", "I will get you a drink", "good luck", "that was a hell of a fight!"])
    expect([m, scanText(m, rules)?.action === "block"]).toEqual([m, false]);
});
test("mild insults are flagged, not blocked", () => {
  expect(flagged("you idiot")).toBe(true);
  expect(blocked("you idiot")).toBe(false);
  expect(flagged("what a loser")).toBe(true);
});
test("block wins over flag in the same message", () => {
  expect(scanText("idiot fuck", rules)?.action).toBe("block");
});
test("admin-added words and phrases work", () => {
  const r: WordRule[] = [{ word: "zombieslayer9000", action: "block" }, { word: "git gud", action: "flag" }];
  expect(scanText("hey zombieslayer9000", r)?.action).toBe("block");
  expect(scanText("just git gud", r)?.action).toBe("flag");
  expect(scanText("git good", r)).toBeNull();
});
