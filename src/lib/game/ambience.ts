/* 🔈 SEASON AMBIENCE: the quiet background of every arena, as pure data.
 * Each profile is a few continuous noise BEDS (wind, surf, crowd, hum...) plus random one-shot ELEMENTS
 * (birds, owls, bells, gulls...) with a rate per minute by day and by night. audio.ts synthesises both
 * at a very low level on the music bus; the engine picks the profile from the map id.
 * Kept free of any audio code so tests can check that every season has a soundscape. */
export type AmbEvent =
  | "bird" | "owl" | "crow" | "wolf" | "gull" | "eagle" | "loon" | "frog" | "cricket" | "cicada" | "rooster" | "moo" | "dog" | "woodpecker"
  | "bell" | "templeBell" | "chime" | "jingle" | "creak" | "clink" | "hammer" | "horn" | "carHorn" | "siren" | "crossing" | "drum" | "gong"
  | "pluck" | "harp" | "musicBox" | "whistle" | "cheer" | "jet" | "announce" | "clack" | "thunder" | "flute" | "goatBell";
export interface AmbBed {
  /** centre / cutoff Hz */ f: number;
  q: number;
  type: "bandpass" | "lowpass" | "highpass";
  /** gust / swell rate in Hz (0 = steady) */ lfo: number;
  /** 0..1 depth of that swell */ depth: number;
  /** base loudness (very low on purpose) */ level: number;
  /** optional steady machine hum in Hz */ hum?: number;
  /** how much louder at night (1 = same) */ night?: number;
}
export interface AmbProfile {
  beds: AmbBed[];
  /** [event, per minute by day, per minute by night] */
  events: [AmbEvent, number, number][];
}
/* shared bed recipes */
const WIND = (level: number, f = 520): AmbBed => ({ f, q: 0.55, type: "bandpass", lfo: 0.11, depth: 0.55, level });
const HOWL = (level: number): AmbBed => ({ f: 880, q: 5, type: "bandpass", lfo: 0.07, depth: 0.8, level });
const BREEZE = (level: number): AmbBed => ({ f: 700, q: 0.4, type: "bandpass", lfo: 0.09, depth: 0.4, level });
const SURF = (level: number): AmbBed => ({ f: 380, q: 0.5, type: "lowpass", lfo: 0.085, depth: 0.85, level });
const CITY = (level: number): AmbBed => ({ f: 260, q: 0.5, type: "lowpass", lfo: 0.05, depth: 0.25, level, hum: 58 });
const CROWD = (level: number): AmbBed => ({ f: 700, q: 0.6, type: "bandpass", lfo: 0.2, depth: 0.35, level });
const STREAM = (level: number): AmbBed => ({ f: 1800, q: 0.7, type: "bandpass", lfo: 0.4, depth: 0.2, level });

export const AMBIENCE: Record<string, AmbProfile> = {
  // the lobby town while you wait for the drop
  lobby: { beds: [BREEZE(0.022)], events: [["bird", 5, 0.5], ["bell", 0.6, 0.3], ["cricket", 0, 5]] },
  // ❄ S1: a little wind over the snow, sleigh bells far off, an owl after dark
  s1: { beds: [WIND(0.034, 480), HOWL(0.006)], events: [["jingle", 1.2, 0.8], ["owl", 0.2, 1.8], ["chime", 0.5, 0.4], ["creak", 0.4, 0.6]] },
  // 🎃 S2: thin cold wind, a tolling bell, crows by day and wolves and owls by night
  s2: { beds: [WIND(0.03, 420), HOWL(0.007)], events: [["owl", 0.6, 3], ["wolf", 0.1, 1.1], ["crow", 2, 0.5], ["templeBell", 0.5, 0.9], ["creak", 1, 2]] },
  // 🇨🇱 S3 Fiestas Patrias: warm breeze, birds, a guitar strum, a dog and a faraway cheer
  s3: { beds: [BREEZE(0.02), CROWD(0.006)], events: [["bird", 6, 0.5], ["pluck", 1.2, 0.8], ["dog", 0.6, 0.5], ["cheer", 0.5, 0.4], ["cricket", 0, 5]] },
  // 🏕 S4 Campground & Lake: water lapping, birds, a loon, frogs and crickets at night
  s4: { beds: [SURF(0.016), BREEZE(0.014)], events: [["bird", 6, 0.3], ["loon", 0.5, 0.7], ["frog", 0.3, 5], ["cricket", 0, 8], ["owl", 0.1, 1.6], ["woodpecker", 0.6, 0]] },
  // 🚂 S5 Countryside Railway: breeze, birds, a far train horn
  s5: { beds: [BREEZE(0.02), WIND(0.01)], events: [["bird", 5, 0.4], ["horn", 0.5, 0.35], ["crossing", 0.3, 0.2], ["cricket", 0, 7], ["moo", 0.3, 0]] },
  // 🛹 S6 Skatepark: city hum, crows, a whistle and a distant car horn
  s6: { beds: [CITY(0.018), BREEZE(0.01)], events: [["crow", 1.3, 0.4], ["whistle", 0.5, 0.2], ["carHorn", 0.6, 0.5], ["cheer", 0.3, 0.1], ["clack", 1.6, 0.4]] },
  // 🏗 S7 Construction Site: machine hum, hammering, wind through the frames
  s7: { beds: [CITY(0.024), WIND(0.014)], events: [["hammer", 4, 0.5], ["clink", 2.5, 0.8], ["horn", 0.3, 0.15], ["crow", 0.6, 0.3]] },
  // 🌊 S8 Coast & Boardwalk: surf, gulls, a sea breeze
  s8: { beds: [SURF(0.034), BREEZE(0.01)], events: [["gull", 4.5, 0.6], ["bell", 0.4, 0.3], ["cheer", 0.2, 0.05], ["cricket", 0, 3]] },
  // 🏔 S9 Alpine & Snow: the biggest wind, an eagle, a cowbell far down the valley
  s9: { beds: [WIND(0.04, 560), HOWL(0.01)], events: [["eagle", 0.8, 0.1], ["goatBell", 0.8, 0.3], ["wolf", 0, 0.7], ["creak", 0.3, 0.4]] },
  // 🏟 S10 Stadium: a crowd murmur, whistles and a swell of cheering
  s10: { beds: [CROWD(0.02), CITY(0.008)], events: [["cheer", 1.2, 0.6], ["whistle", 1.0, 0.5], ["announce", 0.5, 0.3], ["drum", 0.7, 0.3]] },
  // 🤠 S11 Frontier Town: dry desert wind, creaking signs, a coyote
  s11: { beds: [WIND(0.028, 600), HOWL(0.006)], events: [["creak", 2.2, 1.4], ["crow", 0.8, 0.1], ["wolf", 0, 1.1], ["cricket", 0, 6], ["pluck", 0.3, 0.3]] },
  // 💀 S12 Día de Muertos: soft wind, church bells, a guitar, an owl
  s12: { beds: [BREEZE(0.02), WIND(0.01)], events: [["bell", 0.9, 0.9], ["pluck", 1.1, 1.0], ["owl", 0.2, 1.8], ["drum", 0.3, 0.4], ["cricket", 0, 6]] },
  // 🔩 S13 Salvage Commons: metal clinks, a generator hum, wind through scrap
  s13: { beds: [CITY(0.022), WIND(0.02, 460)], events: [["clink", 3, 1], ["creak", 1.5, 1.5], ["crow", 1, 0.2], ["hammer", 0.8, 0.2], ["dog", 0.3, 0.4]] },
  // 🐄 S14 Cozy Farm: birds, a rooster, cows and a gentle breeze
  s14: { beds: [BREEZE(0.022)], events: [["bird", 6, 0.4], ["rooster", 0.7, 0.05], ["moo", 0.8, 0.2], ["dog", 0.4, 0.3], ["cricket", 0, 8], ["owl", 0, 1]] },
  // 🗼 S15 Little Tokyo: street hum, cicadas, a crossing chime, a temple bell
  s15: { beds: [CITY(0.02)], events: [["cicada", 2.2, 0.2], ["crossing", 0.8, 0.5], ["templeBell", 0.3, 0.3], ["crow", 0.8, 0.3], ["carHorn", 0.2, 0.1]] },
  // 🌲 S16 Nature & Forest: leaves, a stream, many birds, a woodpecker, an owl
  s16: { beds: [BREEZE(0.024), STREAM(0.007)], events: [["bird", 10, 0.6], ["woodpecker", 1.2, 0], ["owl", 0.1, 2.2], ["cricket", 0, 9], ["frog", 0.2, 3]] },
  // 🗽 S17 New York: traffic hum, horns, a distant siren
  s17: { beds: [CITY(0.03)], events: [["carHorn", 3.5, 2.2], ["siren", 0.7, 1.0], ["crow", 0.4, 0.2], ["clink", 0.5, 0.3]] },
  // 🏰 S18 Medieval Village: wind, a church bell, a blacksmith, a rooster, crows
  s18: { beds: [BREEZE(0.02), WIND(0.01)], events: [["bell", 0.7, 0.4], ["hammer", 1.8, 0.2], ["rooster", 0.6, 0.05], ["crow", 1.2, 0.5], ["owl", 0, 1.4]] },
  // 📖 S19 Storybook Sandbox: wind chimes, a music box, birds
  s19: { beds: [BREEZE(0.018)], events: [["chime", 3, 2], ["musicBox", 1.8, 2.4], ["bird", 5, 0.4], ["cricket", 0, 4]] },
  // 🏺 S20 Ancient Egypt: dry desert wind, far drums, a reed flute, a jackal at night
  s20: { beds: [WIND(0.03, 640), HOWL(0.005)], events: [["drum", 0.9, 0.7], ["flute", 0.7, 0.8], ["wolf", 0, 0.9], ["cicada", 0.7, 0], ["cricket", 0, 5], ["bird", 0.8, 0]] },
  // ⚡ S21 Olympus: high airy wind, a lyre, an eagle, thunder far off
  s21: { beds: [WIND(0.026, 760), HOWL(0.007)], events: [["harp", 1.5, 1.2], ["eagle", 0.8, 0.2], ["thunder", 0.35, 0.45], ["bird", 2, 0.2], ["chime", 0.5, 0.5]] },
  // 🐉 S22 Three Kingdoms: war drums, a gong, wind, crows
  s22: { beds: [WIND(0.022, 500), CROWD(0.004)], events: [["drum", 1.4, 1.2], ["gong", 0.3, 0.3], ["crow", 1.4, 0.5], ["flute", 0.4, 0.4], ["horn", 0.2, 0.3]] },
  // 🏝 S23 Mediterranean Island: soft surf, cicadas, gulls, goat bells
  s23: { beds: [SURF(0.024), BREEZE(0.012)], events: [["cicada", 3, 0.2], ["gull", 2.5, 0.3], ["goatBell", 0.9, 0.2], ["bell", 0.4, 0.3], ["cricket", 0, 7]] },
  // ✈ S24 Airport: a jet passing, runway hum, a terminal chime
  s24: { beds: [CITY(0.024), WIND(0.014)], events: [["jet", 1.1, 0.7], ["announce", 0.9, 0.7], ["carHorn", 0.4, 0.2], ["bird", 0.8, 0]] },
  // 🗿 S25 Easter Island: strong ocean wind, surf, gulls
  s25: { beds: [WIND(0.034, 540), SURF(0.026), HOWL(0.008)], events: [["gull", 2.2, 0.3], ["drum", 0.2, 0.3], ["wolf", 0, 0.4]] },
  // 🛣 S26 Roadside Americana: a far truck, cicadas and crickets, a neon buzz
  s26: { beds: [CITY(0.014), BREEZE(0.012)], events: [["horn", 0.8, 0.8], ["carHorn", 0.8, 0.4], ["cicada", 1.8, 0.2], ["cricket", 0, 7], ["clink", 0.4, 0.3], ["jet", 0.2, 0.1]] },
  // 🎎 S27 Medieval Japan: bamboo wind, a temple bell, cicadas, a bamboo clack, crows
  s27: { beds: [BREEZE(0.024), WIND(0.01, 640)], events: [["templeBell", 0.7, 0.7], ["clack", 1.2, 0.6], ["cicada", 2, 0.1], ["crow", 1, 0.4], ["bird", 3, 0.3], ["flute", 0.4, 0.4]] },
};
/** the profile for a map id ("lobby" or "s1".."s27") */
export function ambienceFor(mapId: string): AmbProfile | null { return AMBIENCE[mapId] ?? null; }
