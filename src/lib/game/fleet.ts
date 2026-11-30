import { isKitType } from "./cars/kit";
import { HEARSE_TYPE, TAXI_TYPE, VEHICLE_GLB } from "./constants";
/* ---------------- 🚗 the vehicle fleet: which renderer draws which body ----------------
 * One table, read by BOTH the renderers (SeasonCars draws "kit", GlbFleet draws "glb") and the
 * season-parity contract test, so a car type can never exist in the world without a body to see.
 *
 *   kit  = a polyfork Retro-Cars-Kit parametric body (types 0-3, 6-9)
 *   glb  = a real GLB model: the yellow cab (10), the phantom hearse (11), the 🏪 shop garage (12-31)
 *          and, on season arenas, the city bus (4) and jeep (5), which the kit has no body for
 *          (the town island still draws them procedurally)
 */
/** the free-fleet bodies every map must offer: parked rows, taxi rank and ring traffic */
export const FREE_FLEET_TYPES: readonly number[] = [0, 1, 2, 3, 6, 7, 8, 9, 4, 5, TAXI_TYPE];
/** season arenas draw the bus and jeep from these shop-kit GLBs */
export const SEASON_GLB_ALIAS: Readonly<Record<number, string>> = {
  4: "campus-shuttle-bus-27dcaa",
  5: "scout-jeep-c02efe",
};
/** the GLB slug that draws vehicle type `t`, or null when it is not a GLB body ("cab" / "hearse" are loader keys) */
export function glbSlugFor(t: number, seasonal: boolean): string | null {
  if (t === TAXI_TYPE) return "cab";
  if (t === HEARSE_TYPE) return "hearse";
  if (seasonal && SEASON_GLB_ALIAS[t]) return SEASON_GLB_ALIAS[t];
  return VEHICLE_GLB[t] ?? null;
}
/** which renderer draws vehicle type `t` on a season arena (null = nothing: an invisible, solid car) */
export function seasonCarRenderer(t: number): "kit" | "glb" | null {
  if (isKitType(t)) return "kit";
  return glbSlugFor(t, true) ? "glb" : null;
}
/** do season arenas draw the airport planes the engine simulates on the capital lawn? */
export const SEASON_RENDERS_PLANES = false;
