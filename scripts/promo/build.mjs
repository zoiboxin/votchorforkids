// Promo art generator: `bun scripts/promo/build.mjs` writes PNGs to promo/ (needs playwright-core + Chrome).
// Every poster is drawn from the season's own palette and tagline in src/lib/game/seasons.ts, so the
// ads always match the game. Sizes: 1080x1350 (Instagram feed), 1080x1920 (story/reel), 1080x1080 (square).
import { SEASONS } from "../../src/lib/game/seasons.ts";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pwPath = process.env.PW_PATH ?? "/tmp/pw/node_modules/playwright-core";
const { chromium } = require(pwPath);
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = join(import.meta.dir, "../../promo");
mkdirSync(OUT, { recursive: true });

const hex = (n) => "#" + n.toString(16).padStart(6, "0");
const rnd = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

function scene(p, w, h, seed, hero) {
  const r = rnd(seed);
  const horizon = h * (hero ? 0.62 : 0.58);
  let stars = "";
  for (let i = 0; i < 130; i++) stars += `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * horizon * 0.8).toFixed(0)}" r="${(0.6 + r() * 1.6).toFixed(1)}" fill="#fff" opacity="${(0.25 + r() * 0.7).toFixed(2)}"/>`;
  const hills = (base, amp, col, op, k) => {
    let d = `M0 ${h} L0 ${base}`;
    for (let x = 0; x <= w + 40; x += 40) d += ` L${x} ${(base - amp * (0.5 + 0.5 * Math.sin(x * 0.006 + k) * Math.cos(x * 0.0023 + k * 2))).toFixed(0)}`;
    return `<path d="${d} L${w} ${h} Z" fill="${col}" opacity="${op}"/>`;
  };
  // a little village of lit windows on the mid hill
  let houses = "";
  for (let i = 0; i < 9; i++) {
    const bx = w * (0.08 + i * 0.105 + r() * 0.03), bw = 38 + r() * 40, bh = 36 + r() * 54, by = horizon + 60 + r() * 30;
    houses += `<rect x="${bx.toFixed(0)}" y="${(by - bh).toFixed(0)}" width="${bw.toFixed(0)}" height="${bh.toFixed(0)}" fill="#05070d"/>`;
    houses += `<polygon points="${bx - 6},${by - bh} ${bx + bw / 2},${by - bh - 26} ${bx + bw + 6},${by - bh}" fill="#05070d"/>`;
    for (let k = 0; k < 2; k++) if (r() < 0.8) houses += `<rect x="${(bx + 8 + k * (bw / 2 - 4)).toFixed(0)}" y="${(by - bh + 12 + r() * (bh - 30)).toFixed(0)}" width="9" height="12" fill="${hex(p.accent)}" opacity="0.9"/>`;
  }
  const moonX = w * (0.68 + (r() - 0.5) * 0.2), moonY = h * (hero ? 0.2 : 0.17), mr = w * 0.085;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hex(p.skyNight)}"/><stop offset="0.55" stop-color="${hex(p.skyDusk)}"/><stop offset="1" stop-color="${hex(p.fogDusk ?? p.skyDusk)}"/></linearGradient>
    <radialGradient id="moon"><stop offset="0" stop-color="#fff" stop-opacity="0.95"/><stop offset="0.45" stop-color="#e8ecff" stop-opacity="0.35"/><stop offset="1" stop-color="#e8ecff" stop-opacity="0"/></radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.82"/></linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/>${stars}
  <circle cx="${moonX}" cy="${moonY}" r="${mr * 3.2}" fill="url(#moon)"/><circle cx="${moonX}" cy="${moonY}" r="${mr}" fill="#f4f6ff"/>
  ${hills(horizon - 30, 90, hex(p.ground2), 0.55, 1)}${hills(horizon + 20, 70, hex(p.ground), 0.75, 2.6)}
  ${houses}${hills(horizon + 120, 60, "#04060b", 1, 4.1)}
  <rect x="0" y="${h * 0.5}" width="${w}" height="${h * 0.5}" fill="url(#fade)"/>
</svg>`;
}

const FONT = `font-family: "Impact","Arial Black","Helvetica Neue",Arial,sans-serif`;
function page(s, w, h, mode) {
  const p = s.pal, acc = hex(p.accent);
  const hero = mode === "hero";
  const title = hero ? "SURVIVE<br>THE SEVEN<br>NIGHTS" : s.title.toUpperCase();
  const kicker = hero ? "A 100-SOUL SURVIVAL HORROR" : `SEASON ${s.id.slice(1)}`;
  const tag = hero ? "Every dusk the dark picks one of you. Don't be the one." : s.tagline;
  const big = hero ? w * 0.125 : w * (s.title.length > 16 ? 0.085 : 0.105);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;overflow:hidden;background:#000;position:relative;${FONT};color:#fff}
  .bg{position:absolute;inset:0}.wrap{position:absolute;inset:0;padding:${w * 0.07}px;display:flex;flex-direction:column;justify-content:space-between}
  .logo{font-size:${w * 0.05}px;letter-spacing:${w * 0.012}px;opacity:.95}.logo b{color:${acc}}
  .kick{font-size:${w * 0.028}px;letter-spacing:${w * 0.01}px;color:${acc};margin-bottom:${w * 0.02}px}
  h1{font-size:${big}px;line-height:.98;letter-spacing:${big * 0.02}px;text-shadow:0 6px 40px rgba(0,0,0,.7);font-weight:900}
  .tag{margin-top:${w * 0.03}px;font:600 ${w * 0.036}px/1.3 "Helvetica Neue",Arial,sans-serif;max-width:${w * 0.82}px;opacity:.92}
  .cta{display:inline-block;margin-top:${w * 0.045}px;padding:${w * 0.02}px ${w * 0.045}px;border:3px solid ${acc};color:${acc};font-size:${w * 0.032}px;letter-spacing:${w * 0.008}px}
  .meta{font:600 ${w * 0.024}px "Helvetica Neue",Arial,sans-serif;opacity:.7;letter-spacing:${w * 0.004}px}
  </style></head><body><div class="bg">${scene(p, w, h, 0x7a1 + s.id.length * 977 + s.id.charCodeAt(1) * 31, hero)}</div>
  <div class="wrap"><div class="logo">7<b>NIGHTS</b></div>
  <div><div class="kick">${kicker}</div><h1>${title}</h1><div class="tag">${tag}</div><div class="cta">${hero ? "PLAY NOW" : "DROP IN"}</div></div>
  <div class="meta">${hero ? "27 SEASONS · ONE NIGHT AT A TIME · 18+ MATURE: BLOOD AND HORROR" : `${s.sizeKm ?? 4}×${s.sizeKm ?? 4} KM ARENA · 18+ MATURE: BLOOD AND HORROR`}</div></div></body></html>`;
}

const sizes = { feed: [1080, 1350], story: [1080, 1920], square: [1080, 1080] };
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const pg = await ctx.newPage();
let n = 0;
async function shot(name, s, kind, mode) {
  const [w, h] = sizes[kind];
  await pg.setViewportSize({ width: w, height: h });
  await pg.setContent(page(s, w, h, mode));
  const over = await pg.evaluate(() => { const bad = []; for (const sel of ["h1", ".tag", ".cta", ".meta", ".kick"]) { const r = document.querySelector(sel).getBoundingClientRect(); if (r.right > innerWidth - 20 || r.left < 20 || r.bottom > innerHeight - 20) bad.push(sel); } const a = document.querySelector("h1").getBoundingClientRect(), b = document.querySelector(".logo").getBoundingClientRect(); if (a.top < b.bottom) bad.push("h1-over-logo"); return bad; });
  if (over.length) console.log("OVERFLOW", kind, name, over.join(","));
  mkdirSync(join(OUT, kind), { recursive: true });
  await pg.screenshot({ path: join(OUT, kind, name + ".png") });
  n++;
}
// hero posters use S2 (Halloween Night) as the darkest, most on-brand palette
const hero = SEASONS.find((x) => x.id === "s2") ?? SEASONS[0];
for (const k of Object.keys(sizes)) await shot("7nights-hero", hero, k, "hero");
for (const s of SEASONS) {
  await shot(`season-${s.id.slice(1).padStart(2, "0")}-${s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, s, "feed", "season");
  await shot(`season-${s.id.slice(1).padStart(2, "0")}-${s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, s, "story", "season");
}
await browser.close();
writeFileSync(join(OUT, "README.md"), `# 7Nights promo art\nGenerated by \`bun scripts/promo/build.mjs\` from the season palettes and taglines.\n- feed/ 1080x1350 (Instagram post), story/ 1080x1920 (story/reel cover), square/ 1080x1080\n- 7nights-hero.png is the main brand poster; season-NN-*.png is one card per season.\nCopy is generic (no store link yet): add your URL in the caption.\n`);
console.log("wrote", n, "images to", OUT);
