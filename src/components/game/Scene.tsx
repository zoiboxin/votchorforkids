"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { GameLoop, Npcs, Zombies, HearseGuards, Animals, JungleInsects, Pickups, Powers, Licenses, Shadows, Confetti, CrewRig, RemotesView, ToolDrops, BuildsView, RocksView, Stumps, LootView, ZoneWall, type ClockRef } from "./Entities";
import { WorldView, WORLD } from "./WorldView";
import { SeasonWorldView } from "./SeasonWorldView";
import { MagicFx } from "./MagicFx";
import { GameEngine } from "@/lib/game/engine";
import type { Appearance } from "@/lib/game/constants";
import { WILDLIFE_ENABLED } from "@/lib/game/constants";
import { useGame } from "./store";
import { sfx } from "@/lib/game/audio";

/* ------------------------------------------------------------------ */
/* Software-renderer detection: SwiftShader/llvmpipe CPUs are ~10x     */
/* slower at rasterising, so we drop resolution + MSAA there.          */
/* ------------------------------------------------------------------ */
let lowPower: boolean | null = null;
export function isLowPower(): boolean {
  if (lowPower === null) {
    try {
      const c = document.createElement("canvas");
      const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
      if (!gl) lowPower = true;
      else {
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
        lowPower = /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(r);
      }
    } catch {
      lowPower = false;
    }
  }
  return lowPower;
}

/** Slowly tunes render resolution up/down to hold a smooth framerate on weak GPUs.
 *  Wide hysteresis (down <17 fps, up >38) plus a 3 s cooldown between steps — a
 *  narrow band makes the resolution pump every second or two, which itself reads
 *  as stutter while driving (each setDpr reallocates the canvas buffer). */
function AdaptiveDpr() {
  const setDpr = useThree((s) => s.setDpr);
  const st = useRef({ t: 0, n: 0, dpr: 0.62, cool: 0 });
  useFrame((_, dt) => {
    const a = st.current;
    a.t += dt; a.n++; a.cool += dt;
    if (a.t < 1.2) return;
    const fps = a.n / a.t;
    a.t = 0; a.n = 0;
    // RESIZE-JANK GUARD: every setDpr reallocates the drawing buffer — a visible
    // hitch. A driving car's fps lives right around the old 20/32 band, so the
    // scaler ping-ponged resolutions mid-drive (down at 19 fps, up again at 33,
    // down at 19…): a per-second flicker of stutters. Wide hysteresis + a 3 s
    // cooldown make quality steps rare, deliberate events.
    if (a.cool < 3) return;
    if (fps < 17 && a.dpr > 0.32) { a.dpr = Math.max(0.32, a.dpr - 0.06); setDpr(a.dpr); a.cool = 0; }
    else if (fps > 38 && a.dpr < 0.72) { a.dpr = Math.min(0.72, a.dpr + 0.04); setDpr(a.dpr); a.cool = 0; }
  });
  return null;
}

export function useGameInput(engine: GameEngine | null) {
  const setTouch = useGame((s) => s.setTouch);
  useEffect(() => {
    if (!engine) return;
    const typing = (e: Event) => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
    const keys = new Set<string>();

    const applyKey = () => {
      const k = keys;
      const f = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
      const r = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
      if (!engine.touchMove.active) {
        engine.input.f = f;
        engine.input.r = r;
      }
      engine.input.sprint = k.has("ShiftLeft") || k.has("ShiftRight") || engine.touchMove.sprint;
      // 🎮 hold Z / X to swing the camera left / right — the keyboard fallback for
      // when the mouse cursor can't be hard-locked and dies at the screen edge
      engine.input.turn = (k.has("KeyZ") ? 1 : 0) - (k.has("KeyX") ? 1 : 0);
    };

    const down = (e: KeyboardEvent) => {
      if (typing(e)) return;
      keys.add(e.code);
      // 🖱️ the first movement/action key WELDS the mouse to the camera: a keydown
      // grants the page transient activation, so no click is needed. The match
      // lobby launches the world from a 30 s countdown timer — no fresh gesture
      // at boot — so the automatic lock request there fails silently; the first
      // WASD / Space / F press is the gesture that actually binds the cursor.
      {
        const s = useGame.getState();
        const moveKey = e.code === "KeyW" || e.code === "KeyA" || e.code === "KeyS" || e.code === "KeyD" ||
          e.code === "Space" || e.code === "KeyF" || e.code === "ShiftLeft" || e.code === "ShiftRight" ||
          e.code === "ArrowUp" || e.code === "ArrowDown" || e.code === "ArrowLeft" || e.code === "ArrowRight";
        if (moveKey && s.screen === "play" && !s.paused && !s.victoryOpen && !s.bigMapOpen && !s.wheelOpen && !s.licenseOpen && !s.touch && !document.pointerLockElement) {
          requestGameLock();
        }
      }
      // 🖱️ menus own the keyboard: the big map, the tool wheel and the victory
      // screen swallow every game verb (E/F/B/V/R/Q/H) so nothing fires unseen
      const s0 = useGame.getState();
      const menuOwns = s0.victoryOpen || s0.bigMapOpen || s0.wheelOpen || s0.licenseOpen;
      // 👀 free cam: N / → hops to another soul — every game verb is ghost-quiet
      if (engine.spectating && !s0.victoryOpen) {
        if (e.code === "KeyN" || e.code === "ArrowRight") { e.preventDefault(); engine.nextSpec(); }
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        if (!menuOwns && !e.repeat) engine.queueJump(); // ⏱️ banked in game time — laggy frames can't swallow it
      }
      if (menuOwns) { applyKey(); return; }
      if (e.code === "KeyE" && !e.repeat) engine.interact();
      // 🎒 G opens the tool wheel at screen center — move the mouse to a slice, click/G to ready it
      if (e.code === "KeyG" && !e.repeat) {
        const s = useGame.getState();
        if (s.wheelOpen) { /* the Hud owns G while the wheel is open (confirm select) */ }
        else if (s.licenseOpen) { /* the Hud owns G while the license card is up (Esc/G close) */ }
        else if (s.screen === "play" && !s.paused && !s.victoryOpen && !s.bigMapOpen) {
          s.setWheelOpen(true);
          if (document.pointerLockElement) document.exitPointerLock();
        }
      }
      // ⚔️ F swing · 🔨 B barricade · 🔥 V campfire · ⚖️ R accuse — the 7Nights verbs
      if (e.code === "KeyF" && !e.repeat) engine.attack();
      // 🎭 emotes — C party-dance toggle · T wave hello (any action cancels)
      if (e.code === "KeyC" && !e.repeat) engine.emote("dance");
      if (e.code === "KeyT" && !e.repeat) engine.emote("wave");
      if (e.code === "KeyB" && !e.repeat) engine.placeBuild("barricade");
      if (e.code === "KeyV" && !e.repeat) engine.placeBuild("campfire");
      if (e.code === "KeyR" && !e.repeat) engine.accuse();
      if (e.code === "KeyQ" && !e.repeat) engine.tryBlink(); // 🌀 Blink Teleport
      if (e.code === "KeyH" && !e.repeat) engine.horn();     // 🚗 car horn while driving
      if (e.code === "KeyL" && !e.repeat) engine.toggleHeadlights(); // 🔆 headlamps while driving
      applyKey();
    };
    const up = (e: KeyboardEvent) => { keys.delete(e.code); applyKey(); };
    const blur = () => { keys.clear(); applyKey(); };

    let dragging = false, downX = 0, downY = 0;
    const md = (e: MouseEvent) => {
      dragging = e.target instanceof HTMLCanvasElement; // drag-look only starts on the world, not on HUD
      downX = e.clientX; downY = e.clientY;
      const s = useGame.getState();
      const menuOwns = s.victoryOpen || s.bigMapOpen || s.wheelOpen || s.licenseOpen;
      const onUi = e.target instanceof Element && e.target.closest("[data-ui]");
      // 👀 spectating: LMB hops to another living soul — dead souls don't swing tools
      if (engine.spectating && s.screen === "play" && !s.paused && !menuOwns && !onUi) {
        if (e.button === 0) engine.nextSpec();
        return;
      }
      // 🖱️ mouse verbs (desktop): LMB swings (same as F) · RMB opens the 🎯 tool wheel (same as G)
      if (s.screen === "play" && !s.paused && !menuOwns && !s.touch && !onUi) {
        if (e.button === 0) {
          if (document.pointerLockElement) { e.preventDefault(); engine.attack(); } // hard-locked: every click swings
        } else if (e.button === 2) {
          e.preventDefault();
          s.setWheelOpen(true);
          if (document.pointerLockElement) document.exitPointerLock();
        }
      } else if (s.wheelOpen && e.button === 2 && !onUi) {
        e.preventDefault(); // RMB again → wheel shut (toggle), cursor re-binds like Esc
        s.setWheelOpen(false);
        requestGameLock();
      }
      if (e.button === 0) sfx.click();
    };
    const mu = (e: MouseEvent) => {
      // free-cursor LMB: a still click on the world swings too (drag-look never does)
      if (e.button === 0 && dragging && !document.pointerLockElement) {
        const s = useGame.getState();
        const menuOwns = s.victoryOpen || s.bigMapOpen || s.wheelOpen || s.licenseOpen;
        if (s.screen === "play" && !s.paused && !menuOwns && !s.touch) {
          if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) engine.attack();
        }
      }
      dragging = false;
    };
    // RMB belongs to the game while playing — no browser menu over the world.
    // Unconditional while playing: Windows fires contextmenu on RIGHT-BUTTON
    // MOUSEUP, after the tool wheel already popped open — the event then
    // targets the wheel (a data-ui node) and an exemption here would let the
    // native menu leak over the game UI. No in-game surface needs it.
    const cm = (e: MouseEvent) => {
      const s = useGame.getState();
      if (s.screen !== "play") return;
      e.preventDefault();
    };
    const mm = (e: MouseEvent) => {
      const s = useGame.getState();
      if (s.screen !== "play" || s.paused || s.victoryOpen || s.bigMapOpen || s.wheelOpen || s.licenseOpen) return; // the wheel owns the cursor
      // mouse is bound to the game: steer when the cursor is hard-locked (FPS
      // style), whenever it glides over the open world, or while drag-looking
      if (!document.pointerLockElement && !(e.target instanceof HTMLCanvasElement) && !dragging) return;
      engine.input.yaw -= e.movementX * 0.0028;
      engine.input.pitch = Math.min(0.95, Math.max(-0.25, engine.input.pitch + e.movementY * 0.002));
      if (e.movementX || e.movementY) engine.input.mouseAt = performance.now(); // pause the drive auto-cam briefly
    };

    // click anywhere that isn't a UI control to hard-bind the cursor (pointer
    // lock) — Esc frees it again. Silent no-op where pointer lock is blocked
    // (sandboxed iframes); free-look + Z/X keyboard turn keep working there.
    const grab = (e: MouseEvent) => {
      const s = useGame.getState();
      if (s.screen !== "play" || s.paused || s.victoryOpen || s.bigMapOpen || s.wheelOpen || s.licenseOpen || s.touch) return;
      const t = e.target;
      if (document.pointerLockElement || !(t instanceof Element) || t.closest("[data-ui]")) return;
      requestGameLock();
    };
    const plc = () => {
      const locked = !!document.pointerLockElement;
      const wasLocked = useGame.getState().mouseLocked; // did we truly HOLD the lock?
      useGame.getState().setMouseLocked(locked);
      if (!locked) {
        // Esc while the cursor is hard-bound is swallowed by the browser to exit
        // pointer lock — the page never sees that keydown. So treat an unexpected
        // unlock (no menu/modal/map/WHEEL already open) as "Esc pressed" → pause menu.
        // BUT only when we actually HELD the lock: Chrome fires spurious
        // locked=false change events after a FAILED request (pointerlockerror) —
        // treating those as Esc instantly re-paused every resume click. 🐛
        const s = useGame.getState();
        if (wasLocked && s.screen === "play" && !s.paused && !s.victoryOpen && !s.bigMapOpen && !s.wheelOpen && !s.licenseOpen) {
          engine.setPersonalPause(true); // ⏸ only YOU step out — the town keeps living
          s.setPaused(true);
        }
      }
    };
    // a late/rejected lock attempt must never clear a LIVE lock (Chrome fires
    // pointerlockerror during its post-Escape cooldown even when a later
    // request succeeded — only clear the flag when truly unlocked). AND: Chrome
    // rejects requests for ~1.25 s after a failed/escaped lock, so one quiet
    // retry lands the bind when the player's first click arrived during that
    // cooldown (the click's activation is still fresh — the retry succeeds).
    let pleRetry = 0;
    const ple = () => {
      if (!document.pointerLockElement) useGame.getState().setMouseLocked(false);
      clearTimeout(pleRetry);
      pleRetry = window.setTimeout(() => {
        const s = useGame.getState();
        if (s.screen === "play" && !s.paused && !s.victoryOpen && !s.bigMapOpen && !s.wheelOpen && !s.licenseOpen && !s.touch && !document.pointerLockElement) requestGameLock();
      }, 1400);
    };
    // free the cursor whenever a menu, modal, the big map or the victory screen takes over
    const lockWatch = setInterval(() => {
      const s = useGame.getState();
      if (document.pointerLockElement && (s.screen !== "play" || s.paused || s.victoryOpen || s.bigMapOpen || s.licenseOpen)) {
        document.exitPointerLock();
      }
    }, 250);

    // touch look (right half of screen, handled globally)
    let touchId: number | null = null, lx = 0, ly = 0;
    const ts = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (touchId === null && t.clientX > window.innerWidth * 0.42 && !isUiTarget(t.target)) {
          touchId = t.identifier; lx = t.clientX; ly = t.clientY;
        }
      }
    };
    const tm = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === touchId) {
          engine.input.yaw -= (t.clientX - lx) * 0.006;
          engine.input.pitch = Math.min(0.95, Math.max(-0.25, engine.input.pitch + (t.clientY - ly) * 0.004));
          engine.input.mouseAt = performance.now(); // pause the drive auto-cam briefly
          lx = t.clientX; ly = t.clientY;
        }
      }
    };
    const te = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) if (t.identifier === touchId) touchId = null;
    };
    const isUiTarget = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest("[data-ui]");

    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", blur);
    addEventListener("mousedown", md);
    addEventListener("mouseup", mu);
    addEventListener("mousemove", mm);
    addEventListener("contextmenu", cm);
    addEventListener("click", grab);
    document.addEventListener("pointerlockchange", plc);
    document.addEventListener("pointerlockerror", ple);
    addEventListener("touchstart", ts, { passive: true });
    addEventListener("touchmove", tm, { passive: true });
    addEventListener("touchend", te);
    addEventListener("touchcancel", te);
    const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    const forceTouch = new URLSearchParams(window.location.search).has("touch");
    setTouch(isTouchDevice || forceTouch);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", blur);
      removeEventListener("mousedown", md);
      removeEventListener("mouseup", mu);
      removeEventListener("mousemove", mm);
      removeEventListener("contextmenu", cm);
      removeEventListener("click", grab);
      document.removeEventListener("pointerlockchange", plc);
      document.removeEventListener("pointerlockerror", ple);
      clearTimeout(pleRetry);
      clearInterval(lockWatch);
      removeEventListener("touchstart", ts);
      removeEventListener("touchmove", tm);
      removeEventListener("touchend", te);
      removeEventListener("touchcancel", te);
    };
  }, [engine, setTouch]);
}

/** 🧹 frees the WebGL context the moment a Canvas unmounts (map swaps). */
function CanvasJanitor() {
  const gl = useThree((s) => s.gl);
  useEffect(() => () => {
    try { gl.forceContextLoss(); } catch { /* context already gone */ }
    try { gl.dispose(); } catch { /* already disposed */ }
  }, [gl]);
  return null;
}

export function Scene({ engine }: { engine: GameEngine }) {
  const clockRef = useRef<number>(0.3) as ClockRef;
  // 🗺️ seasonal arenas run the same physics on a 4×4 km field — the camera far
  // plane and the world renderer both switch with the map. Keying the Canvas by
  // map id gives every boot a clean GL state (fog, sky, cull roots reset).
  const mapId = engine.world.map?.id ?? "lobby";
  const seasonal = engine.world.map?.seasonal === true;
  const low = useMemo(() => isLowPower(), []);
  // hide the OS mouse icon over the world while actively playing — pointer lock
  // hides it natively; this covers browsers/iframes where the lock is blocked.
  // cursor is inherited, so it reaches the inner <canvas>; paused/menus/map
  // restore the cursor so buttons stay clickable.
  const playing = useGame((s) => s.screen === "play" && !s.paused && !s.victoryOpen && !s.bigMapOpen && !s.wheelOpen && !s.licenseOpen);
  const touch = useGame((s) => s.touch);
  const dpr: [number, number] = useMemo(() => {
    if (typeof window === "undefined") return [1, 1.5];
    if (low) return [0.55, 0.66]; // software GPU — start low, AdaptiveDpr tunes it
    return window.innerWidth < 800 ? [1, 1.35] : [1, 1.75];
  }, [low]);
  return (
    <Canvas
      key={mapId}
      className={`absolute inset-0 ${playing && !touch ? "cursor-none" : ""}`}
      camera={{ fov: 62, near: 0.5, far: seasonal ? 2400 : 900, position: [0, 40, 90] }}
      dpr={dpr}
      gl={{ antialias: !low, powerPreference: "high-performance" }}
      onCreated={({ gl, scene, camera }) => {
        gl.setClearColor("#8fd3ff");
        // expose for debugging/perf tuning (also used to detect software renderers)
        (window as unknown as { __vc3?: unknown }).__vc3 = { gl, scene, camera, engine };
      }}
    >
      {/* 🧹 GL janitor — the map swap (lobby town ⇄ 4×4 km season arena) remounts
          this Canvas; R3F disposes the scene graph, but the OLD WebGL context can
          linger until GC on the 4 GB sandbox and OOM the renderer mid-drop. This
          mounts FIRST, so its cleanup runs LAST and hard-frees the context. */}
      <CanvasJanitor />
      {low && <AdaptiveDpr />}
      {/* SIM FIRST — R3F runs useFrame callbacks in mount order. GameLoop (which
        * advances the engine and aims the camera) used to mount AFTER WorldView,
        * so the driven car was STAMPED from LAST frame's pose while the camera
        * aimed at THIS frame's: a permanent ~1 u mesh-vs-camera offset at speed
        * that swung the car around the screen through every turn — the residual
        * "jerky driving" feel. The sim now ticks before any view reads it. */}
      <GameLoop engine={engine} clockRef={clockRef} />
      {seasonal ? <SeasonWorldView clockRef={clockRef} engine={engine} /> : <WorldView clockRef={clockRef} engine={engine} />}
      <Npcs engine={engine} />
      <CrewRig engine={engine} />
      <RemotesView engine={engine} />
      <Zombies engine={engine} />
      {/* ⚰️ the phantom hearse's graveyard guardians — awake day & night */}
      <HearseGuards engine={engine} />
      {/* 🚫 Animals & JungleInsects mount only while wildlife is enabled —
        * with the zoo dropped they stay unmounted: no rigs, no mixers, no
        * fly-swarm points, nothing (WILDLIFE_ENABLED in constants.ts). */}
      {WILDLIFE_ENABLED && <Animals engine={engine} />}
      {WILDLIFE_ENABLED && <JungleInsects engine={engine} />}
      <Pickups engine={engine} />
      <Powers engine={engine} />
      <Licenses engine={engine} />
      <ToolDrops engine={engine} />
      <LootView engine={engine} />
      <BuildsView engine={engine} />
      <ZoneWall engine={engine} />
      <RocksView engine={engine} />
      <Stumps engine={engine} />
      <Shadows engine={engine} />
      <Confetti engine={engine} />
      <MagicFx engine={engine} />
    </Canvas>
  );
}

export { WORLD };

/* ------------------------------------------------------------------ */
/* Pointer-lock helper — the mouse must feel welded to the camera.     */
/* Retries for a moment via rAF so it can fire before the <canvas>      */
/* mounts (e.g. from the PLAY button click, 650 ms before the scene     */
/* appears). Always guarded: touch devices, menus and already-locked    */
/* states never touch it; failures fall back to free-look + Z/X keys.   */
/* ------------------------------------------------------------------ */
export function requestGameLock(): void {
  if (typeof document === "undefined") return;
  const ok = () => {
    const s = useGame.getState();
    return s.screen === "play" && !s.paused && !s.victoryOpen && !s.bigMapOpen && !s.wheelOpen && !s.licenseOpen && !s.touch && !document.pointerLockElement;
  };
  if (!ok()) return;
  let tries = 0;
  const attempt = () => {
    if (!ok() || document.pointerLockElement) return; // user opened a menu / locked already
    const cv = document.querySelector("canvas");
    if (!cv) {
      // scene still mounting — retry until it appears (gives up after ~2 s)
      if (++tries < 120) requestAnimationFrame(attempt);
      return;
    }
    try {
      // unadjustedMovement = raw OS input (no mouse acceleration) when supported
      const p = (cv as HTMLCanvasElement & { requestPointerLock(o?: { unadjustedMovement?: boolean }): Promise<void> | void })
        .requestPointerLock({ unadjustedMovement: true });
      if (p && typeof (p as Promise<void>).catch === "function") {
        (p as Promise<void>).catch(() => {
          try {
            const q = cv.requestPointerLock(); // retry without options (older browsers)
            if (q && typeof q.catch === "function") q.catch(() => { /* free-look keeps working */ });
          } catch { /* pointer lock unavailable — free-look + Z/X turn keep working */ }
        });
      }
    } catch {
      try { cv.requestPointerLock(); } catch { /* unsupported — fallbacks keep working */ }
    }
  };
  attempt();
}
