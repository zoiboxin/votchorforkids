"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { WORLD } from "./WorldView";
import { GameEngine } from "@/lib/game/engine";
import { terrainHeight } from "@/lib/game/worldgen";
import { generateSeasonWorld } from "@/lib/game/seasonWorld";
import { useGame } from "./store";
import { sfx, startMusic, stopMusic, stopDrone } from "@/lib/game/audio";
import { useGameInput, requestGameLock } from "./Scene";
import { net, sessionSeed } from "@/lib/game/net/client";
import { MASTER_MATCH_SEED } from "@/lib/game/constants";
import { attachNet, type NetHandle } from "@/lib/game/net/engineNet";
import { enterMatchLobby, leaveMatchmaking, syncMpRoster } from "@/lib/game/net/matchlobby";
import type { Appearance } from "@/lib/game/constants";
import { gearSummary, ownedGear } from "@/lib/game/shop";
import { Hud } from "./Hud";
import { Creator } from "./Creator";
import { Landing } from "./Landing";
import { Profile } from "./Profile";
import { ShopPage } from "./ShopPage";
import { BattlePassPage } from "./BattlePassPage";
import { ChallengesPage } from "./ChallengesPage";
import { CareerPage } from "./CareerPage";
import { NewsPage } from "./NewsPage";
import { SeasonPage } from "./SeasonPage";
import { SuggestedPage } from "./SuggestedPage";
import { DailyPage } from "./DailyPage";
import { LockerRoom } from "./LockerRoom";
import { VictoryModal } from "./VictoryModal";
import { Multiplayer } from "./Multiplayer";
import { MatchLobby } from "./MatchLobby";
import { BootScreen } from "./BootScreen";
import { CookieBar } from "./Landing";

const Scene = dynamic(() => import("./Scene").then((m) => m.Scene), {
  ssr: false,
  loading: () => <BootScreen variant="scene" />,
});

/** 🏁 once the run is over, an idle paused player gets this long at the pause
 *  menu before the finished night walks them back to the main screen — the
 *  town kept living while they were away, so nothing is left to wait for. */
const END_IDLE_GRACE_MS = 20_000;
/** 🏙️ how long a solo player roams the town island before the dropship lifts
 *  for the season arena — the HUD chip counts it down (LAUNCH NOW skips it). */
const LOBBY_ROAM_MS = 45_000;

export function GameRoot() {
  const screen = useGame((s) => s.screen);
  const look = useGame((s) => s.look);
  const setScreen = useGame((s) => s.setScreen);
  const pushToast = useGame((s) => s.pushToast);
  const [engine, setEngine] = useState<GameEngine | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const netRef = useRef<NetHandle | null>(null);
  const [runId, setRunId] = useState(0);
  /** true while this run is a networked co-op session */
  const mpRef = useRef(false);
  /** 🏙 claims a relay seat for the lobby roam (set below, called by boot) */
  const joinRoamLobbyRef = useRef<(() => void) | null>(null);

  /** 🎒 the LOCKER promise — only EQUIPPED purchases ride into the match.
   *  The Locker Room page is the single place that decides this list; every
   *  boot / restart-together re-reads it so loadout changes apply next match. */
  const lockerOwned = useCallback(() => {
    const s = useGame.getState();
    return s.loadout.filter((id) => s.owned.includes(id));
  }, []);
  /** 💾 the end-of-run record saves exactly once per run (death no longer pops a modal) */
  const endSavedRef = useRef(false);
  /** 🏁 when the run ended while the player sits at the pause menu — ms tick when
   *  the countdown started (0 = idle timer not running). Drives endKickAt. */
  const endIdleRef = useRef(0);
  /** 📝 the leaderboard POST happens once per run: the VictoryModal owns it when
   *  the recap opens; backToMenu covers runs whose recap never opened. */
  const recapPostedRef = useRef(false);

  /** clear the 🏁 auto-return countdown (fresh run / rewind / leaving play) */
  const clearEndKick = useCallback(() => {
    endIdleRef.current = 0;
    if (useGame.getState().endKickAt !== 0) useGame.getState().setEndKickAt(0);
  }, []);

  /** 👑 the host restarted the week — everyone rewinds to day 1 together
   *  (shared by the multiplayer path AND the auto-hosted solo session) */
  const makeOnReset = useCallback(() => () => {
    useGame.getState().pushToast("👑 The host restarted the 7 nights — back to DAY 1!", "info");
    endSavedRef.current = false; // 💾 the fresh week saves its own end
    recapPostedRef.current = false; // 📝 the fresh week posts its own score
    clearEndKick();
    if (engineRef.current) {
      // 🎒 locker gear rides every restart too — the EQUIPPED items spawn
      const gear = ownedGear(lockerOwned());
      engineRef.current.reset(useGame.getState().look, gear);
      const gs = gearSummary(gear);
      if (gs) useGame.getState().pushToast(`🎒 Locker gear — ${gs}`, "good");
      netRef.current?.resync(); // 🌐 fresh crew — re-free the real-soul chairs
      useGame.getState().setVictoryOpen(false);
    }
  }, [clearEndKick]);

  const startGame = useCallback((mode: "match" | "lobby" = "match") => {
    useGame.getState().setScreen("connecting");
    useGame.getState().setPaused(false);
    useGame.getState().setPauseReport(false);
    useGame.getState().setVictoryOpen(false);
    useGame.getState().setShowHelp(mode !== "lobby"); // goal card re-shows every round, auto-hides after 12 s
    useGame.getState().setWheelOpen(false); // never carry a stale 🎒 tool wheel into a fresh run
    endSavedRef.current = false; // 💾 fresh run → its end gets saved again
    recapPostedRef.current = false; // 📝 fresh run → its own leaderboard POST
    clearEndKick();
    sfx.click();
    startMusic();
    // 🗓️ the lobby roam arms its countdown; a match clears it
    if (mode === "lobby") {
      useGame.getState().setLobbyRoam(true);
      // ⏱ the clock is armed in boot() once the island is actually on screen —
      // a slow first load used to eat most of the 45 s before you could move
      useGame.getState().setMatchStartsAt(0);
    } else {
      useGame.getState().setLobbyRoam(false);
      useGame.getState().setMatchStartsAt(0);
    }
    setTimeout(() => {
      // read the look FRESH from the store — the join screen applies the final
      // look right before calling this, so a closure-captured look would lag a beat
      const freshLook = useGame.getState().look;

      /** 🌐 ONE boot path for every seat state — engine + (optional) net glue.
       *  The seat is claimed BEFORE the world boots so the gameplay seed and
       *  the drop slot are known at construction. 🌐 THE MASTER MATCH SEED:
       *  EVERY match — solo or relayed — grows from the same seed (the relay
       *  echoes it in MatchSessionState), so a solo player sees exactly what a
       *  2+ player room sees: same bots, same loot, same flight line, same town. */
      const boot = () => {
        const mpSeat = mpRef.current && net.code && net.slot >= 0;
        const seed = mpSeat ? sessionSeed(net.code) : MASTER_MATCH_SEED;
        const seat = mpSeat ? net.slot : undefined;
        // 🗺️ MAP PICK — the lobby roam plays the town island; every match
        // (solo or relayed) plays the SEASON arena: a deterministic 4×4 km
        // world grown from the season kit. Precedence: the HOST's own pick
        // wins (guests follow the relay's room season); a fresh solo room
        // adopts the player's season and pushes it to the relay below.
        const seasonId = mpSeat && !net.isHost
          ? (net.lobby?.seasonId || useGame.getState().seasonId || "s1")
          : (useGame.getState().seasonId || "s1");
        const world = mode === "lobby" ? WORLD : generateSeasonWorld(seasonId);
        let eng = engineRef.current;
        if (!eng || eng.mode !== mode || eng.world !== world) {
          if (eng) eng.running = false; // the old world's sim halts before the swap
          eng = new GameEngine(world, freshLook, (msg, kind) => pushToast(msg, kind), seed, seat, mode);
          engineRef.current = eng;
          setEngine(eng);
          setRunId((v) => v + 1); // remount the Scene for a clean GL state
          (window as unknown as { __vc?: unknown }).__vc = { engine: eng, world, terrainH: terrainHeight, net };
          (window as unknown as { __vcStore?: unknown }).__vcStore = useGame; // debug/test hook
        }
        // 🌐 net glue BEFORE reset — the engine learns mp/mpSlot first, so the
        // reset's rollPlayerSpawn lands on the deterministic per-seat drop spot
        if (mpSeat) {
          netRef.current?.detach();
          const me = net.lobby?.players.find((p) => p.sid === net.mySid);
          netRef.current = attachNet({
            engine: eng,
            code: net.code,
            slot: net.slot,
            isHost: net.isHost,
            name: useGame.getState().playerName || me?.name || "Survivor",
            look: freshLook as Appearance,
            onReset: makeOnReset(),
          });
        } else {
          netRef.current?.detach();
          netRef.current = null;
        }
        // FIRST RUN init: the constructor spawns the town, but only reset() grants
        // the driving license, scatters the cash piles, homes the vans & calms the cops.
        // 🎒 locker gear: every EQUIPPED item spawns with you — tools & gems ride
        // the 🎒 wheel (G / right-click), snacks fill the hotbar, license skips the hunt
        const gear = ownedGear(lockerOwned());
        eng.reset(freshLook, gear);
        const gs = gearSummary(gear);
        if (gs) pushToast(`🎒 Locker gear — ${gs}`, "good");
        netRef.current?.resync(); // 🌐 fresh crew — re-free the real-soul bot chairs
        eng.setToast((msg, kind) => pushToast(msg, kind));
        eng.playerName = useGame.getState().playerName || "You"; // survivor name for the start toast
        useGame.getState().setScreen("play");
        eng.start();
        if (mode === "lobby") {
          // 🏙 the roam clock starts NOW — unless a shared room deadline already
          // arrived (joined a gathering lobby), in which case that one rules
          const shared = net.lobby?.lobbyEndsAt ?? 0;
          useGame.getState().setMatchStartsAt(shared > Date.now() ? shared : Date.now() + LOBBY_ROAM_MS);
          joinRoamLobbyRef.current?.();
        }
        // weld the mouse to the camera as the world appears — the helper retries
        // via rAF until the 3D canvas mounts; blocked locks fall back to
        // free-look + hold Z / X to turn (HUD shows the hint)
        requestGameLock();
      };

      if (mpRef.current && net.code && net.slot >= 0) {
        boot(); // 🏟️ lobby / match-lobby path — the seat is already ours
        return;
      }
      if (mode === "lobby") {
        boot(); // 🏙️ the 3D lobby roam is private — no seat claim, no relay
        return;
      }

      /* ---------- 🌐 SOLO GAMES ARE JOINABLE — claim the seat FIRST ----------
       *   • nobody else around → we HOST a fresh room and mark it LIVE
       *   • a live night already running → the whole room RESTARTS TOGETHER
       *     through the shared lobby countdown (never a mismatched mid-match
       *     drop: the joiner's fresh world would show home-parked cars, dead
       *     bots alive and picked loot still on the ground — the "same
       *     buildings, different vehicles" bug)
       * Claiming before boot also pins the shared seed + drop slot. Relay down?
       * A 2.5 s grace boots pure solo WITH A VISIBLE heads-up, and a retry loop
       * keeps claiming a seat while the night runs — a hiccuped relay no longer
       * strands you in an invisible-to-others solo world forever. When the claim
       * lands late, the solo-seeded engine is torn down and rebuilt from the
       * session seed so every screen shows the SAME world. */
      const myName = useGame.getState().playerName || "Survivor";
      let linked = false; // one seat claim wins — retries and the original race can't double-link

      /** 🔁 the relay answered late (hiccup / slow LAN): a solo-built engine
       *  carries a PRIVATE seed — attaching a seat to it would leave this
       *  client's world permanently different from every peer. Tear it down
       *  and boot a fresh one from the seat's session seed (or, if the night
       *  is already live, gather in the match lobby for a restart-together). */
      const linkUpLate = (r2: { started: boolean }) => {
        if (linked || netRef.current) return;
        linked = true;
        mpRef.current = true;
        endSavedRef.current = false;
        engineRef.current = null;
        setEngine(null);
        setRunId((v) => v + 1);
        if (r2.started) {
          pushToast("🌐 Relay answered — a live night is running; the room restarts together shortly!", "good");
          void enterMatchLobby(); // arms the shared relobby countdown; mpStartRun reboots us fresh
        } else {
          pushToast("🌐 Relay answered — relinking your world to the session!", "good");
          startGame(); // the seat is known → boot() constructs a fresh seeded engine
          if (net.isHost && !net.sessionStarted) {
            net.send({ t: "start" }); // our own fresh room → mark it LIVE for quick-joiners
            net.sessionStarted = true;
          }
        }
      };

      /** one seat-claim attempt with link-up handling (shared by the race loser + retries) */
      const claimSeat = (p: Promise<{ started: boolean } | null>) => {
        void p.then((r2) => {
          if (!r2 || linked || netRef.current) return;
          const sc = useGame.getState().screen;
          if (sc !== "play" && sc !== "connecting") { net.disconnect(); return; } // user quit mid-claim
          linkUpLate(r2);
        });
      };

      const quickP = net.quick(myName, freshLook as Appearance).catch(() => null);
      void Promise.race([
        quickP,
        new Promise<null>((res) => setTimeout(() => res(null), 2500)),
      ]).then((r) => {
        if (useGame.getState().screen !== "connecting") return; // user quit mid-claim
        if (r && r.started) {
          // 🏟️ live night → NEVER drop into a mismatched mid-match world —
          // park in the match lobby; the shared countdown restarts everyone
          // together and mpStartRun boots a fresh same-seed engine
          mpRef.current = true;
          linked = true;
          pushToast("🌐 You joined a live night — the room restarts together shortly!", "good");
          void enterMatchLobby();
          return;
        }
        if (r) mpRef.current = true;
        // 🗓️ a freshly-hosted room adopts OUR season pick before the world
        // boots, so quick-joiners grow the same themed arena
        if (r && net.isHost && !r.started) net.sendSeason(useGame.getState().seasonId || "s1");
        boot();
        if (r && net.isHost && !r.started) {
          net.send({ t: "start" }); // the relay marks this room LIVE for quick-joiners
          net.sessionStarted = true;
          pushToast("🌐 Your night is LIVE — anyone who Quick joins lands in YOUR world!", "good");
        } else if (!r) {
          pushToast("📡 Relay unreachable — playing SOLO for now (linking up the moment it answers).", "info");
          // the claim may still land late — link up as soon as it does…
          claimSeat(quickP);
          // …and keep trying while the solo night runs (relay restarts, slow LAN)
          let tries = 0;
          let inFlight = false;
          const retryT = setInterval(() => {
            tries++;
            const sc = useGame.getState().screen;
            if (linked || netRef.current || (sc !== "play" && sc !== "connecting") || tries > 12) {
              clearInterval(retryT);
              return;
            }
            if (inFlight) return; // quick's own 8 s timeout still pending
            inFlight = true;
            claimSeat(
              net.quick(myName, useGame.getState().look as Appearance)
                .catch(() => null)
                .finally(() => { inFlight = false; }),
            );
          }, 4000);
        }
      });
    }, 650);
  }, [pushToast, makeOnReset, clearEndKick]);

  /** 🏟️ PUBG-style entry: don't boot the world alone — park in the MATCH LOBBY
   *  with a shared 30 s countdown. Friends who Quick join during the window
   *  launch TOGETHER with you; AI bots (survivors, runners & police) fill the
   *  rest of the 100-soul session. */
  const startMatchLobby = useCallback(() => {
    useGame.getState().setPaused(false);
    useGame.getState().setPauseReport(false);
    useGame.getState().setVictoryOpen(false);
    clearEndKick();
    sfx.click();
    startMusic();
    // 🏙️ SOLO FLOW — the town island IS the lobby: boot it in roam mode and
    // count down to the season drop. A live relay room (Multiplayer panel or
    // "Play again" after a shared match) still gathers in the match lobby.
    // 🏙 "Play again" after a night: the finished match left us holding its relay seat, which used to
    // route us into the 30 s match-lobby TIMER instead of the town. Release the seat and walk the
    // town lobby again; the roam lobby re-joins the relay on its own to share a clock with others.
    if (net.code && (net.sessionStarted || engineRef.current?.mode === "match")) {
      netRef.current?.detach();
      netRef.current = null;
      mpRef.current = false;
      leaveMatchmaking();
      startGame("lobby");
      return;
    }
    if (!net.code) {
      startGame("lobby");
      return;
    }
    void enterMatchLobby();
  }, [clearEndKick, startGame]);

  /* 🎮 register the SOLO entry globally so every full page (Season, Suggested,
     Daily…) can queue the match lobby with the same one-tap flow */
  useEffect(() => {
    useGame.getState().setQuickPlay(startMatchLobby);
    return () => useGame.getState().setQuickPlay(null);
  }, [startMatchLobby]);

  /* ---------- 🌐 match launch — every lobby member boots the night together ----------
   * The MatchLobby countdown is the primary trigger; this shared fn is the ONE
   * launch path (guarded so a timer + a racing `start` event can't double-boot). */
  useEffect(() => {
    useGame.getState().setMpStartRun(() => {
      const sc = useGame.getState().screen;
      if (sc === "play" || sc === "connecting") return; // already in a run
      mpRef.current = true;
      if (net.isHost) {
        net.send({ t: "start" }); // guests auto-launch on this
        net.sessionStarted = true; // our room is LIVE now (relobby-aware)
      }
      net.send({ t: "hello" }); // a friendly wave that also verifies the wire
      startGame("match");
    });
    return () => useGame.getState().setMpStartRun(null);
  }, [startGame]);

  /* ---------- 🏙️ lobby roam → season match ----------
   * The 3D lobby countdown (or the HUD's LAUNCH NOW button) tears down the
   * roam engine and boots a fresh one on the season arena — the dropship
   * opens the match the classic way, now over a 4×4 km themed world. */
  const startSeasonMatch = useCallback(() => {
    const st = useGame.getState();
    if (st.screen !== "play" || engineRef.current?.mode !== "lobby") return;
    st.setMatchStartsAt(0);
    st.setLobbyRoam(false);
    engineRef.current = null; // drop the roam engine — boot() grows the arena
    setEngine(null);
    // 🌐 seated in the roam lobby → this IS the shared launch: boot straight
    // into the room's seeded arena (no second match-lobby wait). The host
    // flips the room LIVE so late quick-joiners know a night is running.
    if (net.code && net.slot >= 0) {
      mpRef.current = true;
      if (net.isHost) {
        if (!net.sessionStarted) net.sendSeason(st.seasonId || "s1");
        net.send({ t: "start" });
        net.sessionStarted = true;
      }
    }
    startGame("match");
  }, [startGame]);

  /* ---------- 🏙 the lobby roam is a REAL shared lobby ----------
   * While you roam the town island, a relay seat is claimed in the background:
   *   • a room still gathering → you join it and ADOPT its countdown, so every
   *     player waiting in the lobby drops at the same second
   *   • nothing gathering → you host a fresh room and the relay owns your
   *     remaining roam time as the shared deadline for anyone who joins
   *   • the only open room is a night ALREADY running → you don't crash into
   *     it (that forced a second 30 s match lobby + rewound everyone's night);
   *     you host your own fresh lobby instead
   * Relay down → the private roam clock still runs and the drop goes solo. */
  useEffect(() => {
    let alive = true;
    joinRoamLobbyRef.current = () => {
      if (net.code && net.slot >= 0) return; // already seated
      const st0 = useGame.getState();
      const name = st0.playerName || "Survivor";
      const inRoam = () => alive && useGame.getState().screen === "play" && useGame.getState().lobbyRoam;
      void (async () => {
        try {
          let r = await net.quick(name, st0.look as Appearance);
          if (!inRoam()) { if (!mpRef.current) leaveMatchmaking(); return; }
          if (r.started) {
            net.leave();
            const lobby = await net.create(name, useGame.getState().look as Appearance);
            r = { lobby, started: false };
            if (!inRoam()) { leaveMatchmaking(); return; }
          }
          syncMpRoster(r.lobby);
          const shared = r.lobby.lobbyEndsAt ?? 0;
          const st = useGame.getState();
          if (shared > Date.now()) {
            st.setMatchStartsAt(shared); // join the room's clock
          } else {
            if (net.isHost) net.sendSeason(st.seasonId || "s1");
            net.startCountdown(Math.max(5000, st.matchStartsAt - Date.now())); // our clock becomes the room's
          }
        } catch {
          /* relay unreachable — private roam clock keeps running */
        }
      })();
    };
    const un = net.onLobby((l) => {
      const st = useGame.getState();
      if (st.screen !== "play" || !st.lobbyRoam) return;
      syncMpRoster(l);
      const at = l.lobbyEndsAt ?? 0;
      if (at > Date.now() && Math.abs(at - st.matchStartsAt) > 400) st.setMatchStartsAt(at);
    });
    return () => { alive = false; joinRoamLobbyRef.current = null; un(); };
  }, []);

  useEffect(() => {
    useGame.getState().setForceStartMatch(startSeasonMatch);
    return () => useGame.getState().setForceStartMatch(null);
  }, [startSeasonMatch]);

  useEffect(() => {
    const t = setInterval(() => {
      const st = useGame.getState();
      if (st.screen !== "play") return;
      const eng = engineRef.current;
      if (!eng || eng.mode !== "lobby" || !st.matchStartsAt) return;
      if (Date.now() < st.matchStartsAt) return;
      startSeasonMatch();
    }, 500);
    return () => clearInterval(t);
  }, [startSeasonMatch]);

  /* ---------- 🏟️ the host's `start` event = the launch backstop ----------
   * The shared countdown fires on every client's own clock; machines a beat
   * apart still converge because the host's start event sweeps the lobbies. */
  useEffect(() => {
    const unStart = net.on("start", () => {
      if (net.isHost) return; // the host launches itself via the countdown
      const sc = useGame.getState().screen;
      if (sc === "matchlobby" || sc === "lobby" || sc === "landing") {
        useGame.getState().mpStartRun?.();
      } else if (sc === "play" && useGame.getState().lobbyRoam) {
        useGame.getState().forceStartMatch?.(); // 🏙 host dropped — the roam lobby follows
      }
    });
    return unStart;
  }, []);

  /* ---------- 🔄 restart-together (relobby) ----------
   * While WE are inside a running night, a fresh shared countdown means new
   * survivors are waiting in the match lobby — arm a self-reset so the whole
   * room rewinds to night 1 TOGETHER when it fires. Nobody ever plays a
   * mismatched mid-match world (the "P1 is ahead, P2 sees something else" bug). */
  const relobbyAtRef = useRef(0);
  useEffect(() => {
    const unLobby = net.onLobby((l) => {
      if (useGame.getState().screen !== "play") return;
      if (useGame.getState().lobbyRoam || engineRef.current?.mode === "lobby") return; // 🏙 that's OUR waiting clock, not a restart
      if (l.phase === "lobby" && l.lobbyEndsAt && l.lobbyEndsAt > Date.now() && l.lobbyEndsAt !== relobbyAtRef.current) {
        relobbyAtRef.current = l.lobbyEndsAt;
        useGame.getState().pushToast("🏟️ New survivors are gathering in the lobby — the night RESTARTS fresh for everyone shortly!", "info");
      }
    });
    const t = setInterval(() => {
      const at = relobbyAtRef.current;
      if (!at || Date.now() < at) return;
      relobbyAtRef.current = 0;
      if (useGame.getState().screen !== "play") return;
      const eng = engineRef.current;
      if (eng) {
        endSavedRef.current = false; // 💾 the fresh week saves its own end
        recapPostedRef.current = false; // 📝 the fresh week posts its own score
        clearEndKick();
        // 🎒 locker gear rides every restart — the EQUIPPED items always spawn
        const gear = ownedGear(lockerOwned());
        eng.reset(useGame.getState().look, gear);
        const gs = gearSummary(gear);
        if (gs) useGame.getState().pushToast(`🎒 Locker gear — ${gs}`, "good");
        netRef.current?.resync(); // 🏟️ re-seed remote souls after the rewind
        useGame.getState().setVictoryOpen(false);
        useGame.getState().pushToast("🌙 Fresh night — the whole squad starts together!", "good");
      }
      if (net.isHost) net.send({ t: "start" }); // flip the room back to live for the next joiner
    }, 500);
    return () => { unLobby(); clearInterval(t); };
  }, [clearEndKick]);

  const backToMenu = useCallback(() => {
    stopMusic();
    stopDrone();
    const eng = engineRef.current;
    if (eng) {
      eng.setPersonalPause(false);
      eng.spectating = false;
      eng.running = false;
      // 💾 save any run whose end the watcher hasn't recorded yet (quit mid-story,
      // or death → instant quit inside the 400 ms watcher gap). The endSavedRef
      // guard keeps finished runs from being recorded twice.
      if (eng.points > 0 && !endSavedRef.current) {
        endSavedRef.current = true;
        const timeMs = Math.round(eng.elapsed * 1000);
        useGame.getState().recordRun(eng.points, eng.money, eng.rescues, eng.caughtCount, eng.won, timeMs);
      }
      // 📝 one leaderboard POST per run: the VictoryModal posts when the recap
      // opens; this covers runs whose recap never opened (AFK finish, quit
      // mid-story) so a paused-away death still reaches the hall of fame.
      if (eng.points > 0 && !recapPostedRef.current) {
        recapPostedRef.current = true;
        const timeMs = Math.round(eng.elapsed * 1000);
        fetch("/api/scores", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: useGame.getState().playerName || "Guest",
            points: eng.points, votes: eng.delivered, rescues: eng.rescues,
            caught: eng.caughtCount, won: eng.won, timeMs,
          }),
        })
          .then((r) => r.json())
          .then(() => fetch("/api/scores"))
          .then((r) => r.json())
          .then((d) => useGame.getState().setScores(d.scores ?? []))
          .catch(() => {});
      }
    }
    useGame.getState().setPaused(false);
    useGame.getState().setPauseReport(false);
    clearEndKick();
    // 🏠 quit → the MAIN LANDING PAGE, always (it used to strand players on the
    // Multiplayer Nights panel with no obvious way back). The relay seat is
    // released cleanly — quick-joiners get a fresh matchmaking room of their own.
    netRef.current?.detach();
    netRef.current = null;
    mpRef.current = false;
    leaveMatchmaking();
    useGame.getState().setMpOpen(false);
    useGame.getState().setLobbyRoam(false);
    useGame.getState().setMatchStartsAt(0);
    setScreen("landing");
  }, [setScreen, clearEndKick]);

  useGameInput(engine);

  // watch for the win OR the death → save the record once, then settle the run:
  // wins pop the recap for the present player; a finished run with the player
  // parked at the pause menu counts down and walks them back to the main screen
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const id = setInterval(() => {
      const st = useGame.getState();
      // screen guard: a "Play again" click closes the modal while the OLD engine still
      // has won/lost=true for the 650 ms connecting window — never re-open in that gap
      if (st.screen !== "play") return;
      if (!(eng.won || eng.lost)) { clearEndKick(); return; }
      // 🎬 let the death fall play out first — the body folds, rests, and the dark
      // takes it; only THEN does the end-game flow begin
      if (eng.lost && eng.deathT < 2.1) return;
      // 📝 the VictoryModal posts the leaderboard score whenever the recap is
      // open — mark it so backToMenu never double-posts after a recap visit
      if (st.victoryOpen) recapPostedRef.current = true;
      // 💾 save the run record exactly once — even while the player sits at the
      // pause menu: the town kept living and FINISHED the night without them,
      // so the story still counts (no more runs lost to an abandoned Esc)
      if (!endSavedRef.current) {
        endSavedRef.current = true;
        const h = st.hud;
        useGame.getState().recordRun(h.points, h.money, h.rescues, eng.caughtCount, eng.won, Math.round(h.elapsed * 1000));
      }
      // ⏸ paused/AFK at the pause menu while the run is over → arm the 🏁
      // countdown; when it fires, the finished night returns to the main screen
      if (st.paused || st.pauseReport) {
        if (endIdleRef.current <= 0) endIdleRef.current = Date.now();
        const kickAt = endIdleRef.current + END_IDLE_GRACE_MS;
        if (Date.now() >= kickAt) { backToMenu(); return; }
        if (st.endKickAt !== kickAt) useGame.getState().setEndKickAt(kickAt);
      } else {
        clearEndKick();
        // 🏆 wins still open the recap automatically; deaths keep the world on screen
        // (the recap is one Esc away — the spectate banner and the death toast say so)
        if (eng.won && !st.victoryOpen) useGame.getState().setVictoryOpen(true);
      }
    }, 400);
    return () => clearInterval(id);
  }, [engine, runId, backToMenu, clearEndKick]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-slate-950">
      {/* 🎮 Fortnite-style lobby dashboard — PLAY queues the match lobby (solo,
          AI fills the 100-soul night); MULTIPLAYER opens the rooms panel */}
      {screen === "landing" && <Landing onQuickPlay={startMatchLobby} />}

      {/* 👤 full-page profile hub (rank, daily tasks, hall of fame, account, features) */}
      {screen === "profile" && <Profile />}

      {/* 🎒 full-page locker room — equipped loadout + styles (PUBG-style) */}
      {screen === "locker" && <LockerRoom />}

      {/* 🛒 full-page item shop — the lobby's store tab navigates here */}
      {screen === "shop" && <ShopPage />}

      {/* 🎫 full-page battle pass — season reward track */}
      {screen === "battlepass" && <BattlePassPage />}

      {/* 🎯 full-page challenges hub — dailies, season quests, streaks */}
      {screen === "challenges" && <ChallengesPage />}

      {/* 📊 full-page career hub — stats, history, hall of fame */}
      {screen === "career" && <CareerPage />}

      {/* 📰 full-page newsroom — features, patch notes, ticker */}
      {screen === "news" && <NewsPage />}

      {/* 👑 full-page season hub — live cpanel-scheduled season + roadmap */}
      {screen === "season" && <SeasonPage />}

      {/* ✨ full-page suggestions — smart picks for this survivor */}
      {screen === "suggested" && <SuggestedPage />}

      {/* 📅 full-page daily board — tasks, streak, countdown */}
      {screen === "daily" && <DailyPage />}

      {/* 7Nights: no side selection — everyone joins as a survivor (screen kept for legacy saves) */}
      {screen === "select" && <Creator onStart={startMatchLobby} />}

      {screen === "outfit" && <Creator onStart={startMatchLobby} />}

      {screen === "creator" && <Creator onStart={startMatchLobby} />}

      {screen === "lobby" && <Multiplayer />}

      {/* 🏟️ PUBG-style match lobby — the shared 30 s countdown before the night */}
      {screen === "matchlobby" && <MatchLobby />}

      {(screen === "connecting" || screen === "play") && engine && (
        <>
          <Scene engine={engine} key={`scene-${runId}`} />
          <Hud engine={engine} onQuit={backToMenu} />
          <VictoryModal
            engine={engine}
            onReplay={() => {
              // 🏟️ "Play again" re-queues through the match lobby — the host,
              // guests & fresh quick-joiners all regather on the shared clock
              // and launch a brand-new 100-soul night together
              setRunId((r) => r + 1);
              startMatchLobby();
            }}
            onMenu={backToMenu}
          />
        </>
      )}

      {screen === "connecting" && !engine && <BootScreen variant="scene" />}

      {/* 🍪 consent is reachable from EVERY screen — accepting arms the cloud profile */}
      <CookieBar />
    </div>
  );
}

/* Next.js 16's dev-tools bubble mounts bottom-left exactly where the in-game
   food hotbar lives — players thought the inventory was broken ("only 1 slot").
   nextjs-portal only exists in `next dev`, so hiding it is a dev-only cosmetic fix. */
if (typeof document !== "undefined" && !document.getElementById("vc-hide-next-devtools")) {
  const s = document.createElement("style");
  s.id = "vc-hide-next-devtools";
  s.textContent = "nextjs-portal{display:none!important}";
  document.head.appendChild(s);
}
