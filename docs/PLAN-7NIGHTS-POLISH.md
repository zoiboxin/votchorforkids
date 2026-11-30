# 7Nights polish plan (Season 1 first)

Tone: 7Nights is an adult-rated survival game with its own story (no longer the kids game). Realistic blood is in scope.
Audit baseline: solo flow (name, lobby, S1 dropship, chute, landing) runs with zero console errors. Every effect (hits, chops, pickups, crashes) used ONE generic "confetti" burst tinted by a hue number, so punches showed pink/yellow/green confetti.

Rules: one branch per step group, each step committed separately, verify with `tsc` + a headless play pass (`/tmp/pw`, gateway `http://localhost:81`), update the status column below.

| # | Step | Status |
|---|------|--------|
| 1 | Typed FX kinds (blood, ichor, spark, dust, power, coin) with their own palette, gravity and size, replacing hue guessing. Persistent ground blood splats. | done (verified in browser: blood+ichor ground stains; sizes tuned) |
| 2 | Landing: dust/snow burst + heavier land sound scaled by fall speed. Fall damage above a safe speed (not on chute). Hard-land stagger. | done in working tree, uncommitted (depends on uncommitted touchdown code); fall damage verified -8 → 0hp, -13 → 15, -17 → 35, -22 → 60 |
| 3 | Car crash: debris + smoke on hard hits, scrape sparks, tiered crash sounds (light/medium/heavy), horn/engine pass. | todo |
| 4 | Trees: tilt-and-fall animation + wood chips + thud sound. Stump left behind. Same pass for rocks (stone chips). | todo |
| 5 | Power pickups: per-power visual burst + rising glow matching the existing sound. | todo |
| 6 | Sound pass: layered impacts (flesh hit, wood, stone, glass), footsteps by surface (snow in S1), UI. Volume balance. | todo |
| 7 | Multiplayer pass: two browser sessions on `:81`, compare effects/sounds/hits seen by each, fix desyncs. | todo |
| 8 | "Home" (needs definition from owner) and building destruction (large, optional). | blocked |
| 9 | New-story pass: copy/toasts/intro that still say kids/"street fight/punch" tone. | todo |

Notes
- Fx queue: `engine.fxQueue` (engine.ts) consumed by `Confetti` in `src/components/game/Entities.tsx`.
- Sounds are synthesized in `src/lib/game/audio.ts`.
