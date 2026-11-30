import { scanText, SEED_BLOCK, SEED_FLAG } from "./filter";
import { createServer } from "http";
import { Server } from "socket.io";
import { Database } from "bun:sqlite";
import { join } from "path";

/* 💬 7Nights global chat relay — the lobby's real-time messaging backbone.
 *
 * Every connected soul (any browser tab, any player) joins one room here:
 *   • history is PERSISTED in SQLite (chat.db beside this file) — messages
 *     survive page refreshes, reconnects AND relay restarts; everything
 *     older than 7 days is pruned, so the lobby keeps a rolling week of
 *     chatter (at least 7 days, bounded by ROW_CAP so the db stays tiny)
 *   • late joiners are caught up with the newest REPLAY_CAP stored lines
 *     (they open the panel pre-seen); GET /history?limit=N serves raw JSON
 *   • every "chat:send" is sanitized, flood-guarded and broadcast to ALL
 *     clients — including the sender's own echo — so everyone's messages
 *     appear in the same live stream
 *   • presence count rides along so the lobby can show "N souls online"
 *
 * 🛡️ CPANEL MODERATION (used by the /cpanel_app admin panel via the Next.js
 * server proxy, guarded by the shared x-admin-key secret):
 *   • banned_words  — abusive-language filter; "block" = never broadcast
 *     (sender gets a strike — 3 strikes in 10 min auto-mute 30 min),
 *     "flag" = broadcast but stored flagged for admin review
 *   • muted_players — name muted until an epoch (can't send; told why)
 *   • chat_banned   — name banned from chat entirely
 *   • flagged messages land ONLY in the db (never replayed to players),
 *     visible on the admin Chat Monitor
 *   • /admin/* HTTP endpoints (PORT 3004 — see below) let the cpanel delete
 *     messages, broadcast a NightLine announcement and manage moderation live
 *
 * TWO PORTS: socket.io owns the ENTIRE ":3003" surface (engine.io claims
 * every path when the socket path is "/" — plain HTTP answers would die as
 * "Transport unknown"). The plain-HTTP surface (GET /history + the cpanel
 * /admin/* endpoints) therefore listens on its OWN port :3004, called only
 * by the Next.js server (never by browsers).
 *
 * Started on its own port (3003). The lobby reaches it ONLY through the Caddy
 * gateway as /?XTransformPort=3003 — the socket path must stay "/" so Caddy
 * can forward it. Run with `bun run dev` (bun --hot restarts on edits). */

interface ChatMsg {
  id: string;
  name: string;
  msg: string;
  ts: number;
  flagged?: number; // 1 = caught by the word filter (db-only, never broadcast)
}

/* ---------- persistent history (SQLite — survives refreshes & restarts) ---------- */

const RETENTION_MS = 7 * 24 * 60 * 60 * 1000; // keep AT LEAST 7 days of chat
const ROW_CAP = 5000; // hard row ceiling so the db can never balloon
const HISTORY_CAP = 1000; // in-memory mirror for instant replay
const REPLAY_CAP = 300; // lines replayed to a (re)connecting soul
const MAX_NAME = 24;
const MAX_MSG = 120;

/* ---------- moderation constants ---------- */

/** shared secret with src/lib/chat-admin.ts (Next server proxies /admin/*) */
const ADMIN_KEY = process.env.CHAT_ADMIN_KEY || "7nights-cpanel-chat-key-v1";

const STRIKE_WINDOW_MS = 10 * 60 * 1000; // strikes counted in rolling 10 min
const STRIKE_LIMIT = 3; // strikes before the auto-mute
const AUTO_MUTE_MS = 30 * 60 * 1000; // the strike punish: 30 min silence
const REPORT_WINDOW_MS = 30 * 60 * 1000; // reports older than this stop counting
const REPORT_MUTE_AT = 3; // distinct reporters before the auto-mute
const REPORT_MUTE_MS = 15 * 60 * 1000;
const REPORT_MUTE_REASON = "Muted: reported by several players for abusive behavior";
const REPORT_PER_MIN = 5; // per socket — stops report spam
const reportRate = new Map<string, number[]>();
const REPORT_REASONS = new Set(["harassment", "hate", "threat", "spam", "other"]);
const AUTO_MUTE_REASON = "Auto-muted: repeated abusive language";

const CHAT_PORT = 3003; // socket.io surface — clients reach it via Caddy
const ADMIN_PORT = 3004; // plain-HTTP surface — Next server proxy only

const db = new Database(join(import.meta.dir, "chat.db"));
db.exec("PRAGMA journal_mode = WAL;");
db.exec(
  "CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, name TEXT NOT NULL, msg TEXT NOT NULL, ts INTEGER NOT NULL)"
);
db.exec("CREATE INDEX IF NOT EXISTS idx_messages_ts ON messages(ts)");
/* 🛡️ flagged column — added safely for dbs created before moderation existed */
try {
  db.exec("ALTER TABLE messages ADD COLUMN flagged INTEGER NOT NULL DEFAULT 0");
} catch {
  /* column already exists */
}

db.exec(
  "CREATE TABLE IF NOT EXISTS banned_words (word TEXT PRIMARY KEY, action TEXT NOT NULL DEFAULT 'block', created_at INTEGER NOT NULL)"
);
db.exec(
  "CREATE TABLE IF NOT EXISTS muted_players (name TEXT PRIMARY KEY, until INTEGER NOT NULL, reason TEXT)"
);
db.exec(
  "CREATE TABLE IF NOT EXISTS chat_banned (name TEXT PRIMARY KEY, reason TEXT, at INTEGER NOT NULL)"
);

/* starter abusive-language filter — the admin extends it from /cpanel_app.
 * Seeds are merged ONCE per SEED_VERSION (INSERT OR IGNORE), so existing
 * databases pick up new starter words without re-adding words an admin
 * deliberately removed later, and without overriding admin-chosen actions. */
const SEED_VERSION = 2;
db.exec("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)");
const seedRow = db.query("SELECT v FROM meta WHERE k = 'seed_version'").get() as { v: string } | null;
if (!seedRow || Number(seedRow.v) < SEED_VERSION) {
  const ins = db.query("INSERT OR IGNORE INTO banned_words (word, action, created_at) VALUES (?, ?, ?)");
  for (const w of SEED_BLOCK) ins.run(w, "block", Date.now());
  for (const w of SEED_FLAG) ins.run(w, "flag", Date.now());
  db.run("INSERT OR REPLACE INTO meta (k, v) VALUES ('seed_version', ?)", [String(SEED_VERSION)]);
  console.log(`chat filter seeds v${SEED_VERSION} merged (${SEED_BLOCK.length} block + ${SEED_FLAG.length} flag words)`);
}
db.exec(
  "CREATE TABLE IF NOT EXISTS chat_reports (msg_id TEXT NOT NULL, reporter TEXT NOT NULL, target TEXT NOT NULL, msg TEXT, ts INTEGER NOT NULL, PRIMARY KEY (msg_id, reporter))"
);
/* v2 columns: who reported (display), why, an optional note and the admin's decision.
 * `reporter` now holds the reporter IDENTITY (lower-cased name, else socket id) so the
 * same person on two tabs counts once. */
{
  const have = (db.query("PRAGMA table_info(chat_reports)").all() as { name: string }[]).map((c) => c.name);
  const add = (col: string, ddl: string) => { if (!have.includes(col)) db.exec(`ALTER TABLE chat_reports ADD COLUMN ${ddl}`); };
  add("reporter_name", "reporter_name TEXT");
  add("reason", "reason TEXT");
  add("note", "note TEXT");
  add("status", "status TEXT NOT NULL DEFAULT 'open'");
  add("resolved_at", "resolved_at INTEGER");
  add("resolution", "resolution TEXT");
}
/* drop anything past the 7-day window, then cap the table at ROW_CAP rows */
const prune = () => {
  db.run("DELETE FROM messages WHERE ts < ?", [Date.now() - RETENTION_MS]);
  db.run(
    "DELETE FROM messages WHERE id NOT IN (SELECT id FROM messages ORDER BY ts DESC LIMIT ?)",
    [ROW_CAP]
  );
};

prune();

/* broadcastable mirror — flagged rows NEVER enter this list */
const history: ChatMsg[] = db
  .query("SELECT id, name, msg, ts FROM messages WHERE flagged = 0 ORDER BY ts ASC LIMIT ?")
  .all(HISTORY_CAP) as ChatMsg[];

const push = (name: string, msg: string, flagged = 0): ChatMsg => {
  const m: ChatMsg = {
    id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
    name,
    msg,
    ts: Date.now(),
    flagged,
  };
  if (!flagged) {
    history.push(m);
    if (history.length > HISTORY_CAP) history.splice(0, history.length - HISTORY_CAP);
  }
  db.run("INSERT OR REPLACE INTO messages (id, name, msg, ts, flagged) VALUES (?, ?, ?, ?, ?)", [
    m.id,
    m.name,
    m.msg,
    m.ts,
    flagged,
  ]);
  return m;
};

/* NightLine seed lines — only on a FRESH db, so restarts never duplicate them */
if (history.length === 0 && (db.query("SELECT COUNT(*) AS n FROM messages").get() as { n: number }).n === 0) {
  push("NightLine", "📡 Welcome to the lobby — PLAY queues you into a 100-soul night (AI fills the rest).");
  push("NightLine", "🌐 MULTIPLAYER hosts a room — share the 4-letter code, friends Quick join.");
}

/* roll the 7-day window forward every 5 minutes */
setInterval(prune, 5 * 60 * 1000).unref?.();

/* ---------- moderation helpers ---------- */

const wordRows = () => db.query("SELECT word, action FROM banned_words").all() as { word: string; action: string }[];
const mutedRows = () =>
  (db.query("SELECT name, until, reason FROM muted_players WHERE until > ?").all(Date.now()) as {
    name: string;
    until: number;
    reason: string | null;
  }[]).sort((a, b) => b.until - a.until);
const bannedRows = () =>
  (db.query("SELECT name, reason, at FROM chat_banned ORDER BY at DESC").all() as {
    name: string;
    reason: string | null;
    at: number;
  }[]);

const isMuted = (name: string) => {
  const row = db.query("SELECT until, reason FROM muted_players WHERE name = ?").get(name.toLowerCase()) as
    | { until: number; reason: string | null }
    | null;
  if (!row) return null;
  if (row.until <= Date.now()) {
    db.run("DELETE FROM muted_players WHERE name = ?", [name.toLowerCase()]); // expired — clean up
    return null;
  }
  return row;
};

const isChatBanned = (name: string) => {
  return db.query("SELECT reason FROM chat_banned WHERE name = ?").get(name.toLowerCase()) as
    | { reason: string | null }
    | null;
};

/** abusive-language scan — returns the matching word + its action, or null (engine lives in filter.ts) */
function scanWords(msg: string): { word: string; action: string } | null {
  return scanText(msg, wordRows());
}
/** rolling strike counter per socket — 3 abusive sends in 10 min → auto-mute */
const strikes = new Map<string, number[]>();
function addStrike(socketId: string): number {
  const now = Date.now();
  const list = (strikes.get(socketId) ?? []).filter((t) => now - t < STRIKE_WINDOW_MS);
  list.push(now);
  strikes.set(socketId, list);
  return list.length;
}

/* ---------- plain-HTTP surface (:3004 — history + cpanel admin) ---------- */

const json = (res: import("http").ServerResponse, body: unknown, status = 200) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};

const adminServer = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");

  /* ---------- public endpoints ---------- */
  if (url.pathname === "/history") {
    const limit = Math.min(
      Math.max(Number(url.searchParams.get("limit")) || REPLAY_CAP, 1),
      HISTORY_CAP
    );
    json(res, { ok: true, messages: history.slice(-limit) });
    return;
  }

  /* ---------- 🛡️ cpanel admin endpoints (shared-secret guarded) ---------- */
  if (url.pathname.startsWith("/admin/")) {
    const hdr = req.headers as unknown as Record<string, string | string[] | undefined>;
    const key = Array.isArray(hdr["x-admin-key"]) ? hdr["x-admin-key"][0] : hdr["x-admin-key"];
    if (key !== ADMIN_KEY) {
      json(res, { ok: false, error: "forbidden" }, 403);
      return;
    }
    const readBody = (): Promise<Record<string, unknown>> =>
      new Promise((resolve) => {
        let raw = "";
        req.on("data", (c) => (raw += c));
        req.on("end", () => {
          try {
            resolve(JSON.parse(raw || "{}"));
          } catch {
            resolve({});
          }
        });
      });

    (async () => {
      /* live moderation state snapshot */
      if (req.method === "GET" && url.pathname === "/admin/state") {
        const dayAgo = Date.now() - 86_400_000;
        const msgs = db.query("SELECT COUNT(*) AS n FROM messages WHERE ts > ?").get(dayAgo) as { n: number };
        const flagged = db.query("SELECT COUNT(*) AS n FROM messages WHERE flagged = 1 AND ts > ?").get(dayAgo) as { n: number };
        json(res, {
          ok: true,
          online: soulsOnline(),
          words: wordRows(),
          muted: mutedRows(),
          chatBanned: bannedRows(),
          messages24h: msgs.n,
          flagged24h: flagged.n,
          reportsOpen: (db.query("SELECT COUNT(*) AS n FROM chat_reports WHERE status = 'open'").get() as { n: number }).n,
        });
        return;
      }

      /* player reports, grouped per reported player. ?status=open|resolved|all (default open); ?summary=1 = counters only */
      if (req.method === "GET" && url.pathname === "/admin/reports") {
        const open = (db.query("SELECT COUNT(*) AS n FROM chat_reports WHERE status = 'open'").get() as { n: number }).n;
        if (url.searchParams.get("summary")) {
          const t = db.query("SELECT COUNT(DISTINCT lower(target)) AS n, MAX(ts) AS latest FROM chat_reports WHERE status = 'open'").get() as { n: number; latest: number | null };
          json(res, { ok: true, open, targets: t.n, latest: t.latest ?? 0 });
          return;
        }
        const st = url.searchParams.get("status");
        const status = st === "resolved" || st === "all" ? st : "open";
        type RepRow = {
          rid: number; id: string; reporter: string | null; target: string; msg: string; ts: number;
          reason: string | null; note: string | null; status: string; resolution: string | null; resolvedAt: number | null;
        };
        const rows = db
          .query(
            `SELECT rowid AS rid, msg_id AS id, reporter_name AS reporter, target, msg, ts, reason, note, status, resolution, resolved_at AS resolvedAt
             FROM chat_reports ${status === "all" ? "" : "WHERE status = ?"} ORDER BY ts DESC LIMIT 500`,
          )
          .all(...(status === "all" ? [] : [status])) as RepRow[];
        const byTarget = new Map<string, { target: string; reports: RepRow[] }>();
        for (const r of rows) {
          const k = r.target.toLowerCase();
          const g = byTarget.get(k) ?? { target: r.target, reports: [] as RepRow[] };
          g.reports.push(r);
          byTarget.set(k, g);
        }
        const groups = [...byTarget.entries()].map(([k, g]) => {
          const openRows = g.reports.filter((r) => r.status === "open");
          const reasons: Record<string, number> = {};
          for (const r of openRows) reasons[r.reason ?? "other"] = (reasons[r.reason ?? "other"] ?? 0) + 1;
          return {
            target: g.target,
            open: openRows.length,
            reporters: new Set(g.reports.map((r) => (r.reporter ?? "?").toLowerCase())).size,
            lastTs: g.reports[0]?.ts ?? 0,
            reasons,
            muted: !!isMuted(k),
            banned: !!isChatBanned(k),
            reports: g.reports,
          };
        }).sort((a, b) => b.open - a.open || b.lastTs - a.lastTs);
        json(res, { ok: true, open, groups });
        return;
      }
      /* admin monitor feed — newest first, flagged included */
      if (req.method === "GET" && url.pathname === "/admin/chat") {
        const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 150, 1), 500);
        const rows = db
          .query("SELECT id, name, msg, ts, flagged FROM messages ORDER BY ts DESC LIMIT ?")
          .all(limit) as ChatMsg[];
        json(res, { ok: true, messages: rows.map((r) => ({ ...r, flagged: !!r.flagged })) });
        return;
      }

      const body = await readBody();
      const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

      /* word filter */
      if (url.pathname === "/admin/words" && req.method === "POST") {
        const word = str(body.word, 40).toLowerCase();
        const action = body.action === "flag" ? "flag" : "block";
        if (!word) return json(res, { ok: false, error: "word required" }, 400);
        db.run("INSERT OR REPLACE INTO banned_words (word, action, created_at) VALUES (?, ?, ?)", [word, action, Date.now()]);
        json(res, { ok: true });
        return;
      }
      if (url.pathname === "/admin/words/remove" && req.method === "POST") {
        const word = str(body.word, 40).toLowerCase();
        db.run("DELETE FROM banned_words WHERE word = ?", [word]);
        json(res, { ok: true });
        return;
      }

      /* resolve abuse reports: every open report of `target`, or specific `rids` */
      if (url.pathname === "/admin/reports/resolve" && req.method === "POST") {
        const resolution = body.resolution === "actioned" ? "actioned" : "dismissed";
        const target = str(body.target, MAX_NAME).toLowerCase();
        const rids = Array.isArray(body.rids) ? body.rids.filter((n): n is number => typeof n === "number" && Number.isFinite(n)).slice(0, 200) : [];
        if (!target && rids.length === 0) return json(res, { ok: false, error: "target or rids required" }, 400);
        const now = Date.now();
        let changed = 0;
        if (target) changed += db.run("UPDATE chat_reports SET status = 'resolved', resolution = ?, resolved_at = ? WHERE status = 'open' AND lower(target) = ?", [resolution, now, target]).changes;
        if (rids.length) changed += db.run(`UPDATE chat_reports SET status = 'resolved', resolution = ?, resolved_at = ? WHERE status = 'open' AND rowid IN (${rids.map(() => "?").join(",")})`, [resolution, now, ...rids]).changes;
        json(res, { ok: true, changed });
        return;
      }
      /* chat mute */
      if (url.pathname === "/admin/mute" && req.method === "POST") {
        const name = str(body.name, MAX_NAME).toLowerCase();
        const hours = Math.max(0.05, Math.min(24 * 30, Number(body.hours) || 0.5));
        const reason = str(body.reason, 200) || "Chat restricted by admin";
        if (!name) return json(res, { ok: false, error: "name required" }, 400);
        db.run("INSERT OR REPLACE INTO muted_players (name, until, reason) VALUES (?, ?, ?)", [
          name,
          Date.now() + hours * 3_600_000,
          reason,
        ]);
        json(res, { ok: true });
        return;
      }
      if (url.pathname === "/admin/unmute" && req.method === "POST") {
        const name = str(body.name, MAX_NAME).toLowerCase();
        db.run("DELETE FROM muted_players WHERE name = ?", [name]);
        json(res, { ok: true });
        return;
      }

      /* chat ban */
      if (url.pathname === "/admin/ban" && req.method === "POST") {
        const name = str(body.name, MAX_NAME).toLowerCase();
        const reason = str(body.reason, 200) || "Banned from chat by admin";
        if (!name) return json(res, { ok: false, error: "name required" }, 400);
        db.run("INSERT OR REPLACE INTO chat_banned (name, reason, at) VALUES (?, ?, ?)", [name, reason, Date.now()]);
        json(res, { ok: true });
        return;
      }
      if (url.pathname === "/admin/unban" && req.method === "POST") {
        const name = str(body.name, MAX_NAME).toLowerCase();
        db.run("DELETE FROM chat_banned WHERE name = ?", [name]);
        json(res, { ok: true });
        return;
      }

      /* delete one message everywhere (history mirror + db + every open panel) */
      if (url.pathname === "/admin/delete" && req.method === "POST") {
        const id = str(body.id, 64);
        if (!id) return json(res, { ok: false, error: "id required" }, 400);
        const idx = history.findIndex((m) => m.id === id);
        if (idx >= 0) history.splice(idx, 1);
        db.run("DELETE FROM messages WHERE id = ?", [id]);
        io.emit("chat:delete", { id });
        json(res, { ok: true });
        return;
      }

      /* NightLine system announcement to every soul */
      if (url.pathname === "/admin/broadcast" && req.method === "POST") {
        const message = str(body.message, 140);
        if (!message) return json(res, { ok: false, error: "message required" }, 400);
        const m = push("NightLine", message);
        io.emit("chat:message", m);
        json(res, { ok: true });
        return;
      }

      json(res, { ok: false, error: "not found" }, 404);
    })().catch((e) => {
      console.error("admin endpoint error:", e);
      json(res, { ok: false, error: "internal" }, 500);
    });
    return;
  }

  json(res, { ok: true, service: "7nights-chat" });
});

adminServer.listen(ADMIN_PORT, () => {
  console.log(`🛡️ chat admin surface on :${ADMIN_PORT} — history + cpanel moderation endpoints`);
});

/* ---------- relay (:3003 — engine.io owns the whole surface) ---------- */

const httpServer = createServer();
const io = new Server(httpServer, {
  // DO NOT change the path — Caddy forwards "/" on this port to here
  path: "/",
  cors: { origin: "*", methods: ["GET", "POST"] },
  pingTimeout: 60000,
  pingInterval: 25000,
});

/* light flood guard — 5 messages per 5 seconds per socket */
const RATE_WINDOW_MS = 5000;
const RATE_MAX = 5;
const rate = new Map<string, number[]>();

/* ---------- roster: who is in the lobby right now ----------
 * Sockets announce their display name with chat:hello. The roster the lobby shows
 * (and the online count) are DISTINCT names, so two tabs of one player count once. */
const socketNames = new Map<string, string>(); // socket.id -> display name
const identityOf = (sid: string) => (socketNames.get(sid) ?? sid).toLowerCase();
const soulsOnline = () => {
  const ids = new Set<string>();
  for (const sid of io.sockets.sockets.keys()) ids.add(identityOf(sid));
  return ids.size;
};
function rosterPayload() {
  const seen = new Map<string, string>();
  for (const sid of io.sockets.sockets.keys()) {
    const n = socketNames.get(sid);
    if (n && !seen.has(n.toLowerCase())) seen.set(n.toLowerCase(), n);
  }
  const online = [...seen.values()].sort((a, b) => a.localeCompare(b));
  const rows = db
    .query("SELECT name, MAX(ts) AS ts FROM messages WHERE flagged = 0 AND ts > ? AND name != 'NightLine' GROUP BY name ORDER BY ts DESC LIMIT 60")
    .all(Date.now() - 86_400_000) as { name: string; ts: number }[];
  const recent = rows.filter((r) => !seen.has(r.name.toLowerCase())).slice(0, 30);
  return { online, recent };
}
let rosterTimer: ReturnType<typeof setTimeout> | null = null;
const queueRoster = () => {
  if (rosterTimer) return;
  rosterTimer = setTimeout(() => { rosterTimer = null; io.emit("chat:roster", rosterPayload()); }, 250);
};

io.on("connection", (socket) => {
  console.log(`chat: ${socket.id} joined — ${soulsOnline()} online`);

  /* catch a late joiner up with the newest persisted lines (badge stays clean) */
  socket.emit("chat:history", history.slice(-REPLAY_CAP));
  io.emit("chat:presence", { online: soulsOnline() });
  socket.emit("chat:roster", rosterPayload());
  /* announce / update this socket's display name (abusive names are never listed) */
  socket.on("chat:hello", (raw: unknown) => {
    const body = (raw ?? {}) as { name?: unknown };
    let n = typeof body.name === "string" ? body.name.trim().slice(0, MAX_NAME) : "";
    if (/^night\s*line$/i.test(n)) n = "";
    if (n) { const h = scanWords(n); if (h && h.action === "block") n = ""; }
    if (n) socketNames.set(socket.id, n); else socketNames.delete(socket.id);
    io.emit("chat:presence", { online: soulsOnline() });
    queueRoster();
  });

  /* 📜 load-earlier pagination — the panel asks for the next older batch below
   * a timestamp and we read straight from SQLite, so "previous days" scroll
   * back through the whole 7-day window instead of stopping at the replay
   * tail. Answered via ack: { ok, messages (ascending), hasMore }. */
  const OLDER_BATCH = 150;
  socket.on("chat:older", (raw: unknown, ack?: (res: unknown) => void) => {
    try {
      const body = (raw ?? {}) as { before?: unknown };
      const before =
        typeof body.before === "number" && Number.isFinite(body.before)
          ? body.before
          : Date.now();
      const rows = db
        .query(
          "SELECT id, name, msg, ts FROM messages WHERE flagged = 0 AND ts < ? ORDER BY ts DESC LIMIT ?"
        )
        .all(before, OLDER_BATCH) as ChatMsg[];
      const batch = rows.reverse(); // ascending — the client prepends as-is
      ack?.({ ok: true, messages: batch, hasMore: batch.length === OLDER_BATCH });
    } catch (e) {
      console.error("chat:older failed:", e);
      ack?.({ ok: false, messages: [], hasMore: false });
    }
  });

  socket.on("chat:send", (raw: unknown) => {
    const body = (raw ?? {}) as { name?: unknown; msg?: unknown };
    let name =
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim().slice(0, MAX_NAME)
        : "Guest";
    // 🛡 the official announcer's name is reserved — players can't pose as NightLine
    if (/^night\s*line$/i.test(name)) name = "Guest";
    const msg = typeof body.msg === "string" ? body.msg.trim().slice(0, MAX_MSG) : "";
    if (!msg) return;

    /* an abusive NAME is abuse too — the line is refused until the player renames */
    const nameHit = scanWords(name);
    if (nameHit && nameHit.action === "block") {
      socket.emit("chat:blocked", { word: nameHit.word, name: true, strikes: 0, limit: STRIKE_LIMIT });
      return;
    }
    /* 🛡️ chat-banned souls can't speak at all */
    const ban = isChatBanned(name);
    if (ban) {
      socket.emit("chat:banned", { reason: ban.reason ?? "You are banned from chat." });
      return;
    }

    /* 🛡️ muted souls wait out their sentence */
    const mute = isMuted(name);
    if (mute) {
      socket.emit("chat:muted", { until: mute.until, reason: mute.reason ?? "Chat restricted." });
      return;
    }

    const now = Date.now();
    const stamps = (rate.get(socket.id) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
    if (stamps.length >= RATE_MAX) return; // silently drop floods
    stamps.push(now);
    rate.set(socket.id, stamps);

    /* 🛡️ abusive-language filter — block (strike) or flag (broadcast + review) */
    const hit = scanWords(msg);
    if (hit) {
      const flaggedRow = push(name, msg, 1); // db-only — never broadcast, never replayed
      if (hit.action === "block") {
        const count = addStrike(socket.id);
        if (count >= STRIKE_LIMIT) {
          db.run("INSERT OR REPLACE INTO muted_players (name, until, reason) VALUES (?, ?, ?)", [
            name.toLowerCase(),
            now + AUTO_MUTE_MS,
            AUTO_MUTE_REASON,
          ]);
          strikes.set(socket.id, []);
          socket.emit("chat:muted", { until: now + AUTO_MUTE_MS, reason: AUTO_MUTE_REASON });
          console.log(`chat: ${name} auto-muted 30 min (${count} strikes)`);
        } else {
          socket.emit("chat:blocked", {
            word: hit.word,
            strikes: count,
            limit: STRIKE_LIMIT,
          });
        }
        console.log(`chat: BLOCKED ${name}: ${flaggedRow.msg.slice(0, 40)}… (word: ${hit.word})`);
        return;
      }
      // action === "flag" → let it through but keep the red flag for review
      io.emit("chat:message", { ...flaggedRow, flagged: undefined } as ChatMsg);
      console.log(`chat: FLAGGED ${name}: ${flaggedRow.msg.slice(0, 40)}… (word: ${hit.word})`);
      return;
    }

    const m = push(name, msg);
    io.emit("chat:message", m); // EVERY soul sees it — sender included (their echo)
    console.log(`chat: ${name}: ${msg}`);
  });

  /* player reports. Either a stored message `id` (from a message's menu) or a player `name`
   * (from the user list: their latest line is attached as evidence). Needs a reason from a fixed
   * list. Distinct reporters (by name, else socket) on the same target auto-mute them for a spell,
   * and every report lands in the cpanel Reports queue (status open -> resolved). */
  socket.on("chat:report", (raw: unknown, ack?: (r: { ok: boolean; error?: string; dup?: boolean }) => void) => {
    const reply = (r: { ok: boolean; error?: string; dup?: boolean }) => { try { ack?.(r); } catch { /* client gone */ } };
    const body = (raw ?? {}) as { id?: unknown; name?: unknown; by?: unknown; reason?: unknown; note?: unknown };
    const now = Date.now();
    const stamps = (reportRate.get(socket.id) ?? []).filter((t) => now - t < 60_000);
    if (stamps.length >= REPORT_PER_MIN) return reply({ ok: false, error: "Slow down, too many reports this minute." });
    stamps.push(now);
    reportRate.set(socket.id, stamps);
    const id = typeof body.id === "string" ? body.id.slice(0, 40) : "";
    const byName = typeof body.by === "string" ? body.by.trim().slice(0, MAX_NAME) : "";
    const reason = typeof body.reason === "string" && REPORT_REASONS.has(body.reason) ? body.reason : "other";
    const note = typeof body.note === "string" ? body.note.trim().slice(0, 120) : "";
    let row: { id: string; name: string; msg: string } | null = null;
    if (id) {
      row = db.query("SELECT id, name, msg FROM messages WHERE id = ?").get(id) as typeof row;
    } else if (typeof body.name === "string" && body.name.trim()) {
      row = db
        .query("SELECT id, name, msg FROM messages WHERE lower(name) = ? AND name != 'NightLine' ORDER BY ts DESC LIMIT 1")
        .get(body.name.trim().slice(0, MAX_NAME).toLowerCase()) as typeof row;
    }
    if (!row || row.name === "NightLine") return reply({ ok: false, error: "No recent message from that player to attach to the report." });
    if (byName && byName.toLowerCase() === row.name.toLowerCase()) return reply({ ok: false, error: "You can't report yourself." });
    const identity = (byName || socketNames.get(socket.id) || socket.id).toLowerCase();
    const res = db.run(
      "INSERT OR IGNORE INTO chat_reports (msg_id, reporter, target, msg, ts, reporter_name, reason, note, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open')",
      [row.id, identity, row.name, row.msg, now, byName || null, reason, note || null],
    );
    if (!res.changes) return reply({ ok: true, dup: true }); // already reported this line
    const distinct = db
      .query("SELECT COUNT(DISTINCT reporter) AS n FROM chat_reports WHERE lower(target) = ? AND status = 'open' AND ts > ?")
      .get(row.name.toLowerCase(), now - REPORT_WINDOW_MS) as { n: number };
    console.log(`chat: REPORT ${row.name} [${reason}] by ${byName || socket.id} (${distinct.n} reporters): ${row.msg.slice(0, 40)}`);
    if (distinct.n >= REPORT_MUTE_AT && !isMuted(row.name)) {
      db.run("INSERT OR REPLACE INTO muted_players (name, until, reason) VALUES (?, ?, ?)", [
        row.name.toLowerCase(),
        now + REPORT_MUTE_MS,
        REPORT_MUTE_REASON,
      ]);
      console.log(`chat: ${row.name} auto-muted ${REPORT_MUTE_MS / 60000} min (reported by ${distinct.n} players)`);
    }
    reply({ ok: true });
  });
  socket.on("disconnect", () => {
    rate.delete(socket.id);
    reportRate.delete(socket.id);
    strikes.delete(socket.id);
    socketNames.delete(socket.id);
    queueRoster();
    io.emit("chat:presence", { online: soulsOnline() });
    console.log(`chat: ${socket.id} left — ${soulsOnline()} online`);
  });

  socket.on("error", (e) => console.error(`chat socket error (${socket.id}):`, e));
});

const PORT = CHAT_PORT;
httpServer.listen(PORT, () => {
  console.log(`💬 7Nights chat relay listening on :${PORT} — history persisted (7-day window)`);
  console.log(`🛡️ cpanel moderation live — ${wordRows().length} filter words, admin endpoints on /admin/*`);
});

process.on("SIGTERM", () => {
  httpServer.close(() => process.exit(0));
});
process.on("SIGINT", () => {
  httpServer.close(() => process.exit(0));
});
