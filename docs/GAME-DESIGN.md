# 7Nights: what the game is (read from the code)

Source of truth: `constants.ts` ("7 Nights, the survival-horror storyline"), `news.ts` (Night Line newsroom), `engine.ts`, `seasons.ts`.
The owner has not yet supplied the final story. This is the story the code already tells, so promo copy and season work stay consistent.

## The loop
- A match is a battle-royale arena with about 100 souls (players and bots) plus police, civilians, beasts and zombies.
- Seven nights. A day lasts 110 s (gather, build, find tools), dusk 16 s (sirens, the dark picks its host), night 75 s (the possessed hunt the living), dawn 9 s (recap).
- At every dusk ONE soul, bot or player, is possessed and turns into a beast. Survivors who live to dawn continue. Whoever sees the 7th dawn, or is the last one standing, wins.
- Days: gather wood and stone, build defences, find tools (axes, swords), gems (powers), snacks (energy and food) and driving licences, drive cars, avoid or fight the police.
- "Dawn mercy": a night survived unfed burns your maximum life (80% then 60% down to 20%). Night 7 unfed is death.
- A shrinking blue safe zone (PUBG style) pushes everyone together. The next circle is shown in white.
- Police arrest runners, take them to a station by van, lock them up (about 14 s) and release them. Bust targets and rescues give points.
- Points feed career XP, ranks and the season pass. The item shop sells characters and 20 garage vehicles.

## Seasons
- 27 themed arenas (S1 Christmas Village 2x2 km, S2 to S27 4x4 km). Each is a different place: its own palette, kit pieces, named villages and, since the layout update, its own village ring angles, middle-ring distance and hill field.
- The gameplay is identical everywhere (see `PLAN-SEASON-PARITY.md`): same loot, free fleet (bus, jeep, taxi, kit cars), 4 police precincts with vans, a delivery point, the safe zone, camps.

## Tone
Adult survival horror with realistic blood. Not the old kids game. Taglines in `seasons.ts` already follow it ("Silent night, zombie night").

## Tests that guard the design
- `tests/season-parity.test.ts`: same things in every season.
- `tests/season-geometry.test.ts`: relief, village flatness, road grades, walkable connectivity per season.
- `tests/all-seasons.test.ts`, `tests/season-audit.test.ts`, `tests/arrest-audit.test.ts`.

## Known gaps (parked, owner decision)
- S20 Ancient Egypt has no published kit, so its identity is procedural: a great pyramid and four obelisks on the capital plaza, a small pyramid in each landmark village and an obelisk in the rest (building kind 7).
- S7, S10, S24 have no kit trees; kit prop density varies (S1 about 430 props, others about 100 to 170).
- Hearse and cemetery guards exist only on the town island.
- The final story, tone and "home" feature wait on the owner.

## Sound
- `ambience.ts` holds a quiet soundscape per map (lobby town + S1..S27): looping beds (wind, surf, city hum, crowd, stream) and random elements (birds, owls, bells, gulls, drums, jets...), with separate day and night rates. `audio.ts` synthesises them on the music volume slider, `engine.ts` drives them every frame (softer while skydiving). Snow seasons get a little wind, forests get birds and a stream, the coast gets surf and gulls, and so on. `tests/ambience.test.ts` guards coverage and loudness.

## The drop (all seasons)
- Space on the dropship jumps. In freefall the body is belly-to-earth: flat "hover" with no input, nose-down when diving forward (W), arched back when braking (S), banking into A/D turns. WASD or the arrow keys steer the drift. Space opens the chute after a 0.7 s grace, and if Space is never pressed the pack opens itself 46 u above the ground.
- Under the canopy the body hangs upright from the risers; in the last 10 u the canopy flares (descent eases to about 2 u/s and the glide bleeds off), so touchdown is a soft stand-up landing with no damage.
- Season ships cruise at 150 u (S1: 160 u), about 3.5 s of freefall before the auto-open. Other players' dives and canopies are drawn from their streamed altitude (the altitude byte now reaches 230 u).
- Guarded by `tests/drop.test.ts` (all 27 seasons).
- **Bots jump too.** All 99 contestants ride the same dropship. Each bot gets a deterministic jump point on the route (near the spot it would have stood on) and lands within 250 u of it, dives toward the spot at up to 30 u/s, opens its chute late enough to keep the dive but early enough to still reach the spot (or at the 46 u safe height), flares and lands, then the normal bot brain takes over. While in the sky the bot's simulated body waits parked and untouchable on its landing spot; only the renderer shows the ride, dive and canopy. Anyone still airborne at dusk is set down. Guarded by `tests/botdrop.test.ts`.
- **NPCs jump too.** The 22 police officers and the townsfolk (including the join bot and the protest walkers) ride the same ship and use the same plan as the contestants (`SkyBody`): parked, inert and untargetable on their landing spot while in the sky (no arrests, no witnessing, no hits, no prey for beasts), drawn diving and then under a canopy, and handed to their brain on touchdown. Guarded by `tests/botdrop.test.ts`.

## When you fall
- A few seconds after the death fall the camera rides with another living soul: real players first, then bots (including bots still aboard the ship or in the sky). It follows the ground height of hilly seasons.
- ← → / A D (or the ◀ ▶ buttons) switch player in a stable order, a click hops to the next one, and the camera stays on the same soul until you switch or they fall. The banner shows your finishing place.
- **Esc leaves for the main menu** (the run is saved on the way out, as before). P or the Recap button opens the full recap with Play again.
- Guarded by `tests/spectate.test.ts`.
