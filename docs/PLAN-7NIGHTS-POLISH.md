# 7Nights polish plan (Season 1 first)

Tone: 7Nights is an adult-rated survival game with its own story (no longer the kids game). Realistic blood is in scope.
Audit baseline: solo flow (name, lobby, S1 dropship, chute, landing) runs with zero console errors. Every effect (hits, chops, pickups, crashes) used ONE generic "confetti" burst tinted by a hue number, so punches showed pink/yellow/green confetti.

Rules: one branch per step group, each step committed separately, verify with `tsc` + a headless play pass (`/tmp/pw`, gateway `http://localhost:81`), update the status column below.

| # | Step | Status |
|---|------|--------|
| 1 | Typed FX kinds (blood, ichor, spark, dust, power, coin) with their own palette, gravity and size, replacing hue guessing. Persistent ground blood splats. | done (verified in browser: blood+ichor ground stains; sizes tuned) |
| 2 | Landing: dust/snow burst + heavier land sound scaled by fall speed. Fall damage above a safe speed (not on chute). Hard-land stagger. | done (fall damage verified: -8 → 0hp, -13 → 15, -17 → 35, -22 → 60) |
| 3 | Car crash: debris + smoke on hard hits, scrape sparks, tiered crash sounds (light/medium/heavy), horn/engine pass. | done: speed-tiered wall/car impacts (sparks, debris, smoke), grind sparks, carCrash sound; visuals not seen (headless GPU) |
| 4 | Trees: tilt-and-fall animation + wood chips + thud sound. Stump left behind. Same pass for rocks (stone chips). | done: leaf/snow shake per hit, crack on fell, landing thud + crown burst, MP chop sounds only within 50u (tumble already existed) |
| 5 | Power pickups: per-power visual burst + rising glow matching the existing sound. | done: pickup burst + per-power colour bursts on activate/expire |
| 6 | Sound pass: layered impacts (flesh hit, wood, stone, glass), footsteps by surface (snow in S1), UI. Volume balance. | partial: layered hit sounds (knuckle snap/chest thump on punch, squelch/thump on claw), landHard, carCrash, grind, treeCrack/Thud. Not done: surface footsteps review, volume balance |
| 7 | Multiplayer pass: two browser sessions on `:81`, compare effects/sounds/hits seen by each, fix desyncs. | done: 2 browsers on :81 — both in match on s1 with identical worlds (1502 trees), tree felling syncs <3.5s, remote positions match, PvP punch and beast claw now spawn blood on the victim's screen (hp 100→80 / →66 verified). Not covered: third-party view of someone else's hit, 3+ players |
| 8 | "Home" (needs definition from owner) and building destruction (large, optional). | blocked |
| 9 | New-story pass: copy/toasts/intro that still say kids/"street fight/punch" tone. | audited: little explicitly child-targeted copy remains (e.g. 'you're a kid again' morph toast, 'police don't ram kids' comments; 'kid' is also a character age group). Needs the new story/tone from the owner before rewriting toasts/intro |

Notes
- Fx queue: `engine.fxQueue` (engine.ts) consumed by `Confetti` in `src/components/game/Entities.tsx`.
- Sounds are synthesized in `src/lib/game/audio.ts`.

## Round 2 (cars, lights, powers)
- Car sounds: 32 vehicle types share 29 distinct engine voices (family sound + per-type tuning), simulated gearbox, per-vehicle horn and start-up. Measured: spectral centroid ranges 317 Hz (tank) to 1,951 Hz (moped).
- Headlights: soft faded beams, glowing headlamp/tail-lamp lenses, and on season maps (incl. Season 1) a real spotlight pool lighting the road ahead of driven cars (it had none).
- Powers: the flat "paper" burst is replaced by MagicFx (additive sparkles, rune circle, shockwave rings, light pillar, aura while active) with a palette per power; pickup streams light into the collector, cast is the big moment, fade and blink hop have their own effects.

## Round 3 (loot spread + PUBG-style safe zone)
- Loot: Season 1 tools, gems and snacks used the town island's ring bands, so ALL 18 tools sat at radius 670-960 near the arena wall (none anywhere near the villages) and 5 of 6 gems sat out there too. Season arenas now seat loot in the villages (one tool per village, then 55% villages / 45% open country), scale counts with arena area (S1: 36 tools, 11 gems, 63 snacks) and keep the town island unchanged. Tools and gems got tall light beacons and distance-scaled markers so they can be spotted across the fog.
- Safe zone: concentric rings around the origin replaced by PUBG-style circles. Each circle's centre is offset randomly inside the previous one (deterministic from the room seed in multiplayer, fresh every solo match). The NEXT safe circle is drawn WHITE on the minimap/big map and in the world from the first second, with a line from you to its centre. The blue wall sweeps toward it (centre and radius together). HUD: countdown chip with a pointer arrow, OUT state with distance to safe ground, blue vignette outside. Bots, townsfolk, cops and zombies all head for the real circle, not the map middle.

