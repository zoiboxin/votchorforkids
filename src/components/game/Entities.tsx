"use client";

import { makeBeacon, beaconMat } from "./beacon";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  ANIMAL_SET, ATTACK_CD, CAP_COLORS, CIVIL_NAMES, FAINT_S, FLIP_S, HAIR_COLORS, HAIR_STYLES, ITEMS, ITEM_COUNT, LAND_SQUASH_S, MAGNET_RADIUS, MORPH_ANIMALS, PANTS_COLORS, POWERS, ROCK_BREAK_S, SHIRT_COLORS, SKIN_TONES, TOOLS,
  TOTAL_VOTES, TREE_FALL_S, ZONE_WALL_H, FARM_RADIUS, JUNGLE_RADIUS, WILDLIFE, DROP_ALT, BOT_FALL_DRIFT, isBikeType, normalizeAppearance, type AnimalKind, type Appearance, type Zone,
} from "@/lib/game/constants";
import { preloadModels, onModelsReady, spawnModel } from "@/lib/game/models";
import type { GameEngine } from "@/lib/game/engine";
import { FALL_S, FINISHER_S, CORPSE_LIE_S, CORPSE_SINK_S, PED_DOWN_S, PED_GETUP_S } from "@/lib/game/engine";
import { nightFactor } from "@/lib/game/sim";
import { mulberry32 } from "@/lib/game/rng";
import {
  buildAnimal, buildZombieDog, buildCharacter, nameTag, helpBubble, poseAnimal, poseCharacter,
  setHeldTool, voteTokenGeometry, foodGeometry, shadowMaterial, basicVertexMaterial, attachGlbBody,
  type HeldToolKind,
} from "@/lib/game/character";
import { camBlocked, terrainHeight } from "@/lib/game/worldgen";
import { GLB_CHARACTERS, glbTemplate, makeGlbInstance, tintGlbZombie, loadGlbTemplate, grimlightPick } from "@/lib/game/glbCharacters";
import { tintRot } from "@/lib/game/models";
import { WORLD } from "./WorldView";
import { useGame } from "./store";
import { createAsset as createTurboprop } from "@/lib/game/planes/kit/regional-turboprop-097f26.mjs";

export type ClockRef = { current: number };

/** 🗺️ the ground under a world point — routes through the ACTIVE map's terrain
 *  (lobby town mountains / season arena hills). The old hardcoded y=0 and the
 *  town-only terrainHeight() left every crew bot, cop, shadow and dropped item
 *  floating or buried on the season maps' rolling ground. */
const groundAt = (engine: GameEngine, x: number, z: number): number => engine.M.terrain(x, z);

/* 🚗 per-body-style driver seat offsets — (x = side, z = forward of the nose
 * axis, y = floor height above ground). `null` = sealed body style, the
 * driver stays hidden (a head through a roof reads as a bug, not a mod).
 * Indexed by vehicle type — 0-9 procedural/kit fleet, 10 taxi, 11 hearse,
 * 12-31 the 🏪 shop garage fleet (open tops get a seat; the bikes sit the
 * rider CENTERED so the astride pose straddles the saddle). */
const DRIVE_SEAT: ({ x: number; z: number; y: number } | null)[] = [
  null,               // 0 sedan — sealed roof
  null,               // 1 hatchback — sealed roof
  { x: -0.42, z: 0.6, y: 0.42 },  // 2 delivery van — big windscreen, tall cab
  null,               // 3 pickup — sealed cab
  { x: -0.55, z: 1.7, y: 0.55 },  // 4 city bus — glass all around
  { x: -0.38, z: 0.18, y: 0.42 }, // 5 jeep — open top
  null,               // 6 muscle car — sealed roof
  { x: -0.36, z: 0.05, y: 0.16 }, // 7 convertible — top down, of course
  null,               // 8 station wagon — sealed roof
  null,               // 9 sports coupe — sealed roof
  null,               // 10 yellow cab — sealed roof
  null,               // 11 phantom hearse — sealed cab
  { x: -0.36, z: 0.05, y: 0.16 }, // 12 jackpot convertible — top down
  null,               // 13 stretch limousine — sealed cabin
  null,               // 14 GT3 racer — sealed cockpit
  { x: 0, z: -0.12, y: 0.62 },    // 15 touring motorcycle — astride the saddle
  null,               // 16 ranger pickup — sealed cab
  { x: -0.3, z: 0.25, y: 0.4 },   // 17 follow-me car — open airport runabout
  { x: -0.24, z: -0.42, y: 0.82 }, // 18 compact tractor — tall saddle seat
  { x: -0.28, z: 0.3, y: 0.52 },  // 19 delivery mini — open cab sides
  null,               // 20 pickup truck GT — sealed cab
  null,               // 21 semi tractor — sealed sleeper cab
  { x: 0, z: -0.05, y: 0.52 },    // 22 rental scooter — astride the step-through saddle
  { x: -0.7, z: 2.9, y: 1.05 },   // 23 campus shuttle — glass all around, high floor
  { x: 0, z: -0.08, y: 0.58 },    // 24 freestyle BMX — astride the saddle
  { x: 0, z: -0.18, y: 0.34 },    // 25 stunt scooter — standing astride the deck
  null,               // 26 marigold pickup — sealed cab
  { x: -0.38, z: 0.1, y: 0.48 },  // 27 scout jeep — flat-fendered open top
  { x: -0.12, z: -0.1, y: 0.6 },  // 28 motorcycle & sidecar — astride, sidecar to the right
  null,               // 29 medium tank — sealed hull
  { x: -0.24, z: -0.35, y: 0.78 }, // 30 steam mule — open cab, tall boiler seat
  { x: 0, z: -0.05, y: 0.56 },    // 31 delivery moped — astride the saddle
];

/* ------------------------------------------------------------------ */
/* Player + camera + engine tick                                       */
/* ------------------------------------------------------------------ */
export function GameLoop({ engine, clockRef }: { engine: GameEngine; clockRef: ClockRef }) {
  const look = useGame((s) => s.look);
  const setHud = useGame((s) => s.setHud);
  // police side renders the hero in full uniform (cap, badge, dark pants)
  const mesh = useMemo(() => buildCharacter(look, { police: look.fac === "police" }), [look]);
  // 🐒 Animal Morph — one animal body per kind, swapped in while the power lasts.
  // 🎬 rigged polyfork GLB bodies when the species file is in (mixer-driven);
  // cartoon stand-ins fill the gap until then, and a rebuild pass swaps them.
  const [modelsRev, setModelsRev] = useState(0);
  useEffect(() => onModelsReady(() => setModelsRev((v) => v + 1)), []);
  const morphMeshes = useMemo(() => {
    const map = new Map<AnimalKind, { root: THREE.Object3D; mixer?: THREE.AnimationMixer; clips?: Record<string, THREE.AnimationClip>; cur?: THREE.AnimationAction }>();
    for (const k of MORPH_ANIMALS) {
      const sp = spawnModel(k);
      if (sp) map.set(k, { root: sp.root, mixer: sp.mixer, clips: sp.clips });
      else map.set(k, { root: buildAnimal(k === "frog" ? "deer" : k as "cow") });
    }
    return map;
  }, [modelsRev]);
  // 🩸 7Nights — the possessed YOU: the spirit dresses its host in a random
  // Grimlight denizen too, re-dealt every night (dawn returns your own
  // selected body); the green cartoon beast stands in until the file lands
  const nightNo = engine.nightNo;
  const beastMesh = useMemo(() => {
    const g = buildCharacter({ ...look, shirt: "#7a8a5a" }, { zombie: true });
    attachGlbBody(g, grimlightPick(7 + nightNo * 13), { zombieSeed: 7, tintMix: 0.22 });
    return g;
  }, [look, nightNo]);
  useEffect(() => () => disposeCartoonOnly(beastMesh), [beastMesh]);
  const lantern = useRef<THREE.PointLight>(null!);
  const introT = useRef(0);
  const hudT = useRef(0);
  const heldRef = useRef<HeldToolKind | null>(null); // tool currently in the hero's hand
  const camKeep = useRef(1); // smoothed chase-camera pull-in factor (1 = full distance)
  // 🚗 driving glide state — the chase camera eases toward its pose instead of
  // snapping every frame, so frame-time hiccups at car speed read as smooth sweeps
  const camSm = useRef({ on: false, pos: new THREE.Vector3(), tgt: new THREE.Vector3() });
  const { camera } = useThree();

  // three dizzy stars that orbit the player's head after a car bonk
  const stars = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    ctx.font = "48px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("⭐", 32, 34);
    const tex = new THREE.CanvasTexture(c);
    const grp = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      sp.scale.setScalar(0.55);
      grp.add(sp);
    }
    grp.visible = false;
    return grp;
  }, []);

  // ⚡ Sonic trail — soft cyan afterimages that fade behind a super-speed runner
  const trail = useMemo(() => {
    const grp = new THREE.Group();
    const tex = glowTexture();
    const sprites: THREE.Sprite[] = [];
    const pts: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i < 9; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: "#22d3ee", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.scale.setScalar(0.55);
      sp.visible = false;
      grp.add(sp);
      sprites.push(sp);
      pts.push({ x: 0, y: 0, z: 0 });
    }
    grp.visible = false;
    return { grp, sprites, pts };
  }, []);

  // 🧲 Food Magnet — pulsing ground aura showing the pull radius
  const magnetRing = useMemo(() => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(MAGNET_RADIUS, 0.09, 6, 44),
      new THREE.MeshBasicMaterial({ color: "#fb7185", transparent: true, opacity: 0.38, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.14;
    ring.visible = false;
    return ring;
  }, []);

  // 🪂 THE DROP — a modern RAM-AIR canopy (the rectangular parafoil real
  // skydivers fly): 9 airfoil cells on an arched span, open cell mouths, tip
  // stabilizers, cascading suspension lines to the shoulder risers, a slider
  // and brake lines to the hands. It faces the glide direction, banks into
  // turns, sways and SNAPS open with a short inflate when deployed.
  const chute = useMemo(() => makeParafoil(), []);
  // ✈️ THE DROP — the shared DROPSHIP is the REAL polyfork regional turboprop
  // (kit module, deterministic knobs — the exact same airframe on every
  // client). Flight state: gear retracted + doors closed + take-off flaps,
  // teal livery to match the NightLine accents. Visible the WHOLE crossing
  // (the ship flies on after every soul bails, until it exits the far side);
  // riders are INVISIBLE while aboard — the plane alone owns the sky. The kit
  // is authored nose-along-+Z — deployShipPose().rot points the group's +Z
  // along the flight line, and the airframe is re-centred so its cabin centre
  // sits on the ship pose the engine hands out every frame.
  const SHIP_SCALE = 0.66; // ≈ 18 m span/length at the ship pose — imposing on
  // the island, still comfortably framed by the chase camera
  const shipMesh = useMemo(() => {
    const grp = new THREE.Group();
    const model = createTurboprop({ colorway: "teal", gear: 1, doors: "closed", flaps: 15 });
    model.scale.setScalar(SHIP_SCALE);
    // sink the airframe so its vertical midpoint (≈ cabin centre) sits on the
    // group origin — the ship pose rides at cruise altitude with the fuselage
    // nicely framed around it (riders are hidden while aboard, so the plane
    // alone owns this pose — no fuselage-spine stand needed any more)
    const box = new THREE.Box3().setFromObject(model);
    model.position.y -= box.getCenter(new THREE.Vector3()).y;
    grp.add(model);
    // the named rig pivots (prop-l / prop-r) spin every frame — collect them once
    const props: THREE.Object3D[] = [];
    model.traverse((o) => { if (o.name === "prop-l" || o.name === "prop-r") props.push(o); });
    grp.userData.props = props;
    grp.visible = false;
    return grp;
  }, []);

  useFrame((_, dt0) => {
    const dt = Math.min(0.05, dt0);
    engine.update(dt);
    clockRef.current = engine.clock;
    // 🚶 the pose clock is the SIM seconds clock (engine.elapsed) — engine.clock
    // is the sky's day-PHASE (0→1, eased toward noon/night targets), which crawls
    // ~0.00004/frame: feeding it here froze every stride at ~0.04% speed and the
    // body GLIDED over the ground with dead legs (the "walking looks like
    // sliding" bug). clockRef stays the day-phase for the nightFactor readers.
    if (lantern.current) lantern.current.intensity = nightFactor(engine.clock) * 26;

    // player mesh (hidden while riding in the police van, wearing an animal disguise, or driving a car)
    const p = engine.player;
    const morphing = engine.morphKind != null;
    const beast = engine.youPossessed && engine.phase === "night";
    // 🪓 the held arm rides the right hand — swap the tool mesh when the belt changes
    // 🚗 hands stay free inside a car (driving OR riding shotgun)
    const heldKind = !beast && !morphing && !engine.drive && !engine.ride && engine.held >= 0 && engine.tools[engine.held]
      ? engine.tools[engine.held].kind as HeldToolKind : null;
    // ⚔️ swing progress (0→1 through the attack cooldown) drives the arm/tool
    // animation — normalized by the ACTIVE weapon's cooldown (the jewelled
    // dagger swings twice as fast, so its arc must complete twice as fast)
    const swingCd = heldKind ? (TOOLS.find((t) => t.kind === heldKind)?.cd ?? ATTACK_CD) : ATTACK_CD;
    const swing = engine.attackCd > 0 ? Math.max(0, 1 - engine.attackCd / swingCd) : 0;
    if (heldRef.current !== heldKind) { setHeldTool(mesh, heldKind); heldRef.current = heldKind; }
    // 🚗 the PASSENGER stays visible in open-top cars too (mirrored seat) —
    // sealed roofs keep the classic hidden body
    const rideSeat = engine.ride && engine.world.cars[engine.ride.ci]
      ? DRIVE_SEAT[engine.world.cars[engine.ride.ci].t % DRIVE_SEAT.length] : null;
    // ✈️ THE DROP — aboard the ship the body stays aboard (invisible): just
    // show the PLANE — a rider standing on the fuselage spine read as a bug.
    // They pop back into view the moment they bail out (freefall).
    const aboardShip = engine.deploy?.phase === "ship";
    mesh.visible = (!engine.lost || engine.deathT < 3.4) && !engine.playerInVan && !morphing && (!engine.ride || !!rideSeat) && !beast && !aboardShip; // 🩸 the dark takes the body too — after one final fall · 🚗 the driver STAYS visible in open-top cars · ✈️ the dropship hides its riders
    beastMesh.visible = beast && !engine.lost && !engine.playerInVan && !engine.drive && !engine.ride;
    if (beastMesh.visible) {
      beastMesh.position.set(p.x, p.y, p.z);
      let bd = p.face - beastMesh.rotation.y;
      bd = Math.atan2(Math.sin(bd), Math.cos(bd));
      beastMesh.rotation.y += bd * Math.min(1, dt * 14);
      poseCharacter(beastMesh, Math.hypot(p.vx, p.vz), engine.elapsed, {
        airborne: engine.playerAirborne(),
        vy: p.vy,
        zombie: true,
        swing,
        squash: engine.squashT > 0 ? engine.squashT / LAND_SQUASH_S : 0,
      });
    }
    (window as unknown as { __vcMesh?: unknown }).__vcMesh = mesh; // debug / test hook
    mesh.position.set(p.x, p.y, p.z);
    let d = p.face - mesh.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    mesh.rotation.y += d * Math.min(1, dt * 14);
    // 🚗 KNOCKED FLAT — a car strike (or a heavy punch) puts the body DOWN:
    // fall to the dirt over ~0.5 s, lie there while downT runs, then the
    // wasDown get-up tips the root back up (death-style collapse, but the
    // survivor always rises — no sinking, no corpse)
    let downEz = 0;
    if (engine.downT > 0) {
      const el = PED_DOWN_S * 0.82 - engine.downT;
      const f = Math.min(1, el / 0.5);
      downEz = f * f * (3 - 2 * f);
    }
    // 🪂 THE DROP: freefall is a belly-to-earth dive (lean / bank follow WASD), the canopy phase hangs upright
    const dpl = engine.deploy;
    poseCharacter(mesh, Math.hypot(p.vx, p.vz), engine.elapsed, {
      airborne: engine.playerAirborne() && !dpl,
      skydive: dpl?.phase === "fall" ? { fw: dpl.fw ?? 0, bk: dpl.bk ?? 0 } : undefined,
      chute: dpl?.phase === "chute" ? { bk: dpl.bk ?? 0 } : undefined,
      detained: engine.detainedT > 0,
      vy: p.vy,
      flip: engine.flipT > 0 ? engine.flipT / FLIP_S : 0,
      squash: engine.squashT > 0 ? engine.squashT / LAND_SQUASH_S : 0,
      faint: engine.faintT > 0 ? engine.faintT / FAINT_S : 0,
      swing,
      dance: engine.danceOn,
      wave: engine.waveT > 0,
      cheer: engine.cheerT > 0,
      drive: !!(engine.drive || (engine.ride && rideSeat)),
      // 🏍️ on a bike the body plays the astride Ride pose, not the car sit
      bike: !!(engine.drive && isBikeType(engine.drive.t)),
      getup: engine.getupT > 0 ? engine.getupT : 0,
      death: engine.lost ? Math.min(1, engine.deathT / 0.85) : downEz,
      // 🎬 clip-library extras — the real Knockback / Eating / Pick up one-shots
      hurt: engine.hurtT > 0.25,
      eat: Date.now() - engine.lastGain.at < 1150,
      pickup: engine.pickupT > 0,
    });
    // 🚗 the visible driver — the body glues to the car's seat and plays the
    // Drive pose (open-top rides only: a sealed sedan would clip the roof)
    if (engine.downT > 0) {
      // 🚗 KNOCKED FLAT — the body lies where it fell
      mesh.position.set(p.x, p.y * (1 - downEz) + 0.36 * downEz, p.z);
      mesh.rotation.x = -downEz * Math.PI / 2.05;
    } else if (engine.wasDown && engine.getupT > 0) {
      // 🪫 the push-off — the root unfolds from flat to standing
      mesh.position.set(p.x, p.y, p.z);
      mesh.rotation.x = -engine.getupT * Math.PI / 2.05;
    } else if (engine.drive) {
      const dv = engine.drive;
      const seat = DRIVE_SEAT[dv.t % DRIVE_SEAT.length] ?? null;
      if (seat && !engine.lost) {
        const sin = Math.sin(dv.rot), cos = Math.cos(dv.rot);
        mesh.position.set(dv.x + sin * seat.z + cos * seat.x, seat.y, dv.z + cos * seat.z - sin * seat.x);
        mesh.rotation.y = dv.rot;
        mesh.rotation.x = 0;
        mesh.rotation.z = 0;
      } else {
        mesh.visible = false; // sealed body styles keep the classic hidden driver
      }
    } else if (engine.ride && rideSeat) {
      // 🚗 the visible PASSENGER — glued to the mirrored seat (driver left,
      // rider right) of the car they ride in, exactly like remote passengers
      // are seated on their screen. Riding the terrain bumps? The seat.y is
      // the cab floor height, same convention the driver uses.
      const car = engine.world.cars[engine.ride.ci];
      const sin = Math.sin(car.rot), cos = Math.cos(car.rot);
      mesh.position.set(car.x + sin * rideSeat.z + cos * -rideSeat.x, rideSeat.y, car.z + cos * rideSeat.z - sin * -rideSeat.x);
      mesh.rotation.y = car.rot;
      mesh.rotation.x = 0;
      mesh.rotation.z = 0;
    }
    // 🩸 DEATH — the body folds to the dirt where it stands, rests a beat, then
    // the dark reclaims it (the recap menu waits for this to play out first)
    if (engine.lost) {
      const dT = engine.deathT;
      const fall = Math.min(1, dT / 0.85);
      const ez = fall * fall * (3 - 2 * fall);
      const sinkD = Math.max(0, dT - 2.2) / 1.2;
      mesh.position.set(p.x, p.y * (1 - ez) + 0.34 * ez - 2.0 * sinkD, p.z);
      mesh.rotation.x = -ez * Math.PI / 2.05;
    } else if (engine.finisherT > 0) {
      // ⚔️ KILL FINISHER — a full 360° spin flourish with a small power punch,
      // played the instant a zombie / hound / possessed beast is cut down
      const fin = 1 - engine.finisherT / FINISHER_S;
      mesh.rotation.y += fin * Math.PI * 2;
      mesh.scale.setScalar(1 + 0.13 * Math.sin(fin * Math.PI));
    } else if (mesh.scale.x !== 1) {
      mesh.scale.setScalar(1); // back to normal once the flourish is spent
    }

    // 🐒 animal disguise body mirrors the player's motion (walk, jump and all)
    const mk = engine.morphKind;
    if (mk) {
      for (const [kind, rig] of morphMeshes) {
        const am = rig.root;
        const show = kind === mk && !engine.playerInVan;
        am.visible = show;
        if (!show) continue;
        am.position.set(p.x, p.y, p.z);
        am.rotation.y = mesh.rotation.y;
        if (rig.mixer && rig.clips) {
          // 🎬 the rigged disguise — same clip state machine as the wild animals
          const spd = Math.hypot(p.vx, p.vz);
          const walk = WILDLIFE[kind]?.walk ?? 1.5;
          const want = spd < 0.25 ? "idle" : spd > walk + 1.5 ? "run" : "walk";
          rig.cur = playClip(rig.mixer, rig.clips, rig.cur, want);
          rig.mixer.update(dt);
        } else {
          poseAnimal(am, Math.hypot(p.vx, p.vz), engine.elapsed, 0);
        }
      }
    } else for (const rig of morphMeshes.values()) if (rig.root.visible) rig.root.visible = false;

    // ⚡ sonic afterimages — sample the runner's recent path
    const speed = Math.hypot(p.vx, p.vz);
    if (engine.activePower === "sonic" && speed > 4) {
      trail.grp.visible = true;
      trail.pts.pop();
      trail.pts.unshift({ x: p.x, y: p.y + 0.9, z: p.z });
      trail.sprites.forEach((sp, i) => {
        const pt = trail.pts[i];
        sp.visible = i > 0;
        sp.position.set(pt.x, pt.y, pt.z);
        sp.material.opacity = 0.4 * (1 - i / trail.sprites.length);
        sp.scale.setScalar(0.55 + i * 0.05);
      });
    } else if (trail.grp.visible) {
      trail.grp.visible = false;
      for (const sp of trail.sprites) sp.visible = false;
    }

    // 🧲 magnet aura ring follows the player
    if (engine.activePower === "magnet" && !engine.playerInVan) {
      magnetRing.visible = true;
      magnetRing.position.set(p.x, 0.14, p.z);
      const pulse = 1 + Math.sin(performance.now() / 240) * 0.02;
      magnetRing.scale.setScalar(pulse);
      (magnetRing.material as THREE.MeshBasicMaterial).opacity = 0.3 + Math.sin(performance.now() / 240) * 0.1;
    } else if (magnetRing.visible) magnetRing.visible = false;

    // 🪂 the canopy flies over us while we glide to the drop
    poseParafoil(chute, engine.deploy?.phase === "chute", p.x, p.y, p.z, p.face, engine.elapsed, dt);
    // ✈️ the dropship carries us along the shared flight line (ship phase);
    // the twin propellers stay disc-blurred fast while the lift cruises
    const shipPose = engine.deployShipPose();
    if (shipPose) {
      shipMesh.visible = true;
      shipMesh.position.set(shipPose.x, shipPose.y, shipPose.z);
      shipMesh.rotation.y = shipPose.rot;
      for (const pr of (shipMesh.userData.props ?? []) as THREE.Object3D[]) {
        pr.rotation.z -= dt * 42; // ≈ 6.7 rev/s — reads as a fast cruise spin
      }
    } else if (shipMesh.visible) shipMesh.visible = false;

    // dizzy stars orbit the head while the bonk faint lasts
    if (engine.faintT > 0) {
      const t = performance.now() / 1000;
      stars.visible = true;
      stars.children.forEach((s, i) => {
        const a = t * 6.5 + (i / 3) * Math.PI * 2;
        s.position.set(Math.cos(a) * 0.55, 2.3 + Math.sin(t * 4 + i * 2.1) * 0.09, Math.sin(a) * 0.55);
      });
    } else if (stars.visible) stars.visible = false;

    // camera — intro swoop then smooth follow (plus a dizzy wobble after a car bonk);
    // while driving, pull back a little for that GTA chase-camera feel.
    // The camera rides the SMOOTHED visual pose while driving (the same pose the
    // car mesh renders at) — following the raw sim pose instead made the world
    // shake against the gliding body after every collision push-out.
    // 👀 free cam: a dead soul's camera rides behind another LIVING survivor
    // (random hop, click/N to channel-surf) instead of staring at their corpse.
    const drv = engine.drive;
    const spec = engine.spectating ? engine.specFocus() : null;
    const camX = spec ? spec.x : drv ? drv.vx : p.x;
    const camZ = spec ? spec.z : drv ? drv.vz : p.z;
    const focusY = spec ? spec.y : p.y;
    // ✈️ riding the dropship pulls the camera further back so the real
    // airframe (≈18 m at SHIP_SCALE) frames without the tail cone clipping the lens
    // (keyed to the RIDER phase — after bailing out the chase cam snaps back
    // to the skydiver even though the ship keeps flying alongside)
    const cd = aboardShip ? 14 : drv ? 11 : 8.6;
    const iy = engine.input.yaw, ip = engine.input.pitch;
    let tx = camX + Math.sin(iy) * cd * Math.cos(ip);
    let ty = Math.max(1.2, focusY + 2.1 + Math.sin(ip) * cd);
    let tz = camZ + Math.cos(iy) * cd * Math.cos(ip);
    // 🎥 chase camera vs the world — sample the focus→camera line; if a building,
    // tree canopy or lamp post stands in the way, slide the camera closer so the
    // hero (and their ride!) can never be hidden behind a dark blob
    if (introT.current >= 1) {
      const fx = camX, fy = focusY + 1.9, fz = camZ;
      let keep = 1;
      for (let s = 1; s <= 7; s++) {
        const f = s / 7;
        if (camBlocked(fx + (tx - fx) * f, fy + (ty - fy) * f, fz + (tz - fz) * f, WORLD)) {
          keep = Math.max(0.34, (s - 1) / 7);
          break;
        }
      }
      camKeep.current += (keep - camKeep.current) * Math.min(1, dt * 10); // smooth in & out
      if (camKeep.current < 0.999) {
        tx = fx + (tx - fx) * camKeep.current;
        tz = fz + (tz - fz) * camKeep.current;
        ty = Math.max(1.2, fy + (ty - fy) * camKeep.current); // pulled-in cam stays off the road
      }
    }
    if (introT.current < 1) {
      introT.current = Math.min(1, introT.current + dt / 2.4);
      const e = 1 - Math.pow(1 - introT.current, 3);
      camera.position.set(
        THREE.MathUtils.lerp(p.x, tx, e) + (1 - e) * 40,
        THREE.MathUtils.lerp(60, ty, e),
        THREE.MathUtils.lerp(p.z + 90, tz, e),
      );
    } else if (engine.faintT > 0) {
      const wob = engine.faintT / FAINT_S;
      const t = performance.now() / 1000;
      camera.position.set(tx + Math.sin(t * 21) * 0.09 * wob, ty + Math.sin(t * 17) * 0.06 * wob, tz);
    } else if (engine.drive && !spec) {
      // 🚗 behind the wheel: the chase POSITION glides softly (k=9) for that GTA
      // rubber-band, but the LOOK-AT is GLUED to the car's already-smoothed pose.
      // The old extra 9/s lerp on the target stacked a SECOND ~110 ms of lag on
      // top of the pose easing — at 26 u/s the look point trailed the body by
      // ~2.5 u, so the car visibly slid around the middle of the screen (and
      // slid more through every corner & brake): the "driving looks jerky" feel.
      // Double-smoothing added zero stability — the pose is pre-smoothed in
      // stepDrive, so the camera now aims exactly where the car mesh renders.
      const sm = camSm.current;
      if (!sm.on) { sm.on = true; sm.pos.copy(camera.position); sm.tgt.set(camX, p.y + 1.7, camZ); }
      const k = 1 - Math.exp(-dt * 9);
      sm.pos.lerp(camV1.set(tx, ty, tz), k);
      sm.tgt.set(camX, p.y + 1.7, camZ); // glued — no second lag stage
      camera.position.copy(sm.pos);
    } else {
      camSm.current.on = false;
      camera.position.set(tx, ty, tz);
    }
    // 💥 trauma screen shake — rides ON TOP of the settled follow pose (game-feel
    // skill: shake the CAMERA, never the simulated body; smooth sinusoidal noise ×
    // trauma² so small hits barely move, big hits punch; engine decays the trauma).
    // Applied AFTER the pose branches so shake never feeds back into the smoothing
    // state (next frame's lerp starts from the un-shaken position).
    if (engine.shakeT > 0.002 && introT.current >= 1) {
      const sh = engine.shakeT * engine.shakeT; // quadratic curve — gentle low, sharp high
      const st = performance.now() / 1000;
      camera.position.x += Math.sin(st * 23.7) * 0.62 * sh;
      camera.position.y += Math.sin(st * 31.3 + 1.7) * 0.34 * sh;
      camera.position.z += Math.cos(st * 19.1 + 0.9) * 0.62 * sh;
    }
    if (engine.drive && camSm.current.on) camera.lookAt(camSm.current.tgt);
    else camera.lookAt(camX, focusY + 1.7, camZ);

    // HUD @ ~8 Hz
    hudT.current += dt;
    if (hudT.current > 0.12) {
      hudT.current = 0;
      setHud(engine.getHud());
    }
  });

  return (
    <>
      <primitive object={mesh} />
      <primitive object={beastMesh} visible={false} />
      {[...morphMeshes.entries()].map(([kind, rig]) => <primitive object={rig.root} key={`morph-${kind}-${modelsRev}`} visible={false} />)}
      <primitive object={trail.grp} />
      <primitive object={magnetRing} />
      <primitive object={stars} />
      {/* ✈️ THE DROP — the shared dropship + our parachute canopy */}
      <primitive object={shipMesh} />
      <primitive object={chute} />
      <pointLight ref={lantern} distance={30} decay={1.5} color="#ffca7a" position={[0, 2.6, 0]} intensity={0} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* NPCs — police & civilians                                           */
/* ------------------------------------------------------------------ */
interface NpcView { mesh: THREE.Object3D; tag?: THREE.Sprite; bubble?: THREE.Sprite }

/** Entities beyond this range from the camera are hidden & not animated (fog hides them anyway). */
const CULL_DIST = 118;
const CULL_SQ = CULL_DIST * CULL_DIST;
/** Facial details (lids, brows, name tags) are only rendered up close — free LOD. */
const DETAIL_DIST = 48;
const DETAIL_SQ = DETAIL_DIST * DETAIL_DIST;

export function Npcs({ engine }: { engine: GameEngine }) {
  const views = useMemo(() => {
    const r = mulberry32(4242);
    const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(r() * arr.length)];
    const civLooks: Appearance[] = engine.civs.map((_c, i) => ({
      fac: "protester",
      outfit: "",
      skin: pick(SKIN_TONES),
      shirt: pick(SHIRT_COLORS),
      pants: pick(PANTS_COLORS),
      shoe: ["#3b2314", "#111111", "#f5f5f5"][Math.floor(r() * 3)],
      hair: pick(HAIR_COLORS),
      hairStyle: pick(HAIR_STYLES).id,
      cap: r() < 0.25,
      capColor: pick(CAP_COLORS),
      glasses: r() < 0.2,
      age: pick(["kid", "teen", "young", "old"] as const),
      girl: r() < 0.5,
      // 🧍 the living city wears the same rigged cast as the contestants —
      // cycled (not rolled) so the seeded stream below stays untouched
      char: GLB_CHARACTERS[i % GLB_CHARACTERS.length].slug,
    }));
    const map = new Map<number, NpcView>();
    engine.cops.forEach((c, i) => {
      const mesh = buildCharacter(
        { fac: "police", outfit: "city", skin: pick(SKIN_TONES), shirt: "#2e4f9e", pants: "#1c2a4e", shoe: "#111111", hair: pick(["#1a1210", "#5a3a1a", "#4a4a58"] as const), hairStyle: pick(["bowl", "spiky", "bald"] as const), cap: true, capColor: "#1c2a4e", glasses: false, age: pick(["young", "young", "old"] as const), girl: false },
        { police: true, mustache: i % 3 === 0 },
      );
      const tag = nameTag("POLICE", "rgba(30,50,120,0.85)");
      tag.position.y = 2.95;
      mesh.add(tag);
      map.set(c.id, { mesh, tag });
    });
    const TOWN_TAGS = ["🌙 7 NIGHTS STRONG", "🔥 FIRES KEEP US SAFE", "🧟 NOT TODAY, ZOMBIES", "🍰 BAKE SALE AT DAWN", "🧃 JUICE & SURVIVE", "❤ STAND TOGETHER"];
    engine.civs.forEach((c, i) => {
      const mesh = buildCharacter(civLooks[i]);
      // main-road walkers carry a fun slogan tag instead of their name;
      // scavengers get a teal tag, the join-bot a golden one — living-city cast
      const tag = c.protest
        ? nameTag(TOWN_TAGS[i % TOWN_TAGS.length], "rgba(46,90,46,0.88)")
        : c.companion
          ? nameTag(`🤖 ${c.name}`, "rgba(176,124,16,0.92)")
          : nameTag(c.name, c.scav ? "rgba(18,118,90,0.88)" : undefined);
      tag.position.y = 2.95;
      mesh.add(tag);
      const bubble = helpBubble();
      bubble.position.y = 3.7;
      bubble.visible = false;
      mesh.add(bubble);
      map.set(c.id, { mesh, tag, bubble });
    });
    return map;
  }, [engine]);
  // 🪂 parafoils of NPCs under canopy: built lazily, one per NPC that is actually seen
  const canopies = useMemo(() => ({ root: new THREE.Group(), map: new Map<number, THREE.Group>(), last: performance.now() }), [engine]);
  useFrame((s) => {
    const nowMs = performance.now();
    const dtc = Math.min(0.05, Math.max(0.001, (nowMs - canopies.last) / 1000));
    canopies.last = nowMs;
    const t = engine.elapsed;
    const cam = s.camera.position;
    // 🌙 names hide at dusk & night — the dark takes identities away; they return at dawn
    const namesHidden = engine.phase === "dusk" || engine.phase === "night";
    for (const list of [engine.cops, engine.civs]) {
      for (const n of list) {
        const v = views.get(n.id);
        if (!v) continue;
        const dr = n.dead ? undefined : n.drop; // 🪂 still riding the ship / skydiving
        const dx = (dr ? dr.x : n.x) - cam.x, dz = (dr ? dr.z : n.z) - cam.z;
        const d2 = dx * dx + dz * dz;
        const near = d2 < CULL_SQ;
        if (!near) { v.mesh.visible = false; continue; }
        if (dr) {
          // aboard the ship the body is hidden (the ship is what you see); then a belly-to-earth dive, then the canopy
          if (dr.ph === "ship") { v.mesh.visible = false; if (v.tag) v.tag.visible = false; if (v.bubble) v.bubble.visible = false; continue; }
          v.mesh.visible = true;
          v.mesh.position.set(dr.x, dr.y, dr.z);
          let df = dr.face - v.mesh.rotation.y;
          df = Math.atan2(Math.sin(df), Math.cos(df));
          v.mesh.rotation.y += df * 0.2;
          v.mesh.rotation.x = 0; v.mesh.rotation.z = 0;
          const hs = Math.hypot(dr.vx, dr.vz);
          poseCharacter(v.mesh, 0, t, {
            phase: n.phase,
            skydive: dr.ph === "fall" ? { fw: Math.min(1, hs / BOT_FALL_DRIFT), bk: 0 } : undefined,
            chute: dr.ph === "chute" ? { bk: 0 } : undefined,
          });
          if (v.tag) v.tag.visible = false;
          if (v.bubble) v.bubble.visible = false;
          if (dr.ph === "chute") {
            let cg = canopies.map.get(n.id);
            if (!cg) { cg = makeParafoil(); canopies.map.set(n.id, cg); canopies.root.add(cg); }
            poseParafoil(cg, true, dr.x, dr.y, dr.z, dr.face, t, dtc);
            cg.userData.seen = nowMs;
          }
          continue;
        }
        v.mesh.visible = true;
        const close = d2 < DETAIL_SQ;
        const rig = v.mesh.userData.rig as { lids: THREE.Object3D[]; brows: THREE.Object3D[] } | undefined;
        if (rig) {
          for (const l of rig.lids) l.visible = close && !n.dead;
          for (const b of rig.brows) b.visible = close && !n.dead;
        }
        if (n.dead) {
          // 🧟💀 a fallen townsfolk — folds to the dirt, lies a while, then the
          // ground quietly reclaims them (the city refills at dawn)
          const dT = n.deadT ?? CORPSE_LIE_S + CORPSE_SINK_S; // no timer yet = already settled
          const gone = dT > CORPSE_LIE_S + CORPSE_SINK_S;
          v.mesh.visible = !gone;
          if (gone) { if (v.tag) v.tag.visible = false; continue; }
          const fall = Math.min(1, dT / 0.55);
          const ez = fall * fall * (3 - 2 * fall);
          const sinkD = Math.max(0, dT - CORPSE_LIE_S) / CORPSE_SINK_S;
          v.mesh.position.set(n.x, groundAt(engine, n.x, n.z) + 0.34 * ez - 2.0 * sinkD, n.z);
          v.mesh.rotation.x = -ez * Math.PI / 2.1;
          poseCharacter(v.mesh, 0, t, { phase: n.phase, detained: true });
          if (v.bubble) v.bubble.visible = false;
          if (v.tag) v.tag.visible = false;
          continue;
        }
        // 🚗 KNOCKED FLAT — a car strike / mercy blow floors them: fall → lie →
        // push back up. Same collapse pose as a corpse, but they always RISE.
        if ((n.downT ?? 0) > 0 || (n.getupT ?? 0) > 0) {
          const lying = (n.downT ?? 0) > 0;
          const el = lying ? PED_DOWN_S - (n.downT ?? 0) : PED_DOWN_S;
          const f = Math.min(1, el / 0.5);
          const ez = f * f * (3 - 2 * f);
          v.mesh.visible = true;
          v.mesh.position.set(n.x, groundAt(engine, n.x, n.z) + 0.36 * ez, n.z);
          v.mesh.rotation.x = lying ? -ez * Math.PI / 2.1 : -(n.getupT ?? 0) * Math.PI / 2.1;
          poseCharacter(v.mesh, 0, t, {
            phase: n.phase,
            death: lying ? ez : 0,
            getup: lying ? 0 : (n.getupT ?? 0),
          });
          if (v.bubble) v.bubble.visible = false;
          if (v.tag) v.tag.visible = false;
          continue;
        }
        v.mesh.position.set(n.x, groundAt(engine, n.x, n.z), n.z);
        v.mesh.rotation.x = 0;
        let dd = n.face - v.mesh.rotation.y;
        dd = Math.atan2(Math.sin(dd), Math.cos(dd));
        v.mesh.rotation.y += dd * 0.15;
        const speed = Math.hypot(n.vx, n.vz);
        poseCharacter(v.mesh, speed, t, {
          phase: n.phase,
          detained: n.mode === "detained",
          panic: (n.panicT ?? 0) > 0,
          swing: (n.attackT ?? 0) > 0 ? 1 - (n.attackT ?? 0) / 0.5 : 0, // 🥊 punch overlay
        });
        if (v.bubble) v.bubble.visible = close && n.mode === "detained";
        if (v.tag) v.tag.visible = close && n.mode !== "detained" && !namesHidden;
      }
    }
    // canopies of NPCs that landed, died or left view this frame fold away
    for (const g of canopies.map.values()) if (g.visible && g.userData.seen !== nowMs) poseParafoil(g, false, 0, 0, 0, 0, t, dtc);
  });
  return <><primitive object={canopies.root} />{[...views.values()].map((v, i) => <primitive object={v.mesh} key={i} />)}</>;
}

/* ------------------------------------------------------------------ */
/* Zombies                                                             */
/* ------------------------------------------------------------------ */
/* 🎨 create-game-assets: variety within the family — three sickly tints, three
 * hair styles, ages and deterministic height jitter so the graveyard pack reads
 * as individuals instead of nine identical clones. */
const ZOMBIE_VARIANTS = [
  { skin: "#8fbf6f", shirt: "#7a8a5a", pants: "#4a5240", hair: "#3a4a2a", hairStyle: "bowl" as const, age: "young" as const },
  { skin: "#a8c98a", shirt: "#6b7a4e", pants: "#3f4a38", hair: "#2a3a22", hairStyle: "spiky" as const, age: "old" as const },
  { skin: "#7da860", shirt: "#8a8a6a", pants: "#54503a", hair: "#4a3a2a", hairStyle: "bald" as const, age: "old" as const },
];

/** Release a built character's GPU buffers — but ONLY the cartoon stand-in.
 *  The attached GLB body shares its geometry & skeleton with the cast
 *  template (every twin of that character reuses the same GPU buffers), so
 *  disposing the whole tree would corrupt the entire town's cast. */
function disposeCartoonOnly(root: THREE.Object3D) {
  const keep = (root.userData.glb as { body?: THREE.Object3D } | undefined)?.body;
  const walk = (o: THREE.Object3D) => {
    if (keep && o === keep) return; // prune the shared-geometry subtree
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else if (mat) mat.dispose();
    }
    for (const c of o.children) walk(c);
  };
  walk(root);
}

export function Zombies({ engine }: { engine: GameEngine }) {
  // 🧟 contest zombies rise in a GRIMLIGHT DENIZEN skin — the Polyfork
  // grimlight kit's drowned sailors, ghouls & skeleton warriors. The spirit
  // deals a DIFFERENT random denizen every night (deterministic per
  // owner+night so every client tells the same nightmare); dawn takes the
  // skins back and the survivors walk in their own selected bodies again.
  // Each body starts as the cartoon zombie stand-in, then the denizen GLB
  // streams in, takes a light graveyard wash and takes over.
  //
  // 🧠 LAZY RIGS — the horde can be FIFTY bodies on night 1; building every
  // rig up-front spiked the renderer's heap (OOM crash the moment the sun
  // set on low-memory machines). Now a rig is only built when its zombie
  // first comes near the camera, and at most 2 rigs per frame — the pack
  // dresses itself as you actually MEET it, not all at once.
  const RIG_NEAR_SQ = 110 * 110;
  const cacheRef = useRef(new Map<string, THREE.Group>());
  const [rev, setRev] = useState(engine.zRev);
  const [rigVer, setRigVer] = useState(0);
  const revRef = useRef(engine.zRev);
  const nightNo = engine.nightNo;
  const buildRig = useCallback((z: { owner?: number; x: number; z: number }): THREE.Group | null => {
    if (z.owner == null) return null;
    const key = `${z.owner}:${nightNo}`;
    const hit = cacheRef.current.get(key);
    if (hit) return hit;
    const owner = engine.crew.find((c) => c.id === z.owner);
    const v = ZOMBIE_VARIANTS[Math.abs(z.owner) % ZOMBIE_VARIANTS.length];
    const g = buildCharacter(
      owner?.look ?? { fac: "protester", outfit: "", skin: v.skin, shirt: v.shirt, pants: v.pants, shoe: "#3a3a2a", hair: v.hair, hairStyle: v.hairStyle, cap: false, capColor: "#3a4a2a", glasses: false, age: v.age, girl: false },
      { zombie: true, keepShirt: true },
    );
    // 🧟 the risen body — a random GRIMLIGHT DENIZEN (seed = owner+night,
    // identical on every client), with a light rot wash so the kit's own
    // graveyard palette keeps its identity under the night lights
    attachGlbBody(g, grimlightPick(z.owner * 31 + nightNo * 101), { zombieSeed: z.owner, tintMix: 0.22 });
    g.scale.setScalar(0.92 + (Math.abs(z.owner) % 5) * 0.035); // deterministic per-contestant jitter
    cacheRef.current.set(key, g);
    return g;
  }, [engine, nightNo]);
  const views = useMemo(() => {
    const map = new Map<number, THREE.Group>();
    const wanted = new Set<string>();
    for (const z of engine.zombies) {
      if (z.owner == null) continue;
      // the cache is keyed per (owner, night) — a new night re-deals skins
      const key = `${z.owner}:${nightNo}`;
      wanted.add(key);
      // 🧠 near zombies only — far ones rig lazily in useFrame as they close in
      if ((z.x - engine.player.x) * (z.x - engine.player.x) + (z.z - engine.player.z) * (z.z - engine.player.z) > RIG_NEAR_SQ) continue;
      const g = buildRig(z);
      if (g) map.set(z.id, g);
    }
    // 🌅 dawn housekeeping — release the stale skins' cartoon stand-ins
    // (the attached denizen GLBs share template geometry — never disposed)
    for (const [k, g] of [...cacheRef.current]) {
      if (!wanted.has(k)) { disposeCartoonOnly(g); cacheRef.current.delete(k); }
    }
    return map;
  }, [engine, rev, nightNo, rigVer, buildRig]);
  // run over → release the cartoon stand-ins (never the shared GLB buffers)
  useEffect(() => () => {
    for (const g of cacheRef.current.values()) disposeCartoonOnly(g);
    cacheRef.current.clear();
  }, []);
  useFrame((s) => {
    if (engine.zRev !== revRef.current) { revRef.current = engine.zRev; setRev(engine.zRev); }
    // 🧠 lazy rig budget — at most 2 new rigs per frame, nearest first, only
    // for living zombies that came within RIG_NEAR_SQ of the camera. Bumping
    // rigVer re-renders the primitive list so the new body actually mounts.
    let built = 0;
    const p0 = engine.player;
    const pending: { z: typeof engine.zombies[number]; d2: number }[] = [];
    for (const z of engine.zombies) {
      if (z.dead || z.owner == null) continue;
      const key = `${z.owner}:${nightNo}`;
      if (cacheRef.current.has(key)) continue;
      const d2 = (z.x - p0.x) * (z.x - p0.x) + (z.z - p0.z) * (z.z - p0.z);
      if (d2 <= RIG_NEAR_SQ) pending.push({ z, d2 });
    }
    if (pending.length > 0) {
      pending.sort((a, b) => a.d2 - b.d2);
      for (const c of pending) {
        if (built >= 2) break;
        if (buildRig(c.z)) built++;
      }
      if (built > 0) setRigVer((v) => v + 1);
    }
    const night = nightFactor(engine.clock);
    const t = engine.elapsed;
    const cam = s.camera.position;
    for (const z of engine.zombies) {
      const m = views.get(z.id);
      if (!m) continue;
      const vis = night > 0.4;
      const dx = z.x - cam.x, dz = z.z - cam.z;
      if (z.dead) {
        // 🗡️🔪 KILL FINISHER — the slain shambler topples face-first, rests a
        // beat, then the hungry dirt pulls it under (gone until next dusk)
        const dT = z.deadT ?? 0;
        if (dT > 1.5 + CORPSE_SINK_S || !vis || dx * dx + dz * dz > CULL_SQ) { m.visible = false; continue; }
        m.visible = true;
        const fall = Math.min(1, dT / 0.5);
        const ez = fall * fall * (3 - 2 * fall);
        const sinkD = Math.max(0, dT - 1.5) / CORPSE_SINK_S;
        m.position.set(z.x, groundAt(engine, z.x, z.z) - 1.85 * sinkD, z.z);
        let dd = z.face - m.rotation.y;
        dd = Math.atan2(Math.sin(dd), Math.cos(dd));
        m.rotation.y += dd * 0.2;
        m.rotation.x = -ez * Math.PI / 2.05;
        m.rotation.z = 0;
        continue;
      }
      m.visible = vis && dx * dx + dz * dz < CULL_SQ;
      if (!m.visible) continue;
      // rise from the grave as night falls (fully out at night >= 0.55)
      const rise = THREE.MathUtils.clamp((night - 0.4) / 0.15, 0, 1);
      const sink = -1.8 * (1 - rise);
      m.position.set(z.x, groundAt(engine, z.x, z.z) + sink, z.z);
      let dd = z.face - m.rotation.y;
      dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      m.rotation.y += dd * 0.12;
      m.rotation.x = 0; m.rotation.z = 0; // a risen shambler stands tall again
      // 🧟 the GLB shamble: hunched questing arms + lopsided stride, and the
      // ATTACK lunge whenever the engine's bite timer is live (1 → 0)
      const atk = (z.attackT ?? 0) / 0.5;
      poseCharacter(m, Math.hypot(z.vx, z.vz), t, { phase: z.phase, zombie: true, attack: atk > 0 ? atk : 0 });
    }
  });
  return <>{[...views.values()].map((m, i) => <primitive object={m} key={i} />)}</>;
}

/* ------------------------------------------------------------------ */
/* ⚰️ Phantom hearse guardians                                          */
/* ------------------------------------------------------------------ */
/* The graveyard's unique car wakes its own pack when challenged. Unlike the
 * contest horde these dead rise DAY OR NIGHT (they're bound to the car, not
 * the moon), claw out of the dirt in front of you and defend their posts.
 * Same rotten pipeline as the horde — grimlight denizen skins, shamble
 * pose, lunge-bite attack — plus a rise-from-the-dirt entrance and a bigger,
 * meaner stance. Slain guards fall, sink, and stay gone. */
export function HearseGuards({ engine }: { engine: GameEngine }) {
  const cacheRef = useRef(new Map<number, THREE.Group>());
  const [rev, setRev] = useState(engine.hearseGuardRev);
  const revRef = useRef(engine.hearseGuardRev);
  const views = useMemo(() => {
    const map = new Map<number, THREE.Group>();
    for (const g of engine.hearseGuards) {
      let b = cacheRef.current.get(g.id);
      if (!b) {
        const v = ZOMBIE_VARIANTS[Math.abs(g.id) % ZOMBIE_VARIANTS.length];
        b = buildCharacter(
          { fac: "protester", outfit: "", skin: v.skin, shirt: v.shirt, pants: v.pants, shoe: "#2e2e26", hair: v.hair, hairStyle: v.hairStyle, cap: false, capColor: "#3a4a2a", glasses: false, age: v.age, girl: false },
          { zombie: true, keepShirt: true },
        );
        // a grimlight denizen skin with a HEAVIER rot wash — these dead are meaner
        attachGlbBody(b, grimlightPick(g.id * 23 + 9), { zombieSeed: g.id, tintMix: 0.34 });
        b.scale.setScalar(1.06 + (Math.abs(g.id) % 3) * 0.04); // guardians stand bigger
        cacheRef.current.set(g.id, b);
      }
      map.set(g.id, b);
    }
    // released guards' stand-ins go home (their GLB skins share template buffers)
    for (const [k, g] of [...cacheRef.current]) {
      if (!map.has(k)) { disposeCartoonOnly(g); cacheRef.current.delete(k); }
    }
    return map;
  }, [engine, rev]);
  useEffect(() => () => {
    for (const g of cacheRef.current.values()) disposeCartoonOnly(g);
    cacheRef.current.clear();
  }, []);
  useFrame((s) => {
    if (engine.hearseGuardRev !== revRef.current) { revRef.current = engine.hearseGuardRev; setRev(engine.hearseGuardRev); }
    const t = engine.elapsed;
    const cam = s.camera.position;
    for (const g of engine.hearseGuards) {
      const m = views.get(g.id);
      if (!m) continue;
      const dx = g.x - cam.x, dz = g.z - cam.z;
      if (g.dead) {
        // slain — topple face-first, rest, then the hungry dirt pulls them under
        const dT = g.deadT ?? 0;
        if (dT > 1.5 + CORPSE_SINK_S || dx * dx + dz * dz > CULL_SQ) { m.visible = false; continue; }
        m.visible = true;
        const fall = Math.min(1, dT / 0.5);
        const ez = fall * fall * (3 - 2 * fall);
        const sinkD = Math.max(0, dT - 1.5) / CORPSE_SINK_S;
        m.position.set(g.x, -1.85 * sinkD, g.z);
        let dd = g.face - m.rotation.y;
        dd = Math.atan2(Math.sin(dd), Math.cos(dd));
        m.rotation.y += dd * 0.2;
        m.rotation.x = -ez * Math.PI / 2.05;
        m.rotation.z = 0;
        continue;
      }
      if (dx * dx + dz * dz > CULL_SQ) { m.visible = false; continue; }
      m.visible = true;
      // 🌱 clawing out of the dirt — the first ~1.1 s of life rises them from below
      const rise = THREE.MathUtils.clamp((g.spawnT ?? 1) / 1.1, 0, 1);
      const er = rise * rise * (3 - 2 * rise);
      m.position.set(g.x, -1.9 * (1 - er), g.z);
      let dd = g.face - m.rotation.y;
      dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      m.rotation.y += dd * 0.14;
      m.rotation.x = 0; m.rotation.z = 0;
      // the shamble + the lunge-bite overlay while the bite clock is live
      const atk = (g.attackT ?? 0) / 0.5;
      poseCharacter(m, Math.hypot(g.vx, g.vz), t, { phase: g.phase, zombie: true, attack: atk > 0 ? atk : 0 });
    }
  });
  return <>{[...views.values()].map((m, i) => <primitive object={m} key={i} />)}</>;
}

/* ------------------------------------------------------------------ */
/* Animals                                                             */
/* ------------------------------------------------------------------ */
/* 🐾 One body pipeline — EVERY species is a rigged polyfork GLB now:
 * cow, chicken, dog, horse & frog joined the wolf/bear/fox/owl/crow/rabbit/
 * stag/deer/ibex/hare/pig/sheep/goat/duck/cat/spider cast, plus the biting
 * insect world (ant/wasp/bee/mantis/beetle/ladybird/grasshopper/centipede/
 * tarantula/orbweaver). A real AnimationMixer per beast cross-fades Idle →
 * Walk → Run (flyers take wing), sized to believable real-world heights.
 * The only procedural bodies left are morph placeholders until GLBs land.  */
const GLB_KINDS = new Set<string>(["wolf", "bear", "fox", "owl", "crow", "rabbit", "stag",
  "deer", "ibex", "hare", "pig", "sheep", "goat", "duck", "cat", "spider",
  // 🚜 the last procedural beasts go rigged — farm & city menagerie
  "cow", "chicken", "dog", "horse",
  // 🐸 jungle floor — the frog replaces the old cartoon monkey
  "frog",
  // 🐜 insect world — the biting crawlers & flyers
  "ant", "wasp", "bee", "mantis", "beetle", "ladybird", "grasshopper", "centipede", "tarantula", "orbweaver"]);

/** 🐜 flyers hover above the ground — the renderer bobs them mid-air */
const FLYERS = new Set(["wasp", "bee", "owl", "crow"]);

/** 🏔️ kinds that live on the raised mountain band — their feet ride the terrain mesh */
const MOUNTAIN_KINDS = new Set(["ibex", "hare"]);

/** soft radial glow sprite — the hound's hell-light, the stag's spirit-mist */
function makeGlowSprite(color: string, scale: number): THREE.Sprite {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const g = cv.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, "rgba(255,255,255,0.9)");
  grad.addColorStop(0.35, color);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  const mat = new THREE.SpriteMaterial({
    map: tex, color: 0xffffff, transparent: true, opacity: 0.8,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.setScalar(scale);
  sp.frustumCulled = false;
  sp.renderOrder = 5;
  return sp;
}

interface AnimalRig {
  obj: THREE.Group;
  kind: string;
  /** GLB pipeline: mixer + clip lookup for the baked animations */
  mixer?: THREE.AnimationMixer;
  clips?: Record<string, THREE.AnimationClip>;
  current?: THREE.AnimationAction;
  /** halo sprite (hound hell-light / stag spirit-mist) */
  halo?: THREE.Sprite;
  /** 🐕 GLB dog pair — the friendly stray + its rotted night form, each with
   *  their own mixer; useFrame swaps visibility & drives the active one */
  dogParts?: {
    norm: THREE.Object3D; zom: THREE.Object3D;
    normM: THREE.AnimationMixer; zomM: THREE.AnimationMixer;
    clips: Record<string, THREE.AnimationClip>;
    normCur?: THREE.AnimationAction; zomCur?: THREE.AnimationAction;
  };
  /** true while this rig is the procedural stand-in (rebuilt when the GLB lands) */
  proc?: boolean;
}

/** 🎬 shared clip state machine: cross-fade to the clip `want` (0.22 s). */
function playClip(mixer: THREE.AnimationMixer, clips: Record<string, THREE.AnimationClip>, cur: THREE.AnimationAction | undefined, want: string): THREE.AnimationAction | undefined {
  const next = clips[want];
  if (!next || cur?.getClip() === next) return cur;
  const action = mixer.clipAction(next);
  action.reset().fadeIn(0.22).play();
  if (cur) cur.fadeOut(0.22);
  return action;
}

export function Animals({ engine }: { engine: GameEngine }) {
  const holder = useRef<THREE.Group>(null!);
  const rigs = useRef<Map<number, AnimalRig>>(new Map());
  const [, bump] = useState(0);
  const [, tick] = useState(0);

  // 🌲 GLBs stream in during play — rebuild any missing species when ready
  useEffect(() => {
    preloadModels(); // idempotent safety net (the engine already kicked it off)
    const off = onModelsReady(() => bump((v) => v + 1));
    const iv = setInterval(() => tick((v) => v + 1), 700); // poll until all species land
    const stop = setTimeout(() => clearInterval(iv), 30000);
    return () => { off(); clearInterval(iv); clearTimeout(stop); };
  }, []);

  // build a rig per animal (idempotent — existing rigs are kept; procedural
  // dogs upgrade to the GLB pair the moment their file lands)
  for (const a of engine.animals) {
    const glbReady = GLB_KINDS.has(a.kind) && spawnModel(a.kind) != null;
    const existing = rigs.current.get(a.id);
    if (existing) {
      // 🐕 the procedural dog pair upgrades to the rigged GLB pair
      if (a.kind === "dog" && existing.proc && glbReady) {
        if (holder.current) holder.current.remove(existing.obj);
        disposeCartoonOnly(existing.obj); // procedural geometry — safe to free
        rigs.current.delete(a.id);
      } else continue;
    }
    if (a.kind === "dog") {
      // 🐕 strays carry BOTH bodies — the friendly stray by day, the rotted
      // green-eyed hound at night; useFrame swaps visibility + lights the halo
      const wrap = new THREE.Group();
      wrap.userData.animalKind = "dog"; // 🏷️ debug/audit handle — species tag on every rig root
      const glb = spawnModel("dog");
      if (glb) {
        const zspawn = spawnModel("dog")!;
        const zom = tintRot(zspawn.root, "#8fbf6f", 0.55, 0.14); // 🧟 rotting fur
        zom.visible = false;
        wrap.add(glb.root, zom);
        wrap.userData.dogParts = {
          norm: glb.root, zom,
          normM: glb.mixer, zomM: zspawn.mixer, clips: glb.clips,
        };
        const halo = makeGlowSprite("rgba(255,45,20,0.75)", 1.35);
        halo.position.y = 0.62;
        halo.visible = false;
        wrap.add(halo);
        rigs.current.set(a.id, { obj: wrap, kind: "dog", halo, dogParts: wrap.userData.dogParts });
        continue;
      }
      // GLB still streaming — cartoon pair stands in (upgraded by the poll)
      const coat = a.variant ?? a.id % 5;
      const norm = buildAnimal("dog", coat);
      const zom = buildZombieDog(coat);
      zom.visible = false;
      wrap.add(norm, zom);
      wrap.userData.dogParts = { norm, zom };
      const halo = makeGlowSprite("rgba(255,45,20,0.75)", 2.1);
      halo.position.y = 0.85;
      halo.visible = false;
      wrap.add(halo);
      rigs.current.set(a.id, { obj: wrap, kind: "dog", halo, proc: true });
    } else if (GLB_KINDS.has(a.kind)) {
      const spawned = spawnModel(a.kind);
      if (!spawned) continue; // still loading — the poll retries
      spawned.root.userData.animalKind = a.kind; // 🏷️ species tag for the live height audit
      const rig: AnimalRig = { obj: spawned.root, kind: a.kind, mixer: spawned.mixer, clips: spawned.clips };
      if (a.kind === "stag") {
        // 👻 the spirit stag breathes cold cyan mist
        const halo = makeGlowSprite("rgba(120,240,255,0.55)", 4.2);
        halo.position.y = 1.6;
        rig.halo = halo;
        spawned.root.add(halo);
      }
      if (a.kind === "wolf") {
        // 🐺 night eyes — a faint gold glow so the pack watches you from the dark
        const halo = makeGlowSprite("rgba(255,216,96,0.6)", 0.8);
        halo.position.y = 0.95;
        rig.halo = halo;
        spawned.root.add(halo);
      }
      if (a.kind === "cat") {
        // 🐈‍⬛ the black cat's eyes catch the dark — twin green coals in the night
        const halo = makeGlowSprite("rgba(110,255,150,0.55)", 0.62);
        halo.position.y = 0.55;
        rig.halo = halo;
        spawned.root.add(halo);
      }
      if (a.kind === "spider" || a.kind === "tarantula" || a.kind === "orbweaver") {
        // 🕷️ the spiders wear an eerie aura after dark — violet (yard) / red (biters)
        const halo = makeGlowSprite(
          a.kind === "spider" ? "rgba(190,120,255,0.5)" : "rgba(255,80,60,0.5)",
          a.kind === "spider" ? 1.7 : 0.7,
        );
        halo.position.y = a.kind === "spider" ? 0.62 : 0.4;
        rig.halo = halo;
        spawned.root.add(halo);
      }
      rigs.current.set(a.id, rig);
    } else {
      const vi = engine.animals.filter((o) => o.kind === a.kind).findIndex((o) => o.id === a.id);
      const procObj = buildAnimal(a.kind as "cow", a.variant ?? Math.max(0, vi));
      procObj.userData.animalKind = a.kind; // 🏷️ species tag
      rigs.current.set(a.id, { obj: procObj, kind: a.kind, proc: true });
    }
  }

  useFrame((s, dtRaw) => {
    const dt = Math.min(0.05, dtRaw);
    const t = engine.elapsed;
    const cam = s.camera.position;
    const nf = nightFactor(engine.clock);
    for (const a of engine.animals) {
      const rig = rigs.current.get(a.id);
      if (!rig) continue;
      const m = rig.obj;
      const dx = a.x - cam.x, dz = a.z - cam.z;
      const inCull = dx * dx + dz * dz < CULL_SQ;
      if (a.dead) {
        // 🪦 the fallen — tips over onto its side and sinks into the earth;
        // a fresh stray always wanders back in at dawn
        if (rig.halo) rig.halo.visible = false;
        const dT = a.deadT ?? CORPSE_SINK_S + 1;
        if (dT > 1.3 + CORPSE_SINK_S || !inCull) { m.visible = false; continue; }
        m.visible = true;
        const fall = Math.min(1, dT / 0.45);
        const ez = fall * fall * (3 - 2 * fall);
        const sinkD = Math.max(0, dT - 1.3) / CORPSE_SINK_S;
        m.position.set(a.x, terrainHeight(a.x, a.z) - 1.1 * sinkD, a.z);
        m.rotation.z = ez * Math.PI / 2.15; // tip over sideways
        continue;
      }
      // 👻 the spectral stag exists only after dark
      const stagVis = a.kind !== "stag" || nf > 0.35;
      m.visible = inCull && stagVis;
      if (rig.halo) {
        rig.halo.visible = m.visible && (a.kind === "stag" ? true : a.kind === "wolf" ? nf > 0.5 : a.kind === "cat" || a.kind === "spider" ? nf > 0.4 : !!a.zombie);
        if (rig.halo.visible) {
          const mat = rig.halo.material as THREE.SpriteMaterial;
          const pulse = a.kind === "stag"
            ? 0.35 + 0.2 * Math.sin(t * 1.7 + a.phase)
            : 0.5 + 0.22 * Math.sin(t * 6.2 + a.phase);
          mat.opacity = (a.kind === "stag"
            ? Math.min(0.9, Math.max(0, (nf - 0.3) * 2.4)) * pulse
            : a.kind === "wolf" ? pulse * 0.95 * nf : pulse * 0.85);
        }
      }
      if (!m.visible) continue;
      // 🏔️ alpine wildlife walks the raised terrain band — everyone else stays on the flats
      // 🐜 flyers hover: wasps & bees cruise at chest height on a lazy bob
      const hoverY = FLYERS.has(a.kind) ? 0.75 + Math.sin(t * 3.1 + a.phase) * 0.28 : 0;
      m.position.set(a.x, (MOUNTAIN_KINDS.has(a.kind) ? terrainHeight(a.x, a.z) : 0) + hoverY, a.z);
      m.rotation.z = 0; // back on all fours
      // 🍼 babies are little — one scale bump, every frame is idempotent
      // 🐜 biters LUNGE — a quick size pulse sells the sting as it lands
      const lunge = a.attackT != null && a.attackT > 0 ? 1 + 0.3 * Math.sin((1 - a.attackT / 0.5) * Math.PI) : 1;
      const bs = (a.baby ? 0.55 : 1) * lunge;
      if (Math.abs(m.scale.x - bs) > 0.001) m.scale.setScalar(bs);
      let dd = a.face - m.rotation.y;
      dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      m.rotation.y += dd * 0.12;
      if (a.kind === "dog") {
        const parts = m.userData.dogParts as { norm: THREE.Object3D; zom: THREE.Object3D; normM?: THREE.AnimationMixer; zomM?: THREE.AnimationMixer; clips?: Record<string, THREE.AnimationClip>; normCur?: THREE.AnimationAction; zomCur?: THREE.AnimationAction } | undefined;
        if (!parts) continue;
        const active = a.zombie ? parts.zom : parts.norm;
        parts.norm.visible = !a.zombie;
        parts.zom.visible = !!a.zombie;
        if (parts.clips && parts.normM && parts.zomM) {
          // 🎬 the GLB pair — drive the ACTIVE form's mixer, freeze the other
          const speed = Math.hypot(a.vx, a.vz);
          const walk = WILDLIFE.dog?.walk ?? 1.6;
          const want = speed < 0.25 ? "idle" : speed > walk + 1.5 ? "run" : "walk";
          if (a.zombie) {
            parts.zomCur = playClip(parts.zomM, parts.clips, parts.zomCur, want);
            parts.zomM.update(dt);
          } else {
            parts.normCur = playClip(parts.normM, parts.clips, parts.normCur, want);
            parts.normM.update(dt);
          }
        } else {
          // procedural stand-in — the old pose math owns it
          poseAnimal(active, Math.hypot(a.vx, a.vz), t, a.phase);
        }
        continue;
      }
      if (rig.mixer && rig.clips) {
        // 🎬 baked-clip state machine: Idle when resting, Run (birds Fly) when
        // panicking, Walk while ambling — soft 0.22 s cross-fades
        const speed = Math.hypot(a.vx, a.vz);
        const walk = WILDLIFE[a.kind]?.walk ?? 1.8;
        const flies = rig.clips["fly"] != null;
        const want = speed < 0.25 || a.resting ? "idle"
          : flies ? (speed > walk + 1.3 ? (rig.clips["fly fast"] ? "fly fast" : "fly") : "fly")
          : speed > walk + 1.5 ? (a.kind === "owl" || a.kind === "crow" || a.kind === "duck" ? "fly" : "run")
          : "walk";
        rig.current = playClip(rig.mixer, rig.clips, rig.current, want);
        rig.mixer.update(dt);
      }
      // procedural fallback pose (unused while a mixer owns the body)
      if (!rig.mixer) poseAnimal(m, Math.hypot(a.vx, a.vz), t, a.phase);
    }
  });

  return (
    <group ref={holder}>
      {[...rigs.current.values()].map((r, i) => <primitive object={r.obj} key={i} />)}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 🦗 Jungle insects — a drifting swarm of flies by day, fireflies by   */
/* night. One THREE.Points cloud wandering the jungle band; paired with */
/* the cricket/cicada ambience in audio.ts it makes the trees feel ALIVE.*/
/* ------------------------------------------------------------------ */
const INSECT_N = 64;
export function JungleInsects({ engine }: { engine: GameEngine }) {
  const { pts, anchors, pos } = useMemo(() => {
    const anchors: { x: number; z: number; r: number; ph: number; sp: number; bob: number }[] = [];
    for (let i = 0; i < INSECT_N; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = FARM_RADIUS + 12 + Math.random() * (JUNGLE_RADIUS - FARM_RADIUS - 22);
      anchors.push({
        x: Math.cos(a) * rr, z: Math.sin(a) * rr,
        r: 2.5 + Math.random() * 6.5,
        ph: Math.random() * Math.PI * 2,
        sp: 0.5 + Math.random() * 1.3,
        bob: 0.6 + Math.random() * 2.4,   // hover height — low undergrowth to canopy
      });
    }
    const pos = new Float32Array(INSECT_N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.42, map: glowTexture(), transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
      color: new THREE.Color("#d8d2b8"),
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.visible = false;
    return { pts, anchors, pos };
  }, []);
  const fade = useRef(0);
  useFrame((s) => {
    const t = engine.elapsed;
    const night = nightFactor(engine.clock);
    // `zone` is TS-private on GameEngine but runtime-visible — read it through a minimal structural view
    const engZone = (engine as unknown as { zone: Zone }).zone;
    const inJungle = engZone === "Jungle" || engZone === "Deep Jungle";
    fade.current += ((inJungle ? 1 : 0) - fade.current) * Math.min(1, 0.06);
    const f = fade.current;
    pts.visible = f > 0.02;
    if (!pts.visible) return;
    for (let i = 0; i < INSECT_N; i++) {
      const an = anchors[i];
      const w = t * an.sp + an.ph;
      pos[i * 3] = an.x + Math.cos(w * 0.7) * an.r + Math.sin(w * 2.3) * 0.9;
      pos[i * 3 + 1] = an.bob + Math.sin(w * 1.7) * 0.55;
      pos[i * 3 + 2] = an.z + Math.sin(w * 0.9) * an.r + Math.cos(w * 1.9) * 0.9;
    }
    (pts.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    // daytime: faint pale flies; night: warm glowing fireflies that blink
    const mat = pts.material as THREE.PointsMaterial;
    mat.color.setStyle(night > 0.5 ? "#ffd97a" : night > 0.25 ? "#e8d8a0" : "#c9c2a8");
    const blink = night > 0.5 ? 0.72 + 0.28 * Math.abs(Math.sin(t * 2.1)) : 1;
    mat.opacity = (night > 0.4 ? 0.62 : 0.2 + night * 0.5) * blink * f;
  });
  return <primitive object={pts} />;
}

/* ------------------------------------------------------------------ */
/* Rare super-power gems — glowing gem + emoji + pulsing ground ring   */
/* ------------------------------------------------------------------ */
let _glowTex: THREE.CanvasTexture | null = null;
function glowTexture(): THREE.CanvasTexture {
  if (_glowTex) return _glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
}

function emojiSprite(emoji: string, scale = 0.55): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.font = "64px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(emoji, 48, 52);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sp.scale.setScalar(scale);
  return sp;
}

/** One little group per gem — only POWER_COUNT exist, so per-entity groups are cheap. */
export function Powers({ engine }: { engine: GameEngine }) {
  const views = useMemo(() => engine.powers.map((pw, i) => {
    const d = POWERS[pw.def];
    const g = new THREE.Group();
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: d.color }));
    gem.position.y = 0.95;
    g.add(gem);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: d.color, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(1.7);
    glow.position.y = 0.95;
    g.add(glow);
    const em = emojiSprite(d.emoji, 0.5);
    em.position.y = 1.55;
    g.add(em);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.045, 6, 26),
      new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: 0.85 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    g.add(ring);
    // 🔦 a tall column of the gem's own colour: rare gems can be spotted from across the arena
    const beacon = makeBeacon(d.color, 30, 0.34, 0.75);
    g.add(beacon);
    g.visible = pw.active;
    return { group: g, gem, glow, em, ring, beacon, i };
  }), [engine]);

  useFrame((s) => {
    const t = engine.elapsed;
    for (let idx = 0; idx < engine.powers.length; idx++) {
      const pw = engine.powers[idx];
      const v = views[idx];
      v.group.visible = pw.active;
      if (!pw.active) continue;
      v.group.position.set(pw.x, groundAt(engine, pw.x, pw.z), pw.z);
      // far away the emoji and glow grow so they stay readable; the beacon fades out beyond ~380u
      const dist = Math.hypot(s.camera.position.x - pw.x, s.camera.position.z - pw.z);
      const sc = Math.min(3.4, Math.max(1, dist / 38));
      v.em.scale.setScalar(0.5 * sc); v.glow.scale.setScalar(1.7 * sc);
      v.beacon.visible = dist < 380 && dist > 5;
      beaconMat(v.beacon).uniforms.uTime.value = t;
      v.gem.rotation.y = t * 1.7 + idx;
      v.gem.position.y = 0.95 + Math.sin(t * 2.2 + idx * 1.7) * 0.12;
      v.glow.position.y = v.gem.position.y;
      v.glow.material.opacity = 0.4 + Math.sin(t * 3 + idx) * 0.15;
      v.em.position.y = 1.55 + Math.sin(t * 2.6 + idx) * 0.08;
      v.ring.scale.setScalar(1 + Math.sin(t * 2 + idx) * 0.1);
    }
  });

  return <>{views.map((v) => <primitive object={v.group} key={v.i} />)}</>;
}

/* ------------------------------------------------------------------ */
/* Driving-license cards — glowing 🪪 pickups that unlock every car     */
/* ------------------------------------------------------------------ */
export function Licenses({ engine }: { engine: GameEngine }) {
  // 📦 dropped cards can APPEND a brand-new license entity at runtime (gifted
  // license + no spent card to reuse) — licRev ticks, we rebuild the views.
  const [rev, setRev] = useState(engine.licRev);
  const revRef = useRef(engine.licRev);
  const views = useMemo(() => engine.licenses.map((lc, i) => {
    const g = new THREE.Group();
    // the card itself: a little white ID card with a photo stripe
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.5, 0.06), new THREE.MeshLambertMaterial({ color: "#f4f8ff" }));
    card.position.y = 0.95;
    g.add(card);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.065), new THREE.MeshBasicMaterial({ color: "#38bdf8" }));
    stripe.position.set(0, 1.12, 0.005);
    g.add(stripe);
    const photo = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.07), new THREE.MeshBasicMaterial({ color: "#fbbf24" }));
    photo.position.set(-0.2, 0.92, 0.005);
    g.add(photo);
    const em = emojiSprite("🪪", 0.52);
    em.position.y = 1.62;
    g.add(em);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: "#38bdf8", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(1.8);
    glow.position.y = 1;
    g.add(glow);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.05, 6, 26),
      new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.85 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    g.add(ring);
    g.visible = lc.active;
    return { group: g, card, em, glow, ring, i };
  }), [engine, rev]);

  useFrame((s) => {
    const t = engine.elapsed;
    if (engine.licRev !== revRef.current) { // a dropped card spawned a new entity
      revRef.current = engine.licRev;
      setRev(engine.licRev);
    }
    for (let idx = 0; idx < engine.licenses.length; idx++) {
      const lc = engine.licenses[idx];
      const v = views[idx];
      if (!v) continue;
      v.group.visible = lc.active;
      if (!lc.active) continue;
      v.group.position.set(lc.x, groundAt(engine, lc.x, lc.z), lc.z);
      v.group.rotation.y = t * 1.4 + idx;
      v.card.position.y = 0.95 + Math.sin(t * 2.4 + idx * 1.3) * 0.12;
      v.em.position.y = 1.62 + Math.sin(t * 2.6 + idx) * 0.08;
      v.glow.position.y = v.card.position.y;
      (v.glow.material as THREE.SpriteMaterial).opacity = 0.4 + Math.sin(t * 3 + idx) * 0.15;
      v.ring.scale.setScalar(1 + Math.sin(t * 2.2 + idx) * 0.12);
    }
  });

  return <>{views.map((v) => <primitive object={v.group} key={v.i} />)}</>;
}

/* ------------------------------------------------------------------ */
/* Items + votes + shadows — all instanced (a handful of draw calls)   */
/* ------------------------------------------------------------------ */
const dummy = new THREE.Object3D();
const camV1 = new THREE.Vector3(); // scratch for the driving chase-cam glide
/** Shadow-blob radius multiplier per animal kind — tracks the TRUE-SCALE
 *  heights in models.ts TARGET_H (horse 2.5u stallion → a 2.2 blob, the
 *  0.3u insects → dots instead of the old oversized default blob). */
const ANIMAL_SCALES: Record<string, number> = {
  cow: 1.9, chicken: 1.0, deer: 1.9, dog: 1.15,
  wolf: 1.65, bear: 2.1, fox: 1.2, owl: 1.0, crow: 0.9, rabbit: 1.0, stag: 2.4,
  // 🏔️ alpine · 🚜 farmyard · 🐸 frog · 🎃 halloween
  ibex: 1.8, hare: 1.05, pig: 1.5, sheep: 1.6, goat: 2.0, duck: 1.0,
  horse: 2.2, frog: 0.8, cat: 1.0, spider: 1.7,
  // 🐜 insect world — the crawlers & flyers cast little dots, not saucers
  ant: 0.55, wasp: 0.6, bee: 0.55, mantis: 0.7, beetle: 0.6, ladybird: 0.5,
  grasshopper: 0.6, centipede: 0.65, tarantula: 0.75, orbweaver: 0.8,
};

export function Pickups({ engine }: { engine: GameEngine }) {
  const { voteMesh, foodMeshes, defs } = useMemo(() => {
    const mat = basicVertexMaterial();
    const voteMesh = new THREE.InstancedMesh(voteTokenGeometry(), mat, TOTAL_VOTES);
    voteMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    voteMesh.frustumCulled = false;
    // one instanced mesh per food def — every snack gets its own little 3D model
    const foodMeshes = new Map<number, THREE.InstancedMesh>();
    ITEMS.forEach((_, def) => {
      const m = new THREE.InstancedMesh(foodGeometry(def), mat, ITEM_COUNT);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      foodMeshes.set(def, m);
    });
    return { voteMesh, foodMeshes, defs: [...foodMeshes.keys()] };
  }, []);

  useFrame((s) => {
    const t = engine.elapsed;
    const p = engine.player;
    // id → civ lookup so a bot-carried vote (runner OR scavenger) hovers over ITS carrier
    const civById = new Map(engine.civs.map((c) => [c.id, c]));
    /* votes */
    let vi = 0;
    let slot = 0;
    for (const v of engine.votes) {
      if (v.state === "delivered") continue;
      if (v.state === "world") {
        dummy.position.set(v.x, groundAt(engine, v.x, v.z) + 0.75 + Math.sin(t * 2.6 + v.id) * 0.16, v.z);
        dummy.rotation.set(0, t * 2 + v.id, 0);
        dummy.scale.setScalar(1);
      } else if (v.carrierId != null) {
        // a bot's smuggled/hauled vote hovers over THE BOT (a visible target!)
        const carrier = civById.get(v.carrierId);
        dummy.position.set(
          (carrier?.x ?? p.x),
          2.65 + Math.sin(t * 3) * 0.07,
          (carrier?.z ?? p.z),
        );
        dummy.rotation.set(0, t * 3, 0);
        dummy.scale.setScalar(0.85);
      } else {
        const a = (slot / Math.max(1, engine.carriedVotes.length)) * Math.PI * 2;
        slot++;
        dummy.position.set(p.x + Math.cos(a) * 0.5, p.y + 2.75 + Math.sin(t * 3) * 0.06, p.z + Math.sin(a) * 0.5);
        dummy.rotation.set(0, t * 3, 0);
        dummy.scale.setScalar(0.85);
      }
      dummy.updateMatrix();
      voteMesh.setMatrixAt(vi++, dummy.matrix);
    }
    voteMesh.count = vi;
    voteMesh.instanceMatrix.needsUpdate = true;
    /* items per def — each food model is its own instanced mesh */
    for (const [def, mesh] of foodMeshes) {
      let fi = 0;
      for (const it of engine.items) {
        if (!it.active || it.def !== def || fi >= ITEM_COUNT) continue;
        dummy.position.set(it.x, groundAt(engine, it.x, it.z) + 0.5 + Math.sin(t * 2.2 + it.id) * 0.12, it.z);
        dummy.rotation.set(0, t * 1.4 + it.id, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        mesh.setMatrixAt(fi++, dummy.matrix);
      }
      mesh.count = fi;
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <primitive object={voteMesh} />
      {defs.map((def) => <primitive object={foodMeshes.get(def)!} key={def} />)}
    </>
  );
}

/** One instanced blob shadow for every moving entity (1 draw call). */
export function Shadows({ engine }: { engine: GameEngine }) {
  const mesh = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(geo, shadowMaterial(), 128);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.renderOrder = 1;
    return m;
  }, []);
  const kinds = useMemo(() => ANIMAL_SET.flatMap((s2) => Array.from({ length: s2.count }, () => s2.kind)), []);
  useFrame(() => {
    let i = 0;
    const put = (x: number, z: number, r: number, lift = 0) => {
      if (i >= 128) return;
      // 🗺️ shadows ride the ACTIVE terrain — the old absolute y=0.1 buried every
      // blob in the season hills (or floated it over valley floors)
      dummy.position.set(x, Math.max(0.06, groundAt(engine, x, z) + 0.05), z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(r * 2 * Math.max(0.55, 1 - lift * 0.1));
      dummy.updateMatrix();
      mesh.setMatrixAt(i++, dummy.matrix);
    };
    const p = engine.player;
    // ✈️ aboard the dropship the hidden rider casts no blob shadow — the
    // airframe owns the sky (freefall/chute keep theirs: it helps read the
    // landing spot)
    if (engine.deploy?.phase !== "ship") put(p.x, p.z, 0.64, p.y);
    for (const c of engine.cops) put(c.x, c.z, 0.6);
    for (const c of engine.civs) if (!c.dead) put(c.x, c.z, 0.6); // the fallen sink away — no ghost shadows
    if (nightFactor(engine.clock) > 0.4) for (const z of engine.zombies) if (!z.dead) put(z.x, z.z, 0.6);
    for (let k = 0; k < engine.animals.length; k++) {
      const a = engine.animals[k];
      put(a.x, a.z, 0.7 * (ANIMAL_SCALES[kinds[k]] ?? 1));
    }
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}

/* ------------------------------------------------------------------ */
/* Confetti                                                            */
/* ------------------------------------------------------------------ */
const N_CONF = 260;
/* 🪵🪨 harvest chips — fx.hue picks the debris palette: tree chops & barricade
 * splinters burst WOOD, smashed boulders burst STONE, everything else festive */
const WOOD_CHIPS = ["#a97b4f", "#8a5a33", "#6b4a2a", "#5aa348", "#2f9e55"];
const STONE_CHIPS = ["#9b9ba3", "#7d7d86", "#b9b9c0", "#6e6e76", "#8d8d95"];
const FESTIVE = ["#ff6b8a", "#ffd166", "#6bd68a", "#7bc4ff", "#c77dff"];
/* 🌫️ kill-finisher soul wisps — a rotten, luminous burst that RISES instead of
 * falling when a beast of the night is cut down (fx.type === "soul") */
const SOUL_WISP = ["#8dffb0", "#b78cff", "#63e8d8", "#d8ff8f", "#e6fff2"];
const fxColor = new THREE.Color();
/* 🩸 purpose-built looks per Fx.kind (engine.ts FxKind). Particle count scales with Fx.power. */
interface FxLook { pal: string[]; n: number; sp: [number, number]; vy: [number, number]; g: number; life: [number, number]; size: number; drag: number }
const FX_LOOK: Record<string, FxLook> = {
  blood: { pal: ["#6e0a0e", "#9b1218", "#c01c24", "#4f070b"], n: 26, sp: [1.2, 4.2], vy: [1.5, 4.8], g: 16, life: [0.7, 1.3], size: 0.17, drag: 0.97 },
  ichor: { pal: ["#2f4d1c", "#4a7a2a", "#6aa83a", "#1f3512"], n: 22, sp: [1.0, 3.6], vy: [1.2, 4.0], g: 15, life: [0.7, 1.2], size: 0.17, drag: 0.97 },
  spark: { pal: ["#fff3b0", "#ffd24a", "#ff9a2e", "#ff6a1a"], n: 30, sp: [3, 8], vy: [2, 7], g: 14, life: [0.35, 0.8], size: 0.13, drag: 0.985 },
  dust: { pal: ["#f4f8ff", "#dfe9f5", "#c9d8e8", "#e8e4da"], n: 22, sp: [0.8, 2.6], vy: [0.6, 2.2], g: 2.5, life: [0.7, 1.4], size: 0.45, drag: 0.94 },
  coin: { pal: ["#ffd23f", "#ffe680", "#f5a623", "#fff3b0"], n: 20, sp: [0.8, 2.8], vy: [3, 6], g: 12, life: [0.6, 1.1], size: 0.17, drag: 0.98 },
  smoke: { pal: ["#2b2b2e", "#3d3d42", "#55555b", "#6b6b72"], n: 14, sp: [0.2, 1.1], vy: [0.9, 2.2], g: -1.6, life: [1.3, 2.4], size: 0.55, drag: 0.95 },
  debris: { pal: ["#4a4d54", "#8b9097", "#c9ced6", "#9fd3ff", "#2a2c30"], n: 16, sp: [2, 6.5], vy: [2, 6.5], g: 15, life: [0.6, 1.1], size: 0.13, drag: 0.98 },
  leaf: { pal: ["#5aa348", "#2f9e55", "#8ac26a", "#a97b4f"], n: 16, sp: [0.6, 2], vy: [1, 3], g: 3.5, life: [1, 1.8], size: 0.24, drag: 0.96 },
};
const N_SPLAT = 40;
const SPLAT_LIFE = 28;
export function Confetti({ engine }: { engine: GameEngine }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const parts = useMemo(() => Array.from({ length: N_CONF }, () => ({
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, rx: Math.random() * 3, rz: Math.random() * 3,
    g: 12, // gravity: confetti falls (12), soul wisps RISE (negative)
    sz: 0.16, drag: 0.99,
  })), []);
  const splatMesh = useRef<THREE.InstancedMesh>(null!);
  const splats = useMemo(() => Array.from({ length: N_SPLAT }, () => ({ x: 0, y: 0, z: 0, life: 0, r: 0.5, rot: 0, ichor: false })), []);
  const splatI = useRef(0);
  const splatGeo = useMemo(() => { const g = new THREE.CircleGeometry(1, 10); g.rotateX(-Math.PI / 2); return g; }, []);
  const bloodC = useMemo(() => new THREE.Color("#5a0a0e"), []);
  const ichorC = useMemo(() => new THREE.Color("#2a4417"), []);
  const colors = useMemo(() => {
    const palette = FESTIVE.map((c) => new THREE.Color(c));
    return Array.from({ length: N_CONF }, (_, i) => palette[i % palette.length]);
  }, []);

  useLayoutEffectInit(mesh, colors);

  useFrame((_, dt0) => {
    const dt = Math.min(0.05, dt0);
    // drain fx queue — recolor freshly spawned chips to match what was hit
    let recolored = false;
    for (const fx of engine.fxQueue.splice(0)) {
      const look = fx.kind ? FX_LOOK[fx.kind] : undefined;
      if (look) {
        const want = Math.max(4, Math.round(look.n * (0.5 + (fx.power ?? 0.5))));
        let spawned = 0;
        for (let idx = 0; idx < parts.length && spawned < want; idx++) {
          const pt = parts[idx];
          if (pt.life > 0) continue;
          const a = Math.random() * Math.PI * 2, sp = look.sp[0] + Math.random() * (look.sp[1] - look.sp[0]);
          pt.x = fx.x + (Math.random() - 0.5) * 0.3; pt.y = fx.y; pt.z = fx.z + (Math.random() - 0.5) * 0.3;
          pt.vx = Math.cos(a) * sp; pt.vz = Math.sin(a) * sp;
          pt.vy = look.vy[0] + Math.random() * (look.vy[1] - look.vy[0]);
          pt.g = look.g; pt.drag = look.drag; pt.sz = look.size * (0.6 + Math.random() * 0.8);
          pt.life = look.life[0] + Math.random() * (look.life[1] - look.life[0]);
          if (mesh.current) {
            mesh.current.setColorAt(idx, fxColor.set(look.pal[(Math.random() * look.pal.length) | 0]));
            recolored = true;
          }
          spawned++;
        }
        // 🩸 blood and ichor leave a stain on the ground that lingers
        if (fx.kind === "blood" || fx.kind === "ichor") {
          const n = 1 + ((Math.random() * 2) | 0);
          for (let k = 0; k < n; k++) {
            const sp2 = splats[splatI.current++ % N_SPLAT];
            const a2 = Math.random() * Math.PI * 2, d2 = Math.random() * 1.1;
            sp2.x = fx.x + Math.cos(a2) * d2; sp2.z = fx.z + Math.sin(a2) * d2;
            sp2.y = groundAt(engine, sp2.x, sp2.z) + 0.035;
            sp2.r = 0.25 + Math.random() * 0.4 + (fx.power ?? 0.5) * 0.25;
            sp2.rot = Math.random() * 6.28; sp2.life = SPLAT_LIFE; sp2.ichor = fx.kind === "ichor";
          }
        }
        continue;
      }
      const soul = fx.type === "soul"; // 🌫 a beast of the night fell — its soul lifts
      const pal = soul
        ? SOUL_WISP
        : fx.hue <= 0.15 ? WOOD_CHIPS : fx.hue >= 0.59 && fx.hue <= 0.68 ? STONE_CHIPS : null;
      const want = soul ? 34 : 70;
      let spawned = 0;
      for (let idx = 0; idx < parts.length && spawned < want; idx++) {
        const pt = parts[idx];
        if (pt.life > 0) continue;
        const a = Math.random() * Math.PI * 2, sp = soul ? 0.7 + Math.random() * 1.6 : 2 + Math.random() * 4;
        pt.x = fx.x; pt.y = fx.y; pt.z = fx.z;
        pt.vx = Math.cos(a) * sp; pt.vz = Math.sin(a) * sp;
        pt.vy = soul ? 1.5 + Math.random() * 2.1 : 4 + Math.random() * 5; // souls drift UP
        pt.g = soul ? -1.3 : 12;
        pt.drag = 0.99; pt.sz = soul ? 0.12 : 0.16;
        pt.life = soul ? 1.7 + Math.random() * 1.0 : 1.4 + Math.random() * 0.8;
        if (pal && mesh.current) {
          mesh.current.setColorAt(idx, fxColor.set(pal[(Math.random() * pal.length) | 0]));
          recolored = true;
        }
        spawned++;
      }
    }
    if (recolored && mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    let any = false;
    for (let i = 0; i < N_CONF; i++) {
      const pt = parts[i];
      if (pt.life <= 0) continue;
      any = true;
      pt.life -= dt;
      pt.vy -= pt.g * dt; // confetti tumbles down · soul wisps float up
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt;
      pt.vx *= pt.drag; pt.vz *= pt.drag;
      const s = pt.life > 0 ? pt.sz * Math.min(1, pt.life * 3) : 0;
      // 🩸 a droplet that reaches the ground stops there instead of sinking through
      if (pt.y <= 0.06 && pt.g > 8) { pt.vx = 0; pt.vz = 0; pt.vy = 0; pt.life -= dt * 2; }
      tmpM.position.set(pt.x, Math.max(0.05, pt.y), pt.z);
      tmpM.rotation.set(pt.rx + pt.life * 8, 0, pt.rz + pt.life * 6);
      tmpM.scale.set(s, s * 1.8, s * 0.4);
      tmpM.updateMatrix();
      mesh.current.setMatrixAt(i, tmpM.matrix);
    }
    if (any) mesh.current.instanceMatrix.needsUpdate = true;
    // 🩸 ground stains: grow in fast, hold, then shrink away over the last seconds
    if (splatMesh.current) {
      if (splatMesh.current.userData.dirty === undefined) splatMesh.current.userData.dirty = true; // first frame: overwrite the identity matrices
      let sAny = false;
      for (let i = 0; i < N_SPLAT; i++) {
        const sp = splats[i];
        if (sp.life > 0) sp.life -= dt;
        const t = sp.life > 0 ? sp.life : 0;
        const grow = Math.min(1, (SPLAT_LIFE - t) * 4), fade = Math.min(1, t / 6);
        const r = sp.r * grow * fade;
        if (r > 0.001) sAny = true;
        tmpM.position.set(sp.x, sp.y, sp.z);
        tmpM.rotation.set(0, sp.rot, 0);
        tmpM.scale.set(r, 1, r * 0.75);
        tmpM.updateMatrix();
        splatMesh.current.setMatrixAt(i, tmpM.matrix);
        splatMesh.current.setColorAt(i, sp.ichor ? ichorC : bloodC);
      }
      if (sAny || splatMesh.current.userData.dirty) {
        splatMesh.current.instanceMatrix.needsUpdate = true;
        if (splatMesh.current.instanceColor) splatMesh.current.instanceColor.needsUpdate = true;
        splatMesh.current.userData.dirty = sAny;
      }
    }
  });

  return (
    <>
      <instancedMesh ref={mesh} args={[undefined, undefined, N_CONF]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={splatMesh} args={[splatGeo, undefined, N_SPLAT]} frustumCulled={false} renderOrder={2}>
        <meshBasicMaterial transparent opacity={0.8} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </instancedMesh>
    </>
  );
}

const tmpM = new THREE.Object3D();
function useLayoutEffectInit(mesh: React.RefObject<THREE.InstancedMesh | null>, colors: THREE.Color[]) {
  useEffect(() => {
    if (!mesh.current) return;
    mesh.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    colors.forEach((c, i) => mesh.current!.setColorAt(i, c));
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < N_CONF; i++) mesh.current.setMatrixAt(i, zero);
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [mesh, colors]);
}

/* ------------------------------------------------------------------ */
/* 👥 7Nights — the crew: 7 fellow survivors (+ corpses + the beast)   */
/* ------------------------------------------------------------------ */
const CREW_ZOMBIE_LOOK: Appearance = {
  fac: "protester", outfit: "", skin: "#8fbf6f", shirt: "#7a8a5a", pants: "#4a5240",
  shoe: "#3a3a2a", hair: "#3a4a2a", hairStyle: "bowl", cap: false, capColor: "#3a4a2a",
  glasses: false, age: "young", girl: false,
};

export function CrewRig({ engine }: { engine: GameEngine }) {
  const views = useMemo(() => {
    return engine.crew.map((c) => {
      // 🚓 police seats render in full uniform (cap, badge, squad colors) —
      // the identity shirt stays, so the color-clue mystery still works
      const mesh = buildCharacter(c.look, { police: c.look.fac === "police" });
      const tag = nameTag(c.name, hexToTagBg(c.color));
      tag.position.y = 2.95;
      mesh.add(tag);
      // blood pool under a corpse
      const blood = new THREE.Mesh(
        new THREE.CircleGeometry(0.85, 18),
        new THREE.MeshBasicMaterial({ color: "#5c1212", transparent: true, opacity: 0.75, depthWrite: false }),
      );
      blood.rotation.x = -Math.PI / 2;
      blood.position.y = 0.04;
      blood.visible = false;
      return { mesh, blood, tag };
    });
  }, [engine]);
  // 🪂 parafoils of bots under canopy: built lazily, one per bot that is actually seen
  const canopies = useMemo(() => ({ root: new THREE.Group(), map: new Map<number, THREE.Group>(), last: performance.now() }), [engine]);

  useFrame((s) => {
    const t = engine.elapsed;
    const cam = s.camera.position;
    // 🌙 names hide at dusk & night — identify by CLOTH COLOR, not tags
    const namesHidden = engine.phase === "dusk" || engine.phase === "night";
    const nowMs = performance.now();
    const dtc = Math.min(0.05, Math.max(0.001, (nowMs - canopies.last) / 1000));
    canopies.last = nowMs;
    engine.crew.forEach((c, i) => {
      const v = views[i];
      if (!v) return;
      const dr = c.alive ? c.drop : undefined; // 🪂 still riding the ship / skydiving
      const dx = (dr ? dr.x : c.alive ? c.x : c.deathX) - cam.x;
      const dz = (dr ? dr.z : c.alive ? c.z : c.deathZ) - cam.z;
      const d2 = dx * dx + dz * dz;
      const near = d2 < CULL_SQ;
      // 🧟 a TURNED contestant at night is walking the dirt as their zombie —
      // the human body sinks away; dawn (or death) brings it back
      const turned = c.alive && c.zombieTonight && engine.phase === "night";
      // 🩸 the blood pool blooms as the body lands, then fades as the ground reclaims it
      const dTb = c.alive ? 0 : (c.deathT ?? CORPSE_LIE_S + CORPSE_SINK_S);
      const bodyGone = dTb > CORPSE_LIE_S + CORPSE_SINK_S;
      v.blood.visible = near && !c.alive && !bodyGone && dTb > 0.35;
      if (v.blood.visible) {
        v.blood.position.set(c.deathX, groundAt(engine, c.deathX, c.deathZ) + 0.04, c.deathZ);
        (v.blood.material as THREE.MeshBasicMaterial).opacity =
          0.75 * Math.min(1, (dTb - 0.35) / 0.6) * (1 - Math.max(0, (dTb - CORPSE_LIE_S) / CORPSE_SINK_S));
      }
      // 🚗 behind the wheel — the car body IS their body now
      if (dr) {
        // 🪂 aboard the ship the body is hidden (the ship is what you see); then a belly-to-earth dive, then the canopy
        if (dr.ph === "ship" || !near) { v.mesh.visible = false; if (v.tag) v.tag.visible = false; return; }
        v.mesh.visible = true;
        v.mesh.position.set(dr.x, dr.y, dr.z);
        let df = dr.face - v.mesh.rotation.y;
        df = Math.atan2(Math.sin(df), Math.cos(df));
        v.mesh.rotation.y += df * 0.2;
        v.mesh.rotation.x = 0; v.mesh.rotation.z = 0;
        const hs = Math.hypot(dr.vx, dr.vz);
        poseCharacter(v.mesh, 0, t, {
          phase: c.phase,
          skydive: dr.ph === "fall" ? { fw: Math.min(1, hs / BOT_FALL_DRIFT), bk: 0 } : undefined,
          chute: dr.ph === "chute" ? { bk: 0 } : undefined,
        });
        if (v.tag) v.tag.visible = false;
        let cg = canopies.map.get(i);
        if (dr.ph === "chute") {
          if (!cg) { cg = makeParafoil(); canopies.map.set(i, cg); canopies.root.add(cg); }
          poseParafoil(cg, true, dr.x, dr.y, dr.z, dr.face, t, dtc);
          cg.userData.seen = nowMs;
        }
        return;
      }
      if (!near || turned || (c.alive && c.drive)) {
        v.mesh.visible = false;
        return;
      }
      v.mesh.visible = true;
      if (c.alive) {
        // 🚗 KNOCKED FLAT — floored by a car / mercy blow: fall → lie → push up
        if ((c.downT ?? 0) > 0 || (c.getupT ?? 0) > 0) {
          const lying = (c.downT ?? 0) > 0;
          const el = lying ? PED_DOWN_S - (c.downT ?? 0) : PED_DOWN_S;
          const f = Math.min(1, el / 0.5);
          const ez = f * f * (3 - 2 * f);
          v.mesh.position.set(c.x, groundAt(engine, c.x, c.z) + 0.36 * ez, c.z);
          v.mesh.rotation.x = lying ? -ez * Math.PI / 2.1 : -(c.getupT ?? 0) * Math.PI / 2.1;
          v.mesh.rotation.z = 0;
          poseCharacter(v.mesh, 0, t, {
            phase: c.phase,
            death: lying ? ez : 0,
            getup: lying ? 0 : (c.getupT ?? 0),
          });
          if (v.tag) v.tag.visible = d2 < DETAIL_SQ && !namesHidden;
          return;
        }
        v.mesh.position.set(c.x, groundAt(engine, c.x, c.z), c.z);
        let dd = c.face - v.mesh.rotation.y;
        dd = Math.atan2(Math.sin(dd), Math.cos(dd));
        v.mesh.rotation.y += dd * 0.15;
        v.mesh.rotation.x = 0;
        v.mesh.rotation.z = 0;
        const speed = Math.hypot(c.vx, c.vz);
        poseCharacter(v.mesh, speed, t, {
          phase: c.phase,
          swing: (c.attackT ?? 0) > 0 ? 1 - (c.attackT ?? 0) / 0.5 : 0, // 🥊 punch overlay
        });
        const close = d2 < DETAIL_SQ;
        const rig = v.mesh.userData.rig as { lids: THREE.Object3D[]; brows: THREE.Object3D[] } | undefined;
        if (rig) {
          for (const l of rig.lids) l.visible = close;
          for (const b of rig.brows) b.visible = close;
        }
        if (v.tag) v.tag.visible = close && !namesHidden;
      } else {
        // 🎬 the corpse choreography — the body FOLDS to the dirt (smoothstep
        // fall), rests so the clue can be inspected, then sinks away and the
        // world forgets it. No more eternal body piles.
        const gone = dTb > CORPSE_LIE_S + CORPSE_SINK_S;
        v.mesh.visible = !gone;
        if (!gone) {
          const fall = Math.min(1, dTb / FALL_S);
          const ez = fall * fall * (3 - 2 * fall);
          const sinkD = Math.max(0, dTb - CORPSE_LIE_S) / CORPSE_SINK_S;
          v.mesh.position.set(c.deathX, groundAt(engine, c.deathX, c.deathZ) + 0.34 * ez - 2.0 * sinkD, c.deathZ);
          v.mesh.rotation.y = c.face;
          v.mesh.rotation.x = -ez * Math.PI / 2.1;
          v.mesh.rotation.z = 0;
          // 🧍 rigged corpse — keep the mixer ticking and play the death
          // collapse on the bones (loose limbs while the root tips over).
          // Cartoon corpses keep their frozen mid-stride fall — no change.
          if (v.mesh.userData.glb) poseCharacter(v.mesh, 0, t, { phase: c.phase, death: ez });
          const rig = v.mesh.userData.rig as { lids: THREE.Object3D[]; brows: THREE.Object3D[] } | undefined;
          if (rig) {
            for (const l of rig.lids) l.visible = false;
            for (const b of rig.brows) b.visible = false;
          }
          if (v.tag) v.tag.visible = d2 < DETAIL_SQ && !namesHidden && sinkD <= 0;
        }
      }
    });
    // canopies of bots that landed, died or left view this frame fold away
    for (const g of canopies.map.values()) if (g.visible && g.userData.seen !== nowMs) poseParafoil(g, false, 0, 0, 0, 0, t, dtc);
  });
  return (
    <>
      <primitive object={canopies.root} />
      {views.flatMap((v, i) => [
        <primitive object={v.mesh} key={`c${i}`} />,
        <primitive object={v.blood} key={`cl${i}`} visible={false} />,
      ])}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 💰 7Nights — dropped loot: purses of the fallen & zombie hoards      */
/* ------------------------------------------------------------------ */
const MAX_LOOT_POOLS = 24; // plenty — drops are rare and collected fast

export function LootView({ engine }: { engine: GameEngine }) {
  // a fixed pool of pile groups, recycled as loot drops & gets collected
  const piles = useMemo(() => Array.from({ length: MAX_LOOT_POOLS }, () => {
    const g = new THREE.Group();
    const em = emojiSprite("💰", 0.62);
    em.position.y = 0.85;
    g.add(em);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: "#ffd447", transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(1.5);
    glow.position.y = 0.6;
    g.add(glow);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.045, 6, 24),
      new THREE.MeshBasicMaterial({ color: "#ffd447", transparent: true, opacity: 0.8 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    g.add(ring);
    g.visible = false;
    return g;
  }), []);

  useFrame((s) => {
    const t = engine.elapsed;
    const cam = s.camera.position;
    for (let i = 0; i < MAX_LOOT_POOLS; i++) {
      const g = piles[i];
      const live = i < engine.loot.length ? engine.loot[i] : null;
      if (!live) { g.visible = false; continue; }
      const dx = live.x - cam.x, dz = live.z - cam.z;
      g.visible = dx * dx + dz * dz < CULL_SQ;
      if (!g.visible) continue;
      g.position.set(live.x, groundAt(engine, live.x, live.z), live.z);
      const em = g.children[0];
      em.position.y = 0.85 + Math.sin(t * 2.6 + live.bob) * 0.12;
      em.rotation.y = t * 1.4 + live.bob;
      (g.children[1] as THREE.Sprite).position.y = em.position.y - 0.15;
    }
  });
  return <>{piles.map((g, i) => <primitive object={g} key={i} />)}</>;
}

function hexToTagBg(hex: string): string {
  // opaque dark background tinted with the crew color so tags read at a glance
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${Math.round(r * 0.5)},${Math.round(g * 0.5)},${Math.round(b * 0.5)},0.92)`;
}
/* ------------------------------------------------------------------ */
/* 🪓 7Nights — tool pickups lying around the world                    */
/* ------------------------------------------------------------------ */
const TOOL_EMOJI: Record<string, string> = { axe: "🪓", sword: "🗡️", hammer: "🔨", builder: "🔧" };

export function ToolDrops({ engine }: { engine: GameEngine }) {
  const views = useMemo(() => {
    return engine.toolEnts.map((te) => {
      const g = new THREE.Group();
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture(), color: "#ffd166", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      glow.scale.setScalar(2.6);
      g.add(glow);
      const em = emojiSprite(TOOL_EMOJI[te.kind] ?? "🔧", 0.9);
      g.add(em);
      // 🔦 a gold column over every weapon & tool: swords and axes were only ~1u emoji sprites lost in the fog
      const beacon = makeBeacon("#ffd166", 16, 0.2, 0.55);
      beacon.position.y = -0.9; // the group floats 0.9u above the ground; the column starts at the ground
      g.add(beacon);
      g.visible = false;
      return { g, glow, em, beacon };
    });
  }, [engine]);
  useFrame((s) => {
    const t = engine.elapsed;
    engine.toolEnts.forEach((te, i) => {
      const v = views[i];
      if (!v) return;
      v.g.visible = te.active;
      if (!te.active) return;
      v.g.position.set(te.x, groundAt(engine, te.x, te.z) + 0.9 + Math.sin(t * 2.4 + i) * 0.16, te.z);
      v.g.rotation.y = 0; // sprites always face the camera
      // far away the emoji grows so it stays readable; the column fades out beyond ~260u
      const dist = Math.hypot(s.camera.position.x - te.x, s.camera.position.z - te.z);
      const sc = Math.min(3.2, Math.max(1, dist / 40));
      v.em.scale.setScalar(0.9 * sc); v.glow.scale.setScalar(2.6 * sc);
      v.beacon.visible = dist < 260 && dist > 4;
      beaconMat(v.beacon).uniforms.uTime.value = t + i;
    });
  });
  return <>{views.map((v, i) => <primitive object={v.g} key={i} />)}</>;
}

/* ------------------------------------------------------------------ */
/* 🛡️🔥 7Nights — player-built barricades & campfires                  */
/* ------------------------------------------------------------------ */
const MAX_BUILDS = 24;

export function BuildsView({ engine }: { engine: GameEngine }) {
  const slots = useMemo(() => {
    const out: THREE.Group[] = [];
    for (let i = 0; i < MAX_BUILDS; i++) {
      const g = new THREE.Group();
      // barricade — three sharpened logs
      const wood = new THREE.MeshBasicMaterial({ color: "#8a5a2b" });
      const woodDark = new THREE.MeshBasicMaterial({ color: "#5e3c1a" });
      for (let k = 0; k < 3; k++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.7 + (k === 1 ? 0.35 : 0), 6), k === 1 ? woodDark : wood);
        log.position.set((k - 1) * 0.55, 0.85, (k % 2) * 0.14);
        log.rotation.z = (k - 1) * 0.1;
        g.add(log);
      }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.3), woodDark);
      bar.position.y = 0.55;
      g.add(bar);
      // campfire — stone ring, logs, flame sprite + light
      const stone = new THREE.MeshBasicMaterial({ color: "#8d8d95" });
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16), stone);
        s.position.set(Math.cos(a) * 0.55, 0.12, Math.sin(a) * 0.55);
        g.add(s);
      }
      const flame = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture(), color: "#ff8a2a", transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      flame.position.y = 0.7;
      flame.scale.setScalar(1.5);
      flame.name = "flame";
      g.add(flame);
      const light = new THREE.PointLight(0xff9040, 0, 14, 1.6);
      light.position.y = 1.1;
      light.name = "flameLight";
      g.add(light);
      g.visible = false;
      out.push(g);
    }
    return out;
  }, []);
  useFrame((s, dt) => {
    const night = nightFactor(engine.clock);
    for (let i = 0; i < MAX_BUILDS; i++) {
      const g = slots[i];
      const b = engine.builds[i];
      if (!g) continue;
      if (!b) { if (g.visible) g.visible = false; continue; }
      g.visible = true;
      g.position.set(b.x, groundAt(engine, b.x, b.z), b.z);
      if (b.kind === "barricade") {
        g.rotation.y = b.rot;
        g.children.forEach((ch) => { if (ch.name === "flame" || ch.name === "flameLight") (ch as THREE.Object3D).visible = false; });
        // chewed-down barricades sink
        const hurt = Math.max(0, Math.min(1, b.hp / 100));
        g.scale.y = 0.35 + 0.65 * hurt;
      } else {
        g.rotation.y = 0;
        g.scale.y = 1;
        const flame = g.getObjectByName("flame") as THREE.Sprite | undefined;
        const light = g.getObjectByName("flameLight") as THREE.PointLight | undefined;
        const t = engine.elapsed;
        if (flame) {
          flame.visible = true;
          flame.scale.setScalar(1.3 + Math.sin(t * 9 + i) * 0.22);
        }
        if (light) {
          light.visible = true;
          light.intensity = 14 + Math.sin(t * 11 + i * 2) * 3;
        }
      }
    }
    void dt;
  });
  return <>{slots.map((g, i) => <primitive object={g} key={i} />)}</>;
}

/* ------------------------------------------------------------------ */
/* 🪨 7Nights — boulders (smashable) & 🌳 stumps (felled trees)        */
/* ------------------------------------------------------------------ */
export function RocksView({ engine }: { engine: GameEngine }) {
  // 🗺️ season arenas dress their boulders in SeasonWorldView's own instanced
  // pool (grounded on the season terrain) — this town renderer would double-
  // draw every rock at the wrong height there
  const seasonal = engine.M.seasonal;
  const meshes = useMemo(() => {
    if (seasonal) return [];
    return engine.world.rocks.map((rk, i) => {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.05 * rk.s, 0),
        new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? "#8d8d95" : i % 3 === 1 ? "#7d7d86" : "#97948c" }),
      );
      m.position.set(rk.x, terrainHeight(rk.x, rk.z) + 0.5 * rk.s, rk.z);
      m.rotation.set(i * 0.7, i * 1.3, i * 0.4);
      m.scale.y = 0.72;
      return m;
    });
  }, [engine, seasonal]);
  // pristine transforms — the jiggle & crumble passes restore from these
  const base = useMemo(
    () => meshes.map((m) => ({ px: m.position.x, py: m.position.y, pz: m.position.z, rx: m.rotation.x, ry: m.rotation.y, rz: m.rotation.z })),
    [meshes],
  );
  const jigVer = useRef(-1);
  const jiggles = useRef(new Map<number, number>());  // rock idx → jiggle end (clock s)
  const crumbles = useRef(new Map<number, number>()); // rock idx → crumble start (clock s)
  const brkVer = useRef(-1);
  useFrame((s) => {
    const now = engine.elapsed;
    if (meshes.length === 0) return; // 🗺️ season arenas — SeasonRocks owns the boulders
    // 🔨 hammer blow — the struck boulder RINGS: a quick rocking jiggle
    if (engine.rockVersion !== jigVer.current) {
      jigVer.current = engine.rockVersion;
      if (engine.lastRock >= 0 && meshes[engine.lastRock] && !engine.brokenRocks.has(engine.lastRock)) {
        jiggles.current.set(engine.lastRock, now + 0.34);
      }
    }
    // version bump → sync broken/intact state (new crumbles + reset restores)
    if (engine.fellVersion !== brkVer.current) {
      brkVer.current = engine.fellVersion;
      for (let i = 0; i < meshes.length; i++) {
        if (engine.brokenRocks.has(i)) {
          if (meshes[i].visible && !crumbles.current.has(i)) crumbles.current.set(i, now);
        } else {
          crumbles.current.delete(i);
          jiggles.current.delete(i);
          const b = base[i];
          meshes[i].visible = true;
          meshes[i].position.set(b.px, b.py, b.pz);
          meshes[i].rotation.set(b.rx, b.ry, b.rz);
          meshes[i].scale.set(1, 0.72, 1);
        }
      }
    }
    for (const [i, end] of jiggles.current) {
      if (!meshes[i] || engine.brokenRocks.has(i)) { jiggles.current.delete(i); continue; }
      if (now >= end) {
        jiggles.current.delete(i);
        const b = base[i];
        meshes[i].rotation.set(b.rx, b.ry, b.rz);
        meshes[i].scale.set(1, 0.72, 1);
        continue;
      }
      const k = (end - now) / 0.34;                        // 1 → 0, damped
      const sh = Math.sin(now * 57) * 0.06 * k;
      const b = base[i];
      meshes[i].rotation.set(b.rx + sh, b.ry + sh * 0.55, b.rz - sh * 0.8);
      const sq = 1 + Math.sin(now * 44) * 0.05 * k;        // squash-and-stretch ring
      meshes[i].scale.set(1 / sq, 0.72 * sq, 1 / sq);
    }
    for (const [i, t0] of crumbles.current) {
      if (!meshes[i]) { crumbles.current.delete(i); continue; }
      const k = (now - t0) / ROCK_BREAK_S;
      if (k >= 1) {
        crumbles.current.delete(i);
        meshes[i].visible = false;
        continue;
      }
      const e = k * k;                                     // accelerating collapse
      const sc = Math.max(0.001, 1 - e);
      const b = base[i];
      meshes[i].visible = true;
      meshes[i].scale.set(sc, 0.72 * sc * sc, sc);
      meshes[i].position.y = b.py - e * 0.45;              // sinks into rubble
      meshes[i].rotation.y = b.ry + e * 1.3;               // rolls as it goes
    }
  });
  return <>{meshes.map((m, i) => <primitive object={m} key={i} />)}</>;
}

const MAX_STUMPS = 120;

export function Stumps({ engine }: { engine: GameEngine }) {
  const pool = useMemo(() => {
    const out: THREE.Mesh[] = [];
    const mat = new THREE.MeshBasicMaterial({ color: "#a97b4f" });
    const top = new THREE.MeshBasicMaterial({ color: "#c79a6b" });
    for (let i = 0; i < MAX_STUMPS; i++) {
      const g = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.6, 8), mat);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 8), top);
      cap.position.y = 0.32;
      g.add(cap);
      g.visible = false;
      out.push(g);
    }
    return out;
  }, []);
  const ver = useRef(-1);
  const slotTree = useRef<number[]>([]); // pool slot → tree idx (for the fall check)
  useFrame(() => {
    if (ver.current !== engine.fellVersion) {
      ver.current = engine.fellVersion;
      slotTree.current = [];
      let k = 0;
      for (const i of engine.felled) {
        if (k >= MAX_STUMPS) break;
        const t = engine.world.trees[i];
        const g = pool[k];
        g.visible = true;
        g.position.set(t.x, groundAt(engine, t.x, t.z) + 0.3, t.z);
        g.scale.setScalar(t.s * 0.9);
        slotTree.current[k] = i;
        k++;
      }
      for (; k < MAX_STUMPS; k++) if (pool[k].visible) pool[k].visible = false;
    }
    // 🌳 TIMBER — a stump stays hidden while its tree is still mid-tumble;
    // it pops in only once the falling trunk has settled (or sunk away)
    for (let k = 0; k < slotTree.current.length; k++) {
      const g = pool[k];
      const ft = engine.fellTimes.get(slotTree.current[k]);
      if (ft === undefined) continue;
      if (engine.elapsed - ft < TREE_FALL_S + 0.06) {
        if (g.visible) g.visible = false; // mid-fall — keep the ground clear
      } else if (!g.visible) {
        g.visible = true; // settled — stump pops in
      }
    }
  });
  return <>{pool.map((g, i) => <primitive object={g} key={i} />)}</>;
}

/* ------------------------------------------------------------------ */
/* 🌐 multiplayer — the OTHER real souls, streamed over the wire        */
/* ------------------------------------------------------------------ */
export function RemotesView({ engine }: { engine: GameEngine }) {
  // rigs are rebuilt whenever the roster's slot signature changes (someone joined/left)
  const [slotKey, setSlotKey] = useState("");
  const slots = engine.remotes.map((r) => r.slot).join(",");
  if (slots !== slotKey) setSlotKey(slots); // React-sanctioned render-phase derived state
  const nightNo = engine.nightNo; // 🧟 beast skins re-deal each night with the rigs
  const rigs = useMemo(
    () => engine.remotes.map((r, i) => ({ slot: r.slot, ...buildRemoteRig(r.look, r.name, i, nightNo) })),
    // engine.remotes is mutated in place; slotKey is the real identity of the roster
    [slotKey, engine.remotes, nightNo],
  );

  // 🎬 renderer-side fall clocks for remote corpses (slot → seconds since death)
  const deadT = useRef(new Map<number, number>());
  // 🪂 per-remote sky tracker: smoothed fall speed -> freefall dive vs. canopy glide (the wire carries no phase)
  const remAir = useRef(new Map<number, { y: number; t: number; vy: number; st: "fall" | "chute" | null }>());

  useFrame((s, dt0) => {
    const t = engine.elapsed;
    const cam = s.camera.position;
    const dt = Math.min(0.05, dt0);
    // 🌙 names hide at dusk & night — badges are a DAYLIGHT thing: nobody may
    // know who killed who in the dark (real souls included, bots' rule for all)
    const namesHidden = engine.phase === "dusk" || engine.phase === "night";
    engine.remotes.forEach((r) => {
      const v = rigs.find((x) => x.slot === r.slot);
      if (!v) return;
      const beast = r.beast && r.alive;
      const body = beast ? v.beast : v.mesh;
      const idle = beast ? v.mesh : v.beast;
      if (idle.visible) idle.visible = false;
      const dx = r.x - cam.x, dz = r.z - cam.z;
      const d2 = dx * dx + dz * dz;
      if (!r.alive) {
        // 🎬 their light went out — the body folds to the dirt, then the ground
        // takes it (same choreography as the bots; timer runs renderer-side)
        const dT = (deadT.current.get(r.slot) ?? 0) + dt;
        deadT.current.set(r.slot, dT);
        const gone = dT > 2 + CORPSE_SINK_S;
        body.visible = !gone && d2 < CULL_SQ;
        if (body.visible) {
          const fall = Math.min(1, dT / 0.6);
          const ez = fall * fall * (3 - 2 * fall);
          const sinkD = Math.max(0, dT - 2) / CORPSE_SINK_S;
          body.position.set(r.x, r.y * (1 - sinkD) + 0.34 * ez - 2.0 * sinkD, r.z);
          body.rotation.set(-ez * Math.PI / 2.1, r.face, 0);
        }
        if (v.tag) v.tag.visible = false;
        if (v.btag) v.btag.visible = false;
        return;
      }
      deadT.current.delete(r.slot); // back among the living — reset their fall clock
      // ✈️ still aboard the dropship — no rider body floats over the plane;
      // the SHIP is what you see (their stream holds y ≈ cruise altitude until
      // they bail, then they pop out mid-air in freefall)
      if (r.y >= Math.max(DROP_ALT, engine.M.dropAlt) - 3) {
        body.visible = false;
        if (v.tag) v.tag.visible = false;
        if (v.btag) v.btag.visible = false;
        if (v.ptag) v.ptag.visible = false;
        return;
      }
      // 🚗 they're inside a car (driving it or riding shotgun) — the body GLUES
      // to the exact vehicle's seat on the open-top styles (van / bus / jeep /
      // convertible — sealed roofs keep the classic hidden body). The state
      // packet carries the car index, so a driver AND their passenger ride the
      // SAME car visible on every screen — nobody in a shared car vanishes
      // from the other player's world any more.
      if ((r.drive || r.ride) && r.alive) {
        const car = r.carCi !== undefined ? engine.world.cars[r.carCi] : undefined;
        const seat = car ? DRIVE_SEAT[car.t % DRIVE_SEAT.length] : null;
        if (car && seat) {
          const px = r.drive ? seat.x : -seat.x; // the passenger sits opposite the driver
          const sin = Math.sin(car.rot), cos = Math.cos(car.rot);
          body.visible = true;
          body.position.set(car.x + sin * seat.z + cos * px, seat.y, car.z + cos * seat.z - sin * px);
          body.rotation.set(0, car.rot, 0);
          if (body.scale.x !== 1) body.scale.setScalar(1);
          poseCharacter(body, 0, t, { phase: r.slot * 1.7, drive: true, bike: isBikeType(car.t) });
          const closeCar = d2 < DETAIL_SQ;
          if (v.tag) v.tag.visible = closeCar && !namesHidden; // 🌐 real players' names follow the same day-only rule
          if (v.btag) v.btag.visible = false;
          if (v.ptag) v.ptag.visible = false;
        } else {
          if (body.visible) body.visible = false;
          if (v.tag) v.tag.visible = false;
          if (v.btag) v.btag.visible = false;
          if (v.ptag) v.ptag.visible = false;
        }
        return;
      }
      if (d2 > CULL_SQ) {
        body.visible = false;
        return;
      }
      body.visible = true;
      // y follows their stream — the body's sim y is ABSOLUTE on every map
      // (terrain-relative in the hills, 0 on the flat town streets), so the
      // old terrainHeight() add-on double-counted the mountains and buried
      // remotes inside the season maps' rolling ground
      body.position.set(r.x, r.y, r.z);
      let dd = r.face - body.rotation.y;
      dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      body.rotation.y += dd * 0.22;
      body.rotation.x = 0;
      body.rotation.z = 0;
      // 🥊 FLOORED BY A RIVAL — the state packet streams their floored/get-up
      // clock, so the mirrored body plays the SAME fall + push-off choreography
      // as the local body (fall ~0.5 s → lie while downT runs → rise unfolds)
      const dnT = r.downT ?? 0;
      const guT = r.getupT ?? 0;
      let downEz = 0;
      if (dnT > 0) {
        const el = PED_DOWN_S * 0.82 - dnT;
        const f = Math.min(1, Math.max(0, el) / 0.5);
        downEz = f * f * (3 - 2 * f);
      }
      const speed = Math.hypot(r.vx, r.vz);
      // 🪂 a peer in the sky: freefall = belly-to-earth dive, canopy phase = hanging under the parafoil
      const ra = remAir.current.get(r.slot) ?? { y: r.y, t, vy: 0, st: null };
      if (r.y !== ra.y && t > ra.t) { ra.vy = ra.vy * 0.5 + ((r.y - ra.y) / (t - ra.t)) * 0.5; ra.y = r.y; ra.t = t; }
      const agl = r.y - engine.M.terrain(r.x, r.z);
      if (!r.air || agl < 4) ra.st = null;
      else if (agl > engine.M.dropAlt - 25) ra.st = "fall";
      else if (ra.st === "fall") ra.st = ra.vy > -9 ? "chute" : "fall";
      else ra.st = ra.vy < -14 ? "fall" : "chute";
      remAir.current.set(r.slot, ra);
      poseParafoil(v.chute, ra.st === "chute", r.x, r.y, r.z, r.face, t, dt);
      v.chute.userData.seen = t;
      poseCharacter(body, speed, t, {
        phase: r.slot * 1.7,
        airborne: r.air && !ra.st,
        skydive: ra.st === "fall" ? { fw: Math.min(1, speed / 14), bk: 0 } : undefined,
        chute: ra.st === "chute" ? { bk: 0 } : undefined,
        zombie: beast,
        swing: r.attackT > 0 ? 1 - r.attackT / 0.35 : 0,
        getup: guT > 0 ? guT : 0,
        death: downEz, // loose limbs while the root tips over (knockdown reuse)
      });
      if (dnT > 0) {
        // lying flat where the punch sent them
        body.position.set(r.x, r.y * (1 - downEz) + 0.36 * downEz, r.z);
        body.rotation.x = -downEz * Math.PI / 2.05;
      } else if (guT > 0) {
        // the push-off — the root unfolds from flat back to standing
        body.rotation.x = -guT * Math.PI / 2.05;
      }
      if (r.attackT > 0) r.attackT = Math.max(0, r.attackT - 1 / 60);
      const close = d2 < DETAIL_SQ;
      const rig = body.userData.rig as { lids: THREE.Object3D[]; brows: THREE.Object3D[] } | undefined;
      if (rig) {
        for (const l of rig.lids) l.visible = close;
        for (const b of rig.brows) b.visible = close;
      }
      const tag = beast ? v.btag : v.tag;
      const otherTag = beast ? v.tag : v.btag;
      if (otherTag) otherTag.visible = false;
      // ⏸ their personal pause is on — the ⏸ tag outranks the plain name (and the
      // beast hunt mark): a frozen body must read as AFK, never as a laggy ghost
      if (v.ptag) {
        v.ptag.visible = r.paused ? (close && !namesHidden) : false;
        if (r.paused) tag.visible = false;
      }
      // 🌙 names vanish after sundown — day shows every badge, night strips ALL
      // identities: bots, souls, beasts alike. Nobody knows who killed who.
      if (tag && !r.paused) tag.visible = close && !namesHidden;
    });
    // 🪂 canopies of peers skipped this frame (dead, in a car, culled, left) fold away
    for (const rg of rigs) if (rg.chute.visible && rg.chute.userData.seen !== t) poseParafoil(rg.chute, false, 0, 0, 0, 0, t, dt);
  });

  return (
    <>
      {rigs.flatMap((v, i) => [
        <primitive object={v.mesh} key={`rm${i}`} />,
        <primitive object={v.beast} key={`rmb${i}`} visible={false} />,
        <primitive object={v.chute} key={`rmc${i}`} />,
      ])}
    </>
  );
}

/** One remote soul's rig: their look + name tag + possessed variant + a live ring.
 *  👤 the look is normalized over the full default appearance FIRST — a peer
 *  can send a partial/legacy look, and one undefined field used to detonate
 *  buildCharacter mid-render, white-screening the whole app for everyone who
 *  rendered the roster. Never trust the wire. */
function buildRemoteRig(rawLook: Appearance, name: string, colorIdx: number, nightNo: number) {
  const look = normalizeAppearance(rawLook);
  const mesh = buildCharacter(look);
  const tag = nameTag(name, hexToTagBg(SLOT_TAG_COLORS[colorIdx % SLOT_TAG_COLORS.length]));
  tag.position.y = 2.95;
  mesh.add(tag);
  // ⏸ the paused/AFK tag — swapped in while their personal pause streams hot
  const ptag = nameTag(`⏸ ${name}`, "rgba(46,46,74,0.9)");
  ptag.position.y = 2.95;
  ptag.visible = false;
  mesh.add(ptag);
  // possessed body — swapped in while their beast flag is up; the spirit
  // dresses them in a random Grimlight denizen (seeded per soul, identical
  // on every client that renders the same roster)
  const beast = buildCharacter({ ...CREW_ZOMBIE_LOOK, girl: look.girl }, { zombie: true });
  attachGlbBody(beast, grimlightPick(101 + colorIdx * 37 + nightNo * 53), { zombieSeed: colorIdx + 1, tintMix: 0.22 });
  const btag = nameTag(`${name}?!`, "rgba(120,10,10,0.9)");
  btag.position.y = 2.95;
  beast.add(btag);
  beast.visible = false;
  // a live voice ring so you can tell REAL players from bots at a glance
  const ringMat = new THREE.MeshBasicMaterial({ color: "#67e8f9", transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.66, 26), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  mesh.add(ring);
  beast.add(ring.clone());
  return { mesh, beast, tag, btag, ptag, chute: makeParafoil() };
}

const SLOT_TAG_COLORS = ["#f472b6", "#fbbf24", "#4ade80", "#2dd4bf", "#f87171", "#c084fc", "#fb923c", "#a3e635"];

/* ------------------------------------------------------------------ */
/* 🧱 THE WALL — the PUBG-style shrinking safe zone. A shimmering       */
/* transparent cylinder that slams down one ring tighter after every    */
/* night; stand beyond it and your life drains away. Teal when you're   */
/* safe, hot red when YOU are caught outside.                           */
/* ------------------------------------------------------------------ */
const ZONE_SAFE = "#3d8bff"; // the blue wall (PUBG blue)
const ZONE_BURN = "#ff5a4d";
const ZONE_MOVE = "#8cc4ff"; // brighter, flickering blue while the wall is sweeping
const ZONE_WHITE = "#ffffff"; // 📍 the NEXT safe circle

export function ZoneWall({ engine }: { engine: GameEngine }) {
  const group = useRef<THREE.Group>(null);
  const wall = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const top = useRef<THREE.Mesh>(null);
  const whiteGroup = useRef<THREE.Group>(null);
  const whiteRing = useRef<THREE.Mesh>(null);
  const whiteWall = useRef<THREE.Mesh>(null);
  const whiteMat = useRef<THREE.MeshBasicMaterial>(null);
  const whiteWallMat = useRef<THREE.MeshBasicMaterial>(null);
  const wallMat = useRef<THREE.MeshBasicMaterial>(null);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const topMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const sweeping = engine.zoneShrinking();
    const t = engine.elapsed;
    /* 🧱 the BLUE wall: the danger edge as it is right now. It STAYS after an early solo win (the safe circle keeps
     * shrinking every dawn through night 7). Before the first dawn the whole map is free, so there is no wall yet. */
    const wallOn = engine.zoneLevel > 0;
    g.visible = wallOn;
    if (wallOn) {
      const zc = engine.zoneCircle();
      g.position.set(zc.x, 0, zc.z); // the circle's centre is offset: the wall moves with it as it sweeps
      wall.current?.scale.set(zc.r, 1, zc.r);
      ring.current?.scale.set(zc.r, zc.r, 1);
      top.current?.scale.set(zc.r, zc.r, 1);
      // the player's own stance decides the mood: blue vs. burning red
      const outside = Math.hypot(engine.player.x - zc.x, engine.player.z - zc.z) > zc.r;
      const pulse = 0.72 + Math.sin(t * 2.1) * 0.28;
      const col = outside ? ZONE_BURN : sweeping ? ZONE_MOVE : ZONE_SAFE;
      if (wallMat.current) {
        wallMat.current.color.set(col);
        // a moving wall glows brighter and flickers faster — it reads as ACTIVE
        const movePulse = sweeping ? 0.75 + Math.sin(t * 6.5) * 0.25 : 1;
        wallMat.current.opacity = ((outside ? 0.34 : 0.26) * pulse + (outside ? 0.1 : 0)) * (sweeping ? 1.6 * movePulse : 1);
      }
      if (ringMat.current) {
        ringMat.current.color.set(col);
        ringMat.current.opacity = (outside ? 0.95 : 0.75) * (0.8 + Math.sin(t * 2.7) * 0.2);
      }
      if (topMat.current) {
        topMat.current.color.set(col);
        topMat.current.opacity = (outside ? 0.9 : 0.65) * (0.75 + Math.sin(t * 2.4) * 0.25);
      }
    }
    /* 📍 the WHITE circle: the next safe zone (while the wall sweeps: where it is heading). Visible from the very first
     * second so the whole match is a route to plan, like the white circle on a PUBG map. */
    const w = engine.zoneWhite();
    const wg = whiteGroup.current;
    if (wg) {
      wg.visible = !!w && !engine.lost;
      if (wg.visible && w) {
        wg.position.set(w.x, 0, w.z);
        whiteRing.current?.scale.set(w.r, w.r, 1);
        whiteWall.current?.scale.set(w.r, 1, w.r);
        if (whiteMat.current) whiteMat.current.opacity = 0.62 + Math.sin(t * 3.0) * 0.22;
        if (whiteWallMat.current) whiteWallMat.current.opacity = 0.06 + Math.sin(t * 2.2) * 0.02;
      }
    }
  });
  return (
    <>
      <group ref={group} visible={false}>
        {/* the shimmering wall itself — open-ended cylinder, no caps */}
        <mesh ref={wall} position={[0, ZONE_WALL_H / 2, 0]}>
          <cylinderGeometry args={[1, 1, ZONE_WALL_H, 96, 1, true]} />
          <meshBasicMaterial
            ref={wallMat} fog={false} color={ZONE_SAFE} transparent opacity={0.26}
            side={THREE.DoubleSide} depthWrite={false}
          />
        </mesh>
        {/* ground ring — reads the exact boundary at your feet */}
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.22, 0]}>
          <ringGeometry args={[0.985, 1, 96]} />
          <meshBasicMaterial
            ref={ringMat} fog={false} color={ZONE_SAFE} transparent opacity={0.7}
            side={THREE.DoubleSide} depthWrite={false}
          />
        </mesh>
        {/* top edge — the wall reads from across the whole safe zone */}
        <mesh ref={top} rotation={[-Math.PI / 2, 0, 0]} position={[0, ZONE_WALL_H, 0]}>
          <ringGeometry args={[0.988, 1, 96]} />
          <meshBasicMaterial
            ref={topMat} fog={false} color={ZONE_SAFE} transparent opacity={0.6}
            side={THREE.DoubleSide} depthWrite={false}
          />
        </mesh>
      </group>
      {/* 📍 the white circle: a crisp ground line plus a faint curtain so the next safe zone can be spotted across the arena */}
      <group ref={whiteGroup} visible={false}>
        <mesh ref={whiteRing} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
          <ringGeometry args={[0.991, 1, 128]} />
          <meshBasicMaterial
            ref={whiteMat} fog={false} color={ZONE_WHITE} transparent opacity={0.7}
            side={THREE.DoubleSide} depthWrite={false}
          />
        </mesh>
        <mesh ref={whiteWall} position={[0, ZONE_WALL_H * 0.75, 0]}>
          <cylinderGeometry args={[1, 1, ZONE_WALL_H * 1.5, 128, 1, true]} />
          <meshBasicMaterial
            ref={whiteWallMat} fog={false} color={ZONE_WHITE} transparent opacity={0.07}
            side={THREE.DoubleSide} depthWrite={false}
          />
        </mesh>
      </group>
    </>
  );
}

/* ---------------- 🪂 ram-air parafoil ---------------- */
const CHUTE_SPAN = 7.6, CHUTE_CHORD = 2.9, CHUTE_THICK = 0.46, CHUTE_CELLS = 9, CHUTE_ARC = 0.55;
const CHUTE_H = 6.3; // canopy underside height above the feet
function makeParafoil(): THREE.Group {
  const grp = new THREE.Group();
  const R = CHUTE_SPAN / 2 / Math.sin(CHUTE_ARC);
  // u ∈ [-1, 1] across the span → point on the arched span + its outward normal
  const arc = (u: number) => {
    const th = u * CHUTE_ARC;
    return { x: R * Math.sin(th), y: CHUTE_H + R * Math.cos(th) - R, nx: Math.sin(th), ny: Math.cos(th) };
  };
  // airfoil: thickest near 30 % chord, thin trailing edge
  const upper = (k: number) => CHUTE_THICK * (1.62 * Math.sqrt(Math.max(0, k)) * (1 - k) + 0.08 * (1 - k));
  const lower = (k: number) => -CHUTE_THICK * 0.12 * Math.sin(Math.PI * k);
  const CH = 10;
  const teal = new THREE.Color("#0fb5a6"), white = new THREE.Color("#eef3f8"), orange = new THREE.Color("#f97316"), navy = new THREE.Color("#1e293b");
  const pos: number[] = [], col: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], cl: THREE.Color) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) col.push(cl.r, cl.g, cl.b);
  };
  const P = (u: number, k: number, top: boolean, inset = 0, bulge = 1) => {
    const A = arc(u);
    const h = (top ? upper(k) : lower(k)) * (top ? bulge : 1);
    const zz = -CHUTE_CHORD / 2 + k * CHUTE_CHORD; // −z = leading edge (the nose)
    return [A.x + A.nx * h * (1 - inset), A.y + A.ny * h * (1 - inset), zz];
  };
  for (let c = 0; c < CHUTE_CELLS; c++) {
    const u0 = -1 + (2 * c) / CHUTE_CELLS, u1 = -1 + (2 * (c + 1)) / CHUTE_CELLS;
    const mid = c === Math.floor(CHUTE_CELLS / 2);
    const topC = mid ? orange : c % 2 ? white : teal;
    const botC = topC.clone().multiplyScalar(0.62);
    // pressurised fabric bulges between its ribs
    const bulge = (u: number) => 1 + 0.22 * Math.sin(Math.PI * (u - u0) / (u1 - u0));
    const SUB = 3;
    for (let sI = 0; sI < SUB; sI++) {
      const ua = u0 + ((u1 - u0) * sI) / SUB, ub = u0 + ((u1 - u0) * (sI + 1)) / SUB;
      for (let k = 0; k < CH; k++) {
        const ka = k / CH, kb = (k + 1) / CH;
        quad(P(ua, ka, true, 0, bulge(ua)), P(ub, ka, true, 0, bulge(ub)), P(ub, kb, true, 0, bulge(ub)), P(ua, kb, true, 0, bulge(ua)), topC);
        quad(P(ua, ka, false), P(ua, kb, false), P(ub, kb, false), P(ub, ka, false), botC);
      }
    }
    // the open cell mouth at the nose — dark inside, ram air rushes in here
    quad(P(u0, 0.02, false), P(u1, 0.02, false), P(u1, 0.02, true, 0.15), P(u0, 0.02, true, 0.15), navy);
    // rib walls between cells (they read through the mouths)
    const rib = botC.clone().multiplyScalar(0.85);
    for (const u of [u0, u1]) for (let k = 0; k < CH; k++) {
      const ka = k / CH, kb = (k + 1) / CH;
      quad(P(u, ka, false), P(u, ka, true), P(u, kb, true), P(u, kb, false), rib);
    }
  }
  // tip stabilizers — triangular side panels hanging below each wingtip
  for (const u of [-1, 1]) {
    const a = P(u, 0.15, false), b = P(u, 0.85, false);
    const A = arc(u);
    const tip = [A.x - A.nx * 0.9, A.y - A.ny * 0.9, 0.1];
    pos.push(...a, ...b, ...tip);
    for (let i = 0; i < 3; i++) col.push(teal.r * 0.8, teal.g * 0.8, teal.b * 0.8);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  grp.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  // suspension lines: A-D rows on every rib cascade to the shoulder risers; the
  // slider gathers them part-way down; brake lines run to the hands
  const riserL = new THREE.Vector3(-0.26, 2.0, 0.02), riserR = new THREE.Vector3(0.26, 2.0, 0.02);
  const SLIDER = 0.62;
  const line: number[] = [];
  const seg = (a: THREE.Vector3, b: THREE.Vector3) => line.push(a.x, a.y, a.z, b.x, b.y, b.z);
  for (let r = 0; r <= CHUTE_CELLS; r++) {
    const u = -1 + (2 * r) / CHUTE_CELLS;
    const riser = u < 0 ? riserL : u > 0 ? riserR : (r % 2 ? riserR : riserL);
    for (const k of [0.08, 0.35, 0.62, 0.88]) {
      const q = P(u, k, false);
      const top = new THREE.Vector3(q[0], q[1], q[2]);
      const midP = top.clone().lerp(riser, SLIDER).add(new THREE.Vector3(0, 0, (k - 0.5) * 0.25));
      seg(top, midP); seg(midP, riser);
    }
  }
  const handL = new THREE.Vector3(-0.42, 1.35, 0.1), handR = new THREE.Vector3(0.42, 1.35, 0.1);
  for (const u of [-1, -0.7, -0.4, 0.4, 0.7, 1]) {
    const q = P(u, 1, false);
    const top = new THREE.Vector3(q[0], q[1], q[2]);
    const hand = u < 0 ? handL : handR;
    const midP = top.clone().lerp(hand, 0.55);
    seg(top, midP); seg(midP, hand);
  }
  seg(new THREE.Vector3(-0.2, 1.55, 0), riserL); seg(new THREE.Vector3(0.2, 1.55, 0), riserR); // webbing risers
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(line, 3));
  grp.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#d4dbe3", transparent: true, opacity: 0.75 })));
  const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.5), new THREE.MeshLambertMaterial({ color: "#64748b", side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
  sl.rotation.x = -Math.PI / 2;
  sl.position.set(0, CHUTE_H + (2.0 - CHUTE_H) * SLIDER, 0);
  grp.add(sl);
  grp.visible = false;
  grp.userData = { openT: 0, yaw: 0, roll: 0, lastFace: 0 };
  return grp;
}

/** per-frame canopy flight: inflate on deploy, face the glide, bank into turns */
function poseParafoil(grp: THREE.Group, on: boolean, x: number, y: number, z: number, face: number, t: number, dt: number) {
  const ud = grp.userData as { openT: number; yaw: number; roll: number; lastFace: number };
  if (!on) { if (grp.visible) { grp.visible = false; ud.openT = 0; } return; }
  if (!grp.visible) { grp.visible = true; ud.yaw = face; ud.lastFace = face; ud.roll = 0; }
  ud.openT += dt;
  // ⚡ the opening: snivel → SNAP → settle (easeOutBack overshoot on the span)
  const k = Math.min(1, ud.openT / 0.85);
  const back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
  const spanS = 0.18 + 0.82 * back, chordS = 0.45 + 0.55 * Math.min(1, k * 1.4);
  // heading follows the glide (shortest way round); turn rate → bank angle
  let dYaw = face - ud.yaw; dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
  ud.yaw += dYaw * Math.min(1, dt * 3.2);
  let turn = face - ud.lastFace; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  ud.lastFace = face;
  const rate = dt > 0 ? turn / dt : 0;
  ud.roll += (THREE.MathUtils.clamp(-rate * 0.22, -0.42, 0.42) - ud.roll) * Math.min(1, dt * 2.5);
  grp.position.set(x, y, z);
  // model nose is −z; the body's facing is +z → turn the canopy 180° to fly forward
  grp.rotation.set(-0.07 + Math.sin(t * 1.25) * 0.025, ud.yaw + Math.PI, ud.roll + Math.sin(t * 0.9) * 0.03, "YXZ");
  grp.scale.set(spanS, 0.96 + 0.04 * Math.sin(t * 2.1), chordS);
}
