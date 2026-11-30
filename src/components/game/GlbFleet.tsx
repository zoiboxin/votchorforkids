"use client";
/* 🚗 GlbFleet — draws every GLB-bodied car on a SEASON arena (the town draws the same cars in
 * WorldView's GlbCars). Types it covers: the yellow cab (10), the bus (4) and jeep (5) through the
 * shop-kit aliases, and every 🏪 shop garage ride (12-31). Kit bodies (0-3, 6-9) stay in SeasonCars.
 * The slug table lives in lib/game/fleet.ts so the parity contract test reads the same truth. */
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { GameEngine } from "@/lib/game/engine";
import { glbSlugFor } from "@/lib/game/fleet";
import { isKitType } from "@/lib/game/cars/kit";
import { loadVehicle, spawnVehicle, useVehicles, vehicleReady, type VehicleKind } from "@/lib/game/glbVehicles";
import { nightFactor } from "@/lib/game/sim";
import { makeCarLamps, setHeadlightNight } from "./headlights";

interface Rig {
  src: "park" | "traffic";
  i: number;
  obj: THREE.Group;
  wheels: THREE.Object3D[];
  wheelR: number;
  beams: THREE.Object3D[];
  spin: number;
  lastX: number;
  lastZ: number;
}

/** the GLB slug for a season car, or null when a kit body (or nothing) draws it */
function slugOf(t: number): string | null {
  if (isKitType(t)) return null;
  const s = glbSlugFor(t, true);
  return s && s !== "hearse" ? s : null;
}

export function GlbFleet({ engine, terrain, clockRef }: {
  engine: GameEngine;
  terrain: (x: number, z: number) => number;
  clockRef: React.MutableRefObject<number>;
}) {
  const vVer = useVehicles();
  const cars = engine.world.cars;
  const fleetN = cars.length; // a shop purchase appends a car: rebuild the rigs
  useEffect(() => {
    const kinds = new Set<string>();
    for (const c of cars) { const s = slugOf(c.t); if (s) kinds.add(s); }
    for (const t of engine.traffic) { const s = slugOf(t.t); if (s) kinds.add(s); }
    for (const k of kinds) void loadVehicle(k as VehicleKind).catch(() => { /* stays hidden */ });
  }, [engine, cars, fleetN]);

  const rigs = useMemo<Rig[]>(() => {
    const out: Rig[] = [];
    const build = (slug: string, src: "park" | "traffic", i: number, x: number, z: number) => {
      if (!vehicleReady(slug as VehicleKind)) return;
      const r = spawnVehicle(slug as VehicleKind);
      if (!r) return;
      const beams = makeCarLamps(r.root);
      out.push({ src, i, obj: r.root, wheels: r.wheels, wheelR: r.wheelR, beams, spin: 0, lastX: x, lastZ: z });
    };
    cars.forEach((c, i) => { const s = slugOf(c.t); if (s) build(s, "park", i, c.x, c.z); });
    engine.traffic.forEach((t, i) => { const s = slugOf(t.t); if (s) build(s, "traffic", i, t.x, t.z); });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, cars, vVer, fleetN]);

  useFrame((_, dtRaw) => {
    if (!rigs.length) return;
    const dt = Math.min(0.05, Math.max(0.001, dtRaw));
    const d = engine.drive;
    const nf = nightFactor(clockRef.current);
    setHeadlightNight(nf);
    for (const k of rigs) {
      let x: number, z: number, rot: number, lit = false;
      if (k.src === "park") {
        const c = cars[k.i];
        if (!c) continue;
        if (d && d.ci === k.i) {
          x = d.vx; z = d.vz; rot = d.vrot;
          k.spin = -d.spin;
          lit = nf > 0.14 && (d.lights ?? true);
        } else if (engine.botDriven.has(k.i)) {
          x = c.x; z = c.z; rot = c.rot;
          k.spin += Math.hypot(c.x - k.lastX, c.z - k.lastZ) / k.wheelR;
          lit = nf > 0.14;
        } else if (engine.remoteDriven.has(k.i)) {
          x = c.x; z = c.z; rot = c.rot;
          k.spin += Math.hypot(c.x - k.lastX, c.z - k.lastZ) / k.wheelR;
          lit = engine.remoteDriven.get(k.i)!.lights && nf > 0.14;
        } else { x = c.x; z = c.z; rot = c.rot; }
      } else {
        const t = engine.traffic[k.i];
        if (!t) continue;
        x = t.x; z = t.z; rot = t.rot;
        k.spin += (t.sp * t.r * dt) / k.wheelR;
        lit = nf > 0.14;
      }
      k.lastX = x; k.lastZ = z;
      k.obj.position.set(x, terrain(x, z), z);
      k.obj.rotation.y = rot;
      for (const w of k.wheels) w.rotation.x = k.spin;
      if (k.beams[0] && k.beams[0].visible !== lit) for (const b of k.beams) b.visible = lit;
    }
  });
  return (
    <group>
      {rigs.map((k, i) => <primitive object={k.obj} key={i} />)}
    </group>
  );
}
