import {
  AGE_STATS, ANIMAL_SET, BALLOT, BLINK_CD, BLINK_DIST, BUST_CARRY_BONUS, BUST_POINTS, BUST_TARGET, CARRY_RADIUS, CAR_ACCEL, CAR_BRAKE, CAR_COAST, CAR_COAST_FRICTION, CAR_ENTER_R, CAR_HIT_CD, CAR_HIT_MIN_CLOSING, CAR_HIT_TRANSFER, CAR_REV_SPEED, CAR_ROOF_TOP, CAR_SLIDE_FRICTION, CAR_SPIN_FRICTION, CAR_STEER, CIV_COP_CD, CIV_DETECT, CIV_DETAIN_S, CIV_FLEE_MULT, CIV_JAIL_S,
  CHUTE_ALT, CHUTE_AUTO_ALT, CHUTE_FLARE_H, CHUTE_FLARE_VY, CHUTE_MIN_FALL_S, CHUTE_DRIFT, CHUTE_VY, DROP_SPEED, BOT_DROP_REACH, BOT_FALL_DRIFT,
  CIVIL_NAMES, CIVILIAN_COUNT, CONFISCATE_FINE, DAY_SECONDS,
  DELIVER_RADIUS, DETECT_BASE, DETECT_CARRY_BONUS, DETECT_STAR_BONUS, DETAIN_SECONDS, DROP_SCATTER,
  ESCAPE_LOST_S, FLIP_S, GRAVITY, GRAVEYARD, HAUL_CAMP_R, HEARSE_GUARD_COUNT_MAX, HEARSE_GUARD_COUNT_MIN, HEARSE_GUARD_DMG, HEARSE_GUARD_HP, HEARSE_GUARD_HOME_R, HEARSE_GUARD_LEASH, HEARSE_GUARD_SPEED, HEARSE_HOARD, HEARSE_TYPE, HURT_FLASH_S, ITEMS, INV_SLOTS, INV_STACK, ITEM_COUNT,
  ITEM_RESPAWN_S, JUMP_COST, JUMP2_COST, JUMP_BUFFER_S, JUMP_MULT, LAND_SQUASH_S, LAND_GRACE_S, LICENSE_COUNT, LICENSE_PICKUP_R, MAGNET_PULL, MAGNET_RADIUS, MASTER_MATCH_SEED, MAX_CARRY, MAX_CIV_HELD, MORPH_ANIMALS, PICKUP_RADIUS,
  FREEFALL_DRIFT, FREEFALL_VMAX, AUTO_CHUTE_MIN_H, AUTO_CHUTE_VY, FALL_SAFE_VY, FALL_DMG_PER_U,
  POINTS_DELIVER, POINTS_PICKUP, POINTS_RESCUE, POLICE_COUNT, POLICE_SPEED, POLICE_SPRINT, POLICE_STATIONS, type StationDef, POWER_COUNT, POWER_JUNGLE_SHARE, POWER_PICKUP_R, POWER_RESPAWN_S, POWERS, RELEASE_GRACE_S, RESCUE_POINTS,
  RESCUE_RADIUS, RUNNER_CATCH_CD, RUNNER_CATCH_R, RUNNER_COUNT, RUNNER_FLEE_R, RUNNER_LOSE_DELIVERIES, RUNNER_VOTE_RESPAWN_S, SCAVENGER_COUNT, SCAVENGER_SENSE_R, SPAWN, SONIC_MULT, STAR_DECAY_S, TAXI_TYPE, TOTAL_VOTES, TRAFFIC_COUNT, VEHICLE_AXLE, VEHICLE_AXLE_R, VEHICLE_GLB, VEHICLE_LABELS, VEHICLE_POOL, VEHICLE_STEER, VEHICLE_TOP, VAN_AXLE, VAN_LOAD_S, VAN_PATROL_GATE_S, VAN_PATROL_WAIT_S, VAN_RADIUS, VAN_SPEED, VAN_UNLOAD_S,
  AIRPORT, PLANE_COUNT, POWER_CARRY,
  ZOMBIE_DMG, ZOMBIE_NIGHT_SPEED,
  ZOMBIE_SPEED, ZOMBIE_TOUCH_CD, DOG_SPEED, ZOMDOG_DMG, ZOMDOG_HP, ZOMDOG_SENSE, ZOMDOG_SPEED, ZOMDOG_TOUCH_CD, POINTS_KILL_ZOMDOG, BOT_SPAWN_GAP, policeOutfitOf, randomAppearance, stationCage, stationGate,
  WILDLIFE, BUGS, BUG_NIGHT_MULT, BUG_TOAST_CD, BUG_LABEL,
  ACCUSE_RADIUS, ATTACK_CD, ATTACK_RANGE, BARRICADE_COST, BARRICADE_HP, CAMPFIRE_COST, CAMPFIRE_R, CLAW_DMG,
  CREW_COLORS, CREW_COLOR_NAMES, CREW_COUNT, CREW_HP, CREW_NAMES, CREW_SPEED, HANDS_DMG, HUNTER_DMG, HUNTER_HP, HUNTER_SPEED,
  HUNTER_TOUCH_CD, NIGHTS_TOTAL, PHASE_DAY_S, PHASE_DAWN_S, PHASE_DUSK_S, PHASE_NIGHT_S,
  POINTS_BUILD, POINTS_HARVEST, POINTS_KILL_BEAST, POINTS_KILL_GUARD, POINTS_KILL_PLAYER, POINTS_KILL_ZOMBIE, POINTS_HEARSE_BONUS, POINTS_NIGHT, POINTS_RIGHT_ACCUSE,
  POINTS_WRONG_ACCUSE, ROCK_HITS, ROCK_PER_BOULDER, TOOL_PICKUP_R, TOOL_SPAWN, TOOLS,
  TREE_HITS, WOOD_PER_TREE, WIN_BONUS, PLAYERS_TOTAL, ZOMBIE_CREW_DMG, ZOMBIE_HP,
  ZONE_DRAIN_BASE, ZONE_DRAIN_STEP, ZONE_GRACE_S, DAWN_LIFE_PCT, DAWN_WARN_S, ZONE_SHRINK_S,
  MONEY_PER_PILE, CASH_RESPAWN_S, CREW_PURSE, CIV_PURSE, ZOMBIE_PURSE, POINTS_LOOT, POLICE_CREW,
  POLICE_OUTFITS,
  CIV_PANIC_R, CREW_PANIC_R, ZOMBIE_HUNT_R, ZOMBIE_SNIFF, ZOMBIE_SWARM_CAP,
  COP_HP, POSSESS_PLAYER_CHANCE, PLAYER_NIGHTS,
  TREE_FALL_S, TREE_WOBBLE_S, ROCK_BREAK_S,
  CREW_SEEK_R, CREW_EAT_R, CREW_BOOST_S, CREW_BOOST_MULT,
  CRIME_SEE_R, CRIME_CIV_SEE_R, CRIME_REPORT_RANGE, CRIME_REPORT_T, WARRANT_DETECT, CRIME_STAR_MURDER, CRIME_STAR_MINOR,
  WILDLIFE_ENABLED, normalizeAppearance,
  type AnimalKind, type Appearance, type Phase, type PolicePerk, type PowerKind, type Side, type ToolKind, type Zone, ZONE_TOAST,
} from "./constants";
import { clamp, mulberry32, range } from "./rng";
import type { OwnedGear } from "./shop";
import { addDynamicCircle, freeSpot, lineClear, refreshCarCircle, resolve, ringTrafficPoint, ROADS, scatterSpots, spotNear, standTopAt, terrainHeight, TOWN_SQUARE, type Car, type CircleCollider, type World } from "./worldgen";
import { LOBBY_MAP, type MapInfo } from "./mapInfo";
import { roadEdgeDist, snowIceMask } from "./seasonWorld";
import { nightFactor, newBody, stepBody, stepNpc, type Body, type SteerMemory } from "./sim";
import { botBrain } from "./botBrain";
import { sfx, startDrone, stopDrone, setInsects, stopInsects, setEngineLoop, setPlaneLoop, setDropAudio, setSeasonAmbience } from "./audio";
import { preloadModels } from "./models";
import { preloadVehicles } from "./glbVehicles";
import { preloadAirportModels } from "./airportModels";
import { preloadGraveyardModels } from "./graveyardModels";
import { preloadHospitalModels } from "./hospitalModels";
import { GLB_CHARACTERS, preloadGlbCharacters } from "./glbCharacters";
import type { MpEvent } from "@/lib/game/net/client";
import { AIKIND_HOUND, AIKIND_HUNTER, AIKIND_ZOMBIE, AIKIND_CREW, type AiEntry } from "./net/protocol";

const TAU = Math.PI * 2; // full circle — used to keep the camera yaw wrapped

/** 🗺️ season arenas' ring-traffic fleet — every body style the season renderer
 *  draws from the polyfork Retro Cars Kit (no town-GLB taxi/bus/jeep bodies). */
const SEASON_TRAFFIC: readonly number[] = [0, 10, 2, 4, 3, 5, 6, 7, 8, 10, 9, 1, 0, 6, 8, 2]; // the first TRAFFIC_COUNT (12) include bus 4, jeep 5 and taxi 10

/** 📉 alive-count milestones the feed ALWAYS announces — the required story
 *  beats survive any toast throttling while ambient deaths stay quiet. */
const ALIVE_MILESTONES = [50, 25, 10, 5, 3, 2];
/** 🚓 outfit rotation for the police seats — every squad walks the contest. */
const POLICE_SEAT_OUTFITS = POLICE_OUTFITS.map((o) => o.id);

export type CopMode = "patrol" | "chase" | "return" | "celebrate";
export type CivilMode = "wander" | "flee" | "detained" | "rescued";

/* ---------------- bot planes — 7Nights International's random flights ----------------
 * Purely kinematic state machines: bots taxi out, take off eastwards, circle the
 * whole map at cruise altitude, then come back and land. No collisions — they're
 * sky traffic for kids to spot (and chase across the runway if they like). */
export type PlaneMode = "parked" | "taxi" | "roll" | "climb" | "joinArc" | "cruise" | "joinFinal" | "final" | "rollout" | "taxiBack";
export interface PlaneState {
  id: number;
  c: number;                    // livery colour index
  x: number; z: number; alt: number;
  hdg: number;                  // facing (rad) — 0 = +x (down the runway)
  pitch: number;                // visual nose tilt
  spd: number;                  // ground speed (u/s)
  mode: PlaneMode;
  t: number;                    // state timer (parked delay / rollout)
  slot: number;                 // apron parking slot
  wx: number; wz: number; walt: number;  // chase waypoint (taxi/final legs)
  arcR: number; arcDir: 1 | -1; arcA: number; arcLeft: number; // cruise arc
  propT: number;                // propeller spin phase (visual)
}

/** ✈️ fuselage collider discs per plane — [offset along the heading, radius].
 *  Three overlapping circles approximate the ~11.5-long body (nose cone → tail
 *  cone) as a capsule, so a grounded airliner is genuinely SOLID: kids, bots and
 *  cars bounce off it instead of ghosting straight through. While airborne the
 *  discs fold away (air = true) and the sky traffic stays harmless. */
const PLANE_DISCS = [
  { off: 3.4, r: 1.25 },   // nose / cockpit
  { off: 0.2, r: 1.5 },    // wing root — the fattest part of the body
  { off: -3.6, r: 1.25 },  // tail cone
] as const;

const PLANE_COLORS = [0xe0483a, 0x2a9d8f, 0xf0c040, 0x4aa3df, 0x8a5aa8];
const PLANE_TAXI_SPD = 6, PLANE_VR = 40 /* rotation speed */, PLANE_CLIMB = 15, PLANE_CRUISE_SPD = 34;
const PLANE_APPR_SPD = 26, PLANE_TURN_TAXI = 2.2, PLANE_TURN_AIR = 0.55;
/** Cruise altitude — downtown towers grow to 58, so anything lower skims rooftops
 *  (the old 58 value put planes exactly level with the tallest skyscrapers). */
const PLANE_CALT = 66;
/** Below this altitude planes fly STRAIGHT OUT from the city / stay off downtown —
 *  the climb-out and approach corridors never cross a rooftop until cleared. */
const PLANE_ROOF_SAFE = 44;

export interface Npc extends SteerMemory {
  id: number; kind: "police" | "civilian";
  /** 🪂 set while this NPC is still riding the dropship or skydiving */
  drop?: BotDrop;
  x: number; z: number; vx: number; vz: number; face: number;
  mode: CopMode | CivilMode;
  tx: number; tz: number; timer: number; phase: number;
  /** >0 while fleeing a horror in blind panic — drives the 😱 flail pose (decays) */
  panicT?: number;
  name: string; speed: number; alertT: number;
  /** cop only: id of the civilian being chased (unset = hunting the player) */
  targetCiv?: number;
  /** 👮 cop only: id of a CONTESTANT bot who committed a witnessed crime —
   *  the law chases bots exactly like it chases the player */
  targetCrew?: number;
  /** cop only: cooldown before this cop may arrest another civilian */
  copCd?: number;
  /** main-road marcher: stays on the protest strip instead of roaming the city */
  protest?: boolean;
  /** civilian only: id of the police van driving them to the station (unset = no van yet) */
  vanId?: number;
  /** police side only (legacy mode): this civilian smuggles loot across town for a living */
  runner?: boolean;
  /** runner only: id of the vote currently smuggled (set while carried) */
  voteId?: number;
  /** living-city: this bot hunts loose cash piles & hauls them to the town square (legacy side) */
  scav?: boolean;
  /** living-city: seconds left of a human-like loiter pause (chatting, tying a shoe…) */
  pauseT?: number;
  /** the dedicated "just joined" bot — spawns right beside the player's site on every game start */
  companion?: boolean;
  /** 💰 every townsfolk carries a purse — it drops where they fall */
  purse?: number;
  /** townsfolk can be BEATEN first (assault) — killed at 0 */
  hp?: number;
  /** 🫨 fleeing FROM the player who attacked them (crime witnesses scatter) */
  fearX?: number; fearZ?: number;
  /** 🧟 slain by the night (lies still; the town refills at dawn) */
  dead?: boolean;
  /** ⏱️ seconds since the fall — the renderer plays fall → lie → sink → gone */
  deadT?: number;
  /** true while this bot's death has already dropped its loot */
  looted?: boolean;
  /** 🥊 rolled on first hit: brave townsfolk FIGHT BACK instead of fleeing */
  brave?: boolean;
  /** 🥊 seconds left actively fighting the player back (0 = not fighting) */
  retaliateT?: number;
  /** 🥊 punch cooldown while retaliating */
  atkCd?: number;
  /** ⏱️ punch swing animation timer (0.5 s decay — renderer maps it to the arm swing) */
  attackT?: number;
  /* --- 🚗 knockdown state (cars floor pedestrians; punches floor the beaten) --- */
  /** seconds left lying flat after a knockdown (fall → lie → push back up) */
  downT?: number;
  /** get-up clock (runs 1 → 0 once downT expires — the push-off animation) */
  getupT?: number;
  /** brief invulnerability while down / rising — no chain-bonk deaths */
  invulnT?: number;
  /** 🩹 how many times this bot has been knocked DOWN instead of killed (mercy rule) */
  downs?: number;
  /** 😤 true when they were floored BY YOU and (brave) want payback on rising */
  angry?: boolean;
  /** 🧠 personal xp — lands punches on you / survives your car → gets sharper */
  xp?: number;
}
export interface Zombie extends SteerMemory {
  id: number; x: number; z: number; vx: number; vz: number; face: number; phase: number; touchCd: number; hp?: number; dead?: boolean;
  /** 🧟 seconds left of the lunge-bite animation — the renderer plays the ATTACK overlay */
  attackT?: number;
  /** crew id of the contestant who turned — the contest feed/elimination link */
  owner?: number;
  /** 💰 purses this zombie swallowed off the dirt — spills back when it falls or at dawn */
  hoard?: number;
  /** ⏱️ seconds since it was cut down — the body falls, then sinks into the dirt */
  deadT?: number;
  /* 🧱 stuck memory (chk/side/block) lives in SteerMemory — stepNpc writes it.
   * avoidV/avoidT: the prey this shamber gave up reaching (walled in) — skipped
   * for avoidT seconds so the horde re-picks someone it can actually reach. */
  avoidV?: number; avoidT?: number;
  /* 🌙 idle roam — the horde spreads across the night streets instead of one
   * grave-yard blob (roamT = seconds left before a fresh wander pick) */
  roamX?: number; roamZ?: number; roamT?: number;
  /* 🎯 prey latch — the horde used to re-pick the NEAREST soul every frame, so
   * fifty hunters funneled onto one victim and butchered the lobby in a pile.
   * Now each hunter STICKS with its prey until it dies / is walled / too far. */
  preyId?: number; preyKind?: "crew" | "civ" | "you" | "remote" | "cop"; preySlot?: number;
  /** ⏱️ attention-recheck cooldown — a closer soul can steal a latched hunter,
   * but the steal roll runs on this cadence so chases don't thrash every frame */
  pickT?: number;
  /* ⚰️ phantom-hearse guardians — this zombie is one of the graveyard pack
   * (spawnT = seconds since it clawed out of the dirt — the renderer plays
   * the rise; gx/gz = its ring post around the hearse it defends). Guards
   * are a LOCAL encounter: each client's pack hunts its own player, no net. */
  spawnT?: number; gx?: number; gz?: number;
}

/* ---------------- 7 Nights: survivors, tools & builds ---------------- */
/** One of the 7 fellow "players" who joined the 7 nights. */
/** 🪂 a bot's skydive (visual state; its simulated body waits parked on the landing spot) */
export interface BotDrop { ph: "ship" | "fall" | "chute"; /** route distance where it jumps */ ju: number; x: number; z: number; y: number; vx: number; vz: number; vy: number; face: number; t: number }
/** anything that can ride the ship: a contestant, a police officer or a townsperson */
export interface SkyBody { x: number; z: number; tx: number; tz: number; face: number; drop?: BotDrop }
export interface Crew extends SteerMemory {
  id: number; name: string; color: string; colorName: string; look: Appearance;
  x: number; z: number; vx: number; vz: number; face: number;
  alive: boolean;
  mode: "wander" | "hide" | "possessed" | "dead";
  tx: number; tz: number; timer: number; phase: number;
  hp: number; touchCd: number;
  /** 0.45s animation timer — the beast's claw swipe when it mauls someone */
  attackAnimT: number;
  deathX: number; deathZ: number;
  /** ⏱️ seconds since they fell — the renderer plays fall → lie → sink → gone */
  deathT?: number;
  /** the mystery clue their body carries (filled when they die) */
  clue: string;
  /** true once the player inspected the body */
  inspected: boolean;
  /** 🪂 set while this bot is still riding the dropship or skydiving */
  drop?: BotDrop;
  /** 🌐 true when a REAL player took over this bot's seat (100-seat contest:
   *  every real player beyond the host frees one bot's chair — total stays 100) */
  replaced?: boolean;
  /** 💰 the purse they carry — drops where they fall */
  purse: number;
  /** 🎒 the gear this contestant gathered & carries — wood & stone from chop/mine
   *  shifts, a pocketed snack, loose coins. The purse drops where they fall, but
   *  all of THIS stays on the body until someone inspects it (E) — whoever
   *  searches the corpse pockets the whole load (wood/stone feed the wall-stash). */
  carry?: { wood: number; rock: number; snack: number | null; coins: number };
  /* --- 🤖 daylight foraging — bots race you for snacks, cash & gems --- */
  /** what this bot is walking to grab (null = just wandering) */
  seek?: { kind: "food" | "loot" | "power"; id: number; x: number; z: number } | null;
  /** ⚡ seconds left of a power-gem speed rush */
  boostT?: number;
  /** 🫨 seconds left fleeing a crime scene / attacker */
  fearT?: number; fearX?: number; fearZ?: number;
  /* --- 🧱 anti-stuck: goals the bot gave up on ---
   * seekBlock: this goodie sat behind a wall/car too long — skip it t seconds.
   * avoidId/avoidT: as a BEAST, this prey is unreachable — hunt someone else. */
  seekBlock?: { kind: "food" | "loot" | "power"; id: number; t: number } | null;
  avoidId?: number; avoidT?: number;
  /* --- 👥 7-Nights contest roster bookkeeping --- */
  /** 🚓 this seat belongs to a police officer — one of the 20 uniformed
   *  contestants among the 100. They turn at dusk like everybody else. */
  cop?: boolean;
  /** true dusk→dawn while this contestant is one of the TURNED (a contest zombie) */
  zombieTonight?: boolean;
  /** contestants this contestant's zombie devoured tonight — 0 by dawn = crumble */
  fed?: number;
  /** 🩸 DAWN MERCY — fraction of full life this body still holds after surviving
   *  a night UNFED (DAWN_LIFE_PCT: n1 → 0.8, n2 → 0.6 … n6 → 0.2, n7 → death).
   *  Withered contestants regenerate & snack back up ONLY to this share — a
   *  20% body falls to a single zombie grab. undefined = untouched. */
  lifePct?: number;
  /** zombies this contestant fought off (contest stat) */
  cKills?: number;
  /* 🎯 prey latch (possessed hunters) — same anti-funnel fix as the shamblers:
   * stick with your victim instead of re-funneling onto the pack's nearest one */
  preyId?: number; preyKind?: "crew" | "civ" | "you" | "remote" | "cop"; preySlot?: number;
  /* --- 🤖 human-like day jobs — bots behave like real players now ---
   * chop/mine (harvest), duel (hit another player & loot the drop),
   * license (hunt a 🪪 card), drive (joyride a stolen car). While no job is
   * active the bot falls back to the classic forage/roam behavior. */
  job?: BotJob | null;
  /** 🪪 this bot is carrying a driving-license card it plucked off the street */
  holdsLic?: boolean;
  /** 🚗 DriveState while this bot is behind the wheel (kinematic joyride) */
  drive?: DriveState | null;
  /** 🚗 seconds left of the current joyride (parks & hops out at 0) */
  driveT?: number;
  /** 🚗 seconds spent crawling (walled) while driving — 3s parks the car */
  driveStuck?: number;
  /** 🤖 cooldown before this bot considers a NEW daylight job */
  jobCd?: number;
  /** 🎯 sticky dusk shelter index — assigned ONCE per dusk so 99 contestants
   *  don't re-pick the nearest hideout every frame and pile into one doorway */
  hideHi?: number;
  /** 🥊 rolled on first hit: brave contestants FIGHT BACK instead of fleeing */
  brave?: boolean;
  /** 🥊 seconds left actively fighting the player back (0 = not fighting) */
  retaliateT?: number;
  /** 🥊 punch cooldown while retaliating */
  atkCd?: number;
  /** ⏱️ punch swing animation timer (0.5 s decay — renderer maps it to the arm swing) */
  attackT?: number;
  /* --- 🚗 knockdown state (cars floor pedestrians; punches floor the beaten) --- */
  /** seconds left lying flat after a knockdown (fall → lie → push back up) */
  downT?: number;
  /** get-up clock (runs 1 → 0 once downT expires — the push-off animation) */
  getupT?: number;
  /** brief invulnerability while down / rising — no chain-bonk deaths */
  invulnT?: number;
  /** 🩹 how many times this bot has been knocked DOWN instead of killed (mercy rule) */
  downs?: number;
  /** 😤 true when they were floored BY YOU and (brave) want payback on rising */
  angry?: boolean;
  /** 🧠 personal xp — lands punches on you / survives your car → gets sharper */
  xp?: number;
}

/** A daylight "human player" activity a contestant bot can be doing. */
export interface BotJob {
  kind: "chop" | "mine" | "duel" | "license" | "drive";
  /** seconds left before the bot drops the job and picks a new activity */
  t: number;
  /** chop → tree index · mine → rock index · duel → crew id · license → license ent id · drive → car index */
  tgt: number;
  /** swing / re-eval cooldown */
  cd: number;
  /** duel: punches landed */
  hits: number;
  /** walk/drive destination (duel re-reads the live victim instead) */
  tx: number; tz: number;
}

/** 💰 a dropped stash of money — purses of the fallen, zombie hoards… walk over it! */
export interface LootPile { id: number; x: number; z: number; amt: number; label: string; bob: number }

/** 🌐 a REAL player joining the 7 nights over the network (co-op soul).
 *  Positions stream in over the wire @12 Hz (see lib/game/net) and are eased
 *  into these fields — the sim treats them as prey for the pack & renders
 *  them as full survivors. Each client is authoritative over its own soul:
 *  damage crosses the wire as events, never as simulated HP here. */
export interface RemotePlayer {
  slot: number; name: string; look: Appearance;
  x: number; z: number; y: number; vx: number; vz: number; face: number;
  hp: number; alive: boolean;
  beast: boolean; drive: boolean; sprint: boolean; air: boolean; attackT: number;
  /** 🚗 riding shotgun in someone else's car (their body hides inside it) */
  ride?: boolean;
  /** 🚗 the car they occupy — the one they DRIVE or ride shotgun in
   *  (0xffff/CARIDX_NONE-style sentinel → undefined when on foot). Peers seat
   *  them on the open-top styles exactly like the local driver's body. */
  carCi?: number;
  /** ⏸ their personal pause is on — the world kept living, their body stands
   *  still; we render a ⏸ tag so nobody mistakes them for a laggy ghost */
  paused?: boolean;
  /** points reported by their client (HUD scoreboard) */
  points: number; kills: number; money: number;
  /** 🥊 their floored clock (streams in the state packet) — the renderer plays
   *  the fall while > 0; a rival's punch knocked them flat on their screen */
  downT?: number;
  /** 🥊 their get-up push-off clock (1 → 0 — the rise unfolds renderer-side) */
  getupT?: number;
  lastSeen: number;
}
export interface ToolSlot { kind: ToolKind; count: number }
export interface ToolEnt { id: number; kind: ToolKind; x: number; z: number; active: boolean; respawn: number }
export interface Build {
  id: number; kind: "barricade" | "campfire";
  x: number; z: number; rot: number;
  hp: number;
  /** index of its circle collider in world.circles */
  ci: number;
}
export interface Animal { id: number; kind: AnimalKind; x: number; z: number; vx: number; vz: number; face: number; tx: number; tz: number; timer: number; phase: number; resting: boolean;
  /* 🐕 dogs: night turns every stray into a rotting hound */
  zombie?: boolean; hp?: number; barkT?: number; touchCd?: number; dead?: boolean; deadT?: number;
  /* 🧱 stuck clock written by stepNpc's anti-stuck brain (see SteerMemory in sim.ts) */
  blockT?: number;
  /* 🎨 coat variant index + 🍼 baby flag — every creature is an individual */
  variant?: number; baby?: boolean;
  /* 🐜 biting creepy-crawlies — biteCd gates the sting, attackT plays the lunge */
  biteCd?: number; attackT?: number;
  /* 🎯 hound prey latch — same diverse-pick brain as the shamblers (crew id /
   * townsfolk id they're chasing, plus the attention-recheck cadence) */
  preyCrew?: number; preyCiv?: number; preySlot?: number; pickT?: number; }
export interface ItemEnt { id: number; def: number; x: number; z: number; active: boolean; respawn: number }
export interface VoteEnt { id: number; x: number; z: number; state: "world" | "carried" | "delivered"; /** runner only: which runner holds this vote */ carrierId?: number; /** police side: a runner-delivered vote sneaks back into the city after this timer */ respawnT?: number; /** AI vote-claim ticket: the bot currently walking to grab it (spread bots across the map) */ claimBy?: number }
/** A rare super-power gem glowing somewhere in the jungle (or a mystery spot). */
export interface PowerEnt { id: number; def: number; x: number; z: number; active: boolean; respawn: number }

/** A glowing 🪪 driving-license card — collect one and EVERY parked car is yours. */
export interface LicenseEnt { id: number; x: number; z: number; active: boolean }

/** The car the player is driving (GTA style) — the renderer re-stamps it live. */
export interface DriveState {
  ci: number;               // index into world.cars (the parked fleet)
  x: number; z: number;     // live body position
  rot: number;              // heading — forward is (sin rot, cos rot), matching parked cars
  v: number;                // signed speed along the heading (u/s; negative = reversing)
  c: number; t: number;     // colour + body style copied for the renderer
  /* --- smoothed VISUAL pose (render + camera both follow this) ---
   * Collision push-outs & heading rebuilds can jitter the sim a frame; easing the
   * pose the world SEES kills the micro-stutter, and after a bump we keep easing
   * for a beat (hitT) while clean driving snaps tight — no cornering lag, so the
   * car never reads as skating sideways. spin = wheel angle, steerVis = front wheels. */
  vx: number; vz: number; vrot: number;
  spin: number; hitT: number; steerVis: number;
  /** eased PHYSICS steering (−1..1) — keyboard A/D is digital, and feeding the
   *  raw ±1 straight into the heading snapped the body to full lock in one frame
   *  (and back on release): a jerky zig-zag. The eased value glides to the key's
   *  target (~80 ms) so the turn rate ramps like a real wheel. steerVis (the
   *  front-wheel ANGLE the renderer shows) then follows THIS, not the raw input,
   *  so the tyres always match how hard the car is actually turning. */
  steer: number;
  /** eased PEDAL (−1..1) — keyboard W/S is binary: the old code slammed full
   *  CAR_ACCEL the frame the key landed and full CAR_BRAKE the frame S did. That
   *  acceleration STEP is the launch/brake jerk. The pedal now glides to the key
   *  (like the steering does), so thrust loads up smoothly and coasting fades in
   *  instead of snapping. Analog touch joysticks just glide a tiny bit more. */
  pedal: number;
  /** last rolling direction (±1) with hysteresis — Math.sign(v) flips the turn
   *  side the instant speed crosses zero (a brake-to-reverse nose twitch). We
   *  keep the old side until the car is genuinely rolling the other way. */
  lastDir: 1 | -1;
  /** 🔆 headlamps on/off — streamed in the car packet (bit 0) so every peer's
   *  mirror blazes or dims with us in real time (L toggles while driving). */
  lights: boolean;
}

/** The pose subset the shared car-physics helpers (resolveCarBody / syncCarColliders)
 *  actually touch — a full DriveState or a light coasting-car stub both satisfy it,
 *  so parked, driven & driverless cars all share ONE collision + collider code path. */
export interface CarPose { ci: number; x: number; z: number; rot: number; t: number }

/** 🚗 a driverless car still rolling on its own momentum — the driver hopped out at
 *  speed (the car keeps rolling and eases to a stop a little further down the road,
 *  it does NOT teleport-stop) or another car rammed it and handed it some momentum.
 *  Velocity is world-space; stepCarPhysics decomposes it into tyre axes each frame:
 *  forward rolling bleeds off slowly, sideways screech dies fast (tyres grip). */
export interface CoastCar {
  ci: number;               // index into world.cars
  x: number; z: number;     // live body position
  rot: number;              // heading (forward = sin/cos, matching DriveState)
  t: number;                // body style (for axle sizes)
  vx: number; vz: number;   // world-space velocity (u/s)
  w: number;                // yaw rate from an off-centre hit (rad/s), decays fast
}

/** 🎇 world FX — confetti = physical chips (harvest/hits), soul = a rising wisp
 *  burst that plays when a beast of the night is CUT DOWN (the kill finisher) */
/** `kind` (optional) picks a purpose-built particle look in Entities.Confetti; without it the legacy hue → palette guess applies */
export type FxKind = "blood" | "ichor" | "spark" | "dust" | "coin" | "leaf" | "smoke" | "debris";
/** 🧱 a safe-zone circle: centre + radius in world units */
export interface ZoneCircle { x: number; z: number; r: number }
/** ✨ super-power magic (rendered by MagicFx.tsx): pickup = the gem's light streams into its collector · cast = the power is unleashed · fade = it wears off · vanish/arrive = the two ends of a Blink hop */
export type MagicMode = "pickup" | "cast" | "fade" | "vanish" | "arrive";
export interface MagicEvent { mode: MagicMode; pk: PowerKind; x: number; z: number; y?: number; /** pickup: converge here instead of on the player (a bot grabbed it) */ tx?: number; tz?: number }
export interface Fx { type: "confetti" | "soul"; x: number; y: number; z: number; hue: number; kind?: FxKind; /** 0..1 intensity (default 0.5) */ power?: number }

/** 🚗🚶 the fields any walkable soul carries into the shared knockdown system —
 *  Crew, townsfolk & officers all satisfy this structurally (see knockPedDown). */
export interface Ped {
  x: number; z: number; vx: number; vz: number; face: number; hp?: number;
  downT?: number; getupT?: number; invulnT?: number; downs?: number; angry?: boolean; brave?: boolean;
  retaliateT?: number; fearT?: number; fearX?: number; fearZ?: number; panicT?: number; attackT?: number; xp?: number;
}

/** A car cruising the ring highway — the engine owns the position, the renderer just reads it. */
export interface TrafficCar {
  a: number; r: number; dir: 1 | -1; sp: number;  // lane angle, radius, direction, angular speed
  /** 🚦 current cruise speed (rad/s) — BRAKES to 0 when a wreck/jam blocks the lane,
   *  recovers back to `sp` when the road clears (traffic never ploughs through metal) */
  spCur?: number;
  c: number; t: number;                            // colour + body style (see placeCar)
  x: number; z: number; rot: number;               // derived each step — solid for collision
}

export type VanState = "idle" | "patrol" | "dispatch" | "load" | "toStation" | "unload" | "return";
/** Police cruiser — drives captured players & civilians to its HOME precinct.
 *  Every station's van covers its own quadrant: it patrols the grid corners of
 *  its beat while idle, so whatever happens in that area is handled (and jailed)
 *  by the SAME precinct — the cruiser is already in the neighbourhood. */
export interface PoliceVan {
  id: number; station: number;                     // home station index
  x: number; z: number; rot: number;
  state: VanState;
  /** road-following waypoints; the last one is the exact goal */
  path: { x: number; z: number }[];
  goal: { x: number; z: number };                  // ultimate destination (for stall rebuilds)
  timer: number; stallT: number; rebuilds: number;
  prisoner: { kind: "player" } | { kind: "civ"; id: number } | null;
}
export type ArrestState = "free" | "called" | "riding" | "locked";

export interface HudData {
  hp: number; stamina: number; stars: number; carried: number; delivered: number; total: number;
  points: number; rescues: number; support: number; zone: Zone; clock: number; night: number;
  /** 🧟 zombies YOU cut down — drives the ⚔️ FINISHER flash */
  kills: number;
  detained: boolean; detainLeft: number; prompt: string; policeNear: boolean;
  civilians: number; police: number; won: boolean; elapsed: number;
  inv: { def: number; count: number }[]; hurt: boolean; sprinting: boolean; exhausted: boolean;
  px: number; pz: number; // player world coords — bottom-center location chip
  /** bump timestamp + amounts of the last eaten item — HUD plays a floating +❤/+⚡ chip */
  gain: { hp: number; stamina: number; at: number };
  /** arrest pipeline stage — HUD swaps the banner text accordingly */
  arrest: ArrestState; station: string;
  /** active rare super power — HUD shows a countdown badge (null = none) */
  power: { kind: PowerKind; name: string; emoji: string; color: string; left: number; max: number; tip: string } | null;
  /** collected-but-not-yet-used power gems waiting in the ✨ pockets — each fires ONCE,
   *  G unleashes the first, tapping a specific slot fires that one (max POWER_CARRY) */
  pockets: { def: number; name: string; emoji: string; color: string; tip: string }[];
  /** 💰 cash banked this run — piles scooped + loot from the fallen */
  money: number;
  /** animal the player currently looks like (morph power) */
  morphKind: AnimalKind | null;
  /** true when Blink is charged and Q will teleport right now */
  blinkReady: boolean;
  /** which side the player picked in the creator — HUD & objectives swap around */
  side: Side;
  /** police side: runners busted so far (target BUST_TARGET) */
  busted: number;
  /** police side: votes the AI runners have smuggled through (lose at RUNNER_LOSE_DELIVERIES) */
  runnerDelivered: number;
  /** police side: true when the runners reached their delivery quota — shift failed */
  lost: boolean;
  /** police side: the squad outfit the officer picked on the hero page (e.g. "Traffic Police") */
  outfitLabel: string;
  /** true once a 🪪 driving-license card was collected — parked cars become drivable */
  hasLicense: boolean;
  /** true while the player is behind the wheel of a car (GTA style) */
  driving: boolean;
  /** 🚗 true while riding shotgun in a car someone else is driving */
  riding: boolean;
  /** current car speed in u/s while driving (0 on foot) — HUD speedometer */
  speed: number;
  /* --- 7 Nights --- */
  /** which night (1..7) is coming / currently dark */
  nightNo: number;
  /** story phase: day → dusk (warning) → night (the beast hunts) → dawn */
  phase: Phase;
  /** seconds left in the current phase — HUD countdown */
  phaseLeft: number;
  /** gathered resources */
  wood: number; rock: number;
  /** collected tools (stacking counts!) + which belt slot is equipped (−1 = hands) */
  tools: { kind: ToolKind; count: number }[];
  held: number;
  /** true while YOU are the possessed beast */
  youPossessed: boolean;
  /** 🩸 souls YOU fed on tonight while possessed — 0 by dawn = you crumble */
  youFed: number;
  /** 🩸 your max-life share after surviving a night unfed (1 = untouched —
   *  dawn mercy burns it down night after night: 0.8, 0.6, 0.5 … 0.2) */
  lifePct: number;
  /** how many beasts stalk the night — possessed crew (alive) + you if possessed */
  beastCount: number;
  /** survivors still breathing (crew only — you make crewAlive + 1) */
  crewAlive: number;
  /** total souls in the contest (99) — HUD alive counter denominator */
  aliveTotal: number;
  /* --- 🧱 THE WALL (shrinking safe zone) --- */
  /** current wall level (0 = whole map free · 1..6 after each night) */
  zoneLevel: number;
  /** current safe-zone radius in world units */
  zoneR: number;
  /** 🧱 the wall is sweeping inward right now */
  zoneClosing?: boolean;
  /** true while YOU stand outside the safe zone — HUD drain warning */
  outsideWall: boolean;
  /** 🌅 seconds left of the pre-dawn warning window (0 = night not about to end) */
  dawnLeft: number;
  /** 🌅 true while that window is live AND you stand beyond the SUNRISE wall */
  dawnOutside: boolean;
  /** 🌅 radius the wall will hold after the coming dawn shrink */
  dawnR: number;
  /* --- 📍 PUBG-style zone guidance --- */
  /** seconds until the wall starts closing (or until the sweep ends while it is closing); -1 = no more shrinks */
  zoneEta: number;
  /** the wall is sweeping toward the white circle right now */
  zoneSweeping: boolean;
  /** metres from you to the edge of the white (next safe) circle: 0 = you are inside it */
  zoneGuideDist: number;
  /** bearing to the white circle's centre, radians clockwise from "straight ahead" (camera-relative) */
  zoneGuideAng: number;
  /** the wall has settled on its last circle — no further shrinking */
  zoneFinal: boolean;
  /** metres from you back to safe ground (the blue wall's edge); 0 when you are inside it */
  zoneOutDist: number;
  /** 🌐 living real players (other than you) — bots freed a seat for each */
  remotesAlive: number;
  /** the roster — names, colors & who's still alive (accuse board + map) */
  crew: { name: string; color: string; alive: boolean; mode: string }[];
  /** attack cooldown ready */
  attackReady: boolean;
  /** last clue discovered by inspecting a body (null = none yet) */
  clue: string | null;
  /** 👀 free-cam spectate — on = you're riding behind another living soul */
  spec: { on: boolean; name: string; /** your finishing place (1 = last one standing) once you are out */ place?: number };
  /* --- 🌐 multiplayer --- */
  /** true while this run is a co-op session */
  mp: boolean;
  /** room code ("ABCD") when in a session */
  mpCode: string;
  /** true when we own the story clock (host crown) */
  mpHost: boolean;
  /** relay round-trip estimate (ms) */
  mpPing: number;
  /* --- ✈️ THE DROP — deployment HUD --- */
  /** current deployment phase (null = boots on the ground). `route` rides
   *  0→1 along the flight line; `autoDropT` counts down to the AFK eject. */
  deploy: { phase: "ship" | "fall" | "chute"; alt: number; ground: number; route: number; autoDropT: number } | null;
  /** ✈️ the deterministic flight path — the minimap draws the shared line */
  deployPath: [number, number, number, number] | null;
  /** the real souls in town — scoreboard & presence */
  netPlayers: { slot: number; name: string; points: number; kills: number; money: number; hp: number; alive: boolean; beast: boolean; drive: boolean; ride: boolean; self: boolean }[];
}

export type ToastFn = (msg: string, kind?: "info" | "good" | "bad") => void;

const dist2 = (ax: number, az: number, bx: number, bz: number) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);

/* 🥊 bot retaliation — hit a bot and the brave ones hit BACK (the rest bolt) */
const RETALIATE_CHANCE_CIV = 0.3;   // 30% of townsfolk are brave
const RETALIATE_CHANCE_CREW = 0.45; // contestants are fighters
const RETALIATE_S = 7;              // seconds a grudge lasts
const BOT_PUNCH_CIV = 6;            // townsfolk punch damage
const BOT_PUNCH_CREW = 8;           // contestant punch damage
const BOT_PUNCH_RANGE_SQ = 1.7 * 1.7;
const BOT_PUNCH_CD = 1.15;

/* 🚗🚶 vehicle-vs-pedestrian KNOCKDOWN choreography — a bumper strike knocks the
 *  victim FLAT (fall → lie → push back up with a shield), it doesn't delete them.
 *  Only a truly brutal hit (huge closing speed, already-downed victim) can kill. */
export const PED_DOWN_S = 1.15;     // seconds flat on the ground
export const PED_GETUP_S = 0.95;    // the push-off animation
const CAR_PED_DMG = 9;              // base bumper-strike damage
const CAR_PED_DMG_PER_SPD = 1.0;    // extra damage per u/s of closing speed
const CAR_PED_KILL_SPD = 17;        // closing speed above which a strike CAN be lethal
const PED_DOWN_FLOOR = 8;           // strike damage floors the victim here — DOWN, not dead
const PED_HIT_MIN_SPD = 2.4;        // u/s — below this cars just nudge people aside

/** 👀 free cam: seconds before the camera drifts to another living soul */
const SPEC_SWAP_S = 12;

/** ⚔️ kill finisher: seconds of the player's 360° spin flourish after cutting a
 *  beast of the night down (zombie / hound / possessed contestant) */
export const FINISHER_S = 0.9;

/** 🩸 corpse choreography (seconds): fall time, how long the body rests before
 *  the ground reclaims it, and when it is fully gone from the world */
export const FALL_S = 0.75;
export const CORPSE_LIE_S = 11;
export const CORPSE_SINK_S = 2.4;

/** Index of the road line closest to a coordinate. */
const nearestRoadIdx = (v: number): number => {
  let bi = 0, bd = Infinity;
  for (let i = 0; i < ROADS.length; i++) {
    const d = Math.abs(ROADS[i] - v);
    if (d < bd) { bd = d; bi = i; }
  }
  return bi;
};

/**
 * Route a van along the street grid — long legs always follow road centre lines
 * (guaranteed clear of buildings), with short entry/exit hops at each end.
 * Path: sideways hop onto a road → drive along it → turn → exit hop to the goal.
 */
function roadPath(fx: number, fz: number, tx: number, tz: number): { x: number; z: number }[] {
  const R0x = ROADS[nearestRoadIdx(fx)];
  const R1z = ROADS[nearestRoadIdx(tz)];
  const R1x = ROADS[nearestRoadIdx(tx)];
  const pts = [
    { x: R0x, z: fz },      // hop onto the vertical road nearest the start
    { x: R0x, z: R1z },     // cruise along it to the horizontal road nearest the goal
    { x: R1x, z: R1z },     // turn and cruise to the goal's road
    { x: tx, z: tz },       // short exit hop (goal sits near R1x by construction)
  ];
  // drop near-duplicate waypoints (van may already be on a road line)
  const out: { x: number; z: number }[] = [];
  for (const p of pts) {
    const prev = out.length ? out[out.length - 1] : { x: fx, z: fz };
    if (Math.hypot(p.x - prev.x, p.z - prev.z) > 1.6) out.push(p);
  }
  if (!out.length) out.push({ x: tx, z: tz });
  return out;
}

export class GameEngine {
  world: World;
  /** 🌐 shared gameplay seed — relay sessions derive it from the room code so
   *  every client grows the same bots/loot/plane schedule; solo stays random. */
  rngSeed: number | undefined;
  rnd = mulberry32(2024 + Math.floor(Math.random() * 1e6));
  look: Appearance;
  playerName = "You";

  player: Body = newBody(SPAWN.x, SPAWN.z);
  /** 🎲 where YOU dropped into the contest — random every match (see rollPlayerSpawn).
   *  Everything that used to orbit the old fixed SPAWN (cop spawns, dizzy respawn,
   *  the join bot) now orbits THIS point, so no two runs start in the same corner. */
  playerSpawn: { x: number; z: number } = { x: SPAWN.x, z: SPAWN.z };
  input = { f: 0, r: 0, sprint: false, jump: false, turn: 0, yaw: Math.PI, pitch: 0.32, mouseAt: 0 };
  touchMove = { active: false, sprint: false };
  hp = 100; stamina = 100;
  /** 🩸 DAWN MERCY — your max-life share. Survive a night UNFED and the hunger
   *  burns it down per DAWN_LIFE_PCT (80% → 60% → 50% → 40% → 30% → 20%),
   *  night 7's failure is still DEATH. Healing & snacks refill only to this. */
  lifePct = 1;
  inv: { def: number; count: number }[] = []; // pocketed food, used from the HUD item bar
  hurtT = 0;                // red damage-flash timer
  pickupT = 0;              // 🧰 1 → 0 just pocketed a world tool — plays the Pick up clip
  flipT = 0;                // double-jump front-flip timer (FLIP_S → 0)
  jumpBufT = 0;             // ⏱️ jump-buffer — a fresh Space tap banks here in GAME time so a laggy frame can never swallow it (was a 120 ms real-time setTimeout that expired between two slow frames mid-sprint)
  squashT = 0;              // landing squash-and-stretch timer (LAND_SQUASH_S → 0)
  lastGain: { hp: number; stamina: number; at: number } = { hp: 0, stamina: 0, at: 0 }; // bumped on every eat
  private exhaustedAnnounced = false;
  private pocketFullT = 0;  // throttles the "pockets full" toast
  private powerFullT = 0;   // throttles the "power pocket full" toast
  /** 🌗 preview convenience — ?clock=0..1 (0 = midnight, 0.5 = noon) pins the
   *  SKY at that time so district tours can verify night lighting immediately
   *  (same contract as ?at=). previewClockPinned also freezes the net clock-sync
   *  (engineNet) AND overrides the phase sky target below, so the pinned sky
   *  can't drift to host time or slide back to high noon with the phases.
   *  Declared BEFORE clock — the field initializer below calls previewClock(). */
  previewClockPinned = false;
  previewClockValue = 0.3;
  /** 🌗 starts the day cycle from ?clock= when present (0.3 = morning). */
  clock = this.previewClock();
  stars = 0; starTimer = 0;
  chased = false; // true while (or just after) any cop is hunting the player
  carriedVotes: VoteEnt[] = [];
  votes: VoteEnt[] = [];
  cops: Npc[] = [];
  civs: Npc[] = [];
  zombies: Zombie[] = [];
  /* ⚰️ the phantom hearse's graveyard guardians — a LOCAL encounter pack.
   * They rise when someone first tries to take the unique hearse and hunt
   * whoever came for it until slain (day or night). The renderer reads this
   * array + the rev counter; no net replication (every soul fights its own). */
  hearseGuards: Zombie[] = [];
  /** bumped on any guardians roster change — the renderer rebuilds rigs */
  hearseGuardRev = 0;
  /** true once the guardian pack was slain — the hearse's wheel unlocks
   * (per client: any license holder may then drive or steal the car) */
  hearseUnlocked = false;
  /** cached index of the hearse in world.cars (−1 = not yet resolved) —
   * the world is deterministic, so the index never changes mid-session */
  private hearseCi = -1;
  animals: Animal[] = [];
  /** 🌲 jungle night ambience director — countdown to the next owl / growl /
   *  twig-snap / howl while you're in the trees after dark (0 = idle, day) */
  private ambT = 0;
  /** 🐺 wolf pack howl cadence — one lonesome call every so often at night */
  private wolfT = 0;
  /** 🧟 hound wail cadence — distant zombie-hound howls after nightfall */
  private howlT = 0;
  planes: PlaneState[] = [];
  items: ItemEnt[] = [];
  traffic: TrafficCar[] = [];
  vans: PoliceVan[] = [];
  powers: PowerEnt[] = [];
  licenses: LicenseEnt[] = [];
  /** bumped whenever a license ENTITY is appended at runtime (dropped cards) —
   *  the Licenses renderer rebuilds its 3D views when this ticks up */
  licRev = 0;
  fxQueue: Fx[] = [];
  /** ✨ magic effects for super powers — drained by MagicFx (separate from the confetti queue) */
  magicQueue: MagicEvent[] = [];

  /* --- 🏪 the SHOP GARAGE — rides purchased in the Item Shop ---
   * world.cars indices of the garage cars WE appended (parked beside the
   * player every run). The town's parked fleet comes from worldgen; these
   * are the shop-purchased extras — indices stay stable for the session so
   * renderers & net keys never shuffle. */
  garageCi: number[] = [];

  /* --- GTA-style driving (license-gated) --- */
  /** collected 🪪 card — without it the driver's seat stays locked */
  hasLicense = false;
  /** the car currently being driven (null = on foot) */
  drive: DriveState | null = null;
  /** chase-cam auto-follow LATCH (hysteresis, see stepDrive) — a single speed
   *  threshold made the follow toggle on/off around it, tugging the camera. */
  private followOn = false;
  /** hop-out cooldown — stops an E press from instantly re-entering the car */
  exitCd = 0;
  private carAxles = new Map<number, [CircleCollider, CircleCollider]>();  // car idx → its two live colliders
  private driveMsgT = 0;   // throttles "you need a license" / "park first" toasts
  /** 🚗 driverless cars still rolling on momentum (driver bailed at speed, or the
   *  car was just rammed by another one) — stepCarPhysics eases each to a stop.
   *  The renderer re-stamps these fleet instances every frame. */
  carCoast = new Map<number, CoastCar>();
  /** 🚗💥 shared crunch-sound throttle — several cars can collide the same frame */
  private carCrashCd = 0;
  /** 🚗 throttles wall-crash fx/sounds so a sliding car doesn't spam them */
  private carFxCd = 0;
  /** 🌲 felled trunks that have not hit the ground yet — thud + leaf/snow burst fire when they land */
  private treeThuds: { t: number; x: number; z: number }[] = [];
  private grindCd = 0;

  /* --- 🌐 multiplayer cars ---
   * remoteDriven: car idx → the latest streamed pose from its REAL driver
   * (8-byte `mp:car` packets @15 Hz). stepRemoteCars eases the world entry
   * toward it every frame — body, colliders and the renderer all follow the
   * real driver's car, headlights included, in real time.
   * ride: the car WE are riding shotgun in (someone else drives — E hops out). */
  remoteDriven = new Map<number, { x: number; z: number; rot: number; lights: boolean; spin: number; vx: number; vz: number; at: number }>();
  ride: { ci: number } | null = null;

  /* --- ✈️ THE DROP — PUBG-style match deployment (Phase 3 of the match pipeline) ---
   * Every match opens aboard the shared DROPSHIP: it crosses the island on a
   * deterministic flight path (derived from the master match seed — the SAME
   * line on every client, solo or relayed), each soul jumps when THEY choose,
   * freefalls, pops the chute low and lands where their steering takes them.
   * Jump/fall/land coordinates replicate through the normal 12 Hz state stream
   * (y rides the packet at ×4 quantization) so every player visibly sees the
   * others falling and landing around them in the same world. While airborne
   * the body is untouchable: cops, beasts, traffic, the wall and pickups all
   * stand down until boots touch dirt. */
  deploy: { phase: "ship" | "fall" | "chute"; vy: number; jumped: boolean; /** seconds spent in freefall */ ft?: number; /** smoothed forward / right steering (-1..1): the body leans and banks with it */ fw?: number; bk?: number; /** how the pack opened */ opened?: "manual" | "auto" } | null = null;
  /** the deterministic flight path — endpoints outside the wall, derived ONCE
   *  from the master match seed (a dedicated rng stream: main-stream safe) */
  deployPath: { x0: number; z0: number; x1: number; z1: number } | null = null;
  /** distance travelled along the flight path (u) */
  private shipU = 0;
  /** 🪂 the path distance where the AFK auto-drop fires (exit-leg crossing of
   *  AUTO_EJECT_R — precomputed in rollDropPath) */
  private autoDropU = 0;

  /* --- 🤖 bots acting like real players ---
   * goodieClaims: per-frame map goodieKey → crewId; each loose snack/pile/gem
   * can only be TARGETED by one bot at a time, so the foragers spread across
   * the map instead of all beelining the same nearest pile.
   * botDriven: car indices currently being joyridden by bot drivers — the
   * renderer re-stamps these fleet instances every frame. */
  private goodieClaims = new Map<string, number>();
  botDriven = new Set<number>();
  private invOnceT = 0;  // throttles the "one of each item only" toast
  private toolOnceT = 0; // throttles the "you already own this tool" toast

  /* --- rare super powers --- */
  activePower: PowerKind | null = null;
  powerT = 0; powerMax = 1;      // seconds left / total of the active power
  /** collected gems wait in the ✨ pockets until the player unleashes them —
   *  G fires the FIRST gem, tapping a HUD slot fires that one. Each is single-use
   *  and up to POWER_CARRY fit at once, so kids can stock a little arsenal. */
  powerPockets: number[] = [];
  morphKind: AnimalKind | null = null; // current animal look while morph lasts
  blinkCd = 0;                   // blink teleport cooldown

  /** ✈️ per plane: the 3 world.circles indices of its fuselage discs — grounded
   *  planes are SOLID, and the discs glide across the collider grid every frame */
  private planeCols: number[][] = [];

  /** ✈️ ATC — index of the plane that currently holds the RUNWAY (-1 = clear).
   *  Exactly one plane may be in a runway phase (taxi-to-line-up, roll, low
   *  climb, final, rollout, taxi-back-off) at a time: departures hold at their
   *  stand and arrivals keep circling until the holder hands the runway back.
   *  No two planes can ever roll, land or cross on the tarmac at once. */
  private runwayBy = -1;
  /** hand the runway back (only the holder may release it) */
  private releaseRunway(pi: number): void {
    if (this.runwayBy === pi) this.runwayBy = -1;
  }

  faintT = 0;   // >0 while the world spins after a car bonk — input is ignored, stars orbit
  downT = 0;    // 🚗 >0 while knocked FLAT by a vehicle (or a heavy punch) — the body lies where it fell
  wasDown = false; // 🪫 the get-up after a knockdown plays from flat (renderer tips the root back up)
  /** 🥊 PvP mercy counter — the first rival blow that would kill us floors us;
   *  1+ means we've already used our knockdown and the next lethal lands true */
  pvpDowns = 0;
  calmT = 99;   // 🩹 seconds since the last hit — drives the out-of-combat heal surge
  /* --- 🎭 emotes — dance (toggle), wave (one-shot), get-up recovery --- */
  danceOn = false; // 🕺 party shimmy loops until you move / fight / hop in a car
  waveT = 0;       // 👋 hello-wave plays out over ~2.4 s
  getupT = 0;      // 🪫 runs 1 → 0 after a dizzy spell — the crouched push-off
  cheerT = 0;      // 🙌 victory hop loop — fires the moment the match is won
  carHitCd = 0; // old-game hitCd — no double-bonks from the same bumper
  /** 🧠 bot-brain autosave cadence — the learning memory flushes every 30 s */
  private brainFlushT = 30;

  /* --- 💥 game-feel: trauma screen shake --- */
  /** screen-shake trauma 0..1 — hits ADD, the value decays every frame, and the
   *  CAMERA (never the simulated body) reads shakeT² as a smooth sinusoidal
   *  offset. Juice must return to rest; the sim stays untouched. */
  shakeT = 0;

  /** 💥 Add screen-shake trauma — clamped 0..1, impacts ACCUMULATE. Tiers (from
   *  the game-feel skill, scaled to importance so routine actions never shake):
   *  small ≈0.15 wall scrape · medium ≈0.4 damage taken · large ≈0.7 car bonk. */
  addShake(amount: number) { this.shakeT = Math.min(1, this.shakeT + amount); }

  /** Arrest pipeline: called (van coming) → riding (in the van) → locked (at the station) → free. */
  arrest: ArrestState = "free";
  arrestStation = -1;
  playerInVan = false;
  private vanNeeded = false;

  points = 0; rescues = 0; caughtCount = 0;
  delivered = 0;
  /** 💰 cash collected this run — replaces the old vote chase */
  money = 0;
  /** 💰 dropped stashes lying in the world (purses of the fallen, zombie hoards) */
  loot: LootPile[] = [];
  /** townsfolk the night took — refilled at dawn (living city) */
  civsLostTonight = 0;
  // daily-task counters: snacks munched & gems unleashed this run
  snacksEaten = 0; powersUsed = 0;
  detainedT = 0; invulnT = 8; elapsed = 0; // 8s spawn grace — cops can't spot or catch you
  won = false; wonAt = 0;
  /** which side the player picked — police flips the whole objective around */
  side: Side = "protester";
  /** 7Nights mode flag — the story loop replaces the vote-chase (cops never chase, votes never score) */
  readonly horror = true;
  /** police side: squad perks from the hero-page outfit (bust reach, cuffs, sprint…) */
  policePerk: PolicePerk = policeOutfitOf("").stats;
  /** police side: votes the AI runners smuggled through (lose at RUNNER_LOSE_DELIVERIES) */
  runnerDelivered = 0;
  /** police side: set when the runners hit their quota — the shift failed */
  lost = false;
  /** police side: min seconds between two busts so one crowd can't be mass-arrested */
  catchCd = 0;
  running = false;
  /** ⏸ PERSONAL pause (Esc/P): only YOU step out of the world — the town keeps
   *  living (bots forage, the pack hunts, the clock runs) like a real multiplayer
   *  server. Your body stands still, verbs are gated, and every notable event is
   *  journaled into pauseLog for the welcome-back report. */
  personalPause = false;
  /** 📜 events that happened while the player was personally paused (welcome-back feed) */
  pauseLog: { msg: string; kind: "info" | "good" | "bad" }[] = [];
  /** 👀 free-cam spectate — dead souls channel-surf the living town */
  spectating = false;
  /** ⚔️ kill finisher — seconds left of the player's 360° spin flourish */
  finisherT = 0;
  /** 🩸 seconds since the player died — the death fall plays before the recap opens */
  deathT = 0;
  /** 👀 fires once: the free cam starts BY ITSELF right after the death cinematic —
   *  the camera auto-switches to following another living soul with no click */
  autoSpecDone = false;
  /** where you finished (set when you fall) */
  deathPlace = 0;
  /** 👀 the name of the soul the free cam is currently riding behind */
  specName = "";
  private specKey = "";
  private specSwapT = 0;
  private nextId = 1;
  private rawToast: ToastFn;
  private zone: Zone = "City";
  private hudT = 0;
  private hud: HudData;
  private groanT = 0;
  /** throttle for "a zombie gulped loot" toasts so 50 shamblers don't spam */
  private zLootCd = 0;
  /** 🐜 throttles the "something stung you" toasts so the hive doesn't spam */
  private bugToastT = 0;
  /** 🐜 names the last biter so the toast reads "A wasp stung you!" */
  private bugToastKind = "";
  /** throttle for "a bot scooped up …" toasts so 99 foragers don't spam */
  private botLootCd = 0;
  /** throttle for ambient bot DEATH toasts so a hungry night doesn't flood the feed —
   *  the story beats (dusk/dawn/wall/milestones) always get through instead */
  private botDeathCd = 0;
  /** 📉 last alive-count milestone announced (announce when alive drops TO it) */
  private msAnnounced = PLAYERS_TOTAL;
  /** exact-duplicate toast guard — the same message twice within 3.5s is noise */
  private lastToastMsg = "";
  private lastToastT = 0;
  /** 👮 a reported crime still hot — cops in range walk to the scene to investigate */
  crimeReport: { x: number; z: number; t: number } | null = null;

  /* --- 7 Nights: the survival-horror storyline --- */
  /** 1..7 — which night is approaching / dark */
  nightNo = 1;
  /** day → dusk (warning) → night (the beast hunts) → dawn */
  phase: Phase = "day";
  phaseT = PHASE_DAY_S;
  /** the crew — 7 fellow "players" who joined the 7 nights */
  crew: Crew[] = [];
  /** collected tools (stacking: {kind, count}) — the belt */
  tools: ToolSlot[] = [];
  /** equipped belt slot (index into tools, −1 = bare hands) */
  held = -1;
  /** gathered resources */
  res = { wood: 0, rock: 0 };
  /** tool pickups lying around the world */
  toolEnts: ToolEnt[] = [];
  /** built barricades & campfires */
  builds: Build[] = [];
  /** axe swings taken per tree (parallel to world.trees) */
  treeHits: number[] = [];
  /** hammer hits left per boulder (parallel to world.rocks) */
  rockHp: number[] = [];
  /** felled tree indices → render as stumps (renderer reads this) */
  felled = new Set<number>();
  /** smashed boulder indices → hidden in the renderer */
  brokenRocks = new Set<number>();
  /** bump whenever felled/brokenRocks change — lets renderers invalidate cheaply */
  fellVersion = 0;
  /* --- 🪓 TIMBER feel — per-hit animation state the renderers read --- */
  /** bumped on every axe blow — the last-struck tree shudders (WorldView) */
  chopVersion = 0;
  /** the tree just struck + the swing direction (it shudders AWAY from the axe) */
  lastChop = { i: -1, dx: 0, dz: 1 };
  /** bumped on every hammer blow — the last-struck boulder jiggles (RocksView) */
  rockVersion = 0;
  lastRock = -1;
  /** tree idx → engine.elapsed when it fell (+ tip-over direction) — the tumble */
  fellTimes = new Map<number, number>();
  fellDir = new Map<number, number>();
  /** boulder idx → engine.elapsed when it smashed — the crumble-away */
  rockBreakAt = new Map<number, number>();
  attackCd = 0;
  accuseCd = 0;
  /** who the spirit possessed THIS night (crew indices — a PACK hunts at night) */
  possessed: number[] = [];
  youPossessed = false;
  /** 🩸 souls the possessed PLAYER fed on tonight (crew/civ/cop kills) — 0 by dawn = crumble */
  youFed = 0;
  /** who was possessed LAST night — the accusation pool (empty = you were one) */
  lastPossessed: number[] = [];
  /** last clue learned from a body — HUD chip */
  lastClue: string | null = null;
  /** bumped whenever the zombie roster rebuilds (dusk rise / dawn clear) — renderer rebuilds rigs */
  zRev = 0;
  kills = 0; accusesRight = 0; accusesWrong = 0; buildsMade = 0; nightsSurvived = 0;
  /** safe hiding spots the crew runs to at dusk (camp + station gates) */
  hideSpots: { x: number; z: number }[] = [];
  /* --- 🧱 THE WALL — the shrinking safe zone --- */
  /** wall level: 0 = whole map free · +1 every dawn (see ZONE_RADII) */
  zoneLevel = 0;
  /** seconds left of the post-shrink grace window (drain ramps 0→full) */
  zoneGraceT = 0;
  /** true while the PLAYER stands beyond the wall (HUD warning + wall tint) */
  outsideWall = false;
  /** throttle for the "you're outside the wall" toast */
  private zoneToastCd = 0;
  /* --- 🌅 pre-dawn safe-zone warning — the final stretch of every night --- */
  /** seconds left of the warning window (0 = night not about to end) — HUD chips
   *  & the sunrise banner read this; bots sprint home while it's live */
  dawnLeft = 0;
  /** true while the window is live AND the player stands beyond the SUNRISE
   *  circle (the tighter wall dawn slams down) — drive the 🌅 warnings */
  dawnOutside = false;
  /** throttle for the 🌅 pre-dawn toast (resets the moment you're back inside) */
  private dawnWarnCd = 0;
  /** 🏕️ jungle camps you've walked up to — one discovery toast each */
  discCamps = new Set<number>();
  /** original static-circle radii — reset() un-fells trees & un-smashes rocks with this */
  private circleR0: number[] = [];
  private heartT = 0;

  /* ---------------- 🌐 multiplayer (co-op over the relay) ---------------- */
  /** true while this engine is part of a network session */
  mp = false;
  /** host owns the story clock & the possession roster */
  mpHost = false;
  /** our slot in the room (0..7) */
  mpSlot = -1;
  mpCode = "";
  mpPing = 0;
  /** the other REAL souls — fed by the net glue (lib/game/net/engineNet.ts) */
  remotes: RemotePlayer[] = [];
  /** remote slots currently possessed this night (roster sync) */
  mpBeastSlots: number[] = [];
  /** scoreboard for remote souls (slot → last reported) */
  netScores = new Map<number, { points: number; kills: number; money: number }>();
  /** wired by the net glue: emit a gameplay event to the room */
  netEmit: ((ev: MpEvent) => void) | null = null;
  /** wired by the net glue: called at the end of every update() tick */
  netTick: ((dt: number) => void) | null = null;
  /** 🌐✈️ ambient-world mirror (guests) — the HOST flies the bot planes and owns
   *  the ring-traffic clock; guests park their local ATC machine and render the
   *  host-streamed truth so every screen shows the same vehicles in the sky. */
  ambientMirror = false;
  /** 🤖 crew mirror (guests) — flips ON the first host crew packet; from then on
   *  the guest's private bot brains park and the host's crew town is the truth
   *  (same bots, same foraging, same streets on every screen). */
  netCrewMirror = false;
  /** 🕐 last accepted HOST phase-event timestamp (performance.now, ms). While
   *  the stream is fresh the guest runs its own countdown; when the host's tab
   *  throttles/freezes and the stream goes stale, guests HOLD at the phase
   *  boundary instead of crossing it — the story waits for the host's word,
   *  so a backgrounded host can never leave the room's skies fighting. */
  netPhaseAt = 0;

  constructor(world: World, look: Appearance, toast: ToastFn, rngSeed?: number, seat?: number, mode: "match" | "lobby" = "match") {
    this.mode = mode;
    this.world = world;
    this.look = look;
    this.rawToast = toast;
    this.side = look.fac;
    // 🌐 a relay session shares ONE gameplay seed (from the room code) and ONE
    // seat slot — set BEFORE rollPlayerSpawn/spawnAll so the whole world grows
    // identically on every client (same bots, same loot, same plane schedule,
    // and YOUR drop spot = the deterministic per-seat spot).
    if (rngSeed !== undefined) { this.rngSeed = rngSeed; this.rnd = mulberry32(2024 + (rngSeed % 1000000)); }
    if (seat !== undefined && seat >= 0) { this.mp = true; this.mpSlot = seat; }
    this.rollZones(); // 🧱 the safe-circle ladder is rolled up front (relay sessions: from the shared seed)
    // 🌲 wildlife GLBs — 🚫 DROPPED with the animals & insects (WILDLIFE_ENABLED
    // in constants.ts); the call stays as the single switch to restore the zoo
    preloadModels();
    // 🗺️ SEASON ARENAS skip the lobby-only kit streams (airport, graveyard,
    // hospital & the city vehicles never render there) — lighter boots on the
    // 4×4 km worlds; the season kit pieces stream lazily instead (SeasonGlbs).
    if (!this.M.seasonal) {
      // 🚓 the police cruiser & 🚕 yellow cab GLBs — the precinct fleet & the
      // taxis stream in while you play
      preloadVehicles();
      // ✈️ and the airport kit GLBs — the planes & props stream in while you walk
      preloadAirportModels();
      // 🪦 and the cemetery kit GLBs — tombstones & the estate stream in alongside
      preloadGraveyardModels();
      // 🏥 and the hospital kit GLBs — St. Cross Medical Campus streams in too
      preloadHospitalModels();
    }
    // 🧍 and the Polyfork cast — 13 rigged character GLBs stream in while you
    // play, so every soul (you, the 99 contestants, police, townsfolk) wears a
    // real animated body instead of the cartoon stand-in
    preloadGlbCharacters();
    this.policePerk = policeOutfitOf(look.fac === "police" ? look.outfit : "").stats;
    // snapshot every static collider radius so reset() can un-fell trees & un-smash rocks
    this.circleR0 = world.circles.map((c) => c.r);
    this.treeHits = new Array(world.trees.length).fill(0);
    this.rockHp = new Array(world.rocks.length).fill(ROCK_HITS);
    this.stations = this.buildStations();
    if (this.M.seasonal) { const cap = this.seasonPois()[0]; if (cap) for (let k = 0; k < 40; k++) { const b = this.spotAround(mulberry32(7771 + k), cap.x, cap.z, cap.r * 0.25, cap.r * 0.6); const q = { x: b.x, z: b.z }; resolve(q, 2.2, this.world); this.ballot = b; if (Math.abs(q.x - b.x) < 0.06 && Math.abs(q.z - b.z) < 0.06) break; } }
    this.hideSpots = [
      { x: TOWN_SQUARE.x, z: TOWN_SQUARE.z },
      ...this.stations.map((s) => stationGate(s)),
      { x: SPAWN.x + 42, z: SPAWN.z + 18 },
      // 🏕️ the jungle camps shelter the crew at dusk too — bots gather round the safe fires
      ...this.world.camps.map((cp) => {
        const l = Math.hypot(cp.x, cp.z) || 1;
        return { x: cp.x - (cp.x / l) * 3.4, z: cp.z - (cp.z / l) * 3.4 };
      }),
    ];
    // 🎲 random drop spot FIRST — cops, the join bot & crew all spread around it
    this.rollPlayerSpawn();
    this.player.x = this.playerSpawn.x; this.player.z = this.playerSpawn.z;
    // ✈️ Phase 1/3 — the deterministic flight path + the drop state board the
    // ship BEFORE the first frame; reset() re-arms the same sequence.
    this.rollDropPath();
    this.hud = this.buildHud();
    this.spawnAll();
    // index each car's two axle colliders so a driven car can move them along
    for (const cc of this.world.circles) {
      if (cc.car === undefined) continue;
      const pair = this.carAxles.get(cc.car);
      if (pair) pair[1] = cc;
      else this.carAxles.set(cc.car, [cc, cc]);
    }
  }

  /** 🎬 run mode — "match" plays the full dropship → 7-nights story; "lobby"
   *  roams the town island as a 3D lobby while the match countdown runs
   *  (no dropship, no dusk possessions, no shrinking wall — a safe sandbox). */
  mode: "match" | "lobby" = "match";

  /** 🗺️ the active map — the legacy town island (world.map unset) or a 4×4 km
   *  season arena (world.map set by generateSeasonWorld). Every radius read in
   *  this file goes through here so both worlds share one physics stack. */
  get M(): MapInfo { return this.world.map ?? LOBBY_MAP; }

  /** ring-road point for the traffic fleet — the town island swings around the
   *  airport's NW bypass chord; a season arena is a clean circle around its
   *  ring road (no airport plot to dodge). */
  private ringPt(a: number, r: number, dir: 1 | -1): { x: number; z: number; rot: number } {
    if (this.M.seasonal) {
      const na = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      return { x: Math.cos(na) * r, z: Math.sin(na) * r, rot: dir > 0 ? -na : Math.PI - na };
    }
    return ringTrafficPoint(a, r, dir);
  }

  /* ---------------- 🔍 night trace: AI forensics for the stuck-horde mystery ----------------
   * Ring-buffered log lines (console.debug + `window.__vc.engine.trace()`).
   * Night sampling tracks the exact symptoms the lobby reported: hunters piling
   * into one cluster, idle zombies blobbing at the graveyard, contestants dying
   * in the same spot, and bots grinding against walls (blockT). */
  traceBuf: string[] = [];
  private traceT = 0;
  /** deaths logged tonight (position + name) — the "everyone died in one place" detector */
  private nightDeaths: { x: number; z: number; name: string; cause: string }[] = [];
  /** one forensic line — console + ring buffer, readable via window.__vc.engine.trace() */
  trace(msg: string) {
    const line = `[t${this.elapsed.toFixed(0)}s ${this.phase}${this.horror ? " n" + this.nightNo : ""}] ${msg}`;
    this.traceBuf.push(line);
    if (this.traceBuf.length > 240) this.traceBuf.shift();
    console.debug("%c7Nights", "color:#c084fc;font-weight:bold", line);
  }
  /** dump the last `n` trace lines (agent-browser / devtools debugging aid) */
  dumpTrace(n = 80): string {
    return this.traceBuf.slice(-n).join("\n");
  }

  /* ---------------- spawning ---------------- */
  private nid() { return this.nextId++; }

  /** 🎲 deterministic random city drop for a contest seat (0..99). Seeded by the
   *  seat — the SAME answer on every client — so a remote avatar materialises
   *  exactly where its soul will drop, wherever it's rendered. */
  spawnSpotFor(slot: number): { x: number; z: number } {
    const r = mulberry32(0x7e57123 ^ ((slot + 1) * 2654435761));
    return freeSpot(r, this.world, 14, this.M.cityR - 14);
  }

  /** 🌐 pin OUR spawn to the deterministic per-seat drop spot (same answer on
   *  every client) — the net glue calls this the moment the seat is known, so a
   *  fresh remote avatar materialises exactly where we actually stand. */
  applySeatSpawn(slot: number) {
    this.mpSlot = slot;
    const s = this.spawnSpotFor(slot);
    this.playerSpawn = s;
    this.player.x = s.x;
    this.player.z = s.z;
  }
  /** 🌗 starts the day cycle from ?clock= when present (0.3 = morning); also
   *  records the pin + value so the phase sky-ease and engineNet's clock-sync
   *  both leave the tour's sky alone. */
  private previewClock(): number {
    // ⚠️ Number(null) === 0 — a bare .get("clock") MUST NOT feed Number()
    //    directly or an ABSENT param parses as clock=0 (midnight) and, with the
    //    pin live, the whole night is played under a pinned black sky (the
    //    phase HUD proudly says DAY while lamps/fog/bots run night behaviour).
    //    Absent or empty ⇒ NaN ⇒ no pin, normal 0.3 morning start.
    const raw = typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("clock");
    const c = raw == null || raw.trim() === "" ? NaN : Number(raw);
    const pinned = Number.isFinite(c) && c >= 0 && c < 1;
    this.previewClockPinned = pinned;
    this.previewClockValue = pinned ? c : 0.3;
    return pinned ? c : 0.3;
  }

  /** 🎲 PUBG-style drop: YOU parachute into a random street every match.
   *  Multiplayer: your seat slot picks the spot (same on every client). */
  private rollPlayerSpawn() {
    // 🔎 preview convenience — ?at=x,z drops YOU at that world spot so a
    // district tour (construction sites, graveyard, hospital…) starts there
    // instead of a random drop. Ignored unless both numbers parse.
    const at = typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("at")
      : null;
    if (at && !this.mp) {
      const [ax, az] = at.split(",").map(Number);
      if (Number.isFinite(ax) && Number.isFinite(az)) {
        this.playerSpawn = { x: ax, z: az };
        return this.playerSpawn;
      }
    }
    if (this.mp && this.mpSlot >= 0) this.playerSpawn = this.spawnSpotFor(this.mpSlot);
    else this.playerSpawn = freeSpot(this.rnd, this.world, 14, this.M.cityR - 14);
    return this.playerSpawn;
  }

  /**
   * Pick a police spawn far away from the player's spawn point. Used by both the
   * first spawn AND reset() so a replay can never seed a cop next to the player
   * (which used to cause an "instant detain" right after the grace window).
   * Cops spawn ACROSS THE WHOLE CITY (area-uniform) instead of one downtown ring —
   * beats used to cluster every officer within 140u of the map centre.
   */
  private safeCopSpot(): { x: number; z: number } {
    const avoid = [{ x: this.playerSpawn.x, z: this.playerSpawn.z, r: 90 }];
    for (let i = 0; i < 14; i++) {
      const p = freeSpot(this.rnd, this.world, 24, this.M.cityR - 14, avoid);
      if (Math.hypot(p.x - this.playerSpawn.x, p.z - this.playerSpawn.z) >= 90) return p;
    }
    // Last resort: walk a wide ring around spawn until a point survives colliders.
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + this.rnd() * 0.25;
      const p = { x: this.playerSpawn.x + Math.cos(a) * 105, z: this.playerSpawn.z + Math.sin(a) * 105 };
      resolve(p, 0.9, this.world);
      if (Math.hypot(p.x - this.playerSpawn.x, p.z - this.playerSpawn.z) >= 90) return p;
    }
    return { x: this.playerSpawn.x + 105, z: this.playerSpawn.z };
  }

  /** A free spot at least `minD` units away from the player — where cops walk to when they give up. */
  private spotAwayFromPlayer(minD: number): { x: number; z: number } {
    const p = this.player;
    let pick = { x: p.x + minD, z: p.z + minD };
    for (let i = 0; i < 10; i++) {
      const t = freeSpot(this.rnd, this.world, 10, this.M.cityR - 10);
      pick = t;
      if (dist2(t.x, t.z, p.x, p.z) > minD * minD) break;
    }
    return pick;
  }

  /** Player is home free — drop the wanted badge so they look/feel normal again. */
  private clearWanted(msg: string) {
    this.stars = 0;
    this.starTimer = 0;
    this.chased = false;
    this.crimeReport = null; // the case went cold — cops stand down
    sfx.rescue();
    this.toast(msg, "good");
  }

  /** Random free city spot — still used for the dizzy-stun respawn. */
  private cityRespawnSpot(): { x: number; z: number } {
    for (let i = 0; i < 24; i++) {
      const t = freeSpot(this.rnd, this.world, 10, this.M.cityR - 10);
      let ok = true;
      for (const cop of this.cops) {
        if (dist2(t.x, t.z, cop.x, cop.z) < 45 * 45) { ok = false; break; }
      }
      if (ok) return t;
    }
    return freeSpot(this.rnd, this.world, 10, this.M.cityR - 10); // fallback: any city spot
  }

  /** 🚓 the police precincts of THIS map: the town's four corner stations, or on a season arena one
   *  station inside a village per quadrant (the same layout on every client: no random draws). */
  stations: StationDef[] = [];
  /** the civilians' delivery point: the town plaza spot, or a free spot beside the capital on a season arena */
  ballot: { x: number; z: number } = { x: BALLOT.x, z: BALLOT.z };
  private buildStations(): StationDef[] {
    if (!this.M.seasonal) return [...POLICE_STATIONS];
    const pois = this.seasonPois();
    const quads: [number, number][] = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    const used = new Set<number>();
    const okAt = (x: number, z: number, rad: number) => {
      const q = { x, z };
      resolve(q, rad, this.world);
      return Math.abs(q.x - x) < 0.06 && Math.abs(q.z - z) < 0.06;
    };
    const out: StationDef[] = [];
    for (const [qx, qz] of quads) {
      // the biggest unused village in this quadrant (else the one nearest the quadrant's middle)
      let pick = -1, score = -Infinity;
      pois.forEach((p, i) => {
        if (used.has(i)) return;
        const inQ = Math.sign(p.x || 1) === qx && Math.sign(p.z || 1) === qz;
        const s = (inQ ? 1e6 : 0) + p.r - Math.hypot(p.x - qx * this.M.wallR * 0.4, p.z - qz * this.M.wallR * 0.4) * 0.01;
        if (s > score) { score = s; pick = i; }
      });
      if (pick < 0) continue;
      used.add(pick);
      const poi = pois[pick];
      let spot: { x: number; z: number } | null = null;
      for (let k = 0; k < 160 && !spot; k++) {
        const a = k * 2.399963, d = poi.r * (0.18 + 0.5 * ((k % 8) / 8));
        const x = poi.x + Math.cos(a) * d, z = poi.z + Math.sin(a) * d;
        const sx = Math.sign(x || 1), sz = Math.sign(z || 1);
        // the station, its van gate (toward the arena middle) and its evidence cage (away) must all be clear
        if (okAt(x, z, 4) && okAt(x - sx * 17, z - sz * 17, 2.5) && okAt(x + sx * 14, z + sz * 14, 2.5)) spot = { x, z };
      }
      if (!spot) spot = this.spotAround(mulberry32(9100 + pick), poi.x, poi.z, poi.r * 0.2, poi.r * 0.8);
      out.push({ x: spot.x, z: spot.z, name: `${(poi as { name?: string }).name ?? "Village"} Precinct` });
    }
    return out;
  }
  /** a van's waypoints: the town follows its street grid, a season arena drives point to point */
  private route(fx: number, fz: number, tx: number, tz: number): { x: number; z: number }[] {
    return this.M.seasonal ? [{ x: tx, z: tz }] : roadPath(fx, fz, tx, tz);
  }
  /** Index of the station closest to a point — vans always take the nearest one. */
  private nearestStationIdx(x: number, z: number): number {
    let best = 0, bd = Infinity;
    for (let i = 0; i < this.stations.length; i++) {
      const s = this.stations[i];
      const d = (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /** 🚓 Quadrant-first van picker: the precinct whose station is nearest to the
   *  incident OWNS that area — dispatch its cruiser when free so the suspect is
   *  booked at the same station (no cross-town haul, faster cell time). If the
   *  home cruiser is busy, fall back to the physically nearest free one so the
   *  arrested never wait for a cell that already rolled past them. */
  private pickVanFor(x: number, z: number): PoliceVan | null {
    const home = this.nearestStationIdx(x, z);
    for (const v of this.vans) {
      if (v.station === home && (v.state === "idle" || v.state === "patrol")) return v;
    }
    let best: PoliceVan | null = null, bd = Infinity;
    for (const v of this.vans) {
      if (v.state !== "idle" && v.state !== "patrol") continue;
      const d = (v.x - x) * (v.x - x) + (v.z - z) * (v.z - z);
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  }

  /** Point a cruiser at a new job — waypoint path, fresh stall watchdog. */
  private dispatchVan(v: PoliceVan, prisoner: PoliceVan["prisoner"], x: number, z: number) {
    v.state = "dispatch"; v.prisoner = prisoner;
    v.goal = { x, z };
    v.path = this.route(v.x, v.z, x, z);
    v.rebuilds = 0; v.stallT = 0;
  }

  /** 🚓 A random grid intersection INSIDE this van's home quadrant — its patrol
   *  beat. The cruiser never leaves its precinct's corner of the city, so it's
   *  always nearby when its streets need it. */
  private quadrantBeat(v: PoliceVan): { x: number; z: number } {
    const st = this.stations[v.station];
    if (this.M.seasonal) { const a = this.rnd() * Math.PI * 2, d = 25 + this.rnd() * 70; return { x: st.x + Math.cos(a) * d, z: st.z + Math.sin(a) * d }; }
    const xs = ROADS.filter((r) => r >= Math.min(0, st.x) && r <= Math.max(0, st.x));
    const zs = ROADS.filter((r) => r >= Math.min(0, st.z) && r <= Math.max(0, st.z));
    for (let tries = 0; tries < 8; tries++) {
      const x = xs[Math.floor(this.rnd() * xs.length)];
      const z = zs[Math.floor(this.rnd() * zs.length)];
      if (Math.hypot(x - v.x, z - v.z) > 18) return { x, z };
    }
    return { x: xs[0], z: zs[0] };
  }

  private civById(id: number): Npc | undefined { return this.civs.find((c) => c.id === id); }

  /** True if some van is actually on its way to (or carrying) this civilian. */
  private vanAssigned(c: Npc): boolean {
    for (const v of this.vans) {
      const pr = v.prisoner;
      if (pr && pr.kind === "civ" && pr.id === c.id) return true;
    }
    return false;
  }

  /** Civilians currently in detention — capped so police arrests never empty the city. */
  private heldCivs(): number {
    let n = 0;
    for (const c of this.civs) if (c.mode === "detained") n++;
    return n;
  }

  private spawnAll() {
    const r = this.rnd;
    // votes — spread across the bigger city
    const bands: [number, number][] = [[16, 140], [160, 260], [280, 380]];
    for (let i = 0; i < TOTAL_VOTES; i++) {
      const [a, b] = bands[i < 7 ? 0 : i < 12 ? 1 : 2];
      const p = freeSpot(r, this.world, a, b);
      this.votes.push({ id: this.nid(), x: p.x, z: p.z, state: "world" });
    }
    // police — keep clear of the player's spawn so nobody gets spotted on frame one
    for (let i = 0; i < POLICE_COUNT; i++) {
      const p = this.safeCopSpot();
      this.cops.push({ id: this.nid(), kind: "police", x: p.x, z: p.z, vx: 0, vz: 0, face: 0, mode: "patrol", tx: p.x, tz: p.z, timer: 0, phase: Math.random() * 6, name: "Police", speed: POLICE_SPEED * 0.6, alertT: 0, copCd: 0, hp: COP_HP });
    }
    // civilians — soft Poisson-disc scatter: every bot keeps a minimum gap from its
    // neighbours, so no more “all 94 spawned in one neighbourhood” clumping.
    // 🧟 7Nights: the town is ABANDONED — only a few stubborn townsfolk never left
    // (110 ambient civilians would drown out the 100-soul contest and make the
    // alive counter read as a lie). Other modes keep the full living city.
    const civN = this.horror ? 26 : CIVILIAN_COUNT;
    const civSpots = scatterSpots(r, this.world, civN, 8, this.M.cityR - 8, BOT_SPAWN_GAP);
    for (let i = 0; i < civN; i++) {
      const p = civSpots[i];
      this.civs.push({ id: this.nid(), kind: "civilian", x: p.x, z: p.z, vx: 0, vz: 0, face: 0, mode: "wander", tx: p.x, tz: p.z, timer: range(r, 0, 4), phase: Math.random() * 6, name: CIVIL_NAMES[i % CIVIL_NAMES.length], speed: range(r, 2.2, 3.4), alertT: 0, purse: Math.round(range(r, CIV_PURSE[0], CIV_PURSE[1])) });
    }
    // protest march — old-game homage: a slow column of civilians walks the main road,
    // spread down its FULL length instead of bunched right at the player's spawn
    const MARCHERS = 6;
    for (let i = 0; i < MARCHERS; i++) {
      const c = this.civs[i * 3 % this.civs.length];
      c.protest = true;
      c.x = -8 + (i % 3) * 8; c.z = 24 + i * 48;
      c.tx = c.x; c.tz = c.z;
      c.speed = range(r, 1.5, 2.1);
      c.timer = range(r, 2, 6);
    }
    // 🤖 the JOIN BOT — when a real player joins, one dedicated bot drops into
    // the contest at a random street too (same anti-clump rule as everyone)
    const jx = freeSpot(r, this.world, 14, this.M.cityR - 14);
    this.civs.push({ id: this.nid(), kind: "civilian", x: jx.x, z: jx.z, vx: 0, vz: 0, face: 0, mode: "wander", tx: jx.x, tz: jx.z, timer: range(r, 1, 3), phase: Math.random() * 6, name: "Bijli", speed: 3.15, alertT: 0, companion: true, purse: Math.round(range(r, CIV_PURSE[0], CIV_PURSE[1])) });
    // 🧟 contest zombies never pre-spawn — each dusk the TURNED rise where they stood
    // 👥 the crew — 7 fellow "players" join you for the 7 nights
    this.spawnCrew();
    // 🪓 arms & tools — spread across the wild: city edge, farmland, jungle,
    // deep jungle and the ⛰️ mountain slopes (find them before nightfall!)
    const kinds: ToolKind[] = [];
    const af = this.lootScale();
    for (const t of TOOLS) for (let i = 0; i < Math.round(TOOL_SPAWN[t.kind] * af); i++) kinds.push(t.kind);
    const toolZone: [number, number][] = [
      [Math.round(this.M.cityR * 0.74), Math.round(this.M.cityR * 0.98)], // city outskirts
      [this.M.cityR + 10, this.M.farmR - 10],       // farmland
      [this.M.farmR + 8, this.M.deepR - 6],         // jungle
      [this.M.deepR + 4, this.M.jungleR - 6],       // deep jungle
      [this.M.mountInner + 4, this.M.mountOuter - 8], // ⛰ mountain slopes
    ];
    const spois = this.seasonPois();
    if (spois.length > 0) {
      // 🗺 season arenas: the town-island ring bands all land near the rim of a bigger map, so swords & axes sat out by the
      // wall where nobody ever walks. Seat them in the villages instead: every village gets one, the rest favour villages
      // (55%) over open country, and the kinds are shuffled so no village is all hammers.
      const order = kinds.map((k) => ({ k, o: r() })).sort((a, b) => a.o - b.o).map((x) => x.k);
      order.forEach((kind, i) => {
        let p: { x: number; z: number };
        if (i < spois.length) { const poi = spois[i]; p = this.spotAround(r, poi.x, poi.z, poi.r * 0.25, poi.r * 0.95); }
        else if (r() < 0.55) { const poi = spois[Math.floor(r() * spois.length)]; p = this.spotAround(r, poi.x, poi.z, poi.r * 0.2, poi.r * 1.1); }
        else p = freeSpot(r, this.world, 80, this.M.wallR - 90);
        this.toolEnts.push({ id: this.nid(), kind, x: p.x, z: p.z, active: true, respawn: 0 });
      });
    } else
    kinds.forEach((kind, i) => {
      const [r0, r1] = toolZone[i % toolZone.length];
      let p = freeSpot(r, this.world, r0, r1);
      if (r0 >= this.M.mountInner) {
        // mountain tools must sit on a walkable slope — retry until the ground is gentle
        for (let k = 0; k < 14; k++) {
          if (this.M.terrain(p.x, p.z) < 12) break;
          p = freeSpot(r, this.world, r0, r1);
        }
      }
      this.toolEnts.push({ id: this.nid(), kind, x: p.x, z: p.z, active: true, respawn: 0 });
    });
    // animals — 🚫 DROPPED for performance (WILDLIFE_ENABLED=false): the pool
    // below is a throwaway array instead of this.animals, so NO beast is born
    // and no rig ever streams — but the loop still runs and still draws from
    // the SAME RNG stream in the SAME order, so every item, tool, license and
    // loot pile lands byte-identical to the old world. Flip the flag and the
    // zoo walks back in, nothing else having moved.
    const animalPool: Animal[] = WILDLIFE_ENABLED ? this.animals : [];
    let ai = 0;
    const BUG_NO_BABY = new Set(["wolf", "bear", "stag", "owl", "crow", "cat", "spider",
      "ant", "wasp", "bee", "mantis", "beetle", "ladybird", "grasshopper", "centipede", "tarantula", "orbweaver"]);
    for (const set of ANIMAL_SET)
      for (let i = 0; i < set.count; i++) {
        // 🏔️ alpine wildlife spawns on WALKABLE mountain slopes only — retry a
        // few times if the pick lands on a cliff face, then settle for anything
        let p: { x: number; z: number };
        if (set.zone === "mountain") {
          p = freeSpot(r, this.world, this.M.mountInner + 4, this.M.mountOuter - 8);
          for (let tries = 0; tries < 6 && this.M.terrain(p.x, p.z) > 11; tries++) {
            const q = freeSpot(r, this.world, this.M.mountInner + 4, this.M.mountOuter - 8);
            p.x = q.x; p.z = q.z;
          }
        } else if (set.zone === "grave") {
          // 🕷️ the giant yard spider is born inside the cemetery fence
          const a = range(r, 0, Math.PI * 2), d = range(r, 6, GRAVEYARD.r - 6);
          p = { x: GRAVEYARD.x + Math.cos(a) * d, z: GRAVEYARD.z + Math.sin(a) * d };
          resolve(p, 0.6, this.world);
        } else if (set.zone === "city") {
          // 🐕🐕‍⬛ strays & the black cat sleep & roam RANDOM city spots — streets, parks, alley mouths
          p = freeSpot(r, this.world, 14, this.M.cityR - 14);
        } else if (set.zone === "grass") {
          // 🐜 the grass fields — the meadow band between city & farm
          p = freeSpot(r, this.world, this.M.cityR + 6, this.M.farmR + 40);
        } else if (set.zone === "random") {
          // 🐝 wasps, bees & centipedes nest anywhere — town fringes, meadows, jungle edge
          p = freeSpot(r, this.world, 24, this.M.deepR - 10);
        } else if (set.zone === "farm") {
          // 🚜 DOMESTIC HERDS — inside the city streets AND the near-city pastures:
          // cows & chickens & horses graze where the player actually walks
          p = freeSpot(r, this.world, r() < 0.45 ? 18 : this.M.cityR + 6, this.M.farmR - 8);
        } else {
          p = freeSpot(r, this.world, this.M.farmR + 10, this.M.jungleR - 30);
        }
        animalPool.push({
          id: this.nid(), kind: set.kind, x: p.x, z: p.z, vx: 0, vz: 0, face: 0, tx: p.x, tz: p.z,
          timer: range(r, 0, 5), phase: Math.random() * 6, resting: false, blockT: 0,
          variant: Math.floor(r() * 4), // 🎨 each creature picks its own coat
          // 🍼 some of the herd are babies — smaller, slower, twice as cute
          baby: !BUG_NO_BABY.has(set.kind) && r() < 0.24,
        });
        ai++;
      }
    // items
    const itemCount = Math.round(ITEM_COUNT * af);
    for (let i = 0; i < itemCount; i++) {
      // season arenas: 60% of the snacks lie around the villages, the rest out in the open
      const p = spois.length > 0 && r() < 0.6
        ? (() => { const poi = spois[Math.floor(r() * spois.length)]; return this.spotAround(r, poi.x, poi.z, poi.r * 0.15, poi.r * 1.05); })()
        : freeSpot(r, this.world, 10, spois.length > 0 ? this.M.wallR - 80 : Math.round(this.M.farmR - 30));
      this.items.push({ id: this.nid(), def: Math.floor(r() * ITEMS.length), x: p.x, z: p.z, active: true, respawn: 0 });
    }
    // 🏕️ camp supplies — every jungle camp left snacks and a money stash by the fire
    for (const cp of this.world.camps) {
      for (let k = 0; k < 2; k++) {
        const sa = range(r, 0, Math.PI * 2), sd = range(r, 2.6, 3.6);
        const s = { x: cp.x + Math.cos(sa) * sd, z: cp.z + Math.sin(sa) * sd };
        resolve(s, 0.4, this.world);
        this.items.push({ id: this.nid(), def: Math.floor(r() * ITEMS.length), x: s.x, z: s.z, active: true, respawn: 0 });
      }
      const la = range(r, 0, Math.PI * 2), ld = range(r, 2.8, 3.8);
      this.dropLoot(cp.x + Math.cos(la) * ld, cp.z + Math.sin(la) * ld, 18 + Math.round(r() * 30), "Camper's stash");
    }
    // rare super powers — mostly deep-jungle treasures, a couple of mystery spots anywhere
    const powerCount = Math.round(POWER_COUNT * Math.min(af, 1.8)); // still rare, but a bigger arena hides more gems
    for (let i = 0; i < powerCount; i++) {
      let p: { x: number; z: number };
      if (spois.length > 0) {
        // season arenas: a third of the gems wait inside villages, the rest in the open country between them
        if (i % 3 === 0) { const poi = spois[Math.floor(r() * spois.length)]; p = this.spotAround(r, poi.x, poi.z, poi.r * 0.3, poi.r * 0.95); }
        else p = freeSpot(r, this.world, this.M.wallR * 0.3, this.M.wallR - 100);
      } else {
        const jungle = r() < POWER_JUNGLE_SHARE;
        p = freeSpot(r, this.world, jungle ? this.M.farmR + 12 : 10, jungle ? this.M.jungleR - 14 : this.M.farmR - 30);
      }
      this.powers.push({ id: this.nid(), def: i % POWERS.length, x: p.x, z: p.z, active: true, respawn: 0 });
    }
    // driving-license cards — most around town streets, two out in the farmland
    for (let i = 0; i < LICENSE_COUNT; i++) {
      const far = i >= LICENSE_COUNT - 2;
      const p = freeSpot(r, this.world, far ? this.M.cityR + 8 : 14, far ? this.M.farmR - 14 : Math.round(this.M.cityR * 0.6));
      this.licenses.push({ id: this.nid(), x: p.x, z: p.z, active: true });
    }
    // police van fleet — one van per station, parked at its gate
    for (let i = 0; i < this.stations.length; i++) {
      const st = this.stations[i];
      const g = stationGate(st);
      const ix = g.x + Math.sign(st.x) * 4, iz = g.z + Math.sign(st.z) * 4;
      this.vans.push({ id: this.nid(), station: i, x: ix, z: iz, rot: Math.atan2(st.x - ix, st.z - iz), state: "idle", path: [], goal: { x: ix, z: iz }, timer: 0, stallT: 0, rebuilds: 0, prisoner: null });
    }
    // ring-road traffic — two lanes, both directions, the full fleet: buses, pickups,
    // vans & jeeps cruise alongside the family cars
    // 🗺️ seasonal arenas run a kit-bodied fleet (the season renderer draws every
    // car from the polyfork Retro Cars Kit — town-GLB taxis don't stream there)
    for (let i = 0; i < TRAFFIC_COUNT; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      this.traffic.push({
        r: this.M.ringR + (dir > 0 ? -2.7 : 2.7),
        dir,
        a: (i / TRAFFIC_COUNT) * Math.PI * 2,
        sp: 0.034 + (i % 3) * 0.011, // ≈7–12 u/s — quicker than a walking kid, dodgeable when sprinting
        c: (i * 3 + 1) % 8,
        t: this.M.seasonal
          ? SEASON_TRAFFIC[i % SEASON_TRAFFIC.length]
          : i % 4 === 3 ? TAXI_TYPE : VEHICLE_POOL[i % VEHICLE_POOL.length], // 🚕 every 4th ride is a yellow cab
        x: 0, z: 0, rot: 0,
      });
      const t = this.traffic[this.traffic.length - 1];
      const pt = this.ringPt(t.a, t.r, t.dir);
      t.x = pt.x; t.z = pt.z; t.rot = pt.rot;
    }
    // police side: a slice of the civilians become vote-runners (the player hunts THEM)
    this.assignRunners();
    // legacy side: a slice of the civilians scavenge loose cash & haul it to the town square
    this.assignScavengers();
    // bot planes — staggered so a flight is always somewhere in its cycle
    // 🗺️ seasonal arenas have no airport kit — the fleet parks at the capital's
    // east lawn (open plaza edge) and cycles from there
    const seasonal = this.M.seasonal;
    for (let i = 0; i < (seasonal ? 0 : PLANE_COUNT); i++) { // season arenas have no airport kit: no planes, so no invisible solid colliders
      const slot = i % 3;
      const ax = seasonal ? 60 + slot * 24 : AIRPORT.terminal.x - 26 + slot * 22;
      const az = seasonal ? -70 : AIRPORT.apronZ;
      this.planes.push({
        id: this.nid(), c: (i * 2 + 1) % PLANE_COLORS.length,
        x: ax, z: az, alt: 0,
        hdg: 0, pitch: 0, spd: 0,
        mode: "parked", t: 2.5 + i * 7 + r() * 6,
        slot, wx: ax, wz: az, walt: 0,
        arcR: 340, arcDir: 1, arcA: 0, arcLeft: 0,
        propT: 0,
      });
    }
    // ✈️ grounded planes are SOLID — three fuselage discs follow each airliner so
    // kids, bots and cars bounce off parked / taxiing / rolling planes instead of
    // ghosting straight through them. Discs fold away while the plane is airborne.
    this.planeCols = this.planes.map((pl, pi) =>
      PLANE_DISCS.map((d) => addDynamicCircle(this.world, {
        x: pl.x + Math.cos(pl.hdg) * d.off,
        z: pl.z + Math.sin(pl.hdg) * d.off,
        r: d.r, plane: pi, air: false,
      })),
    );
    // nudge any pickup that landed on the rim of a wall, tree or car clear of it (same result on every client)
    for (const o of [...this.toolEnts, ...this.powers, ...this.items, ...this.licenses]) { const q = { x: o.x, z: o.z }; for (let k = 0; k < 4; k++) resolve(q, 0.9, this.world); const w = { x: q.x, z: q.z }; resolve(w, 0.5, this.world); if (Math.abs(w.x - q.x) > 0.04 || Math.abs(w.z - q.z) > 0.04) { const s = this.spotAround(mulberry32(Math.floor(Math.abs(o.x * 7 + o.z * 13)) + 5), o.x, o.z, 3, 30); q.x = s.x; q.z = s.z; } o.x = q.x; o.z = q.z; }
  }

  /* ---------------- bot planes ---------------- */
  /** Turn `hdg` toward `want` at a capped rate, returning the new heading. */
  private steerHdg(hdg: number, want: number, maxTurn: number): number {
    let dh = ((want - hdg + Math.PI) % TAU + TAU) % TAU - Math.PI;
    if (dh > maxTurn) dh = maxTurn;
    if (dh < -maxTurn) dh = -maxTurn; // ✈️ was `= maxTurn` — left turns clamped to a full-RIGHT turn, sending taxis into loops
    return hdg + dh;
  }

  /* ✈️ ATC FLIGHT CYCLE — the step-by-step plan every bot airliner follows.
   * A single runway lock (`runwayBy`) guarantees ONE plane on the tarmac at a
   * time, so flights can never roll into each other on the ground:
   *
   *  DEPARTURE
   *   1. PARKED    — nose-in at its apron stand. When the turn-around expires it
   *                  REQUESTS the runway: if another plane holds it, the plane
   *                  stays parked and retries every ~1.2s (engines stay cold).
   *   2. TAXI      — cleared! Taxi stand → staging point short of the threshold
   *                  → line up on the centreline facing east.
   *   3. ROLL      — take-off roll: accelerate down the runway, rotate at VR.
   *   4. CLIMB     — lift off past the east threshold, gear up, climb STRAIGHT
   *                  OUT (away from downtown) until above every rooftop, then
   *                  RELEASE the runway for the next flight.
   *  EN ROUTE
   *   5. JOIN ARC  — curve onto a clean cruise circle around the whole city at
   *                  the plane's own altitude (per-slot vertical separation).
   *   6. CRUISE    — circle ~1.2–2.3 laps sightseeing.
   *  ARRIVAL
   *   7. REQUEST   — laps done: if the runway is busy the plane KEEPS CIRCLING
   *                  (extended holding arcs) until the runway is handed over.
   *   8. JOIN FINAL — cleared to land: fly to the approach gate west of the
   *                  field, staying at cruise altitude over the city.
   *   9. FINAL     — descend over the runway fence, flare, touch down in the
   *                  touchdown zone (the same lock that kept departures waiting
   *                  guarantees nobody is rolling under it).
   *  10. ROLLOUT   — brake to taxi speed past the east end.
   *  11. TAXI BACK — turn off south, RELEASE the runway once clear of the
   *                  strip, then taxi the apron back to its stand → PARKED. */
  private updatePlanes(dt: number) {
    for (let pi = 0; pi < this.planes.length; pi++) {
      const pl = this.planes[pi];
      if (this.ambientMirror) {
        // 🌐 guest mirror — the HOST flies this fleet: extrapolate the mirrored
        // pose between 2 Hz packets, spin props, keep the fuselage discs glued;
        // the local ATC state machine below stays dark.
        const pv = this.planeNetPrev.get(pi);
        if (pv) {
          pl.x += pv.vx * dt;
          pl.z += pv.vz * dt;
          pl.alt = Math.max(0, pl.alt + pv.valt * dt);
          pl.hdg += pv.vh * dt;
        }
        pl.propT += dt * (pl.alt > 0.5 ? 12 : 0.6);
        const wantPitchM = pv ? (pv.valt > 2 ? 0.14 : pv.valt < -2 ? -0.1 : 0) : 0;
        pl.pitch += clamp(wantPitchM - pl.pitch, -0.4 * dt, 0.4 * dt);
      } else {
      pl.propT += dt * (pl.mode === "parked" ? 0.6 : 9 + pl.spd * 0.35);
      switch (pl.mode) {
        case "parked": {
          pl.t -= dt;
          if (pl.t <= 0) {
            // step 1 — request take-off clearance: hold at the stand while ANY
            // other plane owns the runway (it may be taxiing, rolling or landing)
            if (this.runwayBy !== -1 && this.runwayBy !== pi) { pl.t = 1.2; break; }
            this.runwayBy = pi;
            // push back: taxi to a staging point just south of the runway threshold —
            // the dogleg (staging → threshold → line-up) makes the plane face east for the roll
            pl.mode = "taxi";
            pl.wx = AIRPORT.rx0; pl.wz = AIRPORT.rz + 10; pl.walt = 0;
          }
          break;
        }
        case "taxi": {
          pl.spd = PLANE_TAXI_SPD;
          const d = Math.hypot(pl.wx - pl.x, pl.wz - pl.z);
          if (d < 6) {
            if (pl.wz !== AIRPORT.rz) {
              // staging reached — line up on the runway heading east
              pl.wx = AIRPORT.rx0 + 44; pl.wz = AIRPORT.rz;
            } else {
              pl.mode = "roll"; pl.spd = 2;
            }
          } else {
            pl.hdg = this.steerHdg(pl.hdg, Math.atan2(pl.wz - pl.z, pl.wx - pl.x), PLANE_TURN_TAXI * dt);
            pl.x += Math.cos(pl.hdg) * pl.spd * dt;
            pl.z += Math.sin(pl.hdg) * pl.spd * dt;
          }
          break;
        }
        case "roll": {
          // take-off roll: accelerate down the runway (firmly realigning east), lift off past the far end
          pl.hdg = this.steerHdg(pl.hdg, 0, 0.9 * dt);
          pl.spd = Math.min(PLANE_VR + 6, pl.spd + 9.5 * dt);
          pl.x += Math.cos(pl.hdg) * pl.spd * dt;
          pl.z += Math.sin(pl.hdg) * pl.spd * dt;
          if (pl.x > AIRPORT.rx1 - 4) { pl.mode = "climb"; }
          break;
        }
        case "climb": {
          pl.spd = Math.min(PLANE_CRUISE_SPD + 2, pl.spd + 4 * dt);
          pl.alt = Math.min(PLANE_CALT + pl.slot * 9, pl.alt + PLANE_CLIMB * dt);
          // keep flying STRAIGHT OUT (away from town) until safely above every
          // rooftop — banking back at low altitude used to fly the plane right
          // through the 30-tall control tower; above PLANE_ROOF_SAFE (and past
          // the mountain-wall guard) it curves back toward the city
          const rr = Math.hypot(pl.x, pl.z);
          const want = pl.alt >= PLANE_ROOF_SAFE || rr > 560 ? Math.atan2(-pl.z, -pl.x) : Math.atan2(pl.z, pl.x);
          pl.hdg = this.steerHdg(pl.hdg, want, PLANE_TURN_AIR * 1.15 * dt);
          pl.x += Math.cos(pl.hdg) * pl.spd * dt;
          pl.z += Math.sin(pl.hdg) * pl.spd * dt;
          // step 4 — once safely above every rooftop the runway is free again:
          // hand it back so the next departure (or arrival) can start
          if (pl.alt >= PLANE_ROOF_SAFE) this.releaseRunway(pi);
          if (pl.alt >= PLANE_CALT + pl.slot * 9 - 0.5) {
            pl.mode = "joinArc"; // steer onto a clean circle around the city
            pl.arcR = 336 + this.rnd() * 96;
          }
          break;
        }
        case "joinArc": {
          // chase the radially-nearest point of the cruise circle centred on the map
          pl.spd = PLANE_CRUISE_SPD;
          const ap = Math.atan2(pl.z, pl.x);
          const tx = Math.cos(ap) * pl.arcR, tz = Math.sin(ap) * pl.arcR;
          const d = Math.hypot(tx - pl.x, tz - pl.z);
          pl.hdg = this.steerHdg(pl.hdg, Math.atan2(tz - pl.z, tx - pl.x), PLANE_TURN_AIR * dt);
          pl.x += Math.cos(pl.hdg) * pl.spd * dt;
          pl.z += Math.sin(pl.hdg) * pl.spd * dt;
          if (d < 10) {
            pl.mode = "cruise";
            pl.arcA = ap;
            // pick the arc direction whose tangent needs the smaller turn
            const dhPos = Math.abs(((ap + Math.PI / 2 - pl.hdg + Math.PI) % TAU + TAU) % TAU - Math.PI);
            const dhNeg = Math.abs(((ap - Math.PI / 2 - pl.hdg + Math.PI) % TAU + TAU) % TAU - Math.PI);
            pl.arcDir = dhPos <= dhNeg ? 1 : -1;
            pl.arcLeft = Math.PI * (2.4 + this.rnd() * 2.2); // ~1.2–2.3 laps
          }
          break;
        }
        case "cruise": {
          const w = (pl.spd / pl.arcR) * dt;
          pl.arcA += pl.arcDir * w;
          pl.arcLeft -= w;
          pl.x = Math.cos(pl.arcA) * pl.arcR;
          pl.z = Math.sin(pl.arcA) * pl.arcR;
          pl.hdg = pl.arcA + pl.arcDir * (Math.PI / 2);
          if (pl.arcLeft <= 0) {
            // step 7 — request landing clearance: while the runway is busy the
            // plane KEEPS CIRCLING (an extended holding arc) and asks again —
            // it will never start a final while someone rolls or lands
            if (this.runwayBy !== -1 && this.runwayBy !== pi) {
              pl.arcLeft = 0.55 + this.rnd() * 0.9; // hold: another ~quarter–half lap
              break;
            }
            this.runwayBy = pi; // cleared to land — the runway is ours until off the strip
            pl.mode = "joinFinal";
            // stay at cruise altitude while crossing back to the entry fix well
            // west of the field — the descent only happens down the centreline
            pl.wx = AIRPORT.rx0 - 150; pl.wz = AIRPORT.rz; pl.walt = PLANE_CALT;
          }
          break;
        }
        case "joinFinal": {
          pl.spd = PLANE_APPR_SPD;
          const d = Math.hypot(pl.wx - pl.x, pl.wz - pl.z);
          pl.alt += clamp(pl.walt - pl.alt, -12 * dt, 8 * dt);
          if (d < 16) {
            pl.mode = "final";
            pl.wx = AIRPORT.rx0 + 34; pl.wz = AIRPORT.rz; pl.walt = 0;
          } else {
            pl.hdg = this.steerHdg(pl.hdg, Math.atan2(pl.wz - pl.z, pl.wx - pl.x), PLANE_TURN_AIR * dt);
            pl.x += Math.cos(pl.hdg) * pl.spd * dt;
            pl.z += Math.sin(pl.hdg) * pl.spd * dt;
          }
          break;
        }
        case "final": {
          // Two-stage landing: (a) sweep onto the extended centreline FIRST —
          // planes can arrive at the entry fix on ANY heading (the cruise arc
          // ends anywhere) — and only once lined up EASTBOUND (hdg ≈ 0, not
          // merely |sin hdg| small: a westbound crosser used to read as
          // "aligned" and touch down flying the wrong way) does (b) start the
          // steady glide — gated by glide distance (≈ alt × 26/11 u) so the
          // predicted touchdown ALWAYS lands inside the strip, clear of BOTH
          // thresholds (east gate rx1-8, west gate rx0+8 — a plane that crosses
          // the entry fix already low on the centreline used to start its glide
          // too early and drop short of the west threshold). Nothing descends
          // until lined up AND the math lands on the runway.
          const hd = ((pl.hdg + Math.PI) % TAU + TAU) % TAU - Math.PI;
          const glided = (pl.alt * PLANE_APPR_SPD) / 11;
          const aligned = Math.abs(pl.z - AIRPORT.rz) < 7 && Math.abs(hd) < 0.35
            && pl.x + glided >= AIRPORT.rx0 + 8 && pl.x + glided <= AIRPORT.rx1 - 8;
          if (aligned) {
            // stage (b) — straight approach down the centreline
            pl.hdg = this.steerHdg(pl.hdg, 0, PLANE_TURN_AIR * 0.9 * dt);
            pl.z += (AIRPORT.rz - pl.z) * Math.min(1, 1.6 * dt);
            pl.x += Math.cos(pl.hdg) * pl.spd * dt;
            pl.z += Math.sin(pl.hdg) * pl.spd * dt;
            // steady glide slope (11 u/s × ~6s ≈ 156u of descent)
            pl.alt = Math.max(0, pl.alt - Math.max(11, pl.alt * 0.15) * dt);
            // 🛩️ defensive: descending but somehow past the strip — climb out
            if (pl.x > AIRPORT.rx1 + 6 && pl.alt > 5) {
              pl.mode = "climb";
              pl.arcR = 336 + this.rnd() * 96;
              break;
            }
          } else {
            // stage (a) — converge onto the extended centreline, altitude held
            const aimX = Math.max(pl.x + 65, AIRPORT.rx0 + 20);
            pl.hdg = this.steerHdg(pl.hdg, Math.atan2(AIRPORT.rz - pl.z, aimX - pl.x), PLANE_TURN_AIR * 1.5 * dt);
            pl.x += Math.cos(pl.hdg) * pl.spd * dt;
            pl.z += Math.sin(pl.hdg) * pl.spd * dt;
            // 🛩️ go-around safety: somehow past the runway end and still not
            // lined up — climb back out, rejoin the cruise arc and try again
            // (the lock releases above roof-safe altitude, exactly like a climb)
            if (pl.x > AIRPORT.rx1 + 10 && pl.alt > 5) {
              pl.mode = "climb";
              pl.arcR = 336 + this.rnd() * 96;
              break;
            }
          }
          if (pl.alt <= 0.05) {
            pl.mode = "rollout"; pl.t = 0; pl.alt = 0;
          }
          break;
        }
        case "rollout": {
          pl.spd = Math.max(PLANE_TAXI_SPD, pl.spd - 8 * dt);
          pl.x += Math.cos(pl.hdg) * pl.spd * dt;
          pl.z += Math.sin(pl.hdg) * pl.spd * dt;
          if (pl.spd <= PLANE_TAXI_SPD + 0.1 || pl.x > AIRPORT.rx1 + 20) {
            pl.mode = "taxiBack";
            // step 11 first leg — turn OFF the runway onto the apron service
            // strip (the lane between the runway edge and the parked row)
            pl.wx = pl.x; pl.wz = AIRPORT.rz + 11.5; pl.walt = 0;
          }
          break;
        }
        case "taxiBack": {
          pl.spd = PLANE_TAXI_SPD;
          const d = Math.hypot(pl.wx - pl.x, pl.wz - pl.z);
          const ax = AIRPORT.terminal.x - 26 + pl.slot * 22;
          // hand the runway back once we're off the strip and swinging into
          // our slot — a waiting departure may then line up behind us
          if (pl.z > AIRPORT.rz + 22) this.releaseRunway(pi);
          if (d < 6) {
            if (pl.wz < AIRPORT.apronZ) {
              if (Math.abs(pl.wx - ax) > 2) {
                // leg 2 — westbound along the service strip (south of the
                // runway, north of the parked row's fuselages) to our stand
                pl.wx = ax; pl.wz = AIRPORT.rz + 11.5;
              } else {
                // leg 3 — hop north into our own parking slot
                pl.wx = ax; pl.wz = AIRPORT.apronZ;
              }
            } else {
              pl.mode = "parked";
              pl.t = 5 + this.rnd() * 10;   // random turn-around before the next flight
              pl.hdg = 0; pl.pitch = 0; pl.spd = 0;
              pl.x = pl.wx; pl.z = pl.wz;
            }
          } else {
            pl.hdg = this.steerHdg(pl.hdg, Math.atan2(pl.wz - pl.z, pl.wx - pl.x), PLANE_TURN_TAXI * dt);
            pl.x += Math.cos(pl.hdg) * pl.spd * dt;
            pl.z += Math.sin(pl.hdg) * pl.spd * dt;
          }
          break;
        }
      }
      // visual pitch: nose up while climbing, down on approach, level elsewhere
      const wantPitch = pl.mode === "climb" ? 0.16 : pl.mode === "final" && pl.alt > 2 ? -0.1 : pl.mode === "roll" ? 0.05 : 0;
      pl.pitch += clamp(wantPitch - pl.pitch, -0.4 * dt, 0.4 * dt);
      } // ✈️ end of the local-ATC branch — guests mirror the host's fleet instead
      // ✈️ ATC safety net — the runway holder must always be in a runway phase.
      // If a holder ever ends up parked or cruising (impossible by design, but
      // cheap to prove wrong) the lock self-releases instead of dead-locking.
      // (guests skip it — the host's fleet holds the locks, guests just watch)
      if (!this.ambientMirror && this.runwayBy >= 0 && this.runwayBy < this.planes.length) {
        const hold = this.planes[this.runwayBy];
        if (hold.mode === "parked" || hold.mode === "cruise" || hold.mode === "joinArc") this.runwayBy = -1;
      }

      // ✈️ drag the fuselage discs along the body — airborne planes fold their
      // colliders away so kids can play right underneath a cruising airliner.
      // Parked planes never move but the refresh is near-free, so it runs always
      // (keeps the discs glued even across the taxiBack → parked snap).
      const cols = this.planeCols[pi];
      if (cols) {
        const solid = pl.alt < 2.5;
        const fx = Math.cos(pl.hdg), fz = Math.sin(pl.hdg);
        for (let k = 0; k < cols.length; k++) {
          const c = this.world.circles[cols[k]];
          if (!c) continue;
          c.x = pl.x + fx * PLANE_DISCS[k].off;
          c.z = pl.z + fz * PLANE_DISCS[k].off;
          c.air = !solid;
          refreshCarCircle(this.world, cols[k]); // discs hop grid cells like a driven car's axles
        }
      }
    }
  }

  /* ---------------- lifecycle ---------------- */
  /**
   * Police side: promote a spread of civilians into vote-runners (protest marchers
   * keep marching). The join-bot is ALWAYS the first runner — the officer gets a
   * live target right at their site — and the rest are picked on a wide stride so
   * runners start scattered instead of stacked in one corner of the city.
   */
  private assignRunners() {
    if (this.side !== "police") return;
    let made = 0;
    const comp = this.civs.find((c) => c.companion);
    if (comp) { comp.runner = true; comp.timer = range(this.rnd, 2, 6); made++; }
    const stride = Math.max(1, Math.floor(this.civs.length / (RUNNER_COUNT + 1)));
    const off = Math.floor(this.rnd() * this.civs.length);
    for (let k = 0; k < this.civs.length && made < RUNNER_COUNT; k++) {
      const c = this.civs[(off + k * stride) % this.civs.length];
      if (c.protest || c.runner) continue;
      c.runner = true;
      c.timer = range(this.rnd, 2, 14); // staggered shift starts — deliveries trickle in, never a stampede
      made++;
    }
  }

  /**
   * Protester side: promote a spread of civilians into vote SCAVENGERS — bots that
   * notice loose cash piles, grab them and RUN them over to the town square on the main
   * road (the player delivers to the plaza; the bots gather loot into a lively
   * camp market). Stride-picked so they start spread across the whole city.
   */
  private assignScavengers() {
    for (const c of this.civs) { c.scav = false; c.pauseT = 0; }
    if (this.side !== "protester" || this.horror) return; // 💰 7Nights: nobody hauls votes — the cash rush is the player's game
    let made = 0;
    const comp = this.civs.find((c) => c.companion);
    if (comp) { comp.scav = true; made++; }
    const stride = Math.max(1, Math.floor(this.civs.length / (SCAVENGER_COUNT + 1)));
    const off = Math.floor(this.rnd() * this.civs.length);
    for (let k = 0; k < this.civs.length && made < SCAVENGER_COUNT; k++) {
      const c = this.civs[(off + k * stride) % this.civs.length];
      if (c.protest || c.runner || c.scav) continue;
      c.scav = true;
      c.pauseT = range(this.rnd, 0, 6); // staggered "leaving home" times
      made++;
    }
  }

  start() {
    this.running = true;
    this.toast(`🌙 Welcome, ${this.playerName}. ${PLAYERS_TOTAL} souls enter the 7 nights — police squad among them — each dusk, HALF turn. One walks out.`, "info");
    this.toast("🧱 THE ZONE: a WHITE circle on your map marks the next safe zone. After every night the blue wall closes in on it — stay inside the circle or your life drains!", "info");
    this.toast("💰 Cash piles lie around town — scoop them up! The fallen drop their purses… first one there is richer.", "info");
    this.toast("☀️ DAY: chop trees (🪓 + F), smash rocks (🔨 + F), build defenses (🔧 + B). Find arms around town — press G to open your pack!", "info");
    this.toast("⚠️ DUSK: sirens howl… SEVERAL of us turn. Names vanish in the dark! NIGHT: the pack hunts. Hide, run… or FIGHT (🗡️ + F).", "info");
  }
  setToast(fn: ToastFn) { this.rawToast = fn; }

  /** Every event funnels through here — while the player is personally paused
   *  the feed is ALSO journaled so the welcome-back report can replay it.
   *  📣 ONLY REQUIRED NOTIFICATIONS: an identical message inside 3.5s is a
   *  duplicate — dropped (the wall-drain reminder re-fires every 4.5s, the
   *  already-own-a-tool reminder every 5s; both stay clear of the window). */
  toast(msg: string, kind: "info" | "good" | "bad" = "info") {
    const now = performance.now() / 1000;
    if (msg === this.lastToastMsg && now - this.lastToastT < 3.5) return;
    this.lastToastMsg = msg; this.lastToastT = now;
    if (this.personalPause && this.pauseLog.length < 60) this.pauseLog.push({ msg, kind });
    this.rawToast(msg, kind);
  }

  /** ⏸ flip the PERSONAL pause — the town keeps living, only you step out.
   *  Entering starts a fresh journal for the welcome-back report. */
  setPersonalPause(v: boolean) {
    if (v === this.personalPause) return;
    this.personalPause = v;
    if (v) this.pauseLog = [];
  }

  /* ------------ 👀 free-cam spectate — dead souls watch the town ------------ */

  /** Every living soul the free cam can hop to (bots + real remote players). */
  private specTargets(): { key: string; x: number; z: number; y: number; name: string; real: boolean }[] {
    const out: { key: string; x: number; z: number; y: number; name: string; real: boolean }[] = [];
    // real players first (a stable order by seat), then the bots — the cycle is the same on every press
    for (const r of [...this.remotes].sort((a, b) => a.slot - b.slot)) {
      if (r.alive) out.push({ key: `r${r.slot}`, x: r.x, z: r.z, y: r.y, name: r.name, real: true });
    }
    const ship = this.deploy || this.shipU < this.shipPathLen() ? this.deployShipPose() : null;
    for (const c of this.crew) {
      if (!c.alive) continue;
      const d = c.drop;
      if (d && d.ph === "ship") { if (ship) out.push({ key: `c${c.id}`, x: ship.x, z: ship.z, y: ship.y, name: c.name, real: false }); continue; }
      if (d) { out.push({ key: `c${c.id}`, x: d.x, z: d.z, y: d.y, name: c.name, real: false }); continue; }
      out.push({ key: `c${c.id}`, x: c.x, z: c.z, y: this.M.terrain(c.x, c.z), name: c.name, real: false });
    }
    return out;
  }
  /** Enter free cam — the camera detaches from your corpse and follows the living.
   *  auto=true when the engine starts it on its own right after the death cinematic. */
  startSpectate(auto = false) {
    if (!this.lost) return; // only taken souls may wander the town unseen
    this.spectating = true;
    this.specKey = "";
    this.specSwapT = SPEC_SWAP_S;
    // watch a real player first when there is one, otherwise a random bot
    const ts = this.specTargets();
    const real = ts.filter((t) => t.real);
    const pool = real.length ? real : ts;
    if (pool.length) { const pick = pool[Math.floor(Math.random() * pool.length)]; this.specKey = pick.key; this.specName = pick.name; }
    this.toast(auto
      ? "👀 You are out. Watching the others now: ← → / A D switch player · Esc main menu."
      : "👀 Watching the others: ← → / A D switch player · Esc main menu.", "info");
  }
  /** Leave free cam (back to the death recap menu). */
  stopSpectate() { this.spectating = false; }
  /** Hop to the next (dir = 1) or previous (dir = -1) living soul: the same order every press. */
  stepSpec(dir: 1 | -1) {
    const ts = this.specTargets();
    if (!ts.length) { this.specName = ""; return; }
    const i = ts.findIndex((t) => t.key === this.specKey);
    const pick = ts[i < 0 ? (dir > 0 ? 0 : ts.length - 1) : (i + dir + ts.length) % ts.length];
    this.specKey = pick.key;
    this.specName = pick.name;
    this.specSwapT = SPEC_SWAP_S;
  }
  nextSpec() { this.stepSpec(1); }
  prevSpec() { this.stepSpec(-1); }
  /** Where the free cam should float right now (null = nobody left alive). */
  specFocus(): { x: number; z: number; y: number; name: string } | null {
    if (!this.spectating) return null;
    const ts = this.specTargets();
    if (!ts.length) { this.specName = ""; return null; }
    const cur = ts.find((t) => t.key === this.specKey);
    if (cur) { this.specName = cur.name; return cur; }
    this.stepSpec(1); // our soul just went down: hop to the next one
    return ts.find((t) => t.key === this.specKey) ?? null;
  }

  /* ---------------- ✈️ THE DROP — flight path, jump, freefall, chute ---------------- */

  /** 🎲 derive the DETERMINISTIC dropship flight path from the master match
   *  seed. A dedicated rng stream (main gameplay stream untouched) picks the
   *  crossing angle; the ship flies a full diameter through the city from one
   *  wall-side to the other. Same seed → same line on every client, so every
   *  screen watches the same plane cross the same island (PUBG's shared flight
   *  path, computed locally instead of streamed). */
  private rollDropPath() {
    const seed = this.rngSeed ?? MASTER_MATCH_SEED;
    const r = mulberry32(seed ^ 0x44521f0);
    const a = r() * Math.PI * 2;
    const cx = Math.cos(a) * this.M.dropOuter, cz = Math.sin(a) * this.M.dropOuter;
    this.deployPath = { x0: cx, z0: cz, x1: -cx, z1: -cz };
    // 🪂 precompute where the AFK auto-drop fires: the path distance on the
    // EXIT leg (past the mid-point) where the ship crosses AUTO_EJECT_R.
    // |P0 + dir·u|² = R²  →  u² + 2(P0·dir)u + |P0|² − R² = 0, take the
    // larger root (the exit-side crossing; the entry one sits before the apex).
    const L = Math.hypot(this.deployPath.x1 - this.deployPath.x0, this.deployPath.z1 - this.deployPath.z0) || 1;
    const dx = (this.deployPath.x1 - this.deployPath.x0) / L, dz = (this.deployPath.z1 - this.deployPath.z0) / L;
    const b = 2 * (cx * dx + cz * dz);
    const c = cx * cx + cz * cz - this.M.autoEjectR * this.M.autoEjectR;
    const disc = b * b - 4 * c;
    const root = disc > 0 ? (-b + Math.sqrt(disc)) / 2 : L;
    this.autoDropU = Math.min(L, Math.max(0, root));
  }

  /** full length of the flight line (u) */
  private shipPathLen(): number {
    const p = this.deployPath;
    return p ? Math.hypot(p.x1 - p.x0, p.z1 - p.z0) || 1 : 1;
  }

  /** 🪂 seconds until the AFK auto-drop ejects an idle rider (0 once past it
   *  or off the ship) — the HUD banner counts it down live. */
  autoDropSeconds(): number {
    if (!this.deployPath || this.deploy?.phase !== "ship") return 0;
    return Math.max(0, (this.autoDropU - this.shipU) / DROP_SPEED);
  }

  /** ✈️ the dropship pose for the renderer — live for the WHOLE crossing (the
   *  ship flies on after the rider bails, so the airframe + the map marker
   *  stay up until it exits the far side). Heading follows the flight path;
   *  the fuselage banks nothing — a steady troop lift.
   *  rot is a three.js heading for a NOSE-ALONG-+Z model (polyfork kit aircraft
   *  are authored nose +Z): rotation.y = atan2(dx, dz) points +Z along the
   *  travel direction (dx, dz) = (x1−x0, z1−z0), i.e. nose at the far end.
   *  (The old formula pointed +Z BACK along the line — the primitive ship flew
   *  sideways; the real model now flies nose-first.) */
  deployShipPose(): { x: number; z: number; y: number; rot: number } | null {
    if (!this.deployPath) return null;
    const path = this.deployPath;
    const L = this.shipPathLen();
    if (this.shipU >= L) return null; // the ship has crossed the island — gone
    const t = Math.min(1, this.shipU / L);
    return {
      x: path.x0 + (path.x1 - path.x0) * t,
      z: path.z0 + (path.z1 - path.z0) * t,
      y: this.M.dropAlt,
      rot: Math.atan2(path.x1 - path.x0, path.z1 - path.z0), // nose points at the far end
    };
  }

  /** 🪂 SPACE aboard the ship — jump! (queueJump routes here; the ship also
   *  auto-ejects idle riders just before the mountains so an AFK ride always
   *  ends on playable ground, never out past the wall on the peaks.) */
  private jumpFromShip(auto = false) {
    const d = this.deploy;
    if (!d || d.phase !== "ship" || !this.deployPath) return;
    d.phase = "fall";
    d.vy = -5;
    d.jumped = true;
    sfx.jumpOut(); // 🚪 the ramp opens — slipstream roar
    const path = this.deployPath;
    const L = Math.hypot(path.x1 - path.x0, path.z1 - path.z0) || 1;
    // inherit the ship's momentum — the leap arcs forward before gravity takes
    // over (the AFK auto-drop just steps out: a gentle nudge keeps them on the
    // last playable ground BEFORE the mountains instead of drifting to the rim)
    const k = auto ? 0.12 : 0.45;
    this.player.vx = ((path.x1 - path.x0) / L) * DROP_SPEED * k;
    this.player.vz = ((path.z1 - path.z0) / L) * DROP_SPEED * k;
    if (auto) {
      this.toast("🪂 End of the route — you were dropped off before the mountains. The chute pops low!", "info");
    } else {
      sfx.jump();
      this.toast("🪂 FREEFALL! Steer with WASD or the arrows. SPACE opens the chute, or it opens itself low.", "info");
    }
  }

  /** ✈️🪂 the deployment state machine — runs INSTEAD of normal body physics
   *  while `deploy` is live. Ship ride → freefall → parachute → touchdown. */
  private stepDeploy(dt: number) {
    const d = this.deploy;
    const path = this.deployPath;
    const p = this.player;
    if (!d || !path) { this.deploy = null; return; }
    if (d.phase === "ship") {
      // ride the shared flight line — every client computes the SAME pose
      this.shipU += DROP_SPEED * dt;
      const L = this.shipPathLen();
      const t = Math.min(1, this.shipU / L);
      p.x = path.x0 + (path.x1 - path.x0) * t;
      p.z = path.z0 + (path.z1 - path.z0) * t;
      p.y = this.M.dropAlt;
      p.vx = 0; p.vz = 0; p.vy = 0;
      p.face = Math.atan2(path.x1 - path.x0, path.z1 - path.z0);
      p.sprinting = false;
      // 🪂 AFK auto-drop — the ride always ends on playable ground: once the
      // ship is past the island mid-point and closes on the map edge, eject
      // BEFORE the mountain band (the old end-of-line eject at r = 760 spilled
      // idle skydivers past the wall, straight onto the peaks).
      if (t >= 0.5 && (Math.hypot(p.x, p.z) >= this.M.autoEjectR || t >= 1)) this.jumpFromShip(true);
      return;
    }
    // falling / under canopy — WASD steering relative to the camera yaw.
    // 🧍🪂 ROOF-AWARE SURFACE: the ground below is the higher of the terrain and
    // the tallest standable roof under our boots (buildings carry standable
    // `top`s — see worldgen). The chute pops and TOUCHES DOWN on rooftops
    // instead of sailing through them and landing inside the walls.
    const ground = Math.max(this.M.terrain(p.x, p.z), standTopAt(this.world, p.x, p.z, p.y, 0.02));
    const f = this.personalPause || this.lost ? 0 : this.input.f;
    const rr = this.personalPause || this.lost ? 0 : this.input.r;
    const h0 = p.y - ground;
    // 🪂 the flare: the last units under canopy bleed off the glide too, so you step out of the sky
    const drift = d.phase === "fall" ? FREEFALL_DRIFT : CHUTE_DRIFT * (0.5 + 0.5 * Math.min(1, Math.max(0, h0) / CHUTE_FLARE_H));
    const sy = Math.sin(this.input.yaw), cy = Math.cos(this.input.yaw);
    // forward = (−sin yaw, −cos yaw) · right = (cos yaw, −sin yaw) — camera convention
    const tvx = (f * -sy + rr * cy) * drift;
    const tvz = (f * -cy + rr * -sy) * drift;
    const steerK = Math.min(1, dt * (d.phase === "fall" ? 2.2 : 3.6));
    p.vx += (tvx - p.vx) * steerK;
    p.vz += (tvz - p.vz) * steerK;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    // 🧱 skydivers SLIDE around rooftops, walls, towers and tree trunks instead
    // of clipping straight through them (feet-above-top skips standable roofs —
    // glide over an eave and touch down ON it; drift into a wall and slide down it)
    resolve(p, 0.45, this.world, -1, p.y);
    // keep the dive inside the playable disc (the wall does not catch skydivers)
    const rad = Math.hypot(p.x, p.z);
    if (rad > this.M.wallR - 30) {
      const k = (this.M.wallR - 30) / rad;
      p.x *= k; p.z *= k;
    }
    // smoothed steering read: the body leans into a dive and banks into a turn
    d.fw = (d.fw ?? 0) + (f - (d.fw ?? 0)) * Math.min(1, dt * 5);
    d.bk = (d.bk ?? 0) + (rr - (d.bk ?? 0)) * Math.min(1, dt * 4);
    if (d.phase === "fall") {
      d.ft = (d.ft ?? 0) + dt;
      d.vy = Math.max(-FREEFALL_VMAX, d.vy - GRAVITY * dt * 1.35);
      // no Space pressed: the pack opens by itself at a safe height
      if (p.y + d.vy * dt - ground <= CHUTE_AUTO_ALT) this.openChute("auto");
    } else {
      const flare = Math.min(1, Math.max(0, h0) / CHUTE_FLARE_H); // 0 on the ground, 1 above the flare band
      const want = -(CHUTE_FLARE_VY + (CHUTE_VY - CHUTE_FLARE_VY) * flare);
      d.vy += (want - d.vy) * Math.min(1, dt * 2.6);
    }
    p.y += d.vy * dt;
    if (p.y > ground) {
      if (d.phase === "fall") {
        // belly-to-earth: the body faces where the camera looks, so strafing never spins it
        let df = this.input.yaw + Math.PI - p.face; df = Math.atan2(Math.sin(df), Math.cos(df));
        p.face += df * Math.min(1, dt * 6);
      } else p.face = Math.atan2(p.vx, p.vz) || p.face; // under canopy: face the travel direction
      p.sprinting = false;
      return;
    }
    // 🥾 TOUCHDOWN — boots on the roof (or the dirt), combat state begins (invuln re-armed)
    p.y = ground;
    p.vy = 0;
    p.onGround = true; p.airT = 0; p.jumps = 0; // the body is GROUNDED now — walk pose, ground steering, no stale airtime
    this.squashT = LAND_SQUASH_S;
    sfx.land();
    this.fxQueue.push({ type: "confetti", x: p.x, y: p.y + 0.2, z: p.z, hue: 0.6, kind: "dust", power: 0.35 });
    this.invulnT = LAND_GRACE_S;
    this.deploy = null;
    this.toast("🥾 Landed! Arms, snacks & cash are out there — gear up before dusk!", "good");
  }

  /** 🪂 pull the cord: Space in freefall (after a short grace) or the automatic safe-height pop */
  private openChute(how: "manual" | "auto") {
    const d = this.deploy;
    if (!d || d.phase !== "fall") return;
    d.phase = "chute";
    d.opened = how;
    sfx.chute(); // the canopy snaps open
    this.toast(how === "manual"
      ? "🪂 Chute open! Steer with WASD and glide to your landing."
      : "🪂 Chute opened automatically at a safe height. Steer and land!", "good");
  }
  reset(look: Appearance, gear?: OwnedGear) {
    this.look = look;
    this.side = look.fac;
    this.policePerk = policeOutfitOf(look.fac === "police" ? look.outfit : "").stats;
    // 🌐 rewind the shared RNG to the session seed — a restart-together re-rolls
    // votes/cops from the SAME stream on every client (no per-client drift).
    if (this.rngSeed !== undefined) this.rnd = mulberry32(2024 + (this.rngSeed % 1000000));
    // 🎲 a fresh match drops you somewhere NEW (cops & crew scatter around it)
    this.rollPlayerSpawn();
    this.player = newBody(this.playerSpawn.x, this.playerSpawn.z);
    this.traceBuf = []; this.traceT = 0; this.nightDeaths = []; // fresh forensics per run
    this.hp = 100; this.stamina = 100; this.stars = 0; this.starTimer = 0; this.chased = false;
    this.lifePct = 1; // 🩸 a fresh run starts with a whole body — the dawn mercy resets
    this.crimeReport = null; this.botLootCd = 0; this.botDeathCd = 0; this.msAnnounced = PLAYERS_TOTAL;
    this.lastToastMsg = ""; this.lastToastT = 0; // 📣 the duplicate guard rewinds too
    this.setPersonalPause(false); this.pauseLog = []; this.spectating = false; this.specName = ""; this.specKey = ""; this.autoSpecDone = false;
    this.inv = []; this.hurtT = 0; this.pickupT = 0; this.exhaustedAnnounced = false; this.pocketFullT = 0; this.powerFullT = 0;
    this.invOnceT = 0; this.toolOnceT = 0; this.botDriven.clear();
    this.flipT = 0; this.squashT = 0; this.faintT = 0; this.carHitCd = 0;
    this.downT = 0; this.wasDown = false; this.calmT = 99; // 🚗 knockdown state rewinds too
    this.pvpDowns = 0; // 🥊 the mercy knockdown re-arms on every fresh run
    this.danceOn = false; this.waveT = 0; this.getupT = 0; this.wasFaint = false; this.cheerT = 0; // 🎭 emotes rewind too
    botBrain.session(); // 🧠 fresh observation window — the cross-session memory persists
    this.activePower = null; this.powerT = 0; this.powerPockets = []; this.morphKind = null; this.blinkCd = 0;
    for (const pw of this.powers) { pw.active = true; pw.respawn = 0; }
    this.carriedVotes = []; this.delivered = 0; this.points = 0; this.rescues = 0; this.caughtCount = 0;
    this.snacksEaten = 0; this.powersUsed = 0;
    this.runnerDelivered = 0; this.lost = false; this.catchCd = 0;
    // driving: hop out & re-hide the licenses — but the CARS STAY WHERE THEY ARE!
    // A parked ride is part of the town's story: your joyride parked at your base,
    // a bot's abandoned cruise rusting on a street corner — none of it may
    // teleport back to the dealership just because the week restarted (that was
    // the "my car vanished and reappeared at its parking spot" bug).
    this.hasLicense = false; this.drive = null; this.exitCd = 0; this.driveMsgT = 0;
    this.ride = null; // 🚗 the passenger seat rewinds too
    this.carCoast.clear(); // 🚗 every abandoned coasting drift freezes where it sits
    this.remoteDriven.clear(); // 🌐 mirrored remote cars re-fill from the live stream
    this.netCrewMirror = false; // 🤖 crew mirror re-arms from the live host stream
    this.netPhaseAt = 0; // 🕐 host clock trust re-arms too
    for (const lc of this.licenses) lc.active = true;
    this.detainedT = 0; this.invulnT = 8; this.elapsed = 0; this.won = false; this.lost = false; this.clock = this.previewClock();
    this.arrest = "free"; this.arrestStation = -1; this.playerInVan = false; this.vanNeeded = false;
    /* --- 7 Nights: rewind the story --- */
    this.nightNo = 1; this.phase = "day"; this.phaseT = PHASE_DAY_S;
    this.possessed = []; this.youPossessed = false; this.lastPossessed = []; this.lastClue = null;
    this.zoneLevel = 0; this.zoneFromC = null; this.zoneShrinkAt = 0; this.zoneGraceT = 0; this.outsideWall = false; this.zoneToastCd = 0; this.zoneWasSweeping = false; this.zoneAnnounced = false; this.rollZones(); // 🧱 the wall rewinds too
    this.dawnLeft = 0; this.dawnOutside = false; this.dawnWarnCd = 0; // 🌅 the pre-dawn warning rewinds too
    this.tools = []; this.held = -1; this.res = { wood: 0, rock: 0 };
    this.attackCd = 0; this.accuseCd = 0; this.heartT = 0;
    this.kills = 0; this.accusesRight = 0; this.accusesWrong = 0; this.buildsMade = 0; this.nightsSurvived = 0;
    // fold away build colliders, then restore every static circle to its born radius
    for (const b of this.builds) { const c = this.world.circles[b.ci]; if (c) c.r = 0.02; }
    this.builds = [];
    this.world.circles.forEach((c, gi) => {
      if (c.car !== undefined || c.plane !== undefined) return; // cars/planes manage their own
      c.r = gi < this.circleR0.length ? this.circleR0[gi] : 0.02;
    });
    this.treeHits = new Array(this.world.trees.length).fill(0);
    this.treeThuds.length = 0;
    this.magicQueue.length = 0;
    this.rockHp = new Array(this.world.rocks.length).fill(ROCK_HITS);
    this.felled.clear(); this.brokenRocks.clear(); this.fellVersion++;
    this.fellTimes.clear(); this.fellDir.clear(); this.rockBreakAt.clear();
    this.lastChop = { i: -1, dx: 0, dz: 1 }; this.lastRock = -1;
    for (const te of this.toolEnts) { te.active = true; te.respawn = 0; }
    this.crew = [];
    this.spawnCrew();
    this.replacedKey = ""; // 🌐 crew was rebuilt — let applyBotReplacement free the real-soul chairs again
    // 🌐 net bookkeeping starts clean — the PEOPLE (remotes) stay across resets
    this.mpBeastSlots = [];
    this.netScores.clear();
    for (const r of this.remotes) { r.beast = false; r.alive = true; r.hp = 100; }
    this.zombies = []; this.zRev++; // the dirt is empty — the contest fills it at dusk
    // ⚰️ the graveyard trial resets too — a fresh week means the phantom
    // hearse is locked again and its guardians sleep in their graves
    this.hearseGuards = []; this.hearseGuardRev++; this.hearseUnlocked = false; this.hearseCi = -1;
    for (const an of this.animals) { an.dead = false; an.deadT = 0; an.zombie = false; an.hp = undefined; } // 🐕 a fresh week — every stray lives again
    this.finisherT = 0; this.deathT = 0; // ⚔️🩸 death juice rewinds
    stopDrone(); stopInsects(); // 🦗 the chorus falls silent with the light
    // 🪪 the license is NO LONGER a freebie: every survivor must physically hunt
    // down a glowing 🪪 card (or be handed one by a teammate) before any car starts
    for (const v of this.votes) { v.state = "world"; v.carrierId = undefined; v.respawnT = undefined; v.claimBy = undefined; const p = freeSpot(this.rnd, this.world, 16, Math.round(this.M.farmR - 40)); v.x = p.x; v.z = p.z; }
    for (const it of this.items) { it.active = true; it.respawn = 0; }
    for (const c of this.civs) { c.mode = "wander"; c.vanId = undefined; c.runner = false; c.voteId = undefined; c.pauseT = 0; }
    this.assignRunners();
    this.assignScavengers();
    // send every van home and park it at its gate
    for (const van of this.vans) {
      const st = this.stations[van.station];
      const g = stationGate(st);
      van.x = g.x + Math.sign(st.x) * 4; van.z = g.z + Math.sign(st.z) * 4;
      van.rot = Math.atan2(st.x - van.x, st.z - van.z);
      van.goal = { x: van.x, z: van.z };
      van.path = []; van.timer = 0; van.stallT = 0; van.rebuilds = 0;
      van.state = "idle"; van.prisoner = null;
    }
    // scatter cops away from spawn & calm them down so restarts are fair
    for (const cop of this.cops) {
      const sp = this.safeCopSpot();
      cop.x = sp.x; cop.z = sp.z; cop.vx = cop.vz = 0;
      cop.tx = sp.x; cop.tz = sp.z; cop.mode = "patrol"; cop.alertT = 0; cop.timer = 0;
      cop.targetCiv = undefined; cop.copCd = 0;
    }
    // 🎒 locker gear — everything PURCHASED in the Item Shop spawns with you:
    // belt tools, pocketed gems, hotbar snacks and the VIP license
    if (gear) this.grantLockerGear(gear);
    // 🏪 the garage — every PURCHASED vehicle re-parks beside the fresh drop
    // spot (walk up + press E; the 🪪 license still gates the ignition)
    this.spawnGarageCars(gear);
    // 📸 rebuild the cached HUD snapshot NOW — getHud() returns the constructor-era
    // copy until the loop's next 0.1 s rebuild, so a fresh run's first frames
    // would otherwise hide the 🪪 license badge (and every other granted perk)
    // for a beat — the "purchased the license but the game doesn't show it" moment.
    this.hud = this.buildHud();
    /* --- ✈️ Phase 3: THE DROP — every match opens aboard the shared dropship ---
     * The flight path is deterministic (master seed), the ship crosses the
     * island and every soul jumps when they choose. playerSpawn stays the
     * deterministic scatter anchor for cops/crew; our BODY starts at 62 u
    🏙️ LOBBY ROAM skips the dropship: the player strolls the town plaza
     * (game boot passes mode:"lobby") while the match countdown runs. */
    if (this.mode === "lobby") {
      this.player.x = SPAWN.x; this.player.z = SPAWN.z;
      this.player.y = terrainHeight(SPAWN.x, SPAWN.z);
      this.deploy = null; this.deployPath = null; this.shipU = 0;
      this.running = true;
      return;
    }
    
    if (!this.deployPath) this.rollDropPath();
    this.deploy = { phase: "ship", vy: 0, jumped: false };
    this.shipU = 0;
    this.planBotDrops(); // every contestant rides the ship too, and jumps at their own point on the route
    {
      const pose = this.deployShipPose()!;
      this.player.x = pose.x; this.player.z = pose.z; this.player.y = pose.y;
      this.player.vx = 0; this.player.vz = 0; this.player.vy = 0;
      this.player.face = Math.atan2(this.deployPath!.x1 - this.deployPath!.x0, this.deployPath!.z1 - this.deployPath!.z0);
      this.input.yaw = Math.atan2(this.deployPath!.x0 - this.deployPath!.x1, this.deployPath!.z0 - this.deployPath!.z1); // camera looks ALONG the flight line
      this.input.pitch = 0.52; // eyes down — the island rolls out below
    }
    this.running = true;
  }

  /** 🎒 grant the LOCKER gear — items purchased in the Item Shop spawn with the
   *  player every run, skipping the world hunt but keeping the SAME pickup
   *  rules (one tool per kind, hotbar slot limits, single-use gems). Owned
   *  tools & gems ride the 🎒 wheel (G / right-click), snacks fill the 1–8
   *  hotbar, the VIP license starts the run already collected. */
  private grantLockerGear(gear: OwnedGear) {
    for (const kind of gear.tools) {
      if (this.tools.some((s) => s.kind === kind)) continue; // one per kind, like world pickups
      this.tools.push({ kind, count: 1 });
    }
    if (this.tools.length > 0 && this.held < 0) this.held = 0; // first tool auto-equips
    for (const kind of gear.powers) {
      if (!this.powerPockets.some((d) => POWERS[d]?.kind === kind)) {
        const def = POWERS.findIndex((p) => p.kind === kind);
        if (def >= 0) this.powerPockets.push(def);
      }
    }
    for (const s of gear.snacks) {
      if (!ITEMS[s.def]) continue;
      const slot = this.inv.find((x) => x.def === s.def);
      if (slot) slot.count = Math.min(INV_STACK, slot.count + s.count);
      else if (this.inv.length < INV_SLOTS) this.inv.push({ def: s.def, count: s.count });
    }
    if (gear.license) this.hasLicense = true;
  }

  /* ---------------- 🏪 the SHOP GARAGE — your purchased rides ----------------
   * Every vehicle bought in the Item Shop spawns PARKED BESIDE YOU at the
   * start of every run — walk up, press E and drive (the 🪪 license gates
   * the ignition exactly like every other car in town). The first reset
   * appends the car entries + their two axle colliders; later resets just
   * re-park them at the new drop spot (indices stay stable, so the GLB
   * renderers, the minimap and any net keys never shuffle). */

  /** A clear parking spot on a ring around the player spawn — angle sweep,
   *  both axle discs resolve-tested against the town (walls, trees, parked
   *  cars), plus pushed clear of the already-placed garage spots. */
  private garageSlot(k: number, avoid: { x: number; z: number }[]): { x: number; z: number; rot: number } {
    const sp = this.playerSpawn;
    const t = k < this.garageCi.length && this.world.cars[this.garageCi[k]]
      ? this.world.cars[this.garageCi[k]].t : 12;
    const ax = VEHICLE_AXLE[t % VEHICLE_AXLE.length], rr = VEHICLE_AXLE_R[t % VEHICLE_AXLE_R.length];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + k * 0.9;   // stagger per vehicle so a fleet fans out
      const d = 4.4 + (i % 4) * 1.7;
      const x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d;
      const rot = a + Math.PI / 2;                   // nose tangent to the spawn ring
      if (avoid.some((v) => Math.hypot(x - v.x, z - v.z) < 5.2)) continue;
      const fx = Math.sin(rot), fz = Math.cos(rot);
      let ok = true;
      for (const s of [-1, 1]) {
        const disc = { x: x + fx * ax * s, z: z + fz * ax * s };
        const bx = disc.x, bz = disc.z;
        resolve(disc, rr, this.world);
        if (Math.hypot(disc.x - bx, disc.z - bz) > 0.05) { ok = false; break; }
      }
      if (ok) return { x, z, rot };
    }
    // nowhere clear on the ring — fall back to a resolve-nudged south spot
    const p = { x: sp.x + 5.5, z: sp.z + 5.5 + k * 3.4 };
    resolve(p, 1.3, this.world);
    return { x: p.x, z: p.z, rot: 0 };
  }

  /** 🏪 grow the fleet to match the wallet, then re-park every garage car
   *  beside the fresh player spawn (the shop promise: it spawns with you
   *  EVERY run — a joyride parked across town doesn't strand the owner). */
  private spawnGarageCars(gear?: OwnedGear) {
    const types = (gear?.vehicles ?? []).filter((t) => VEHICLE_GLB[t] !== undefined);
    if (types.length === 0 && this.garageCi.length === 0) return;
    // plan the whole fleet's parking FIRST (spots test against each other)
    const placed: { x: number; z: number }[] = [];
    const spots = types.map((_, k) => {
      const s = this.garageSlot(k, placed);
      placed.push(s);
      return s;
    });
    // grow the fleet for purchases made since the last reset
    while (this.garageCi.length < types.length) {
      const k = this.garageCi.length;
      const t = types[k];
      const s = spots[k];
      const car: Car = { x: s.x, z: s.z, rot: s.rot, c: (k * 2 + 1) % 3, t };
      this.world.cars.push(car);
      const ci = this.world.cars.length - 1;
      const fx = Math.sin(s.rot), fz = Math.cos(s.rot);
      const ax = VEHICLE_AXLE[t % VEHICLE_AXLE.length], rr = VEHICLE_AXLE_R[t % VEHICLE_AXLE_R.length];
      // rear axle first, front second — the pair order syncCarColliders expects
      const rear = addDynamicCircle(this.world, { x: s.x - fx * ax, z: s.z - fz * ax, r: rr, car: ci });
      const front = addDynamicCircle(this.world, { x: s.x + fx * ax, z: s.z + fz * ax, r: rr, car: ci });
      this.carAxles.set(ci, [this.world.circles[rear], this.world.circles[front]]);
      this.garageCi.push(ci);
    }
    // every fresh run re-parks the fleet around the NEW drop spot
    for (let k = 0; k < this.garageCi.length; k++) {
      const ci = this.garageCi[k];
      const car = this.world.cars[ci];
      if (!car) continue;
      car.t = types[k] ?? car.t;
      car.c = (k * 2 + 1) % 3;
      const s = spots[k];
      this.carCoast.delete(ci);                 // a coasting ride parks itself now
      this.botDriven.delete(ci);                // no bot keeps the wheel over a rewind
      this.syncCarColliders({ ci, x: s.x, z: s.z, rot: s.rot, t: car.t });
    }
  }

  /* ---------------- interactions ---------------- */
  interact() {
    if (!this.running || this.personalPause || this.lost || this.deploy) return; // ✈️ nothing to interact with at 62 u
    // in a car? E hops out first — everything else waits
    if (this.drive) { this.exitCar(); return; }
    // riding shotgun? E hops out too — the driver keeps their wheel
    if (this.ride) { this.exitRide(); return; }
    // 🩸 7Nights: inspect a fallen survivor's body — learn the killer's clue AND
    // salvage everything they were carrying (🪵 wood & 🪨 stone feed the wall-stash)
    const dead = this.nearestDeadCrew(3.2);
    if (dead && !dead.inspected) {
      dead.inspected = true;
      this.lastClue = `🔎 ${dead.name}: ${dead.clue}`;
      this.points += 10;
      sfx.click();
      this.toast(this.lastClue, "info");
      // 🎒 search the pockets — wood & stone go straight to the top-left stash
      // counters, a pocketed snack fills a free slot, loose coins fatten the wallet
      const cr = dead.carry;
      if (cr) {
        const parts: string[] = [];
        if (cr.wood > 0) { this.res.wood += cr.wood; parts.push(`🪵 +${cr.wood} wood`); }
        if (cr.rock > 0) { this.res.rock += cr.rock; parts.push(`🪨 +${cr.rock} stone`); }
        if (cr.snack !== null) {
          const slot = this.inv.find((s) => s.def === cr.snack);
          if (!slot && this.inv.length < INV_SLOTS) {
            this.inv.push({ def: cr.snack, count: 1 });
            parts.push(`${ITEMS[cr.snack].emoji} ${ITEMS[cr.snack].name}`);
          }
        }
        if (cr.coins > 0) { this.money += cr.coins; parts.push(`💰 +$${cr.coins}`); }
        dead.carry = { wood: 0, rock: 0, snack: null, coins: 0 }; // the body is picked clean
        if (parts.length) {
          sfx.pickup();
          this.toast(`🎒 Salvaged from ${dead.name}'s body — ${parts.join(" · ")}`, "good");
        }
      }
      return;
    }
    // protester priority: rescue a detained civilian standing nearby
    if (this.side === "protester") {
      let best: Npc | null = null, bd = RESCUE_RADIUS * RESCUE_RADIUS;
      for (const c of this.civs) {
        if (c.mode !== "detained") continue;
        const d = dist2(this.player.x, this.player.z, c.x, c.z);
        if (d < bd) { bd = d; best = c; }
      }
      if (best) {
        best.mode = "rescued"; best.timer = 0;
        this.rescues++; this.points += POINTS_RESCUE;
        sfx.rescue();
        this.fxQueue.push({ type: "confetti", x: best.x, y: 1.4, z: best.z, hue: Math.random() });
        this.toast(`${best.name} is free! +${POINTS_RESCUE} support points ❤`, "good");
        return;
      }
    }
    // then: hop into the nearest parked car — GTA style, license required!
    // 🌐 someone ALREADY behind the wheel (a real teammate over the wire or a
    // bot joyrider)? You ride shotgun instead — it's a multiplayer game!
    const car = this.nearestCar(CAR_ENTER_R);
    if (car >= 0) {
      if (this.isCarDriven(car)) this.enterRide(car);
      else this.enterCar(car);
      return;
    }
    // 🪪 nothing in arm's reach? A car just a few steps beyond the enter ring
    // must NEVER be a silent no-op — that silence read as "my license is broken".
    // A wider scan explains exactly what one more step will unlock.
    const near = this.nearestCar(CAR_ENTER_R * 2.4);
    if (near >= 0 && this.driveMsgT <= 0) {
      this.driveMsgT = 3;
      if (this.hasLicense) {
        sfx.click();
        this.toast("🚗 The keys are RIGHT there — walk up to the car door and press E again!", "info");
      } else {
        this.toast("🪪 That car needs a DRIVING LICENSE — hunt the glowing blue cards (or buy the VIP License), then walk up and press E.", "info");
      }
      return;
    }
    // police don't rescue their own prisoners — a friendly reminder instead
    if (this.side === "police") {
      this.toast("👮 You're the police today, Officer — no freeing the suspects! Chase runners instead.", "info");
    }
  }

  /* ---------------- GTA-style driving (license-gated) ---------------- */

  /** Index of the closest parked car within `maxD` of the player (−1 = none). */
  private nearestCar(maxD: number): number {
    let best = -1, bd = maxD * maxD;
    const cars = this.world.cars;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      const d = dist2(this.player.x, this.player.z, c.x, c.z);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /** Hop into a parked car — GTA style. A 🪪 driving license is required!
   *  Under arrest (frozen / riding the van / locked up)? No joyrides — a car
   *  entered here would never move (stepDrive is skipped) and `drive` would
   *  stick around after release, leaving the player INVISIBLE (mesh hides
   *  while driving). That was the "my car is just a shadow" bug. */
  private enterCar(ci: number) {
    if (this.exitCd > 0) return; // just hopped out — don't tumble straight back in
    if (this.detainedT > 0 || this.playerInVan) {
      if (this.driveMsgT <= 0) {
        this.driveMsgT = 3;
        this.toast("🚔 You're under arrest — no car rides until the police let you go!", "bad");
      }
      return;
    }
    if (!this.hasLicense) {
      if (this.driveMsgT <= 0) {
        this.driveMsgT = 3;
        sfx.alert();
        this.toast("🪪 You need a DRIVING LICENSE! Hunt the glowing blue cards — they sparkle on the map.", "info");
      }
      return;
    }
    // 🤖 a bot joyrider owns this car right now — go find your own
    if (this.botDriven.has(ci) || this.crew.some((o) => o.drive && o.drive.ci === ci)) {
      if (this.driveMsgT <= 0) {
        this.driveMsgT = 2.5;
        this.toast("🤖 Someone is driving that car — find another ride!", "info");
      }
      return;
    }
    const car = this.world.cars[ci];
    // ⚰️ THE PHANTOM HEARSE — the graveyard's unique car demands its toll.
    // While the restless dead still stand, NO ONE turns the wheel (license
    // or not). Pressing E wakes the pack; slay them all and the door unlocks.
    if (car.t === HEARSE_TYPE && !this.hearseUnlocked) {
      this.raiseHearseGuards();
      return;
    }
    this.breakEmote(); // 🎭 no dancing behind the wheel
    this.drive = { ci, x: car.x, z: car.z, rot: car.rot, v: 0, c: car.c, t: car.t, vx: car.x, vz: car.z, vrot: car.rot, spin: 0, hitT: 0, steerVis: 0, steer: 0, pedal: 0, lastDir: 1, lights: true };
    // 🚗 hopping into a car that's still coasting — inherit its rolling speed
    // (the coast entry hands control over; we keep the momentum it had)
    const coast = this.carCoast.get(ci);
    if (coast) {
      this.drive.v = coast.vx * Math.sin(coast.rot) + coast.vz * Math.cos(coast.rot);
      this.carCoast.delete(ci);
    }
    const p = this.player;
    p.vx = p.vz = p.vy = 0;
    sfx.engineStart(car.t);
    sfx.door();
    this.toast(`${VEHICLE_LABELS[car.t % VEHICLE_LABELS.length]} Vroom! W/S gas & brake · A/D steer · E hop out · H horn · L lights!`, "good");
  }

  /** Hop out — the car stays parked where you left it (its colliders move along).
   *  🚗 bail out while ROLLING and the car keeps its momentum: it coasts a little
   *  further down the road and eases to a smooth stop — no teleport-stop. */
  exitCar() {
    const d = this.drive;
    if (!d) return;
    if (Math.abs(d.v) > 0.6) {
      this.carCoast.set(d.ci, { ci: d.ci, x: d.x, z: d.z, rot: d.rot, t: d.t, vx: Math.sin(d.rot) * d.v, vz: Math.cos(d.rot) * d.v, w: 0 });
    }
    this.drive = null;
    this.exitCd = 0.6;
    // 🚗 park the car EXACTLY where the driver SAW it — the smoothed visual pose
    // (d.vx/vz/vrot) is the truth on screen; writing it into the world entry keeps
    // the mesh, the axle colliders and any re-entry in perfect sync. Writing the
    // raw sim pose instead made the body JUMP a beat on exit right after a crash
    // (the smoothed pose was still easing toward the shoved true pose).
    // (A fast bail-out skips this — the coast entry above owns the pose now.)
    if (!this.carCoast.has(d.ci)) {
      const car = this.world.cars[d.ci];
      car.x = d.vx; car.z = d.vz; car.rot = d.vrot;
      this.syncCarColliders({ ci: d.ci, x: car.x, z: car.z, rot: car.rot, t: d.t });
    }
    const p = this.player;
    // climb out on the door side; resolve nudges us clear of walls & the car itself
    p.x = d.x + Math.cos(d.rot) * 2.3;
    p.z = d.z - Math.sin(d.rot) * 2.3;
    // hop out ONTO the ground — on the ⛰️ band y=0 would bury us inside the mesh
    p.y = this.M.terrain(p.x, p.z); p.vx = p.vz = p.vy = 0;
    p.face = d.rot;
    resolve(p, 0.45, this.world);
    const rr = Math.hypot(p.x, p.z);
    if (rr > this.M.wallR) { p.x *= this.M.wallR / rr; p.z *= this.M.wallR / rr; }
    sfx.door();
  }

  /** H key while driving — beep beep! */
  horn() { if (this.drive) sfx.hornFor(this.drive.t); }

  /* ---------------- ⚰️ the phantom hearse & its graveyard guardians ---------------- */

  /** The unique graveyard car (null when the world has none). */
  private hearseCar(): Car | null {
    if (this.hearseCi >= 0 && this.hearseCi < this.world.cars.length) {
      const c = this.world.cars[this.hearseCi];
      if (c.t === HEARSE_TYPE) return c;
    }
    const i = this.world.cars.findIndex((c) => c.t === HEARSE_TYPE);
    if (i < 0) return null;
    this.hearseCi = i;
    return this.world.cars[i];
  }

  /** E on the locked hearse — the dirt erupts: a pack of restless dead rises
   *  around the car and hunts whoever came for it. Called on EVERY attempt
   *  while the pack lives (repeat attempts re-toast the reminder instead of
   *  re-spawning). Slay them all → unlockHearse(). */
  private raiseHearseGuards() {
    const car = this.hearseCar();
    if (!car) return;
    const alive = this.hearseGuards.filter((g) => !g.dead);
    if (alive.length > 0) {
      if (this.driveMsgT <= 0) {
        this.driveMsgT = 2.5;
        sfx.alert();
        this.toast(`⚰️ ${alive.length} restless dead still guard the phantom hearse — SLAY THEM ALL!`, "bad");
      }
      return;
    }
    this.hearseGuards = [];
    // 🎲 a fresh roll every encounter — 3 or 4 restless dead rise (never the
    // same night twice; the shared seed keeps solo & relay worlds in step)
    const pack = HEARSE_GUARD_COUNT_MIN + (this.rnd() < 0.5 ? 0 : 1);
    for (let i = 0; i < pack; i++) {
      const a = (i / pack) * TAU + range(this.rnd, -0.4, 0.4);
      const r = HEARSE_GUARD_HOME_R + range(this.rnd, -0.7, 1.0);
      const gx = car.x + Math.cos(a) * r;
      const gz = car.z + Math.sin(a) * r;
      this.hearseGuards.push({
        id: this.nid(), x: gx, z: gz, vx: 0, vz: 0,
        face: Math.atan2(car.x - gx, car.z - gz),
        phase: this.rnd() * 6, touchCd: 0, hp: HEARSE_GUARD_HP, dead: false,
        chkT: 0, chkX: 0, chkZ: 0, sideT: 0, sideDx: 0, sideDz: 0,
        spawnT: 0, gx, gz,
      });
    }
    this.hearseGuardRev++;
    sfx.scream();
    this.addShake(0.45); // 💥 the ground heaves
    this.toast(`⚰️ The dirt MOVES — ${pack} restless guardians rise to defend the phantom hearse! FIGHT (F) — slay them all to claim it!`, "bad");
  }

  /** The last guardian crumbles — the graveyard falls silent and the wheel
   *  unlocks. A small hoard spills with the pack; the hearse is now a normal
   *  (license-gated) car: drive it anywhere, and any OTHER licensed soul can
   *  still steal it later. If its driver dies, the car stays where it rests.
   *  🌐 the unlock is WORLD truth, not private: every seat hears it, so a
   *  licensed teammate (or the next soul to find the car after we die) can
   *  walk up and DRIVE it instead of facing a pack that's already broken. */
  private unlockHearse() {
    this.hearseUnlocked = true;
    this.points += POINTS_HEARSE_BONUS;
    sfx.scream();
    this.addShake(0.3);
    const car = this.hearseCar();
    if (car) this.dropLoot(car.x + Math.sin(car.rot) * 2.6, car.z + Math.cos(car.rot) * 2.6, range(this.rnd, HEARSE_HOARD[0], HEARSE_HOARD[1]), "the hearse's grave-hoard");
    this.toast(`⚰️ The graveyard falls silent — the PHANTOM HEARSE is yours! +${POINTS_HEARSE_BONUS} · fastest ride in town… but any licensed driver can still steal it!`, "good");
    if (this.mp) this.netEmit?.({ t: "hearseUnlock", from: this.playerName });
  }

  /** 🌐 a teammate broke the guardian pack — the hearse is unlocked for the
   *  WHOLE room on our screen too (no second fight for the same car). */
  netHearseUnlock(fromName: string) {
    if (this.hearseUnlocked) return;
    this.hearseUnlocked = true;
    this.hearseGuards = [];
    this.hearseGuardRev++; // the renderer drops our local guardian models
    this.toast(`🔓 ${fromName || "A survivor"} broke the graveyard pack — the PHANTOM HEARSE is claimable! Any licensed driver can take it.`, "good");
  }

  /** 🌐 catch-up for mid-run joiners: the clock packet says the pack was
   *  already broken before we dropped in — arm the flag quietly (one toast so
   *  the player knows the hearse needs no second fight). */
  netHearseUnlockCatchUp() {
    if (this.hearseUnlocked) return;
    this.hearseUnlocked = true;
    this.hearseGuards = [];
    this.hearseGuardRev++;
    this.toast("⚰️ The graveyard's guardians were already broken — the PHANTOM HEARSE is claimable by any licensed driver!", "info");
  }

  /** Guardian AI — runs day & night (these dead don't fear the sun). While
   *  their living target stays near the hearse they hunt relentlessly
   *  (surround-ring like the horde); wander too far and they shuffle back
   *  to their ring post. Local-only: no multiplayer replication. */
  private stepHearseGuards(dt: number) {
    const guards = this.hearseGuards;
    if (guards.length === 0) return;
    const p = this.player;
    const car = this.hearseCar();
    const carX = car ? car.x : p.x, carZ = car ? car.z : p.z;
    const leashSq = HEARSE_GUARD_LEASH * HEARSE_GUARD_LEASH;
    // 🚗 the car shell protects like it does vs the horde — no mauling drivers
    const canHunt = !this.lost && this.detainedT <= 0 && !this.drive && !this.ride && !this.playerInVan && !this.youPossessed;
    for (const g of guards) {
      if (g.dead) { g.deadT = (g.deadT ?? 0) + dt; continue; }
      g.spawnT = (g.spawnT ?? 0) + dt;
      // 🌱 still clawing out of the dirt (~1 s) — no walking, no biting yet
      if ((g.spawnT ?? 0) < 1.0) continue;
      g.touchCd = Math.max(0, g.touchCd - dt);
      g.attackT = Math.max(0, (g.attackT ?? 0) - dt);
      const d2p = canHunt ? dist2(g.x, g.z, p.x, p.z) : Infinity;
      const playerNearCar = dist2(p.x, p.z, carX, carZ) < leashSq;
      if (canHunt && d2p < leashSq && playerNearCar) {
        // 🎯 pack surround — far out each guard aims for its own golden-angle
        // ring slot; inside ~4.5u the offset fades and it's a straight lunge
        const td = Math.sqrt(d2p);
        const offR = Math.max(0, Math.min(2.6, (td - 4.5) * 0.42));
        const oa = (g.id % 89) * 2.399;
        stepNpc(g, p.x + Math.cos(oa) * offR, p.z + Math.sin(oa) * offR, HEARSE_GUARD_SPEED, dt, this.world);
        // caught — rotting hands (harder than the street horde's)
        if (d2p < 1.55 * 1.55 && g.touchCd <= 0 && !this.deploy) { // ✈️ the sky is neutral
          g.touchCd = ZOMBIE_TOUCH_CD;
          g.attackT = 0.5;
          this.hp = Math.max(0, this.hp - HEARSE_GUARD_DMG);
          this.hurtT = HURT_FLASH_S;
          this.addShake(0.4);
          sfx.zombie();
          if (this.hp <= 0) this.die();
        }
      } else {
        // back to the post — each guard stands its ring slot around the hearse
        const hx = g.gx ?? g.x, hz = g.gz ?? g.z;
        g.roamT = (g.roamT ?? 0) - dt;
        if ((g.roamT ?? 0) <= 0 || (g.roamX !== undefined && g.roamZ !== undefined && dist2(g.x, g.z, g.roamX, g.roamZ) < 0.8)) {
          g.roamT = range(this.rnd, 2.5, 6);
          g.roamX = hx + range(this.rnd, -1.1, 1.1);
          g.roamZ = hz + range(this.rnd, -1.1, 1.1);
        }
        if (g.roamX !== undefined && g.roamZ !== undefined) {
          stepNpc(g, g.roamX, g.roamZ, HEARSE_GUARD_SPEED * 0.55, dt, this.world);
        }
      }
    }
    // keep the pack from stacking into one blob
    for (let i = 0; i < guards.length; i++) {
      const a = guards[i]; if (a.dead) continue;
      for (let j = i + 1; j < guards.length; j++) {
        const b = guards[j]; if (b.dead) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        if (d > 1.35 || d < 1e-4) continue;
        const push = (1.35 - d) * 3.2 * dt;
        a.x -= (dx / d) * push; a.z -= (dz / d) * push;
        b.x += (dx / d) * push; b.z += (dz / d) * push;
      }
    }
  }

  /** 🚗 L while driving — flip the headlamps. The TRUE state rides the car
   *  packet (bit 0), so every peer's mirror blazes or dims with us in real
   *  time — never a hardcoded "always on" lie on the wire. */
  toggleHeadlights() {
    if (!this.drive) return;
    this.drive.lights = !(this.drive.lights ?? true);
    sfx.click();
    this.toast(this.drive.lights
      ? "🔆 Headlights ON — the whole street can see you coming!"
      : "🌙 Headlights OFF — running dark.", "info");
  }

  /* ---------------- 🚗 riding shotgun (multiplayer passenger seat) ---------------- */

  /** Is this car currently driven by someone else (a real remote player or a
   *  bot joyrider)? Passengers can hop aboard a MOVING car — no license needed
   *  (you're not driving!). */
  isCarDriven(ci: number): boolean {
    if (this.remoteDriven.has(ci) || this.botDriven.has(ci)) return true;
    return this.crew.some((o) => o.drive && o.drive.ci === ci);
  }

  /** Hop into the passenger seat of a car someone else is driving. The body
   *  glues to the car (hidden — you're inside), the camera rides along, and
   *  our streamed pose carries the ride flag so everyone sees us aboard. */
  private enterRide(ci: number) {
    if (this.exitCd > 0) return; // just hopped out — don't tumble straight back in
    if (this.detainedT > 0 || this.playerInVan) {
      if (this.driveMsgT <= 0) {
        this.driveMsgT = 3;
        this.toast("🚔 You're under arrest — no car rides until the police let you go!", "bad");
      }
      return;
    }
    if (!this.isCarDriven(ci)) return; // only cars with a live driver take passengers
    const car = this.world.cars[ci];
    this.ride = { ci };
    const p = this.player;
    p.x = car.x; p.z = car.z; p.y = 0; p.vx = p.vz = p.vy = 0;
    p.face = car.rot;
    sfx.door();
    this.toast("🚗 You hopped in as a PASSENGER — enjoy the ride! E to hop out.", "good");
  }

  /** Hop out of the passenger seat — door side, right where the car sits now. */
  exitRide(silent = false) {
    if (!this.ride) return;
    const car = this.world.cars[this.ride.ci];
    this.ride = null;
    this.exitCd = 0.6;
    const p = this.player;
    p.x = car.x + Math.cos(car.rot) * 2.3;
    p.z = car.z - Math.sin(car.rot) * 2.3;
    p.y = this.M.terrain(p.x, p.z); p.vx = p.vz = p.vy = 0;
    p.face = car.rot;
    resolve(p, 0.45, this.world);
    const rr = Math.hypot(p.x, p.z);
    if (rr > this.M.wallR) { p.x *= this.M.wallR / rr; p.z *= this.M.wallR / rr; }
    if (!silent) sfx.door();
  }

  /* ---------------- 🪪 driving license — show & share ---------------- */

  /** 🤝 Hand the driving license to the closest other survivor — a REAL teammate
   *  in multiplayer (they get it over the wire), else the nearest fellow
   *  survivor bot standing next to you. Nobody within arm's reach? The card
   *  slips out of your hands and DROPS at your feet (see dropLicense). The
   *  giver is free to hunt a fresh 🪪 card afterwards. */
  giveLicense() {
    if (!this.running || this.personalPause || this.lost) return;
    if (!this.hasLicense) {
      this.toast("🪪 You don't have a driving license to give — hunt a glowing card first!", "info");
      return;
    }
    const R2 = 7 * 7; // arm's length + a bit
    let bd = R2;
    let best: { kind: "remote"; slot: number; name: string } | { kind: "crew"; name: string } | null = null;
    // real players first — the license is worth most in a teammate's pocket
    for (const r of this.remotes) {
      if (!r.alive) continue;
      const dd = dist2(this.player.x, this.player.z, r.x, r.z);
      if (dd < bd) { bd = dd; best = { kind: "remote", slot: r.slot, name: r.name }; }
    }
    if (!best) {
      for (const c of this.crew) {
        if (!c.alive || c.drop) continue;
        const dd = dist2(this.player.x, this.player.z, c.x, c.z);
        if (dd < bd) { bd = dd; best = { kind: "crew", name: c.name }; }
      }
    }
    if (!best) {
      // 📦 F-fallback UX: nobody in reach → the card drops on the ground so
      // anyone (even us, after a walk back) can scoop it up again
      this.dropLicense();
      return;
    }
    this.hasLicense = false;
    sfx.click();
    this.fxQueue.push({ type: "confetti", x: this.player.x, y: 1.4, z: this.player.z, hue: 0.55 });
    if (best.kind === "remote") {
      this.netEmit?.({ t: "gift", kind: "license", toSlot: best.slot, from: this.playerName });
      this.toast(`🤝 You handed your driving license to ${best.name} — find another 🪪 card to drive again!`, "good");
    } else {
      this.toast(`🤝 ${best.name} promised to keep the license safe — find another 🪪 card to drive again!`, "good");
    }
  }

  /** 📦 Drop the driving license on the ground just ahead of us — fired from
   *  the license card (F key / Drop button) when NO survivor is close enough
   *  to hand it to, or on purpose. The card lands OUTSIDE the walk-over pickup
   *  radius (2.4u) so the dropper doesn't instantly re-collect it: anyone who
   *  strolls over it — a teammate, a bot, or us after a step back — pockets it. */
  dropLicense() {
    if (!this.hasLicense) {
      this.toast("🪪 You don't have a driving license to drop — hunt a glowing card first!", "info");
      return;
    }
    this.hasLicense = false;
    const p = this.player;
    const x = p.x + Math.sin(p.face) * 3.4, z = p.z + Math.cos(p.face) * 3.4; // past pickup radius
    this.placeDroppedLicense(x, z);
    sfx.click();
    this.toast("📦 Driving license dropped — walk over the card to scoop it back up!", "info");
    if (this.mp) this.netEmit?.({ t: "dropLicense", x, z, from: this.playerName });
  }

  /** Put a dropped 🪪 card into the world at (x,z): reuse a spent card entity
   *  when one exists (the 3D views bind per-card), else spawn a fresh one and
   *  bump licRev so the renderer rebuilds its view list. */
  private placeDroppedLicense(x: number, z: number) {
    const spent = this.licenses.find((lc) => !lc.active);
    if (spent) { spent.active = true; spent.x = x; spent.z = z; }
    else { this.licenses.push({ id: this.nid(), x, z, active: true }); this.licRev++; }
  }

  /** 🌐 a teammate dropped THEIR driving license on the ground — spawn the card
   *  here too so we can race over and snatch it for ourselves. */
  spawnDroppedLicense(x: number, z: number, fromName: string) {
    this.placeDroppedLicense(x, z);
    this.toast(`📦 ${fromName} dropped a driving license nearby — race over and grab it!`, "info");
  }

  /** 🌐 a teammate's client handed US their driving license over the wire. */
  receiveLicense(fromName: string) {
    if (this.hasLicense) return;
    this.hasLicense = true;
    sfx.power();
    this.fxQueue.push({ type: "confetti", x: this.player.x, y: 1.4, z: this.player.z, hue: 0.55 });
    this.toast(`🪪 ${fromName} handed you their DRIVING LICENSE — every parked car is yours now!`, "good");
  }

  /** Keep the driven vehicle's world entry + its two axle colliders glued to the body.
   *  The axle spread follows the body style — a bus sits on discs further apart.
   *  The moving axle circles also hop cells in the collider spatial hash, so bots
   *  (and the player on foot) keep bumping into the car wherever it drives. */
  private syncCarColliders(d: CarPose) {
    const car = this.world.cars[d.ci];
    car.x = d.x; car.z = d.z; car.rot = d.rot;
    const pair = this.carAxles.get(d.ci);
    if (!pair) return;
    const ax = VEHICLE_AXLE[d.t % VEHICLE_AXLE.length];
    const fx = Math.sin(d.rot), fz = Math.cos(d.rot);
    pair[0].x = d.x - fx * ax; pair[0].z = d.z - fz * ax;
    pair[1].x = d.x + fx * ax; pair[1].z = d.z + fz * ax;
    // 🧍 the roof is a MOVABLE platform — wherever the car rolls, its standable
    // top follows (jump onto a slow car and hitch a ride; it drives out from
    // under you and you drop off the back — physics does the comedy)
    const roofY = this.M.terrain(d.x, d.z) + CAR_ROOF_TOP;
    pair[0].top = roofY; pair[1].top = roofY;
    if (pair[0].idx !== undefined) refreshCarCircle(this.world, pair[0].idx);
    if (pair[1].idx !== undefined) refreshCarCircle(this.world, pair[1].idx);
  }

  /**
   * Push the whole vehicle body out of buildings, trees & other vehicles. The body
   * is modelled as its two axle discs — the same per-style ±axle / r pair the parked
   * fleet uses as colliders — so the nose and boot are protected, and a moving vehicle
   * can never overlap a building deeper than a parked one. Both axles are resolved,
   * then the pose (centre + heading) is rebuilt from them, which turns a head-on bonk
   * into a natural slide along the wall. Returns how far the body was shoved (the
   * caller spends it as scrape speed loss).
   */
  /** 🚗💥 a car meets a wall / building / tree at `pre` u/s: sparks → debris → smoke and a matching crunch, scaled by speed.
   *  `you` = the player's own car (always heard + felt); others only within earshot. */
  private carWallImpact(x: number, z: number, rot: number, pre: number, you: boolean): void {
    const sp = Math.abs(pre);
    if (sp < 5 || this.carFxCd > 0) return;
    if (!you && dist2(x, z, this.player.x, this.player.z) > 45 * 45) return;
    const k = Math.max(0, Math.min(1, (sp - 5) / 20));
    this.carFxCd = sp > 12 ? 0.45 : 0.25;
    const dir = pre >= 0 ? 1 : -1;
    const cx = x + Math.sin(rot) * dir * 1.8, cz = z + Math.cos(rot) * dir * 1.8;
    sfx.carCrash(k);
    this.fxQueue.push({ type: "confetti", x: cx, y: 0.7, z: cz, hue: 0.08, kind: "spark", power: 0.3 + k * 0.7 });
    if (k > 0.3) this.fxQueue.push({ type: "confetti", x: cx, y: 0.8, z: cz, hue: 0.6, kind: "debris", power: k });
    if (k > 0.55) this.fxQueue.push({ type: "confetti", x: cx, y: 1.0, z: cz, hue: 0.6, kind: "smoke", power: k });
    if (you) this.addShake(Math.min(0.75, 0.15 + k * 0.55));
  }
  /** 🚗⚡ sliding along a wall at speed — a thin trail of sparks and a metal grind */
  private carGrind(x: number, z: number, rot: number, v: number): void {
    if (Math.abs(v) < 6 || this.grindCd > 0) return;
    this.grindCd = 0.14;
    const dir = v >= 0 ? 1 : -1;
    this.fxQueue.push({ type: "confetti", x: x + Math.sin(rot) * dir * 1.2, y: 0.5, z: z + Math.cos(rot) * dir * 1.2, hue: 0.08, kind: "spark", power: 0.1 });
    if (Math.random() < 0.5) sfx.grind();
  }
  private resolveCarBody(d: CarPose): number {
    const ax = VEHICLE_AXLE[d.t % VEHICLE_AXLE.length];
    const axR = VEHICLE_AXLE_R[d.t % VEHICLE_AXLE_R.length];
    let moved = 0;
    for (let iter = 0; iter < 2; iter++) {
      const sn = Math.sin(d.rot), cs = Math.cos(d.rot);
      const rear = { x: d.x - sn * ax, z: d.z - cs * ax };
      const front = { x: d.x + sn * ax, z: d.z + cs * ax };
      const r0x = rear.x, r0z = rear.z, f0x = front.x, f0z = front.z;
      resolve(rear, axR, this.world, d.ci);
      resolve(front, axR, this.world, d.ci);
      const push = Math.hypot(rear.x - r0x, rear.z - r0z) + Math.hypot(front.x - f0x, front.z - f0z);
      moved += push;
      // rebuild heading from the pushed axle line (axles pushed apart won't flip it)
      const nx = front.x - rear.x, nz = front.z - rear.z;
      if (Math.hypot(nx, nz) > 0.05) d.rot = Math.atan2(nx, nz);
      d.x = (front.x + rear.x) / 2;
      d.z = (front.z + rear.z) / 2;
      if (push < 0.0005) break; // settled — no need for the second pass
    }
    return moved;
  }

  /** 🚗💥 car-meets-car physics — the OTHER car reacts like real metal: it is
   *  shoved ALONG the contact normal (rear-end it → it lurches forward, head-on
   *  → it's knocked backward, T-bone → it skids sideways) with a little twist
   *  when the hit lands off-centre, and the closing speed decides how hard.
   *  Struck parked cars gain a CoastCar entry (they roll away and ease to a
   *  stop); already-coasting cars just gain momentum; cars with a LIVE driver
   *  (you or a bot joyrider) eat the impulse into their own drive speed instead
   *  — rear-ended → their car lurches forward, head-on → shoved backward. `a`
   *  is the striker with world velocity (avx, avz). Returns the impulse handed
   *  over + the contact normal, or null when nothing was actually rammed. */
  private transferCarMomentum(a: CarPose, avx: number, avz: number): { j: number; nx: number; nz: number } | null {
    const ax = VEHICLE_AXLE[a.t % VEHICLE_AXLE.length];
    const axR = VEHICLE_AXLE_R[a.t % VEHICLE_AXLE_R.length];
    const asn = Math.sin(a.rot), acs = Math.cos(a.rot);
    const cars = this.world.cars;
    for (let j = 0; j < cars.length; j++) {
      if (j === a.ci) continue;
      const o = cars[j];
      const cdx = o.x - a.x, cdz = o.z - a.z;
      if (cdx * cdx + cdz * cdz > 8.5 * 8.5) continue; // broad reject — cars can't touch beyond this
      const ax2 = VEHICLE_AXLE[o.t % VEHICLE_AXLE.length];
      const axR2 = VEHICLE_AXLE_R[o.t % VEHICLE_AXLE_R.length];
      const osn = Math.sin(o.rot), ocs = Math.cos(o.rot);
      // deepest overlapping axle-disc pair = where the bumpers actually met
      let depth = 0, nx = 0, nz = 0, cx = 0, cz = 0;
      for (const off of [ax, -ax]) {
        const mx = a.x + asn * off, mz = a.z + acs * off;
        for (const ooff of [ax2, -ax2]) {
          const tx = o.x + osn * ooff, tz = o.z + ocs * ooff;
          const dx = tx - mx, dz = tz - mz;
          const rr = axR + axR2;
          const d2 = dx * dx + dz * dz;
          if (d2 >= rr * rr) continue;
          const dep = rr - Math.sqrt(d2);
          if (dep > depth) {
            depth = dep;
            const d = Math.sqrt(d2);
            nx = d > 0.01 ? dx / d : 1; nz = d > 0.01 ? dz / d : 0; // their-centre direction
            cx = tx; cz = tz;
          }
        }
      }
      if (depth <= 0) continue;
      // their current velocity (coasting cars already carry one)
      const oc = this.carCoast.get(j);
      const ovx = oc ? oc.vx : 0, ovz = oc ? oc.vz : 0;
      // approach speed along the contact normal — the real collision condition
      const closing = (avx - ovx) * nx + (avz - ovz) * nz;
      if (closing < CAR_HIT_MIN_CLOSING) continue; // parked nose-to-nose or separating — no impulse
      const jImp = closing * CAR_HIT_TRANSFER;
      // a proper crunch deserves a sound when it lands near the player
      if (closing > 3 && this.carCrashCd <= 0 && dist2(a.x, a.z, this.player.x, this.player.z) < 42 * 42) {
        this.carCrashCd = 0.35;
        if (closing > 6) sfx.carCrash(Math.min(1, (closing - 3) / 16)); else sfx.bonk();
      }
      // 💥 a HARD crash throws sparks + a bigger beat — the accident should READ
      if (closing > 6) {
        this.fxQueue.push({ type: "confetti", x: cx, y: 0.9, z: cz, hue: 0.08, kind: "spark", power: 0.7 }); // orange spark burst
        this.fxQueue.push({ type: "confetti", x: cx, y: 0.8, z: cz, hue: 0.6, kind: "debris", power: Math.min(1, closing / 14) });
        if (closing > 10) this.fxQueue.push({ type: "confetti", x: cx, y: 1.0, z: cz, hue: 0.6, kind: "smoke", power: Math.min(1, closing / 16) });
        if (closing > 9) this.addShake(Math.min(0.5, 0.2 + closing * 0.02));
      }
      // 🧑‍✈️ the struck car has a LIVE driver (you or a bot joyrider) — hand the
      // impulse to THEIR drive speed (projected on their heading: rear-ended →
      // lurches forward, head-on → knocked backward) + a squash beat. Their own
      // drive step keeps steering; the speed change IS the reaction.
      if (this.drive?.ci === j) {
        const dd = this.drive;
        dd.v += jImp * (nx * Math.sin(dd.rot) + nz * Math.cos(dd.rot));
        dd.hitT = 0.35;
        // 🚗💥 a big T-bone SPINS the struck car — real accidents yaw the shell
        if (closing > 6) {
          const sideJolt = (cx - dd.x) * nz - (cz - dd.z) * nx;
          dd.rot += Math.max(-0.35, Math.min(0.35, sideJolt * closing * 0.012));
        }
        if (closing > 3) this.addShake(Math.min(0.6, 0.15 + jImp * 0.04));
        return { j: jImp, nx, nz };
      }
      const botDriver = this.botDriven.has(j) ? this.crew.find((c) => c.drive && c.drive.ci === j) : null;
      if (botDriver?.drive) {
        const bd = botDriver.drive;
        bd.v += jImp * (nx * Math.sin(bd.rot) + nz * Math.cos(bd.rot));
        bd.hitT = 0.35;
        if (closing > 6) {
          const sideJolt = (cx - bd.x) * nz - (cz - bd.z) * nx;
          bd.rot += Math.max(-0.35, Math.min(0.35, sideJolt * closing * 0.012));
          botDriver.driveStuck = 0; // shaken, not stalled — they keep the wheel
        }
        return { j: jImp, nx, nz };
      }
      // driverless metal — shoved ALONG the contact normal with a little twist
      // from the off-centre hit: r × impulse (contact point vs their centre).
      // 🚗💥 stronger twist + yaw-jolt for the striker = accident-like pirouettes
      const rx = cx - o.x, rz = cz - o.z;
      const twist = Math.max(-2.6, Math.min(2.6, (rx * nz - rz * nx) * closing * 0.85));
      if (oc) { oc.vx += nx * jImp; oc.vz += nz * jImp; oc.w = Math.max(-2.6, Math.min(2.6, oc.w + twist)); }
      else this.carCoast.set(j, { ci: j, x: o.x, z: o.z, rot: o.rot, t: o.t, vx: nx * jImp, vz: nz * jImp, w: twist });
      return { j: jImp, nx, nz };
    }
    return null;
  }

  /** 🚗 step every driverless car that still has momentum. Real-ish handling:
   *  forward rolling bleeds off slowly (CAR_COAST_FRICTION), sideways screech
   *  dies fast (tyres grip — CAR_SLIDE_FRICTION), an off-centre hit's twist
   *  unwinds, walls & parked cars still stop it — then it parks where it stands. */
  private stepCarPhysics(dt: number) {
    if (this.carCoast.size === 0) return;
    for (const [ci, ph] of Array.from(this.carCoast)) { // snapshot — hits may add entries
      // decompose velocity into the tyre axes: forward rolls, sideways skids
      const sn = Math.sin(ph.rot), cs = Math.cos(ph.rot);
      const fwd = (ph.vx * sn + ph.vz * cs) * Math.exp(-dt * CAR_COAST_FRICTION);
      const lat = (ph.vx * cs - ph.vz * sn) * Math.exp(-dt * CAR_SLIDE_FRICTION);
      ph.w *= Math.exp(-dt * CAR_SPIN_FRICTION);
      ph.rot += ph.w * dt;
      if (Math.abs(fwd) < 0.25 && Math.abs(lat) < 0.25 && Math.abs(ph.w) < 0.06) {
        this.carCoast.delete(ci); // eased to a stop — it's a parked car again
        continue;
      }
      ph.vx = sn * fwd + cs * lat;
      ph.vz = cs * fwd - sn * lat;
      // 🚗💥 ram parked cars FIRST, using the PRE-integration speed — the impulse
      // must be computed from the speed the body actually carried into the contact,
      // before body resolution & scrape damping eat the velocity for the frame
      const preVx = ph.vx, preVz = ph.vz;
      const carHit = this.transferCarMomentum(ph, preVx, preVz);
      if (carHit) { ph.vx -= carHit.nx * carHit.j; ph.vz -= carHit.nz * carHit.j; }
      // sliced integration — a fast coaster can never leap a thin wall in one frame
      const speed = Math.hypot(ph.vx, ph.vz);
      const slices = Math.max(1, Math.ceil((speed * dt) / 0.35));
      const sdt = dt / slices;
      let scrape = 0;
      for (let s = 0; s < slices; s++) {
        ph.x += ph.vx * sdt; ph.z += ph.vz * sdt;
        scrape += this.resolveCarBody(ph); // buildings, trees & parked cars still stop it
      }
      // a clean car-to-car impulse IS the speed loss — skip the extra scrape damp
      // when momentum was handed over, or the two double-punish the same crash
      if (scrape > 0.004 && !carHit) { ph.vx *= Math.exp(-dt * 10); ph.vz *= Math.exp(-dt * 10); ph.w *= 0.7; }
      const rr = Math.hypot(ph.x, ph.z);
      if (rr > this.M.wallR) {
        ph.x *= this.M.wallR / rr; ph.z *= this.M.wallR / rr;
        ph.vx *= 0.4; ph.vz *= 0.4; ph.w *= 0.5;
      }
      // ring-road traffic & police vans are solid for coasters too — bonk off
      // them (same push-out the driven car gets), never ghost through metal
      const ti = ph.t % VEHICLE_AXLE_R.length;
      for (const t of this.traffic) {
        const tr = VEHICLE_AXLE_R[t.t % VEHICLE_AXLE_R.length] + VEHICLE_AXLE_R[ti] + 0.12;
        const tdx = ph.x - t.x, tdz = ph.z - t.z, td2 = tdx * tdx + tdz * tdz;
        if (td2 < tr * tr && td2 > 0.0001) {
          const td = Math.sqrt(td2);
          ph.x = t.x + (tdx / td) * tr; ph.z = t.z + (tdz / td) * tr;
          ph.vx *= Math.exp(-dt * 17); ph.vz *= Math.exp(-dt * 17); ph.w *= 0.5;
        }
      }
      for (const van of this.vans) {
        const vdx = ph.x - van.x, vdz = ph.z - van.z, vd2 = vdx * vdx + vdz * vdz;
        if (vd2 < 3.2 * 3.2 && vd2 > 0.0001) {
          const vd = Math.sqrt(vd2);
          ph.x = van.x + (vdx / vd) * 3.2; ph.z = van.z + (vdz / vd) * 3.2;
          ph.vx *= Math.exp(-dt * 17); ph.vz *= Math.exp(-dt * 17); ph.w *= 0.5;
        }
      }
      this.syncCarColliders(ph); // the parked fleet entry + axle colliders ride along
    }
  }

  /* ---------------- 🌐 remote-driven cars — real-time mirror ---------------- */

  /** A remote driver's car stream packet arrived (8 bytes @15 Hz). Mirror the
   *  pose so everyone sees the vehicle move & its lamps blaze in real time.
   *  The deterministic world makes `ci` mean the SAME vehicle on every client. */
  netRemoteCar(ci: number, x: number, z: number, rot: number, lights: boolean) {
    if (ci < 0 || ci >= this.world.cars.length) return;
    let st = this.remoteDriven.get(ci);
    if (!st) {
      st = { x, z, rot, lights, spin: 0, vx: 0, vz: 0, at: performance.now() };
      this.remoteDriven.set(ci, st);
      const car = this.world.cars[ci];
      car.x = x; car.z = z; car.rot = rot; // first packet snaps — never ease across the map
      // a real driver owns this car now — any stale local wheel or drift ends
      if (this.drive?.ci === ci) this.exitCar();
      this.carCoast.delete(ci);
    } else {
      // 🎮 keep the last measured velocity — stepRemoteCars dead-reckons the
      // target pose through packet gaps (a janked main thread delays 15 Hz
      // streams past a second; without this the car freezes mid-road)
      const now = performance.now();
      const dtms = Math.max(16, now - (st.at || now - 66));
      st.vx = ((x - st.x) / dtms) * 1000;
      st.vz = ((z - st.z) / dtms) * 1000;
      st.x = x; st.z = z; st.rot = rot; st.lights = lights; st.at = now;
    }
  }

  /** The remote driver parked / bailed / left — the car stays where it stopped,
   *  lamps fold off, and any passenger of ours is set back on their feet. */
  netRemoteCarStop(ci: number) {
    if (!this.remoteDriven.delete(ci)) return;
    if (this.ride?.ci === ci) this.exitRide(true);
  }

  /* ---------------- 🧟 host-authoritative AI mirror ----------------
   * The night is ONE shared drama: the host's simulation is the truth, guests
   * mirror it from the 12 Hz `mp:ai` stream. These three methods are the
   * guest-side half of that contract. */

  /** last raw AI pose per entity — velocity estimates for the walk anims */
  private aiPrev = new Map<string, { x: number; z: number; t: number }>();

  /** Guests mirror the host's horde. kind picks the pool: zombies (array
   *  index, roster-built), hunters (possessed crew index), hounds (animals
   *  with the rot). Entries carry pose + dead/attack flags. */
  applyNetAi(kind: number, entries: AiEntry[]) {
    if (!this.mp || this.mpHost) return;
    const now = performance.now();
    if (kind === AIKIND_ZOMBIE) {
      for (const e of entries) {
        let zb = this.zombies[e.idx];
        if (!zb) {
          // stream entry we don't have yet (mid-night joiner, roster in flight)
          this.reconcileZombies();
          zb = this.zombies[e.idx];
          if (!zb) continue; // roster still inbound — the next packet places them
        }
        const prev = this.aiPrev.get(`z${e.idx}`);
        const dtms = prev ? Math.max(16, now - prev.t) : 84;
        zb.vx = prev ? ((e.x - prev.x) / dtms) * 1000 : 0;
        zb.vz = prev ? ((e.z - prev.z) / dtms) * 1000 : 0;
        this.aiPrev.set(`z${e.idx}`, { x: e.x, z: e.z, t: now });
        // a body we already felled locally (optimistic kill) stays fallen —
        // the host's dead flag lands a beat later and never contradicts it
        if (zb.dead && !e.dead) continue;
        zb.x = e.x; zb.z = e.z; zb.face = e.yaw;
        if (e.dead && !zb.dead) { zb.dead = true; zb.deadT = 0; } // fall plays here too
      }
    } else if (kind === AIKIND_HUNTER) {
      for (const e of entries) {
        const c = this.crew[e.idx];
        if (!c || !c.alive) continue;
        const prev = this.aiPrev.get(`h${e.idx}`);
        const dtms = prev ? Math.max(16, now - prev.t) : 84;
        c.vx = prev ? ((e.x - prev.x) / dtms) * 1000 : 0;
        c.vz = prev ? ((e.z - prev.z) / dtms) * 1000 : 0;
        this.aiPrev.set(`h${e.idx}`, { x: e.x, z: e.z, t: now });
        c.x = e.x; c.z = e.z; c.face = e.yaw;
        if (e.atk) c.attackAnimT = 0.45; // the claw swipe mirrors
      }
    } else if (kind === AIKIND_HOUND) {
      for (const e of entries) {
        const an = this.animals[e.idx];
        if (!an || !an.zombie) continue;
        const prev = this.aiPrev.get(`d${e.idx}`);
        const dtms = prev ? Math.max(16, now - prev.t) : 84;
        an.vx = prev ? ((e.x - prev.x) / dtms) * 1000 : 0;
        an.vz = prev ? ((e.z - prev.z) / dtms) * 1000 : 0;
        this.aiPrev.set(`d${e.idx}`, { x: e.x, z: e.z, t: now });
        an.x = e.x; an.z = e.z; an.face = e.yaw;
        if (e.dead && !an.dead) { an.dead = true; an.deadT = 0; }
      }
    } else if (kind === AIKIND_CREW) {
      // 🤖 the host's bot town is the truth — every living, non-possessed
      // contestant mirrors pose + walk anim. Their forage/loot/hide DECISIONS
      // happen on the host only (its pickup events keep our world's food,
      // loot & gems identical); we just render the same bodies walking.
      this.netCrewMirror = true;
      for (const e of entries) {
        const c = this.crew[e.idx];
        if (!c || !c.alive || c.mode === "possessed" || c.replaced) continue;
        const prev = this.aiPrev.get(`c${e.idx}`);
        const dtms = prev ? Math.max(16, now - prev.t) : 84;
        c.vx = prev ? ((e.x - prev.x) / dtms) * 1000 : 0;
        c.vz = prev ? ((e.z - prev.z) / dtms) * 1000 : 0;
        this.aiPrev.set(`c${e.idx}`, { x: e.x, z: e.z, t: now });
        c.x = e.x; c.z = e.z; c.face = e.yaw;
        if (e.atk) c.attackAnimT = 0.45; // scuffle swing mirrors
      }
    }
  }

  /** per-plane mirror extrapolation state (packet-to-packet velocity estimates) */
  private planeNetPrev = new Map<number, { x: number; z: number; alt: number; hdg: number; t: number; vx: number; vz: number; valt: number; vh: number }>();

  /** 🌐✈️ ambient-world mirror (guests only) — the host streams the ring-road
   *  traffic angles and the bot-plane fleet poses @2 Hz inside the phase event;
   *  guests snap their copies onto the host's truth so EVERY screen shows the
   *  same vehicles in the same places (the "buildings match but traffic/planes
   *  differ" bug). Local integration + velocity extrapolation keep motion
   *  smooth between the 2 Hz corrections. */
  applyNetAmbient(amb: { tr: number[]; pl: number[][] }) {
    if (!this.mp || this.mpHost) return;
    this.ambientMirror = true;
    const now = performance.now();
    if (amb.tr) {
      for (let i = 0; i < amb.tr.length && i < this.traffic.length; i++) {
        const t = this.traffic[i];
        t.a = amb.tr[i];
        const pt = this.ringPt(t.a, t.r, t.dir);
        t.x = pt.x; t.z = pt.z; t.rot = pt.rot;
      }
    }
    if (amb.pl) {
      for (let i = 0; i < amb.pl.length && i < this.planes.length; i++) {
        const p = amb.pl[i];
        const pl = this.planes[i];
        if (!p || p.length < 4) continue;
        const prev = this.planeNetPrev.get(i);
        const dtms = prev ? Math.max(16, now - prev.t) : 500;
        const vx = prev ? Math.max(-60, Math.min(60, ((p[0] - prev.x) / dtms) * 1000)) : 0;
        const vz = prev ? Math.max(-60, Math.min(60, ((p[1] - prev.z) / dtms) * 1000)) : 0;
        const valt = prev ? Math.max(-30, Math.min(30, ((p[2] - prev.alt) / dtms) * 1000)) : 0;
        const vh = prev ? Math.max(-1.2, Math.min(1.2, (((p[3] - prev.hdg + Math.PI) % TAU + TAU) % TAU - Math.PI) / dtms * 1000)) : 0;
        this.planeNetPrev.set(i, { x: p[0], z: p[1], alt: p[2], hdg: p[3], t: now, vx, vz, valt, vh });
        pl.x = p[0]; pl.z = p[1]; pl.alt = p[2]; pl.hdg = p[3];
        pl.spd = pl.alt > 0.5 ? PLANE_CRUISE_SPD : PLANE_TAXI_SPD;
        pl.mode = "parked"; // inert — ambientMirror keeps the local ATC machine dark
        pl.t = 9e9; // never request the runway locally
      }
    }
  }

  /** 👑 host migration — the promoted host must OWN the ambient world again:
   *  the guest-side mirror (fed by the OLD host) froze its traffic clock and
   *  bot planes in "parked", and as the new host it now streams that frozen
   *  fleet to everyone else. Clear the mirror and resume the local machines
   *  from wherever everything currently sits: airborne planes rejoin their
   *  cruise arcs, grounded ones re-queue for a staggered take-off. */
  resumeAmbientOwnership() {
    if (!this.ambientMirror && this.planes.every((pl) => pl.mode !== "parked" || pl.t < 1e8)) return;
    this.ambientMirror = false;
    this.planeNetPrev.clear();
    this.planes.forEach((pl, i) => {
      if (pl.alt > 2) {
        pl.mode = "climb"; // rejoin the climb → arc pipeline at the current altitude
        pl.spd = PLANE_CRUISE_SPD;
      } else {
        pl.mode = "parked";
        pl.alt = 0;
        pl.t = 1.5 + i * 4; // staggered re-launch from wherever they sit
      }
      pl.walt = 0;
    });
    this.trace("👑 promoted to host — ambient mirror cleared, traffic & planes resumed");
  }

  /** 🗡️ a teammate's swing tore into the horde — the HOST's hp is the verdict
   *  (the killer's client already showed its optimistic hit; this keeps every
   *  horde on one sheet of music, and the verdict rides the AI stream back out
   *  as the dead flag). Loot spill is NOT duplicated here: the killer's own
   *  dropLoot already broadcast the identical stash. */
  netZombieHit(kind: "zombie" | "hound", idx: number, amt: number) {
    if (!this.mpHost) return;
    if (kind === "zombie") {
      const zb = this.zombies[idx];
      if (!zb || zb.dead) return;
      zb.hp = (zb.hp ?? ZOMBIE_HP) - amt;
      if (zb.hp <= 0) {
        zb.dead = true; zb.deadT = 0;
        this.fxQueue.push({ type: "soul", x: zb.x, y: 1.0, z: zb.z, hue: 0.45 });
      }
    } else {
      const an = this.animals[idx];
      if (!an || !an.zombie || an.dead) return;
      an.hp = (an.hp ?? ZOMDOG_HP) - amt;
      if (an.hp <= 0) { an.dead = true; an.deadT = 0; an.zombie = false; }
    }
  }

  /** Ease every remote-driven car toward its streamed target pose. The body,
   *  axle colliders and wheel spin all follow the real driver — passengers glue
   *  to the same pose, so the ride (and the camera) is butter-smooth. */
  private stepRemoteCars(dt: number) {
    if (this.remoteDriven.size === 0) return;
    const k = 1 - Math.exp(-dt * 10);
    for (const [ci, st] of this.remoteDriven) {
      const car = this.world.cars[ci];
      if (!car) { this.remoteDriven.delete(ci); continue; }
      // 🎮 dead reckoning — when the stream hiccups (busy main thread, GC
      // pause), coast the target along the last measured velocity with a
      // gentle decay; fresh packets (<140 ms) overwrite it instantly
      const stale = performance.now() - st.at;
      if (stale > 140 && stale < 5000 && (Math.abs(st.vx) > 0.05 || Math.abs(st.vz) > 0.05)) {
        const decay = Math.exp(-stale / 700);
        st.x += st.vx * dt * decay;
        st.z += st.vz * dt * decay;
      }
      const px = car.x, pz = car.z;
      car.x += (st.x - car.x) * k;
      car.z += (st.z - car.z) * k;
      let dr = st.rot - car.rot;
      dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      car.rot += dr * k;
      st.spin -= Math.hypot(car.x - px, car.z - pz) / 0.46; // wheels roll by distance covered
      this.syncCarColliders({ ci, x: car.x, z: car.z, rot: car.rot, t: car.t });
      // 🚗 riding shotgun — glue the passenger to the car they ride in
      if (this.ride?.ci === ci) {
        const p = this.player;
        p.x = car.x; p.z = car.z; p.y = 0; p.face = car.rot;
        p.vx = 0; p.vz = 0;
      }
    }
  }

  /** One arcade physics step of the player-driven vehicle — bouncy, fast, kid-friendly.
   *  Body style matters: a bus tops out slower and corners wide, a jeep zips about. */
  private stepDrive(dt: number) {
    const d = this.drive!;
    const p = this.player;
    const ti = d.t % VEHICLE_TOP.length;
    // pedal & steering both EASE toward the raw key/joystick value (see
    // DriveState.pedal / DriveState.steer) — digital keys glide, never snap.
    // EASED PEDAL — see DriveState.pedal. Pressing glides to the key in ~0.25 s
    // (responsive but never a slam); releasing fades a touch faster into coast.
    const pedalT = this.input.f;
    d.pedal += (pedalT - d.pedal) * (1 - Math.exp(-dt * (pedalT !== 0 ? 10 : 16)));
    if (pedalT === 0 && Math.abs(d.pedal) < 0.004) d.pedal = 0; // settle, don't creep
    const f = d.pedal;
    const steerT = this.input.r;
    d.steer += (steerT - d.steer) * (1 - Math.exp(-dt * (steerT !== 0 ? 14 : 18)));
    if (steerT === 0 && Math.abs(d.steer) < 0.004) d.steer = 0; // settle, don't creep
    const maxF = VEHICLE_TOP[ti] * (this.activePower === "sonic" ? 1.3 : 1);
    if (f > 0.01) d.v += CAR_ACCEL * dt * f;
    else if (f < -0.01) d.v -= (d.v > 0.5 ? CAR_BRAKE : CAR_ACCEL * 0.55) * dt * -f;
    else d.v -= Math.sign(d.v) * Math.min(Math.abs(d.v), CAR_COAST * dt);
    // Top speed is a SOFT ceiling now: when the ceiling drops (sonic wearing off)
    // the old hard clamp cut up to ~8 u/s in a single frame — a yank. Over-speed
    // bleeds off like drag instead; the clamp only hard-guards the reverse floor.
    if (d.v > maxF) d.v = maxF + (d.v - maxF) * Math.exp(-dt * 4);
    if (d.v < -CAR_REV_SPEED) d.v = -CAR_REV_SPEED;
    // Speed→grip curve: never dead at a standstill (half lock so you can always
    // wiggle out of a parking squeeze), full bite by ~5 u/s, then a gentle taper
    // toward top speed so a 26 u/s car doesn't twitch at the first touch of A/D.
    // Buses taper harder via their VEHICLE_STEER multiplier. Flips while reversing.
    const sp = Math.abs(d.v);
    const grip = (0.5 + 0.5 * Math.min(1, sp / 5)) * (1 - 0.28 * Math.min(1, sp / VEHICLE_TOP[ti])) * VEHICLE_STEER[ti];
    // integrate in small slices (a 26 u/s car covers 0.43/frame — slices make sure
    // it can never LEAP a thin wall in one step), then push the WHOLE body out of
    // buildings, trees and other cars: the old single centre probe let the nose
    // and boot hang deep inside houses, or pop clean through at speed.
    const slices = Math.max(1, Math.ceil((Math.abs(d.v) * dt) / 0.35));
    const sdt = dt / slices;
    // rolling-direction hysteresis — see DriveState.lastDir
    if (Math.abs(d.v) > 0.35) d.lastDir = d.v > 0 ? 1 : -1;
    // 🚗💥 remember the PRE-collision speed — the impulse we hand a parked car
    // must come from the speed the body carried INTO the contact, before body
    // resolution & scrape damping eat the velocity for this frame
    const preV = d.v;
    let scrape = 0;
    for (let s = 0; s < slices; s++) {
      d.rot -= d.steer * CAR_STEER * grip * sdt * d.lastDir;
      d.x += Math.sin(d.rot) * d.v * sdt;
      d.z += Math.cos(d.rot) * d.v * sdt;
      scrape += this.resolveCarBody(d);
    }
    // 🚗💥 ram a parked car — shove IT along the contact normal (rear-end lurches
    // it forward, head-on knocks it back, T-bone skids it sideways) and WE lose
    // the momentum we handed over — no more bouncing off statues
    const carHit = this.transferCarMomentum(d, Math.sin(d.rot) * preV, Math.cos(d.rot) * preV);
    if (carHit) {
      d.v -= carHit.j;
      if (d.hitT <= 0) this.addShake(Math.min(0.7, 0.18 + carHit.j * 0.045));
      d.hitT = 0.35;
    }
    // cartoon scrape — walls eat speed (exp form: identical feel at 30 or 144 fps,
    // the old per-frame 0.82 multiplier braked ~4× harder on a 144 Hz screen).
    // A clean car-to-car impulse already took our momentum — don't double-punish
    // the same crash, so the scrape damp skips on the frame of a hand-over.
    if (scrape > 0.004 && !carHit) {
      if (d.hitT <= 0) this.carWallImpact(d.x, d.z, d.rot, preV, true); else this.carGrind(d.x, d.z, d.rot, preV);
      d.v *= Math.exp(-dt * 12); if (d.hitT <= 0) this.addShake(0.16); d.hitT = 0.35;
    }
    const rr = Math.hypot(d.x, d.z);
    if (rr > this.M.wallR) {
      d.x *= this.M.wallR / rr; d.z *= this.M.wallR / rr;
      if (d.v > 4) d.v = 4 + (d.v - 4) * Math.exp(-dt * 6); // bleed to wall speed — don't snap 26→4 in one frame
    }
    // ring-road traffic & police vans are solid — the vehicle bonks off, nobody gets hurt
    for (const t of this.traffic) {
      const tr = VEHICLE_AXLE_R[t.t % VEHICLE_AXLE_R.length] + VEHICLE_AXLE_R[ti] + 0.12;
      const tdx = d.x - t.x, tdz = d.z - t.z, td2 = tdx * tdx + tdz * tdz;
      if (td2 < tr * tr && td2 > 0.0001) {
        const td = Math.sqrt(td2);
        d.x = t.x + (tdx / td) * tr; d.z = t.z + (tdz / td) * tr;
        d.v *= Math.exp(-dt * 17); if (d.hitT <= 0) this.addShake(0.3); d.hitT = 0.35; // dt-based: same bonk at any fps
      }
    }
    for (const van of this.vans) {
      const vdx = d.x - van.x, vdz = d.z - van.z, vd2 = vdx * vdx + vdz * vdz;
      if (vd2 < 3.2 * 3.2 && vd2 > 0.0001) {
        const vd = Math.sqrt(vd2);
        d.x = van.x + (vdx / vd) * 3.2; d.z = van.z + (vdz / vd) * 3.2;
        d.v *= Math.exp(-dt * 17); if (d.hitT <= 0) this.addShake(0.3); d.hitT = 0.35;
      }
    }
    /* --- smoothed visual pose: what the camera & renderer SEE ---
     * Clean driving eases almost 1:1 (no cornering lag → no skating look); a
     * bump keeps the soft follow alive for a beat so push-outs read as squash,
     * not teleporting. */
    d.hitT = Math.max(0, d.hitT - dt);
    // pose stiffness BLENDS back as the hit window drains (was binary: the frame
    // the soft flag expired, easing jumped 26→90 and tugged the body)
    const softW = Math.min(1, d.hitT / 0.15);
    const kp = 1 - Math.exp(-dt * (90 - 64 * softW));
    const kr = 1 - Math.exp(-dt * (90 - 70 * softW));
    const pvx = d.vx, pvz = d.vz;
    d.vx += (d.x - d.vx) * kp;
    d.vz += (d.z - d.vz) * kp;
    let vdr = d.rot - d.vrot;
    vdr = Math.atan2(Math.sin(vdr), Math.cos(vdr));
    d.vrot += vdr * kr;
    // wheels roll by the distance the VISUAL body actually covered (+-reverse)
    d.spin -= (Math.hypot(d.vx - pvx, d.vz - pvz) * Math.sign(d.v || 1)) / 0.46;
    // front wheels visibly turn into the EASED steer (they now match the real
    // turn rate — before they led it on keyboard, teleporting to full lock) and
    // flip with reverse, like the body. Exp easing: identical at any framerate.
    const wantSteer = -d.steer * Math.min(1, Math.abs(d.v) / 5) * 0.42 * Math.sign(d.v || 1);
    d.steerVis += (wantSteer - d.steerVis) * (1 - Math.exp(-dt * 10));
    this.syncCarColliders(d);
    // the driver rides inside — glue the body to the car so the camera, HUD and
    // every pickup (votes, snacks, gems, licenses) keep working off the player pos.
    // ⛰️ the body ALSO rides the terrain: on the mountain band the ground rises,
    // and the camera hangs off p.y — keeping it at a flat 0.32 sank the chase
    // camera (and every look-at) into the hillside while the car climbed.
    p.x = d.x; p.z = d.z;
    const gy = this.M.terrain(d.x, d.z) + 0.32;
    // ⛰️ tracked a touch tighter (12/s): on the rolling mud-valley bumps a lazy
    // ease let the body lag below fast climbs and read as sinking into the hill
    p.y += (gy - p.y) * Math.min(1, dt * 12); // eased so bumpy ground never jolts the camera
    p.vx = Math.sin(d.rot) * d.v; p.vz = Math.cos(d.rot) * d.v; p.vy = 0;
    p.face = d.rot;
    // camera trails behind the car while it rolls (mouse look still nudges it)
    // the auto-follow pauses for a beat after any mouse/touch look so the two
    // never fight over the camera — that tug-of-war read as jerky driving
    const mouseIdle = performance.now() - this.input.mouseAt > 650;
    // engage/disengage LATCH: one 2.5 u/s threshold made the chase toggle on/off
    // around it (slow roll-over → repeated camera tugs). On above 2.5, off below 1.7.
    if (Math.abs(d.v) > 2.5) this.followOn = true;
    else if (Math.abs(d.v) < 1.7) this.followOn = false;
    if (this.followOn && mouseIdle) {
      const want = d.v < 0 ? d.rot : d.rot + Math.PI; // reversing: look the way the car backs
      let dd = want - this.input.yaw;
      dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      this.input.yaw += dd * (1 - Math.exp(-dt * 4.2)); // exp ease, fps-safe — 4.2/s halves the cornering hang (was 2.6: the camera swung ~33° behind the tail mid-turn and the car read as sliding)
      this.input.yaw = ((this.input.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
    }
    if (mouseIdle) this.input.pitch += (0.34 - this.input.pitch) * Math.min(1, dt * 1.6);
    // driving is restful — stamina recovers at walking rate
    this.stamina = Math.min(100, this.stamina + 12 * AGE_STATS[this.look.age].regen * dt);
  }

  /* ---------------- police side: stop the vote runners ---------------- */

  /** One AI runner tick (legacy police mode) — seek loot → smuggle it to the plaza → lay low → repeat. */
  private stepRunner(c: Npc, dt: number) {
    const p = this.player;
    // 1) an AI cop is chasing them (backup helping the officer) — panic the old way
    const hunter = this.cops.find((cc) => cc.targetCiv === c.id && cc.mode === "chase");
    if (hunter) {
      const dx = c.x - hunter.x, dz = c.z - hunter.z, d = Math.hypot(dx, dz) || 1;
      stepNpc(c, c.x + (dx / d) * 10, c.z + (dz / d) * 10, c.speed * CIV_FLEE_MULT, dt, this.world);
      c.mode = "flee";
      return;
    }
    // 2) the officer (player) got close — run FROM the player, keeping their loot
    const dpx = c.x - p.x, dpz = c.z - p.z, dp = Math.hypot(dpx, dpz);
    if (dp < RUNNER_FLEE_R) {
      c.mode = "flee";
      stepNpc(c, c.x + (dpx / (dp || 1)) * 12, c.z + (dpz / (dp || 1)) * 12, c.speed * 1.55, dt, this.world);
      return;
    }
    c.mode = "wander";
    // 3) laying low after a delivery / release — amble around, then get back to work
    if (c.timer > 0 && !c.voteId) {
      c.timer -= dt;
      if (dist2(c.x, c.z, c.tx, c.tz) < 2 || Math.random() < dt * 0.5) {
        const t = freeSpot(this.rnd, this.world, 8, this.M.cityR - 6);
        c.tx = t.x; c.tz = t.z;
      }
      stepNpc(c, c.tx, c.tz, c.speed * 0.6, dt, this.world);
      return;
    }
    if (!c.voteId) {
      // 4) seek the nearest vote lying in the world — CLAIM it first so 14 runners
      // never stampede after the same ballot (claims spread them across the city)
      let best: VoteEnt | null = null, bd = Infinity;
      for (const v of this.votes) {
        if (v.state !== "world") continue;
        if (v.claimBy !== undefined && v.claimBy !== c.id) continue;
        const d = dist2(c.x, c.z, v.x, v.z);
        if (d < bd) { bd = d; best = v; }
      }
      if (!best) { // city is out of loose loot — lurk until one "sneaks back"
        if (dist2(c.x, c.z, c.tx, c.tz) < 2) { const t = spotNear(this.rnd, this.world, c.x, c.z, 12, 80); c.tx = t.x; c.tz = t.z; }
        stepNpc(c, c.tx, c.tz, c.speed * 0.6, dt, this.world);
        return;
      }
      best.claimBy = c.id;
      stepNpc(c, best.x, best.z, c.speed, dt, this.world);
      if (bd < 1.5 * 1.5) { // grabbed it — full sprint for the plaza
        best.state = "carried"; best.carrierId = c.id; best.claimBy = undefined;
        c.voteId = best.id;
      }
      return;
    }
    // 5) smuggle the vote to the ballot box
    const v = this.votes.find((vv) => vv.id === c.voteId);
    if (!v || v.state !== "carried") { c.voteId = undefined; return; } // vote lost (bust scramble) — go seek again
    stepNpc(c, this.ballot.x, this.ballot.z, c.speed * 1.12, dt, this.world);
    if (dist2(c.x, c.z, this.ballot.x, this.ballot.z) < (DELIVER_RADIUS + 0.8) * (DELIVER_RADIUS + 0.8)) {
      v.state = "delivered";
      v.carrierId = undefined;
      v.respawnT = RUNNER_VOTE_RESPAWN_S; // the stolen vote "returns" to the city a little later
      c.voteId = undefined;
      c.timer = range(this.rnd, 9, 20);   // lay low before the next run
      this.runnerDelivered++;
      sfx.alert();
      this.fxQueue.push({ type: "confetti", x: this.ballot.x, y: 1.5, z: this.ballot.z, hue: 0.02 });
      if (this.runnerDelivered >= RUNNER_LOSE_DELIVERIES) {
        this.lost = true;
        sfx.caught();
        this.toast(`🚨 The runners smuggled ${RUNNER_LOSE_DELIVERIES} loot bags across town… the shift is lost, Officer!`, "bad");
      } else {
        this.toast(`😠 A runner delivered a loot bag! (${this.runnerDelivered}/${RUNNER_LOSE_DELIVERIES}) — stop them!`, "bad");
      }
    }
  }

  /** A runner loses their smuggled vote — it scatters back into the world as a loose pickup. */
  private dropRunnerVote(c: Npc) {
    const v = c.voteId ? this.votes.find((vv) => vv.id === c.voteId) : null;
    if (v && v.state === "carried") {
      const a = Math.random() * Math.PI * 2, d = range(this.rnd, 0.8, DROP_SCATTER);
      const p = { x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d };
      resolve(p, 0.8, this.world);
      v.x = p.x; v.z = p.z; v.state = "world"; v.carrierId = undefined; v.claimBy = undefined;
    }
    c.voteId = undefined;
  }

  /**
   * One AI vote-scavenger tick — the living-city loop that makes bots act like real
   * humans: loiter → notice a loose vote → RUN to grab it → haul it to the protest
   * camp on the main road → catch their breath → head out again. Cops can still
   * arrest a scaving bot, scattering their vote (rescue play!). The camp pile is a
   * market: anyone — the player included — can grab votes from it.
   */
  private stepScavenger(c: Npc, dt: number) {
    // human-like loiter: real people stand around, chat, tie a shoe, THEN move on
    if ((c.pauseT ?? 0) > 0) { c.pauseT = (c.pauseT ?? 0) - dt; return; }
    if (c.voteId != null) {
      // hauling: walk the vote over to the protest camp on the main road
      const v = this.votes.find((vv) => vv.id === c.voteId);
      if (!v || v.state !== "carried") { c.voteId = undefined; return; } // vote lost mid-haul
      if (dist2(c.x, c.z, TOWN_SQUARE.x, TOWN_SQUARE.z) < HAUL_CAMP_R * HAUL_CAMP_R) {
        // release it onto the camp pile — it stays a world pickup anyone can grab
        const a = Math.random() * Math.PI * 2, d = range(this.rnd, 1.6, 4.6);
        const p = { x: TOWN_SQUARE.x + Math.cos(a) * d, z: TOWN_SQUARE.z + Math.sin(a) * d };
        resolve(p, 0.8, this.world);
        v.x = p.x; v.z = p.z; v.state = "world"; v.carrierId = undefined; v.claimBy = undefined;
        c.voteId = undefined;
        c.pauseT = range(this.rnd, 4, 10); // proud of the haul — take a breather
        if (dist2(c.x, c.z, this.player.x, this.player.z) < 55 * 55) {
          this.toast(`${c.name} hauled a cash pile to the town square! 🏕️`, "info");
        }
        return;
      }
      stepNpc(c, TOWN_SQUARE.x, TOWN_SQUARE.z, c.speed * 0.85, dt, this.world); // haul = a bit slower
      return;
    }
    // hunt: the nearest loose vote nobody else claimed (votes already piled at camp stay put)
    let best: VoteEnt | null = null, bd = SCAVENGER_SENSE_R * SCAVENGER_SENSE_R;
    for (const v of this.votes) {
      if (v.state !== "world") continue;
      if (v.claimBy !== undefined && v.claimBy !== c.id) continue;
      if (dist2(v.x, v.z, TOWN_SQUARE.x, TOWN_SQUARE.z) < 25 * 25) continue;
      const d = dist2(c.x, c.z, v.x, v.z);
      if (d < bd) { bd = d; best = v; }
    }
    if (best) {
      best.claimBy = c.id;
      stepNpc(c, best.x, best.z, c.speed, dt, this.world);
      if (bd < 1.5 * 1.5) { // grabbed it — jog it to the camp
        best.state = "carried"; best.carrierId = c.id; best.claimBy = undefined;
        c.voteId = best.id;
      }
      return;
    }
    // nothing worth grabbing nearby — stroll the neighbourhood like a real human,
    // with the occasional long cross-town trip
    if (dist2(c.x, c.z, c.tx, c.tz) < 2) {
      const t = this.rnd() < 0.78
        ? spotNear(this.rnd, this.world, c.x, c.z, 10, 75)
        : freeSpot(this.rnd, this.world, 8, this.M.cityR - 8);
      c.tx = t.x; c.tz = t.z;
      if (this.rnd() < 0.5) c.pauseT = range(this.rnd, 0.8, 3);
    }
    stepNpc(c, c.tx, c.tz, c.speed * 0.8, dt, this.world);
  }

  /** Walked-into-a-runner arrest: detain, scatter their loot, count the bust. */
  private bustRunner(c: Npc) {
    const perk = this.policePerk;
    this.catchCd = RUNNER_CATCH_CD * perk.bustCdMult;
    c.mode = "detained"; c.timer = CIV_DETAIN_S; // the van fleet automatically drives them to the station cage
    const v = c.voteId ? this.votes.find((vv) => vv.id === c.voteId) : null;
    const carrying = !!(v && v.state === "carried");
    this.dropRunnerVote(c);
    this.caughtCount++; // police side: counts runners busted
    const pts = Math.round((BUST_POINTS + (carrying ? BUST_CARRY_BONUS : 0)) * perk.scoreMult);
    this.points += pts;
    sfx.caught();
    this.fxQueue.push({ type: "confetti", x: c.x, y: 1.3, z: c.z, hue: 0.58 });
    this.toast(carrying
      ? `🚓 Busted ${c.name} red-handed! Loot secured — +${pts}! A van is taking them in.`
      : `🚓 Busted ${c.name}! +${pts} — a van is taking them in. (${this.caughtCount}/${BUST_TARGET})`, "good");
    // nearby runners scatter in panic — they lay low for a bit before re-attempting
    for (const o of this.civs) {
      if (!o.runner || o === c || o.mode !== "wander") continue;
      if (dist2(o.x, o.z, c.x, c.z) < 16 * 16) o.timer = Math.max(o.timer, range(this.rnd, 3, 8));
    }
    if (this.caughtCount >= BUST_TARGET) {
      this.won = true; this.wonAt = Date.now();
      this.cheerT = 8; // 🙌 the bust quota is met — strike the victory pose
      this.points += 500;
      sfx.win();
      this.toast(`🏆 ALL ${BUST_TARGET} RUNNERS BUSTED! The city is safe — great work, Officer!`, "good");
    }
  }

  /** Police-side per-frame tick: bust checks, vote respawn, witness panic. */
  private updatePoliceMode(dt: number) {
    const p = this.player;
    this.catchCd = Math.max(0, this.catchCd - dt);
    // 🛡️ Riot Squad: the shield gives you a wider walk-into bust reach
    const bustR = RUNNER_CATCH_R * this.policePerk.bustRMult;
    if (this.detainedT <= 0 && this.faintT <= 0 && !this.won && !this.lost && this.catchCd <= 0) {
      for (const c of this.civs) {
        // bust ANY runner on contact — wandering or fleeing. Runners panic at 9u and
        // sprint away, so requiring "wander" here made them literally uncatchable:
        // chasing them down (on foot or by car!) and touching them is the whole game.
        if (!c.runner || c.protest) continue;
        if (c.mode !== "wander" && c.mode !== "flee") continue;
        if (dist2(p.x, p.z, c.x, c.z) < bustR * bustR) {
          this.bustRunner(c);
          break; // one bust per cooldown — no crowd sweeps
        }
      }
    }
    // delivered votes "sneak back" into the city so the shift can always be played
    for (const v of this.votes) {
      if (v.state !== "delivered" || !v.respawnT) continue;
      v.respawnT -= dt;
      if (v.respawnT <= 0) {
        const spot = freeSpot(this.rnd, this.world, 14, 300);
        v.x = spot.x; v.z = spot.z; v.state = "world"; v.respawnT = undefined; v.claimBy = undefined;
      }
    }
  }

  private dropVotes(x: number, z: number) {
    for (const v of this.carriedVotes) {
      const a = Math.random() * Math.PI * 2, d = range(this.rnd, 0.8, DROP_SCATTER);
      const p = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d };
      resolve(p, 0.8, this.world);
      v.x = p.x; v.z = p.z; v.state = "world"; v.claimBy = undefined;
    }
    this.carriedVotes = [];
  }

  /* ---------------- 👮 crime & punishment ---------------- */

  /** 🚨 A crime just happened at (x, z). A cop who SAW it drops everything and
   *  chases; townsfolk witnesses scream, scatter, and radio it in — cops near
   *  the scene walk over to investigate. The warrant = wanted stars (HUD). */
  private reportCrime(kind: "murder" | "assault" | "robbery", x: number, z: number) {
    if (this.side === "police") return;                        // you ARE the law — no self-arrest
    if (this.phase !== "day" && this.phase !== "dawn") return; // night has no law — the beasts own it
    if (this.won || this.lost) return;
    let seen = false;
    for (const cop of this.cops) {
      if (cop.drop) continue; // still in the sky: sees nothing
      const already = cop.mode === "chase" && cop.targetCiv == null && cop.targetCrew == null;
      const watched = dist2(cop.x, cop.z, x, z) < CRIME_SEE_R * CRIME_SEE_R && lineClear(cop.x, cop.z, x, z, this.world);
      if (already || watched) {
        seen = true;
        if (!already && cop.mode !== "chase") { cop.mode = "chase"; cop.targetCiv = undefined; cop.alertT = ESCAPE_LOST_S; cop.timer = 0; }
      }
    }
    this.starTimer = STAR_DECAY_S;
    const starAdd = kind === "murder" ? CRIME_STAR_MURDER : CRIME_STAR_MINOR;
    if (seen) {
      this.stars = Math.min(5, this.stars + starAdd);
      this.chased = true;
      sfx.alert();
      this.addShake(kind === "murder" ? 0.55 : 0.3);
      this.toast(
        kind === "murder" ? "🚨 MURDER in broad daylight! A cop saw EVERYTHING — RUN!"
        : kind === "robbery" ? "🚨 A cop saw you steal that purse — ROBBERY! They're coming!"
        : "🚨 A cop saw you attack an innocent — they're coming for you!", "bad");
    } else {
      // 👀 any townsfolk nearby becomes a witness — they bolt & the report goes out
      let witness: Npc | null = null, wd = CRIME_CIV_SEE_R * CRIME_CIV_SEE_R;
      for (const c of this.civs) {
        if (c.dead || c.drop || c.mode === "detained") continue;
        const d = dist2(c.x, c.z, x, z);
        if (d < wd) { wd = d; witness = c; }
      }
      if (!witness) return; // nobody saw a thing — the street keeps your secret
      this.stars = Math.min(5, this.stars + starAdd);
      this.crimeReport = { x, z, t: CRIME_REPORT_T };
      // the crowd scatters in terror — townsfolk AND contestants who saw it
      for (const c of this.civs) {
        if (c.dead || c.drop || c.mode === "detained") continue;
        if (dist2(c.x, c.z, x, z) < CRIME_CIV_SEE_R * CRIME_CIV_SEE_R) { c.panicT = 3; c.fearX = x; c.fearZ = z; }
      }
      for (const c of this.crew) {
        if (!c.alive || c.mode === "possessed") continue;
        if (dist2(c.x, c.z, x, z) < CRIME_CIV_SEE_R * CRIME_CIV_SEE_R) { c.fearT = 3.5; c.fearX = x; c.fearZ = z; c.seek = null; }
      }
      sfx.alert();
      this.toast(
        kind === "murder" ? "👀 A witness saw the MURDER and is running to tell the police…"
        : kind === "robbery" ? "👀 A witness saw you steal the purse and is off to the police…"
        : "👀 A witness saw you attack an innocent and is off to the police…", "bad");
    }
  }

  private catchPlayer(cop: Npc) {
    if (this.deploy) return; // ✈️ cops can't arrest a skydiver — they finish the drop first
    this.caughtCount++;
    this.stars = Math.min(5, this.stars + 1);
    this.starTimer = STAR_DECAY_S;
    this.hp = Math.max(1, this.hp - 8);
    this.hurtT = HURT_FLASH_S;
    this.drive = null; // arrested → out of the car (its colliders stay where it sits)
    this.detainedT = DETAIN_SECONDS;   // frozen during the van ride — counts down once locked up
    this.invulnT = RELEASE_GRACE_S;
    this.arrest = "called";
    this.arrestStation = this.nearestStationIdx(this.player.x, this.player.z);
    this.vanNeeded = true;             // updateVans() dispatches the nearest free van
    // the catcher celebrates, then walks ALL the way back — far away from the player
    cop.mode = "celebrate"; cop.timer = 2.5;
    const spot = this.spotAwayFromPlayer(70);
    cop.tx = spot.x; cop.tz = spot.z;
    sfx.caught();
    sfx.siren();
    const carried = this.carriedVotes.length;
    this.toast(carried > 0
      ? `🚔 Caught! Police called a van — you and your ${carried} loot bag${carried > 1 ? "s" : ""} are going to the station…`
      : `🚔 Caught for suspicious giggling! A police van is coming to take you in…`, "bad");
  }

  private deliver() {
    let n = 0;
    while (this.carriedVotes.length) {
      const v = this.carriedVotes.pop()!;
      v.state = "delivered";
      this.delivered++;
      this.points += POINTS_DELIVER;
      n++;
    }
    if (n > 0) {
      sfx.deliver();
      this.fxQueue.push({ type: "confetti", x: this.ballot.x, y: 1.6, z: this.ballot.z, hue: Math.random() });
      const left = TOTAL_VOTES - this.delivered;
      this.toast(n === 1 ? `Loot delivered! +${POINTS_DELIVER}` : `${n} loot bags delivered! +${POINTS_DELIVER * n}`, "good");
      if (left === 0) {
        this.won = true; this.wonAt = Date.now();
        this.cheerT = 8; // 🙌 every vote home — celebrate!
        this.points += 500;
        sfx.win();
        this.toast("🏆 ALL VOTES DELIVERED! Democracy saved — you legend!", "good");
      } else if (left <= 3) {
        this.toast(`Only ${left} deliveries to go!`, "info");
      }
    }
  }

  private dizzyRespawn() {
    // if a van was taking us in, call it off
    for (const van of this.vans) {
      if (van.prisoner?.kind === "player") this.abortVan(van);
    }
    this.playerInVan = false;
    this.drive = null; // bail out of the spinning car too
    this.arrest = "free"; this.arrestStation = -1; this.vanNeeded = false;
    this.crimeReport = null; this.botLootCd = 0;
    this.player.x = this.playerSpawn.x; this.player.z = this.playerSpawn.z; this.player.y = 0;
    this.player.vx = this.player.vz = 0;
    this.hp = 60;
    this.hurtT = HURT_FLASH_S;
    this.detainedT = 4;
    this.invulnT = 3;
    this.dropVotes(this.playerSpawn.x + 2, this.playerSpawn.z + 2);
    this.toast("Whoa, everything is spinning… a kind chaiwala helped you.", "bad");
  }

  /* ---------------- police van fleet: arrest transport ---------------- */

  /** Drive a van along its waypoint path; returns true once the FINAL goal is reached. */
  private stepVan(v: PoliceVan, dt: number): boolean {
    const target = v.path[0];
    if (!target) return true;
    const dx = target.x - v.x, dz = target.z - v.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.05) {
      const step = Math.min(d, VAN_SPEED * dt);
      const pt = { x: v.x + (dx / d) * step, z: v.z + (dz / d) * step };
      resolve(pt, VAN_RADIUS, this.world); // slide around the odd parked car
      const got = Math.hypot(pt.x - v.x, pt.z - v.z);
      // stall watchdog: wedged against a corner → skip the waypoint, rebuild if hopeless
      if (got < step * 0.25) {
        v.stallT += dt;
        if (v.stallT > 1.0) {
          v.stallT = 0;
          if (v.path.length > 1) v.path.shift();
          else if (v.rebuilds < 4) { v.rebuilds++; v.path = this.route(v.x, v.z, v.goal.x, v.goal.z); }
          else return true; // give up gracefully — close enough for a cartoon van
        }
      } else v.stallT = 0;
      v.x = pt.x; v.z = pt.z;
      const tr = Math.atan2(dx, dz);
      let dd = tr - v.rot; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      v.rot += dd * Math.min(1, dt * 5);
    }
    if (d < 3) {
      v.path.shift();
      return v.path.length === 0;
    }
    return false;
  }

  /** Van aborted mid-job (prisoner rescued/freed) — drive home and park. */
  private abortVan(van: PoliceVan, civ?: Npc | undefined) {
    if (civ && civ.vanId === van.id) civ.vanId = undefined;
    van.prisoner = null;
    const st = this.stations[van.station];
    const g = stationGate(st);
    const home = { x: g.x + Math.sign(st.x) * 4, z: g.z + Math.sign(st.z) * 4 };
    van.goal = home;
    van.path = this.route(van.x, van.z, home.x, home.z);
    van.state = "return";
  }

  /** The van doors open at the station: impound carried votes in the cage + fine, start the lock-up clock. */
  private lockUpPlayer(stationIdx: number) {
    const st = this.stations[stationIdx];
    const gate = stationGate(st);
    const p = this.player;
    p.x = gate.x; p.z = gate.z; p.y = 0; p.vx = p.vz = p.vy = 0;
    this.playerInVan = false;
    this.drive = null; // never leave the station still "holding" a wheel — the mesh
    this.exitCd = 0;   // hides while drive is set (the invisible-player bug)
    this.arrest = "locked";
    this.arrestStation = stationIdx;
    const cage = stationCage(st);
    const taken = this.carriedVotes.length;
    for (const v of this.carriedVotes) {
      const a = Math.random() * Math.PI * 2, d = range(this.rnd, 0.6, 2.6);
      v.x = cage.x + Math.cos(a) * d; v.z = cage.z + Math.sin(a) * d; v.state = "world";
    }
    this.carriedVotes = [];
    this.points = Math.max(0, this.points - CONFISCATE_FINE);
    this.detainedT = DETAIN_SECONDS;
    this.toast(taken > 0
      ? `⚖️ Locked up at ${st.name}! ${taken} cash pile${taken > 1 ? "s" : ""} impounded in the cage + ${CONFISCATE_FINE} point fine — steal them back after release!`
      : `⚖️ Locked up at ${st.name}! ${CONFISCATE_FINE} point fine — behave out there!`, "bad");
  }

  /** Run the whole van fleet: dispatch → pickup → transport → jail → return home. */
  private updateVans(dt: number) {
    const p = this.player;
    /* --- dispatching: player van first, then vans for detained civilians ---
     * 🚓 quadrant rule — the precinct nearest the incident sends ITS cruiser */
    if (this.vanNeeded) {
      const best = this.pickVanFor(p.x, p.z);
      if (best) {
        this.dispatchVan(best, { kind: "player" }, p.x, p.z);
        this.vanNeeded = false;
        sfx.siren();
      }
    }
    for (const c of this.civs) {
      if (c.mode !== "detained") { c.vanId = undefined; continue; } // lazy cleanup — never trust a stale claim
      if (this.vanAssigned(c)) continue; // a van is genuinely handling this civ
      const best = this.pickVanFor(c.x, c.z);
      if (!best) break; // fleet busy — retry next frame
      this.dispatchVan(best, { kind: "civ", id: c.id }, c.x, c.z);
      c.vanId = best.id;
    }

    /* --- driving --- */
    for (const van of this.vans) {
      const pr = van.prisoner;
      switch (van.state) {
        case "idle": {
          // 🚓 beat duty: after a breather, cruise a random grid corner INSIDE
          // our quadrant — the precinct stays present in its own streets
          van.timer -= dt;
          if (van.timer <= 0) {
            const beat = this.quadrantBeat(van);
            van.goal = beat;
            van.path = this.route(van.x, van.z, beat.x, beat.z);
            van.rebuilds = 0; van.stallT = 0;
            van.state = "patrol";
          }
          break;
        }
        case "patrol": {
          if (this.stepVan(van, dt)) { van.state = "idle"; van.timer = VAN_PATROL_WAIT_S; }
          break;
        }
        case "dispatch": {
          if (pr?.kind === "civ") {
            const c = this.civById(pr.id);
            if (!c || c.mode !== "detained") { this.abortVan(van, c); break; }
            // the runner drags the pickup point along — re-route periodically
            van.goal = { x: c.x, z: c.z };
            if (van.path.length === 0 || Math.hypot(van.path[van.path.length - 1].x - c.x, van.path[van.path.length - 1].z - c.z) > 18) {
              van.path = this.route(van.x, van.z, c.x, c.z);
            }
          }
          if (this.stepVan(van, dt)) { van.state = "load"; van.timer = VAN_LOAD_S; }
          break;
        }
        case "load": {
          van.timer -= dt;
          if (pr?.kind === "civ") {
            const c = this.civById(pr.id);
            if (!c || c.mode !== "detained") { this.abortVan(van, c); break; }
            c.x += (van.x - c.x) * Math.min(1, dt * 4); c.z += (van.z - c.z) * Math.min(1, dt * 4);
          } else if (pr?.kind === "player") {
            p.x += (van.x - p.x) * Math.min(1, dt * 4); p.z += (van.z - p.z) * Math.min(1, dt * 4);
          }
          if (van.timer <= 0) {
            if (pr?.kind === "player") {
              this.playerInVan = true;
              this.drive = null; // yanked out of any car — hands are cuffed!
              this.arrest = "riding";
              this.toast("🚓 In the van! Riding to the police station…", "info");
            } else if (pr?.kind === "civ") {
              const c = this.civById(pr.id);
              if (c) { c.timer = CIV_JAIL_S; c.x = van.x; c.z = van.z; }
            }
            const st = this.stations[van.station];
            const g = stationGate(st);
            van.goal = { x: g.x, z: g.z };
            van.path = this.route(van.x, van.z, g.x, g.z);
            van.rebuilds = 0; van.stallT = 0;
            van.state = "toStation";
            sfx.siren();
          }
          break;
        }
        case "toStation": {
          if (this.stepVan(van, dt)) { van.state = "unload"; van.timer = VAN_UNLOAD_S; }
          if (pr?.kind === "player") { p.x = van.x; p.z = van.z; p.y = 0; p.vx = p.vz = p.vy = 0; }
          else if (pr?.kind === "civ") {
            const c = this.civById(pr.id);
            if (c) { c.x = van.x; c.z = van.z; }
          }
          break;
        }
        case "unload": {
          van.timer -= dt;
          if (van.timer <= 0) {
            const st = this.stations[van.station];
            if (pr?.kind === "player") {
              this.lockUpPlayer(van.station);
            } else if (pr?.kind === "civ") {
              const c = this.civById(pr.id);
              if (c && c.mode === "detained") {
                const cage = stationCage(st);
                const slot = c.id % 5;
                c.x = cage.x + [0, -1.6, 1.6, -1.6, 1.6][slot];
                c.z = cage.z + [0, -1.6, -1.6, 1.6, 1.6][slot];
                c.vanId = undefined;
                if (dist2(c.x, c.z, p.x, p.z) < 60 * 60) this.toast(`${c.name} was driven to the ${st.name} cage — press E there to free them!`, "info");
              } else if (c) c.vanId = undefined;
            }
            van.prisoner = null;
            const g = stationGate(st);
            const home = { x: g.x + Math.sign(st.x) * 4, z: g.z + Math.sign(st.z) * 4 };
            van.goal = home;
            van.path = this.route(van.x, van.z, home.x, home.z);
            van.rebuilds = 0; van.stallT = 0;
            van.state = "return";
          }
          break;
        }
        case "return": {
          if (this.stepVan(van, dt)) { van.state = "idle"; van.timer = VAN_PATROL_GATE_S; } // rest at the gate, then back on the beat
          break;
        }
      }
    }
  }

  /* ---------------- inventory (food in pockets) ---------------- */
  /** Drop one unit of a pocketed item — tossed a little ahead so it doesn't bounce straight back into your pockets. */
  dropItem(def: number) {
    const idx = this.inv.findIndex((s) => s.def === def);
    if (idx < 0) return;
    const d = ITEMS[def];
    const toss = 2.6 + Math.random() * 1.2; // past the 1.9 pickup radius
    const p = { x: this.player.x + Math.sin(this.player.face) * toss, z: this.player.z + Math.cos(this.player.face) * toss };
    resolve(p, 0.6, this.world);
    this.items.push({ id: this.nid(), def, x: p.x, z: p.z, active: true, respawn: 0 });
    this.inv[idx].count--;
    if (this.inv[idx].count <= 0) this.inv.splice(idx, 1);
    sfx.click();
    this.toast(`${d.emoji} ${d.name} dropped — run over it to pocket it again.`, "info");
  }

  /** Eat/use a pocketed item: restores ❤ health and/or ⚡ energy. */
  useItem(def: number) {
    if (!this.running || this.personalPause || this.lost) return; // no snacking while paused / dead
    const idx = this.inv.findIndex((s) => s.def === def);
    if (idx < 0 || this.inv[idx].count <= 0) return;
    const d = ITEMS[def];
    if (this.hp >= 100 && this.stamina >= 100) {
      this.toast(`Already full! Save the ${d.name} for later.`, "info");
      return;
    }
    this.inv[idx].count--;
    if (this.inv[idx].count <= 0) this.inv.splice(idx, 1);
    this.snacksEaten++; // 📅 daily-task counter
    this.hp = clamp(this.hp + d.hp, 0, this.maxHp()); // 🩸 the withered can't eat past their burned max
    this.stamina = clamp(this.stamina + d.stamina, 0, 100);
    this.player.stamina = this.stamina; // keep the movement body in sync
    // record what this snack actually restored so the HUD can float +❤/+⚡ chips
    this.lastGain = {
      hp: Math.round(d.hp > 0 ? Math.min(d.hp, Math.max(0, this.maxHp() - (this.hp - d.hp))) : 0),
      stamina: Math.round(d.stamina > 0 ? Math.min(d.stamina, Math.max(0, 100 - (this.stamina - d.stamina))) : 0),
      at: Date.now(),
    };
    if (d.kind === "drink") sfx.drink(); else if (d.kind === "fruit") sfx.eat(); else sfx.heal();
    this.exhaustedAnnounced = false; // energy came back — allow the exhausted hint next time
    this.toast(`${d.emoji} ${d.msg}`, "good");
  }

  /* ---------------- rare super powers ---------------- */

  /** Blink Teleport: poof ~15u in the direction the CAMERA looks. Only while the blink power lasts. */
  tryBlink() {
    if (!this.running || this.personalPause || this.lost || this.deploy) return;
    if (this.drive) {
      // teleporting out of a moving car would leave it driverless — park first!
      if (this.driveMsgT <= 0) {
        this.driveMsgT = 2.5;
        this.toast("Park the car & hop out before teleporting!", "info");
      }
      return;
    }
    if (this.activePower !== "blink") {
      // helpful nudge when a blink gem is still sitting in the pockets
      if (this.powerPockets.some((d) => POWERS[d].kind === "blink") && this.powerFullT <= 0) {
        this.powerFullT = 2.5;
        this.toast("🌀 Blink is pocketed — press G (or tap the ✨ slot) to unleash it first!", "info");
      }
      return;
    }
    if (this.blinkCd > 0 || this.detainedT > 0 || this.faintT > 0) return;
    this.blinkCd = BLINK_CD;
    const p = this.player;
    // camera convention (see stepBody/WorldView): forward = (-sin yaw, -cos yaw) —
    // blink must go where you LOOK, not where you last walked (that was the old bug)
    const dx = -Math.sin(this.input.yaw), dz = -Math.cos(this.input.yaw);
    // probe ahead in small hops from the FROZEN start point — buildings stop the
    // blink at the last clear hop instead of tunnelling through (or overshooting)
    const sx = p.x, sz = p.z;
    let landX = sx, landZ = sz;
    for (let d = 1.25; d <= BLINK_DIST; d += 1.25) {
      const rawX = sx + dx * d, rawZ = sz + dz * d;
      const probe = { x: rawX, z: rawZ };
      resolve(probe, 0.5, this.world);
      if (Math.hypot(probe.x - rawX, probe.z - rawZ) > 0.45) break; // a wall ate the rest
      landX = probe.x; landZ = probe.z;
    }
    p.x = landX; p.z = landZ;
    const rr = Math.hypot(p.x, p.z);
    if (rr > this.M.wallR) { p.x *= this.M.wallR / rr; p.z *= this.M.wallR / rr; }
    p.vy = 2.4; // tiny magic hop on arrival
    p.face = Math.atan2(dx, dz); // turn the body to face the blink direction
    sfx.blink();
    this.magic("vanish", "blink", sx, sz);
    this.magic("arrive", "blink", p.x, p.z);
    this.toast("🌀 Poof! Teleported!", "good");
  }

  /** Unleash the FIRST pocketed power gem — press G or tap the ✨ slot.
   *  Each gem is SINGLE-USE: firing consumes it. */
  usePower() {
    if (!this.running || this.personalPause || this.lost || this.powerPockets.length === 0) return;
    this.usePowerAt(0);
  }

  /** Unleash a SPECIFIC pocketed gem (HUD slot tap, 0 = first). Consumes it — one shot per gem. */
  usePowerAt(slot: number) {
    if (!this.running || this.personalPause || this.lost) return;
    if (slot < 0 || slot >= this.powerPockets.length) return;
    if (this.detainedT > 0 || this.faintT > 0) return;
    const def = this.powerPockets.splice(slot, 1)[0]; // the gem is spent — no refunds!
    this.powersUsed++; // 📅 daily-task counter
    this.activatePower(def, this.player.x, this.player.z);
  }

  /** Pocket a collected gem WITHOUT activating it — the player fires it with G
   *  (or by tapping its ✨ slot) when the moment is right. Up to POWER_CARRY fit. */
  private storePower(def: number, x: number, z: number) {
    this.powerPockets.push(def); // the gem waits here until usePower() unleashes it
    const d = POWERS[def];
    sfx.powerUp();
    this.magic("pickup", d.kind, x, z);
    this.toast(`${d.emoji} ${d.name} collected! (${this.powerPockets.length}/${POWER_CARRY} pocketed) — press G to unleash the first, or tap its ✨ slot.`, "good");
  }

  /** ✨ queue a magic effect for MagicFx (capped so a long pause can never build a backlog) */
  private magic(mode: MagicMode, pk: PowerKind, x: number, z: number, opts?: { y?: number; tx?: number; tz?: number }): void {
    this.magicQueue.push({ mode, pk, x, z, ...opts });
    if (this.magicQueue.length > 24) this.magicQueue.shift();
  }
  /** Activate a collected gem — called by usePowerAt() when the PLAYER picks the moment. */
  private activatePower(def: number, x: number, z: number) {
    const d = POWERS[def];
    // one effect at a time — firing a second gem while one runs cuts the first short
    const replaced = this.activePower && this.activePower !== d.kind
      ? POWERS.find((pd) => pd.kind === this.activePower)
      : null;
    this.activePower = d.kind;
    this.powerT = d.duration;
    this.powerMax = d.duration;
    this.blinkCd = 0; // fresh power — first blink is instant
    this.morphKind = d.kind === "morph"
      ? MORPH_ANIMALS[Math.floor(this.rnd() * MORPH_ANIMALS.length)]
      : null;
    sfx.power();
    if (d.kind === "morph") sfx.morph();
    else if (d.kind === "sonic") sfx.zip();
    else if (d.kind === "jump") sfx.boing();
    else if (d.kind === "magnet") sfx.magnet();
    this.magic("cast", d.kind, x, z);
    this.toast(d.msg, "good");
    if (replaced) this.toast(`${replaced.emoji} ${replaced.name} cut short — one power runs at a time!`, "info");
    // fresh animal scent confuses the police — any hunt on us instantly breaks off
    if (d.kind === "morph" && this.chased) {
      for (const cop of this.cops) {
        if (cop.mode === "chase" && cop.targetCiv == null) { cop.mode = "return"; cop.timer = 0; }
      }
      this.clearWanted("🐾 The police sniffed around and lost you — you smell animal now!");
    }
  }

  private grazeSpot(an: Animal, farm: boolean): { x: number; z: number } | null {
    const city = an.kind === "dog" || an.kind === "cat";         // 🐕🐕‍⬛ dogs & the black cat wander the STREETS
    const grave = an.kind === "spider";                         // 🕷️ the giant yard spider lurks in the graveyard
    const mountain = an.kind === "ibex" || an.kind === "hare";  // 🏔️ alpine wildlife keeps to the mountain band
    // 🚜 DOMESTIC herds graze inside the city streets AND the near-city pastures
    const minR = city ? 10 : grave ? GRAVEYARD.r + 2 : mountain ? this.M.mountInner + 4
      : farm ? 12 : this.M.farmR + 6;
    const maxR = city ? this.M.cityR - 16 : grave ? GRAVEYARD.r - 3 : mountain ? this.M.mountOuter - 8
      : farm ? this.M.farmR - 8 : this.M.jungleR - 30;
    for (let i = 0; i < 12; i++) {
      const a = this.rnd() * Math.PI * 2, d = mountain ? 4 + this.rnd() * 8 : city ? 6 + this.rnd() * 14 : 7 + this.rnd() * 16;
      const x = an.x + Math.cos(a) * d, z = an.z + Math.sin(a) * d;
      const rr = Math.hypot(x, z);
      if (grave) { // the spider's yard is a small disc around the cemetery, not a ring
        if (Math.hypot(x - GRAVEYARD.x, z - GRAVEYARD.z) > GRAVEYARD.r - 3) continue;
      } else if (rr < minR || rr > maxR) continue;
      const chk = { x, z };
      resolve(chk, 0.6, this.world);
      if (Math.abs(chk.x - x) > 0.05 || Math.abs(chk.z - z) > 0.05) continue;
      return chk;
    }
    return null;
  }

  /* ================= 7 Nights: the survival-horror storyline ================= */

  /** (Re)spawn the 99-person crew — Poisson-disc scattered across the WHOLE town
   *  (min 15u between neighbours), not ringed around the player's drop spot like
   *  the old 15…87u rings that stacked the full lobby on ~5% of the map. Same
   *  names & colors every run, so the accusation mystery stays learnable. Shirt
   *  color = identity. */
  /* ---------------- 🪂 BOTS JUMP TOO ----------------
   * Every contestant rides the same dropship as you. Each bot gets a deterministic jump point on the flight line
   * (near the spot it was going to stand on) and a landing spot within glide reach of it. While a bot is in the
   * sky (`drop`) its simulated body is parked, inert, on that landing spot; only the renderer shows the ride, the
   * dive and the canopy (c.drop.x/y/z). On touchdown `drop` clears and the normal bot brain takes over there. */
  private planBotDrops() {
    const path = this.deployPath;
    if (!path || this.mode !== "match") return;
    const L = this.shipPathLen();
    const len = Math.hypot(path.x1 - path.x0, path.z1 - path.z0) || 1;
    const dx = (path.x1 - path.x0) / len, dz = (path.z1 - path.z0) / len;
    const rng = mulberry32((((this.rngSeed ?? 1337) ^ 0x5bd1e995) >>> 0) + 91);
    const plan = (c: SkyBody) => {
      const u = (c.x - path.x0) * dx + (c.z - path.z0) * dz;       // where along the route their spot lies
      const ju = Math.min(L * 0.985, Math.max(L * 0.06, u - (25 + rng() * 45)));
      const jx = path.x0 + dx * ju, jz = path.z0 + dz * ju;
      const dist = Math.hypot(c.x - jx, c.z - jz);
      if (dist > BOT_DROP_REACH) {
        // too far off the line to glide to: land on the nearest free ground within reach
        const k = BOT_DROP_REACH / dist;
        const s = this.spotAround(rng, jx + (c.x - jx) * k, jz + (c.z - jz) * k, 0, 14);
        c.x = s.x; c.z = s.z; c.tx = s.x; c.tz = s.z;
      }
      c.drop = { ph: "ship", ju, x: jx, z: jz, y: this.M.dropAlt, vx: 0, vz: 0, vy: 0, face: Math.atan2(dx, dz), t: 0 };
    };
    // the 99 contestants, then the town's NPCs (police officers and townsfolk): everyone arrives by the same ship
    for (const c of this.crew) { c.drop = undefined; if (c.alive && !c.replaced) plan(c); }
    for (const n of this.cops) { n.drop = undefined; if (!n.dead) plan(n); }
    for (const n of this.civs) { n.drop = undefined; if (!n.dead) plan(n); }
  }
  private stepBotDrops(dt: number) {
    const path = this.deployPath;
    if (!path) return;
    const len = Math.hypot(path.x1 - path.x0, path.z1 - path.z0) || 1;
    const dx = (path.x1 - path.x0) / len, dz = (path.z1 - path.z0) / len;
    for (const c of this.crew) if (c.drop) this.stepSkyBody(c, c.alive && !c.replaced, dx, dz, dt);
    for (const n of this.cops) if (n.drop) this.stepSkyBody(n, !n.dead, dx, dz, dt);
    for (const n of this.civs) if (n.drop) this.stepSkyBody(n, !n.dead, dx, dz, dt);
  }
  private stepSkyBody(c: SkyBody, alive: boolean, dx: number, dz: number, dt: number) {
    const d = c.drop;
    if (!d) return;
    // nobody carries a skydive into the night: at dusk everyone left in the sky is set down on their spot
    if (!alive || (this.phase !== "day" && this.phase !== "dawn")) { c.drop = undefined; return; }
    if (d.ph === "ship") {
      if (this.shipU < d.ju) return;                          // still aboard — the ship is what you see
      d.ph = "fall"; d.vy = -5; d.t = 0;
      d.vx = dx * DROP_SPEED * 0.45; d.vz = dz * DROP_SPEED * 0.45;
    }
    d.t += dt;
    const ground = this.M.terrain(d.x, d.z);
    const agl = d.y - ground;
    const tx = c.x - d.x, tz = c.z - d.z;
    const dist = Math.hypot(tx, tz);
    const top = d.ph === "fall" ? BOT_FALL_DRIFT : CHUTE_DRIFT + 2.5;
    const want = Math.min(top, dist * 1.5 + 1.5);
    const k = Math.min(1, dt * (d.ph === "fall" ? 2.2 : 3.6));
    const gx = dist > 0.5 ? (tx / dist) * want : 0, gz = dist > 0.5 ? (tz / dist) * want : 0;
    d.vx += (gx - d.vx) * k; d.vz += (gz - d.vz) * k;
    d.x += d.vx * dt; d.z += d.vz * dt;
    if (d.ph === "fall") {
      d.vy = Math.max(-FREEFALL_VMAX, d.vy - GRAVITY * dt * 1.35);
      // open late, but early enough that the remaining glide still reaches the landing spot (or at the safe height)
      const reachLeft = (CHUTE_DRIFT + 2.5) * (Math.max(0, agl) / CHUTE_VY);
      if (d.t > 0.5 && (agl <= CHUTE_AUTO_ALT || dist >= reachLeft * 0.9)) { d.ph = "chute"; d.t = 0; }
    } else {
      const flare = Math.min(1, Math.max(0, agl) / CHUTE_FLARE_H);
      d.vy += (-(CHUTE_FLARE_VY + (CHUTE_VY - CHUTE_FLARE_VY) * flare) - d.vy) * Math.min(1, dt * 2.6);
    }
    d.y += d.vy * dt;
    if (Math.hypot(d.vx, d.vz) > 1.5) d.face = Math.atan2(d.vx, d.vz);
    if (d.y <= ground + 0.02) {
      // touchdown: the body is already parked on its landing spot — hand it to its brain
      c.face = d.face;
      c.drop = undefined;
      if (dist2(c.x, c.z, this.player.x, this.player.z) < 90 * 90) this.fxQueue.push({ type: "confetti", x: c.x, y: ground + 0.2, z: c.z, hue: 0.6, kind: "dust", power: 0.3 });
    }
  }
  private spawnCrew() {
    const spots = scatterSpots(this.rnd, this.world, CREW_COUNT, 14, this.M.cityR - 14, BOT_SPAWN_GAP);
    for (let i = 0; i < CREW_COUNT; i++) {
      const spot = spots[i];
      const look = randomAppearance(this.rnd);
      // 🧍 the cast: each soul wears a rigged Polyfork character — picked from
      // the same seeded stream so every client's town has the IDENTICAL cast
      look.char = GLB_CHARACTERS[Math.floor(this.rnd() * GLB_CHARACTERS.length)].slug;
      look.shirt = CREW_COLORS[i % CREW_COLORS.length]; // the color IS the identity — clues depend on it
      // 🚓 every 5th seat is a police officer — POLICE_CREW uniformed souls among
      // the 100. Identity shirt stays (clues depend on it); the squad look adds
      // cap, badge, uniform pants. At dusk the badge is no cure for the hunger:
      // officers turn like everybody else and must FEED or crumble at sunrise.
      const cop = i % 5 === 0;
      if (cop) {
        const o = policeOutfitOf(POLICE_SEAT_OUTFITS[Math.floor(i / 5) % POLICE_SEAT_OUTFITS.length]);
        look.fac = "police";
        look.outfit = o.id;
        look.pants = o.look.pants ?? look.pants;
        look.shoe = o.look.shoe ?? look.shoe;
        look.cap = o.look.cap ?? true;
        look.capColor = o.look.capColor ?? look.capColor;
        look.glasses = o.look.glasses ?? false;
        if (o.look.hairStyle) look.hairStyle = o.look.hairStyle;
      }
      this.crew.push({
        id: this.nid(), name: cop ? `Officer ${CREW_NAMES[i]}` : CREW_NAMES[i], color: CREW_COLORS[i % CREW_COLORS.length], colorName: CREW_COLOR_NAMES[i % CREW_COLOR_NAMES.length], look, cop,
        x: spot.x, z: spot.z, vx: 0, vz: 0, face: this.rnd() * Math.PI * 2,
        alive: true, mode: "wander", tx: spot.x, tz: spot.z,
        timer: range(this.rnd, 2, 6), phase: Math.random() * 6,
        hp: CREW_HP, touchCd: 0, attackAnimT: 0, deathX: 0, deathZ: 0, clue: "", inspected: false, lifePct: 1,
        purse: Math.round(range(this.rnd, CREW_PURSE[0], CREW_PURSE[1])),
        // 🎒 every contestant starts with pocket change; wood/stone/snack fill up as they work & forage
        carry: { wood: 0, rock: 0, snack: null, coins: Math.round(range(this.rnd, 3, 12)) },
      });
    }
    // 🔍 spawn-scatter forensics — the "everyone started in the same place" check
    if (CREW_COUNT > 0) {
      let dMin = Infinity, dMax = 0;
      for (const c of this.crew) {
        const d = Math.hypot(c.x - this.playerSpawn.x, c.z - this.playerSpawn.z);
        if (d < dMin) dMin = d;
        if (d > dMax) dMax = d;
      }
      this.trace(`🎲 crew drop: ${CREW_COUNT} seats scattered ${dMin.toFixed(0)}–${dMax.toFixed(0)}u from your drop @ (${this.playerSpawn.x.toFixed(0)},${this.playerSpawn.z.toFixed(0)})`);
    }
  }

  /* ---------------- phase machine: day → dusk → night → dawn ---------------- */

  /* ---------------- 🧱 THE ZONE — PUBG-style safe circles ----------------
   * The match plays out on a ladder of circles (MapInfo.zoneRadii). Each circle's CENTRE is offset randomly
   * inside the previous one, so the safe ground is never just "the middle": it can sit in a village across
   * the map. The offsets come from the match seed (a relay session shares one seed), so every client agrees.
   * The NEXT safe circle (white on the maps) is known from the first second, and at each dawn the wall sweeps
   * toward it: centre and radius together. */
  zoneCircles: ZoneCircle[] = [];
  private zoneSeed = 0;
  private zoneFromC: ZoneCircle | null = null;
  private zcCache: ZoneCircle = { x: 0, z: 0, r: 0 };
  private zcAt = -1;
  private zoneWasSweeping = false;
  private zoneAnnounced = false;
  /** (re)roll the circle ladder. Relay sessions use the shared room seed; a solo match rolls fresh circles every time. */
  /** 🧰 a collision-free spot around (cx,cz) between rMin and rMax: loot inside a village (freeSpot only rings the map origin) */
  private spotAround(r: () => number, cx: number, cz: number, rMin: number, rMax: number): { x: number; z: number } {
    for (let i = 0; i < 30; i++) {
      const a = range(r, 0, Math.PI * 2), d = Math.sqrt(range(r, rMin * rMin, rMax * rMax));
      const p = { x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d };
      if (Math.hypot(p.x, p.z) > this.M.wallR - 60) continue;
      const q = { x: p.x, z: p.z };
      resolve(q, 0.9, this.world);
      if (Math.abs(q.x - p.x) > 0.05 || Math.abs(q.z - p.z) > 0.05) continue; // inside a wall / tree / car: try again
      return p;
    }
    return freeSpot(r, this.world, 20, this.M.wallR - 80);
  }
  /** villages & towns of a season arena (empty on the town island) */
  private seasonPois(): { x: number; z: number; r: number }[] {
    return this.M.seasonal ? ((this.world as { pois?: { x: number; z: number; r: number }[] }).pois ?? []) : [];
  }
  /** how much bigger than the town island this arena is (loot counts scale with it, 1..4) */
  private lootScale(): number { return this.M.seasonal ? Math.min(6, Math.max(1, (this.M.wallR / 712) ** 2)) : 1; }
  private rollZones(): void {
    this.zoneSeed = this.mp ? (this.rngSeed ?? MASTER_MATCH_SEED) : Math.floor(Math.random() * 2147483647);
    const radii = this.M.zoneRadii;
    const rng = mulberry32(((this.zoneSeed ^ 0x2f6e2b1) >>> 0) + 17);
    const out: ZoneCircle[] = [{ x: 0, z: 0, r: radii[0] }];
    for (let k = 1; k < radii.length; k++) {
      const prev = out[k - 1], r = radii[k];
      const room = Math.max(0, prev.r - r) * 0.88; // the new circle always stays fully inside the old one
      const a = rng() * Math.PI * 2;
      const mag = room * (0.4 + 0.6 * rng());
      out.push({ x: Math.round(prev.x + Math.cos(a) * mag), z: Math.round(prev.z + Math.sin(a) * mag), r });
    }
    this.zoneCircles = out;
    this.zcAt = -1;
  }
  private zoneLast(): number { if (this.zoneCircles.length === 0) this.rollZones(); return this.zoneCircles.length - 1; }
  /** 🧱 the circle the wall occupies RIGHT NOW (centre + radius, eased while it sweeps). Shared object: read, don't keep. */
  zoneCircle(): ZoneCircle {
    if (this.zcAt === this.elapsed) return this.zcCache;
    const last = this.zoneLast(); // (first: it may roll the ladder, and the array must be read AFTER that)
    const tgt = this.zoneCircles[Math.min(this.zoneLevel, last)];
    const z = this.zcCache, from = this.zoneFromC;
    if (from && this.elapsed < this.zoneShrinkAt + ZONE_SHRINK_S) {
      // the wall CLOSES IN over ZONE_SHRINK_S instead of teleporting — ease-in-out so it starts and settles gently
      const k = Math.max(0, (this.elapsed - this.zoneShrinkAt) / ZONE_SHRINK_S);
      const e = k * k * (3 - 2 * k);
      z.x = from.x + (tgt.x - from.x) * e; z.z = from.z + (tgt.z - from.z) * e; z.r = from.r + (tgt.r - from.r) * e;
    } else { z.x = tgt.x; z.z = tgt.z; z.r = tgt.r; }
    this.zcAt = this.elapsed;
    return z;
  }
  /** 🧱 current safe-zone radius in world units (level 0 = the whole map). */
  zoneRadius(): number { return Math.round(this.zoneCircle().r); }
  /** 🧱 the radius the wall is closing to (= zoneRadius() once it settles) */
  zoneTargetRadius(): number { const last = this.zoneLast(); return this.zoneCircles[Math.min(this.zoneLevel, last)].r; }
  /** 🧱 true while the wall is still sweeping inward */
  zoneShrinking(): boolean {
    return this.zoneFromC !== null && this.elapsed < this.zoneShrinkAt + ZONE_SHRINK_S;
  }
  /** 📍 the circle drawn WHITE on the maps: where the wall is heading while it sweeps, then the NEXT safe circle
   *  once it settles. null on the final circle. */
  zoneWhite(): ZoneCircle | null {
    if (this.mode === "lobby") return null; // the roaming lobby has no zone
    const last = this.zoneLast();
    if (this.zoneShrinking()) return this.zoneCircles[Math.min(this.zoneLevel, last)];
    return this.zoneLevel < last ? this.zoneCircles[this.zoneLevel + 1] : null;
  }
  /** the circle the NEXT dawn will leave the wall on (the current one once it is at its tightest) */
  zoneNextCircle(): ZoneCircle { const last = this.zoneLast(); return this.zoneCircles[Math.min(this.zoneLevel + 1, last)]; }
  /** distance from (x,z) to the centre of circle `c` (default: the wall right now) */
  zoneDist(x: number, z: number, c: ZoneCircle = this.zoneCircle()): number { return Math.hypot(x - c.x, z - c.z); }
  /** the nearest point to (x,z) that sits `margin` inside circle `c`: the spot to walk to when caught outside */
  zonePull(x: number, z: number, margin: number, c: ZoneCircle = this.zoneCircle()): { x: number; z: number } {
    const lim = Math.max(4, c.r - margin);
    const d = Math.hypot(x - c.x, z - c.z);
    if (d <= lim) return { x, z };
    const k = lim / d;
    return { x: c.x + (x - c.x) * k, z: c.z + (z - c.z) * k };
  }
  /** ⏱ seconds until the wall next starts closing (or until the current sweep ends). null = no more shrinks. */
  zoneEta(): { secs: number; sweeping: boolean } | null {
    if (this.mode === "lobby") return null;
    if (this.zoneShrinking()) return { secs: Math.max(0, this.zoneShrinkAt + ZONE_SHRINK_S - this.elapsed), sweeping: true };
    if (this.zoneLevel >= this.zoneLast()) return null;
    let s = Math.max(0, this.phaseT);
    // the shrink fires when the night turns to dawn: add the phases still to run before that
    switch (this.phase) {
      case "day": s += PHASE_DUSK_S + PHASE_NIGHT_S; break;
      case "dusk": s += PHASE_NIGHT_S; break;
      case "night": break;
      default: s += PHASE_DAY_S + PHASE_DUSK_S + PHASE_NIGHT_S; // dawn: the next shrink is a whole day away
    }
    return { secs: s, sweeping: false };
  }
  /** 📍 guidance numbers for the HUD: countdown, distance to the white circle and its bearing */
  private zoneGuide(): { zoneEta: number; zoneSweeping: boolean; zoneGuideDist: number; zoneGuideAng: number; zoneFinal: boolean; zoneOutDist: number } {
    const eta = this.zoneEta();
    const g = this.zoneWhite() ?? this.zoneCircle();
    const dx = g.x - this.player.x, dz = g.z - this.player.z;
    const dist = Math.max(0, Math.hypot(dx, dz) - g.r);
    // camera-relative bearing: forward = (-sin yaw, -cos yaw), right = (-fz, fx); clockwise angle from "ahead"
    const fx = -Math.sin(this.input.yaw), fz = -Math.cos(this.input.yaw);
    const ang = Math.atan2(dx * -fz + dz * fx, dx * fx + dz * fz);
    const wc = this.zoneCircle();
    const outDist = Math.max(0, Math.hypot(this.player.x - wc.x, this.player.z - wc.z) - wc.r);
    return { zoneEta: eta ? eta.secs : -1, zoneSweeping: !!eta?.sweeping, zoneGuideDist: dist, zoneGuideAng: ang, zoneFinal: this.mode !== "lobby" && this.zoneWhite() === null, zoneOutDist: outDist };
  }
  zoneShrinkAt = 0;
  private zoneRumbleT = 0;
  /** 🌅 radius the wall will hold AFTER the coming dawn shrink (equals the
   *  current radius once the wall is at its tightest — night 7 — when dawn
   *  no longer moves it). Dusk shelter picks & the pre-dawn march aim here so
   *  a night spent hiding is a morning still alive. */
  dawnWallRadius(): number { return this.zoneNextCircle().r; }
  /** 🌅 true during the last DAWN_WARN_S of the night — the warning window
   *  where everyone the sunrise wall would catch gets told to run for home. */
  dawnWarnActive(): boolean {
    return this.phase === "night" && this.phaseT > 0 && this.phaseT <= DAWN_WARN_S && !this.won && !this.lost;
  }

  /** 🧱 drain rate outside the wall right now (hp/s, grace ramp included). */
  private zoneDrain(): number {
    const lvl = Math.max(0, this.zoneLevel - 1);
    const graceK = this.zoneGraceT > 0 ? 1 - this.zoneGraceT / ZONE_GRACE_S : 1;
    return (ZONE_DRAIN_BASE + ZONE_DRAIN_STEP * lvl) * graceK;
  }

  /** 🧱 public read for the pause report: hp/s burning while you stand outside. */
  zoneDrainNow(): number {
    return this.zoneDrain();
  }

  /** Dawn after night N: the transparent wall slams down one ring tighter.
   *  Everyone outside it (player, bots, townsfolk) starts withering.
   *  🌐 THE HOST'S WALL IS THE LAW — guests never slam the wall on their own
   *  clock (their phaseT may drift from the host's, and a mid-match joiner
   *  never crossed the earlier dawns at all). The host shrinks and BROADCASTS
   *  the new level; every guest's wall lands within one RTT — same circle,
   *  same second, on every screen. The zone field on the 2 Hz phase packets
   *  re-arms anyone who missed the event (packet loss, late joiner). */
  private shrinkZone() {
    if (this.zoneLevel >= this.zoneLast()) return;
    if (this.mp && !this.mpHost) return; // the wall word comes from the host
    this.zoneFromC = { ...this.zoneCircle() };
    this.zoneLevel++;
    this.zcAt = -1;
    this.zoneShrinkAt = this.elapsed;
    this.zoneGraceT = ZONE_GRACE_S;
    const R = this.zoneTargetRadius();
    sfx.howl();
    sfx.wallMove();
    this.toast(`🧱 THE ZONE IS CLOSING — the blue wall sweeps toward the WHITE circle (${R}u) over ${ZONE_SHRINK_S}s. Get inside it!`, "bad");
    if (this.mp) this.netEmit?.({ t: "zone", level: this.zoneLevel, nightNo: this.nightNo });
  }
  /** 🧱 per-frame wall tick for the PLAYER: outside = health drains to death.
   *  🏆 FIXED: an early SOLE-SURVIVOR win no longer drops the wall — the safe
   *  circle keeps shrinking every dawn through night 7, and it still bites
   *  while you roam (it just can't kill you twice). Only the dead drift free. */
  private stepZone(dt: number) {
    this.zoneGraceT = Math.max(0, this.zoneGraceT - dt);
    const zc = this.zoneCircle();
    if (this.zoneShrinking() && !this.lost) {
      this.zoneRumbleT -= dt;
      const gap = Math.abs(Math.hypot(this.player.x - zc.x, this.player.z - zc.z) - zc.r);
      if (this.zoneRumbleT <= 0 && gap < 90) { sfx.wallMove(Math.max(0.25, 1 - gap / 90)); this.zoneRumbleT = 2.6; }
    }
    // 📍 PUBG beat: the first safe circle is on your map from the start, and a fresh one is marked the moment the wall stops
    if (this.mode === "match" && !this.deploy) {
      if (!this.zoneAnnounced && this.elapsed > 2 && this.zoneLevel === 0) {
        this.zoneAnnounced = true;
        const w = this.zoneWhite();
        if (w) this.toast(`📍 The first SAFE ZONE (${w.r}u wide) is marked WHITE on your map. The blue wall closes toward it at the first dawn. Plan your route!`, "info");
      }
      const sweeping = this.zoneShrinking();
      if (this.zoneWasSweeping && !sweeping && this.zoneLevel < this.zoneLast()) {
        const w = this.zoneWhite();
        if (w) { sfx.ding(); this.toast(`📍 NEW SAFE ZONE marked on your map (${w.r}u wide). The wall closes toward it at the next dawn.`, "info"); }
      }
      this.zoneWasSweeping = sweeping;
    }
    this.zoneToastCd = Math.max(0, this.zoneToastCd - dt);
    if (this.lost) { this.outsideWall = false; this.dawnLeft = 0; this.dawnOutside = false; return; }
    const R = zc.r;
    const d = Math.hypot(this.player.x - zc.x, this.player.z - zc.z);
    this.outsideWall = d > R;
    if (this.outsideWall && this.detainedT <= 0 && !this.playerInVan) {
      const drain = this.zoneDrain();
      if (drain > 0) {
        this.hp -= drain * dt;
        if (this.won && this.hp <= 0) this.hp = 1; // 🏆 already won — the wall stings but can't kill you twice
        this.hurtT = Math.max(this.hurtT, 0.3); // keeps the damage-flash edges red while draining
        // (NO screen shake here — the HUD paints a pulsing vignette instead;
        //  the old per-frame addShake(0.12) pinned trauma at max → violent nonstop shake)
        if (this.zoneToastCd <= 0) {
          this.zoneToastCd = 4.5;
          this.toast(`☢ OUTSIDE THE SAFE ZONE — your life is draining! ${Math.round(d - R)}u to safety — RUN to the white circle!`, "bad");
        }
      }
    }
    // 🌅 PRE-DAWN SAFE-ZONE WARNING — the wall slams one ring tighter the second
    // the sun rises, so the final DAWN_WARN_S of every night warns anyone the
    // NEW circle would catch: run inside now, or your morning starts with your
    // health boiling away. Night 7's wall is already at its tightest — nothing
    // changes at that sunrise, so nobody gets a phantom warning there.
    this.dawnLeft = this.dawnWarnActive() ? Math.max(0, this.phaseT) : 0;
    const nz = this.zoneNextCircle();
    const dawnR = nz.r;
    this.dawnOutside = this.dawnLeft > 0 && Math.hypot(this.player.x - nz.x, this.player.z - nz.z) > dawnR - 2;
    if (this.dawnOutside && !this.outsideWall && this.detainedT <= 0 && !this.playerInVan) {
      // only toasts when the red drain warning ISN'T already screaming (the OUT
      // banner carries the shrink countdown itself — no double drama in the feed)
      this.dawnWarnCd -= dt;
      if (this.dawnWarnCd <= 0) {
        this.dawnWarnCd = 11;
        sfx.howl(); // a far-off howl — the night itself telling you to go home
        this.toast(`🌅 The night ends in ${Math.ceil(this.phaseT)}s — the wall closes on the WHITE circle at sunrise and you're OUTSIDE it! ${Math.round(Math.hypot(this.player.x - nz.x, this.player.z - nz.z) - dawnR)}u to go — get inside!`, "bad");
      }
    } else this.dawnWarnCd = 0;
  }
  /** Advance the 7-Nights story clock. The visual day/night `clock` is SYNTHESIZED
   *  from the phase so sky, fog, lamps, windows & fireflies all follow the story. */
  private stepPhase(dt: number) {
    // lobby roam: the story clock is FROZEN in golden afternoon (no dusk
    // possessions, no shrinking wall, no win/loss while the countdown runs).
    if (this.mode === "lobby") {
      this.clock += (0.32 - this.clock) * Math.min(1, dt * 2.4);
      return;
    }
    this.phaseT -= dt;
    // 🕐 HOST-DOWN GUARD (guests): the story never CROSSES a phase transition
    // on its own while the host's clock stream is stale — a throttled/backgrounded
    // host tab freezes their phaseT, and a guest that marched on would flip
    // night→dawn, get snapped BACK by the host's next 2 Hz packet, and flip
    // again (flickering skies, two different day/night stories). Holding at
    // the boundary costs ~0.5 s of extra latency when the host is healthy and
    // buys a rock-solid shared story when they're not.
    const hostGone = this.mp && !this.mpHost && this.netPhaseAt > 0
      && performance.now() - this.netPhaseAt > 2500;
    if (this.phaseT <= 0) {
      if (hostGone) { this.phaseT = 0.12; return; } // hold — wait for the host's word
      switch (this.phase) {
        case "day":
          this.phase = "dusk";
          this.phaseT = PHASE_DUSK_S;
          this.choosePossessed();
          break;
        case "dusk":
          this.phase = "night";
          this.phaseT = PHASE_NIGHT_S;
          this.beginNight();
          break;
        case "night":
          this.phase = "dawn";
          this.phaseT = PHASE_DAWN_S;
          this.endNight(false);
          break;
        case "dawn":
          if (this.nightNo >= NIGHTS_TOTAL) this.winGame("dawn");
          else {
            this.nightNo++;
            this.phase = "day";
            this.phaseT = PHASE_DAY_S;
            this.toast(`☀️ DAY ${this.nightNo} of ${NIGHTS_TOTAL} — gather, build… and find the suspect.`, "info");
            // ⚠️ the withered get their morning warning again — the hunger
            // returns tonight and EVERY failed night burns deeper (…→ DEATH on 7)
            if (this.lifePct < 1) {
              const nextRung = DAWN_LIFE_PCT[Math.min(this.nightNo, NIGHTS_TOTAL)];
              const rungTxt = nextRung <= 0 ? "DEATH" : `${Math.round(nextRung * 100)}%`;
              this.toast(`⚠️ You're still at ${Math.round(this.lifePct * 100)}% life from last night. Fail to feed TONIGHT and it drops to ${rungTxt}.`, "bad");
            }
          }
          break;
      }
    }
    // 🌅🌇 ONE FORWARD-MOVING SKY. The visual clock (0.25 sunrise · 0.5 noon ·
    // 0.75 sunset · 0 midnight) now always ADVANCES with the story, so the sun
    // crosses the sky east → west, sets, the moon rides the night and the sun
    // comes back up in the EAST. The old targets parked the day at a fixed
    // 0.30, jumped to near-noon at dusk, and played dawn as the sunset in
    // REVERSE (0.74 → 0.30 in 9 s) — the transitions felt like a light switch.
    let target = this.skyClockTarget();
    if (this.previewClockPinned) target = this.previewClockValue; // 🌗 ?clock= tour — the sky stays pinned
    // ease along the SHORTEST way round the circle (the night wraps past 1 → 0)
    const dc = ((target - this.clock + 1.5) % 1) - 0.5;
    this.clock = (this.clock + dc * Math.min(1, dt * 2.4) + 1) % 1;
  }

  /** 🌗 where the sky should be for the current story beat (0..1, circular).
   *   day   0.27 → 0.70 morning → noon → late afternoon (last ~20 s = golden hour)
   *   dusk  0.70 → 0.795 the sunset itself: sun touches the horizon at 0.75
   *   night 0.795 → 1.205 moonlit dark; the final ~14 s start the blue hour
   *   dawn  0.205 → 0.27 first light → the sun breaks the eastern horizon (0.25) */
  private skyClockTarget(): number {
    const ease = (x: number) => x * x * (3 - 2 * x);
    const prog = (total: number) => Math.min(1, Math.max(0, 1 - Math.max(0, this.phaseT) / total));
    let c: number;
    switch (this.phase) {
      case "day": {
        // slow through midday, quicker into the golden hour at the end
        const p = prog(PHASE_DAY_S);
        c = 0.27 + 0.43 * (p < 0.8 ? p * 0.75 / 0.8 : 0.75 + (p - 0.8) / 0.2 * 0.25);
        break;
      }
      case "dusk": c = 0.70 + 0.095 * ease(prog(PHASE_DUSK_S)); break;
      case "night": {
        const p = prog(PHASE_NIGHT_S);
        // deep night holds most of it; the last stretch lifts toward first light
        c = 0.795 + 0.41 * (p < 0.82 ? p * 0.8 / 0.82 : 0.8 + (p - 0.82) / 0.18 * 0.2);
        break;
      }
      default: c = 0.205 + 0.065 * ease(prog(PHASE_DAWN_S)); // dawn
    }
    return c % 1;
  }
  /** 🩸 the player's effective max hp — the dawn mercy caps every heal at this. */
  private maxHp(): number { return 100 * this.lifePct; }

  /** 🩸 a contestant's effective max hp — CREW_HP scaled by their dawn-mercy share. */
  private crewMaxHp(c: Crew): number { return CREW_HP * (c.lifePct ?? 1); }

  /** Dusk: the contest takes its due — ~HALF of everyone still alive TURNS.
   *  The turned must FEED on a survivor before dawn or crumble with the sunrise.
   *  You never turn — the immune outsider every pack hunts. */
  private choosePossessed() {
    // idempotent: clear last dusk's flags before re-choosing (restarts & re-entries)
    for (const c of this.crew) { c.zombieTonight = false; c.fed = 0; }
    // 🌐 THE HOST'S ROSTER IS THE LAW. Every client used to roll its OWN beasts
    // with local RNG at dusk — player 1's night had beasts A/B/C hunting while
    // player 2 stared at a DIFFERENT trio hunting THEM: two screens, two
    // different nights, standing on the same street. Now guests pick nothing
    // (the roster event + the 2 Hz night piggyback deliver the host's list),
    // and the host broadcasts its list the moment it's drawn.
    if (this.mp && !this.mpHost) {
      this.possessed = [];
      this.nightDeaths = []; // fresh pile forensics each night
      return;
    }
    // 🩸 THE DAWN MERCY REPLACED THE CULL — the old late-night "wall's shadow"
    // clockwork deaths (22-40% of the lobby claimed at dusk) are gone: nobody
    // dies at morning OR dusk by roulette any more. The lobby collapses on its
    // own now — every unfed dawn survivor carries a permanently withered body
    // (DAWN_LIFE_PCT) that one good grab can finish, and night 7's unfed die.
    const aliveIdx = this.crew.map((c, i) => (c.alive ? i : -1)).filter((i) => i >= 0);
    const aliveAll = aliveIdx.length + this.remotes.filter((r) => r.alive).length + (this.lost ? 0 : 1);
    this.possessed = [];
    if (aliveAll <= 1) return;
    // half turn tonight — ceil tips odd numbers toward the horde; a 2-soul dusk
    // still turns 1, so the endgame is a proper final duel
    const want = Math.min(aliveIdx.length, Math.ceil(aliveAll / 2));
    const pool = [...aliveIdx];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    this.possessed = pool.slice(0, want); // tonight's TURNED roster (crew indices)
    for (const i of this.possessed) { const c = this.crew[i]; c.zombieTonight = true; c.fed = 0; }
    // 🌙 THE SPIRIT CHOOSES AT RANDOM — bots AND the real soul both wear the
    // hunger now. Most nights it's a 40% roll… but nights 3 & 6 it NEVER
    // misses you. A possessed player hunts with claws and must FEED before
    // dawn like any other husk — or crumble with the sunrise. (🌐 solo only:
    // the MP lobby draws its real-player beasts on the wire.)
    this.youFed = 0;
    if (!this.mp && !this.lost && aliveAll > 1
      && (PLAYER_NIGHTS.includes(this.nightNo) || this.rnd() < POSSESS_PLAYER_CHANCE)) {
      this.youPossessed = true;
      this.held = -1; // the beast's hands are its weapons
      // ⚠️ the WARNING rides the turn itself — you know EXACTLY what failing
      // this night costs BEFORE the dark takes you (n1 → 80% life … n6 → 20%,
      // night 7 → DEATH). No surprises at sunrise, only consequences.
      const duskCost = DAWN_LIFE_PCT[Math.min(this.nightNo, NIGHTS_TOTAL)];
      const duskCostTxt = duskCost <= 0 ? "DEATH" : `${Math.round(duskCost * 100)}% life`;
      this.toast(`🌙 THE SPIRIT CHOSE YOU — tonight YOU are the beast. FEED on the living before dawn… or crumble with it. ⚠️ WARNING: no meal by sunrise costs ${duskCostTxt}!`, "bad");
      this.trace(`🌙 dusk n${this.nightNo}: the PLAYER turns tonight (${PLAYER_NIGHTS.includes(this.nightNo) ? "destined night" : "random roll"}); fail cost = ${duskCostTxt}`);
    }
    sfx.howl();
    if (want > 0) this.toast(`🌙 DUSK — ${want} of ${aliveAll} survivors are TURNING. They must FEED before dawn… or crumble.`, "bad");
    this.trace(`🌙 dusk n${this.nightNo}: roster ${this.possessed.length} turned of ${aliveAll} alive (${aliveIdx.length} bots + ${this.remotes.filter((r) => r.alive).length} remote + ${this.lost ? 0 : 1} you); nightDeaths cleared`);
    this.nightDeaths = []; // fresh pile forensics each night
    // 🌐 the drawn roster rides the wire — every guest's night mirrors ours
    if (this.mp) this.netEmit?.({ t: "roster", possessed: [...this.possessed], beastSlots: [...this.mpBeastSlots], nightNo: this.nightNo });
  }

  /** Night falls: the TURNED rise from the dirt where they stood — a hungering
   *  pack with everything to prove: feed before dawn, or crumble. */
  private beginNight() {
    startDrone();
    this.zombies = this.possessed
      .map((idx) => this.crew[idx])
      .filter((c) => c && c.alive)
      .map((c) => ({ id: this.nid(), owner: c.id, x: c.x, z: c.z, vx: 0, vz: 0, face: c.face, phase: Math.random() * 6, touchCd: 0, hp: ZOMBIE_HP, dead: false, hoard: 0, chkT: 0, chkX: 0, chkZ: 0, sideT: 0, sideDx: 0, sideDz: 0 }));
    this.zRev++;
    const zc = this.zombies.length;
    if (zc > 0) {
      sfx.scream();
      this.toast(`🌑 NIGHT ${this.nightNo} — ${zc} rise${zc > 1 ? "" : "s"} from the dirt where they stood. They HUNT you. FIGHT (F) or RUN!`, "bad");
    }
    // 🩸 the hunger wakes IN YOU — the beast rises where YOU stand: claw (F)
    // the living, FEED before dawn, or the sunrise burns your life down a rung
    if (!this.mp && this.youPossessed && !this.lost) {
      sfx.howl();
      const nightCost = DAWN_LIFE_PCT[Math.min(this.nightNo, NIGHTS_TOTAL)];
      const nightCostTxt = nightCost <= 0 ? "DEATH — the last night spares NOBODY" : `${Math.round(nightCost * 100)}% life`;
      this.toast(`🌑 THE HUNGER WAKES IN YOU — claw (F) the living and FEED before dawn. The pack will not spare you… the sun will not either! ⚠️ No meal by sunrise = ${nightCostTxt}.`, "bad");
    }
    // 🐕‍🦺 the dark takes the strays too — every dog in town turns into a
    // rotting hound. Faster than any shambler, but frail: 3 punches ends one.
    let hounds = 0;
    for (const an of this.animals) {
      if (an.kind !== "dog" || an.dead) continue;
      an.zombie = true;
      an.hp = ZOMDOG_HP;
      an.resting = false;
      an.touchCd = 0;
      // 💥 a visible red burst marks the TURN — even across the street you
      // watch your friendly stray fall apart into something that hunts you
      this.fxQueue.push({ type: "confetti", x: an.x, y: 0.8, z: an.z, hue: 0.0, kind: "blood" });
      hounds++;
    }
    if (hounds > 0) {
      sfx.howl();
      this.toast(`🐕‍🦺 Even the street dogs TURNED — ${hounds} zombie hounds${hounds > 1 ? "" : ""} prowl tonight. They're fast… but frail.`, "bad");
    }
    // 🔍 horde-drop forensics: how spread out did the pack rise?
    if (zc > 1) {
      let dMin = Infinity;
      for (let i = 0; i < this.zombies.length; i++) {
        const a = this.zombies[i];
        for (let j = i + 1; j < this.zombies.length; j++) {
          const b = this.zombies[j];
          const d = Math.hypot(a.x - b.x, a.z - b.z);
          if (d < dMin) dMin = d;
        }
      }
      this.trace(`🌑 night n${this.nightNo}: ${zc} risen + ${hounds} hounds; closest pair ${dMin.toFixed(1)}u apart (risen where they stood, latch = fresh)`);
    } else {
      this.trace(`🌑 night n${this.nightNo}: ${zc} risen + ${hounds} hounds`);
    }
  }

  /** Dawn: the contest's reckoning. The turned who never FEED walk into the
   *  day with their life BURNED down a rung (n1 → 80% … n6 → 20%) — only the
   *  LAST night's unfed die. Nights survived + recap. */
  private endNight(early: boolean) {
    let crumbled = 0;
    let withered = 0;
    for (let i = 0; i < this.crew.length; i++) {
      const c = this.crew[i];
      if (!c.zombieTonight) continue;
      if (c.alive && (c.fed ?? 0) <= 0) {
        // 🩸 DAWN MERCY — the unfed no longer crumble to dust (nights 1-6):
        // they walk into the day with the hunger's share of their life BURNED
        // away (n1 → 80% … n6 → 20%). Only the LAST night's failure is fatal.
        const dawnCost = DAWN_LIFE_PCT[Math.min(this.nightNo, NIGHTS_TOTAL)];
        if (dawnCost <= 0) {
          this.killCrew(i, false, -1, true); crumbled++; // the last night takes its due
        } else {
          c.lifePct = dawnCost;
          c.hp = Math.min(c.hp, this.crewMaxHp(c)); // the withering caps every future heal
          withered++;
        }
      }
      c.zombieTonight = false; c.fed = 0;
    }
    // 🩸 the possessed PLAYER must feed too — no kill before sunrise and the
    // hunger burns YOUR life down the same ladder (night 7 still kills you)
    const youWereBeast = this.youPossessed;
    if (!this.mp && youWereBeast && !this.lost) {
      if (this.youFed <= 0) {
        const youCost = DAWN_LIFE_PCT[Math.min(this.nightNo, NIGHTS_TOTAL)];
        if (youCost <= 0) {
          this.toast("🩸 You never FEED — the sunrise crumbles you to dust. The night claims its own…", "bad");
          this.die();
        } else {
          // ⚠️ WARNING FOR THE NEXT DAY — you didn't survive clean, and tomorrow
          // the hunger returns: the toast names the EXACT price of failing again
          this.lifePct = youCost;
          this.hp = Math.min(this.hp, this.maxHp());
          const nxt = DAWN_LIFE_PCT[Math.min(this.nightNo + 1, NIGHTS_TOTAL)];
          const nxtTxt = nxt <= 0 ? "DEATH" : `${Math.round(nxt * 100)}%`;
          this.toast(`⚠️ WARNING — you did NOT survive the night clean: the hunger burned your life to ${Math.round(youCost * 100)}%. It returns tonight — feed before dawn or your life drops to ${nxtTxt}.`, "bad");
          this.trace(`🩸 dawn n${this.nightNo}: the player survived UNFED — life capped at ${Math.round(youCost * 100)}% (next failure = ${nxtTxt})`);
        }
      } else {
        this.toast(`🩸 You fed on ${this.youFed} — the hunger sleeps. You wake HUMAN again.`, "good");
      }
    }
    this.possessed = [];
    this.youPossessed = false;
    this.youFed = 0;
    this.mpBeastSlots = [];
    for (const r of this.remotes) r.beast = false;
    // 🩸 the last soul standing while the pack owned the night — the beast wins
    if (!this.mp && youWereBeast && !this.lost && !this.won) {
      const souls = this.crew.filter((c) => c.alive).length + this.remotes.filter((r) => r.alive).length;
      if (souls === 0) this.winGame("beast");
    }
    // 🌅 the beast forms dissolve with the light — every purse they swallowed
    // spills back where they stand, crumbled or fed: the night's takings return
    for (const zb of this.zombies) {
      if (!zb.dead && (zb.hoard ?? 0) > 0) this.dropLoot(zb.x, zb.z, zb.hoard ?? 0, "a zombie's spilled hoard");
    }
    this.zombies = [];
    this.zRev++;
    // 🩸 THE DAWN CAP IS GONE — nobody dies at sunrise by head-count any more.
    // The withered-ladder (DAWN_LIFE_PCT) collapses the lobby on its own: every
    // unfed dawn survivor is one grab from falling, and night 7's unfed die.
    this.nightsSurvived = Math.min(NIGHTS_TOTAL, this.nightNo);
    // 🔍 dawn forensics — the "everyone died in the same place" report card
    if (this.nightDeaths.length > 0) {
      let pile = 0, px = 0, pz = 0;
      for (const d of this.nightDeaths) {
        let n = 0;
        for (const o of this.nightDeaths) if (Math.hypot(d.x - o.x, d.z - o.z) < 15) n++;
        if (n > pile) { pile = n; px = d.x; pz = d.z; }
      }
      const civNight = this.nightDeaths.filter((d) => d.cause === "civ").length;
      const copNight = this.nightDeaths.filter((d) => d.cause === "cop").length;
      this.trace(`🌅 dawn n${this.nightNo}: ${this.nightDeaths.length - civNight - copNight} contestants + ${civNight} townsfolk + ${copNight} officers died tonight; biggest single pile = ${pile} bodies within 15u @ (${px.toFixed(0)},${pz.toFixed(0)})${pile >= 5 ? "  ⚠️ still clustered" : " ✓ spread"}`);
    }
    // 🧱 dawn after night N — the transparent wall slams down one ring tighter
    this.shrinkZone();
    // 🐕 sunrise breaks the hounds' curse — strays shake off the rot; any you
    // slew is replaced by a fresh stray wandering in from the edge of town
    for (const an of this.animals) {
      if (an.kind === "dog") {
        an.zombie = false;
        an.hp = undefined;
        an.resting = false;
        if (an.dead) {
          const t = freeSpot(this.rnd, this.world, 14, this.M.cityR - 14);
          an.x = t.x; an.z = t.z; an.tx = t.x; an.tz = t.z;
          an.vx = 0; an.vz = 0; an.dead = false;
        }
        continue;
      }
      // 🌿 the wild refills too — anything the food chain took overnight is
      // replaced by a fresh wanderer in its home band
      if (!an.dead) continue;
      const farm = an.kind === "cow" || an.kind === "chicken" || an.kind === "pig" || an.kind === "sheep" || an.kind === "goat" || an.kind === "duck";
      const mountain = an.kind === "ibex" || an.kind === "hare";
      const grave = an.kind === "spider";
      const cat = an.kind === "cat";
      let t: { x: number; z: number };
      if (grave) {
        const a = range(this.rnd, 0, Math.PI * 2), d = range(this.rnd, 6, GRAVEYARD.r - 6);
        t = { x: GRAVEYARD.x + Math.cos(a) * d, z: GRAVEYARD.z + Math.sin(a) * d };
        resolve(t, 0.6, this.world);
      } else if (mountain) {
        t = freeSpot(this.rnd, this.world, this.M.mountInner + 4, this.M.mountOuter - 8);
        for (let tries = 0; tries < 6 && this.M.terrain(t.x, t.z) > 11; tries++) {
          const q = freeSpot(this.rnd, this.world, this.M.mountInner + 4, this.M.mountOuter - 8);
          t.x = q.x; t.z = q.z;
        }
      } else if (cat) {
        t = freeSpot(this.rnd, this.world, 14, this.M.cityR - 14);
      } else {
        t = freeSpot(this.rnd, this.world,
          farm ? this.M.cityR + 8 : this.M.farmR + 10,
          farm ? this.M.farmR - 10 : this.M.jungleR - 24);
      }
      an.x = t.x; an.z = t.z; an.tx = t.x; an.tz = t.z;
      an.vx = 0; an.vz = 0; an.dead = false; an.resting = false; an.hp = undefined;
    }
    if (!early) this.points += POINTS_NIGHT;
    if (crumbled > 0) this.toast(`💀 ${crumbled} zombie${crumbled > 1 ? "s" : ""} crumbled at sunrise — the hunger won.`, "info");
    // ⚠️ THE MORNING WARNING — the lobby hears exactly who walked out unfed and
    // what failing the NEXT night costs (the ladders' next rung, or DEATH on 7)
    if (withered > 0) {
      const burned = DAWN_LIFE_PCT[Math.min(this.nightNo, NIGHTS_TOTAL)];
      const nxt = DAWN_LIFE_PCT[Math.min(this.nightNo + 1, NIGHTS_TOTAL)];
      const nxtTxt = nxt <= 0 ? "DEATH" : `${Math.round(nxt * 100)}% life`;
      this.toast(`🩸 ${withered} soul${withered > 1 ? "s" : ""} never fed — life burned to ${Math.round(burned * 100)}%. ⚠️ WARNING: fail again tonight and it drops to ${nxtTxt}.`, "bad");
      this.trace(`🩸 dawn n${this.nightNo}: ${withered} unfed survivors withered to ${Math.round(burned * 100)}% life (next rung = ${nxtTxt})`);
    }
    // 🌤️ the living city refills — but the later nights scare newcomers off:
    // dawns after nights 1-2 the town repopulates like nothing happened, night 3
    // only the brave return, night 4 a last trickle, and from night 5 on the
    // streets stay EMPTY — the endgame town belongs to the contestants alone.
    let revived = 0;
    const deadCivs = this.civs.filter((c) => c.dead);
    const revShare = this.nightNo <= 2 ? 1 : this.nightNo === 3 ? 0.6 : this.nightNo === 4 ? 0.3 : 0;
    const revMax = Math.max(20, Math.min(this.M.cityR - 10, this.zoneRadius() - 12)); // 🧱 fresh faces wake INSIDE the wall
    const revQuota = Math.floor(deadCivs.length * revShare);
    for (const c of deadCivs) {
      if (revived >= revQuota) break;
      const q0 = freeSpot(this.rnd, this.world, 12, revMax);
      const t = this.zonePull(q0.x, q0.z, 12);
      c.x = t.x; c.z = t.z; c.tx = t.x; c.tz = t.z;
      c.vx = 0; c.vz = 0; c.dead = false; c.looted = false;
      c.mode = "wander"; c.timer = range(this.rnd, 1, 5);
      c.purse = Math.round(range(this.rnd, CIV_PURSE[0], CIV_PURSE[1]));
      c.hp = undefined; c.panicT = 0; c.fearX = undefined; c.fearZ = undefined; // fresh face, old fears gone
      revived++;
    }
    if (revived > 0) this.toast(`🌤️ Dawn light… ${revived} fresh face${revived > 1 ? "s" : ""} wander${revived > 1 ? "" : "s"} back into town (and 💰 loot may still lie where the fallen did).`, "info");
    else if (deadCivs.length > 0 && this.nightNo >= 5) this.toast(`🏚️ The streets stay empty — after night ${this.nightNo}, nobody dares wander back into town.`, "info");
    // 🚔 the station refills — fresh officers take the morning shift while the
    // town still believes in law (same curve as the town: nights 5+ stay dark)
    let copRevived = 0;
    const deadCops = this.cops.filter((c) => c.dead);
    const copQuota = Math.floor(deadCops.length * revShare);
    for (const c of deadCops) {
      if (copRevived >= copQuota) break;
      const t = this.safeCopSpot();
      c.x = t.x; c.z = t.z; c.tx = t.x; c.tz = t.z;
      c.vx = 0; c.vz = 0;
      c.dead = false; c.deadT = 0;
      c.mode = "patrol"; c.timer = 0; c.alertT = 0;
      c.targetCiv = undefined; c.targetCrew = undefined; c.copCd = 2;
      c.panicT = 0; c.fearX = undefined; c.fearZ = undefined;
      c.hp = COP_HP;
      copRevived++;
    }
    if (copRevived > 0) this.toast(`🚔 Dawn shift… ${copRevived} fresh officer${copRevived > 1 ? "s" : ""} clock${copRevived > 1 ? "" : "s"} in — the morning beat resumes.`, "info");
    else if (deadCops.length > 0 && this.nightNo >= 5) this.toast("🚳 The station stays dark — no officer dares walk the morning beat anymore.", "info");
    this.civsLostTonight = 0;
    stopDrone(); stopInsects(); // 🦗 the chorus falls silent with the light
    sfx.bell();
    const aliveCrew = this.crew.filter((c) => c.alive).length;
    const aliveAll = aliveCrew + this.remotes.filter((r) => r.alive).length + (this.lost ? 0 : 1);
    this.toast(`🌅 DAWN — night ${this.nightNo} survived. ${aliveAll} of ${PLAYERS_TOTAL} still breathe${aliveAll > 1 && aliveAll <= 4 ? "… it's nearly over." : "."}`, "good");
  }

  private winGame(reason: "dawn" | "solo" | "beast") {
    if (this.won || this.lost) return;
    this.won = true;
    botBrain.flush(); // 🧠 a win makes the town study you HARDER next match
    this.cheerT = 8; // 🙌 victory — arms up, little hops
    this.wonAt = this.elapsed;
    if (reason === "dawn") this.nightsSurvived = NIGHTS_TOTAL;
    this.points += WIN_BONUS;
    stopDrone(); stopInsects(); // 🦗 the chorus falls silent with the light
    sfx.win();
    if (reason === "dawn") this.toast(`🌅 DAWN AFTER NIGHT 7 — LAST ONE STANDING OUT OF ${PLAYERS_TOTAL}! The town is yours!`, "good");
    else if (reason === "solo") this.toast(`🔪 Everyone is gone… you are the SOLE SURVIVOR — #1 of ${PLAYERS_TOTAL}.`, "good");
    else this.toast("🩸 The pack is complete. None remain… but YOU.", "good");
  }

  /** The player died — in 7Nights there is no dizzy respawn. The dark takes you. */
  private die() {
    if (this.won || this.lost) return;
    this.lost = true;
    botBrain.flush(); // 🧠 even a loss teaches the town something about you
    // 🚗 die at the wheel → the car PARKS right here and its pose stream stops:
    // every peer's mirror releases it within a beat, so another LICENSED soul
    // can walk up and claim it (a dead owner never keeps a car hostage — that
    // was the "hearse locked forever after its driver died" bug). Riding
    // shotgun? The body tumbles off the running board too.
    if (this.drive) this.exitCar();
    if (this.ride) this.exitRide(true);
    this.breakEmote(); // 🎭 the party is over
    this.deathT = 0; // 🎬 the death fall starts — the recap waits until the body settles
    stopDrone(); stopInsects(); // 🦗 the chorus falls silent with the light
    sfx.lose();
    const place = this.crew.filter((c) => c.alive).length + this.remotes.filter((r) => r.alive).length + 1;
    this.deathPlace = place;
    this.toast(`🩸 The darkness took you on night ${this.nightNo}… PLACED #${place} OF ${PLAYERS_TOTAL}. You watch the others now. Esc: main menu.`, "bad");
  }

  /* ---------------- crew AI: wander by day, hide by night, hunt when possessed ---------------- */

  private stepCrew(dt: number) {
    const p = this.player;
    // 🛖 once per frame — how many hiding souls already crowd each shelter,
    // AND how many bots are ASSIGNED to each shelter this dusk (sticky picks).
    // The dusk/night hide pass uses both to spread the lobby across EVERY
    // hideout instead of ninety contestants funneling into one doorway that
    // the pack then butchers in a single pile.
    const shelterCrowd = new Array(this.hideSpots.length).fill(0);
    const shelterAssigned = new Array(this.hideSpots.length).fill(0);
    if (this.phase !== "day" && this.phase !== "dawn") {
      for (const o of this.crew) {
        if (!o.alive || o.mode === "possessed") continue;
        if (o.hideHi !== undefined && o.hideHi >= 0 && o.hideHi < this.hideSpots.length) shelterAssigned[o.hideHi]++;
        for (let hi = 0; hi < this.hideSpots.length; hi++) {
          if (dist2(o.x, o.z, this.hideSpots[hi].x, this.hideSpots[hi].z) < 7 * 7) shelterCrowd[hi]++;
        }
      }
    }
    // 🎯 per-frame goodie claims — each loose snack/cash pile/gem can only be
    // TARGETED by one forager at a time (cleared & re-claimed every frame)
    this.goodieClaims.clear();
    for (let i = 0; i < this.crew.length; i++) {
      const c = this.crew[i];
      if (!c.alive) { c.deathT = (c.deathT ?? 0) + dt; continue; } // ⏱️ the corpse choreography clock runs
      if (c.drop) { c.phase += dt; continue; } // still in the sky: the dive is stepped in stepBotDrops
      c.phase += dt;
      c.touchCd = Math.max(0, c.touchCd - dt);
      c.boostT = Math.max(0, (c.boostT ?? 0) - dt); // ⚡ gem rush decays in real time
      c.fearT = Math.max(0, (c.fearT ?? 0) - dt);   // 🫨 crime-scene terror decays
      c.invulnT = Math.max(0, (c.invulnT ?? 0) - dt);
      if (c.seekBlock) { c.seekBlock.t -= dt; if (c.seekBlock.t <= 0) c.seekBlock = null; } // 🧱 unreachable-goodie blacklist decays
      c.avoidT = Math.max(0, (c.avoidT ?? 0) - dt);              // 🧱 beast prey-avoid decays
      // 🚗 KNOCKDOWN — floored by a car or a mercy blow: lie there, then push up.
      // While down the world keeps moving around them (they're not dead!)
      if ((c.downT ?? 0) > 0) {
        c.downT = (c.downT ?? 0) - dt;
        c.vx *= Math.exp(-dt * 6); c.vz *= Math.exp(-dt * 6);
        if ((c.downT ?? 0) <= 0) {
          c.getupT = 1; // the rise unfolds (renderer plays the push-off)
          // 🧠 RISING DECISION — run or fight back: brave souls floored by YOUR
          // car/blade chase the attacker with a hot grudge, the rest flee & heal
          if (c.angry && !this.drive && !this.ride) {
            c.angry = false;
            c.retaliateT = RETALIATE_S + 5; // payback grudge — chase the driver!
            c.fearT = 0;
            if (dist2(c.x, c.z, p.x, p.z) < 26 * 26) this.toast(`😤 ${c.name} is back up — and they want PAYBACK!`, "bad");
          } else {
            c.fearT = 4.5; c.fearX = p.x; c.fearZ = p.z; c.seek = null;
          }
        }
        continue;
      }
      if ((c.getupT ?? 0) > 0) { c.getupT = Math.max(0, (c.getupT ?? 0) - dt / PED_GETUP_S); continue; }
      // 🩹 out-of-combat healing — a bot that fled a fight (and isn't being
      // chased) slowly patches up, so fleeing is a REAL strategy, not a delay
      if ((c.fearT ?? 0) > 0 && (c.retaliateT ?? 0) <= 0 && c.hp < this.crewMaxHp(c)) {
        c.hp = Math.min(this.crewMaxHp(c), c.hp + 5 * dt); // 🩸 the withered never regrow past their burned share
      }
      // 🤖 THE HOST'S BOT TOWN IS THE TRUTH — once the crew mirror is live the
      // guest's private forage/hide/joyride brains park for good (a private
      // brain would fight the mirrored poses and every screen would grow its
      // own divergent bot town — the "different bots / different food" bug).
      // Deaths & possessions keep flowing through crewDeath / roster events;
      // the swipe clock runs so mirrored scuffles still animate.
      if (this.netCrewMirror && !this.mpHost) {
        c.attackAnimT = Math.max(0, (c.attackAnimT ?? 0) - dt);
        continue;
      }
      const d2p = dist2(c.x, c.z, p.x, p.z);

      // 🧱 THE WALL — lingering beyond the safe circle withers the body.
      // Everyone but the possessed pack marches back inside (the pack still
      // drains too — the wall spares nobody — but it hunts wherever prey runs).
      const zc = this.zoneCircle();
      const zR = zc.r;
      const dCz = Math.hypot(c.x - zc.x, c.z - zc.z);
      if (dCz > zR - 2) {
        // 🌐 guests don't judge a host-driven hunter's fate (stream + events own it)
        if (!(this.mp && !this.mpHost && c.mode === "possessed")) {
          c.hp -= this.zoneDrain() * dt * 1.5; // bots wither a touch faster — keeps the lobby inside the circle
          if (c.hp <= 0) { this.killCrew(i, false, -1, false, false, true); continue; }
        }
        if (dCz > zR - 12 && c.mode !== "possessed") {
          const back = this.zonePull(c.x, c.z, 15, zc);
          stepNpc(c, back.x, back.z, CREW_SPEED * 1.35, dt, this.world);
          continue;
        }
      }

      if (c.mode === "possessed") {
        // 🩸 THE PACK — each beast hunts a living soul (crew, townsfolk, or you), fears fire, chews barricades
        if (this.mp && !this.mpHost) {
          // 🌐 the host's pack is the truth — guests mirror poses from the AI
          // stream (their claw damage rides the host's dmg event, so nobody
          // bleeds twice from mirrored packs); only the swipe clock runs here
          c.attackAnimT = Math.max(0, c.attackAnimT - dt);
          continue;
        }
        if (c.drive) this.endBotDrive(c); // 🚗 the turning never finishes a joyride
        c.attackAnimT = Math.max(0, c.attackAnimT - dt);
        // nearest-prey scan (crew → townsfolk → real players → the law)
        let bx = p.x, bz = p.z, bd = d2p, bVictim = -1, bCiv: Npc | null = null, bRemote: RemotePlayer | null = null, bCop: Npc | null = null;
        if (this.detainedT > 0 || this.drive) { bd = Infinity; } // can't reach you in the van / the car
        for (let j = 0; j < this.crew.length; j++) {
          const o = this.crew[j];
          if (j === i || !o.alive || o.mode === "possessed") continue; // the pack never turns on itself
          if (c.avoidT > 0 && o.id === c.avoidId) continue;            // 🧱 that soul is walled in — hunt reachable prey
          const d = dist2(c.x, c.z, o.x, o.z);
          if (d < bd) { bd = d; bx = o.x; bz = o.z; bVictim = j; bCiv = null; bRemote = null; bCop = null; }
        }
        // 💀 townsfolk caught out in the dark are prey too
        for (const cv of this.civs) {
          if (cv.dead || cv.drop) continue;
          if (c.avoidT > 0 && cv.id === c.avoidId) continue; // 🧱 skipped — can't be reached
          const d = dist2(c.x, c.z, cv.x, cv.z);
          if (d < bd) { bd = d; bx = cv.x; bz = cv.z; bVictim = -1; bCiv = cv; bRemote = null; bCop = null; }
        }
        // 👮 officers out on the night beat are prey too
        for (const cp of this.cops) {
          if (cp.dead || cp.drop) continue;
          if (c.avoidT > 0 && cp.id === c.avoidId) continue;
          const d = dist2(c.x, c.z, cp.x, cp.z);
          if (d < bd) { bd = d; bx = cp.x; bz = cp.z; bVictim = -1; bCiv = null; bRemote = null; bCop = cp; }
        }
        // 🌐 real players are prey too — the pack SWOOPS on their avatars (the
        // drama is shared; the actual HP hit lands from the hunter inside THEIR
        // own client, so nobody takes double damage from mirrored packs)
        for (const r of this.remotes) {
          if (!r.alive) continue;
          const d = dist2(c.x, c.z, r.x, r.z);
          if (d < bd) { bd = d; bx = r.x; bz = r.z; bVictim = -1; bCiv = null; bRemote = r; }
        }
        // 🎯 anti-funnel LATCH — the pack used to re-funnel onto the globally
        // nearest soul every frame, stampeding fifty beasts into one butchering
        // pile. Now each beast sticks with its marked victim until it dies,
        // is walled, or someone else gets 2.8× closer.
        let tx = bx, tz = bz, td = bd, victim = bVictim, victimCiv = bCiv, remoteVictim = bRemote, copVictim = bCop;
        let latched = false;
        if (c.preyKind === "crew" && c.preyId !== undefined) {
          const vi = this.crew.findIndex((o) => o.id === c.preyId);
          const o = vi >= 0 ? this.crew[vi] : null;
          if (o && o.alive && o.mode !== "possessed" && !(c.avoidT > 0 && o.id === c.avoidId)) {
            const d = dist2(c.x, c.z, o.x, o.z);
            if (d < 95 * 95 && d <= bd * 2.8) { tx = o.x; tz = o.z; td = d; victim = vi; victimCiv = null; remoteVictim = null; latched = true; }
          }
        } else if (c.preyKind === "civ" && c.preyId !== undefined) {
          const cv = this.civs.find((o) => o.id === c.preyId);
          if (cv && !cv.dead && !(c.avoidT > 0 && cv.id === c.avoidId)) {
            const d = dist2(c.x, c.z, cv.x, cv.z);
            if (d < 95 * 95 && d <= bd * 2.8) { tx = cv.x; tz = cv.z; td = d; victim = -1; victimCiv = cv; remoteVictim = null; latched = true; }
          }
        } else if (c.preyKind === "remote" && c.preySlot !== undefined) {
          const r = this.remotes.find((o) => o.slot === c.preySlot);
          if (r && r.alive) {
            const d = dist2(c.x, c.z, r.x, r.z);
            if (d < 95 * 95 && d <= bd * 2.8) { tx = r.x; tz = r.z; td = d; victim = -1; victimCiv = null; remoteVictim = r; latched = true; }
          }
        } else if (c.preyKind === "you" && this.detainedT <= 0 && !this.drive && !this.ride) {
          if (d2p < 95 * 95 && d2p <= bd * 2.8) { tx = p.x; tz = p.z; td = d2p; victim = -1; victimCiv = null; remoteVictim = null; latched = true; }
        }
        if (!latched && bd < Infinity) {
          // 🎯 diverse mark — weighted random over living souls (not always the
          // nearest one); souls already swarmed are discounted so the PACK
          // spreads across the lobby exactly like the shambler horde does
          const pick = this.pickDiversePrey(c, {
            avoidId: c.avoidId, avoidT: c.avoidT, excludeCi: i,
            includeYou: this.detainedT <= 0 && !this.drive && !this.ride,
            includeCivs: true, includeRemotes: true, includeCops: true,
            sniff: 70, cap: ZOMBIE_SWARM_CAP, farHunt: false,
          });
          if (pick && pick.kind === "remote") {
            const r = this.remotes.find((o) => o.slot === pick.slot);
            if (r) { c.preyKind = "remote"; c.preySlot = pick.slot; c.preyId = undefined; remoteVictim = r; victimCiv = null; victim = -1; copVictim = null; tx = r.x; tz = r.z; td = dist2(c.x, c.z, tx, tz); }
          } else if (pick && pick.kind === "civ" && pick.civ) {
            c.preyKind = "civ"; c.preyId = pick.civ.id; c.preySlot = undefined;
            victim = -1; victimCiv = pick.civ; remoteVictim = null; copVictim = null;
            tx = pick.civ.x; tz = pick.civ.z; td = dist2(c.x, c.z, tx, tz);
          } else if (pick && pick.kind === "cop" && pick.civ) {
            c.preyKind = "cop"; c.preyId = pick.civ.id; c.preySlot = undefined;
            victim = -1; victimCiv = null; remoteVictim = null; copVictim = pick.civ;
            tx = pick.civ.x; tz = pick.civ.z; td = dist2(c.x, c.z, tx, tz);
          } else if (pick && pick.kind === "crew") {
            c.preyKind = "crew"; c.preyId = this.crew[pick.ci].id; c.preySlot = undefined;
            victim = pick.ci; victimCiv = null; remoteVictim = null; copVictim = null;
            tx = this.crew[pick.ci].x; tz = this.crew[pick.ci].z; td = dist2(c.x, c.z, tx, tz);
          } else if (pick) {
            c.preyKind = "you"; c.preyId = undefined; c.preySlot = undefined;
            victim = -1; victimCiv = null; remoteVictim = null; copVictim = null;
            tx = p.x; tz = p.z; td = dist2(c.x, c.z, tx, tz);
          }
        }
        // 🧱 grinding toward the same prey for 4.5s = they're behind a wall/yard —
        // blacklist them for 6s so the beast rounds on someone it can reach
        if ((c.blockT ?? 0) > 4.5) {
          const blockedCrew = victim >= 0 ? this.crew[victim] : null;
          const blocked = blockedCrew ?? victimCiv;
          if (blocked) { c.avoidId = blocked.id; c.avoidT = 6; }
          c.blockT = 0;
          c.preyKind = undefined; c.preyId = undefined; c.preySlot = undefined; // latch drops with the ban
        }
        const fire = this.nearFire(c.x, c.z);
        if (fire && dist2(fire.x, fire.z, c.x, c.z) < CAMPFIRE_R * CAMPFIRE_R) {
          const dx = c.x - fire.x, dz = c.z - fire.z, dl = Math.hypot(dx, dz) || 1;
          tx = c.x + (dx / dl) * 12; tz = c.z + (dz / dl) * 12; victim = -1; victimCiv = null; remoteVictim = null; copVictim = null;
        }
        stepNpc(c, tx, tz, HUNTER_SPEED, dt, this.world);
        // maul barricades that block the path
        const bar = this.nearestBuildOf("barricade", c.x, c.z);
        if (bar && dist2(bar.x, bar.z, c.x, c.z) < 2.5 * 2.5) {
          bar.hp -= 26 * dt;
          if (Math.random() < dt * 2.5) {
            if (dist2(bar.x, bar.z, p.x, p.z) < 50 * 50) sfx.smash();
            this.fxQueue.push({ type: "confetti", x: bar.x, y: 1.1, z: bar.z, hue: 0.08 });
          }
          if (bar.hp <= 0) this.destroyBuild(bar, "The beast smashed a barricade apart!");
        }
        // caught someone?
        if (c.touchCd <= 0) {
          if (victim < 0 && !victimCiv && td < 1.8 * 1.8 && this.detainedT <= 0 && !this.deploy && !this.drive && !this.ride) {
            c.touchCd = HUNTER_TOUCH_CD;
            c.attackAnimT = 0.45; // claw swipe animation
            this.hp = Math.max(0, this.hp - HUNTER_DMG);
            this.hurtT = HURT_FLASH_S;
            const dx = p.x - c.x, dz = p.z - c.z, dl = Math.hypot(dx, dz) || 1;
            p.vx = (dx / dl) * 11; p.vz = (dz / dl) * 11; p.vy = 5; // knockback — escapes are possible
            sfx.scream();
            this.toast("🩸 A BEAST TORE INTO YOU! RUN!", "bad");
          } else if (remoteVictim && td < 1.8 * 1.8) {
            // 🌐 maul the REAL player's avatar — their own client bleeds for it
            c.touchCd = HUNTER_TOUCH_CD;
            c.attackAnimT = 0.45;
            if (dist2(c.x, c.z, p.x, p.z) < 50 * 50) sfx.scream(); // their own client screams for them
            this.netEmit?.({ t: "dmg", target: remoteVictim.slot, amount: HUNTER_DMG, x: c.x, z: c.z });
          } else if (victim >= 0 && td < 1.7 * 1.7) {
            c.touchCd = HUNTER_TOUCH_CD;
            c.attackAnimT = 0.45;
            this.killCrew(victim, false, i);
          } else if (victimCiv && td < 1.5 * 1.5) {
            c.touchCd = HUNTER_TOUCH_CD;
            c.attackAnimT = 0.45;
            this.killCiv(victimCiv, "beast");
          } else if (copVictim && td < 1.5 * 1.5) {
            // 👮 the pack brings the law down too
            c.touchCd = HUNTER_TOUCH_CD;
            c.attackAnimT = 0.45;
            copVictim.hp = (copVictim.hp ?? COP_HP) - HUNTER_DMG;
            copVictim.panicT = 3;
            if (copVictim.hp <= 0) this.killCop(copVictim, "beast");
          }
        }
        if (this.groanT <= 0 && d2p < 24 * 24) { this.groanT = range(this.rnd, 2.5, 5); sfx.groan(); }
        continue;
      }

      if (this.phase === "day" || this.phase === "dawn") {
        // ☀️ daylight — LIVE like a human player: forage snacks/cash/gems, chop
        // trees, smash boulders, scrap with other players & loot the drop,
        // hunt a 🪪 driving license, joyride a car… then roam & loiter.
        c.mode = "wander";
        c.hideHi = undefined; // 🌤️ dawn — shelters forgotten until the next dusk rush
        const spd = CREW_SPEED * ((c.boostT ?? 0) > 0 ? CREW_BOOST_MULT : 1);
        // 🥊 brave contestant fighting the player back — overrides forage/flee
        if ((c.retaliateT ?? 0) > 0) {
          if (c.drive) this.endBotDrive(c); // 🚗 no joyriding mid-brawl — park & square up
          this.stepBotRetaliate(c, dt, BOT_PUNCH_CREW, spd * 1.3); continue;
        }
        if ((c.attackT ?? 0) > 0) c.attackT = Math.max(0, (c.attackT ?? 0) - dt); // finish the swing anim
        // 🫨 just saw a crime (or got punched) — bolt from that spot first
        if ((c.fearT ?? 0) > 0) {
          const dx = c.x - (c.fearX ?? p.x), dz = c.z - (c.fearZ ?? p.z), dl = Math.hypot(dx, dz) || 1;
          stepNpc(c, c.x + (dx / dl) * 12, c.z + (dz / dl) * 12, spd * 1.5, dt, this.world);
          continue;
        }
        // 🚗 behind the wheel — the joyride brain owns this bot
        if (c.drive) { this.stepBotDrive(c, dt); continue; }
        // 🎯 walking to a claimed snack / cash pile / gem? Finishing what we started.
        if (c.seek) {
          const gone =
            (c.seek.kind === "food" && !this.items.find((it) => it.id === c.seek!.id && it.active)) ||
            (c.seek.kind === "loot" && !this.loot.find((l) => l.id === c.seek!.id)) ||
            (c.seek.kind === "power" && !this.powers.find((pw) => pw.id === c.seek!.id && pw.active));
          if (gone) { c.seek = null; }
          else if ((c.blockT ?? 0) > 2.5) {
            // 🧱 2.5s of grinding and still not there — it's inside a yard or
            // behind a long wall. Blacklist it briefly and forage elsewhere.
            c.seekBlock = { kind: c.seek.kind, id: c.seek.id, t: 8 };
            c.seek = null;
          } else {
            this.goodieClaims.set(this.goodieKey(c.seek), c.id); // held while we walk
            stepNpc(c, c.seek.x, c.seek.z, spd * 1.12, dt, this.world);
            if (dist2(c.x, c.z, c.seek.x, c.seek.z) < CREW_EAT_R * CREW_EAT_R) this.botCollect(c);
            continue;
          }
        }
        // 🤖 human-like day job — picked every few seconds when idle
        c.jobCd = Math.max(0, (c.jobCd ?? 0) - dt);
        if (c.job && !this.stepCrewJob(c, dt, spd)) {
          c.job = null;
          c.jobCd = range(this.rnd, 4, 9);
        } else if (!c.job && (c.jobCd ?? 0) <= 0) {
          c.job = this.pickCrewJob(c, i);
          if (!c.job) c.jobCd = range(this.rnd, 4, 9); // nothing appealing — forage for a while
        }
        if (c.job) continue;
        // 🔍 eyeball the street — race the player & the zombies for loose goodies
        // (🎯 claimed goodies are SKIPPED — one forager per pile, no clumping)
        c.seek = this.nearestGoodie(c);
        if (c.seek) {
          this.goodieClaims.set(this.goodieKey(c.seek), c.id);
          stepNpc(c, c.seek.x, c.seek.z, spd * 1.12, dt, this.world);
          if (dist2(c.x, c.z, c.seek.x, c.seek.z) < CREW_EAT_R * CREW_EAT_R) this.botCollect(c);
          continue;
        }
        if (c.timer <= 0 || dist2(c.x, c.z, c.tx, c.tz) < 2.2 || (c.blockT ?? 0) > 2.2) {
          if ((c.blockT ?? 0) > 2.2) c.blockT = 0; // 🧱 waypoint unreachable — fresh pick, fresh clock
          if (this.rnd() < 0.22 && d2p < 60 * 60) {
            c.tx = p.x + range(this.rnd, -7, 7); c.tz = p.z + range(this.rnd, -7, 7);
          } else {
            let t = spotNear(this.rnd, this.world, c.x, c.z, 12, 70);
            // 🩸 IMPROVED BOTS — withered survivors (a dawn-mercy body) DREAD the
            // graveyard: they refuse to wander near the dirt that almost took them
            if ((c.lifePct ?? 1) < 1) {
              for (let tries = 0; tries < 3 && Math.hypot(t.x - GRAVEYARD.x, t.z - GRAVEYARD.z) < GRAVEYARD.r + 14; tries++) {
                t = spotNear(this.rnd, this.world, c.x, c.z, 12, 70);
              }
            }
            c.tx = t.x; c.tz = t.z;
          }
          c.timer = range(this.rnd, 5, 11);
        }
        stepNpc(c, c.tx, c.tz, spd, dt, this.world);
        continue;
      }

      // 🌆 dusk & 🌑 night — run to a hideout and shiver there (spread across
      // every shelter + a personal ring slot, never one grinding blob)
      if (c.drive) this.endBotDrive(c); // 🚗 nobody hides inside a car — park & run
      c.job = null; c.seek = null; c.jobCd = 0; // night erases daylight plans
      c.retaliateT = 0; c.atkCd = 0; c.attackT = 0; // 🥊 night resets grudges — everyone runs from everyone
      if (c.mode !== "hide") { c.mode = "hide"; c.timer = 0; }
      const h = this.hideTargetFor(c, shelterCrowd, shelterAssigned);
      if (dist2(c.x, c.z, h.x, h.z) > 2.4 * 2.4) {
        // 🌅 the final stretch of the night — anyone still beyond the SUNRISE
        // circle sprints for shelter so morning doesn't catch them in the
        // death ground (the wall tightens the second the sun rises)
        const dawnRush = this.dawnLeft > 0 && this.zoneDist(c.x, c.z, this.zoneNextCircle()) > this.dawnWallRadius() - 10;
        // 🩸 IMPROVED BOTS — a withered body RUNS harder for shelter: it already
        // knows what one bad night costs (20% bodies sprint like it's dawn rush)
        const scared = (c.lifePct ?? 1) < 0.35;
        stepNpc(c, h.x, h.z, CREW_SPEED * (dawnRush ? 1.7 : scared ? 1.6 : 1.3) * ((c.boostT ?? 0) > 0 ? CREW_BOOST_MULT : 1), dt, this.world);
      } else {
        c.vx *= 0.8; c.vz *= 0.8;
      }
      // a beast of the pack — or a graveyard zombie — nearby → blind panic away from the CLOSEST one
      let bx = 0, bz = 0, bd2 = Infinity;
      if (this.youPossessed) { bx = p.x; bz = p.z; bd2 = d2p; }
      for (const bi of this.possessed) {
        const b = this.crew[bi];
        if (!b || !b.alive) continue;
        const d = dist2(c.x, c.z, b.x, b.z);
        if (d < bd2) { bd2 = d; bx = b.x; bz = b.z; }
      }
      for (const zb of this.zombies) { // 🧟 the crew fear the shamblers too — self-preservation!
        if (zb.dead) continue;
        const d = dist2(c.x, c.z, zb.x, zb.z);
        if (d < bd2) { bd2 = d; bx = zb.x; bz = zb.z; }
      }
      for (const an of this.animals) { // 🐺 the night pack hunts the town — flee the wolves too
        if (an.kind !== "wolf" || an.dead) continue;
        const d = dist2(c.x, c.z, an.x, an.z);
        if (d < bd2) { bd2 = d; bx = an.x; bz = an.z; }
      }
      if (this.phase === "night" && bd2 < 12 * 12) {
        const dx = c.x - bx, dz = c.z - bz, dl = Math.hypot(dx, dz) || 1;
        stepNpc(c, c.x + (dx / dl) * 14, c.z + (dz / dl) * 14, CREW_SPEED * 1.7, dt, this.world);
        // 🥊 cornered contestants FIGHT BACK — desperate bare-fisted swings
        if (bd2 < 1.7 * 1.7 && c.touchCd <= 0) {
          const zb = this.zombies.find((z) => !z.dead && dist2(z.x, z.z, c.x, c.z) < 1.7 * 1.7);
          if (zb) {
            c.touchCd = 1.3;
            c.attackAnimT = 0.45;
            zb.hp = (zb.hp ?? ZOMBIE_HP) - HANDS_DMG;
            if (d2p < 26 * 26) sfx.stab();
            if (zb.hp <= 0 && zb.owner != null) {
              zb.dead = true;
              zb.deadT = 0; // ⏱️ the body falls & sinks away
              this.fxQueue.push({ type: "soul", x: zb.x, y: 1.0, z: zb.z, hue: 0.45 }); // 🌫️ the rotten soul lifts free
              const oi = this.crew.findIndex((cc) => cc.id === zb.owner);
              if (oi >= 0 && this.crew[oi].alive) {
                this.crew[oi].cKills = (this.crew[oi].cKills ?? 0) + 1;
                this.killCrew(oi, true); // cut down mid-hunt — their soul leaves the contest
                if (d2p < 30 * 30) this.toast(`⚔️ ${c.name} fought off a zombie — it crumbled!`, "good");
              }
            }
          }
        }
      }
    }
  }

  /** 🤖 nearest loose food / cash pile / power gem within a bot's forage range
   *  (null = nothing). 🧱 Skips goodies the bot blacklisted as unreachable.
   *  🎯 ALSO skips goodies another bot already targeted THIS frame (goodie
   *  claims) — the crowd used to pick the SAME nearest pile and merge into
   *  one grinding blob; now each forager walks to its OWN prize. */
  private nearestGoodie(c: Crew): Crew["seek"] {
    const skip = c.seekBlock;
    const free = (key: string) => {
      const own = this.goodieClaims.get(key);
      return own === undefined || own === c.id;
    };
    let best: Crew["seek"] = null, bd = CREW_SEEK_R * CREW_SEEK_R;
    for (const it of this.items) {
      if (!it.active) continue;
      if (skip && skip.kind === "food" && skip.id === it.id) continue;
      const d = dist2(c.x, c.z, it.x, it.z);
      if (d < bd && free(`food:${it.id}`)) { bd = d; best = { kind: "food", id: it.id, x: it.x, z: it.z }; }
    }
    // 🩸 IMPROVED BOTS — a HURT bot skips the greedy scan and beelines the
    // nearest snack: healing beats loot when you're bleeding (withered bodies
    // from the dawn mercy hug every snack they can find)
    if (c.hp < this.crewMaxHp(c) * 0.6) return best;
    for (const l of this.loot) {
      if (skip && skip.kind === "loot" && skip.id === l.id) continue;
      const d = dist2(c.x, c.z, l.x, l.z);
      if (d < bd && free(`loot:${l.id}`)) { bd = d; best = { kind: "loot", id: l.id, x: l.x, z: l.z }; }
    }
    for (const pw of this.powers) {
      if (!pw.active) continue;
      if (skip && skip.kind === "power" && skip.id === pw.id) continue;
      const d = dist2(c.x, c.z, pw.x, pw.z);
      if (d < bd && free(`power:${pw.id}`)) { bd = d; best = { kind: "power", id: pw.id, x: pw.x, z: pw.z }; }
    }
    return best;
  }

  /** 🤖 a bot reached its snack / cash pile / gem — scoop it up like the player would. */
  private botCollect(c: Crew) {
    const s = c.seek;
    c.seek = null;
    if (!s) return;
    const near = dist2(c.x, c.z, this.player.x, this.player.z) < 30 * 30;
    if (s.kind === "food") {
      const it = this.items.find((i2) => i2.id === s.id && i2.active);
      if (!it) return;
      it.active = false; it.respawn = ITEM_RESPAWN_S;
      // 🎒 nearly-full bot pockets the snack for later — it rides on their body
      // when they fall (inspect it to take it); hungry bots still eat on the spot
      if (c.hp >= CREW_HP * 0.85 && !c.carry?.snack && c.carry) {
        c.carry.snack = it.def;
      } else {
        c.hp = Math.min(this.crewMaxHp(c), c.hp + ITEMS[it.def].hp); // snacks mend bots too (only up to their burned max)
      }
      if (this.mp) this.netEmit?.({ t: "pickup", kind: "item", id: it.id });
      this.fxQueue.push({ type: "confetti", x: it.x, y: 1.0, z: it.z, hue: 0.32 });
      if (near && this.botLootCd <= 0) {
        this.botLootCd = 4;
        this.toast(`🥭 ${c.name} pocketed ${ITEMS[it.def].name} — the bots forage too!`, "info");
      }
    } else if (s.kind === "loot") {
      const li = this.loot.findIndex((l) => l.id === s.id);
      if (li < 0) return;
      const l = this.loot[li];
      this.loot.splice(li, 1);
      c.purse += l.amt; // fattens their purse — drops right where they fall!
      if (this.mp) this.netEmit?.({ t: "pickup", kind: "loot", id: -1, x: l.x, z: l.z });
      this.fxQueue.push({ type: "confetti", x: l.x, y: 1.0, z: l.z, hue: 0.13, kind: "coin" });
      if (near && this.botLootCd <= 0) {
        this.botLootCd = 4;
        this.toast(`💰 ${c.name} scooped ${l.label} (+$${l.amt}) — race the bots for loot!`, "info");
      }
    } else {
      const pw = this.powers.find((p2) => p2.id === s.id && p2.active);
      if (!pw) return;
      pw.active = false; pw.respawn = POWER_RESPAWN_S;
      c.boostT = CREW_BOOST_S; // ⚡ the gem supercharges the bot — watch them sprint
      if (this.mp) this.netEmit?.({ t: "pickup", kind: "power", id: pw.id });
      this.magic("pickup", POWERS[pw.def].kind, pw.x, pw.z, { tx: c.x, tz: c.z }); // the gem's light streams into the BOT
      if (near && this.botLootCd <= 0) {
        this.botLootCd = 4;
        this.toast(`✨ ${c.name} grabbed a ${POWERS[pw.def].name} gem — they're RUSHING now!`, "info");
      }
    }
  }

  /* ---------------- 🤖 bots behaving like REAL human players ----------------
   * Daylight jobs: chop trees · smash boulders · scrap with other contestants
   * and loot the drop · hunt a 🪪 driving license · joyride a car. Plus the
   * law now answers bot crimes: a witnessing cop CHASES the offender bot and
   * confiscates half their purse on catch. */

  /** Composite key for the per-frame goodie claim map. */
  private goodieKey(s: { kind: "food" | "loot" | "power"; id: number }): string {
    return `${s.kind}:${s.id}`;
  }

  /** How many contestant bots currently hold a 🪪 card (keeps cards in play). */
  private botHeldLicenses(): number {
    let n = 0;
    for (const o of this.crew) if (o.alive && o.holdsLic) n++;
    return n;
  }

  /** Nearest parked car a bot driver may take (player's ride & bot rides excluded).
   *  ⚰️ the phantom hearse is EXCLUDED — the unique graveyard car is a human's
   *  prize: bots never joyride it, so the trial & the steal stay personal. */
  private nearestBotCar(x: number, z: number, maxD: number): number {
    let best = -1, bd = maxD * maxD;
    for (let i = 0; i < this.world.cars.length; i++) {
      if (this.botDriven.has(i) || this.drive?.ci === i) continue;
      const car = this.world.cars[i];
      if (car.t === HEARSE_TYPE) continue;
      const d = dist2(x, z, car.x, car.z);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /** Nearest standing tree within `maxD` of a point (no swing arc — bots walk up). */
  private nearestBotTree(x: number, z: number, maxD: number): number {
    let best = -1, bd = maxD * maxD;
    for (let i = 0; i < this.world.trees.length; i++) {
      if (this.felled.has(i)) continue;
      const t = this.world.trees[i];
      const d = dist2(x, z, t.x, t.z);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /** Nearest intact boulder within `maxD` of a point. */
  private nearestBotRock(x: number, z: number, maxD: number): number {
    let best = -1, bd = maxD * maxD;
    for (let i = 0; i < this.world.rocks.length; i++) {
      if (this.brokenRocks.has(i)) continue;
      const rk = this.world.rocks[i];
      const d = dist2(x, z, rk.x, rk.z);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /** A healthy nearby contestant to scrap with (bots never pick on the dying). */
  private pickDuelVictim(c: Crew, i: number, maxD: number): number {
    let best = -1, bd = maxD * maxD;
    for (let j = 0; j < this.crew.length; j++) {
      const o = this.crew[j];
      if (j === i || !o.alive || o.mode === "possessed") continue;
      if ((o.hp ?? 0) < 30) continue; // pick on someone your own size
      const d = dist2(c.x, c.z, o.x, o.z);
      if (d < bd) { bd = d; best = j; }
    }
    return best;
  }

  /** 🤖 Roll a new daylight activity when a bot goes idle. null = plain
   *  foraging & roaming (the default hustle). Weights keep foraging dominant:
   *  ~10% chop · ~8% mine · ~9% duel · ~7% license hunt · joyrides for
   *  license-holders. Deforestation/hill-smashing caps keep the world intact. */
  private pickCrewJob(c: Crew, i: number): BotJob | null {
    const r = this.rnd();
    const mk = (kind: BotJob["kind"], tgt: number, t: number, tx: number, tz: number): BotJob =>
      ({ kind, tgt, t, cd: 0, hits: 0, tx, tz });
    // 🚗 holding a license? A joyride is IRRESISTIBLE
    if (c.holdsLic && r < 0.62) {
      const ci = this.nearestBotCar(c.x, c.z, 130);
      if (ci >= 0) {
        const car = this.world.cars[ci];
        return mk("drive", ci, range(this.rnd, 14, 22), car.x, car.z);
      }
      // no car worth the walk — toss the card back into circulation
      c.holdsLic = false;
      this.placeDroppedLicense(c.x, c.z);
      return null;
    }
    if (r < 0.16) { // 🪓 lumberjack shift
      if (this.felled.size < this.world.trees.length * 0.3) {
        const ti = this.nearestBotTree(c.x, c.z, 85);
        if (ti >= 0) {
          const t = this.world.trees[ti];
          return mk("chop", ti, range(this.rnd, 14, 26), t.x, t.z);
        }
      }
      return null;
    }
    if (r < 0.24) { // 🔨 quarry shift
      if (this.brokenRocks.size < this.world.rocks.length * 0.4) {
        const ri = this.nearestBotRock(c.x, c.z, 85);
        if (ri >= 0) {
          const rk = this.world.rocks[ri];
          return mk("mine", ri, range(this.rnd, 12, 22), rk.x, rk.z);
        }
      }
      return null;
    }
    if (r < 0.33) { // 🥊 street scuffle — hit another player, then loot the drop
      const vi = this.pickDuelVictim(c, i, 55);
      if (vi >= 0) {
        const v = this.crew[vi];
        return mk("duel", v.id, range(this.rnd, 10, 18), v.x, v.z);
      }
      return null;
    }
    if (r < 0.40 && !c.holdsLic && this.botHeldLicenses() < 3) { // 🪪 hunt a card
      let bestId = -1, bd = 150 * 150;
      for (const lc of this.licenses) {
        if (!lc.active) continue;
        const d = dist2(c.x, c.z, lc.x, lc.z);
        if (d < bd) { bd = d; bestId = lc.id; }
      }
      if (bestId >= 0) {
        const lc = this.licenses.find((l) => l.id === bestId)!;
        return mk("license", bestId, range(this.rnd, 16, 30), lc.x, lc.z);
      }
    }
    return null; // plain forage & roam
  }

  /** 🤖 Run one frame of the bot's current job. Returns false when the job is
   *  finished/invalid — the caller drops it and falls back to foraging. */
  private stepCrewJob(c: Crew, dt: number, spd: number): boolean {
    const j = c.job!;
    j.t -= dt;
    j.cd = Math.max(0, j.cd - dt);
    if (j.t <= 0) return false;
    const near = dist2(c.x, c.z, this.player.x, this.player.z) < 34 * 34;
    switch (j.kind) {
      case "chop": {
        const t = this.world.trees[j.tgt];
        if (!t || this.felled.has(j.tgt)) return false;
        const d = dist2(c.x, c.z, t.x, t.z);
        if (d > 2.5 * 2.5) { stepNpc(c, t.x, t.z, spd, dt, this.world); return true; }
        c.face = Math.atan2(t.x - c.x, t.z - c.z);
        if (j.cd <= 0) {
          j.cd = 0.72;
          this.chopTreeBot(j.tgt, t.x - c.x, t.z - c.z, c, near);
        }
        return true;
      }
      case "mine": {
        const rk = this.world.rocks[j.tgt];
        if (!rk || this.brokenRocks.has(j.tgt)) return false;
        const d = dist2(c.x, c.z, rk.x, rk.z);
        if (d > 2.6 * 2.6) { stepNpc(c, rk.x, rk.z, spd, dt, this.world); return true; }
        c.face = Math.atan2(rk.x - c.x, rk.z - c.z);
        if (j.cd <= 0) {
          j.cd = 0.85;
          this.smashRockBot(j.tgt, c, near);
        }
        return true;
      }
      case "duel": {
        const vi = this.crew.findIndex((o) => o.id === j.tgt);
        const v = vi >= 0 ? this.crew[vi] : null;
        if (!v || !v.alive || v.mode === "possessed") return false;
        const d = dist2(c.x, c.z, v.x, v.z);
        if (d > 2.2 * 2.2) { stepNpc(c, v.x, v.z, spd * 1.08, dt, this.world); return true; }
        c.face = Math.atan2(v.x - c.x, v.z - c.z);
        if (j.cd <= 0) {
          j.cd = 1.05;
          j.hits++;
          c.attackAnimT = 0.45; // the swing
          v.hp -= 9;
          v.attackAnimT = 0.45; // the flinch
          v.fearT = 3.5; v.fearX = c.x; v.fearZ = c.z; // the victim bolts
          v.seek = null; v.job = null;
          if (near) sfx.stab(); // only a scuffle within earshot is heard (it used to ring out map-wide)
          this.fxQueue.push({ type: "confetti", x: v.x, y: 1.2, z: v.z, hue: 0.98, kind: "blood" });
          if (v.hp <= 0) {
            // 🩸 a scuffle gone too far — that's MURDER, and the law reacts
            this.killCrew(vi, false, -1, false, false);
            this.reportBotCrime(c, "murder", v.x, v.z);
            const last = this.loot[this.loot.length - 1];
            if (last) c.seek = { kind: "loot", id: last.id, x: last.x, z: last.z }; // loot the body
            return false;
          }
          if (j.hits >= 2) {
            // 🥊 the victim caves — cash shakes loose, the winner scoops it
            const amt = Math.min(v.purse, Math.round(range(this.rnd, 10, 25)));
            if (amt > 0) {
              v.purse -= amt;
              this.dropLoot(v.x, v.z, amt, `${v.name}'s shaken loose cash`);
              const last = this.loot[this.loot.length - 1];
              if (last) c.seek = { kind: "loot", id: last.id, x: last.x, z: last.z };
            }
            this.reportBotCrime(c, "assault", v.x, v.z);
            return false;
          }
        }
        return true;
      }
      case "license": {
        const lc = this.licenses.find((l) => l.id === j.tgt);
        if (!lc || !lc.active) { c.holdsLic = false; return false; } // someone beat us to it
        const d = dist2(c.x, c.z, lc.x, lc.z);
        if (d > 1.8 * 1.8) { stepNpc(c, lc.x, lc.z, spd * 1.1, dt, this.world); return true; }
        // 🪪 plucked a driving license off the street — now hunt a car!
        lc.active = false;
        c.holdsLic = true;
        if (near && this.botLootCd <= 0) {
          this.botLootCd = 4;
          this.toast(`🪪 ${c.name} grabbed a driving license — they're hunting a car!`, "info");
        }
        return false; // next roll (likely a joyride)
      }
      case "drive": {
        const ci = j.tgt;
        const car = this.world.cars[ci];
        if (!car || this.botDriven.has(ci) || this.drive?.ci === ci) return false; // taken
        const d = dist2(c.x, c.z, car.x, car.z);
        if (d > 3.1 * 3.1) { stepNpc(c, car.x, car.z, spd * 1.15, dt, this.world); return true; }
        this.startBotDrive(c, ci);
        return false; // the joyride brain takes over next frame
      }
    }
    return false;
  }

  /** 🌲 a blow lands on a tree: a shake of leaves (or snow in snow seasons) drops from the crown */
  private treeChopFx(x: number, z: number): void {
    this.fxQueue.push({ type: "confetti", x, y: 3.2, z, hue: 0.6, kind: this.M.snow ? "dust" : "leaf", power: 0.35 });
  }
  /** 🌲 the last blow: a loud crack now, a thud + crown burst when the trunk reaches the ground */
  private treeFellFx(x: number, z: number, near: boolean): void {
    if (near) sfx.treeCrack();
    this.treeThuds.push({ t: this.elapsed + TREE_FALL_S * 0.92, x, z });
  }
  private stepTreeThuds(): void {
    if (this.treeThuds.length === 0) return;
    const p = this.player;
    for (let i = this.treeThuds.length - 1; i >= 0; i--) {
      const th = this.treeThuds[i];
      if (this.elapsed < th.t) continue;
      this.treeThuds.splice(i, 1);
      const d = Math.hypot(th.x - p.x, th.z - p.z);
      this.fxQueue.push({ type: "confetti", x: th.x, y: 0.4, z: th.z, hue: 0.6, kind: this.M.snow ? "dust" : "leaf", power: 0.9 });
      this.fxQueue.push({ type: "confetti", x: th.x, y: 0.3, z: th.z, hue: 0.09, power: 0.2 });
      if (d < 55) { sfx.treeThud(1 - d / 55); if (d < 22) this.addShake(0.3 * (1 - d / 22)); }
    }
  }
  /** 🪓 Bot chop — same shudder/timber animation as the player's swing, but the
   *  wood goes to the bot's own pockets (i.e. nowhere — no player resources). */
  private chopTreeBot(i: number, dx: number, dz: number, by: Crew, near: boolean) {
    const t = this.world.trees[i];
    this.treeHits[i] = (this.treeHits[i] ?? 0) + 1;
    if (near) { sfx.chop(); this.addShake(0.12); }
    this.fxQueue.push({ type: "confetti", x: t.x, y: 1.6, z: t.z, hue: 0.09 });
    if (near) this.treeChopFx(t.x, t.z);
    const dl = Math.hypot(dx, dz) || 1;
    this.lastChop = { i, dx: dx / dl, dz: dz / dl }; // shudder away from the chopper
    this.chopVersion++;
    if (this.treeHits[i] >= TREE_HITS) {
      this.felled.add(i);
      this.fellVersion++;
      this.world.circles[i].r = 0.24; // only the stump blocks now
      this.fellTimes.set(i, this.elapsed);
      this.fellDir.set(i, Math.atan2(dx / dl, dz / dl));
      this.treeFellFx(t.x, t.z, near);
      // 🎒 the bot pockets the same reward you'd get — it rides on their body now
      if (by.carry) by.carry.wood += WOOD_PER_TREE;
      if (near) {
        this.addShake(0.35);
        this.toast(`🪓 ${by.name} felled a tree — the bots work the jungle too!`, "info");
      }
    }
  }

  /** 🔨 Bot quarry — same crack/crumble animation the player's hammer gets. */
  private smashRockBot(i: number, by: Crew, near: boolean) {
    const rk = this.world.rocks[i];
    this.rockHp[i] = (this.rockHp[i] ?? ROCK_HITS) - 1;
    if (near) { sfx.smash(); this.addShake(0.14); }
    this.fxQueue.push({ type: "confetti", x: rk.x, y: 1.1, z: rk.z, hue: 0.62 });
    this.lastRock = i;
    this.rockVersion++;
    if (this.rockHp[i] <= 0) {
      this.brokenRocks.add(i);
      this.fellVersion++;
      this.world.circles[this.world.rockCi[i]].r = 0.06; // rubble
      this.rockBreakAt.set(i, this.elapsed);
      // 🎒 the bot pockets the same stone reward you'd get — it rides on their body now
      if (by.carry) by.carry.rock += ROCK_PER_BOULDER;
      if (near) {
        this.addShake(0.3);
        this.toast(`🔨 ${by.name} cracked a boulder apart!`, "info");
      }
    }
  }

  /* --- 🚗 bot joyrides — kinematic drive over the same car physics the player gets --- */

  private startBotDrive(c: Crew, ci: number) {
    const car = this.world.cars[ci];
    if (!car) return;
    // 🚗 never steal a car that already has a driver — the player's ride or a
    // crew-mate's joyride. Two drive states on one car would fight over the
    // body every frame and drag the player's car across the whole map.
    if (this.drive?.ci === ci || this.crew.some((o) => o.drive && o.drive.ci === ci)) return;
    c.job = null;
    this.carCoast.delete(ci); // a bot taking the wheel ends any coasting drift
    c.drive = { ci, x: car.x, z: car.z, rot: car.rot, v: 0, c: car.c, t: car.t, vx: car.x, vz: car.z, vrot: car.rot, spin: 0, hitT: 0, steerVis: 0, steer: 0, pedal: 0, lastDir: 1, lights: true };
    this.botDriven.add(ci);
    // 🛣️ cruise waypoint — bots tour the streets like any joyrider
    const spot = spotNear(this.rnd, this.world, car.x, car.z, 70, 160);
    c.tx = spot.x; c.tz = spot.z;
    c.driveT = range(this.rnd, 9, 18);
    c.driveStuck = 0;
    if (dist2(c.x, c.z, this.player.x, this.player.z) < 40 * 40 && this.botLootCd <= 0) {
      this.botLootCd = 5;
      this.toast(`🚗 ${c.name} hopped into a ${VEHICLE_LABELS[car.t % VEHICLE_LABELS.length]} — bots drive now!`, "info");
    }
  }

  /** One step of a bot-driven car — the same integration, body resolution and
   *  collider sync the player's car uses; steering comes from a waypoint. */
  private stepBotDrive(c: Crew, dt: number) {
    const d = c.drive!;
    const ti = d.t % VEHICLE_TOP.length;
    c.driveT = (c.driveT ?? 0) - dt;
    const arrived = dist2(d.x, d.z, c.tx, c.tz) < 9 * 9;
    const nightish = this.phase !== "day" && this.phase !== "dawn";
    const done = (c.driveT ?? 0) <= 0 || arrived || nightish;
    // steer toward the waypoint; slow down for tight turns like a careful driver
    const want = Math.atan2(c.tx - d.x, c.tz - d.z);
    let dd = want - d.rot;
    dd = Math.atan2(Math.sin(dd), Math.cos(dd));
    const steerT = Math.max(-1, Math.min(1, dd));
    d.steer += (steerT - d.steer) * (1 - Math.exp(-dt * 10));
    const pedalT = done ? -1 : Math.abs(dd) > 1.5 ? 0.3 : 1;
    d.pedal += (pedalT - d.pedal) * (1 - Math.exp(-dt * 10));
    if (done && Math.abs(d.v) < 0.7) { this.endBotDrive(c); return; }
    const maxF = 13.5; // bots cruise at city speed — no Mario kart
    if (d.pedal > 0.01) d.v += CAR_ACCEL * dt * d.pedal;
    else if (d.pedal < -0.01) d.v -= (d.v > 0.5 ? CAR_BRAKE : CAR_ACCEL * 0.55) * dt * -d.pedal;
    else d.v -= Math.sign(d.v) * Math.min(Math.abs(d.v), CAR_COAST * dt);
    if (d.v > maxF) d.v = maxF + (d.v - maxF) * Math.exp(-dt * 4);
    if (d.v < -CAR_REV_SPEED) d.v = -CAR_REV_SPEED;
    const sp = Math.abs(d.v);
    const grip = (0.5 + 0.5 * Math.min(1, sp / 5)) * (1 - 0.28 * Math.min(1, sp / VEHICLE_TOP[ti])) * VEHICLE_STEER[ti];
    const slices = Math.max(1, Math.ceil((Math.abs(d.v) * dt) / 0.35));
    const sdt = dt / slices;
    if (Math.abs(d.v) > 0.35) d.lastDir = d.v > 0 ? 1 : -1;
    // 🚗💥 remember the PRE-collision speed — same rule the player's car follows
    const preV = d.v;
    let scrape = 0;
    for (let s = 0; s < slices; s++) {
      d.rot -= d.steer * CAR_STEER * grip * sdt * d.lastDir;
      d.x += Math.sin(d.rot) * d.v * sdt;
      d.z += Math.cos(d.rot) * d.v * sdt;
      scrape += this.resolveCarBody(d);
    }
    // 🚗💥 bots ram parked cars too — same momentum hand-over the player gets
    const botCarHit = this.transferCarMomentum(d, Math.sin(d.rot) * preV, Math.cos(d.rot) * preV);
    if (botCarHit) { d.v -= botCarHit.j; d.hitT = 0.35; }
    if (scrape > 0.004 && !botCarHit) {
      if (d.hitT <= 0) this.carWallImpact(d.x, d.z, d.rot, preV, false);
      d.v *= Math.exp(-dt * 12); d.hitT = 0.35;
    }
    const rr = Math.hypot(d.x, d.z);
    if (rr > this.M.wallR) { d.x *= this.M.wallR / rr; d.z *= this.M.wallR / rr; }
    // 🚦 ring-road traffic & police vans are solid for BOT drivers too — a joyrider
    // can never ghost through oncoming metal (the player's car already gets this)
    const bti = d.t % VEHICLE_AXLE_R.length;
    for (const t of this.traffic) {
      const tr = VEHICLE_AXLE_R[t.t % VEHICLE_AXLE_R.length] + VEHICLE_AXLE_R[bti] + 0.12;
      const tdx = d.x - t.x, tdz = d.z - t.z, td2 = tdx * tdx + tdz * tdz;
      if (td2 < tr * tr && td2 > 0.0001) {
        const td = Math.sqrt(td2);
        d.x = t.x + (tdx / td) * tr; d.z = t.z + (tdz / td) * tr;
        d.v *= Math.exp(-dt * 17); d.hitT = 0.35;
      }
    }
    for (const van of this.vans) {
      const vdx = d.x - van.x, vdz = d.z - van.z, vd2 = vdx * vdx + vdz * vdz;
      if (vd2 < 3.2 * 3.2 && vd2 > 0.0001) {
        const vd = Math.sqrt(vd2);
        d.x = van.x + (vdx / vd) * 3.2; d.z = van.z + (vdz / vd) * 3.2;
        d.v *= Math.exp(-dt * 17); d.hitT = 0.35;
      }
    }
    // 🧱 walled in while crawling? 3s of going-nowhere parks the joyride
    c.driveStuck = sp < 1.2 && !done ? (c.driveStuck ?? 0) + dt : 0;
    if ((c.driveStuck ?? 0) > 3) { this.endBotDrive(c); return; }
    // smoothed visual pose — same easing the player's car gets (no stutter)
    d.hitT = Math.max(0, d.hitT - dt);
    const kp = 1 - Math.exp(-dt * 90);
    const kr = 1 - Math.exp(-dt * 90);
    const pvx = d.vx, pvz = d.vz;
    d.vx += (d.x - d.vx) * kp;
    d.vz += (d.z - d.vz) * kp;
    let vdr = d.rot - d.vrot;
    vdr = Math.atan2(Math.sin(vdr), Math.cos(vdr));
    d.vrot += vdr * kr;
    d.spin -= (Math.hypot(d.vx - pvx, d.vz - pvz) * Math.sign(d.v || 1)) / 0.46;
    d.steerVis += (-d.steer * Math.min(1, Math.abs(d.v) / 5) * 0.42 * Math.sign(d.v || 1) - d.steerVis) * (1 - Math.exp(-dt * 10));
    this.syncCarColliders(d);
    // the driver rides inside — glue the body to the car
    c.x = d.x; c.z = d.z;
    c.vx = Math.sin(d.rot) * d.v; c.vz = Math.cos(d.rot) * d.v;
    c.face = d.rot;
  }

  /** Park & hop out — the car stays where the bot left it, and any 🪪 card in
   *  the driver's pocket is tossed back onto the street for the next racer.
   *  🚗 a bot bailing out while still rolling hands the car to the coast system
   *  so it eases to a stop just like a player's abandoned ride. */
  private endBotDrive(c: Crew) {
    const d = c.drive;
    if (!d) return;
    if (Math.abs(d.v) > 0.6) {
      this.carCoast.set(d.ci, { ci: d.ci, x: d.x, z: d.z, rot: d.rot, t: d.t, vx: Math.sin(d.rot) * d.v, vz: Math.cos(d.rot) * d.v, w: 0 });
    }
    c.drive = null;
    c.driveT = undefined;
    c.driveStuck = undefined;
    c.job = null;
    this.botDriven.delete(d.ci);
    // step out on the door side; resolve nudges clear of walls & the car itself
    c.x = d.x + Math.cos(d.rot) * 2.3;
    c.z = d.z - Math.sin(d.rot) * 2.3;
    resolve(c, 0.4, this.world);
    c.vx = 0; c.vz = 0;
    if (c.holdsLic) {
      c.holdsLic = false;
      this.placeDroppedLicense(c.x, c.z);
    }
    if (dist2(c.x, c.z, this.player.x, this.player.z) < 34 * 34) {
      this.toast(`${c.name} parked the car and wandered off.`, "info");
    }
  }

  /* --- 👮 the law answers BOT crimes too — a witnessing cop gives chase --- */

  /** A bot committed a crime in the open: the nearest cop who SAW it (or heard
   *  the scuffle — brawls are LOUD) chases that contestant (targetCrew),
   *  exactly like a player chase. Cops too far to see still hear it within
   *  CRIME_REPORT_RANGE and go investigate. */
  private reportBotCrime(offender: Crew, kind: "assault" | "murder" | "robbery", x: number, z: number) {
    if (this.phase !== "day" && this.phase !== "dawn") return; // night has no law
    if (!offender.alive || offender.mode === "possessed") return;
    const hearR = Math.max(CRIME_SEE_R, 42) * (kind === "murder" ? 1.6 : 1); // screams carry
    let nearest: Npc | null = null, nd = CRIME_REPORT_RANGE * CRIME_REPORT_RANGE;
    for (const cop of this.cops) {
      if (cop.mode === "chase" || cop.drop) continue;
      const d2c = dist2(cop.x, cop.z, x, z);
      const watched = d2c < CRIME_SEE_R * CRIME_SEE_R && lineClear(cop.x, cop.z, x, z, this.world);
      const heard = d2c < hearR * hearR;
      if (watched || heard) {
        cop.mode = "chase";
        cop.targetCrew = offender.id;
        cop.targetCiv = undefined;
        cop.alertT = ESCAPE_LOST_S;
        cop.timer = 0;
        if (dist2(x, z, this.player.x, this.player.z) < 60 * 60) {
          sfx.alert();
          this.toast(kind === "murder"
            ? `🚨 Police responded to a MURDER — ${offender.name} is being chased!`
            : `🚨 Police broke up a fight — ${offender.name} is being chased!`, "info");
        }
        return;
      }
      if (d2c < nd) { nd = d2c; nearest = cop; }
    }
    // nobody close enough — the nearest officer walks over to investigate
    if (nearest && kind === "murder") {
      nearest.mode = "chase";
      nearest.targetCrew = offender.id;
      nearest.targetCiv = undefined;
      nearest.alertT = ESCAPE_LOST_S;
      nearest.timer = 0;
    }
  }

  /** 👮 A chasing cop caught the offender bot — half the purse is confiscated
   *  ON THE SPOT (dropped as loot anyone can grab), the bot bolts. */
  private catchCrewBot(cop: Npc, idx: number) {
    const c = this.crew[idx];
    cop.mode = "celebrate";
    cop.timer = 2.5;
    cop.targetCrew = undefined;
    cop.copCd = CIV_COP_CD;
    const roam = spotNear(this.rnd, this.world, cop.x, cop.z, 40, 120);
    cop.tx = roam.x; cop.tz = roam.z;
    if (!c || !c.alive) return;
    if (c.drive) this.endBotDrive(c); // dragged out of the driver's seat
    const fine = Math.min(c.purse, Math.max(8, Math.round(c.purse * 0.5)));
    if (fine > 0) {
      c.purse -= fine;
      this.dropLoot(c.x, c.z, fine, `${c.name}'s confiscated cash`);
    }
    c.fearT = 4; c.fearX = cop.x; c.fearZ = cop.z; // run from the law!
    c.seek = null; c.job = null;
    if (dist2(c.x, c.z, this.player.x, this.player.z) < 60 * 60) {
      sfx.caught();
      this.toast(`🚔 Police caught ${c.name} — ${fine > 0 ? `$${fine} confiscated` : "let off with a warning"}!`, "info");
    }
  }

  /** 💰 drop a stash of money where someone fell — first one there pockets it. */
  private dropLoot(x: number, z: number, amt: number, label: string) {
    if (amt <= 0) return;
    const s = { x: x + range(this.rnd, -1, 1), z: z + range(this.rnd, -1, 1) };
    resolve(s, 0.4, this.world);
    this.loot.push({ id: this.nid(), x: s.x, z: s.z, amt: Math.round(amt), label, bob: Math.random() * 6 });
    // 🌐 the same stash materializes in every co-op world
    if (this.mp) this.netEmit?.({ t: "loot", x: s.x, z: s.z, amt: Math.round(amt), label });
  }

  /* 🥊 shared retaliation brain — a brave bot marches at the player and
   * swings; it breaks off (and flees) when badly hurt, when the player
   * escapes in a car or gets far away, or when a night horror closes in. */
  /* ---------------- 🚗🚶 vehicle-vs-pedestrian knockdown system ---------------- */

  /** 🚗 a strike floors this pedestrian: fling, lie flat, then push back up with a
   *  shield. MERCY RULE: the FIRST "lethal" blow never kills — it knocks them
   *  DOWN at a sliver of hp instead (run or fight back or get up — the fight has
   *  rounds). Only a SECOND finisher, or a truly brutal closing speed, kills.
   *  Returns true = they're down & alive · false = this strike was lethal. */
  private knockPedDown(b: Ped, flx: number, flz: number, dmg: number, closing: number, byYou: boolean): boolean {
    b.vx = flx; b.vz = flz;
    b.downT = PED_DOWN_S;
    b.getupT = 0;
    b.invulnT = PED_DOWN_S + 1.7; // shield while down + rising — no chain-bonk
    b.retaliateT = 0;
    b.attackT = 0;
    const hp = b.hp ?? 30;
    const lethal = closing > CAR_PED_KILL_SPD && (b.downs ?? 0) >= 1; // mercy: first strike NEVER kills
    if (!lethal) {
      b.hp = Math.max(PED_DOWN_FLOOR, hp - dmg);
      b.downs = (b.downs ?? 0) + 1;
      b.angry = byYou && (b.brave ?? false); // brave souls floored by YOUR car want payback
      b.xp = (b.xp ?? 0) + 1; // 🧠 surviving your car is a lesson learned
    } else {
      b.hp = 0;
    }
    return !lethal;
  }

  /** 👊 the player gets knocked flat — same choreography the bots get, with a
   *  shorter lie + a shield while rising so fights always have a next round. */
  private knockPlayerDown(flx: number, flz: number, dmg: number): void {
    const p = this.player;
    const preHp = this.hp;
    this.hp = Math.max(1, this.hp - dmg); // never lethal — cars & fists FLOOR you
    p.vx = flx; p.vz = flz;
    p.vy = 3.4; // a small tumble hop — the fall reads on screen
    this.downT = PED_DOWN_S * 0.82;
    this.wasDown = true;
    this.faintT = 0.85; // a brief dizzy stagger after the rise
    this.getupT = 0;
    this.invulnT = Math.max(this.invulnT, PED_DOWN_S + 2.3); // getting up is protected
    this.hurtT = HURT_FLASH_S;
    this.stamina = Math.max(0, this.stamina - 10);
    this.addShake(0.62);
    sfx.bonk();
    botBrain.record("down");
    botBrain.record("taken");
    if (preHp > 30) {
      const FLOORS = [
        "🚗 FLOORED! Lie there a second — breathe, then get up and run or swing back!",
        "💫 That one put you DOWN. You're not out — the shield while you rise lets you recover.",
        "🥊 Knocked flat! Fights have rounds now — get up and pick: run or fight back.",
      ];
      this.toast(FLOORS[Math.floor(this.rnd() * FLOORS.length)], "bad");
    }
  }

  /** 🚗🚶 EVERY moving vehicle is dangerous metal for pedestrians. Overlap at
   *  speed → the strike KNOCKS them FLAT (fall → lie → get up), flings them
   *  clear, and hurts — but the mercy rule keeps accidents survivable. Covers:
 *  your car, bot joyriders, driverless coasters, ring traffic. Vans stay
 *  gentle (police don't ram kids). Zombies just take damage + fall (they die
 *  like normal when hp runs out — the car is a weapon against the horde). */
  private carVsPeds(dt: number) {
    const p = this.player;
    // collect every moving vehicle: pose + world velocity
    type Mv = { x: number; z: number; rot: number; t: number; vx: number; vz: number; you: boolean };
    const moving: Mv[] = [];
    if (this.drive && Math.abs(this.drive.v) > 0.5) {
      const d = this.drive;
      moving.push({ x: d.x, z: d.z, rot: d.rot, t: d.t, vx: Math.sin(d.rot) * d.v, vz: Math.cos(d.rot) * d.v, you: true });
    }
    for (const c of this.crew) {
      if (!c.alive || !c.drive || Math.abs(c.drive.v) < 0.5) continue;
      const d = c.drive;
      moving.push({ x: d.x, z: d.z, rot: d.rot, t: d.t, vx: Math.sin(d.rot) * d.v, vz: Math.cos(d.rot) * d.v, you: false });
    }
    for (const ph of this.carCoast.values()) {
      const sp = Math.hypot(ph.vx, ph.vz);
      if (sp < PED_HIT_MIN_SPD) continue;
      moving.push({ x: ph.x, z: ph.z, rot: ph.rot, t: ph.t, vx: ph.vx, vz: ph.vz, you: false });
    }
    for (const t of this.traffic) {
      const ang = t.spCur ?? t.sp;
      if (ang * t.r < PED_HIT_MIN_SPD) continue;
      const fx = Math.sin(t.rot), fz = Math.cos(t.rot);
      moving.push({ x: t.x, z: t.z, rot: t.rot, t: t.t, vx: fx * ang * t.r, vz: fz * ang * t.r, you: false });
    }
    if (!moving.length) return;
    for (const mv of moving) {
      const ax = VEHICLE_AXLE[mv.t % VEHICLE_AXLE.length];
      const axR = VEHICLE_AXLE_R[mv.t % VEHICLE_AXLE_R.length];
      const spd = Math.hypot(mv.vx, mv.vz);
      if (spd < PED_HIT_MIN_SPD) continue;
      const fx = Math.sin(mv.rot), fz = Math.cos(mv.rot);
      const strike = (b: Ped, pr: number): boolean => {
        if ((b.downT ?? 0) > 0 || (b.getupT ?? 0) > 0 || (b.invulnT ?? 0) > 0) return true;
        for (const off of [ax, -ax]) {
          const cx = mv.x + fx * off, cz = mv.z + fz * off;
          const dx = b.x - cx, dz = b.z - cz, rr = axR + pr;
          const d2 = dx * dx + dz * dz;
          if (d2 >= rr * rr) continue;
          const d = Math.sqrt(d2) || 0.01;
          // shove them out of the footprint so nobody clips inside the shell
          b.x = cx + (dx / d) * rr;
          b.z = cz + (dz / d) * rr;
          // closing speed = how hard the metal caught them
          const closing = -(mv.vx * (dx / d) + mv.vz * (dz / d)) - (b.vx * (dx / d) + b.vz * (dz / d)) * 0.2;
          const eff = Math.max(2, closing);
          const fling = Math.min(11, eff * 0.62);
          const dmg = CAR_PED_DMG + eff * CAR_PED_DMG_PER_SPD;
          const alive = this.knockPedDown(b, fx * fling + (dx / d) * 2.4, fz * fling + (dz / d) * 2.4, dmg, eff, mv.you);
          if (mv.you) {
            botBrain.record("hit"); // the player's bumper connected
            if (dist2(b.x, b.z, p.x, p.z) < 30 * 30) {
              const YELLS = [
                `🚗 THUMP! Your car sent them flying — they're down but NOT out.`,
                `🚙 You clipped a pedestrian — they're getting up... angry or scared, pick your moment!`,
              ];
              if (this.rnd() < 0.4) this.toast(YELLS[Math.floor(this.rnd() * YELLS.length)], "bad");
            }
          }
          // heard and felt only near you (or when it's your bumper) — a far-off
          // traffic accident used to thump and shake the camera map-wide
          if (mv.you || dist2(b.x, b.z, p.x, p.z) < 40 * 40) {
            sfx.bonk();
            this.addShake(Math.min(0.45, 0.18 + eff * 0.02));
          }
          this.fxQueue.push({ type: "confetti", x: b.x, y: 1.0, z: b.z, hue: 0.08, kind: "blood" });
          return alive;
        }
        return true;
      };
      // the player on foot (never while driving / riding / detained)
      if (!this.drive && !this.ride && this.detainedT <= 0 && this.downT <= 0 && this.invulnT <= 0) {
        const dpx = p.x - mv.x, dpz = p.z - mv.z;
        if (dpx * dpx + dpz * dpz < 9 * 9) {
          for (const off of [ax, -ax]) {
            const cx = mv.x + fx * off, cz = mv.z + fz * off;
            const dx = p.x - cx, dz = p.z - cz, rr = axR + 0.55;
            const d2 = dx * dx + dz * dz;
            if (d2 >= rr * rr) continue;
            const d = Math.sqrt(d2) || 0.01;
            p.x = cx + (dx / d) * rr; p.z = cz + (dz / d) * rr;
            const closing = -(mv.vx * (dx / d) + mv.vz * (dz / d));
            const eff = Math.max(3, closing);
            this.knockPlayerDown(fx * Math.min(9, eff * 0.6) + (dx / d) * 2.6, fz * Math.min(9, eff * 0.6) + (dz / d) * 2.6, CAR_PED_DMG + eff * CAR_PED_DMG_PER_SPD);
            break;
          }
        }
      }
      // contestants (never the one driving — the cab protects its driver)
      for (let ci = 0; ci < this.crew.length; ci++) {
        const c = this.crew[ci];
        if (!c.alive || c.drop || c.drive || (c.downT ?? 0) > 0) continue;
        if (dist2(c.x, c.z, mv.x, mv.z) < 10 * 10) {
          const alive = strike(c, 0.5);
          if (!alive) { this.killCrew(ci, false, -1, false, mv.you); this.reportCrime("murder", c.x, c.z); }
        }
      }
      // townsfolk
      for (const c of this.civs) {
        if (c.dead || c.drop || (c.downT ?? 0) > 0) continue;
        if (dist2(c.x, c.z, mv.x, mv.z) < 10 * 10) {
          const alive = strike(c, 0.5);
          if (!alive) this.killCiv(c, "car");
        }
      }
      // the law — even officers scatter when a ton of steel arrives
      for (const cop of this.cops) {
        if (cop.dead || cop.drop || (cop.downT ?? 0) > 0) continue;
        if (dist2(cop.x, cop.z, mv.x, mv.z) < 10 * 10) {
          const alive = strike(cop, 0.5);
          if (!alive) this.killCop(cop, "car");
        }
      }
      // 🧟 the horde is NOT exempt — a fast car is a zombie-sweeper (no mercy floor:
      // they die via the normal death choreography when hp runs out)
      for (const zb of this.zombies) {
        if (zb.dead) continue;
        if (dist2(zb.x, zb.z, mv.x, mv.z) > 10 * 10) continue;
        for (const off of [ax, -ax]) {
          const cx = mv.x + fx * off, cz = mv.z + fz * off;
          const dx = zb.x - cx, dz = zb.z - cz, rr = axR + 0.5;
          const d2 = dx * dx + dz * dz;
          if (d2 >= rr * rr) continue;
          const d = Math.sqrt(d2) || 0.01;
          zb.x = cx + (dx / d) * rr; zb.z = cz + (dz / d) * rr;
          const closing = -(mv.vx * (dx / d) + mv.vz * (dz / d));
          const eff = Math.max(3, closing);
          zb.vx = fx * Math.min(10, eff * 0.6) + (dx / d) * 2.2;
          zb.vz = fz * Math.min(10, eff * 0.6) + (dz / d) * 2.2;
          zb.hp = (zb.hp ?? ZOMBIE_HP) - (CAR_PED_DMG + eff);
          zb.attackT = 0;
          if (mv.you || dist2(zb.x, zb.z, p.x, p.z) < 40 * 40) sfx.bonk(); // near you only
          this.fxQueue.push({ type: "confetti", x: zb.x, y: 1.0, z: zb.z, hue: 0.35, kind: "ichor" });
          if (zb.hp <= 0) {
            zb.dead = true; zb.deadT = 0;
            if (zb.hoard) { this.dropLoot(zb.x, zb.z, zb.hoard, "a zombie's swallowed hoard"); zb.hoard = 0; }
            this.points += POINTS_KILL_ZOMBIE;
          }
          break;
        }
      }
    }
  }

  private stepBotRetaliate(c: Npc | Crew, dt: number, punchDmg: number, spd: number): void {
    const p = this.player;
    c.retaliateT = Math.max(0, (c.retaliateT ?? 0) - dt);
    c.atkCd = Math.max(0, (c.atkCd ?? 0) - dt);
    c.attackT = Math.max(0, (c.attackT ?? 0) - dt);
    // ⏱️ grudge expired → back to normal life
    if (c.retaliateT <= 0) return;
    // 🚗 knocked flat / still rising — no street fight while face-down
    if ((c.downT ?? 0) > 0 || (c.getupT ?? 0) > 0) return;
    const d2 = dist2(c.x, c.z, p.x, p.z);
    // 🧠 how dangerous does this bot think you are? skilled players get hunted
    // harder, chased further, and dodged more — the bots LEARN from real players
    const skill = botBrain.skill();
    const chaseR = botBrain.chaseRange();
    // 🚗 the player roared off in a car / is being carried — no street fight with traffic
    if (this.drive || this.ride || d2 > chaseR * chaseR) {
      c.retaliateT = 0;
      c.fearX = p.x; c.fearZ = p.z;
      if ("fearT" in c) { c.fearT = 3; } else if ("panicT" in c) { c.panicT = 2.5; } // crew flees via fearT, townsfolk via panicT
      return;
    }
    // 🧟 a horror (zombie / turned beast) within 8 m beats any grudge — survive first
    if (this.phase === "night") {
      let horrorD2 = Infinity;
      for (const zb of this.zombies) { if (!zb.dead) { const d = dist2(c.x, c.z, zb.x, zb.z); if (d < horrorD2) horrorD2 = d; } }
      if (!this.youPossessed && this.phase === "night") horrorD2 = Math.min(horrorD2, d2);
      if (horrorD2 < 8 * 8) {
        c.retaliateT = 0;
        c.fearX = p.x; c.fearZ = p.z;
        if ("fearT" in c) { c.fearT = 3; } else if ("panicT" in c) { c.panicT = 3; }
        return;
      }
    }
    // 🩸 too hurt to keep swinging — cut losses and bolt (sharp bots last longer)
    const hp = (c.hp ?? 30);
    if (hp < botBrain.fleeHp()) {
      c.retaliateT = 0;
      c.fearX = p.x; c.fearZ = p.z;
      if ("fearT" in c) { c.fearT = 3; } else if ("panicT" in c) { c.panicT = 3; }
      return;
    }
    // 🌀 skilled bots DODGE: while your swing is still winding up they sidestep
    // (reusing the anti-stuck sidestep memory — a quick perpendicular slip)
    if (this.attackCd > 0.2 && d2 < 3.4 * 3.4 && (c.sideT ?? 0) <= 0 && this.rnd() < botBrain.dodgeP() * dt * 60) {
      const px = -(p.z - c.z), pz = p.x - c.x;
      const pl = Math.hypot(px, pz) || 1;
      const side = this.rnd() < 0.5 ? 1 : -1;
      c.sideT = 0.38; c.sideDx = (px / pl) * side; c.sideDz = (pz / pl) * side;
    }
    // 🥊 march at the attacker and swing — pursuit is PREDICTIVE (aim-lead) and
    // sharp bots are faster on their feet (xp + global skill both feed in)
    const lead = 0.24;
    const pursuit = spd * (1 + Math.min(0.24, (c.xp ?? 0) * 0.05)) * (0.92 + 0.2 * skill);
    stepNpc(c, p.x + p.vx * lead, p.z + p.vz * lead, pursuit, dt, this.world);
    if (d2 < BOT_PUNCH_RANGE_SQ && (c.atkCd ?? 0) <= 0 && this.detainedT <= 0 && !this.deploy) {
      c.atkCd = BOT_PUNCH_CD * botBrain.punchCdMult();
      c.attackT = 0.5;
      if (this.invulnT <= 0) {
        const preHp = this.hp;
        this.hp = Math.max(1, this.hp - punchDmg); // 🩹 bots can't punch you OUT — floored at a sliver
        this.hurtT = HURT_FLASH_S;
        this.addShake(0.28); // 💥 SMALL-MEDIUM — a bot's punch landed
        const dx = p.x - c.x, dz = p.z - c.z, dl = Math.hypot(dx, dz) || 1;
        p.vx = (dx / dl) * 6.5; p.vz = (dz / dl) * 6.5; // shove back — you feel it
        sfx.stab();
        botBrain.record("taken");
        c.xp = (c.xp ?? 0) + 1; // 🧠 this bot just landed one on you — it learns
        // 🥊 a punch that would floor you KNOCKS YOU DOWN instead of finishing —
        // get up with a shield and pick: run or fight back
        if (preHp > 1 && this.hp < 26 && this.downT <= 0 && this.detainedT <= 0) {
          this.knockPlayerDown((dx / dl) * 5.5, (dz / dl) * 5.5, 0);
        }
      }
    }
  }

  /** 🧟 a townsfolk is caught by the dark — they fall, their purse drops,
   *  and the town quietly refills them at dawn (the city stays alive). */
  private killCiv(c: Npc, by: "zombie" | "beast" | "player" | "wall" | "car") {
    if (c.dead) return;
    c.dead = true;
    c.deadT = 0; // ⏱️ fall → lie → sink → gone
    c.mode = "wander"; // frozen while dead — the renderer lays the body down
    c.vx = 0; c.vz = 0;
    if (!c.looted) {
      c.looted = true;
      this.dropLoot(c.x, c.z, c.purse ?? 0, `${c.name}'s purse`);
    }
    this.civsLostTonight++;
    const d2p = dist2(c.x, c.z, this.player.x, this.player.z);
    if (d2p < 40 * 40) {
      sfx.scream();
      this.toast(
        by === "zombie" ? `🧟 The zombies got ${c.name}! Their 💰 purse dropped — grab it!`
        : by === "beast" ? `🩸 A beast tore ${c.name} apart! Their 💰 dropped — run for it!`
        : by === "wall" ? `☠️ ${c.name} withered beyond the WALL! Their 💰 purse dropped.`
        : by === "car" ? `🚗 ${c.name} was struck down in the road! Their 💰 purse dropped.`
        : `🩸 You killed ${c.name}! Their 💰 purse dropped — inspect the body (E) to salvage their gear!`, "bad");
    }
  }

  /** 👮 an officer falls — the same dirt choreography as the townsfolk; the
   *  station refills at dawn while the town still believes in law. The horde,
   *  the beast-you, any other night horror or a speeding car can bring the
   *  law down now. */
  private killCop(cop: Npc, by: "zombie" | "beast" | "hound" | "car") {
    if (cop.dead) return;
    cop.dead = true;
    cop.deadT = 0; // ⏱️ fall → lie → sink → gone (the dawn shift refills)
    cop.mode = "return"; // frozen while dead — the renderer lays the body down
    cop.vx = 0; cop.vz = 0;
    cop.targetCiv = undefined;
    cop.targetCrew = undefined;
    cop.panicT = 0;
    sfx.scream();
    this.fxQueue.push({ type: "confetti", x: cop.x, y: 1.2, z: cop.z, hue: 0.58 });
    this.nightDeaths.push({ x: cop.x, z: cop.z, name: "Police", cause: "cop" });
    // 💰 the duty belt spills — hazard pay for whoever dares the streets
    this.dropLoot(cop.x, cop.z, Math.round(range(this.rnd, 18, 42)), "the officer's belt");
    if (dist2(this.player.x, this.player.z, cop.x, cop.z) < 34 * 34) {
      this.toast(by === "beast"
        ? "🩸 YOU brought down an OFFICER — the law is prey tonight!"
        : by === "car" ? "🚗 A car strike brought down an OFFICER — traffic bows to nobody!"
        : "🚨 The night brought down an OFFICER — no badge can save them now!", "bad");
    }
  }

  /** 📉 announce an alive-count milestone ONCE per threshold, descending —
   *  the required contest beats that survive every toast throttle. */
  private maybeMilestone(alive: number) {
    for (const m of ALIVE_MILESTONES) {
      if (alive <= m && this.msAnnounced > m) {
        this.msAnnounced = m;
        this.toast(`📉 ${alive} of ${PLAYERS_TOTAL} souls remain${alive === 2 ? " — the FINAL DUEL is here" : "… the nights are thinning the herd"}.`, "bad");
        return;
      }
    }
  }

  /** A crew member dies — corpse stays, a clue appears, the town shrinks.
   *  `killerIdx` = which beast of the pack did it (−1 = unknown/you).
   *  `quiet` skips the scream (mass dawn crumbles play ONE sound instead).
   *  `byYou` = the PLAYER murdered them in cold blood (crime clue + toast).
   *  `wall` = the shrinking safe zone took them (🧱 THE WALL is the killer). */
  private killCrew(idx: number, slain: boolean, killerIdx = -1, quiet = false, byYou = false, wall = false) {
    const c = this.crew[idx];
    if (!c.alive) return;
    // 🚗 the driver's seat is no protection — park first so the body lands right
    if (c.drive) this.endBotDrive(c);
    // 🪪 a license in the fallen's pocket hits the dirt with them
    if (c.holdsLic) {
      c.holdsLic = false;
      this.placeDroppedLicense(c.x, c.z);
    }
    c.alive = false;
    c.hp = 0;
    c.mode = "dead";
    c.deathX = c.x; c.deathZ = c.z;
    c.deathT = 0; // ⏱️ the fall animation starts now
    c.inspected = false;
    // 🔍 death forensics — track WHERE the lobby is falling. A growing pile at
    // one spot means hunters are still funneling somewhere they shouldn't.
    if (this.phase === "dusk" || this.phase === "night") {
      this.nightDeaths.push({ x: c.x, z: c.z, name: c.name, cause: wall ? "wall" : slain ? "slain" : byYou ? "you" : "beast" });
      let pile = 0;
      for (const d of this.nightDeaths) if (Math.hypot(c.x - d.x, c.z - d.z) < 15) pile++;
      if (pile >= 4 && pile % 4 === 0) {
        this.trace(`🩸 death pile #${pile}: ${c.name} fell @ (${c.x.toFixed(0)},${c.z.toFixed(0)}) — ${pile} bodies within 15u tonight (cause: ${wall ? "the WALL" : slain ? "slain by hunter" : byYou ? "you" : "the pack"})`);
      }
    }
    // 💰 their purse scatters where they fell — risk the night to loot it!
    this.dropLoot(c.deathX, c.deathZ, c.purse, slain ? `${c.name}'s dropped pouch` : `${c.name}'s purse`);
    if (wall) {
      c.clue = "no wounds at all… the light beyond the WALL scorched them where they stood.";
    } else if (byYou) {
      c.clue = "a clean blade wound… no beast made this cut. A HUMAN did.";
    } else if (slain) {
      c.clue = "no fibers, no footprints… the beast fell right where it stood.";
    } else if (this.youPossessed) {
      c.clue = "huge bare footprints… no cloth, no colors. The killer is NOT from the camp.";
    } else {
      const k = killerIdx >= 0 && this.crew[killerIdx] ? this.crew[killerIdx] : null;
      c.clue = k ? `torn ${k.colorName} cloth under the claws… that color belongs to someone in the camp.` : "claw marks in the dirt.";
    }
    if (!quiet) sfx.scream();
    this.fxQueue.push({ type: "confetti", x: c.x, y: 1.2, z: c.z, hue: 0.98, kind: "blood" });
    // 🌐 every client must see the same body & the same clue — the killer's client speaks
    if (this.mp) {
      this.netEmit?.({
        t: "crewDeath", idx, clue: c.clue, slain,
        loot: c.purse > 0 ? { x: c.deathX, z: c.deathZ, amt: c.purse, label: slain ? `${c.name}'s dropped pouch` : `${c.name}'s purse` } : undefined,
      });
    }
    const alive = this.crew.filter((x) => x.alive).length;
    // 📉 required story beat FIRST — the herd count always gets through
    this.maybeMilestone(alive);
    if (wall) {
      this.toast(`☠️ ${c.name} withered beyond the WALL — the safe circle is death ground now! (${alive} left)`, "bad");
    } else if (byYou) {
      this.toast(`🗡️ You killed ${c.name} — one less in the contest! (${alive} left)`, "bad");
    } else if (slain) {
      const left = this.possessed.filter((i) => this.crew[i].alive).length;
      this.toast(left > 0 ? `🗡️ A beast is DOWN — that was ${c.name}! ${left} still prowl…` : `🗡️ The last beast is DOWN! That was ${c.name}…`, "good");
    } else {
      // 💀 ambient death — only required when it happens NEAR you (a far-away
      // kill is noise; the milestones above carry the contest count instead)
      const d2p = dist2(this.player.x, this.player.z, c.x, c.z);
      if (!quiet && d2p < 30 * 30 && this.botDeathCd <= 0) {
        this.botDeathCd = 6;
        this.toast(`💀 ${c.name} was slain by the beast! (${alive} strangers left)`, "bad");
      }
    }
    // 🌐 real souls still breathing? Then nobody is the last survivor yet
    if (alive === 0 && !this.mpOthersAlive()) {
      if (this.youPossessed && (this.phase === "night" || this.phase === "dusk")) this.winGame("beast");
      else if (!this.youPossessed) this.winGame("solo");
    }
  }

  /** The player slew one of the possessed — the pack thins. Slay them ALL and
   *  the spell breaks: dawn comes early. (🌐 unless a REAL beast still prowls) */
  private slayBeast(idx: number) {
    this.kills++;
    this.points += POINTS_KILL_BEAST;
    this.killCrew(idx, true);
    const vc = this.crew[idx];
    this.finisherT = FINISHER_S; // ⚔️ the spin-slash finisher plays — the spell is broken
    this.addShake(0.32); // 💥 MEDIUM — the kill lands
    this.fxQueue.push({ type: "soul", x: vc.deathX, y: 1.1, z: vc.deathZ, hue: 0.45 }); // 🌫️ the stolen soul lifts free
    const packLeft = this.possessed.filter((i) => this.crew[i].alive).length;
    if (this.phase === "night" && packLeft === 0 && !this.youPossessed && this.mpBeastSlots.length === 0) {
      this.phase = "dawn";
      this.phaseT = PHASE_DAWN_S;
      this.endNight(true);
      this.toast("🗝️ The spell is BROKEN — dawn comes early. +200", "good");
    }
  }

  /* ---------------- combat & harvesting (F) ---------------- */

  /* --- 🎭 emotes --- */
  wasFaint = false; // faint→getup edge detector

  /** 🕺👋 C = dance toggle · T = wave. Any real action cancels an emote —
   *  movement, jumping, fighting, driving, getting cuffed, dying. */
  emote(kind: "dance" | "wave") {
    if (!this.running || this.lost || this.detainedT > 0 || this.drive || this.playerInVan) return;
    if (kind === "dance") {
      this.danceOn = !this.danceOn;
      if (this.danceOn) this.waveT = 0;
    } else {
      this.waveT = 2.4;
      this.danceOn = false;
    }
  }

  /** Any gameplay action interrupts the party tricks. */
  private breakEmote() { this.danceOn = false; this.waveT = 0; }

  /** ⏱️ Bank one fresh jump press (Space / the mobile JUMP button). The tap
   *  waits JUMP_BUFFER_S of GAME time for the next sim frame — a laggy frame
   *  mid-sprint can no longer swallow it the way the old 120 ms real-time
   *  setTimeout did. Consumed the instant a jump actually fires; one press =
   *  one attempt (the body latch still blocks hold-to-double-jump). */
  queueJump() {
    if (!this.running || this.lost || this.personalPause || this.detainedT > 0 || this.drive) return;
    // ✈️ aboard the dropship, Space = JUMP — the PUBG drop verb, not a hop
    if (this.deploy?.phase === "ship") { this.jumpFromShip(); return; }
    // 🪂 in freefall Space pulls the cord (after a short grace so the jump press can't double-fire)
    if (this.deploy?.phase === "fall") { if ((this.deploy.ft ?? 0) >= CHUTE_MIN_FALL_S) this.openChute("manual"); return; }
    if (this.deploy?.phase === "chute") return;
    this.jumpBufT = JUMP_BUFFER_S;
  }

  /** Swing the held arm — claws, blade, axe, hammer… or sad bare fists. */
  attack() {
    if (!this.running || this.personalPause || this.lost || this.attackCd > 0 || this.faintT > 0 || this.detainedT > 0 || this.drive || this.deploy) return;
    this.breakEmote();
    const p = this.player;
    this.attackCd = ATTACK_CD;
    botBrain.record("attack"); // 🧠 the learning brain counts every swing (whiffs too)
    // 🩸 possessed player = the beast: claws tear the crew, the townsfolk & the law
    if (this.youPossessed && this.phase === "night") {
      // 🌐 the claw crosses the wire — anyone within reach on THEIR screen bleeds
      if (this.mp) this.netEmit?.({ t: "claw", x: p.x, z: p.z });
      let bi = -1, bd = 2.2 * 2.2;
      for (let i = 0; i < this.crew.length; i++) {
        const c = this.crew[i];
        if (!c.alive || c.drop) continue;
        const d = dist2(p.x, p.z, c.x, c.z);
        if (d < bd) { bd = d; bi = i; }
      }
      // 👮 the law falls like anyone else — officers are prey to the beast too
      let copHit: Npc | null = null;
      for (const cop of this.cops) {
        if (cop.dead || cop.drop) continue;
        const d = dist2(p.x, p.z, cop.x, cop.z);
        if (d < bd) { bd = d; bi = -1; copHit = cop; }
      }
      // 💀 townsfolk caught in the beast's path feed it too
      let civHit: Npc | null = null;
      for (const cv of this.civs) {
        if (cv.dead || cv.drop) continue;
        const d = dist2(p.x, p.z, cv.x, cv.z);
        if (d < bd) { bd = d; bi = -1; copHit = null; civHit = cv; }
      }
      if (copHit) {
        copHit.hp = (copHit.hp ?? COP_HP) - CLAW_DMG;
        copHit.panicT = 4; copHit.fearX = p.x; copHit.fearZ = p.z;
        sfx.stab();
        this.fxQueue.push({ type: "confetti", x: copHit.x, y: 1.2, z: copHit.z, hue: 0.98, kind: "blood" });
        if (copHit.hp <= 0) {
          this.killCop(copHit, "beast");
          this.youFed++; // 🩸 feeding on the law counts too
        }
      } else if (civHit) {
        civHit.hp = (civHit.hp ?? 30) - CLAW_DMG;
        civHit.panicT = 4; civHit.fearX = p.x; civHit.fearZ = p.z;
        sfx.stab();
        this.fxQueue.push({ type: "confetti", x: civHit.x, y: 1.2, z: civHit.z, hue: 0.98, kind: "blood" });
        if (civHit.hp <= 0) {
          this.killCiv(civHit, "beast");
          this.youFed++; // 🩸 a meal is a meal
        }
      } else if (bi >= 0) {
        const c = this.crew[bi];
        c.hp -= CLAW_DMG;
        sfx.stab();
        this.fxQueue.push({ type: "confetti", x: c.x, y: 1.2, z: c.z, hue: 0.98, kind: "blood" });
        if (c.hp <= 0) {
          this.killCrew(bi, false, -1, false, true); // 🩸 YOU are the beast — your kills announce themselves
          this.youFed++; // 🩸 a kill is a feed — this beast lives to see dawn
        }
      } else {
        sfx.swing();
      }
      return;
    }
    const tool = this.held >= 0 && this.held < this.tools.length ? this.tools[this.held] : null;
    const kind = tool?.kind ?? null;
    const tdef = kind ? TOOLS.find((t) => t.kind === kind) : undefined;
    const dmg = tdef?.dmg ?? HANDS_DMG;
    const reach = tdef?.reach ?? 1; // 📏 spear thrusts far, dagger is short
    if (tdef?.cd) this.attackCd = tdef.cd; // ⏱️ per-weapon swing speed (dagger double-fast)
    // 0) 🌐 other REAL souls — fist & blade duels cross the wire (PvP!). Every
    // client is authoritative over its own survivor, so the blow travels as a
    // dmg event: the victim's client bleeds, floors & knocks back — and the
    // state packet's down byte plays the fall on EVERY screen.
    let rv: RemotePlayer | null = null, rd = 2.3 * reach * (2.3 * reach);
    for (const r of this.remotes) {
      if (!r.alive || r.drive || r.ride) continue; // sealed inside a car — the metal takes the hit
      const d = dist2(p.x, p.z, r.x, r.z);
      if (d < rd) { rd = d; rv = r; }
    }
    if (rv) {
      rv.attackT = 0.35; // the flinch mirrors on our screen the instant the blow lands
      this.netEmit?.({ t: "dmg", target: rv.slot, amount: dmg, x: p.x, z: p.z, pvp: true, from: this.playerName });
      sfx.stab();
      this.fxQueue.push({ type: "confetti", x: rv.x, y: 1.2, z: rv.z, hue: 0.98, kind: "blood" });
      this.addShake(0.22); // 💥 LIGHT — flesh met flesh
      botBrain.record("hit"); // 🧠 the bots study your accuracy & aggression
      this.toast(`🥊 You hit ${rv.name}!`, "good");
      return;
    }
    // 1) the possessed pack — slay them ALL to end the night early!
    let hi = -1, hd = ATTACK_RANGE * reach * (ATTACK_RANGE * reach);
    for (let i = 0; i < this.crew.length; i++) {
      const c = this.crew[i];
      if (!c.alive || c.drop || c.mode !== "possessed") continue;
      const d = dist2(p.x, p.z, c.x, c.z);
      if (d < hd) { hd = d; hi = i; }
    }
    if (hi >= 0) {
      const c = this.crew[hi];
      c.hp -= dmg;
      sfx.stab();
      this.fxQueue.push({ type: "confetti", x: c.x, y: 1.2, z: c.z, hue: 0.98, kind: "blood" });
      if (c.hp <= 0) this.slayBeast(hi);
      return;
    }
    // 2) graveyard zombies
    for (const zb of this.zombies) {
      if (zb.dead) continue;
      if (dist2(p.x, p.z, zb.x, zb.z) < 2.4 * reach * (2.4 * reach)) {
        zb.hp = (zb.hp ?? ZOMBIE_HP) - dmg;
        sfx.stab();
        this.fxQueue.push({ type: "confetti", x: zb.x, y: 1.1, z: zb.z, hue: 0.35, kind: "ichor" });
        // 🌐 the HOST's hp is the verdict — guests report the hit and keep
        // swinging; the authoritative dead flag rides the AI stream back
        if (this.mp && !this.mpHost) this.netEmit?.({ t: "zhit", kind: "zombie", idx: this.zombies.indexOf(zb), amt: dmg });
        if (zb.hp <= 0) {
          zb.dead = true;
          zb.deadT = 0; // ⏱️ the body falls & sinks into the dirt
          this.kills++;
          this.points += POINTS_KILL_ZOMBIE;
          this.finisherT = FINISHER_S; // ⚔️ the spin-slash finisher plays
          this.addShake(0.32); // 💥 MEDIUM — the kill lands
          this.fxQueue.push({ type: "soul", x: zb.x, y: 1.0, z: zb.z, hue: 0.45 }); // 🌫️ the rotten soul lifts free
          sfx.scream();
          this.dropLoot(zb.x, zb.z, range(this.rnd, ZOMBIE_PURSE[0], ZOMBIE_PURSE[1]) + (zb.hoard ?? 0), "the zombie's hoard");
          zb.hoard = 0; // its takings hit the dirt — no double-dip at dawn
          // the turned are REAL contestants — cutting one down removes its soul
          const oi = this.crew.findIndex((cc) => cc.id === zb.owner);
          if (oi >= 0 && this.crew[oi].alive) {
            this.killCrew(oi, true);
            this.toast(`⚔️ You cut down ${this.crew[oi].name} — one less in the contest! +40`, "good");
          } else {
            this.toast("🧟 The zombie crumbles — its 💰 hoard drops! +40", "good");
          }
        }
        return;
      }
    }
    // 2.2) ⚰️ the phantom hearse's guardians — tougher dead, they defend the car
    let bestGuard: Zombie | null = null, guardD = 2.4 * reach * (2.4 * reach);
    for (const g of this.hearseGuards) {
      if (g.dead) continue;
      const d = dist2(p.x, p.z, g.x, g.z);
      if (d < guardD) { guardD = d; bestGuard = g; }
    }
    if (bestGuard) {
      bestGuard.hp = (bestGuard.hp ?? HEARSE_GUARD_HP) - dmg;
      sfx.stab();
      this.fxQueue.push({ type: "confetti", x: bestGuard.x, y: 1.1, z: bestGuard.z, hue: 0.35, kind: "ichor" });
      if (bestGuard.hp <= 0) {
        bestGuard.dead = true;
        bestGuard.deadT = 0; // ⏱️ the body falls & sinks back into the dirt
        this.kills++;
        this.points += POINTS_KILL_GUARD;
        this.finisherT = FINISHER_S;
        this.addShake(0.32);
        this.fxQueue.push({ type: "soul", x: bestGuard.x, y: 1.0, z: bestGuard.z, hue: 0.45 });
        sfx.scream();
        this.dropLoot(bestGuard.x, bestGuard.z, range(this.rnd, 15, 40), "a guardian's grave-goods");
        this.hearseGuardRev++;
        const left = this.hearseGuards.filter((g) => !g.dead).length;
        if (left > 0) {
          this.toast(`⚰️ A guardian crumbles — ${left} still defend the hearse! +${POINTS_KILL_GUARD}`, "good");
        } else {
          this.unlockHearse();
        }
      }
      return;
    }
    // 2.5) 🧟 zombie hounds — the night's turned strays
    let bestDog: Animal | null = null, dogD = 2.3 * reach * (2.3 * reach);
    for (const an of this.animals) {
      if (!an.zombie || an.dead) continue;
      const d = dist2(p.x, p.z, an.x, an.z);
      if (d < dogD) { dogD = d; bestDog = an; }
    }
    if (bestDog) {
      bestDog.hp = (bestDog.hp ?? ZOMDOG_HP) - dmg;
      sfx.whine();
      this.fxQueue.push({ type: "confetti", x: bestDog.x, y: 0.9, z: bestDog.z, hue: 0.35, kind: "ichor" });
      // 🌐 report the hit — the host's hp decides the fall (stream dead flag)
      if (this.mp && !this.mpHost) this.netEmit?.({ t: "zhit", kind: "hound", idx: this.animals.indexOf(bestDog), amt: dmg });
      if (bestDog.hp <= 0) {
        bestDog.dead = true;      // lies where it fell; a fresh stray wanders in at dawn
        bestDog.deadT = 0;        // ⏱️ fall → sink → gone
        bestDog.zombie = false;
        this.points += POINTS_KILL_ZOMDOG;
        this.finisherT = FINISHER_S; // ⚔️ the finisher plays
        this.addShake(0.26); // 💥 the hound drops
        this.fxQueue.push({ type: "soul", x: bestDog.x, y: 0.7, z: bestDog.z, hue: 0.45 }); // 🌫️ the feral soul lifts free
        sfx.scream();
        this.dropLoot(bestDog.x, bestDog.z, range(this.rnd, 4, 14), "the hound's scavenged purse");
        this.toast("🐕‍🦺 The zombie hound falls! +25 — another one prowls the dark…", "good");
      }
      return;
    }
    // 3) innocent townsfolk — swing at them and the LAW takes notice
    let civHit: Npc | null = null, civD = 2.3 * reach * (2.3 * reach);
    for (const c of this.civs) {
      if (c.dead || c.drop) continue;
      const d = dist2(p.x, p.z, c.x, c.z);
      if (d < civD) { civD = d; civHit = c; }
    }
    if (civHit) {
      civHit.hp = (civHit.hp ?? 30) - dmg;
      sfx.stab();
      this.fxQueue.push({ type: "confetti", x: civHit.x, y: 1.2, z: civHit.z, hue: 0.98, kind: "blood" });
      botBrain.record("hit"); // 🧠 landed one — the bots sharpen against you
      // 🥊 roll the bot's nerve ONCE — the brave ones square up, the rest bolt
      // (bots LEARN: brave rolls climb with how dangerous you actually are)
      if (civHit.brave === undefined) civHit.brave = this.rnd() < RETALIATE_CHANCE_CIV + botBrain.braveBonus();
      if (civHit.brave) {
        if ((civHit.retaliateT ?? 0) <= 0) this.toast(`🥊 ${civHit.name} had enough — FIGHTS BACK!`, "bad");
        civHit.retaliateT = RETALIATE_S; // every extra hit refreshes the grudge
        civHit.fearX = undefined; civHit.fearZ = undefined; // brave: no fleeing
      } else {
        civHit.panicT = 3; civHit.fearX = p.x; civHit.fearZ = p.z; // flee the attacker
      }
      if (civHit.hp <= 0 && (civHit.downs ?? 0) >= 1) {
        // already floored once — this finisher is fair
        this.killCiv(civHit, "player");
        this.reportCrime("murder", civHit.x, civHit.z);
      } else if (civHit.hp <= 0) {
        // 🥊 MERCY KNOCKDOWN — the first "lethal" blow FLOORS them instead:
        // they lie there, get up, then run for it or (brave) square back up
        civHit.downs = (civHit.downs ?? 0) + 1;
        civHit.hp = 14;
        civHit.fearX = p.x; civHit.fearZ = p.z;
        this.knockPedDown(civHit, (civHit.x - p.x) * 2.2, (civHit.z - p.z) * 2.2, 0, 0, true);
        this.addShake(0.3);
        this.reportCrime("assault", civHit.x, civHit.z);
      } else {
        this.reportCrime("assault", civHit.x, civHit.z);
      }
      return;
    }
    // 3b) innocent contestants in daylight — the contest is SECRET; blades in public are MURDER
    let innHit = -1, innD = 2.3 * reach * (2.3 * reach);
    for (let i = 0; i < this.crew.length; i++) {
      const c = this.crew[i];
      if (!c.alive || c.drop || c.mode === "possessed") continue;
      const d = dist2(p.x, p.z, c.x, c.z);
      if (d < innD) { innD = d; innHit = i; }
    }
    if (innHit >= 0) {
      const c = this.crew[innHit];
      c.hp -= dmg;
      sfx.stab();
      this.fxQueue.push({ type: "confetti", x: c.x, y: 1.2, z: c.z, hue: 0.98, kind: "blood" });
      botBrain.record("hit"); // 🧠 the bots study your accuracy & aggression
      // 🥊 contestants are street-tough — nearly half of them swing back
      // (and the share climbs as the bots learn how dangerous you are)
      if (c.brave === undefined) c.brave = this.rnd() < RETALIATE_CHANCE_CREW + botBrain.braveBonus();
      if (c.brave) {
        if ((c.retaliateT ?? 0) <= 0) this.toast(`⚔️ ${c.name} fights back — watch out!`, "bad");
        c.retaliateT = RETALIATE_S; // every extra hit refreshes the grudge
        c.fearT = 0; // brave: no fleeing
        c.seek = null;
      } else {
        c.attackAnimT = 0.45; // flinch
        c.fearT = 4; c.fearX = p.x; c.fearZ = p.z; c.seek = null; // flee the attacker
      }
      if (c.hp <= 0 && (c.downs ?? 0) >= 1) {
        // already floored once — a second finisher ends it
        this.killCrew(innHit, false, -1, false, true);
        this.reportCrime("murder", c.x, c.z);
      } else if (c.hp <= 0) {
        // 🥊 MERCY KNOCKDOWN — floored at a sliver instead of dead: they get up
        // and RUN or FIGHT BACK (brave ones chase YOU for hitting them)
        c.downs = (c.downs ?? 0) + 1;
        c.hp = 16;
        this.knockPedDown(c, (c.x - p.x) * 2.2, (c.z - p.z) * 2.2, 0, 0, true);
        c.fearT = 0;
        if (c.brave) { c.angry = true; c.retaliateT = RETALIATE_S + 4; } // payback mode
        this.addShake(0.3);
        this.reportCrime("assault", c.x, c.z);
      } else {
        this.reportCrime("assault", c.x, c.z);
      }
      return;
    }
    // 4) harvest — axe & hand-axe fell trees, hammer cracks boulders
    const fx = -Math.sin(this.input.yaw), fz = -Math.cos(this.input.yaw);
    if (kind === "axe" || kind === "handaxe") {
      const ti = this.nearestTree(fx, fz);
      if (ti >= 0) { this.chopTree(ti, fx, fz); return; }
    }
    if (kind === "hammer") {
      const ri = this.nearestRock(fx, fz);
      if (ri >= 0) { this.smashRock(ri); return; }
    }
    sfx.swing();
  }

  /** Nearest standing tree in the swing arc (camera-forward). */
  private nearestTree(fx: number, fz: number): number {
    const p = this.player;
    let best = -1, bd = (ATTACK_RANGE + 1.1) * (ATTACK_RANGE + 1.1);
    for (let i = 0; i < this.world.trees.length; i++) {
      if (this.felled.has(i)) continue;
      const t = this.world.trees[i];
      const d = dist2(p.x, p.z, t.x, t.z);
      if (d >= bd) continue;
      const dx = t.x - p.x, dz = t.z - p.z, dl = Math.hypot(dx, dz) || 1;
      if ((dx / dl) * fx + (dz / dl) * fz < 0.2) continue; // swing toward it
      bd = d; best = i;
    }
    return best;
  }

  /** Nearest intact boulder in the swing arc. */
  private nearestRock(fx: number, fz: number): number {
    const p = this.player;
    let best = -1, bd = (ATTACK_RANGE + 1.2) * (ATTACK_RANGE + 1.2);
    for (let i = 0; i < this.world.rocks.length; i++) {
      if (this.brokenRocks.has(i)) continue;
      const rk = this.world.rocks[i];
      const d = dist2(p.x, p.z, rk.x, rk.z);
      if (d >= bd) continue;
      const dx = rk.x - p.x, dz = rk.z - p.z, dl = Math.hypot(dx, dz) || 1;
      if ((dx / dl) * fx + (dz / dl) * fz < 0.15) continue;
      bd = d; best = i;
    }
    return best;
  }

  private chopTree(i: number, dx = 0, dz = 1) {
    const t = this.world.trees[i];
    this.treeHits[i] = (this.treeHits[i] ?? 0) + 1;
    sfx.chop();
    this.fxQueue.push({ type: "confetti", x: t.x, y: 1.6, z: t.z, hue: 0.09 });
    this.treeChopFx(t.x, t.z);
    // 🪓 the struck tree SHUDDERS away from the axe — renderers read lastChop +
    // chopVersion and shake exactly that trunk & canopy (damped, then settled)
    this.lastChop = { i, dx, dz };
    this.chopVersion++;
    this.addShake(0.16); // 💥 LIGHT — steel biting wood
    const felled = this.treeHits[i] >= TREE_HITS;
    // 🌐 Phase-4 world replication — the strike crosses the wire so every
    // client's forest takes the same beating (indices = deterministic arrays)
    if (this.mp) this.netEmit?.({ t: felled ? "felled" : "chop", i, dx, dz });
    if (felled) {
      this.felled.add(i);
      this.fellVersion++;
      this.world.circles[i].r = 0.24; // only the stump blocks now
      this.res.wood += WOOD_PER_TREE;
      this.points += POINTS_HARVEST;
      sfx.smash();
      this.toast(`🪓 TIMBER! +${WOOD_PER_TREE} wood (🪵 ${this.res.wood})`, "good");
      // 🌳 TIMBER! the trunk tips over AWAY from the chopper and tumbles down —
      // the stump pops in only once the fall finishes (renderer reads fellTimes)
      this.fellTimes.set(i, this.elapsed);
      this.fellDir.set(i, Math.atan2(dx, dz));
      this.treeFellFx(t.x, t.z, true);
      this.addShake(0.5); // 💥 BIG — a whole tree just came down
    }
  }

  private smashRock(i: number) {
    const rk = this.world.rocks[i];
    this.rockHp[i] = (this.rockHp[i] ?? ROCK_HITS) - 1;
    sfx.smash();
    this.fxQueue.push({ type: "confetti", x: rk.x, y: 1.1, z: rk.z, hue: 0.62 });
    // 🔨 the struck boulder JIGGLES under the hammer — renderers read lastRock
    this.lastRock = i;
    this.rockVersion++;
    this.addShake(0.2); // 💥 LIGHT-MED — stone ringing
    if (this.rockHp[i] <= 0) {
      this.brokenRocks.add(i);
      this.fellVersion++;
      this.world.circles[this.world.rockCi[i]].r = 0.06; // rubble
      this.res.rock += ROCK_PER_BOULDER;
      this.points += POINTS_HARVEST;
      this.toast(`🔨 CRACK! +${ROCK_PER_BOULDER} stone (🪨 ${this.res.rock})`, "good");
      // 🪨 the boulder CRUMBLES — it sinks, shrinks and rolls apart (RocksView)
      this.rockBreakAt.set(i, this.elapsed);
      this.addShake(0.45); // 💥 BIG — the boulder splits apart
      // 🌐 Phase-4 world replication — the wreck crosses the wire
      if (this.mp) this.netEmit?.({ t: "wreck", i });
    }
  }

  /** 🌐 a teammate chopped / felled tree `i` — mirror the exact same world state
   *  (hit counter, shudder, stump collider, tipping trunk). `felled` = final blow. */
  netChopTree(i: number, dx: number, dz: number, felled: boolean) {
    const t = this.world.trees[i];
    if (!t) return;
    this.treeHits[i] = felled ? TREE_HITS : (this.treeHits[i] ?? 0) + 1;
    this.lastChop = { i, dx, dz };
    this.chopVersion++;
    const nearT = dist2(t.x, t.z, this.player.x, this.player.z) < 50 * 50; // 🌐 a teammate's axe only rings within earshot
    if (nearT) { sfx.chop(); this.treeChopFx(t.x, t.z); }
    if (felled && !this.felled.has(i)) {
      this.felled.add(i);
      this.fellVersion++;
      this.world.circles[i].r = 0.24; // only the stump blocks now
      this.fellTimes.set(i, this.elapsed);
      this.fellDir.set(i, Math.atan2(dx, dz));
      if (nearT) sfx.smash();
      this.treeFellFx(t.x, t.z, nearT);
    }
  }

  /** 🌐 a teammate smashed boulder `i` — mirror the rubble + break animation. */
  netSmashRock(i: number) {
    const rk = this.world.rocks[i];
    if (!rk || this.brokenRocks.has(i)) return;
    this.brokenRocks.add(i);
    this.fellVersion++;
    const ci = this.world.rockCi[i];
    if (this.world.circles[ci]) this.world.circles[ci].r = 0.06; // rubble
    this.rockBreakAt.set(i, this.elapsed);
    this.lastRock = i;
    this.rockVersion++;
    sfx.smash();
  }

  /* ---------------- 🧟 horde prey-spread brain ---------------- */
  /** 🎯 how many night hunters (shamblers, hounds, the possessed pack) are
   *  latched onto each crew id RIGHT NOW — rebuilt once per night frame so
   *  fresh prey picks can discount souls that are already getting swarmed. */
  private preyLoad = new Map<number, number>();
  private rebuildPreyLoad() {
    this.preyLoad.clear();
    for (const zb of this.zombies) {
      if (zb.dead) continue;
      if (zb.preyKind === "crew" && zb.preyId !== undefined) {
        this.preyLoad.set(zb.preyId, (this.preyLoad.get(zb.preyId) ?? 0) + 1);
      } else if (zb.preyKind === "cop" && zb.preyId !== undefined) {
        // 👮 latched officers count too — the swarm cap spreads the pack evenly
        this.preyLoad.set(zb.preyId, (this.preyLoad.get(zb.preyId) ?? 0) + 1);
      }
    }
    for (const c of this.crew) {
      if (!c.alive || c.mode !== "possessed") continue;
      if (c.preyKind === "crew" && c.preyId !== undefined) {
        this.preyLoad.set(c.preyId, (this.preyLoad.get(c.preyId) ?? 0) + 1);
      }
    }
    for (const an of this.animals) {
      if (!an.zombie || an.dead || an.preyCrew === undefined) continue;
      this.preyLoad.set(an.preyCrew, (this.preyLoad.get(an.preyCrew) ?? 0) + 1);
    }
  }

  /**
   * 🎯 DIVERSE PREY PICK — the fix for "every zombie attacks the same player".
   * The old fresh-pick always chose the globally NEAREST soul, so whenever a
   * latch broke the whole horde funneled onto one victim in a stampede.
   * A fresh pick is now a weighted-random roll over every living soul:
   *   • nearby souls smell stronger (weight 1/(d+8)) but ANY soul can win;
   *   • souls already swarmed by ≥ cap hunters are heavily discounted, so the
   *     horde spreads out and "finds another player" on its own;
   *   • with farHunt, a 1-in-6 roll catches a DISTANT scent and latches a prowl
   *     toward it — hunters roam the night instead of circling one corpse pile.
   */
  private pickDiversePrey(
    self: { x: number; z: number },
    o: {
      avoidId?: number; avoidT?: number;
      excludeCi?: number;                                  // the pack never hunts itself
      includeYou: boolean; includeCivs: boolean; includeRemotes: boolean; includeCops?: boolean;
      sniff: number;                                       // pick radius (0 = whole map)
      cap: number;                                         // swarm cap before a soul is discounted
      farHunt: boolean;                                    // may catch a far scent?
    },
  ): { kind: "crew" | "civ" | "remote" | "you" | "cop"; ci: number; civ: Npc | null; slot: number } | null {
    const avoid = (o.avoidT ?? 0) > 0 ? o.avoidId : undefined;
    const far = o.farHunt && this.rnd() < 0.17;
    const sniff2 = far ? Infinity : o.sniff * o.sniff;
    const cands: { kind: "crew" | "civ" | "remote" | "you" | "cop"; ci: number; civ: Npc | null; slot: number; w: number }[] = [];
    for (let ci = 0; ci < this.crew.length; ci++) {
      const c = this.crew[ci];
      if (ci === o.excludeCi || !c.alive || c.drop || c.zombieTonight || c.mode === "possessed") continue;
      if (avoid !== undefined && c.id === avoid) continue; // 🧱 walled-in prey — skip
      const d2 = dist2(self.x, self.z, c.x, c.z);
      if (d2 > sniff2) continue;
      let w = 1 / (Math.sqrt(d2) + 8);
      if ((this.preyLoad.get(c.id) ?? 0) >= o.cap) w *= 0.05; // swarmed — look elsewhere
      // 🩸 IMPROVED BOTS — the pack SMELLS blood: a withered body (dawn mercy
      // burn) or a wounded one reads up to 2.6× more tempting than a healthy soul
      w *= 1 + 1.6 * (1 - Math.min(1, c.hp / this.crewMaxHp(c)));
      cands.push({ kind: "crew", ci, civ: null, slot: -1, w });
    }
    if (o.includeCivs) {
      for (const cv of this.civs) {
        if (cv.dead || cv.drop) continue;
        if (avoid !== undefined && cv.id === avoid) continue;
        const d2 = dist2(self.x, self.z, cv.x, cv.z);
        if (d2 > sniff2) continue;
        cands.push({ kind: "civ", ci: -1, civ: cv, slot: -1, w: 1 / (Math.sqrt(d2) + 8) });
      }
    }
    if (o.includeRemotes) {
      for (const r of this.remotes) {
        if (!r.alive) continue;
        const d2 = dist2(self.x, self.z, r.x, r.z);
        if (d2 > sniff2) continue;
        cands.push({ kind: "remote", ci: -1, civ: null, slot: r.slot, w: 1 / (Math.sqrt(d2) + 8) });
      }
    }
    if (o.includeCops) {
      // 👮 the law is prey tonight — officers smell like anyone else (a touch
      // lighter: body armor, flashlights, and they run fast when spooked)
      for (const cp of this.cops) {
        if (cp.dead || cp.drop) continue;
        if (avoid !== undefined && cp.id === avoid) continue;
        const d2 = dist2(self.x, self.z, cp.x, cp.z);
        if (d2 > sniff2) continue;
        let w = 0.6 / (Math.sqrt(d2) + 8);
        if ((this.preyLoad.get(cp.id) ?? 0) >= o.cap) w *= 0.05; // swarmed — look elsewhere
        w *= 1 + 1.6 * (1 - Math.min(1, (cp.hp ?? COP_HP) / COP_HP)); // 🩸 wounded law reads tempting too
        cands.push({ kind: "cop", ci: -1, civ: cp, slot: -1, w });
      }
    }
    if (o.includeYou) {
      const d2 = dist2(self.x, self.z, this.player.x, this.player.z);
      // 🩸 and YOU — the pack can smell YOUR wounds (withered life included)
      const wy = (1 / (Math.sqrt(d2) + 8)) * (1 + 1.6 * (1 - Math.min(1, this.hp / this.maxHp())));
      if (d2 <= sniff2) cands.push({ kind: "you", ci: -1, civ: null, slot: -1, w: wy });
    }
    if (!cands.length) return null;
    // weighted roll — near prey are LIKELY, far prey are POSSIBLE
    let total = 0;
    for (const c of cands) total += c.w;
    let r = this.rnd() * total;
    for (const c of cands) {
      r -= c.w;
      if (r <= 0) return c;
    }
    return cands[cands.length - 1];
  }

  /* ---------------- tools & building ---------------- */

  /** Pocket a tool — each KIND only once (a second axe stays on the ground). */
  private addTool(kind: ToolKind, x: number, z: number) {
    const def = TOOLS.find((t) => t.kind === kind)!;
    if (this.tools.some((s) => s.kind === kind)) {
      if (this.toolOnceT <= 0) {
        this.toolOnceT = 5;
        this.toast(`${def.emoji} You already own a ${def.name} — one is all you get!`, "info");
      }
      return;
    }
    const slot = { kind, count: 1 };
    this.tools.push(slot);
    this.pickupT = 1; // 🧰 the bend-down-and-grab clip fires from the renderer
    if (this.held < 0) this.held = this.tools.indexOf(slot); // first tool auto-equips
    sfx.grab();
    this.fxQueue.push({ type: "confetti", x, y: 1.2, z, hue: 0.08 });
    this.toast(`${def.emoji} ${def.name} picked up — ${def.tip}`, "good");
  }

  /** Equip a belt slot (−1 = bare hands). Called by the HUD belt & the G wheel. */
  setHeld(i: number) {
    if (i < -1 || i >= this.tools.length) return;
    this.held = i;
    if (i >= 0) {
      const d = TOOLS.find((t) => t.kind === this.tools[i].kind);
      if (d) this.toast(`${d.emoji} ${d.name} ready — ${d.tip}`, "info");
    } else if (this.tools.length > 0) {
      this.toast("✊ Bare hands — tap a belt slot or press G to pick a tool.", "info");
    }
  }

  /** Build a barricade (B) or a campfire (V) a few units ahead of the camera. */
  placeBuild(kind: "barricade" | "campfire") {
    if (!this.running || this.personalPause || this.lost || this.deploy) return;
    if (this.drive) {
      // building from the driver's seat drops walls in the road ahead of the
      // moving car — park first, same rule as Blink
      if (this.driveMsgT <= 0) {
        this.driveMsgT = 2.5;
        this.toast("Park the car first — no building from the driver's seat!", "info");
      }
      return;
    }
    if (this.youPossessed && this.phase === "night") {
      if (this.driveMsgT <= 0) { this.driveMsgT = 2; this.toast("The beast doesn't build. It HUNTS.", "info"); }
      return;
    }
    if (this.phase === "night") { this.toast("🌙 Too dangerous to build at night! Wait for daylight.", "bad"); return; }
    if (!this.tools.some((s) => s.kind === "builder")) {
      if (this.driveMsgT <= 0) {
        this.driveMsgT = 3;
        this.toast("🔧 You need a Builder tool — they're lying around town (glowing wrench)!", "info");
      }
      return;
    }
    const cost = kind === "barricade" ? BARRICADE_COST : CAMPFIRE_COST;
    if (this.res.wood < cost.wood || this.res.rock < cost.rock) {
      this.toast(kind === "barricade"
        ? `🪵 Need ${BARRICADE_COST.wood} wood (have ${this.res.wood}) — chop trees with the 🪓!`
        : `Need ${CAMPFIRE_COST.wood}🪓 + ${CAMPFIRE_COST.rock}🪨 (have ${this.res.wood}/${this.res.rock}) — chop & smash!`, "bad");
      return;
    }
    const fx = -Math.sin(this.input.yaw), fz = -Math.cos(this.input.yaw);
    const spot = { x: this.player.x + fx * 3.4, z: this.player.z + fz * 3.4 };
    if (this.M.terrain(spot.x, spot.z) > 12) {
      this.toast("🧱 Too steep to build here — find flatter ground!", "info");
      return;
    }
    resolve(spot, kind === "barricade" ? 1.2 : 0.7, this.world);
    const rr = Math.hypot(spot.x, spot.z);
    if (rr > this.M.wallR - 2) { spot.x *= (this.M.wallR - 2) / rr; spot.z *= (this.M.wallR - 2) / rr; }
    if (this.builds.some((b) => dist2(b.x, b.z, spot.x, spot.z) < 2.6 * 2.6)) {
      this.toast("Too close to another building — step aside a little.", "info");
      return;
    }
    this.res.wood -= cost.wood;
    this.res.rock -= cost.rock;
    const ci = addDynamicCircle(this.world, { x: spot.x, z: spot.z, r: kind === "barricade" ? 1.15 : 0.6 });
    this.builds.push({ id: this.nid(), kind, x: spot.x, z: spot.z, rot: Math.atan2(fx, fz), hp: kind === "barricade" ? BARRICADE_HP : 999, ci });
    this.buildsMade++;
    this.points = Math.max(0, this.points + POINTS_BUILD);
    sfx.build();
    // 🌐 co-op construction — everyone's world grows the same wall
    if (this.mp) this.netEmit?.({ t: "build", kind, x: spot.x, z: spot.z, rot: Math.atan2(fx, fz) });
    this.toast(kind === "barricade"
      ? "🛡️ Barricade built — the beast will have to chew through it!"
      : "🔥 Campfire built — beasts & zombies keep away from the flames (and it mends you by day)!", "good");
  }

  /** 🥾 boots hit the ground at `impact` u/s: gentle hop = soft step, a real drop = dust, thud, shake — and past the safe speed it HURTS */
  private onTouchdown(impact: number, x: number, z: number): void {
    this.squashT = LAND_SQUASH_S;
    const k = Math.max(0, Math.min(1, (impact - 6) / 24));
    if (k < 0.2) { sfx.land(); return; }
    sfx.landHard(k);
    this.addShake(0.08 + k * 0.4);
    this.fxQueue.push({ type: "confetti", x, y: this.M.terrain(x, z) + 0.2, z, hue: 0.6, kind: "dust", power: k });
    if (impact > FALL_SAFE_VY && this.invulnT <= 0 && !this.lost && this.hp > 1) {
      const dmg = (impact - FALL_SAFE_VY) * FALL_DMG_PER_U;
      this.hp = Math.max(1, this.hp - dmg); // 🩹 a fall can't finish you — it leaves a sliver
      this.hurtT = HURT_FLASH_S;
      this.player.vx *= 0.2; this.player.vz *= 0.2; // the legs buckle — a stagger
      sfx.hurt();
      botBrain.record("taken");
      this.toast(`💥 Hard landing! −${Math.round(dmg)} hp`, "bad");
    }
  }
  private destroyBuild(b: Build, msg: string) {
    const i = this.builds.indexOf(b);
    if (i >= 0) this.builds.splice(i, 1);
    const c = this.world.circles[b.ci];
    if (c) c.r = 0.02; // fold the collider away
    this.toast(`💥 ${msg}`, "bad");
  }

  /* ---------------- the morning after: inspect & accuse ---------------- */

  /** R — accuse the survivor next to you. Right call banishes the possessed;
   *  wrong call kills an innocent. The town never forgives. */
  accuse() {
    if (!this.running || this.personalPause || this.lost || this.deploy) return;
    if (this.drive) {
      if (this.driveMsgT <= 0) {
        this.driveMsgT = 2.5;
        this.toast("Step out of the car to accuse someone face-to-face!", "info");
      }
      return;
    }
    if (this.phase === "night" || this.phase === "dusk") { this.toast("Not now — SURVIVE the night first!", "info"); return; }
    const c = this.nearestCrewAlive(ACCUSE_RADIUS);
    if (!c) { this.toast("Stand next to a survivor to accuse them (R).", "info"); return; }
    if (this.accuseCd > 0) return;
    this.accuseCd = 2.5;
    const idx = this.crew.indexOf(c);
    if (this.lastPossessed.includes(idx)) {
      c.alive = false; c.mode = "dead";
      c.deathX = c.x; c.deathZ = c.z;
      c.clue = "they were dragged away screaming… the spirit left their body.";
      c.inspected = true;
      this.dropLoot(c.deathX, c.deathZ, c.purse, `${c.name}'s seized purse`);
      this.accusesRight++;
      this.points += POINTS_RIGHT_ACCUSE;
      sfx.mob();
      this.fxQueue.push({ type: "confetti", x: c.x, y: 1.3, z: c.z, hue: 0.55 });
      this.toast(`⚖️ ${c.name} WAS the possessed! The mob drags them away. +${POINTS_RIGHT_ACCUSE}`, "good");
    } else {
      c.alive = false; c.mode = "dead";
      c.deathX = c.x; c.deathZ = c.z;
      c.clue = "innocent… the mob fled in shame.";
      c.inspected = true;
      this.dropLoot(c.deathX, c.deathZ, c.purse, `${c.name}'s left-behind purse`);
      this.accusesWrong++;
      this.points = Math.max(0, this.points + POINTS_WRONG_ACCUSE);
      sfx.scream();
      this.toast(`😰 ${c.name} was INNOCENT… the mob flees in shame. (${POINTS_WRONG_ACCUSE})`, "bad");
    }
    // 🌐 the mob's verdict is public record — same body & clue everywhere
    if (this.mp) {
      this.netEmit?.({ t: "crewDeath", idx, clue: c.clue, slain: false, loot: c.purse > 0 ? { x: c.deathX, z: c.deathZ, amt: c.purse, label: `${c.name}'s purse` } : undefined });
    }
    if (this.crew.every((x) => !x.alive) && !this.mpOthersAlive()) this.winGame("solo");
  }

  /* ---------------- small helpers ---------------- */

  private nearestCrewAlive(maxD: number): Crew | null {
    let best: Crew | null = null, bd = maxD * maxD;
    for (const c of this.crew) {
      if (!c.alive || c.drop) continue;
      const d = dist2(this.player.x, this.player.z, c.x, c.z);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  private nearestDeadCrew(maxD: number): Crew | null {
    let best: Crew | null = null, bd = maxD * maxD;
    for (const c of this.crew) {
      if (c.alive) continue;
      const d = dist2(this.player.x, this.player.z, c.deathX, c.deathZ);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  /** 🌆🧱 personal dusk shelter — the old code sent EVERY bot on the street to
   *  the single nearest hideout, where they piled into one grinding blob. Now:
   *  the pick is STICKY per dusk (chosen once, kept all night) + the roster is
   *  spread across all hideouts with a per-shelter capacity tax, and each bot
   *  gets a golden-angle ring slot around its shelter so the crowd forms a
   *  circle, not a pile. */
  private hideTargetFor(c: Crew, crowd: number[], assigned: number[]): { x: number; z: number } {
    // 🧱🌅 shelters beyond the SUNRISE wall are dead ground — the pick aims at
    // the circle dawn will hold (one ring tighter), so a night spent hiding is
    // a morning still alive: nobody wakes up outside the new wall and withers
    // on the doorstep. (Fallback: dig in where you stand, also inside that ring.)
    const nzc = this.zoneNextCircle();
    const zR = nzc.r - 10;
    const ringSpot = (hi: number) => {
      const pick = this.hideSpots[hi];
      const a = (c.id % 97) * 2.399;              // golden angle — even ring spacing
      const r = 1.1 + (c.id % 5) * 0.7;           // 5 radii so rings nest, not overlap
      const spot = { x: pick.x + Math.cos(a) * r, z: pick.z + Math.sin(a) * r };
      resolve(spot, 0.45, this.world);            // never aim into a wall/tree/car
      return spot;
    };
    // 🎯 sticky pick — the shelter chosen when dusk broke stays chosen all
    // night. Re-scoring every frame is what funneled the lobby into whichever
    // doorway led the race (everyone beelined the SAME nearest one while the
    // rest sat empty).
    if (c.hideHi !== undefined && c.hideHi >= 0 && c.hideHi < this.hideSpots.length) {
      const hs = this.hideSpots[c.hideHi];
      if (Math.hypot(hs.x - nzc.x, hs.z - nzc.z) < zR) return ringSpot(c.hideHi);
      c.hideHi = undefined; // swallowed by the shrinking wall — pick again
    }
    let bestHi = -1, bestScore = Infinity;
    for (let hi = 0; hi < this.hideSpots.length; hi++) {
      const hs = this.hideSpots[hi];
      if (Math.hypot(hs.x - nzc.x, hs.z - nzc.z) >= zR) continue;
      // 🎯 8-seat hard cap — a FULL shelter is not an option, period. The old
      // score-tax lost to raw cross-map walk distance (360k beats any tax), so
      // distant bots still piled into the least-bad full doorway. Now they
      // spill into the dig-in-where-you-stand fallback and spread along the
      // ground instead of stacking 13-deep at one hideout.
      if ((assigned[hi] ?? 0) >= 8) continue;
      // score = walk distance + crowd tax + assignment tax — every body
      // huddled there OR already headed there costs real walking
      const cw = crowd[hi] ?? 0;
      const asg = assigned[hi] ?? 0;
      const score = dist2(c.x, c.z, hs.x, hs.z) + cw * cw * 64 + asg * asg * 320;
      if (score < bestScore) { bestScore = score; bestHi = hi; }
    }
    if (bestHi >= 0) {
      c.hideHi = bestHi; // 🎯 sticky — this shelter is MINE until dawn
      assigned[bestHi] = (assigned[bestHi] ?? 0) + 1;
      return ringSpot(bestHi);
    }
    // 🧱 no shelter left inside the shrinking wall — dig in WHERE YOU STAND
    // (nudged back inside the wall). The old fallback marched every survivor
    // to dead centre, where the horde slaughtered the whole endgame in one spot.
    const d = Math.hypot(c.x - nzc.x, c.z - nzc.z) || 1;
    const k = Math.max(0, Math.min(1, (zR - 5) / d));
    const ja = (c.id % 16) * 2.399;
    const spot = { x: nzc.x + (c.x - nzc.x) * k + Math.cos(ja) * 1.5, z: nzc.z + (c.z - nzc.z) * k + Math.sin(ja) * 1.5 };
    resolve(spot, 0.45, this.world);
    return spot;
  }

  private nearestBuildOf(kind: "barricade" | "campfire", x: number, z: number): Build | null {
    let best: Build | null = null, bd = Infinity;
    for (const b of this.builds) {
      if (b.kind !== kind) continue;
      const d = dist2(x, z, b.x, b.z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  /** 🔥 nearest flame that scares the dark — a player-built campfire OR one of
   *  the always-lit 🏕️ jungle camps. Drives repel, heal and flee logic alike. */
  private nearFire(x: number, z: number): { x: number; z: number } | null {
    let bx = 0, bz = 0, bd = Infinity;
    for (const b of this.builds) {
      if (b.kind !== "campfire") continue;
      const d = dist2(x, z, b.x, b.z);
      if (d < bd) { bd = d; bx = b.x; bz = b.z; }
    }
    for (const cp of this.world.camps) {
      const d = dist2(x, z, cp.x, cp.z);
      if (d < bd) { bd = d; bx = cp.x; bz = cp.z; }
    }
    return bd === Infinity ? null : { x: bx, z: bz };
  }

  /* ---------------- main update ---------------- */
  /* 🔊 per-frame audio director: footsteps (walk / run, soft vs hard ground),
   * exhausted panting, the car-engine loop, aircraft flyover drone and a "hurt"
   * grunt on damage. One-shot event sounds live at their event sites. */
  private stepT = 0;
  private stepDist = 0;
  private audPantT = 0;
  private audLastHp = 100;
  private audHurtCd = 0;
  /** 🦘 is the player REALLY off the ground? Height above the support under the
   *  boots (terrain or a standable roof/platform) — NOT above y = 0. Season
   *  arenas roll from −5 to +4 u, so the old `y > 0.12` test read every hilltop,
   *  graded road and snow drift as mid-air: the body froze in the jump pose
   *  (legs tucked) and skated along the ground after the drop. */
  playerAirborne(): boolean {
    const p = this.player;
    if (this.deploy) return this.deploy.phase !== "ship";
    if (p.onGround) return false;
    const ground = Math.max(this.M.terrain(p.x, p.z), standTopAt(this.world, p.x, p.z, p.y, 0.55));
    return p.y - ground > 0.15;
  }
  /** 👣 what the boots are standing on — drives the footstep voice */
  private surfaceAt(x: number, z: number, zone: Zone): "snow" | "ice" | "slush" | "dirt" | "hard" {
    const M = this.M;
    if (M.snow) {
      if (M.roadSegs && roadEdgeDist(M.roadSegs, x, z) < 0.4) return "slush"; // ploughed, wet tarmac
      return snowIceMask(x, z, M.terrain(x, z), M.iceClear?.(x, z) ?? 1) > 0.45 ? "ice" : "snow";
    }
    if (M.roadSegs) return roadEdgeDist(M.roadSegs, x, z) < 0.4 ? "hard" : "dirt";
    return zone === "City" || zone === "Graveyard" ? (Math.hypot(x, z) > 150 ? "dirt" : "hard") : "dirt";
  }
  private stepAudio(dt: number, zone: Zone) {
    const p = this.player;
    this.audHurtCd = Math.max(0, this.audHurtCd - dt);
    // 😣 damage grunt (edge-detected on HP loss, rate-limited)
    if (this.hp < this.audLastHp - 0.5 && this.audHurtCd <= 0 && !this.lost) { sfx.hurt(); this.audHurtCd = 0.45; }
    this.audLastHp = this.hp;
    // ✈🪂 the drop: cabin drone aboard → slipstream in freefall → canopy breeze
    setDropAudio(this.deploy && !this.personalPause ? this.deploy.phase : null,
      this.deploy ? Math.min(1, Math.abs(this.deploy.vy) / FREEFALL_VMAX) : 0);
    if (this.personalPause) { setPlaneLoop(0); return; }
    // 🚗 engine loop while driving
    if (this.drive) {
      const top = VEHICLE_TOP[this.drive.t % VEHICLE_TOP.length] || 24;
      setEngineLoop(Math.abs(this.drive.v) / top, Math.abs(this.drive.pedal), this.drive.t);
    } else if (!this.deploy && !this.ride && this.detainedT <= 0 && this.downT <= 0 && p.onGround) {
      // 👟 footsteps — one step per stride of distance covered
      const sp = Math.hypot(p.vx, p.vz);
      if (sp > 0.8) {
        const run = this.input.sprint && sp > 5;
        this.stepDist += sp * dt;
        const stride = run ? 2.3 : 1.55;
        if (this.stepDist >= stride) {
          this.stepDist -= stride;
          sfx.step(run, this.surfaceAt(p.x, p.z, zone));
        }
      } else this.stepDist = 0;
      // 😮💨 pant while exhausted and still moving
      this.audPantT -= dt;
      if (this.stamina <= 0.5 && sp > 0.5 && this.audPantT <= 0) { sfx.pant(); this.audPantT = 1.1; }
    }
    // ✈ aircraft overhead — nearest moving plane, 3D distance
    let near = Infinity;
    for (const pl of this.planes) {
      if (pl.mode === "parked") continue;
      const dx = pl.x - p.x, dz = pl.z - p.z, dy = pl.alt - p.y;
      const d = Math.sqrt(dx * dx + dz * dz + dy * dy);
      if (d < near) near = d;
    }
    setPlaneLoop(near < 170 ? 1 - near / 170 : 0);
  }
  update(dt0: number) {
    if (!this.running) return;
    const dt = Math.min(0.05, dt0);
    this.elapsed += dt;
    botBrain.tick(dt); // 🧠 the bots are always watching — observation clock runs
    this.brainFlushT -= dt;
    if (this.brainFlushT <= 0) { botBrain.flush(); this.brainFlushT = 30; } // 🧠 commit the lesson periodically
    this.stepPhase(dt); // 🌙 7Nights — the story drives the sky clock now
    const night = nightFactor(this.clock);
    const p = this.player;

    // ⏸ PERSONAL PAUSE (or dead): the town keeps living — only YOUR body freezes.
    //  Movement/verbs stop; bots forage, the pack hunts, cops patrol, the clock
    //  runs and yes — you can even be caught (or eaten) while you were away.
    if (this.personalPause || this.lost) {
      this.input.f = 0; this.input.r = 0; this.input.sprint = false;
      this.input.jump = false; this.input.turn = 0;
      this.jumpBufT = 0; // ⏱️ no banking jumps through a pause
    }
    // ⏱️ the banked jump tap decays in GAME time — it stays live across laggy
    // real-time gaps (that's the point) but never lingers into unrelated states
    this.jumpBufT = Math.max(0, this.jumpBufT - dt);

    // 🎮 keyboard camera turn (hold Z / X) — the fallback when the mouse cursor
    // can't be hard-locked (sandboxed preview iframes block pointer lock) and the
    // free-look cursor dies at the screen edge. Also keeps yaw wrapped to (−π, π]
    // so turning forever never inflates the float or skews atan2-based HUD maths.
    if (this.input.turn) this.input.yaw += this.input.turn * 2.4 * dt;
    this.input.yaw = ((this.input.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;

    // day/night zone toast (✈️ silent from the sky — no spam while crossing the map)
    const z = this.M.zones(p.x, p.z);
    if (z !== this.zone && !this.deploy) { this.zone = z; this.toast(ZONE_TOAST[z], "info"); }
    // 🦗 the jungle never goes quiet — crickets & cicadas swell at night and
    // fade to lone daytime chirps; silent the moment you leave the trees
    {
      const nf = nightFactor(this.clock);
      // silent in the sky (the drop route crosses the outer ring, and the chorus
      // used to swell up there and then trail into the landing) and on frozen
      // snow maps, where crickets and cicadas have no business chirping
      const inJ = this.deploy || this.M.snow ? 0 : z === "Jungle" ? 0.72 : z === "Deep Jungle" ? 0.95 : 0;
      setInsects(inJ === 0 ? 0 : Math.min(1.15, inJ + nf * 0.35 + (this.phase === "night" ? 0.12 : this.phase === "dusk" ? 0.08 : 0)));
      // 🔈 the arena's own quiet background (wind on snow, surf on the coast, a crowd in the stadium...), softer in the sky
      setSeasonAmbience(this.M.id, nf, this.deploy ? 0.35 : 1);
    }
    this.stepAudio(dt, z);
    // 🌲 THE JUNGLE AFTER DARK — a horror soundscape director. While YOU walk
    // the trees at night: owls hoot, something huge growls, twigs snap right
    // behind you, crows rasp, wolves answer each other. Step into the open and
    // the chorus cuts out — the silence is part of the scare.
    {
      const nf = nightFactor(this.clock);
      const inJungle = z === "Jungle" || z === "Deep Jungle";
      if (inJungle && nf > 0.4) {
        this.ambT -= dt;
        if (this.ambT <= 0) {
          this.ambT = range(this.rnd, 5.5, 14);
          const roll = this.rnd();
          if (roll < 0.3) sfx.owl();
          else if (roll < 0.52) sfx.growl();
          else if (roll < 0.72) sfx.snap();
          else if (roll < 0.86) sfx.caw();
          else sfx.wolfHowl();
        }
      } else this.ambT = 0;
      // 🐺 the pack answers the moon — a far-off howl every so often, wherever
      // you are, so the jungle always sounds alive (and haunted) at night
      if (nf > 0.5) {
        this.wolfT -= dt;
        if (this.wolfT <= 0) { this.wolfT = range(this.rnd, 16, 38); sfx.wolfHowl(); }
      } else this.wolfT = 0;
      // 🧟 hounds out there — distant rotting wails keep the night tense
      if (this.phase === "night" && this.animals.some((a) => a.zombie && !a.dead)) {
        this.howlT -= dt;
        if (this.howlT <= 0) { this.howlT = range(this.rnd, 11, 24); sfx.howl(); }
      } else this.howlT = 0;
    }

    // 🏕️ camp discovery — walking up to a lonely jungle camp is worth a line
    // (✈️ flying over one doesn't count)
    for (let ci = 0; ci < this.world.camps.length; ci++) {
      if (this.discCamps.has(ci) || this.deploy) continue;
      const cp = this.world.camps[ci];
      if (dist2(p.x, p.z, cp.x, cp.z) < 13 * 13) {
        this.discCamps.add(ci);
        this.toast("⛺ You found a hidden jungle camp — rest by the fire, the dark keeps its distance.", "info");
      }
    }

    /* --- player --- */
    this.pocketFullT = Math.max(0, this.pocketFullT - dt);
    this.powerFullT = Math.max(0, this.powerFullT - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.pickupT = Math.max(0, this.pickupT - dt);
    this.flipT = Math.max(0, this.flipT - dt);
    this.squashT = Math.max(0, this.squashT - dt);
    this.faintT = Math.max(0, this.faintT - dt);
    if (this.faintT === 0 && this.getupT <= 0 && (this.wasFaint as boolean)) { this.getupT = 1; this.wasFaint = false; } // 🪫 shake it off — stand back up
    else if (this.faintT > 0) this.wasFaint = true;
    // 🚗 the knockdown choreography — lie flat while downT runs, then the
    // wasDown get-up tips the root back up (renderer reads downT / wasDown)
    if (this.downT > 0) {
      this.downT = Math.max(0, this.downT - dt);
      if (this.downT === 0 && this.getupT <= 0) this.getupT = 1; // hand off to the rise
    } else if (this.wasDown && this.getupT <= 0) {
      this.wasDown = false; // fully back on their feet
    }
    this.waveT = Math.max(0, this.waveT - dt);
    this.getupT = Math.max(0, this.getupT - dt * (1 / 1.05)); // the push-off unfolds over ~1 s
    this.cheerT = Math.max(0, this.cheerT - dt); // 🙌 the victory dance rides out the confetti
    this.shakeT = Math.max(0, this.shakeT - dt * 1.5); // 💥 trauma decays — juice returns to rest
    this.carHitCd = Math.max(0, this.carHitCd - dt);
    this.exitCd = Math.max(0, this.exitCd - dt);
    this.driveMsgT = Math.max(0, this.driveMsgT - dt);
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.accuseCd = Math.max(0, this.accuseCd - dt);
    this.finisherT = Math.max(0, this.finisherT - dt); // ⚔️ the finisher spin winds down
    if (this.lost) {
      this.deathT += dt; // 🩸 the death fall plays while the town moves on
      // 👀 once the corpse cinematic settles, the camera AUTOMATICALLY detaches
      // and starts following another living soul — no manual "free cam" click
      // needed anymore (the death recap still waits behind Esc). Stays armed
      // while nobody else is alive yet, so a late-joining remote still gets followed.
      if (!this.spectating && !this.won && this.deathT >= 2.1 && !this.autoSpecDone && this.specTargets().length > 0) {
        this.autoSpecDone = true;
        this.startSpectate(true);
      }
    }
    if (this.detainedT > 0) {
      // the clock only runs once the player is locked up at the station (or dizzy-stunned) —
      // while the van is being called or riding, time itself is frozen
      const counting = this.arrest === "locked" || this.arrest === "free";
      if (counting) {
        this.detainedT -= dt;
        if (this.detainedT <= 0) {
          if (this.arrest === "locked") {
            // time served — released right at the station gate, badge cleared, cops pushed back
            const st = this.stations[this.arrestStation];
            this.arrest = "free"; this.arrestStation = -1;
            this.invulnT = RELEASE_GRACE_S;
            this.drive = null; // belt & suspenders — release must never leave a phantom wheel
            for (const cop of this.cops) {
              if (dist2(cop.x, cop.z, p.x, p.z) < 45 * 45) {
                const far = this.spotAwayFromPlayer(70);
                cop.tx = far.x; cop.tz = far.z;
                if (cop.mode === "chase" || cop.mode === "celebrate") { cop.mode = "return"; cop.timer = 0; }
              }
            }
            this.clearWanted(`🚪 Released at the ${st.name} gate — time served, play on!`);
          } else {
            // dizzy-stun expiry — fresh random city spot far from every cop
            const spot = this.cityRespawnSpot();
            this.player.x = spot.x; this.player.z = spot.z;
            this.player.y = 0; this.player.vx = 0; this.player.vz = 0;
            for (const cop of this.cops) {
              if (cop.mode !== "return") continue;
              const far = this.spotAwayFromPlayer(60);
              cop.tx = far.x; cop.tz = far.z;
            }
            this.clearWanted("⏰ Time served! You respawned at a new city spot — the police are far away. Play on!");
          }
        }
      }
      p.vx = p.vz = 0;
    } else if (this.deploy) {
      // ✈️ THE DROP — the deployment state machine owns the body: ship ride →
      // freefall → parachute. Nothing on the ground can touch a skydiver.
      this.invulnT = Math.max(0, this.invulnT - dt);
      this.stepDeploy(dt);
    } else if (this.drive) {
      // 🚗 behind the wheel — car physics runs, the driver enjoys the ride
      this.invulnT = Math.max(0, this.invulnT - dt);
      this.stepDrive(dt);
    } else if (this.ride) {
      // 🚗 riding shotgun — legs off, the car carries us (stepRemoteCars glues
      // the body to the car pose; the camera & streamed position follow along)
      this.invulnT = Math.max(0, this.invulnT - dt);
      p.vx = p.vz = 0;
    } else {
      this.invulnT = Math.max(0, this.invulnT - dt);
      const prevAirT = p.airT;
      const prevVy = p.vy; // 🥾 fall speed going INTO the step — the touchdown below scales its thud, dust and damage by it
      const prevJumps = p.jumps;
      const staminaBefore = this.stamina;
      p.stamina = this.stamina; // engine stamina is the single source of truth
      // while dizzy from a car bonk — or KNOCKED FLAT by one — the legs don't answer;
      // momentum carries the tumble until the rise finishes
      const faint = this.faintT > 0 || this.downT > 0;
      // ⏱️ jump buffer — the fresh Space tap banks in game time and waits for
      // this sim frame; a laggy frame mid-sprint can no longer swallow it
      const wantJump = this.jumpBufT > 0;
      this.input.jump = wantJump; // legacy mirror — the emote-break + HUD still read input.jump
      // 🎭 real actions cancel the party tricks — first step / jump ends the dance
      if ((this.input.f !== 0 || this.input.r !== 0 || wantJump) && (this.danceOn || this.waveT > 0)) this.breakEmote();
      stepBody(p, faint
        ? { f: 0, r: 0, sprint: false, jump: false }
        : { f: this.input.f, r: this.input.r, sprint: this.input.sprint, jump: wantJump },
        dt, this.look.age, this.world, {
          yaw: this.input.yaw,
          // 🩸 the beast inside you runs FASTER than any kid · ⚡ Sonic Dash blurs
          speedScale: this.youPossessed && this.phase === "night" ? 1.28 : this.activePower === "sonic" ? SONIC_MULT : 1,
          jumpScale: this.activePower === "jump" ? JUMP_MULT : 1,
          // 🎖️ hero-page squad perks (police side only): SWAT sprint, city fitness, army endurance
          sprintMult: this.side === "police" ? this.policePerk.sprintMult : 1,
          regenMult: this.side === "police" ? this.policePerk.regenMult : 1,
          drainMult: this.side === "police" ? this.policePerk.drainMult : 1,
        });
      this.stamina = p.stamina; // sprinting drains / walking regenerates (see stepBody)
      // 🪂 TALL-FALL AUTO-CHUTE — step off a tower, a mountain ledge or a bridge
      // rail and the pack snaps open before the ground gets dangerous: falling
      // faster than any jump can ever return AND with real air still below the
      // boots. Normal hops (return fall ≈ −9 u/s) and low sheds never trigger it.
      if (!p.onGround && p.vy < -AUTO_CHUTE_VY) {
        const surf = Math.max(this.M.terrain(p.x, p.z), standTopAt(this.world, p.x, p.z, p.y, 0.02));
        if (p.y - surf > AUTO_CHUTE_MIN_H) {
          this.deploy = { phase: "chute", vy: p.vy, jumped: true };
          sfx.chute(); // the canopy snaps open
          this.toast("🪂 Chute open! Too high to land raw — gliding you down safe.", "good");
        }
      }
      // 🩸 the beast never tires — sprinting costs nothing while you are possessed
      if (this.youPossessed && this.phase === "night" && this.stamina < staminaBefore) this.stamina = staminaBefore;
      // ⚡ Sonic legs don't tire — sprint costs nothing while Sonic Dash lasts
      if (this.activePower === "sonic" && this.stamina < staminaBefore) this.stamina = staminaBefore;
      if (p.jumps === 1 && prevJumps === 0) {
        sfx.jump();
        this.breakEmote(); // 🎭 a hop cancels the shimmy
        // 🦘 kangaroo legs jump for free while the power lasts
        if (this.activePower !== "jump") this.stamina = Math.max(0, this.stamina - JUMP_COST);
      } else if (p.jumps === 2 && prevJumps === 1) {
        sfx.jump2();
        if (this.activePower !== "jump") this.stamina = Math.max(0, this.stamina - JUMP2_COST);
        this.flipT = FLIP_S;
      }
      if (p.jumps !== prevJumps) this.jumpBufT = 0; // ⏱️ a jump fired — the banked tap is spent (one press = one attempt)
      // 🥾 touchdown = a real stretch of airtime just ended (works on any terrain
      // height — the old `prevY > 0 && y === 0` only ever fired on flat y = 0)
      if (prevAirT > 0.22 && p.onGround && p.airT === 0) this.onTouchdown(-prevVy, p.x, p.z);
      if (this.stamina <= 0.5 && !this.exhaustedAnnounced) {
        this.exhaustedAnnounced = true;
        this.toast("😮‍💨 Exhausted! Walk a little to catch your breath, or eat something.", "info");
      } else if (this.stamina > 25) this.exhaustedAnnounced = false;
    }
    // 🩹 out-of-combat healing: a body that hasn't been hit for 5 s heals at
    // ~2.3× the trickle rate — after a knockdown you get your next round back
    // (never from ZERO — a lethal wire blow must not be healed back to life
    // before the death check runs; that was the heal-dodge race)
    this.calmT = this.hurtT > 0 ? 0 : this.calmT + dt;
    const healRate = this.calmT > 5 ? 2.8 : 1.2;
    if (this.hp > 0 && !this.lost) this.hp = Math.min(this.maxHp(), this.hp + healRate * dt * AGE_STATS[this.look.age].regen); // 🩸 capped by the dawn-mercy burn
    // 🚗 driverless cars coast & decelerate; car-meets-car crunch cooldown ticks
    this.stepCarPhysics(dt);
    this.stepRemoteCars(dt); // 🌐 remote-driven cars mirror their real driver
    this.carCrashCd = Math.max(0, this.carCrashCd - dt);
    this.stepTreeThuds();
    this.carFxCd = Math.max(0, this.carFxCd - dt); this.grindCd = Math.max(0, this.grindCd - dt);
    // 🚗🚶 every moving vehicle floors pedestrians it catches — fall → lie → get up
    // (✈️ parked while we're still in the air — bumpers can't reach 62 u)
    if (!this.deploy) this.carVsPeds(dt);
    // 🧱 THE WALL — outside the safe circle your life drains away (PUBG blue-zone)
    // (✈️ the dropship crosses INSIDE the future walls — the sky is neutral)
    if (!this.deploy) this.stepZone(dt);

    /* --- ring-road traffic: solid cars that FLOOR careless runners ---
     * ✈️ ringTrafficPoint swings cars around the airport's NW corner on the
     * bypass chord — the highway never crosses the airport plot.
     * 🚦 JAM BRAKING — every car looks ahead along its lane: a stalled, wrecked
     * or parked vehicle on the road makes it BRAKE to a stop (a real jam) and
     * recover to cruise speed once the lane clears. Traffic can never plough
     * straight through metal, so two vehicles can never overlap or cross. */
    for (const t of this.traffic) {
      const look = this.ringPt(t.a + t.dir * (7.4 / Math.max(24, t.r)), t.r, t.dir);
      let blocked = false;
      for (const o of this.world.cars) {
        if (dist2(o.x, o.z, look.x, look.z) < 3.2 * 3.2) { blocked = true; break; }
      }
      if (!blocked) for (const o of this.traffic) {
        if (o === t) continue;
        if (dist2(o.x, o.z, look.x, look.z) < 4.6 * 4.6) { blocked = true; break; }
      }
      if (!blocked) for (const v of this.vans) {
        if (dist2(v.x, v.z, look.x, look.z) < 3.6 * 3.6) { blocked = true; break; }
      }
      t.spCur = Math.min(t.sp, Math.max(0, (t.spCur ?? t.sp) + (blocked ? -5.5 : 2.2) * dt));
      t.a += t.spCur * t.dir * dt;
      const pt = this.ringPt(t.a, t.r, t.dir);
      t.x = pt.x; t.z = pt.z; t.rot = pt.rot;
      if (this.detainedT > 0 || this.drive || this.ride || this.deploy) continue; // sitting out detention / inside a vehicle / still skydiving — traffic can't touch you
      const fx = Math.sin(t.rot), fz = Math.cos(t.rot);
      const tax = VEHICLE_AXLE[t.t % VEHICLE_AXLE.length];
      const taxR = VEHICLE_AXLE_R[t.t % VEHICLE_AXLE_R.length];
      for (const off of [tax, -tax]) { // front & rear axle circles, matching the body style's colliders
        const cx = t.x + fx * off, cz = t.z + fz * off;
        const dx = p.x - cx, dz = p.z - cz, rr = taxR + 0.55;
        const d2 = dx * dx + dz * dz;
        if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2) || 0.01;
        // solid — shove the player out of the footprint so nobody clips through
        p.x = cx + (dx / d) * rr;
        p.z = cz + (dz / d) * rr;
        break; // one axle circle is enough — the other overlaps too
      }
      // 🚶 the strike itself (knockdown + damage + fling) lives in carVsPeds —
      // it runs for the player AND every bot, at any traffic speed
      // 🧱 bots are solid for traffic too: shove slow/stopped cars' pedestrians
      // out of the footprint so nobody stands inside the shell (fast strikes
      // already knock them flat via carVsPeds)
      if (t.spCur * t.r < PED_HIT_MIN_SPD) {
        for (const c of this.crew) {
          if (!c.alive || c.drop || c.drive) continue;
          for (const off of [tax, -tax]) {
            const cx = t.x + fx * off, cz = t.z + fz * off;
            const dx = c.x - cx, dz = c.z - cz, rr = taxR + 0.45;
            const d2 = dx * dx + dz * dz;
            if (d2 >= rr * rr) continue;
            const d = Math.sqrt(d2) || 0.01;
            c.x = cx + (dx / d) * rr; c.z = cz + (dz / d) * rr;
            break;
          }
        }
        for (const c of this.civs) {
          if (c.dead || c.drop) continue;
          for (const off of [tax, -tax]) {
            const cx = t.x + fx * off, cz = t.z + fz * off;
            const dx = c.x - cx, dz = c.z - cz, rr = taxR + 0.45;
            const d2 = dx * dx + dz * dz;
            if (d2 >= rr * rr) continue;
            const d = Math.sqrt(d2) || 0.01;
            c.x = cx + (dx / d) * rr; c.z = cz + (dz / d) * rr;
            break;
          }
        }
      }
    }

    /* --- police van fleet: transport prisoners to the nearest station --- */
    this.updateVans(dt);

    /* --- ✈️ the dropship keeps crossing on its own deterministic clock — it
     *  flies on after the rider bails (and after they land) until it exits the
     *  far side, so the airframe + the live map marker stay up the whole route */
    if (this.deployPath && this.deploy?.phase !== "ship" && this.shipU < this.shipPathLen()) {
      this.shipU += DROP_SPEED * dt;
    }

    /* --- bot planes: taxi → take off → cruise the city → land (pure spectacle) --- */
    this.updatePlanes(dt);
    // vans are solid — shove the player out of their footprint (no bonk, police don't ram kids)
    // (while driving, stepDrive already bounces the CAR off vans instead)
    if (this.detainedT <= 0 && !this.drive && !this.ride) { // (stepDrive/stepRemoteCars bounce the CAR off vans instead)
      for (const van of this.vans) {
        const fx = Math.sin(van.rot), fz = Math.cos(van.rot);
        for (const off of [VAN_AXLE, -VAN_AXLE]) {
          const cx = van.x + fx * off, cz = van.z + fz * off;
          const dx = p.x - cx, dz = p.z - cz, rr = VAN_RADIUS + 0.55;
          const d2v = dx * dx + dz * dz;
          if (d2v >= rr * rr) continue;
          const d = Math.sqrt(d2v) || 0.01;
          p.x = cx + (dx / d) * rr;
          p.z = cz + (dz / d) * rr;
        }
      }
    }

    // wanted star decay
    if (this.stars > 0) {
      this.starTimer -= dt;
      if (this.starTimer <= 0) { this.stars--; this.starTimer = STAR_DECAY_S; if (this.stars === 0) this.toast("Wanted level cleared. Nice and sneaky!", "info"); }
    }

    // 👮 hot witness report — cops in range walk to the scene to investigate
    if (this.crimeReport) {
      this.crimeReport.t -= dt;
      if (this.crimeReport.t <= 0) this.crimeReport = null;
      else {
        const r = this.crimeReport;
        for (const cop of this.cops) {
          if (cop.drop || (cop.mode !== "patrol" && cop.mode !== "return")) continue;
          if (dist2(cop.x, cop.z, r.x, r.z) < CRIME_REPORT_RANGE * CRIME_REPORT_RANGE) { cop.tx = r.x; cop.tz = r.z; cop.timer = Math.max(cop.timer, 2); }
        }
      }
    }

    /* --- 💰 MONEY — the vote chase is retired; cash piles & dropped loot rule now --- */
    if (this.detainedT <= 0 && !this.won && !this.deploy) {
      // scattered 💰 cash piles: walk over one to pocket it (a fresh pile restocks elsewhere)
      for (const v of this.votes) {
        if (v.state !== "world") {
          if (v.state === "delivered") { // horror: "delivered" = pocketed — restock it far away
            v.respawnT = (v.respawnT ?? 0) - dt;
            if (v.respawnT <= 0) {
              const np = freeSpot(this.rnd, this.world, 16, 420);
              v.x = np.x; v.z = np.z; v.state = "world";
            }
          }
          continue;
        }
        v.respawnT = undefined;
        if (dist2(p.x, p.z, v.x, v.z) < CARRY_RADIUS * CARRY_RADIUS) {
          v.state = "delivered";
          v.respawnT = CASH_RESPAWN_S;
          this.money += MONEY_PER_PILE;
          this.points += POINTS_PICKUP;
          sfx.coin();
          // 🌐 someone else's world shouldn't still show this pile
          if (this.mp) this.netEmit?.({ t: "pickup", kind: "vote", id: v.id });
          this.toast(`💰 +$${MONEY_PER_PILE} — you have $${this.money}!`, "good");
        }
      }
      // 💰 dropped loot: purses of the fallen & zombie hoards — race the bots for them!
      for (let i = this.loot.length - 1; i >= 0; i--) {
        const l = this.loot[i];
        if (dist2(p.x, p.z, l.x, l.z) < 1.9 * 1.9) {
          this.loot.splice(i, 1);
          this.money += l.amt;
          this.points += POINTS_LOOT;
          sfx.coin();
          this.fxQueue.push({ type: "confetti", x: l.x, y: 1.1, z: l.z, hue: 0.13 });
          // 👮 purses belong to the living — swiping one in public is ROBBERY
          // (zombie hoards are monster treasure — those are fair game)
          if (l.label.includes("'s purse") || l.label.includes("'s pouch")) this.reportCrime("robbery", l.x, l.z);
          // 🌐 loot ids are per-world — the spot identifies it everywhere
          if (this.mp) this.netEmit?.({ t: "pickup", kind: "loot", id: -1, x: l.x, z: l.z });
          this.toast(`💰 Looted ${l.label}: +$${l.amt} ($${this.money} total)!`, "good");
        }
      }
    }

    /* --- items: walk over food to pocket it, use it later from the HUD --- */
    for (const it of this.items) {
      if (!it.active) {
        it.respawn -= dt;
        if (it.respawn <= 0) it.active = true;
        continue;
      }
      if (this.detainedT > 0 || this.deploy) continue; // locked up / still in the air — no foraging from the cell or the sky
      // 🧲 Food Magnet — snacks within the aura fly straight into your pockets
      if (this.activePower === "magnet") {
        const mdx = p.x - it.x, mdz = p.z - it.z;
        const md = Math.hypot(mdx, mdz);
        if (md < MAGNET_RADIUS && md > 0.3) {
          it.x += (mdx / md) * MAGNET_PULL * dt;
          it.z += (mdz / md) * MAGNET_PULL * dt;
        }
      }
      if (dist2(p.x, p.z, it.x, it.z) < PICKUP_RADIUS * PICKUP_RADIUS) {
        const d = ITEMS[it.def];
        const slot = this.inv.find((s) => s.def === it.def);
        if (slot) {
          // 🎒 ONE of each item — a second of the same snack stays on the ground
          // (eat it to free the slot, then that kind can be collected again)
          if (this.invOnceT <= 0) {
            this.invOnceT = 5;
            this.toast(`🎒 One ${d.name} is enough — each item can be carried only once!`, "info");
          }
          continue;
        }
        if (this.inv.length >= INV_SLOTS) {
          if (this.pocketFullT <= 0) {
            this.pocketFullT = 6;
            this.toast("🎒 Pockets full! Eat something to make room (press 1-8).", "info");
          }
          continue; // no free slot — leave it on the ground
        }
        this.inv.push({ def: it.def, count: 1 });
        it.active = false; it.respawn = ITEM_RESPAWN_S;
        const n = this.inv.findIndex((s) => s.def === it.def) + 1;
        sfx.pickup();
        if (this.mp) this.netEmit?.({ t: "pickup", kind: "item", id: it.id });
        this.toast(`${d.emoji} ${d.name} pocketed — tap the bag or press ${n} to use!`, "good");
      }
    }

    /* --- 🪓 7Nights arms: walk over a glowing tool to pocket it (ONE of each!) --- */
    if (this.detainedT <= 0 && !this.deploy && !(this.youPossessed && this.phase === "night")) {
      for (const te of this.toolEnts) {
        if (!te.active) {
          te.respawn -= dt;
          if (te.respawn <= 0) te.active = true;
          continue;
        }
        // 🎒 each TOOL can be collected exactly once — only speak up when the kid
        // actually walks ONTO the duplicate tool (never from across the map!)
        if (dist2(p.x, p.z, te.x, te.z) < TOOL_PICKUP_R * TOOL_PICKUP_R) {
          if (this.tools.some((s) => s.kind === te.kind)) {
            if (this.toolOnceT <= 0) {
              this.toolOnceT = 20; // rare nudge — walk-overs happen a lot, don't nag
              const td = TOOLS.find((t2) => t2.kind === te.kind)!;
              this.toast(`${td.emoji} You already own a ${td.name} — each tool can be picked up only once!`, "info");
            }
            continue;
          }
          te.active = false;
          te.respawn = 45;
          if (this.mp) this.netEmit?.({ t: "pickup", kind: "tool", id: te.id });
          this.addTool(te.kind, te.x, te.z);
        }
      }
    }

    /* --- rare super powers: pickup + active-power ticks --- */
    this.blinkCd = Math.max(0, this.blinkCd - dt);
    if (this.activePower) {
      this.powerT -= dt;
      if (this.powerT <= 0) {
        const was = this.activePower;
        this.activePower = null;
        this.morphKind = null;
        this.magic("fade", was, this.player.x, this.player.z);
        this.toast(was === "morph" ? "🐒 Morph faded — you're a kid again!" : "✨ Your super power faded away.", "info");
      }
    }
    if (this.detainedT <= 0 && !this.deploy) {
      for (const pw of this.powers) {
        if (!pw.active) {
          pw.respawn -= dt;
          if (pw.respawn <= 0) pw.active = true; // rare gems return after a long absence
          continue;
        }
        if (dist2(p.x, p.z, pw.x, pw.z) < POWER_PICKUP_R * POWER_PICKUP_R) {
          // gems are POCKETED, never auto-fired — the player unleashes them when ready
          if (this.powerPockets.length < POWER_CARRY) {
            pw.active = false;
            pw.respawn = POWER_RESPAWN_S;
            if (this.mp) this.netEmit?.({ t: "pickup", kind: "power", id: pw.id });
            this.storePower(pw.def, pw.x, pw.z);
          } else if (this.powerFullT <= 0) {
            this.powerFullT = 6;
            const held = this.powerPockets.map((d) => POWERS[d].emoji).join("");
            this.toast(`✨ Power pockets full (${held}) — press G to unleash one first!`, "info");
          }
        }
      }
    }

    /* --- driving licenses: walk over a glowing 🪪 card to unlock every car --- */
    if (!this.hasLicense && this.detainedT <= 0 && !this.deploy) {
      for (const lc of this.licenses) {
        if (!lc.active) continue;
        if (dist2(p.x, p.z, lc.x, lc.z) < LICENSE_PICKUP_R * LICENSE_PICKUP_R) {
          lc.active = false;
          this.hasLicense = true;
          sfx.power();
          this.fxQueue.push({ type: "confetti", x: lc.x, y: 1.2, z: lc.z, hue: 0.55 });
          this.toast("🪪 DRIVING LICENSE collected! Walk up to any parked car and press E to drive it!", "good");
          break;
        }
      }
    }

    /* --- police side: runner busts + vote respawn --- */
    if (this.side === "police") this.updatePoliceMode(dt);

    /* --- police --- */
    const carrying = this.carriedVotes.length;
    const detect = DETECT_BASE + carrying * DETECT_CARRY_BONUS + this.stars * DETECT_STAR_BONUS;
    for (const cop of this.cops) {
      if (cop.dead) { cop.deadT = (cop.deadT ?? 0) + dt; continue; } // 🪦 fallen — the renderer lays the body down; the dawn shift may refill
      if (cop.drop) { cop.phase += dt; continue; } // still in the sky: the dive is stepped in stepBotDrops
      cop.phase += dt;
      cop.copCd = Math.max(0, (cop.copCd ?? 0) - dt);
      cop.panicT = Math.max(0, (cop.panicT ?? 0) - dt);
      cop.invulnT = Math.max(0, (cop.invulnT ?? 0) - dt);
      // 🚗 KNOCKDOWN — a car strike or beast blow floors the officer too: lie flat,
      // push back up, dust off, resume the beat (or the chase if the suspect's near)
      if ((cop.downT ?? 0) > 0) {
        cop.downT = (cop.downT ?? 0) - dt;
        cop.vx *= Math.exp(-dt * 6); cop.vz *= Math.exp(-dt * 6);
        if ((cop.downT ?? 0) <= 0) cop.getupT = 1;
        continue;
      }
      if ((cop.getupT ?? 0) > 0) { cop.getupT = Math.max(0, (cop.getupT ?? 0) - dt / PED_GETUP_S); continue; }
      const d2p = dist2(cop.x, cop.z, p.x, p.z);
      // 🧟 night has no law — officers flee the shamblers (and the beast-you)
      // like every other soul. Badges don't stop teeth; running might.
      if (this.phase === "night" && cop.mode !== "chase") {
        let zx = 0, zz = 0, zd2 = Infinity;
        for (const zb of this.zombies) {
          if (zb.dead) continue;
          const d = dist2(cop.x, cop.z, zb.x, zb.z);
          if (d < zd2) { zd2 = d; zx = zb.x; zz = zb.z; }
        }
        if (this.youPossessed) {
          const d = d2p;
          if (d < zd2) { zd2 = d; zx = p.x; zz = p.z; }
        }
        if (zd2 < 10 * 10) {
          cop.panicT = 1.5;
          const dx = cop.x - zx, dz = cop.z - zz, dl = Math.hypot(dx, dz) || 1;
          stepNpc(cop, cop.x + (dx / dl) * 12, cop.z + (dz / dl) * 12, POLICE_SPEED * 1.35, dt, this.world);
          continue;
        }
      }
      switch (cop.mode) {
        case "patrol": {
          // 🧱 THE WALL — officers on beat walk back inside the shrinking circle
          const zcp = this.zoneCircle();
          if (Math.hypot(cop.x - zcp.x, cop.z - zcp.z) > zcp.r - 6) {
            const back = this.zonePull(cop.x, cop.z, 12, zcp);
            stepNpc(cop, back.x, back.z, POLICE_SPEED * 0.9, dt, this.world);
            break;
          }
          cop.timer -= dt;
          const arrived = dist2(cop.x, cop.z, cop.tx, cop.tz) < 4;
          if (arrived || cop.timer <= 0) {
            // patrol beats relative to the CURRENT position — officers spread out
            // city-wide instead of every beat pointing back at downtown
            const target = spotNear(this.rnd, this.world, cop.x, cop.z, 30, 130);
            cop.tx = target.x; cop.tz = target.z; cop.timer = range(this.rnd, 8, 16);
          }
          stepNpc(cop, cop.tx, cop.tz, POLICE_SPEED * 0.6, dt, this.world);
          // 🐒 Animal Morph — a cow loitering with stolen loot is somehow not suspicious
          // (7Nights: the police are peaceful townsfolk — the BEAST is the hunter now)
          if (!this.horror && this.side === "protester" && this.morphKind == null && this.invulnT <= 0 && this.detainedT <= 0 && d2p < detect * detect && lineClear(cop.x, cop.z, p.x, p.z, this.world)) {
            cop.mode = "chase"; cop.alertT = ESCAPE_LOST_S; cop.timer = 0;
            this.chased = true;
            sfx.alert();
            this.toast("🚨 Police spotted you! RUN!", "bad");
            break;
          }
          // 👮 7Nights: WANTED for a witnessed crime? Any cop who recognizes you gives chase
          if (this.horror && this.stars > 0 && this.phase !== "night" && !this.youPossessed && this.morphKind == null && this.invulnT <= 0 && this.detainedT <= 0 && d2p < (WARRANT_DETECT + this.stars * 1.5) * (WARRANT_DETECT + this.stars * 1.5) && lineClear(cop.x, cop.z, p.x, p.z, this.world)) {
            cop.mode = "chase"; cop.alertT = ESCAPE_LOST_S; cop.timer = 0;
            this.chased = true;
            sfx.alert();
            this.toast("🚨 A cop recognized you — you're WANTED! RUN!", "bad");
            break;
          }
          // old-game bots homage: cops also arrest suspicious civilians they walk past
          if ((cop.copCd ?? 0) <= 0 && this.heldCivs() < MAX_CIV_HELD) {
            let best: Npc | null = null, bd = CIV_DETECT * CIV_DETECT;
            for (const c of this.civs) {
              if (c.drop || c.mode !== "wander" || c.protest) continue;
              const d2c = dist2(cop.x, cop.z, c.x, c.z);
              if (d2c < bd && lineClear(cop.x, cop.z, c.x, c.z, this.world)) { bd = d2c; best = c; }
            }
            if (best) {
              cop.mode = "chase"; cop.targetCiv = best.id; cop.alertT = ESCAPE_LOST_S; cop.timer = 0;
              best.mode = "flee"; best.timer = 0;
              if (dist2(best.x, best.z, p.x, p.z) < 60 * 60) this.toast(`🚨 Police are chasing ${best.name}!`, "info");
            }
          }
          break;
        }
        case "chase": {
          // 👮 chasing a CONTESTANT bot who broke the law in broad daylight
          if (cop.targetCrew != null) {
            const bi = this.crew.findIndex((cc) => cc.id === cop.targetCrew);
            const b = bi >= 0 ? this.crew[bi] : null;
            if (!b || !b.alive || b.mode === "possessed" || this.phase === "night" || this.phase === "dusk") {
              cop.mode = "return"; cop.timer = 0; cop.targetCrew = undefined; cop.copCd = CIV_COP_CD;
              break;
            }
            stepNpc(cop, b.x, b.z, POLICE_SPRINT, dt, this.world);
            const d2b = dist2(cop.x, cop.z, b.x, b.z);
            if (d2b < 1.9 * 1.9) {
              this.catchCrewBot(cop, bi);
            } else {
              cop.alertT = d2b < 42 * 42 ? ESCAPE_LOST_S : cop.alertT - dt;
              if (cop.alertT <= 0) {
                cop.mode = "return"; cop.timer = 0; cop.targetCrew = undefined; cop.copCd = CIV_COP_CD;
              }
            }
            break;
          }
          // chasing a civilian bot — old-game cops caught anyone suspicious
          if (cop.targetCiv != null) {
            const c = this.civs.find((cc) => cc.id === cop.targetCiv);
            if (!c || c.mode !== "flee") {
              cop.mode = "return"; cop.timer = 0; cop.targetCiv = undefined; cop.copCd = CIV_COP_CD;
              break;
            }
            stepNpc(cop, c.x, c.z, POLICE_SPRINT, dt, this.world);
            const d2c = dist2(cop.x, cop.z, c.x, c.z);
            if (d2c < 1.9 * 1.9) {
              c.mode = "detained"; c.timer = CIV_DETAIN_S;
              this.dropRunnerVote(c); // a busted bot drops their smuggled vote on the spot
              cop.mode = "celebrate"; cop.timer = 2.5;
              const roam = spotNear(this.rnd, this.world, cop.x, cop.z, 40, 120);
              cop.tx = roam.x; cop.tz = roam.z;
              cop.targetCiv = undefined; cop.copCd = CIV_COP_CD;
              if (dist2(c.x, c.z, p.x, p.z) < 60 * 60) {
                sfx.alert();
                this.toast(`${c.name} got caught by the police! Press E near them to rescue.`, "bad");
              }
            } else {
              cop.alertT = d2c < 42 * 42 ? ESCAPE_LOST_S : cop.alertT - dt;
              if (cop.alertT <= 0) {
                cop.mode = "return"; cop.timer = 0; cop.targetCiv = undefined; cop.copCd = CIV_COP_CD;
                c.mode = "wander"; c.timer = 0;
              }
            }
            break;
          }
          // player is sitting out the time-out — stop hovering, walk AWAY so the
          // release never turns into an instant re-catch
          if (this.detainedT > 0) {
            const wander = this.spotAwayFromPlayer(60);
            cop.tx = wander.x; cop.tz = wander.z;
            cop.mode = "return"; cop.timer = 0; cop.alertT = 0;
            break;
          }
          // 🐒 mid-chase morph — the kid they were chasing just turned into a cow. Give up.
          // (same if the kid turned into a BEAST — no cop brawls with the night's horror)
          if (this.morphKind != null || (this.youPossessed && this.phase === "night")) {
            cop.mode = "return"; cop.timer = 0; cop.alertT = 0;
            break;
          }
          const spd = POLICE_SPRINT + this.stars * 0.22;
          stepNpc(cop, p.x, p.z, spd, dt, this.world);
          cop.alertT = d2p < detect * detect * 3 ? ESCAPE_LOST_S : cop.alertT - dt;
          // a speeding car can't be caught on foot — cops tumble after it instead
          // (and a turned beast mauls would-be arresters — they hesitate)
          if (d2p < 1.9 * 1.9 && this.detainedT <= 0 && this.invulnT <= 0 && this.morphKind == null && !this.youPossessed && !this.drive && !this.ride) { this.catchPlayer(cop); }
          else if (cop.alertT <= 0) { cop.mode = "return"; cop.timer = 0; }
          break;
        }
        case "celebrate":
          cop.timer -= dt;
          if (cop.timer <= 0) { cop.mode = "return"; }
          break;
        case "return": {
          if (dist2(cop.x, cop.z, cop.tx, cop.tz) < 4) cop.mode = "patrol";
          else stepNpc(cop, cop.tx, cop.tz, POLICE_SPEED * 0.7, dt, this.world);
          if (!this.horror && this.side === "protester" && this.morphKind == null && this.invulnT <= 0 && this.detainedT <= 0 && d2p < detect * 0.8 * (detect * 0.8) && lineClear(cop.x, cop.z, p.x, p.z, this.world)) {
            cop.mode = "chase"; cop.alertT = ESCAPE_LOST_S; this.chased = true; sfx.alert();
          }
          // 👮 heading home but still WANTED? A wanted face crosses your beat — chase!
          else if (this.horror && this.stars > 0 && this.phase !== "night" && !this.youPossessed && this.morphKind == null && this.invulnT <= 0 && this.detainedT <= 0 && d2p < (WARRANT_DETECT + this.stars * 1.5) * (WARRANT_DETECT + this.stars * 1.5) * 0.8 && lineClear(cop.x, cop.z, p.x, p.z, this.world)) {
            cop.mode = "chase"; cop.alertT = ESCAPE_LOST_S; this.chased = true; sfx.alert();
            this.toast("🚨 A cop recognized you — you're WANTED! RUN!", "bad");
          }
          break;
        }
      }
    }

    /* --- escape sweep: player got far / out of reach → police give up & go back --- */
    if (this.chased && this.detainedT <= 0) {
      let anyChase = false;
      for (const cop of this.cops) if (cop.mode === "chase" && cop.targetCiv == null && cop.targetCrew == null) { anyChase = true; break; }
      if (!anyChase) {
        this.clearWanted("🎉 You escaped! The police went back — wanted badge cleared. Play on!");
        // send every heading-home cop to a spot far away from the player
        for (const cop of this.cops) {
          if (cop.mode !== "return") continue;
          const far = this.spotAwayFromPlayer(75);
          cop.tx = far.x; cop.tz = far.z;
        }
      }
    }

    /* --- civilians: wander + get detained + rescue --- */
    for (const c of this.civs) {
      if (c.drop) { c.phase += dt; continue; } // still in the sky: the dive is stepped in stepBotDrops
      c.phase += dt;
      // 🧟💀 a fallen townsfolk lies still until dawn refills the town
      if (c.dead) { c.deadT = (c.deadT ?? 0) + dt; continue; } // ⏱️ the corpse choreography clock runs
      c.invulnT = Math.max(0, (c.invulnT ?? 0) - dt);
      // 🚗 KNOCKDOWN — floored by a car / mercy blow: lie flat, then push back up
      if ((c.downT ?? 0) > 0) {
        c.downT = (c.downT ?? 0) - dt;
        c.vx *= Math.exp(-dt * 6); c.vz *= Math.exp(-dt * 6);
        if ((c.downT ?? 0) <= 0) {
          c.getupT = 1;
          if (c.angry && !this.drive && !this.ride) { c.angry = false; c.retaliateT = RETALIATE_S + 4; }
          else { c.panicT = 3.5; c.fearX = p.x; c.fearZ = p.z; }
        }
        continue;
      }
      if ((c.getupT ?? 0) > 0) { c.getupT = Math.max(0, (c.getupT ?? 0) - dt / PED_GETUP_S); continue; }
      if ((c.panicT ?? 0) > 0) c.panicT = (c.panicT ?? 0) - dt;
      // 🩹 a fleeing townsfolk patches up while running — survive first, gossip later
      if ((c.panicT ?? 0) > 0 && c.hp !== undefined && c.hp < 30) c.hp = Math.min(30, c.hp + 4 * dt);
      // 🥊 brave townsfolk fighting the player back — overrides every other job
      if ((c.retaliateT ?? 0) > 0) { this.stepBotRetaliate(c, dt, BOT_PUNCH_CIV, c.speed * 1.25); continue; }
      if ((c.attackT ?? 0) > 0) c.attackT = Math.max(0, (c.attackT ?? 0) - dt); // finish the swing anim
      // 🫨 an attacker / crime scene spooked this townsfolk — flee that spot at any hour
      if ((c.panicT ?? 0) > 0 && c.fearX !== undefined) {
        const dx = c.x - (c.fearX ?? 0), dz = c.z - (c.fearZ ?? 0), dl = Math.hypot(dx, dz) || 1;
        stepNpc(c, c.x + (dx / dl) * 13, c.z + (dz / dl) * 13, c.speed * CIV_FLEE_MULT, dt, this.world);
        continue;
      }
      // 🏃 SAVE YOURSELF! zombies or beasts anywhere close → blind panic away from
      // the closest horror (dusk & night). Survival instinct beats every other job.
      if (this.phase === "dusk" || this.phase === "night") {
        let hx = 0, hz = 0, hd2 = Infinity, horror: "zombie" | "beast" | null = null;
        if (!this.youPossessed) { const d = dist2(c.x, c.z, p.x, p.z); if (d < hd2) { hd2 = d; hx = p.x; hz = p.z; horror = "beast"; } }
        for (const bi of this.possessed) {
          const b = this.crew[bi];
          if (!b || !b.alive) continue;
          const d = dist2(c.x, c.z, b.x, b.z);
          if (d < hd2) { hd2 = d; hx = b.x; hz = b.z; horror = "beast"; }
        }
        for (const zb of this.zombies) {
          if (zb.dead) continue;
          const d = dist2(c.x, c.z, zb.x, zb.z);
          if (d < hd2) { hd2 = d; hx = zb.x; hz = zb.z; horror = "zombie"; }
        }
        if (horror && hd2 < CIV_PANIC_R * CIV_PANIC_R) {
          c.panicT = 0.45; // 😱 refreshed while fleeing — drives the flail pose in render
          c.fearX = undefined; c.fearZ = undefined; // the horror outweighs yesterday's attacker
          const dx = c.x - hx, dz = c.z - hz, dl = Math.hypot(dx, dz) || 1;
          // sprint for the nearest campfire if one is roughly on the run direction — fire = safety
          const fire = this.nearFire(c.x, c.z);
          if (fire && dist2(fire.x, fire.z, c.x, c.z) < 45 * 45) {
            const fdx = fire.x - c.x, fdz = fire.z - c.z, fl = Math.hypot(fdx, fdz) || 1;
            if ((fdx / fl) * (dx / dl) + (fdz / fl) * (dz / dl) > 0.25) { stepNpc(c, fire.x, fire.z, c.speed * CIV_FLEE_MULT, dt, this.world); continue; }
          }
          stepNpc(c, c.x + (dx / dl) * 13, c.z + (dz / dl) * 13, c.speed * CIV_FLEE_MULT, dt, this.world);
          continue;
        }
      }
      // 🧱 THE WALL — townsfolk caught beyond the safe circle wither; the living
      // hurry back toward the middle (their dawn refills land inside too)
      {
        const zcv = this.zoneCircle();
        const zR = zcv.r;
        const dCv = Math.hypot(c.x - zcv.x, c.z - zcv.z);
        if (dCv > zR - 2) {
          c.hp = (c.hp ?? 30) - this.zoneDrain() * dt * 1.5;
          if (c.hp <= 0) { this.killCiv(c, "wall"); continue; }
          const back = this.zonePull(c.x, c.z, 10, zcv);
          stepNpc(c, back.x, back.z, c.speed * CIV_FLEE_MULT, dt, this.world);
          continue;
        }
      }
      // 🤝 living city: passers-by scoop up dropped purses when the coast is clear
      if (this.phase === "day" || this.phase === "dawn") {
        for (let li = this.loot.length - 1; li >= 0; li--) {
          const l = this.loot[li];
          if (dist2(c.x, c.z, l.x, l.z) < 1.5 * 1.5 && this.rnd() < dt * 0.9) {
            this.loot.splice(li, 1);
            if (dist2(c.x, c.z, p.x, p.z) < 26 * 26) this.toast(`👋 ${c.name} scooped up ${l.label} ($${l.amt}) — should've been quicker!`, "info");
            break;
          }
        }
      }
      // police side: vote-runners live in their own state machine (seek → smuggle → lay low)
      if (c.runner && this.side === "police" && (c.mode === "wander" || c.mode === "flee")) { this.stepRunner(c, dt); continue; }
      // legacy side: scavengers gather loose cash piles & haul them to the town square (old game only)
      if (!this.horror && c.scav && this.side === "protester" && (c.mode === "wander" || c.mode === "flee") && !c.runner) {
        if (c.mode === "wander") { this.stepScavenger(c, dt); continue; }
        // fleeing with a cop on their heels — same panic-run as everyone else (below)
      }
      switch (c.mode) {
        case "wander": {
          // human-like loiter — real people pause at corners, chat, then walk on
          if ((c.pauseT ?? 0) > 0) { c.pauseT = (c.pauseT ?? 0) - dt; break; }
          c.timer -= dt;
          if (c.timer <= 0 || dist2(c.x, c.z, c.tx, c.tz) < 2) {
            // protest marchers stick to the main road strip and keep the line moving;
            // everyone else mostly strolls their own neighbourhood (spotNear), with
            // the occasional long cross-town trip — no more downtown beeline crowds.
            // 🧱🌅 wander targets stay INSIDE the circle dawn will hold — the
            // town drifts home before the wall tightens, not after.
            const zMax = Math.max(20, Math.min(this.M.cityR - 8, this.dawnWallRadius() - 12));
            const t0 = c.protest
              ? { x: range(this.rnd, -9, 9), z: range(this.rnd, -120, 260) }
              : (this.rnd() < 0.7
                ? spotNear(this.rnd, this.world, c.x, c.z, 10, 78)
                : freeSpot(this.rnd, this.world, 8, zMax));
            const t = this.zonePull(t0.x, t0.z, 12, this.zoneNextCircle()); // never wander beyond the circle dawn will hold
            c.tx = t.x; c.tz = t.z; c.timer = range(this.rnd, c.protest ? 9 : 6, c.protest ? 18 : 14);
            if (!c.protest && this.rnd() < 0.4) c.pauseT = range(this.rnd, 0.8, 2.8);
          }
          stepNpc(c, c.tx, c.tz, c.speed, dt, this.world);
          break;
        }
        case "flee": {
          // a cop is after this civilian — panic-run the other way
          const hunter = this.cops.find((cc) => cc.targetCiv === c.id);
          if (!hunter || hunter.mode !== "chase") { c.mode = "wander"; c.timer = 0; break; }
          const dx = c.x - hunter.x, dz = c.z - hunter.z, d = Math.hypot(dx, dz) || 1;
          stepNpc(c, c.x + (dx / d) * 10, c.z + (dz / d) * 10, c.speed * CIV_FLEE_MULT, dt, this.world);
          break;
        }
        case "detained":
          c.timer -= dt;
          if (c.timer <= 0) {
            c.mode = "wander"; c.timer = 0;
            if (dist2(c.x, c.z, p.x, p.z) < 45 * 45) this.toast(`${c.name} is free to go — time served!`, "info");
          }
          break;
        case "rescued":
          c.timer -= dt;
          if (c.timer < 1.2) stepNpc(c, c.tx, c.tz, c.speed * 1.6, dt, this.world);
          else { c.mode = "wander"; c.timer = 0; }
          break;
      }
    }

    /* --- 👥 7Nights: the crew — wander by day, hide at dusk, hunt when possessed --- */
    this.stepBotDrops(dt);
    this.stepCrew(dt);

    // 🤖🧱 crew separation — foragers & shelter-seekers fan out instead of
    // stacking into one overlapping blob all grinding for the same spot
    {
      const squished: Crew[] = [];
      for (let i = 0; i < this.crew.length; i++) {
        const a = this.crew[i]; if (!a.alive || a.drop) continue;
        for (let j = i + 1; j < this.crew.length; j++) {
          const b = this.crew[j]; if (!b.alive || b.drop) continue;
          const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
          if (d > 1.25 || d < 1e-4) continue;
          const push = (1.25 - d) * 3.2 * dt;
          a.x -= (dx / d) * push; a.z -= (dz / d) * push;
          b.x += (dx / d) * push; b.z += (dz / d) * push;
          if (!squished.includes(a)) squished.push(a);
          if (!squished.includes(b)) squished.push(b);
        }
      }
      for (const s of squished) resolve(s, 0.4, this.world); // never shove a bot into a wall
    }

    // 💓 the nearest beast of the pack (or a zombie) is close — your heart pounds
    this.heartT -= dt;
    if (this.phase === "night" && !this.youPossessed && this.heartT <= 0) {
      let near = Infinity;
      for (const bi of this.possessed) {
        const b = this.crew[bi];
        if (b && b.alive) near = Math.min(near, dist2(p.x, p.z, b.x, b.z));
      }
      for (const zb of this.zombies) if (!zb.dead) near = Math.min(near, dist2(p.x, p.z, zb.x, zb.z));
      if (near < 18 * 18) { this.heartT = near < 8 * 8 ? 0.55 : 0.95; sfx.heart(); }
    }

    // 🔥 campfires mend survivors by day (and keep the dark things away by night)
    // — the always-lit 🏕️ jungle camps count as campfires too
    if (this.phase === "day" || this.phase === "dawn") {
      const f = this.nearFire(p.x, p.z);
      if (f && dist2(p.x, p.z, f.x, f.z) < 5 * 5) this.hp = Math.min(this.maxHp(), this.hp + 2.5 * dt); // 🩸 campfire warmth respects the burn
    }

    /* --- zombies (graveyard) — they rise at night, fear fire, and can be SLAIN --- */
    this.groanT -= dt;
    // 🩸 the fallen get their corpse clock ticked here (dead ones skip all logic)
    this.zLootCd = Math.max(0, this.zLootCd - dt);
    this.botLootCd = Math.max(0, this.botLootCd - dt);
    this.botDeathCd = Math.max(0, this.botDeathCd - dt);
    this.invOnceT = Math.max(0, this.invOnceT - dt);
    this.toolOnceT = Math.max(0, this.toolOnceT - dt);
    // 🎯 swarm census — one pass so diverse prey picks can discount victims that
    // already have enough hunters on them (see pickDiversePrey)
    if (night > 0.55) this.rebuildPreyLoad();
    for (const zb of this.zombies) {
      if (zb.dead) { zb.deadT = (zb.deadT ?? 0) + dt; continue; } // ⏱️ slain — the body falls & sinks; a fresh shambler rises next dusk
      // 🌐 THE HOST'S HORDE IS THE TRUTH — guests mirror poses from the 12 Hz
      // AI stream and skip the private simulation entirely. The maul damage
      // rides the host's dmg event, so a guest never bleeds twice from two
      // mirrored packs.
      if (this.mp && !this.mpHost) continue;
      zb.touchCd = Math.max(0, zb.touchCd - dt);
      zb.attackT = Math.max(0, (zb.attackT ?? 0) - dt); // 🧟 the lunge-bite animation clock
      zb.avoidT = Math.max(0, (zb.avoidT ?? 0) - dt); // 🧱 walled-in prey ban decays
      const d2p = dist2(zb.x, zb.z, p.x, p.z);
      // 🧱 THE WALL — the dead feel it too: a shambler caught beyond the safe
      // circle drags itself back toward the middle instead of hunting
      const zcz = this.zoneCircle();
      if (Math.hypot(zb.x - zcz.x, zb.z - zcz.z) > zcz.r + 2) {
        const back = this.zonePull(zb.x, zb.z, 6, zcz);
        stepNpc(zb, back.x, back.z, ZOMBIE_SPEED * 1.05, dt, this.world);
        continue;
      }
      if (night > 0.55) {
        // 🧟 the horde hoovers dropped loot — every purse claimed off the dirt
        // fattens this beast's hoard, spilled back at dawn (or when you cut it down)
        for (let li = this.loot.length - 1; li >= 0; li--) {
          const l = this.loot[li];
          if (dist2(l.x, l.z, zb.x, zb.z) < 1.7 * 1.7) {
            zb.hoard = (zb.hoard ?? 0) + l.amt;
            this.loot.splice(li, 1);
            if (this.mp) this.netEmit?.({ t: "pickup", kind: "loot", id: -1, x: l.x, z: l.z });
            if (d2p < 18 * 18 && this.zLootCd <= 0) { this.zLootCd = 5; this.toast(`🧟 A zombie gulped down ${l.label} — $${l.amt} in its belly now!`, "info"); }
          }
        }
        const fire = this.nearFire(zb.x, zb.z);
        const scared = !!fire && dist2(fire.x, fire.z, zb.x, zb.z) < CAMPFIRE_R * CAMPFIRE_R;
        const beastYou = this.youPossessed && this.phase === "night"; // monsters don't fight monsters
        let remoteVictim: RemotePlayer | null = null; // 🌐 real players are prey too (latched in the hunt below)
        let copVictim: Npc | null = null; // 👮 the law is prey tonight
        if (scared) {
          // fire wins — the zombie stumbles away from the flames
          const dx = zb.x - fire!.x, dz = zb.z - fire!.z, dl = Math.hypot(dx, dz) || 1;
          stepNpc(zb, zb.x + (dx / dl) * 9, zb.z + (dz / dl) * 9, ZOMBIE_SPEED, dt, this.world);
        } else {
          // 🧟 hunt the living — you OR any survivor still human. The fresh pick
          // is a weighted-random roll (see pickDiversePrey): nearby souls smell
          // stronger, swarmed souls are skipped, distant scents get chased —
          // the horde spreads across the night instead of ganging up on one.
          let victimCrew = -1;
          let tx = p.x, tz = p.z, td = d2p;
          if (beastYou || this.detainedT > 0 || this.drive) { td = Infinity; } // beasts are invisible to shamblers
          let latched = false;
          // 🎯 LATCH — each beast sticks with its marked victim until it dies /
          // is walled / is way out of reach (95u). When the latch breaks the
          // re-pick is DIVERSE (weighted random), never "globally nearest".
          if (zb.preyKind === "crew" && zb.preyId !== undefined) {
            const vi = this.crew.findIndex((cc) => cc.id === zb.preyId);
            const o = vi >= 0 ? this.crew[vi] : null;
            if (o && o.alive && !o.zombieTonight && !((zb.avoidT ?? 0) > 0 && zb.avoidV === o.id)) {
              const d = dist2(zb.x, zb.z, o.x, o.z);
              if (d < 95 * 95) { tx = o.x; tz = o.z; td = d; victimCrew = vi; latched = true; }
            }
          } else if (zb.preyKind === "remote" && zb.preySlot !== undefined) {
            // 🌐 latched on a REAL player — their streamed avatar is the prey
            const r = this.remotes.find((o) => o.slot === zb.preySlot);
            if (r && r.alive) {
              const d = dist2(zb.x, zb.z, r.x, r.z);
              if (d < 95 * 95) { tx = r.x; tz = r.z; td = d; victimCrew = -1; remoteVictim = r; latched = true; }
            }
          } else if (zb.preyKind === "you" && !beastYou && this.detainedT <= 0 && !this.drive && !this.ride) {
            if (d2p < 95 * 95) { tx = p.x; tz = p.z; td = d2p; victimCrew = -1; latched = true; }
          } else if (zb.preyKind === "cop" && zb.preyId !== undefined) {
            // 👮 latched on an officer — badges don't stop teeth
            const cp = this.cops.find((o) => o.id === zb.preyId);
            if (cp && !cp.dead) {
              const d = dist2(zb.x, zb.z, cp.x, cp.z);
              if (d < 95 * 95) { tx = cp.x; tz = cp.z; td = d; victimCrew = -1; remoteVictim = null; copVictim = cp; latched = true; }
            }
          }
          // 👀 a much closer soul can steal a latched hunter's attention — but
          // only an under-swarmed one, and only every 0.6s (cheap, no thrash)
          zb.pickT = (zb.pickT ?? 0) - dt;
          if (latched && td > 13 * 13 && (zb.pickT ?? 0) <= 0 && !beastYou && this.detainedT <= 0 && !this.drive && !this.ride) {
            zb.pickT = 0.6;
            const steal = this.pickDiversePrey(zb, {
              avoidId: zb.avoidV, avoidT: zb.avoidT,
              includeYou: true, includeCivs: false, includeRemotes: true, includeCops: true,
              sniff: 13, cap: ZOMBIE_SWARM_CAP, farHunt: false,
            });
            if (steal) {
              if (steal.kind === "crew") {
                victimCrew = steal.ci;
                zb.preyKind = "crew"; zb.preyId = this.crew[steal.ci].id;
                tx = this.crew[steal.ci].x; tz = this.crew[steal.ci].z;
                td = dist2(zb.x, zb.z, tx, tz);
              } else if (steal.kind === "remote") {
                const r = this.remotes.find((o) => o.slot === steal.slot);
                if (r) {
                  victimCrew = -1; remoteVictim = r;
                  zb.preyKind = "remote"; zb.preySlot = steal.slot; zb.preyId = undefined;
                  tx = r.x; tz = r.z; td = dist2(zb.x, zb.z, tx, tz);
                }
              } else if (steal.kind === "cop" && steal.civ) {
                victimCrew = -1; remoteVictim = null; copVictim = steal.civ;
                zb.preyKind = "cop"; zb.preyId = steal.civ.id; zb.preySlot = undefined;
                tx = steal.civ.x; tz = steal.civ.z;
                td = dist2(zb.x, zb.z, tx, tz);
              } else {
                victimCrew = -1; remoteVictim = null; copVictim = null;
                zb.preyKind = "you"; zb.preyId = undefined;
                tx = p.x; tz = p.z; td = d2p;
              }
            }
          }
          if (!latched) {
            // 🎯 fresh mark — weighted random over every living soul in sniff
            // range (swarmed souls discounted); 1-in-6 catches a far scent and
            // this beast goes FINDING that player across the night
            const pick = this.pickDiversePrey(zb, {
              avoidId: zb.avoidV, avoidT: zb.avoidT,
              includeYou: !beastYou && this.detainedT <= 0 && !this.drive && !this.ride,
              includeCivs: false, includeRemotes: true, includeCops: true,
              sniff: ZOMBIE_SNIFF, cap: ZOMBIE_SWARM_CAP, farHunt: true,
            });
            if (pick) {
              if (pick.kind === "crew") {
                zb.preyKind = "crew"; zb.preyId = this.crew[pick.ci].id;
                victimCrew = pick.ci;
                tx = this.crew[pick.ci].x; tz = this.crew[pick.ci].z;
                td = dist2(zb.x, zb.z, tx, tz);
              } else if (pick.kind === "remote") {
                const r = this.remotes.find((o) => o.slot === pick.slot);
                if (r) {
                  zb.preyKind = "remote"; zb.preySlot = pick.slot; zb.preyId = undefined;
                  victimCrew = -1; remoteVictim = r;
                  tx = r.x; tz = r.z; td = dist2(zb.x, zb.z, tx, tz);
                } else { zb.preyKind = undefined; zb.preyId = undefined; }
              } else if (pick.kind === "cop" && pick.civ) {
                zb.preyKind = "cop"; zb.preyId = pick.civ.id; zb.preySlot = undefined;
                victimCrew = -1; remoteVictim = null; copVictim = pick.civ;
                tx = pick.civ.x; tz = pick.civ.z;
                td = dist2(zb.x, zb.z, tx, tz);
              } else {
                zb.preyKind = "you"; zb.preyId = undefined;
                victimCrew = -1; remoteVictim = null; copVictim = null; tx = p.x; tz = p.z; td = d2p;
              }
              latched = true;
            } else {
              zb.preyKind = undefined; zb.preyId = undefined; zb.preySlot = undefined;
              copVictim = null;
            }
          }
          if (td < ZOMBIE_HUNT_R * ZOMBIE_HUNT_R || latched) {
            /* 🎯 pack surround (game-ai group movement): far out, each zombie
             * aims for its own golden-angle ring slot around the prey so the
             * pack encircles instead of all seeking one point; inside 5u the
             * offset fades to 0 and it's a straight lunge so kills connect.
             * The ring is 3u wide now — the old 1.7u packed hunters shoulder to
             * shoulder on one victim's chest. 🧱 wall/car sliding is all inside
             * stepNpc (whisker probe + sidestep watchdog). */
            const td1 = Math.sqrt(td);
            const offR = Math.max(0, Math.min(3, (td1 - 5) * 0.34));
            const oa = (zb.id % 97) * 2.399;
            stepNpc(zb, tx + Math.cos(oa) * offR, tz + Math.sin(oa) * offR, ZOMBIE_NIGHT_SPEED, dt, this.world);
            // 🧱 4s grinding toward the same prey = they're behind a wall/yard —
            // ban them for 6s so this beast shambles off to prey it can reach
            if ((zb.blockT ?? 0) > 4 && victimCrew >= 0) {
              zb.avoidV = this.crew[victimCrew].id; zb.avoidT = 6; zb.blockT = 0;
              zb.preyKind = undefined; zb.preyId = undefined; // latch drops with the ban
            }
            // caught a survivor — a few grabs bring them down and the zombie FEEDS
            if (victimCrew >= 0 && zb.touchCd <= 0 && td < 1.5 * 1.5) {
              zb.touchCd = ZOMBIE_TOUCH_CD;
              zb.attackT = 0.5; // 🧟 the lunge-bite animation
              const victim = this.crew[victimCrew];
              victim.hp -= ZOMBIE_CREW_DMG;
              sfx.zombie();
              if (victim.hp <= 0) {
                this.killCrew(victimCrew, false, -1, true); // quiet — the horde toast below is the required one
                const owner = this.crew.find((cc) => cc.id === zb.owner);
                if (owner) owner.fed = (owner.fed ?? 0) + 1; // fed — survives the sunrise
                if (d2p < 30 * 30) this.toast(`🧟 ${victim.name} fell to the horde… their 💰 dropped!`, "bad");
              }
            }
            // 🌐 the horde mauls a REAL player's avatar — their own client bleeds
            // for it (one authoritative bite; the mirrored pack never double-hits)
            else if (remoteVictim && zb.touchCd <= 0 && td < 1.6 * 1.6) {
              zb.touchCd = ZOMBIE_TOUCH_CD;
              zb.attackT = 0.5; // 🧟 the lunge-bite animation
              this.netEmit?.({ t: "dmg", target: remoteVictim.slot, amount: ZOMBIE_DMG, x: zb.x, z: zb.z });
            }
            // 👮 caught an officer — the law bleeds too, and feeding on it counts
            else if (copVictim && zb.touchCd <= 0 && td < 1.5 * 1.5) {
              zb.touchCd = ZOMBIE_TOUCH_CD;
              zb.attackT = 0.5; // 🧟 the lunge-bite animation
              copVictim.hp = (copVictim.hp ?? COP_HP) - ZOMBIE_CREW_DMG;
              copVictim.panicT = 3; copVictim.fearX = zb.x; copVictim.fearZ = zb.z;
              sfx.zombie();
              if (copVictim.hp <= 0) {
                this.killCop(copVictim, "zombie");
                const owner = this.crew.find((cc) => cc.id === zb.owner);
                if (owner) owner.fed = (owner.fed ?? 0) + 1; // the law counts as a meal
              }
            }
          } else {
            // 🌙 no soul within sniff range — prowl the night streets near HERE.
            // The old drift dragged every idle shambler to ONE graveyard point,
            // milling the whole idle horde into a single blob across town.
            zb.roamT = (zb.roamT ?? 0) - dt;
            if ((zb.blockT ?? 0) > 2 || zb.roamT <= 0 || (zb.roamX !== undefined && zb.roamZ !== undefined && dist2(zb.x, zb.z, zb.roamX, zb.roamZ) < 1.6)) {
              // fresh wander pick — rarely near the graveyard's WIDE haunt area
              // (thematic flavor; the old 25% odds marched a third of the idle
              // horde into one blob across town every night)
              let t = this.rnd() < 0.08
                ? spotNear(this.rnd, this.world, GRAVEYARD.x, GRAVEYARD.z, 6, GRAVEYARD.r - 4)
                : spotNear(this.rnd, this.world, zb.x, zb.z, 12, 55);
              // 🧱 never prowl beyond the shrinking wall — pull the pick back inside
              t = this.zonePull(t.x, t.z, 8);
              zb.roamX = t.x; zb.roamZ = t.z; zb.roamT = range(this.rnd, 7, 16);
              if ((zb.blockT ?? 0) > 2) zb.blockT = 0; // fresh spot, fresh clock
            }
            if (zb.roamX !== undefined && zb.roamZ !== undefined) {
              stepNpc(zb, zb.roamX, zb.roamZ, ZOMBIE_SPEED * 0.55, dt, this.world);
            }
          }
        }
        if (d2p < 1.6 * 1.6 && zb.touchCd <= 0 && this.detainedT <= 0 && !this.deploy && !this.drive && !this.ride && !beastYou) { // the car shell keeps zombies out — and the sky does too
          zb.touchCd = ZOMBIE_TOUCH_CD;
          zb.attackT = 0.5; // 🧟 the lunge-bite animation
          this.hp = Math.max(0, this.hp - ZOMBIE_DMG);
          this.hurtT = HURT_FLASH_S;
          this.addShake(0.4); // 💥 MEDIUM — rotting hands on you
          sfx.zombie();
          if (this.hp <= 0) {
            const owner = this.crew.find((cc) => cc.id === zb.owner);
            if (owner) owner.fed = (owner.fed ?? 0) + 1; // a kill is a kill — this beast lives to see dawn
            this.die();
          }
        } else if (remoteVictim && d2p < 1.6 * 1.6 && zb.touchCd <= 0) {
          // 🌐 the pack caught a REAL player standing right here — their client bleeds
          zb.touchCd = ZOMBIE_TOUCH_CD;
          this.netEmit?.({ t: "dmg", target: remoteVictim.slot, amount: ZOMBIE_DMG, x: zb.x, z: zb.z });
        }
        if (this.groanT <= 0 && d2p < 20 * 20) { this.groanT = range(this.rnd, 2, 6); sfx.zombie(); }
      }
    }

    /* ⚰️ the phantom hearse's guardians — awake day & night while their pack
     * lives. These dead don't fear the sun and don't fear fire (they BOUND to
     * the car); they hunt whoever stays near the hearse, then stand their
     * ring posts when the prey escapes. Local encounter — every client's own. */
    this.stepHearseGuards(dt);

    // 🧟 game-ai separation steering — the pack fans out around prey instead of
    // stacking into one overlapping blob all seeking the exact same point
    if (night > 0.55) {
      for (let i = 0; i < this.zombies.length; i++) {
        const a = this.zombies[i]; if (a.dead) continue;
        for (let j = i + 1; j < this.zombies.length; j++) {
          const b = this.zombies[j]; if (b.dead) continue;
          const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
          if (d > 1.35 || d < 1e-4) continue;
          const push = (1.35 - d) * 3.2 * dt;
          a.x -= (dx / d) * push; a.z -= (dz / d) * push;
          b.x += (dx / d) * push; b.z += (dz / d) * push;
        }
      }
    }

    /* 🔍 night forensics sampler — every 2.5s the trace answers the lobby's
     * exact complaints: are the zombies piling into ONE cluster? blobbing at
     * the graveyard? grinding against walls (blockT)? dying in one spot? */
    this.traceT -= dt;
    if (night > 0.55 && this.traceT <= 0) {
      this.traceT = 2.5;
      const alive = this.zombies.filter((z) => !z.dead);
      let hunting = 0, grinding = 0;
      for (const z of alive) {
        if (z.preyKind) hunting++;
        if ((z.blockT ?? 0) > 2) grinding++;
      }
      // biggest single cluster of hunters (pairwise within 10u — flood-ish count)
      let cluster = 0, cx = 0, cz = 0;
      for (const a of alive) {
        let n = 0;
        for (const b of alive) if (Math.hypot(a.x - b.x, a.z - b.z) < 10) n++;
        if (n > cluster) { cluster = n; cx = a.x; cz = a.z; }
      }
      const graveBlob = alive.filter((z) => Math.hypot(z.x - GRAVEYARD.x, z.z - GRAVEYARD.z) < 25).length;
      const grindingCrew = this.crew.filter((c) => c.alive && (c.blockT ?? 0) > 2).length;
      const possAlive = this.possessed.filter((i) => this.crew[i].alive).length;
      const hiders = this.crew.filter((c) => c.alive && c.mode === "hide").length;
      this.trace(`🔍 horde: ${alive.length} up (${hunting} latched · ${alive.length - hunting} prowling) | biggest hunter cluster ${cluster} @ (${cx.toFixed(0)},${cz.toFixed(0)}) | grave-blob ${graveBlob} | grinding z${grinding}/c${grindingCrew} | pack ${possAlive} · hiding ${hiders} | zone ${this.zoneRadius().toFixed(0)}u`);
    }
    for (const an of this.animals) {
      an.timer -= dt;
      const d2p = dist2(an.x, an.z, p.x, p.z);
      if (an.dead) { an.deadT = (an.deadT ?? 0) + dt; continue; } // 🪦 fallen — the body sinks away till dawn's fresh stray

      /* 🧟 ZOMBIE HOUNDS — every stray turns at nightfall (see beginNight).
       * Faster than shamblers, they run down the living: you, the survivors,
       * fleeing townsfolk — but campfire fire still keeps them at bay. */
      if (an.zombie) {
        an.touchCd = Math.max(0, (an.touchCd ?? 0) - dt);
        an.barkT = Math.max(0, (an.barkT ?? 0) - dt);
        // 🌐 the host drives the hound pack — guests mirror poses (AI stream);
        // bites land through the host's dmg events, never locally
        if (this.mp && !this.mpHost) continue;
        const fire = this.nearFire(an.x, an.z);
        if (fire && dist2(fire.x, fire.z, an.x, an.z) < CAMPFIRE_R * CAMPFIRE_R) {
          // fire wins — the hound paces snarling just outside the glow
          const dx = an.x - fire.x, dz = an.z - fire.z, dl = Math.hypot(dx, dz) || 1;
          stepNpc(an, an.x + (dx / dl) * 8, an.z + (dz / dl) * 8, ZOMDOG_SPEED * 0.7, dt, this.world);
        } else {
          // 🧟 hunt the living — weighted-random over nearby souls (you, a
          // survivor, a townsfolk) so the hound pack fans out like the horde
          let victimCrew = -1, victimCiv: Npc | null = null;
          let remoteVictim: RemotePlayer | null = null; // 🌐 real players are prey too
          let tx = p.x, tz = p.z;
          const youOk = !(this.detainedT > 0 || this.drive || (this.youPossessed && this.phase === "night"));
          let td = youOk ? d2p : Infinity;
          let latched = false;
          // 🎯 hound LATCH — stick with the marked soul until it dies or is way
          // out of reach (80u); a broken latch re-picks DIVERSELY, never nearest
          if (an.preyCrew !== undefined) {
            const vi = this.crew.findIndex((cc) => cc.id === an.preyCrew);
            const o = vi >= 0 ? this.crew[vi] : null;
            if (o && o.alive && !o.zombieTonight) {
              const d = dist2(an.x, an.z, o.x, o.z);
              if (d < 80 * 80) { td = d; tx = o.x; tz = o.z; victimCrew = vi; victimCiv = null; latched = true; }
            }
          } else if (an.preySlot !== undefined) {
            // 🌐 latched on a REAL player — their streamed avatar is the prey
            const r = this.remotes.find((o) => o.slot === an.preySlot);
            if (r && r.alive) {
              const d = dist2(an.x, an.z, r.x, r.z);
              if (d < 80 * 80) { td = d; tx = r.x; tz = r.z; victimCrew = -1; victimCiv = null; remoteVictim = r; latched = true; }
            }
          } else if (an.preyCiv !== undefined) {
            const cv = this.civs.find((o) => o.id === an.preyCiv);
            if (cv && !cv.dead) {
              const d = dist2(an.x, an.z, cv.x, cv.z);
              if (d < 80 * 80) { td = d; tx = cv.x; tz = cv.z; victimCrew = -1; victimCiv = cv; latched = true; }
            }
          }
          // 👀 closer-soul steal — same cadence trick as the shamblers
          an.pickT = (an.pickT ?? 0) - dt;
          if (latched && td > 12 * 12 && (an.pickT ?? 0) <= 0) {
            an.pickT = 0.6;
            const steal = this.pickDiversePrey(an, {
              includeYou: youOk, includeCivs: true, includeRemotes: true,
              sniff: 12, cap: ZOMBIE_SWARM_CAP, farHunt: false,
            });
            if (steal && steal.kind === "crew") {
              an.preyCrew = this.crew[steal.ci].id; an.preyCiv = undefined; an.preySlot = undefined;
              victimCrew = steal.ci; victimCiv = null; remoteVictim = null;
              tx = this.crew[steal.ci].x; tz = this.crew[steal.ci].z;
              td = dist2(an.x, an.z, tx, tz);
            } else if (steal && steal.kind === "civ" && steal.civ) {
              an.preyCiv = steal.civ.id; an.preyCrew = undefined; an.preySlot = undefined;
              victimCrew = -1; victimCiv = steal.civ; remoteVictim = null;
              tx = steal.civ.x; tz = steal.civ.z;
              td = dist2(an.x, an.z, tx, tz);
            } else if (steal && steal.kind === "remote") {
              const r = this.remotes.find((o) => o.slot === steal.slot);
              if (r) {
                an.preySlot = steal.slot; an.preyCrew = undefined; an.preyCiv = undefined;
                victimCrew = -1; victimCiv = null; remoteVictim = r;
                tx = r.x; tz = r.z; td = dist2(an.x, an.z, tx, tz);
              }
            } else if (steal && steal.kind === "you") {
              an.preyCrew = undefined; an.preyCiv = undefined; an.preySlot = undefined;
              victimCrew = -1; victimCiv = null; remoteVictim = null;
              tx = p.x; tz = p.z; td = d2p;
            }
          }
          if (!latched) {
            // 🎯 fresh mark — weighted random over every living thing in scent
            // range; swarmed souls discounted, 1-in-6 catches a far scent
            const pick = this.pickDiversePrey(an, {
              includeYou: youOk, includeCivs: true, includeRemotes: true,
              sniff: ZOMDOG_SENSE, cap: ZOMBIE_SWARM_CAP, farHunt: true,
            });
            if (pick && pick.kind === "crew") {
              an.preyCrew = this.crew[pick.ci].id; an.preyCiv = undefined; an.preySlot = undefined;
              victimCrew = pick.ci; victimCiv = null; remoteVictim = null;
              tx = this.crew[pick.ci].x; tz = this.crew[pick.ci].z;
              td = dist2(an.x, an.z, tx, tz);
              latched = true;
            } else if (pick && pick.kind === "civ" && pick.civ) {
              an.preyCiv = pick.civ.id; an.preyCrew = undefined; an.preySlot = undefined;
              victimCrew = -1; victimCiv = pick.civ; remoteVictim = null;
              tx = pick.civ.x; tz = pick.civ.z;
              td = dist2(an.x, an.z, tx, tz);
              latched = true;
            } else if (pick && pick.kind === "remote") {
              const r = this.remotes.find((o) => o.slot === pick.slot);
              if (r) {
                an.preySlot = pick.slot; an.preyCrew = undefined; an.preyCiv = undefined;
                victimCrew = -1; victimCiv = null; remoteVictim = r;
                tx = r.x; tz = r.z; td = dist2(an.x, an.z, tx, tz);
                latched = true;
              }
            } else if (pick) { // "you"
              an.preyCrew = undefined; an.preyCiv = undefined; an.preySlot = undefined;
              victimCrew = -1; victimCiv = null; remoteVictim = null;
              tx = p.x; tz = p.z; td = d2p;
              latched = true;
            } else {
              an.preyCrew = undefined; an.preyCiv = undefined; an.preySlot = undefined;
            }
          }
          if (td < ZOMDOG_SENSE * ZOMDOG_SENSE || latched) {
            /* 🎯 pack surround — golden-angle ring slots, straight lunge inside 3u */
            const td1 = Math.sqrt(td);
            const offR = Math.max(0, Math.min(1.4, (td1 - 3) * 0.4));
            const oa = (an.id % 89) * 2.399;
            stepNpc(an, tx + Math.cos(oa) * offR, tz + Math.sin(oa) * offR, ZOMDOG_SPEED, dt, this.world);
            // BITE — a few grabs bring a survivor down. touchCd is only consumed
            // when a bite actually lands, so player-targeted lunges stay live
            if ((an.touchCd ?? 0) <= 0 && td < 1.45 * 1.45) {
              if (victimCrew >= 0) {
                an.touchCd = ZOMDOG_TOUCH_CD;
                const victim = this.crew[victimCrew];
                victim.hp -= ZOMDOG_DMG;
                sfx.zdog();
                if (victim.hp <= 0) {
                  this.killCrew(victimCrew, false, -1, true); // quiet — the hound toast below is the required one
                  if (d2p < 30 * 30) this.toast(`🐕‍🦺 A zombie hound brought down ${victim.name}… their 💰 dropped!`, "bad");
                }
              } else if (remoteVictim) {
                // 🌐 the pack caught a REAL player — their own client bleeds for it
                an.touchCd = ZOMDOG_TOUCH_CD;
                this.netEmit?.({ t: "dmg", target: remoteVictim.slot, amount: ZOMDOG_DMG, x: an.x, z: an.z });
              } else if (victimCiv) {
                an.touchCd = ZOMDOG_TOUCH_CD;
                victimCiv.hp = (victimCiv.hp ?? 30) - ZOMDOG_DMG;
                victimCiv.panicT = 3; victimCiv.fearX = an.x; victimCiv.fearZ = an.z;
                sfx.zdog();
                if (victimCiv.hp <= 0) this.killCiv(victimCiv, "zombie");
              }
            }
            // snarl when closing on YOU
            if (an.barkT <= 0 && td < 17 * 17) { an.barkT = range(this.rnd, 2.5, 5.5); sfx.zdog(); }
          } else {
            // scent lost — trot the empty streets
            if ((an.blockT ?? 0) > 2 || an.timer <= 0 || dist2(an.x, an.z, an.tx, an.tz) < 2) {
              an.timer = range(this.rnd, 4, 9);
              const spot = this.grazeSpot(an, false);
              if (spot) { an.tx = spot.x; an.tz = spot.z; }
              if ((an.blockT ?? 0) > 2) an.blockT = 0;
            }
            stepNpc(an, an.tx, an.tz, ZOMDOG_SPEED * 0.45, dt, this.world);
          }
          // 🩸 the jaws find YOU too — the car shell keeps dogs out, the beast-night keeps them off
          if (d2p < 1.5 * 1.5 && (an.touchCd ?? 0) <= 0 && this.detainedT <= 0 && !this.drive && !this.ride
            && !(this.youPossessed && this.phase === "night")) {
            an.touchCd = ZOMDOG_TOUCH_CD;
            this.hp = Math.max(0, this.hp - ZOMDOG_DMG);
            this.hurtT = HURT_FLASH_S;
            this.addShake(0.35); // 💥 MEDIUM — teeth in your leg
            sfx.zdog();
          } else {
            // 🌐 a hound is on a REAL player — their own client bleeds for it
            for (const r of this.remotes) {
              if (!r.alive) continue;
              if (dist2(an.x, an.z, r.x, r.z) < 1.5 * 1.5 && (an.touchCd ?? 0) <= 0) {
                an.touchCd = ZOMDOG_TOUCH_CD;
                this.netEmit?.({ t: "dmg", target: r.slot, amount: ZOMDOG_DMG, x: an.x, z: an.z });
              }
            }
          }
        }
        continue;
      }

      const isDog = an.kind === "dog";
      const wild = WILDLIFE[an.kind];
      const fleeR = wild ? wild.spookR : 6;
      const arrived = dist2(an.x, an.z, an.tx, an.tz) < 2;
      const bs = an.baby ? 0.72 : 1;          // 🍼 babies waddle — everything at 72%
      an.barkT = Math.max(0, (an.barkT ?? 0) - dt); // one shared voice-cooldown
      // 👻 THE SPECTRAL STAG — the deep jungle's night spirit. It sleeps inside
      // the mist by day (the renderer fades it out); after dark it glides
      // between the trees, and if you press too close it VANISHES with a chime.
      // (Checked BEFORE the generic flee — the vanish is its signature move.)
      if (an.kind === "stag") {
        const night = nightFactor(this.clock);
        if (night < 0.35) {
          // sleeping in the spirit realm — no motion, renderer hides it
          an.resting = true; an.vx = 0; an.vz = 0;
          continue;
        }
        if (d2p < 5.5 * 5.5) {
          // too close — it dissolves and re-forms deeper in the jungle
          const spot = freeSpot(this.rnd, this.world, this.M.deepR + 8, this.M.jungleR - 40);
          this.fxQueue.push({ type: "confetti", x: an.x, y: 1.6, z: an.z, hue: 0.48 });
          an.x = spot.x; an.z = spot.z; an.tx = spot.x; an.tz = spot.z;
          an.vx = 0; an.vz = 0; an.resting = false; an.timer = range(this.rnd, 3, 7);
          sfx.chime();
          this.toast("👻 The spectral stag dissolved into mist before your eyes…", "info");
          continue;
        }
        if (an.timer <= 0 || (arrived && !an.resting)) {
          an.resting = false;
          const spot = this.grazeSpot(an, false);
          if (spot) { an.tx = spot.x; an.tz = spot.z; }
          an.timer = range(this.rnd, 6, 14);
        }
        if (!an.resting) stepNpc(an, an.tx, an.tz, WILDLIFE.stag.walk, dt, this.world);
        continue;
      }
      // 🐺🦊 THE FOOD CHAIN — wolves stalk rabbits & deer, foxes ghost after
      // rabbits. Chases run just under the prey's top speed, so every hunt is
      // a close thing decided by corners, luck and the juke. A catch is a puff
      // of fur (no gore) + a fed predator dozing it off; dawn repopulates.
      if ((an.kind === "wolf" && nightFactor(this.clock) <= 0.55) || an.kind === "fox") {
        if (!an.resting) {
          const wolf = an.kind === "wolf";
          let prey: Animal | null = null, pd = (wolf ? 20 : 15) * (wolf ? 20 : 15);
          for (const o of this.animals) {
            if (o === an || o.dead) continue;
            if (wolf ? o.kind !== "rabbit" && o.kind !== "deer" : o.kind !== "rabbit") continue;
            const d2o = dist2(an.x, an.z, o.x, o.z);
            if (d2o < pd) { pd = d2o; prey = o; }
          }
          if (prey) {
            if (dist2(an.x, an.z, prey.x, prey.z) < 1.3 * 1.3) {
              // 🫧 the catch — a puff of fur, then the hunter naps it off
              prey.dead = true;
              this.fxQueue.push({ type: "confetti", x: prey.x, y: 0.7, z: prey.z, hue: 0.12 });
              sfx.snap();
              an.resting = true; an.timer = range(this.rnd, 14, 26);
              an.tx = an.x; an.tz = an.z;
              continue;
            }
            stepNpc(an, prey.x, prey.z, (wild?.flee ?? 6) * 0.97 * bs, dt, this.world);
            continue;
          }
        }
      }
      // 🕷️🐝 INSECT WORLD BITERS — spiders, ants, wasps, bees, mantises,
      // beetles, ladybirds, grasshoppers, centipedes & tarantulas. They hold
      // their ground (never flee), and if YOU stray into their patch they
      // close in and STING. Daylight bites are a nuisance; after dark the
      // whole hive turns meaner (×BUG_NIGHT_MULT damage & speed). The car
      // shell keeps every fang out — same rule the zombies obey.
      const bug = BUGS[an.kind];
      if (bug) {
        an.biteCd = Math.max(0, (an.biteCd ?? 0) - dt);
        an.attackT = Math.max(0, (an.attackT ?? 0) - dt);
        this.bugToastT = Math.max(0, this.bugToastT - dt);
        const mean = nightFactor(this.clock) > 0.5 ? BUG_NIGHT_MULT : 1;
        const shell = this.drive || this.ride || this.detainedT > 0 || this.youPossessed;
        const senseR = bug.sense * (mean > 1 ? 1.25 : 1);
        if (!shell && d2p < senseR * senseR) {
          const stingR = Math.max(1.5, bug.r * (an.kind === "spider" ? 1.4 : 1));
          if (d2p > stingR * stingR) {
            // close in — crawlers scuttle, flyers cruise (the renderer bobs them)
            an.resting = false;
            stepNpc(an, p.x, p.z, (wild ? wild.walk : 1.2) * 2.7 * mean, dt, this.world);
          } else if ((an.biteCd ?? 0) <= 0) {
            // THE STING — hp bites off, a red flash & shake, the lunge plays
            an.biteCd = bug.cd / mean;
            an.attackT = 0.5;
            const dmg = Math.max(1, Math.round(bug.dmg * mean));
            this.hp = Math.max(0, this.hp - dmg);
            this.hurtT = HURT_FLASH_S;
            this.addShake(0.22);
            sfx.snap();
            this.fxQueue.push({ type: "confetti", x: p.x, y: 1.1, z: p.z, hue: 0.02 });
            if (this.hp <= 0) this.die();
            if (this.bugToastT <= 0 || this.bugToastKind !== an.kind) {
              this.bugToastT = BUG_TOAST_CD;
              this.bugToastKind = an.kind;
              const label = BUG_LABEL[an.kind] ?? "bug";
              this.toast(mean > 1 ? `🌙 A zombie-${label} bit you — night bugs bite HARD! −${dmg} hp` : `🐛 The ${label} got you — −${dmg} hp! Stay out of its patch.`, "bad");
            }
          } else {
            // fangs reloading — circle the victim impatiently
            const orbit = this.clock * 2.2 + an.phase;
            stepNpc(an, p.x + Math.cos(orbit) * 1.6, p.z + Math.sin(orbit) * 1.6, (wild ? wild.walk : 1) * 2, dt, this.world);
          }
          continue;
        }
        // nobody in reach — graze the patch like any other critter
        // (falls through to the generic wander/graze cycle below)
      }
      if (!isDog && this.morphKind == null) {
        // 🐺 prey fears the CLOSER of (you, a hunting wolf/fox) — rabbits bolt
        // from the fox ghosting them through the ferns, not just from you
        let feared = d2p < fleeR * fleeR, fearX = p.x, fearZ = p.z, fearD2 = d2p;
        if (an.kind === "rabbit" || an.kind === "deer" || an.kind === "chicken") {
          for (const o of this.animals) {
            if (o === an || o.dead || (o.kind !== "wolf" && o.kind !== "fox")) continue;
            if (o.kind === "fox" && an.kind !== "rabbit") continue;
            const d2o = dist2(an.x, an.z, o.x, o.z);
            const R = fleeR * 1.4;
            if (d2o < R * R && (!feared || d2o < fearD2)) { feared = true; fearD2 = d2o; fearX = o.x; fearZ = o.z; }
          }
        }
        if (feared) {
          an.resting = false; // panic overrides grazing
          const dx = an.x - fearX, dz = an.z - fearZ, d = Math.hypot(dx, dz) || 1;
          const fs = (wild ? wild.flee : 5) * (an.baby ? 0.82 : 1);
          // 🐇 small prey JUKES — a sideways weave makes every chase a story
          let tx = an.x + (dx / d) * 8, tz = an.z + (dz / d) * 8;
          if (an.kind === "rabbit" || an.kind === "chicken" || an.kind === "deer") {
            const sway = Math.sin(this.clock * 5.5 + an.phase * 7) * 2.4;
            tx += (-dz / d) * sway; tz += (dx / d) * sway;
          }
          stepNpc(an, tx, tz, fs, dt, this.world);
          continue;
        }
      }
      // 🐺 wolves — harmless grazers by day, but after dark they remember they
      // are predators: a wolf within earshot stalks YOU through the trees,
      // circling just outside arm's reach and howling to call the pack. And
      // when nobody's near, the pack CULLS the living town — contestants and
      // townsfolk alike get run down in the dark. (Walk close to a hunted soul
      // and the wolf keeps its distance from you — you are the shield.)
      if (an.kind === "wolf" && nightFactor(this.clock) > 0.55 && !this.drive && !this.ride && this.detainedT <= 0) {
        const hunt = d2p < 30 * 30;
        if (hunt && d2p > 7.5 * 7.5) {
          // stalk — close the gap to the circle distance
          stepNpc(an, p.x, p.z, 2.6, dt, this.world);
        } else if (hunt) {
          // too close — back off a step (it keeps its distance… for now)
          const dx = an.x - p.x, dz = an.z - p.z, d = Math.hypot(dx, dz) || 1;
          stepNpc(an, an.x + (dx / d) * 6, an.z + (dz / d) * 6, 2.2, dt, this.world);
        } else {
          // 🌙 you're out of earshot — the pack hunts the town instead
          let mx = 0, mz = 0, md2 = 26 * 26, mCrew = -1, mCiv: Npc | null = null;
          for (let ci = 0; ci < this.crew.length; ci++) {
            const cc = this.crew[ci];
            if (!cc.alive || cc.drop) continue;
            const d = dist2(an.x, an.z, cc.x, cc.z);
            if (d < md2) { md2 = d; mx = cc.x; mz = cc.z; mCrew = ci; mCiv = null; }
          }
          for (const cv of this.civs) {
            if (cv.dead || cv.drop) continue;
            const d = dist2(an.x, an.z, cv.x, cv.z);
            if (d < md2) { md2 = d; mx = cv.x; mz = cv.z; mCrew = -1; mCiv = cv; }
          }
          if (mCrew >= 0 || mCiv) {
            if (md2 > 1.5 * 1.5) {
              // run the prey down — tonight the pack is faster than anything on
              // two legs (just over the crew's 1.7× panic sprint, so hunts land)
              stepNpc(an, mx, mz, CREW_SPEED * 1.78, dt, this.world);
            } else {
              // the catch — the body falls where it stood, the hunter feeds
              if (mCrew >= 0) {
                const cc = this.crew[mCrew];
                // 🌐 the host's wolves do the real culling — guests stalk for show
                if (!(this.mp && !this.mpHost)) {
                  this.killCrew(mCrew, false, -1, true); // quiet — the wolf toast below is the required one
                  const d2p2 = dist2(this.player.x, this.player.z, cc.x, cc.z);
                  if (d2p2 < 30 * 30 && this.botDeathCd <= 0) {
                    this.botDeathCd = 6;
                    this.toast(`🐺 The night pack dragged down ${cc.name}… their 💰 dropped!`, "bad");
                  }
                }
              } else if (mCiv) {
                if (!(this.mp && !this.mpHost)) this.killCiv(mCiv, "beast");
              }
              an.resting = true; an.timer = range(this.rnd, 12, 22);
              an.tx = an.x; an.tz = an.z;
            }
          } else {
            // nobody to hunt — regular graze cycle
            if (an.timer <= 0 || (arrived && !an.resting)) {
              an.resting = !an.resting;
              if (!an.resting) { const spot = this.grazeSpot(an, false); if (spot) { an.tx = spot.x; an.tz = spot.z; } an.timer = range(this.rnd, 5, 11); }
              else { an.tx = an.x; an.tz = an.z; an.timer = range(this.rnd, 2.5, 6); }
            }
            if (!an.resting) stepNpc(an, an.tx, an.tz, WILDLIFE.wolf.walk, dt, this.world);
          }
        }
        // the call — one long howl when it has your scent, quieter pacing otherwise
        if (hunt && an.barkT <= 0 && d2p < 22 * 22) { an.barkT = range(this.rnd, 6, 13); sfx.wolfHowl(); }
        continue;
      }
      // 🐦‍⬛ crows do the night's grim accounting — they gather where bodies fell
      // and mutter among the feathers. Carrion duty keeps the jungle honest.
      if (an.kind === "crow") {
        let cx = 0, cz = 0, cd = 48 * 48, found = false;
        for (const c of this.crew) {
          if (c.alive) continue;
          const d2c = dist2(an.x, an.z, c.deathX, c.deathZ);
          if (d2c < cd) { cd = d2c; cx = c.deathX; cz = c.deathZ; found = true; }
        }
        for (const c of this.civs) {
          if (!c.dead) continue;
          const d2c = dist2(an.x, an.z, c.x, c.z);
          if (d2c < cd) { cd = d2c; cx = c.x; cz = c.z; found = true; }
        }
        if (found) {
          an.resting = false;
          stepNpc(an, cx, cz, (WILDLIFE.crow?.walk ?? 1.3) * 1.6, dt, this.world);
          if (an.barkT <= 0 && cd < 12 * 12) { an.barkT = range(this.rnd, 5, 11); sfx.caw(); }
          continue;
        }
      }
      // 🐻 bears bed down after dark — sneak past quietly… or wake the growl
      if (an.kind === "bear" && nightFactor(this.clock) > 0.6) {
        an.resting = true; an.vx = 0; an.vz = 0;
        if (d2p < 6.5 * 6.5 && an.barkT <= 0) {
          an.barkT = range(this.rnd, 9, 18);
          sfx.growl();
          this.addShake(0.14);
        }
        continue;
      }
      if (isDog) {
        /* 🐕 friendly strays — dogs DON'T fear you: they amble up to say hello,
         * bark a wagging welcome, then wander off to sniff the next corner */
        if (this.detainedT <= 0 && !this.drive && d2p < 13 * 13 && d2p > 2.6 * 2.6) {
          stepNpc(an, p.x, p.z, DOG_SPEED * bs, dt, this.world);
          if (an.barkT <= 0 && d2p < 9 * 9) { an.barkT = range(this.rnd, 3.5, 8); sfx.bark(); }
        } else {
          if (an.timer <= 0 || (arrived && !an.resting)) {
            if (!an.resting) {
              // reached the spot (or ran out of time en route) → sit and sniff a while
              an.resting = true;
              an.tx = an.x; an.tz = an.z;
              an.timer = range(this.rnd, 2, 5);
            } else {
              // rest over → amble to a new street corner
              an.resting = false;
              const spot = this.grazeSpot(an, false);
              if (spot) { an.tx = spot.x; an.tz = spot.z; }
              an.timer = range(this.rnd, 4, 11);
            }
          }
          if (!an.resting) {
            stepNpc(an, an.tx, an.tz, DOG_SPEED * 0.62 * bs, dt, this.world);
          }
        }
        continue;
      }
      // the farm & jungle wildlife — graze/rest cycle, with voices
      // 🐄 the world talks when you walk past — every species greets in its own tongue
      if (!isDog && an.barkT <= 0 && d2p < 11 * 11 && !this.drive && this.detainedT <= 0) {
        an.barkT = range(this.rnd, 8, 18);
        if (an.kind === "cow") sfx.moo();
        else if (an.kind === "chicken") sfx.cluck();
        else if (an.kind === "frog") sfx.snap(); // 🐸 a little croak-click when you pass
        else if (an.kind === "horse") sfx.bonk(); // 🐎 a soft snort-visual… the hoof stamp
        else if (an.kind === "deer") sfx.bleat();
        else if (an.kind === "owl" && nightFactor(this.clock) > 0.45) sfx.owl();
        else if (an.kind === "crow") sfx.caw();
        else an.barkT = range(this.rnd, 4, 9); // non-voiced kinds retry sooner
      }
      if (an.timer <= 0 || (arrived && !an.resting)) {
        if (!an.resting) {
          // reached the spot (or ran out of time en route) → stop and graze a while
          an.resting = true;
          an.tx = an.x; an.tz = an.z;
          an.timer = range(this.rnd, 2.5, 6.5);
        } else {
          // rest over → amble to a nearby patch of grass
          an.resting = false;
          const farm = an.kind === "cow" || an.kind === "chicken" || an.kind === "pig" || an.kind === "sheep" || an.kind === "goat" || an.kind === "duck" || an.kind === "horse";
          let spot: { x: number; z: number } | null = null;
          // 🐄 herd cohesion — company is comfy: half the time an animal grazes
          // NEAR a same-kind herd-mate instead of a random patch, so flocks,
          // troops & harems form and drift around the map together
          if (this.rnd() < 0.5) {
            let mate: Animal | null = null, md = 40 * 40;
            for (const o of this.animals) {
              if (o === an || o.dead || o.kind !== an.kind) continue;
              const d2o = dist2(an.x, an.z, o.x, o.z);
              if (d2o < md) { md = d2o; mate = o; }
            }
            if (mate && md > 3 * 3) {
              const ha = this.rnd() * Math.PI * 2, hd = 2.5 + this.rnd() * 3;
              const chk = { x: mate.x + Math.cos(ha) * hd, z: mate.z + Math.sin(ha) * hd };
              resolve(chk, 0.6, this.world);
              spot = chk;
            }
          }
          if (!spot) spot = this.grazeSpot(an, farm);
          if (spot) { an.tx = spot.x; an.tz = spot.z; }
          an.timer = range(this.rnd, 5, 12);
        }
      }
      if (!an.resting) {
        stepNpc(an, an.tx, an.tz, (wild ? wild.walk : 1.8) * bs, dt, this.world);
      }
    }

    // 🩸 7Nights: at 0 hp the dark takes you — no dizzy respawn, the story ends
    if (this.hp <= 0 && this.detainedT <= 0) this.die();

    // 👀 free cam: drift the camera to a new living soul every so often
    // (no periodic hop: you keep watching the same soul until you switch or they fall)

    /* --- HUD snapshot --- */
    this.hudT += dt;
    if (this.hudT > 0.1) { this.hudT = 0; this.hud = this.buildHud(); }
    // 🌐 net glue: publish our survivor stream, sync the story clock, tick scores
    if (this.netTick) this.netTick(dt);
  }

  private buildHud(): HudData {
    const p = this.player;
    const squad = policeOutfitOf(this.look.outfit); // the officer's hero-page outfit
    let prompt = "";
    if (this.side === "police") {
      // officer guidance — nudge the player toward the next arrest
      if (!this.won && !this.lost) {
        for (const c of this.civs) {
          if (!c.runner || c.protest) continue;
          if (c.mode !== "wander" && c.mode !== "flee") continue;
          if (dist2(p.x, p.z, c.x, c.z) < 6 * 6) { prompt = c.voteId ? "Bust the carrier — walk into them!" : "Chase them down — walk into the runner to bust!"; break; }
        }
      }
    } else {
      for (const c of this.civs)
        if (c.mode === "detained" && dist2(p.x, p.z, c.x, c.z) < RESCUE_RADIUS * RESCUE_RADIUS) { prompt = `Press E to rescue ${c.name}!`; break; }
    }
    /* --- 7Nights story prompts --- */
    // ✈️ THE DROP — the deployment verb outranks every ground prompt
    if (this.deploy) {
      prompt = this.deploy.phase === "ship"
        ? "SPACE — jump and pick your drop! (auto-drop at the end of the route)"
        : this.deploy.phase === "fall" ? "FREEFALL: WASD steers, SPACE opens the chute (auto when low)" : "PARACHUTE: steer with WASD and land";
    }
    if (!prompt && !this.deploy && !this.drive && !this.ride) {
      if (this.phase === "day" || this.phase === "dawn") {
        const c = this.nearestCrewAlive(ACCUSE_RADIUS);
        if (c) prompt = `Press R to ACCUSE ${c.name} — are they the possessed one?`;
      }
      if (!prompt) {
        const d = this.nearestDeadCrew(3.2);
        if (d && !d.inspected) prompt = `Press E to inspect ${d.name}'s body & collect their loot…`;
      }
      if (!prompt && this.phase !== "night" && this.tools.some((s) => s.kind === "builder")) {
        prompt = this.res.wood >= BARRICADE_COST.wood
          ? "B — build barricade · V — build campfire"
          : "Chop trees with the 🪓 to earn wood for building (B)";
      }
    }
    // 🚗 car prompts — driving clears everything (the speedo chip shows controls);
    // on foot, a parked car nearby hints how driving works (lowest priority).
    // 🌐 a car someone else is driving? The PASSENGER seat is open — no license
    // needed to ride along, it's a multiplayer game!
    if (this.drive || this.ride) {
      prompt = "";
    } else {
      const nc = this.nearestCar(CAR_ENTER_R);
      if (nc >= 0 && !prompt) {
        const hc = this.world.cars[nc];
        if (hc && hc.t === HEARSE_TYPE && !this.hearseUnlocked) {
          prompt = this.hearseGuards.some((g) => !g.dead)
            ? "Slay the guardians to claim the PHANTOM HEARSE! (F to fight)"
            : "Press E to challenge the PHANTOM HEARSE — its guardians will rise!";
        } else {
          prompt = this.isCarDriven(nc)
            ? "Press E to ride shotgun — hop in with the driver!"
            : this.hasLicense ? "Press E to hop in and drive!" : "Find a glowing 🪪 license card to unlock cars!";
        }
      }
    }
    let policeNear = false;
    if (this.side === "protester") {
      for (const cop of this.cops) if (cop.mode === "chase" && dist2(cop.x, cop.z, p.x, p.z) < 30 * 30) { policeNear = true; break; }
    }
    return {
      hp: Math.round(this.hp), stamina: Math.round(this.stamina), stars: this.stars,
      carried: this.carriedVotes.length, delivered: this.delivered, total: TOTAL_VOTES,
      points: this.points, rescues: this.rescues, support: this.rescues,
      zone: this.zone, clock: this.clock, night: nightFactor(this.clock),
      detained: this.detainedT > 0, detainLeft: Math.max(0, this.detainedT),
      arrest: this.arrest,
      station: this.arrestStation >= 0 ? this.stations[this.arrestStation].name : "",
      prompt, policeNear,
      civilians: this.civs.length, police: this.cops.length,
      won: this.won, elapsed: this.elapsed,
      side: this.side, busted: this.caughtCount, runnerDelivered: this.runnerDelivered, lost: this.lost,
      outfitLabel: this.side === "police" ? `${squad.emoji} ${squad.label}` : "",
      hasLicense: this.hasLicense, driving: !!this.drive, speed: this.drive ? Math.abs(this.drive.v) : 0,
      riding: !!this.ride,
      inv: this.inv.map((s) => ({ def: s.def, count: s.count })),
      hurt: this.hurtT > 0, sprinting: p.sprinting, exhausted: this.stamina <= 0.5,
      px: Math.round(this.player.x), pz: Math.round(this.player.z),
      gain: this.lastGain,
      power: this.activePower
        ? (() => {
            const d = POWERS.find((pd) => pd.kind === this.activePower)!;
            return { kind: d.kind, name: d.name, emoji: d.emoji, color: d.color, left: Math.max(0, this.powerT), max: this.powerMax, tip: d.tip };
          })()
        : null,
      pockets: this.powerPockets.map((def) => ({
        def, name: POWERS[def].name, emoji: POWERS[def].emoji, color: POWERS[def].color, tip: POWERS[def].tip,
      })),
      money: this.money,
      morphKind: this.morphKind,
      blinkReady: this.blinkCd <= 0,
      /* --- 7 Nights --- */
      nightNo: this.nightNo,
      phase: this.phase,
      phaseLeft: Math.max(0, this.phaseT),
      /* --- 🧱 THE WALL --- */
      zoneLevel: this.zoneLevel,
      zoneR: this.zoneRadius(),
      zoneClosing: this.zoneShrinking(),
      outsideWall: this.outsideWall,
      /* --- 🌅 pre-dawn warning --- */
      dawnLeft: this.dawnLeft,
      dawnOutside: this.dawnOutside,
      dawnR: this.dawnWallRadius(),
      ...this.zoneGuide(),
      wood: this.res.wood,
      rock: this.res.rock,
      tools: this.tools.map((s) => ({ kind: s.kind, count: s.count })),
      held: this.held,
      youPossessed: this.youPossessed,
      youFed: this.youFed,
      lifePct: this.lifePct,
      beastCount: this.zombies.filter((z) => !z.dead).length, // contest: how many risen hunters roam
      kills: this.kills,
      crewAlive: this.crew.filter((c) => c.alive).length,
      aliveTotal: PLAYERS_TOTAL,
      remotesAlive: this.remotes.filter((r) => r.alive).length,
      crew: this.crew.map((c) => ({ name: c.name, color: c.color, alive: c.alive, mode: c.mode })),
      attackReady: this.attackCd <= 0,
      clue: this.lastClue,
      spec: { on: this.spectating, name: this.specName, place: this.lost ? this.deathPlace : undefined },
      /* --- 🌐 multiplayer --- */
      mp: this.mp,
      mpCode: this.mpCode,
      mpHost: this.mpHost,
      mpPing: this.mpPing,
      /* --- ✈️ THE DROP --- */
      deploy: this.deploy
        ? {
            phase: this.deploy.phase,
            alt: Math.max(0, this.player.y),
            // 🧍 roof-aware — the altimeter counts down to the ROOF when you are
            // dropping onto one, not to the street hidden underneath it
            ground: Math.max(this.M.terrain(this.player.x, this.player.z), standTopAt(this.world, this.player.x, this.player.z, this.player.y, 0.02)),
            route: Math.min(1, this.shipU / this.shipPathLen()),
            autoDropT: this.autoDropSeconds(),
          }
        : null,
      deployPath: this.deployPath && this.deploy
        ? [this.deployPath.x0, this.deployPath.z0, this.deployPath.x1, this.deployPath.z1]
        : null,
      netPlayers: (() => {
        // 🧹 one row per seat — a ghost roster race (rejoin/reseat) can echo the
        // same slot twice; dedupe by slot so the scoreboard never renders
        // duplicate React keys (self's own seat always wins its row)
        const rows = new Map<number, { slot: number; name: string; points: number; kills: number; money: number; hp: number; alive: boolean; beast: boolean; drive: boolean; ride: boolean; self: boolean }>();
        if (this.mp) {
          rows.set(this.mpSlot, {
            slot: this.mpSlot, name: this.playerName + (this.youPossessed && this.phase === "night" ? " 🐾" : ""),
            points: this.points, kills: this.kills, money: this.money,
            hp: Math.round(this.hp), alive: !this.lost, beast: this.youPossessed && this.phase === "night",
            drive: !!this.drive, ride: !!this.ride, self: true,
          });
        }
        for (const r of this.remotes) {
          if (rows.has(r.slot)) continue; // ghost echo of a re-seated soul — skip
          rows.set(r.slot, {
            slot: r.slot, name: r.name + (r.beast ? " 🐾" : ""),
            points: r.points, kills: r.kills, money: r.money,
            hp: Math.round(r.hp), alive: r.alive, beast: r.beast, drive: r.drive, ride: !!r.ride, self: false,
          });
        }
        return [...rows.values()].sort((a, b) => b.points - a.points);
      })(),
    };
  }

  getHud(): HudData { return this.hud; }

  /* ================= 🌐 multiplayer API (driven by lib/game/net/engineNet.ts) ================= */

  /** Any REAL teammate still breathing? (blocks solo-win / all-beast wins) */
  mpOthersAlive(): boolean {
    return this.mp && this.remotes.some((r) => r.alive);
  }

  /** Apply the host's possession roster: which crew bots turn + which REAL
   *  players are beasts. Also seeds lastPossessed so accusations stay fair. */
  applyRoster(possessed: number[], beastSlots: number[]) {
    if (this.mpHost) return; // the host already knows
    this.possessed = [...possessed];
    this.lastPossessed = [...possessed];
    this.mpBeastSlots = [...beastSlots];
    this.youPossessed = beastSlots.includes(this.mpSlot);
    for (const r of this.remotes) r.beast = beastSlots.includes(r.slot);
    // 🏷️ tag WHO turns tonight — guests skipped the local dusk pick, so this
    // event is the only place their flags get set (dawn crumbles downstream)
    for (let i = 0; i < this.crew.length; i++) {
      const on = this.possessed.includes(i);
      this.crew[i].zombieTonight = on;
      if (!on) this.crew[i].fed = 0;
    }
    if (this.phase === "night") {
      // roster arrived after our local beginNight — transform right now
      for (const idx of this.possessed) {
        const c = this.crew[idx];
        if (c && c.alive) { c.mode = "possessed"; c.hp = HUNTER_HP; }
      }
      if (this.youPossessed) this.held = -1;
    }
    // 🧟 rebuild the night's horde from the SHARED roster — the guest's own
    // (void) dusk pick produced nothing, and a mid-night joiner had no dusk at
    // all. Array order matches the host's beginNight, so the AI stream's
    // indices mean the same beast on every client. (Dusk rosters wait — the
    // pack rises at NIGHT only, or shells would shambling around at sunset.)
    if (this.phase === "night" || this.zombies.length > 0) this.reconcileZombies();
  }

  /** 🧱 Apply the HOST's wall level — the shared safe zone is host-authoritative.
   *  Fired by the reliable `zone` event the instant the host's dawn shrink fires,
   *  and re-armed by the `zone` field riding every 2 Hz phase packet (missed
   *  events, packet loss, mid-match joiners). Never un-shrinks: an equal or
   *  lower level is a stale echo from before our own snap and is ignored. */
  applyNetZone(level: number, nightNo: number) {
    if (!this.mp || this.mpHost) return; // the host IS the truth
    const lv = Math.max(0, Math.min(level, this.zoneLast()));
    if (lv <= this.zoneLevel) return;
    const prev = this.zoneLevel;
    this.zoneFromC = { ...this.zoneCircle() }; // the sweep starts from wherever OUR wall is right now
    this.zoneLevel = lv;
    this.zcAt = -1;
    this.zoneShrinkAt = this.elapsed;
    this.zoneGraceT = ZONE_GRACE_S; // fresh grace — nobody melts the instant the word lands
    this.zoneToastCd = 0;
    const R = this.zoneTargetRadius();
    sfx.howl();
    sfx.wallMove();
    this.toast(prev === 0
      ? `🧱 THE ZONE IS UP — the safe ground is the WHITE circle (${R}u wide). Outside it, your life DRAINS away!`
      : `🧱 THE ZONE IS CLOSING — the safe ground is now the WHITE circle (${R}u wide). Outside it, your life DRAINS away!`, "bad");
    this.trace(`🧱 net wall: level ${prev} → ${lv} (${R}u) from the host @ night ${nightNo} — shared zone snapped`);
  }
  /** 🧟 rebuild this.zombies from the shared possessed roster — the SAME order
   *  the host's beginNight used (possessed order, alive-filtered), so stream
   *  indices match. Existing bodies (hp/dead/pose) survive when the owner crew
   *  still anchors them; fresh shells rise where their crew stands. Idempotent:
   *  the 2 Hz night piggyback calls this constantly and it must NOT churn the
   *  rig pool when the pack hasn't actually changed. */
  private reconcileZombies() {
    if (!this.mp || this.mpHost) return;
    const next: Zombie[] = [];
    for (const idx of this.possessed) {
      const c = this.crew[idx];
      if (!c || !c.alive) continue;
      const prev = this.zombies.find((z) => z.owner === c.id);
      if (prev) { next.push(prev); continue; }
      next.push({ id: this.nid(), owner: c.id, x: c.x, z: c.z, vx: 0, vz: 0, face: c.face, phase: Math.random() * 6, touchCd: 0, hp: ZOMBIE_HP, dead: false, hoard: 0, chkT: 0, chkX: 0, chkZ: 0, sideT: 0, sideDx: 0, sideDz: 0 });
    }
    // same owner sequence → the pack is identical (same objects found) — no-op
    const oldOwners = this.zombies.map((z) => z.owner).join(",");
    const newOwners = next.map((z) => z.owner).join(",");
    if (oldOwners === newOwners) { this.zombies = next; return; }
    this.zombies = next;
    this.zRev++; // renderer rebuilds rigs
  }

  /** A teammate's client reported a crew death (or accusation) — mirror it here.
   *  Their world already dropped the purse; the event carries an identical one. */
  netCrewDeath(idx: number, clue: string, slain: boolean, loot?: { x: number; z: number; amt: number; label: string }) {
    const c = this.crew[idx];
    if (!c || !c.alive) return;
    c.alive = false;
    c.hp = 0;
    c.mode = "dead";
    c.deathX = c.x; c.deathZ = c.z;
    c.deathT = 0; // ⏱️ the fall animation starts here too
    c.clue = clue;
    c.inspected = false;
    if (loot) this.loot.push({ id: this.nid(), x: loot.x, z: loot.z, amt: Math.round(loot.amt), label: loot.label, bob: Math.random() * 6 });
    this.fxQueue.push({ type: "confetti", x: c.x, y: 1.2, z: c.z, hue: 0.98, kind: "blood" });
    sfx.scream();
    const left = this.possessed.filter((i) => this.crew[i].alive).length;
    const aliveN = this.crew.filter((x) => x.alive).length;
    this.maybeMilestone(aliveN); // 📉 the herd count always gets through
    if (slain) this.toast(left > 0 ? `🗡️ A beast is DOWN — that was ${c.name}! (${left} still prowl…)` : `🗡️ The last beast is DOWN! That was ${c.name}…`, "good");
    else {
      const d2p = dist2(this.player.x, this.player.z, c.x, c.z);
      if (d2p < 30 * 30 && this.botDeathCd <= 0) {
        this.botDeathCd = 6;
        this.toast(`💀 ${c.name} was slain by the beast! (${aliveN} strangers left)`, "bad");
      }
    }
    if (this.crew.every((x) => !x.alive) && !this.mpOthersAlive()) {
      if (this.youPossessed && (this.phase === "night" || this.phase === "dusk")) this.winGame("beast");
      else if (!this.youPossessed) this.winGame("solo");
    }
  }

  /** A teammate's beast clawed near (x,z) — if WE are within reach, we bleed. */
  netClawHit(x: number, z: number) {
    if (!this.running || this.lost || this.won) return;
    if (this.detainedT > 0 || this.drive || this.invulnT > 0) return;
    if (this.youPossessed && this.phase === "night") return; // beasts don't claw beasts
    const d2 = dist2(this.player.x, this.player.z, x, z);
    if (d2 > 2.4 * 2.4) return;
    this.hp = Math.max(0, this.hp - CLAW_DMG);
    this.hurtT = HURT_FLASH_S;
    this.fxQueue.push({ type: "confetti", x: this.player.x, y: 1.2, z: this.player.z, hue: 0.98, kind: "blood", power: 0.9 });
    this.addShake(0.5); // 💥 MEDIUM-LARGE — a beast just tore into you
    const dx = this.player.x - x, dz = this.player.z - z, dl = Math.hypot(dx, dz) || 1;
    this.player.vx = (dx / dl) * 10; this.player.vz = (dz / dl) * 10; this.player.vy = 4.5;
    sfx.scream();
    this.toast("🩸 A BEAST TORE INTO YOU! RUN!", "bad");
  }

  /** Wire damage addressed to US — beast mauls from the host's mirrored pack,
   *  AND 🥊 rival punches (PvP): the blow carries the attacker's position so we
   *  knock back the right way, and a fist that would END us floors us instead
   *  (mercy knockdown — fights have rounds; the SECOND one can finish it).
   *  `fromSlot` rides along so our KO can credit the killer's scoreboard. */
  netTakeDmg(amount: number, fromX?: number, fromZ?: number, pvp = false, fromName?: string, fromSlot?: number) {
    if (this.deploy) return; // ✈️ a skydiver is untouchable — the wire agrees
    if (!this.running || this.lost || this.won) return;
    if (this.detainedT > 0 || this.drive) return;
    if (this.invulnT > 0) {
      // 🥊 a rival's blow through the spawn grace must NEVER be silent — silence
      // here is exactly what reads as "players can't hit each other". Beasts &
      // cops keep the quiet shield; punches announce the bounce.
      if (pvp) this.toast(`🛡️ ${fromName ?? "A rival"}'s punch bounced off your spawn shield!`, "info");
      return;
    }
    const dx = fromX !== undefined ? this.player.x - fromX : 0;
    const dz = fromZ !== undefined ? this.player.z - fromZ : 0;
    const dl = Math.hypot(dx, dz) || 1;
    const nx = dx / dl, nz = dz / dl;
    // 🥊 MERCY KNOCKDOWN — the first PvP blow that would take us out FLOORS us:
    // lie there, get up protected, then run or swing back
    if (pvp && this.hp - amount <= 0 && this.pvpDowns < 1) {
      this.pvpDowns++;
      this.knockPlayerDown(nx * 9, nz * 9, amount);
      this.toast(`🥊 ${fromName ?? "A rival"} FLOORED you! Get up and get even — or get gone.`, "bad");
      return;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.hurtT = HURT_FLASH_S;
    this.fxQueue.push({ type: "confetti", x: this.player.x, y: 1.2, z: this.player.z, hue: 0.98, kind: "blood", power: Math.min(1, 0.3 + amount / 40) }); // 🩸 the wound shows on the victim's own screen too
    if (pvp) {
      this.player.vx += nx * 6.5; this.player.vz += nz * 6.5; // shove — duels keep their distance
      this.addShake(0.32);
      sfx.stab();
      this.toast(`🥊 ${fromName ?? "A rival"} hit you — swing back (F) or bolt!`, "bad");
      // hp ≤ 0 → the blow ENDED the run — die NOW (the async wire blow lands
      // between frames; waiting for the tick's check let the heal surge raise
      // hp off zero first — the heal-dodge race)
      if (this.hp <= 0) {
        // 🥊 announce the KO so the killer's HUD scores it like a bot kill
        if (fromSlot !== undefined && fromSlot >= 0) {
          this.netEmit?.({ t: "pvpkill", from: this.playerName, toSlot: fromSlot });
        }
        this.die();
      }
      return;
    }
    this.addShake(0.45); // 💥 MEDIUM
    if (dl > 0.5 && dx === dx) {
      this.player.vx = nx * 9; this.player.vz = nz * 9; // the beast's lunge shoves too
    }
    sfx.scream();
    this.toast("🩸 A BEAST TORE INTO YOU! RUN!", "bad");
    if (this.hp <= 0) this.die(); // the mirrored pack's verdict is final — die now
  }

  /** 🥊 our blow knocked a REAL rival OUT for good — score it exactly like a
   *  bot kill: points, the kill counter, the finisher spin & the shout. */
  netPvpKill(victimName: string) {
    if (!this.running || this.lost || this.won) return;
    this.kills++;
    this.points += POINTS_KILL_PLAYER;
    this.finisherT = FINISHER_S; // ⚔️ the spin-slash finisher plays
    this.addShake(0.42); // 💥 MEDIUM — a rival fell
    sfx.scream();
    this.toast(`⚔️ You knocked out ${victimName}! +${POINTS_KILL_PLAYER}`, "good");
    botBrain.record("kill"); // 🧠 the bots study your ruthlessness too
  }

  /** A teammate built something — grow the same wall in our world. */
  netBuild(kind: "barricade" | "campfire", x: number, z: number, rot: number) {
    if (this.builds.some((b) => dist2(b.x, b.z, x, z) < 1.2 * 1.2)) return;
    const ci = addDynamicCircle(this.world, { x, z, r: kind === "barricade" ? 1.15 : 0.6 });
    this.builds.push({ id: this.nid(), kind, x, z, rot, hp: kind === "barricade" ? BARRICADE_HP : 999, ci });
    sfx.build();
  }

  /** A teammate picked something up — vanish it from our world too (best effort). */
  netPickup(kind: "item" | "loot" | "tool" | "power" | "vote", id: number, x?: number, z?: number) {
    if (kind === "item") {
      const it = this.items.find((i) => i.id === id);
      if (it && it.active) { it.active = false; it.respawn = ITEM_RESPAWN_S; }
    } else if (kind === "vote") {
      const v = this.votes.find((i) => i.id === id);
      if (v && v.state === "world") { v.state = "delivered"; v.respawnT = CASH_RESPAWN_S; }
    } else if (kind === "tool") {
      const te = this.toolEnts.find((i) => i.id === id);
      if (te && te.active) { te.active = false; te.respawn = 45; }
    } else if (kind === "power") {
      const pw = this.powers.find((i) => i.id === id);
      if (pw && pw.active) { pw.active = false; pw.respawn = POWER_RESPAWN_S; }
    } else if (kind === "loot" && x !== undefined && z !== undefined) {
      // loot ids differ per world — match by position
      let best = -1, bd = 3 * 3;
      for (let i = 0; i < this.loot.length; i++) {
        const d = dist2(this.loot[i].x, this.loot[i].z, x, z);
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0) this.loot.splice(best, 1);
    }
  }

  /** Sync the remote roster from the lobby (adds joiners, removes leavers).
   *  👤 every look is normalized over the full default appearance — a peer
   *  (or an older build) can send a partial/legacy look, and one undefined
   *  color field used to detonate buildCharacter → white screen for everyone
   *  rendering the roster. */
  syncRemotes(players: { sid: string; slot: number; name: string; look: Appearance | null }[], mySid: string) {
    for (const p of players) {
      if (p.sid === mySid || p.slot === this.mpSlot) continue;
      let r = this.remotes.find((x) => x.slot === p.slot);
      if (!r) {
        r = {
          slot: p.slot, name: p.name, look: normalizeAppearance(p.look),
          // 🎲 a joiner materialises at THEIR seat's drop spot (deterministic per
          // slot — the same answer on every client), never stacked at the map centre
          x: 0, z: 0, y: 0, vx: 0, vz: 0, face: 0,
          hp: 100, alive: true, beast: false, drive: false, sprint: false, air: false,
          attackT: 0, points: 0, kills: 0, money: 0, lastSeen: 0,
        };
        const spot = this.spawnSpotFor(p.slot);
        r.x = spot.x; r.z = spot.z;
        this.remotes.push(r);
        this.trace(`🌐 remote slot ${p.slot} (${p.name}) joined — avatar parked at their drop (${spot.x.toFixed(0)},${spot.z.toFixed(0)}) until their client streams in`);
        this.toast(`🌐 ${p.name} joined the 7 nights!`, "good");
      } else {
        r.name = p.name;
        if (p.look) r.look = normalizeAppearance(p.look);
      }
    }
    // drop souls that left the room
    const slots = new Set(players.map((p) => p.slot));
    for (let i = this.remotes.length - 1; i >= 0; i--) {
      if (!slots.has(this.remotes[i].slot)) {
        this.toast(`🌐 ${this.remotes[i].name} left the town…`, "info");
        this.remotes.splice(i, 1);
      }
    }
    // 🌐 100-seat contest: every real soul except the session's native seat
    // (slot 0 = the host's own chair) takes over one bot's chair. The seat
    // list is the FULL session slot list — mine + every remote — so every
    // client, host or guest, frees the exact SAME chairs.
    this.applyBotReplacement([this.mpSlot, ...this.remotes.map((r) => r.slot)].filter((s) => s !== 0));
  }

  /* --- 🌐 100-seat contest: free one bot's chair per real player ---
   * Total contestants stays 100: 99 bots + you → 99 - (N-1) bots + N souls.
   * The seat choice is a pure function of the (sorted) slot list, so every
   * client — same seed, same roster order — frees the SAME chairs. */
  private replacedKey = "";
  private applyBotReplacement(slots: number[]) {
    if (!this.mp) return;
    const want = [...new Set(slots)].sort((a, b) => a - b).join(",");
    if (want === this.replacedKey) return;
    this.replacedKey = want;
    const taken = new Set<number>();
    for (const slot of want ? want.split(",").map(Number) : []) {
      let i = ((slot * 7919 + 13) % this.crew.length + this.crew.length) % this.crew.length;
      while (taken.has(i)) i = (i + 1) % this.crew.length;
      taken.add(i);
      const c = this.crew[i];
      if (!c || c.replaced) continue;
      c.replaced = true;          // their soul now walks as a REAL player
      c.alive = false;            // not a bot anymore — hunts/prey/accuse skip them
      c.hp = 0;
      c.mode = "dead";
      c.deathX = c.x; c.deathZ = c.z;
      c.inspected = true;         // no body to inspect — the seat was taken
      this.possessed = this.possessed.filter((pi) => pi !== i); // a real soul is never a bot-beast
      if (this.lastPossessed) this.lastPossessed = this.lastPossessed.filter((pi) => pi !== i);
    }
  }

  /** camera target helpers */
  camTarget(): { x: number; y: number; z: number } {
    const p = this.player;
    return { x: p.x, y: p.y + 1.7, z: p.z };
  }
}

export const WALL_R = LOBBY_MAP.wallR;
export const DAY_LEN = DAY_SECONDS;
