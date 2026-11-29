/* mirrors SeasonEnv's per-frame colour math (no WebGL) — prints the polyfork
 * day/sunset/night moods the arena will show at each pinned clock */
import * as THREE from "three";
import { nightFactor } from "../src/lib/game/sim";
const pal = { skyDay: 0x5aa9f0, skyDusk: 0x2c3f7a, skyNight: 0x070c1a, fogDay: 0xdcecf8, fogNight: 0x121a2e, fogDusk: 0xf7a86a, sunDay: 0xfff4e2, sunDusk: 0xffb46a, sunNight: 0x9dc0ff };
const hex = (c: THREE.Color) => "#" + c.getHexString();
const PI2 = Math.PI * 2;
const DAY = new THREE.Color(pal.skyDay), DUSK = new THREE.Color(pal.skyDusk), DUSK_HOR = new THREE.Color(pal.fogDusk),
      NIGHT = new THREE.Color(pal.skyNight), FOG_DAY = new THREE.Color(pal.fogDay), FOG_NIGHT = new THREE.Color(pal.fogNight),
      SUN_DAY = new THREE.Color(pal.sunDay), SUN_DUSK = new THREE.Color(pal.sunDusk), SUN_NIGHT = new THREE.Color(pal.sunNight);
const sky = new THREE.Color(), horizon = new THREE.Color(), sun = new THREE.Color();
for (const [label, clock] of [["NOON 0.50", 0.5], ["SUNSET 0.62", 0.62], ["DUSK-PEAK 0.75", 0.75], ["NIGHT 0.85", 0.85], ["MIDNIGHT 0.00", 0.0]] as const) {
  const n = nightFactor(clock);
  const h = Math.sin(PI2 * (clock - 0.25));
  const dk = Math.max(0, 1 - Math.abs(h) * 3.2);
  sky.copy(DAY).lerp(NIGHT, n);
  if (dk > 0) sky.lerp(DUSK, dk * 0.6);
  horizon.copy(sky).lerp(dk > 0 ? DUSK_HOR : FOG_DAY, 0.42 + dk * 0.45).lerp(FOG_NIGHT, n * (1 - dk * 0.6));
  sun.copy(SUN_DAY).lerp(SUN_DUSK, dk).lerp(SUN_NIGHT, n);
  console.log(`${label}  n=${n.toFixed(2)} dk=${dk.toFixed(2)}  sky=${hex(sky)}  horizon/fog=${hex(horizon)}  sun=${hex(sun)}`);
}
