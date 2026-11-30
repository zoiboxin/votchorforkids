/* ---------------- 🛡 abusive-language engine ----------------
 * Pure functions (no db / socket) so they are unit-testable.
 *
 * What the old filter missed: it only matched the EXACT word between
 * non-letters, so "fucking", "shitty", "f u c k", "f.u.c.k", "fuuuck",
 * "sh!t", "f*ck", accented / lookalike letters and zero-width tricks all
 * sailed through. This version normalises the text first, then matches
 * tokens with suffix tolerance, and joins spaced-out letters.
 *
 * Words are NOT matched as raw substrings (that flags "class", "assist",
 * "grape", "Scunthorpe"). Only a short STRONG list is matched inside a
 * token, because those never occur inside innocent words.
 */
export interface WordRule { word: string; action: string }
export interface Hit { word: string; action: string }

/* starter list — block = never broadcast (strike), flag = broadcast + admin review */
export const SEED_BLOCK = [
  // English profanity & slurs
  "fuck", "shit", "bitch", "asshole", "cunt", "dick", "bastard", "nigger", "nigga", "faggot", "fag", "whore", "slut",
  "retard", "rape", "rapist", "motherfucker", "bullshit", "dumbass", "jackass", "dipshit", "pussy", "cock", "twat",
  "wanker", "prick", "tranny", "kike", "spic", "chink", "coon", "paki", "pedo", "pedophile", "molest", "porn", "cum",
  "jerkoff", "blowjob", "handjob", "dildo",
  // harassment / self-harm encouragement (phrases)
  "kill yourself", "kys", "go die", "hang yourself", "drink bleach", "end yourself", "nobody likes you",
  "i will kill you", "i will find you", "i know where you live", "commit suicide", "slit your wrists",
  // Hindi / Hinglish abuse
  "madarchod", "maderchod", "bhenchod", "behenchod", "bhosdike", "bhosdi", "chutiya", "chutiye", "gandu", "randi",
  "harami", "haramzada", "lund", "loda", "lauda", "chut", "gaand", "kamina", "kutta", "kutiya", "saala", "bhadwa",
  "bhadwe", "behnchod",
];
export const SEED_FLAG = [
  "idiot", "moron", "stupid", "dumb", "loser", "ugly", "fatso", "shut up", "stfu", "trash player", "uninstall",
  "scum", "boobs", "freak", "creep", "hate you", "hell", "damn", "crap", "piss", "bloody", "wtf", "lmfao",
];
/** words that stay too short / too common to strike on their own unless they are the WHOLE token */
const WHOLE_TOKEN_ONLY = new Set(["mc", "bc", "cum", "cock", "dick", "coon", "fag", "chut", "lund", "loda", "hell", "damn", "crap", "piss", "saala", "boobs", "freak", "creep", "scum", "dumb", "bloody", "wtf", "lmfao"]);
/** strong stems — profane enough to match INSIDE a longer token ("fucking", "bullshit", "motherfucker") */
const STRONG = ["fuck", "shit", "nigg", "fagg", "cunt", "bitch", "whore", "asshole", "bastard", "pussy", "wanker", "madarchod", "maderchod", "bhenchod", "behenchod", "bhosdike", "chutiya"];
const STRONG_EXEMPT = ["shiitake", "shitake", "shitzu", "shihtzu", "scunthorpe", "niggle", "niggling", "niggard", "pussywillow"];
const SUFFIXES = new Set(["s", "es", "ed", "d", "er", "ers", "ing", "in", "y", "ie", "ies", "ish", "head", "face", "hole", "wit", "tard", "bag", "ist", "ists", "ly"]);

/* lookalike letters (Cyrillic / Greek / fullwidth fold via NFKD) → latin */
const HOMO: Record<string, string> = {
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x", "і": "i", "ј": "j", "ѕ": "s", "ԁ": "d", "һ": "h", "к": "k", "м": "m", "т": "t", "в": "b", "н": "h",
  "α": "a", "ο": "o", "ν": "v", "ρ": "p", "ι": "i", "κ": "k", "τ": "t", "ε": "e", "υ": "u", "β": "b",
};
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "@": "a", "5": "s", "$": "s", "7": "t", "8": "b", "9": "g" };

/** lower-case, strip accents / zero-width chars, fold lookalikes and leetspeak */
export function normalizeText(raw: string): string {
  let t = raw.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[\u200B-\u200F\u2060\uFEFF\u00AD\u202A-\u202E]/g, "").toLowerCase();
  let out = "";
  for (const ch of t) out += HOMO[ch] ?? ch;
  // "sh!t" / "sh|t" / "f+ck" inside a word are letters, not punctuation
  out = out.replace(/(?<=[a-z])[!|](?=[a-z])/g, "i").replace(/(?<=[a-z])\+(?=[a-z])/g, "t");
  t = "";
  for (const ch of out) t += LEET[ch] ?? ch;
  return t;
}
const collapseRuns = (s: string, keep: number) => s.replace(/(.)\1{2,}/g, (_, c: string) => c.repeat(keep)); // runs of 3+ → `keep`
const squeeze = (s: string) => s.replace(/(.)\1+/g, "$1");

function tokenMatches(tok: string, w: string): boolean {
  if (!tok || !w) return false;
  const stems = w.endsWith("e") ? [w, w.slice(0, -1)] : [w];
  for (const st of stems) {
    if (tok === st) return true;
    if (tok.startsWith(st) && SUFFIXES.has(tok.slice(st.length))) return true;
  }
  return false;
}
/** "f*ck", "sh#t" — a masked letter matches any single character */
function maskMatches(tok: string, w: string): boolean {
  if (tok.length !== w.length || !/[*#%_]/.test(tok)) return false;
  let fixed = 0;
  for (let i = 0; i < w.length; i++) {
    if (/[*#%_]/.test(tok[i])) continue;
    if (tok[i] !== w[i]) return false;
    fixed++;
  }
  return fixed >= 2 && fixed >= w.length - 2;
}
/** join runs of 1-2 letter tokens ("f u c k", "f.u.c.k", "fu ck") so spacing can't hide a word */
function joinedTokens(tokens: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    let acc = "", shortCount = 0, nonShort = 0;
    for (let j = i; j < Math.min(tokens.length, i + 6); j++) {
      const t = tokens[j];
      if (t.length <= 2) shortCount++; else nonShort++;
      if (nonShort > 1 || acc.length + t.length > 14) break;
      acc += t;
      if (j > i && shortCount >= 1 && acc.length >= 3) out.push(acc);
    }
  }
  return out;
}

/** scan `msg` against the rule list; `block` rules win over `flag` rules */
export function scanText(msg: string, rules: WordRule[]): Hit | null {
  const norm = normalizeText(msg);
  const maskTokens = norm.split(/\s+/).filter((t) => /[*#%_]/.test(t));
  const plain = norm.split(/[^a-z0-9]+/).filter(Boolean);
  const candidates = new Set<string>(plain);
  for (const t of joinedTokens(plain)) candidates.add(t);
  const phraseText = " " + plain.join(" ") + " ";
  const phraseSqueezed = " " + squeeze(plain.join(" ")) + " ";
  let flagHit: Hit | null = null;
  for (const { word, action } of rules) {
    const w = normalizeText(word).trim();
    if (!w) continue;
    let hit = false;
    if (w.includes(" ")) {
      // phrase — word boundaries, tolerant of stretched letters
      hit = phraseText.includes(" " + w + " ") || phraseSqueezed.includes(" " + squeeze(w) + " ");
    } else {
      const wsq = squeeze(w);
      const strong = STRONG.includes(w) && !WHOLE_TOKEN_ONLY.has(w);
      for (const tok of candidates) {
        const variants = [tok, collapseRuns(tok, 1), collapseRuns(tok, 2)];
        if (wsq.length >= 4) variants.push(squeeze(tok));
        for (const v of variants) {
          if (tokenMatches(v, w) || (wsq.length >= 4 && tokenMatches(v, wsq))) { hit = true; break; }
          if (strong && v.includes(w) && !STRONG_EXEMPT.some((x) => v.includes(x))) { hit = true; break; }
        }
        if (hit) break;
      }
      if (!hit && w.length >= 4) hit = maskTokens.some((t) => maskMatches(t, w));
    }
    if (!hit) continue;
    if (action === "block") return { word, action };
    flagHit ??= { word, action };
  }
  return flagHit;
}
