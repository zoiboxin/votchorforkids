"use client";

/**
 * Landing — the FORTNITE / PUBG-style PC lobby dashboard.
 *
 * A dense desktop lobby, exactly the pattern from the big battle-royale games:
 *   • angled logo band + tab rail on top (Lobby · Battle Pass · Challenges ·
 *     Locker · Item Shop · Career · News) with XP / crew chips and the avatar
 *   • left rail: SEASON, SUGGESTED and DAILY icons — each navigates to its
 *     own DEDICATED FULL PAGE (the Item-Shop pattern): the season calendar
 *     follows the cpanel-scheduled live season, Suggested is the smart
 *     recommendation hub, Daily is the full challenge board
 *   • center: the rigged GLB survivor LIVE on the lobby floor (drag to spin,
 *     glowing center circle — no cartoon bodies) with the name plate + READY
 *     status above and the rank boost pill below
 *   • bottom: Global chat docked as a right-side icon — a LIVE socket.io relay
 *     (mini-services/chat-service) where every soul sees every message; the
 *     icon carries an UNSEEN badge that clears the moment the panel is opened,
 *     and the big yellow SOLO PLAYER button plus the MULTIPLAYER squads
 *     button — customization lives in the LOCKER, never blocking the way in
 *
 * 🛡️ Chat moderation aware: the relay bounces blocked/banned/muted senders
 * with chat:blocked / chat:muted / chat:banned, deleted messages vanish via
 * chat:delete — the dock renders strike notices and restricts the input.
 *
 * Wiring is unchanged: SOLO PLAYER queues through the PUBG-style match lobby
 * (bots fill the 100-soul night; a name is rolled automatically the first
 * time), Locker opens the full survivor creator, Career opens the profile
 * hub. Keyboard: [H] help · [P] profile · [L] locker · [S] item shop ·
 * [C] challenges · [B] battle pass · [N] news.
 */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { io, type Socket } from "socket.io-client";
import {
  ArrowLeft, Bell, BellOff, CalendarDays, Clock, Cloud, CloudOff, CloudUpload, Crown,
  Eraser, Flag, Info, Maximize2, MessageSquare, Minimize2, MoreHorizontal, MoreVertical, Pencil, Play, Send, Settings, ShieldCheck, Sparkles, Star,
  Users, UserX, X, Zap,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NAME_SUGGESTIONS,
  type Appearance,
} from "@/lib/game/constants";
import { rankFor } from "@/lib/game/ranks";
import { primeAudio, sfx, startMusic } from "@/lib/game/audio";
import { storageBlocked, lsGet, lsSet } from "@/lib/game/storage";
import { useGame, type Screen } from "./store";
import { HowToPlay, SettingsDialog, StatsDialog, HistoryDialog } from "./Panels";
import { RankBadge } from "./RankCard";
import { LobbyStage } from "./LobbyStage";

/* ---------------- tabs ---------------- */

type Tab = "lobby" | "battlepass" | "challenges" | "store" | "career" | "news";

const TABS: { id: Tab; label: string; key?: string }[] = [
  { id: "lobby", label: "Lobby" },
  { id: "battlepass", label: "Battle Pass", key: "B" },
  { id: "challenges", label: "Challenges", key: "C" },
  { id: "store", label: "Item Shop" },
  { id: "career", label: "Career" },
  { id: "news", label: "News", key: "N" },
];

/** the ONE lobby card popped open from the left icon rail (or none) */

/* ---------------- tiny building blocks ---------------- */

/** Fortnite-style section strip — 7NIGHTS dark-orange brand bar over a dark
 *  translucent panel (ember gradient with a hot center sheen — leaves yellow to
 *  the CTA and reads against the horror backdrop) */
function Strip({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-orange-800 via-orange-600 to-orange-800 px-3 py-1 ring-1 ring-inset ring-white/25 shadow-[0_0_12px_rgba(234,88,12,0.25)]">
      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white drop-shadow-sm">{children}</span>
      {right}
    </div>
  );
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-md border border-white/12 bg-slate-950/80 shadow-lg backdrop-blur-md ${className}`}>
      {children}
    </div>
  );
}

/* ------------- global chat (right-side dock — LIVE socket.io relay) -------------
 * mini-services/chat-service PERSISTS 7 days of shared history (SQLite) and
 * broadcasts every message to every connected soul — a page refresh replays
 * the stored lines, nothing is lost. The dock badge counts UNSEEN messages
 * that arrived while the panel was closed — opening the panel marks them seen
 * and the badge clears. History catch-up never pings the badge.
 *
 * 📜 Previous days: the panel starts at the newest 300 stored lines and a
 * "Load earlier messages" button pages further back through the 7-day window
 * (150 per batch, straight from SQLite) with DAY DIVIDERS (Today / Yesterday
 * / date) and optional timestamps, so the whole week of chatter is readable.
 *
 * 🔔 A desk-bell "ding" rings on every incoming message from other souls —
 * toggled from the panel's gear menu (⚙️ Chat settings: bell, timestamps,
 * blocked-souls list, clear panel).
 *
 * ⛔ Blocking: a small user-x button on any message (hover) hides that soul
 * instantly — their lines vanish from the view and never ring the bell — and
 * the gear menu lists everyone blocked with one-tap Unblock. The block list
 * persists in safeStorage (survives refreshes; session-only in the sandbox).
 *
 * 🛡️ Moderation aware: the relay silently refuses muted/banned senders and
 * answers with chat:muted / chat:banned; abusive language never broadcasts
 * and answers chat:blocked with the strike count (3 strikes → 30 min auto-
 * mute). Deleted-by-admin lines vanish live via chat:delete. */

interface ChatMsg { id: string; name: string; msg: string; ts: number }
type ReportReason = "harassment" | "hate" | "threat" | "spam" | "other";
const REPORT_REASONS: { id: ReportReason; label: string; hint: string }[] = [
  { id: "harassment", label: "Bullying / harassment", hint: "Targeting or insulting someone" },
  { id: "hate", label: "Hate speech / slurs", hint: "Racist, sexist or other hateful language" },
  { id: "threat", label: "Threats", hint: "Threatening or encouraging self-harm" },
  { id: "spam", label: "Spam", hint: "Flooding or advertising" },
  { id: "other", label: "Something else", hint: "Anything else that breaks the rules" },
];

const CHAT_PORT = 3003;

/* how many lines the panel keeps in view — the relay stores a full 7 days and
 * replays the newest 300 on (re)connect; "Load earlier messages" pages further
 * back through the archive and the tail may grow to this ceiling */
const CHAT_VIEW_CAP = 800;

/* the relay pages the 7-day archive 150 lines per "chat:older" request */
const CHAT_OLDER_BATCH = 150;

/* per-device chat prefs (safeStorage — survives refreshes, session-only when
 * the sandboxed preview blocks real localStorage) */
const CHAT_BELL_KEY = "7n.chat.bell";
const CHAT_STAMPS_KEY = "7n.chat.stamps";
const CHAT_BLOCKED_KEY = "7n.chat.blocked";

/** human label for a message's day — Today / Yesterday / "Sat, Nov 29" */
function chatDayLabel(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

/** compact clock stamp — "14:05" in the viewer's locale */
function chatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function GlobalChatDock({ name, placement, stageEl, onFullChange }: {
  name: string;
  placement: "rail" | "dock";
  /** the lobby's centre stage — the expanded chat renders INSIDE it (menu + side icons stay visible) */
  stageEl?: HTMLElement | null;
  onFullChange?: (full: boolean) => void;
}) {
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [connected, setConnected] = useState(false);
  const [online, setOnline] = useState(1);
  /* 🛡️ moderation state — strike notices, mute sentence, chat ban */
  const [sysNotes, setSysNotes] = useState<{ id: number; text: string; kind: "block" | "mute" | "ban" }[]>([]);
  const [muted, setMuted] = useState<{ until: number; reason: string } | null>(null);
  const [banned, setBanned] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const openRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  /* 🪪 a soul with no profile name chats under a STABLE per-browser guest tag
   * ("Guest-7K2F") — they all used to share the literal name "Guest", so every
   * guest's lines rendered as YOUR OWN, never rang the bell, and one guest's
   * auto-mute (moderation is keyed by name) silenced every guest at once */
  const [guestTag] = useState(() => {
    const k = "7n-chat-guest";
    let t = lsGet(k);
    if (!t || !/^Guest-[A-Z0-9]{4}$/.test(t)) {
      const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      t = "Guest-" + Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join("");
      try { localStorage.setItem(k, t); } catch { /* private mode — tag lives for this tab */ }
    }
    return t;
  });
  const me = name || guestTag;
  const meRef = useRef(me);
  const sysIdRef = useRef(1);
  /* 📜 load-earlier pagination + ⚙️ prefs mirrored into refs so the socket
   * handlers always read fresh values without re-binding the socket */
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [noMoreOlder, setNoMoreOlder] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [bellOn, setBellOn] = useState(true);
  const [stamps, setStamps] = useState(false);
  const [blocked, setBlocked] = useState<string[]>([]);
  /* 🖥 full-page chat · ⋯ per-message action menu · 🚩 reported line ids · manual mute box */
  const [full, setFullRaw] = useState(false);
  const setFull = (v: boolean) => { setFullRaw(v); onFullChange?.(v); };
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [reported, setReported] = useState<string[]>([]);
  const [manualName, setManualName] = useState("");
  /* 👥 lobby roster (who is online / recently active), selection, per-user menu, report dialog */
  const [roster, setRoster] = useState<{ online: string[]; recent: { name: string; ts: number }[] }>({ online: [], recent: [] });
  const [selected, setSelected] = useState<string | null>(null);
  const [onlyFrom, setOnlyFrom] = useState(false);
  const [userMenu, setUserMenu] = useState<{ name: string; up: boolean } | null>(null);
  const [showUsers, setShowUsers] = useState(false); // phones: the user list replaces the messages
  const [userQuery, setUserQuery] = useState("");
  const [reportDraft, setReportDraft] = useState<{ name: string; id?: string; msg?: string } | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>("harassment");
  const [reportNote, setReportNote] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const bellRef = useRef(true);
  const blockedRef = useRef<string[]>([]);
  /* scroll offset saved before a history prepend — restored after render */
  const prependRestoreRef = useRef<number | null>(null);

  const pushNote = (text: string, kind: "block" | "mute" | "ban") => {
    setSysNotes((s) => [...s.slice(-4), { id: sysIdRef.current++, text, kind }]);
  };

  /* keep the sender identity fresh for the unseen-badge check */
  useEffect(() => {
    meRef.current = me;
    if (socketRef.current?.connected) socketRef.current.emit("chat:hello", { name: me }); // renamed in Profile: refresh the list
  }, [me]);

  /* restore the persisted chat prefs once (bell / timestamps / block list) */
  useEffect(() => {
    setBellOn(lsGet(CHAT_BELL_KEY) !== "0");
    setStamps(lsGet(CHAT_STAMPS_KEY) === "1");
    try {
      const list = JSON.parse(lsGet(CHAT_BLOCKED_KEY) ?? "[]") as unknown;
      if (Array.isArray(list)) setBlocked(list.filter((n): n is string => typeof n === "string"));
    } catch { /* corrupt value — start clean */ }
  }, []);
  useEffect(() => { bellRef.current = bellOn; }, [bellOn]);
  useEffect(() => { blockedRef.current = blocked; }, [blocked]);

  /* ⚙️ settings actions — persisted, mirrored, audible */
  const toggleBell = () => {
    const next = !bellOn;
    setBellOn(next);
    lsSet(CHAT_BELL_KEY, next ? "1" : "0");
    if (next) sfx.ding(); // let the player hear what they just switched on
  };
  const toggleStamps = () => {
    const next = !stamps;
    setStamps(next);
    lsSet(CHAT_STAMPS_KEY, next ? "1" : "0");
    sfx.click();
  };
  const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const isBlockedName = (n: string) => blockedRef.current.some((b) => sameName(b, n));
  const blockUser = (who: string) => {
    if (!who || who === "NightLine" || sameName(who, meRef.current) || isBlockedName(who)) return;
    const next = [...blockedRef.current, who];
    blockedRef.current = next; // sync: this render's user list must already see the block
    setBlocked(next);
    lsSet(CHAT_BLOCKED_KEY, JSON.stringify(next));
    setChat((c) => c.filter((m) => !sameName(m.name, who))); // vanish instantly
    setMenuFor(null);
    setUserMenu(null);
    if (selected && sameName(selected, who)) setOnlyFrom(false);
    pushNote(`You blocked ${who}. Their messages are hidden for you. Unblock them any time from the user list or chat settings.`, "block");
  };
  const unblockUser = (who: string) => {
    const next = blockedRef.current.filter((n) => !sameName(n, who));
    blockedRef.current = next;
    setBlocked(next);
    lsSet(CHAT_BLOCKED_KEY, JSON.stringify(next));
    setUserMenu(null);
    sfx.click();
    pushNote(`${who} is unblocked. You will see their new messages again.`, "block");
  };
  /** 🚩 open the report dialog (reason + optional note). `m` = a specific line; without it the relay attaches the player's latest line. */
  const openReport = (name: string, m?: ChatMsg) => {
    if (!connected || !name || name === "NightLine" || sameName(name, meRef.current)) return;
    setReportDraft({ name, id: m?.id, msg: m?.msg });
    setReportReason("harassment");
    setReportNote("");
    setMenuFor(null);
    setUserMenu(null);
    sfx.click();
  };
  const submitReport = () => {
    const socket = socketRef.current;
    const d = reportDraft;
    if (!socket?.connected || !d || reportBusy) return;
    setReportBusy(true);
    socket.emit(
      "chat:report",
      { id: d.id, name: d.name, by: meRef.current, reason: reportReason, note: reportNote.trim() },
      (res?: { ok?: boolean; error?: string; dup?: boolean }) => {
        setReportBusy(false);
        setReportDraft(null);
        if (res?.ok) {
          if (d.id) setReported((r) => [...r, d.id as string]);
          pushNote(
            res.dup
              ? `You already reported that message from ${d.name}.`
              : `Report sent. The moderators will review ${d.name}. You can also block them so you stop seeing their messages.`,
            "block",
          );
        } else {
          pushNote(res?.error ?? "The report could not be sent. Try again.", "block");
        }
      },
    );
  };
  const selectUser = (name: string) => {
    sfx.click();
    setSelected((cur) => (cur && sameName(cur, name) ? null : name));
    setOnlyFrom(false);
    setUserMenu(null);
    setShowUsers(false); // phones: jump to the messages
  };
  const muteByName = () => {
    const who = manualName.trim().slice(0, 16);
    if (!who || sameName(who, meRef.current)) return;
    blockUser(who);
    setManualName("");
  };
  /* 📜 page another 150-line batch out of the 7-day archive (server acks),
   * preserving the scroll position so the view doesn't jump */
  const loadOlder = () => {
    const socket = socketRef.current;
    if (!socket?.connected || loadingOlder || chat.length === 0) return;
    setLoadingOlder(true);
    prependRestoreRef.current = scrollRef.current?.scrollHeight ?? null;
    socket.emit(
      "chat:older",
      { before: chat[0]?.ts ?? Date.now() },
      (res: { ok?: boolean; messages?: ChatMsg[]; hasMore?: boolean }) => {
        setLoadingOlder(false);
        const batch = (res?.messages ?? []).filter((m) => !isBlockedName(m.name));
        if (batch.length === 0) {
          setNoMoreOlder(true);
          prependRestoreRef.current = null;
          return;
        }
        setChat((c) => [...batch, ...c].slice(-CHAT_VIEW_CAP));
        if (!res?.hasMore || batch.length < CHAT_OLDER_BATCH) setNoMoreOlder(true);
      },
    );
  };

  /* one socket per lobby session — server keeps history + relays everything */
  useEffect(() => {
    const socket = io(`/?XTransformPort=${CHAT_PORT}`, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      timeout: 10000,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      socket.emit("chat:hello", { name: meRef.current }); // appear in everyone's user list
    });
    socket.on("chat:roster", (r: { online?: unknown; recent?: unknown }) => {
      const online = Array.isArray(r?.online) ? (r.online as unknown[]).filter((n): n is string => typeof n === "string").slice(0, 200) : [];
      const recent = Array.isArray(r?.recent)
        ? (r.recent as { name?: unknown; ts?: unknown }[]).filter((x) => typeof x?.name === "string").map((x) => ({ name: x.name as string, ts: Number(x.ts) || 0 })).slice(0, 60)
        : [];
      setRoster({ online, recent });
    });
    socket.on("disconnect", () => setConnected(false));

    /* late joiner catch-up — stored history arrives pre-seen, no badge ping;
     * blocked souls are filtered out of the replay too */
    socket.on("chat:history", (msgs: ChatMsg[]) => {
      setChat(msgs.filter((m) => !isBlockedName(m.name)).slice(-CHAT_VIEW_CAP));
      setUnread(0);
    });

    socket.on("chat:message", (m: ChatMsg) => {
      /* ⛔ blocked souls are invisible — their lines never render, never ring */
      if (isBlockedName(m.name)) return;
      setChat((c) => [...c.slice(-(CHAT_VIEW_CAP - 1)), m]);
      if (m.name !== meRef.current) {
        /* 🔔 incoming-message bell — every new line from another soul */
        if (bellRef.current) sfx.ding();
        /* unseen only while the panel is closed (own echo never pings) */
        if (!openRef.current) setUnread((u) => Math.min(99, u + 1));
      }
    });

    socket.on("chat:presence", (p: { online: number }) => setOnline(Math.max(1, p.online)));

    /* 🛡️ moderation events — the relay refused our message or cleaned one up */
    socket.on("chat:blocked", (p: { word?: string; strikes?: number; limit?: number; name?: boolean }) => {
      if (p.name) {
        pushNote("Your survivor name contains a blocked word, so you can't chat. Change it in your Profile.", "block");
        return;
      }
      pushNote(
        `Message blocked — the word filter caught it${p.word ? ` ("${p.word}")` : ""}. Strike ${p.strikes ?? 1}/${p.limit ?? 3} — 3 strikes in 10 minutes auto-mute 30 minutes.`,
        "block",
      );
    });
    socket.on("chat:muted", (p: { until: number; reason?: string }) => {
      setMuted({ until: p.until, reason: p.reason ?? "Chat restricted." });
      pushNote(`Chat restricted until ${new Date(p.until).toLocaleTimeString()} — ${p.reason ?? "by an admin"}.`, "mute");
    });
    socket.on("chat:banned", (p: { reason?: string }) => {
      setBanned(p.reason ?? "You are banned from chat.");
      pushNote(p.reason ?? "You are banned from chat.", "ban");
    });
    socket.on("chat:delete", (p: { id: string }) => {
      setChat((c) => c.filter((m) => m.id !== p.id));
    });

    return () => { socket.disconnect(); };
  }, []);

  /* the mute sentence counts down — the input frees the moment it expires */
  useEffect(() => {
    if (!muted) return;
    const t = setInterval(() => {
      if (Date.now() >= muted.until) setMuted(null);
    }, 1000);
    return () => clearInterval(t);
  }, [muted]);

  /* report dialog: Esc cancels */
  useEffect(() => {
    if (!reportDraft) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setReportDraft(null); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [reportDraft]);
  /* a user-row menu closes on any outside click */
  useEffect(() => {
    if (!userMenu) return;
    const onDown = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest?.("[data-usermenu]")) setUserMenu(null); };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [userMenu]);
  /* Esc leaves the full-page chat (first the per-message menu) */
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || reportDraft) return;
      e.stopPropagation();
      if (userMenu) setUserMenu(null);
      else if (menuFor) setMenuFor(null);
      else if (showSettings) setShowSettings(false);
      else setFull(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [full, menuFor, showSettings, userMenu, reportDraft]);

  /* keep the newest message in view while the panel is open — but after a
   * history prepend, restore the saved offset instead of jumping to bottom */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !open) return;
    if (prependRestoreRef.current !== null) {
      el.scrollTop = el.scrollHeight - prependRestoreRef.current;
      prependRestoreRef.current = null;
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [chat, open]);

  const toggle = () => {
    sfx.click();
    const next = !open;
    openRef.current = next;
    setOpen(next);
    if (!next && full) setFull(false); // closing the chat also leaves the expanded page
    if (next) setUnread(0); // seen — the badge clears
  };

  const send = () => {
    const msg = draft.trim().slice(0, 120);
    const socket = socketRef.current;
    if (!msg || !socket?.connected || muted || banned) return;
    socket.emit("chat:send", { name: meRef.current, msg });
    setDraft("");
    sfx.click();
  };

  /** remaining mute time as "12m 30s" — for the restriction pill */
  const muteLeft = (() => {
    if (!muted) return "";
    const ms = Math.max(0, muted.until - Date.now());
    const m = Math.floor(ms / 60_000);
    const s = Math.floor((ms % 60_000) / 1000);
    return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
  })();

  /* 📍 panel position follows the placement:
     • "rail" (desktop right-rail icon) → anchored to the ICON: the panel top
       sits a step BELOW the icon's top and the whole box is shifted LEFT of
       the rail column (right edge = icon's left edge − 10px), so the chat
       icon itself stays fully visible + clickable while the panel is open
     • "dock" (mobile footer icon) → anchored to its icon, opens UPWARD.
     ⚠ calc() values need the underscore spaces (`calc(100%_+_10px)`) — without
       them Tailwind emits invalid CSS and the anchor silently disappears. */
  const panelPos = placement === "rail"
    ? "absolute right-[calc(100%_+_10px)] top-7 z-40 w-[min(20rem,calc(100vw_-_2.5rem))]"
    : "absolute bottom-[calc(100%_+_10px)] right-0 z-40 w-[min(20rem,calc(100vw_-_2.5rem))]";

  /* ---------- pieces shared by the small panel and the full-page chat ---------- */
  const settingsToggle = (
    <button
      onClick={() => { sfx.click(); setShowSettings((v) => !v); }}
      aria-label="Chat settings"
      aria-expanded={showSettings}
      title="Chat settings"
      className={`rounded p-0.5 transition-colors hover:bg-black/25 ${showSettings ? "bg-black/35 text-white" : "text-white/85 hover:text-white"}`}
    >
      <Settings size={full ? 16 : 13} />
    </button>
  );
  const onlinePill = (
    <span className="flex items-center gap-1 text-[10px] font-black text-white/85" title={connected ? `${online} souls in the lobby` : "Connecting to the nightline…"}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-300 shadow-[0_0_6px_rgba(52,211,153,0.9)]" : "animate-pulse bg-rose-300"}`} />
      {connected ? online : "…"}
    </span>
  );
  const switchRow = (icon: React.ReactNode, label: string, on: boolean, onClick: () => void, aria: string) => (
    <div className="flex items-center justify-between rounded bg-white/5 px-2 py-1.5">
      <span className="flex items-center gap-1.5 text-[11px] font-black text-white/75">{icon}{label}</span>
      <button
        onClick={onClick}
        role="switch"
        aria-checked={on}
        aria-label={aria}
        className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase transition-colors ${on ? "bg-orange-600 text-white" : "bg-white/10 text-white/50"}`}
      >
        {on ? "On" : "Off"}
      </button>
    </div>
  );
  /** ⚙ settings content — fills the chat body (small panel) or the right sidebar (full page) */
  const settingsBody = (
    <div className="lobby-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2.5">
      {switchRow(bellOn ? <Bell size={13} className="text-orange-300" /> : <BellOff size={13} className="text-white/40" />, "Message bell", bellOn, toggleBell, "Toggle message bell")}
      {switchRow(<Clock size={13} className={stamps ? "text-orange-300" : "text-white/40"} />, "Timestamps", stamps, toggleStamps, "Toggle message timestamps")}

      <div className="rounded-md border border-white/10 bg-white/5 p-2">
        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-orange-300/90">
          <UserX size={12} /> Blocked players ({blocked.length})
        </div>
        <p className="mt-1 text-[10px] font-bold leading-snug text-white/45">
          Blocked players can&apos;t be seen by you. Use ⋯ on a message, or ⋮ in the user list, to block or report someone who is bullying or being abusive.
        </p>
        <form onSubmit={(e) => { e.preventDefault(); muteByName(); }} className="mt-1.5 flex gap-1">
          <Input
            value={manualName}
            onChange={(e) => setManualName(e.target.value.slice(0, 16))}
            placeholder="Block by name…"
            aria-label="Block a player by name"
            className="h-7 flex-1 border-white/15 bg-black/30 px-2 text-[11px] text-white placeholder:text-white/30"
          />
          <Button type="submit" size="sm" disabled={!manualName.trim()} className="h-7 bg-rose-600 px-2.5 text-[10px] font-black uppercase text-white hover:bg-rose-500">
            Block
          </Button>
        </form>
        {blocked.length === 0 ? (
          <p className="px-0.5 pt-1.5 text-[10px] font-bold text-white/35">Nobody blocked.</p>
        ) : (
          <div className="lobby-scroll mt-1.5 max-h-40 space-y-1 overflow-y-auto">
            {blocked.map((b) => (
              <div key={b} className="flex items-center justify-between gap-1 rounded bg-black/25 px-2 py-1">
                <span className="truncate text-[11px] font-bold text-white/75">{b}</span>
                <button
                  onClick={() => unblockUser(b)}
                  aria-label={`Unblock ${b}`}
                  className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black uppercase text-orange-300 transition-colors hover:bg-white/10 hover:text-orange-200"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-md border border-emerald-400/20 bg-emerald-500/5 p-2">
        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-300/90">
          <ShieldCheck size={12} /> Chat rules
        </div>
        <p className="mt-1 text-[10px] font-bold leading-snug text-white/50">
          Swearing, slurs, threats and harassment are blocked automatically — even with spaces, symbols or stretched letters. 3 strikes in 10 minutes = 30 minute mute. Reports from several players mute a bully too.
        </p>
      </div>

      <button
        onClick={() => { setChat([]); setSysNotes([]); sfx.click(); }}
        className="flex w-full items-center justify-center gap-1.5 rounded bg-white/5 py-1.5 text-[10px] font-black uppercase text-white/60 transition-colors hover:bg-white/10 hover:text-white"
      >
        <Eraser size={12} /> Clear panel
      </button>
    </div>
  );
  /** one message line with its ⋯ menu (mute / report) */
  const renderMsg = (m: ChatMsg, i: number, list: ChatMsg[]) => {
    const mine = m.name === me;
    const picked = !!selected && sameName(selected, m.name);
    const newDay = i === 0 || new Date(m.ts).toDateString() !== new Date(list[i - 1].ts).toDateString();
    const actionable = !mine && m.name !== "NightLine";
    const isReported = reported.includes(m.id);
    return (
      <div key={m.id}>
        {newDay && (
          <div className="my-1 flex items-center gap-1.5" aria-hidden>
            <span className="h-px flex-1 bg-white/10" />
            <span className="text-[8px] font-black uppercase tracking-[0.2em] text-white/30">{chatDayLabel(m.ts)}</span>
            <span className="h-px flex-1 bg-white/10" />
          </div>
        )}
        <div className={`group relative rounded border px-2.5 py-1.5 font-bold leading-snug text-white/80 ${picked ? "border-orange-400/60 bg-orange-500/10" : "border-white/10 bg-white/5"} ${full ? "text-[13px] pr-8" : "text-[11px] pr-7"}`}>
          <span className={m.name === "NightLine" ? "text-teal-300/90" : mine ? "text-yellow-300/90" : "text-orange-200/90"}>{m.name}:</span>{" "}
          {m.msg}
          {stamps && <span className="ml-1 text-[9px] font-bold text-white/30" aria-hidden>{chatTime(m.ts)}</span>}
          {actionable && (
            <button
              onClick={() => { sfx.click(); setMenuFor((v) => (v === m.id ? null : m.id)); }}
              title={`Block or report ${m.name}`}
              aria-label={`Options for ${m.name}'s message`}
              aria-expanded={menuFor === m.id}
              className="absolute right-0.5 top-0.5 rounded p-1 text-white/40 transition-colors hover:bg-white/10 hover:text-white"
            >
              <MoreHorizontal size={full ? 15 : 13} />
            </button>
          )}
          {actionable && menuFor === m.id && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-1.5">
              <button
                onClick={() => { sfx.click(); blockUser(m.name); }}
                className="flex items-center gap-1 rounded bg-rose-600/80 px-2 py-1 text-[10px] font-black uppercase text-white transition-colors hover:bg-rose-500"
              >
                <UserX size={11} /> Block {m.name}
              </button>
              <button
                onClick={() => openReport(m.name, m)}
                disabled={isReported || !connected}
                className="flex items-center gap-1 rounded bg-amber-500/80 px-2 py-1 text-[10px] font-black uppercase text-black transition-colors hover:bg-amber-400 disabled:opacity-50"
              >
                <Flag size={11} /> {isReported ? "Reported" : "Report"}
              </button>
              <button onClick={() => setMenuFor(null)} className="rounded px-2 py-1 text-[10px] font-black uppercase text-white/50 hover:text-white">
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };
  const visibleChat = onlyFrom && selected ? chat.filter((m) => sameName(m.name, selected)) : chat;
  const messagesBody = (
    <div
      ref={scrollRef}
      aria-live="polite"
      className={`lobby-scroll space-y-1.5 overflow-y-auto p-2.5 ${full ? "min-h-0 flex-1" : "max-h-56 min-h-[3.5rem] lg:max-h-80"}`}
    >
      {!noMoreOlder ? (
        <div className="pb-1 pt-0.5 text-center">
          <button
            onClick={loadOlder}
            disabled={!connected || loadingOlder || chat.length === 0}
            className="rounded bg-white/5 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white/55 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
          >
            {loadingOlder ? "Digging through the week…" : "Load earlier messages"}
          </button>
        </div>
      ) : chat.length > 0 ? (
        <p className="pb-1 pt-0.5 text-center text-[9px] font-black uppercase tracking-[0.25em] text-white/25">— the week starts here —</p>
      ) : null}
      {chat.length === 0 && sysNotes.length === 0 ? (
        <p className="px-1 py-2 text-center text-[11px] font-bold text-white/40">{connected ? "Say hello to the night…" : "Lighting the relay…"}</p>
      ) : (
        <>
          {visibleChat.length === 0 && chat.length > 0 && selected ? (
            <p className="px-1 py-2 text-center text-[11px] font-bold text-white/40">No messages from {selected} in view yet.</p>
          ) : null}
          {visibleChat.map((m, i) => renderMsg(m, i, visibleChat))}
          {sysNotes.map((n) => (
            <div
              key={n.id}
              className={`rounded border px-2.5 py-1.5 text-[10px] font-bold leading-snug ${
                n.kind === "block"
                  ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
                  : n.kind === "mute"
                    ? "border-orange-400/40 bg-orange-500/10 text-orange-200"
                    : "border-rose-400/40 bg-rose-500/10 text-rose-200"
              }`}
            >
              {n.text}
            </div>
          ))}
        </>
      )}
    </div>
  );
  const restrictionBar = (muted || banned) && (
    <div className="border-t border-white/10 bg-rose-950/40 px-2.5 py-1.5 text-[10px] font-bold text-rose-200">
      {banned ? banned : `Chat restricted — ${muteLeft} left. ${muted?.reason ?? ""}`}
    </div>
  );
  const composer = (
    <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-center gap-2 border-t border-white/10 bg-black/30 px-2.5 py-2">
      <Input
        value={draft}
        disabled={!connected || !!muted || !!banned}
        onChange={(e) => setDraft(e.target.value.slice(0, 120))}
        placeholder={banned ? "Chat banned" : muted ? "Restricted — wait it out" : connected ? "Press Enter to chat…" : "Lighting the relay…"}
        aria-label="Global chat message"
        aria-disabled={!!muted || !!banned}
        maxLength={120}
        className={`flex-1 border-0 bg-transparent px-1 text-white shadow-none placeholder:text-white/35 focus-visible:ring-0 ${full ? "h-9 text-sm" : "h-7 text-xs"}`}
      />
      <span className="text-[9px] font-bold tabular-nums text-white/30" aria-hidden>{draft.length}/120</span>
      <Button
        type="submit"
        size="icon"
        variant="ghost"
        disabled={!connected || !draft.trim()}
        aria-label="Send chat"
        className="h-7 w-7 shrink-0 text-white/60 hover:bg-white/10 hover:text-white"
      >
        <Send size={14} />
      </Button>
    </form>
  );
  /* ---------- 👥 user list (expanded chat, left side) ---------- */
  const hue = (n: string) => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  type UserRow = { name: string; state: "me" | "online" | "recent" | "blocked" };
  const q = userQuery.trim().toLowerCase();
  const rows: UserRow[] = (() => {
    const seen = new Set<string>();
    const out: UserRow[] = [];
    const add = (name: string, state: UserRow["state"]) => {
      const k = name.toLowerCase();
      if (!name || seen.has(k) || name === "NightLine") return;
      if (q && !k.includes(q)) return;
      seen.add(k);
      out.push({ name, state });
    };
    if (!q || me.toLowerCase().includes(q)) add(me, "me");
    for (const n of roster.online) add(n, "online");
    for (const r of roster.recent) add(r.name, "recent");
    for (const b of blocked) add(b, "blocked");
    return out;
  })();
  const onlineRows = rows.filter((r) => r.state === "me" || r.state === "online");
  const recentRows = rows.filter((r) => r.state === "recent");
  const blockedOnlyRows = rows.filter((r) => r.state === "blocked");
  const userRow = (r: UserRow, listEl: React.RefObject<HTMLDivElement | null>) => {
    const mineRow = r.state === "me";
    const isBlocked = !mineRow && isBlockedName(r.name);
    const isSel = !!selected && sameName(selected, r.name);
    const menuOpen = userMenu !== null && sameName(userMenu.name, r.name);
    return (
      <li key={r.name} className="group relative" data-usermenu>
        <button
          onClick={() => selectUser(r.name)}
          aria-pressed={isSel}
          title={mineRow ? "That's you" : `Select ${r.name}`}
          className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 pr-8 text-left transition-colors ${
            isSel ? "bg-orange-500/20 ring-1 ring-orange-400/50" : "hover:bg-white/5"
          } ${r.state === "recent" || isBlocked ? "opacity-60 hover:opacity-100" : ""}`}
        >
          <span
            aria-hidden
            className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white"
            style={{ background: `hsl(${hue(r.name)} 55% 38%)` }}
          >
            {r.name.slice(0, 1).toUpperCase()}
            {(r.state === "me" || r.state === "online") && (
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-950" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-black text-white/90">
              {r.name}{mineRow && <span className="ml-1 text-[9px] font-black uppercase text-yellow-300/90">you</span>}
            </span>
            <span className="block truncate text-[9px] font-bold uppercase tracking-wider text-white/35">
              {isBlocked ? "blocked" : r.state === "recent" ? "recently active" : "online"}
            </span>
          </span>
        </button>
        {!mineRow && (
          <button
            onClick={(e) => {
              sfx.click();
              const btn = e.currentTarget.getBoundingClientRect();
              const box = listEl.current?.getBoundingClientRect();
              setUserMenu(menuOpen ? null : { name: r.name, up: !!box && box.bottom - btn.bottom < 150 });
            }}
            aria-label={`Options for ${r.name}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            title="Block or report"
            className={`absolute right-1 top-1/2 -translate-y-1/2 rounded p-1 text-white/60 transition-opacity hover:bg-white/10 hover:text-white focus:opacity-100 ${
              menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
            }`}
          >
            <MoreVertical size={15} />
          </button>
        )}
        {menuOpen && !mineRow && (
          <div
            role="menu"
            aria-label={`Actions for ${r.name}`}
            className={`absolute right-1 z-40 w-48 rounded-md border border-white/15 bg-slate-950 p-1 shadow-2xl ${userMenu?.up ? "bottom-full mb-1" : "top-full mt-1"}`}
          >
            <button role="menuitem" onClick={() => selectUser(r.name)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[11px] font-black text-white/80 hover:bg-white/10">
              <MessageSquare size={13} /> {isSel ? "Deselect" : "Highlight messages"}
            </button>
            {isBlocked ? (
              <button role="menuitem" onClick={() => unblockUser(r.name)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[11px] font-black text-emerald-300 hover:bg-white/10">
                <UserX size={13} /> Unblock {r.name}
              </button>
            ) : (
              <button role="menuitem" onClick={() => blockUser(r.name)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[11px] font-black text-rose-300 hover:bg-white/10">
                <UserX size={13} /> Block {r.name}
              </button>
            )}
            <button role="menuitem" onClick={() => openReport(r.name)} disabled={!connected} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[11px] font-black text-amber-300 hover:bg-white/10 disabled:opacity-40">
              <Flag size={13} /> Report abuse…
            </button>
          </div>
        )}
      </li>
    );
  };
  const userListRef = useRef<HTMLDivElement | null>(null);
  const section = (title: string, list: UserRow[]) =>
    list.length === 0 ? null : (
      <div className="mb-2">
        <div className="px-2 pb-1 text-[9px] font-black uppercase tracking-[0.2em] text-white/40">{title} ({list.length})</div>
        <ul className="space-y-0.5">{list.map((r) => userRow(r, userListRef))}</ul>
      </div>
    );
  const usersPane = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-white/10 p-2">
        <Input
          value={userQuery}
          onChange={(e) => setUserQuery(e.target.value.slice(0, 16))}
          placeholder="Find a player…"
          aria-label="Find a player"
          className="h-7 border-white/15 bg-black/30 px-2 text-[11px] text-white placeholder:text-white/30"
        />
      </div>
      <div ref={userListRef} className="lobby-scroll min-h-0 flex-1 overflow-y-auto p-2">
        {section("Online", onlineRows)}
        {section("Recently active", recentRows)}
        {section("Blocked", blockedOnlyRows)}
        {rows.length === 0 && <p className="px-2 py-3 text-center text-[11px] font-bold text-white/35">No players match.</p>}
      </div>
    </div>
  );
  /** bar above the messages while a player is selected: block / unblock, report, filter */
  const selectedBar = selected && (() => {
    const isMe = sameName(selected, me);
    const isBlocked = !isMe && isBlockedName(selected);
    return (
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 bg-orange-500/10 px-2.5 py-1.5 text-[11px] font-bold text-white/80">
        <span className="min-w-0 truncate">Selected: <span className="font-black text-orange-200">{selected}</span></span>
        <span className="ml-auto flex flex-wrap items-center gap-1">
          <button
            onClick={() => { sfx.click(); setOnlyFrom((v) => !v); }}
            aria-pressed={onlyFrom}
            className={`rounded px-2 py-0.5 text-[10px] font-black uppercase ${onlyFrom ? "bg-orange-500 text-white" : "bg-white/10 text-white/70 hover:bg-white/15"}`}
          >
            Only their messages
          </button>
          {!isMe && (isBlocked ? (
            <button onClick={() => unblockUser(selected)} className="rounded bg-emerald-600/80 px-2 py-0.5 text-[10px] font-black uppercase text-white hover:bg-emerald-500">Unblock</button>
          ) : (
            <button onClick={() => blockUser(selected)} className="rounded bg-rose-600/80 px-2 py-0.5 text-[10px] font-black uppercase text-white hover:bg-rose-500">Block</button>
          ))}
          {!isMe && (
            <button onClick={() => openReport(selected)} disabled={!connected} className="rounded bg-amber-500/90 px-2 py-0.5 text-[10px] font-black uppercase text-black hover:bg-amber-400 disabled:opacity-50">Report</button>
          )}
          <button onClick={() => { sfx.click(); setSelected(null); setOnlyFrom(false); }} aria-label="Clear selection" className="rounded p-0.5 text-white/60 hover:bg-white/10 hover:text-white"><X size={12} /></button>
        </span>
      </div>
    );
  })();
  const closeFull = () => { setFull(false); setMenuFor(null); };

  return (
    <div className="relative">
      {/* dock icon — the SAME rail-icon style as Season/Suggested/Daily (right side):
          square tile, icon over label, badge at the corner, ember glow while open */}
      <button
        onClick={toggle}
        aria-label={`Global chat${unread > 0 ? ` — ${unread} unread` : ""}`}
        aria-expanded={open}
        title="Global chat"
        className={`relative flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-md border transition-all ${
          open
            ? "border-orange-400/80 bg-orange-600/25 text-orange-200 shadow-[0_0_14px_rgba(234,88,12,0.4)]"
            : "border-white/15 bg-slate-950/85 text-white/70 backdrop-blur hover:bg-slate-800/90 hover:text-white"
        }`}
      >
        <MessageSquare size={18} />
        <span className="text-[8px] font-black uppercase tracking-wider">Chat</span>
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[9px] font-black text-white ring-2 ring-slate-950">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
        <span aria-hidden className={`absolute -bottom-0.5 -left-0.5 h-2 w-2 rounded-full ring-2 ring-slate-950 ${connected ? "bg-emerald-400" : "animate-pulse bg-rose-500"}`} />
      </button>

      {/* the small chat panel — rail opens DOWNWARD-LEFT of its icon, dock opens UPWARD.
          ⚙ now swaps the message list for the settings page INSIDE the panel (it no
          longer floats over / under the list), and ⛶ opens the full-page chat. */}
      {open && !full && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }} className={panelPos}>
          <Panel className="relative">
            <Strip
              right={
                <span className="flex items-center gap-2">
                  {onlinePill}
                  {settingsToggle}
                  <button
                    onClick={() => { sfx.click(); setFull(true); setShowSettings(false); }}
                    aria-label="Open full-page chat"
                    title="Full-page chat"
                    className="rounded p-0.5 text-white/85 transition-colors hover:bg-black/25 hover:text-white"
                  >
                    <Maximize2 size={13} />
                  </button>
                  <button onClick={toggle} aria-label="Close global chat" className="rounded p-0.5 text-white/85 transition-colors hover:bg-black/25 hover:text-white">
                    <X size={13} />
                  </button>
                </span>
              }
            >
              {showSettings ? "Chat settings" : "Global chat"}
            </Strip>
            {showSettings ? (
              <div className="flex max-h-[26rem] flex-col">
                <button
                  onClick={() => { sfx.click(); setShowSettings(false); }}
                  className="flex items-center gap-1.5 border-b border-white/10 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-orange-300 hover:bg-white/5"
                >
                  <ArrowLeft size={12} /> Back to chat
                </button>
                {settingsBody}
              </div>
            ) : (
              <>
                {messagesBody}
                {restrictionBar}
                {composer}
              </>
            )}
          </Panel>
        </motion.div>
      )}

      {/* 🚩 report dialog — reason + optional note; goes to the cpanel Abuse Reports queue */}
      {reportDraft && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setReportDraft(null); }}
        >
          <div role="dialog" aria-modal="true" aria-label={`Report ${reportDraft.name}`} className="w-full max-w-sm rounded-lg border border-white/15 bg-slate-950 p-4 shadow-2xl">
            <div className="mb-2 flex items-center gap-2 text-sm font-black text-white">
              <Flag size={15} className="text-amber-400" /> Report {reportDraft.name}
            </div>
            {reportDraft.msg ? (
              <p className="mb-2 break-words rounded border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] font-bold text-white/70">&ldquo;{reportDraft.msg}&rdquo;</p>
            ) : (
              <p className="mb-2 text-[11px] font-bold text-white/45">Their most recent message is attached as evidence.</p>
            )}
            <fieldset className="space-y-1">
              <legend className="mb-1 text-[10px] font-black uppercase tracking-wider text-white/45">What is wrong?</legend>
              {REPORT_REASONS.map((r) => (
                <label key={r.id} className={`flex cursor-pointer items-start gap-2 rounded border px-2 py-1.5 ${reportReason === r.id ? "border-amber-400/60 bg-amber-400/10" : "border-white/10 hover:bg-white/5"}`}>
                  <input type="radio" name="report-reason" checked={reportReason === r.id} onChange={() => setReportReason(r.id)} className="mt-0.5 accent-amber-400" />
                  <span className="min-w-0">
                    <span className="block text-[12px] font-black text-white/90">{r.label}</span>
                    <span className="block text-[10px] font-bold text-white/40">{r.hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <Input
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value.slice(0, 120))}
              placeholder="Add a note (optional)"
              aria-label="Report note"
              className="mt-2 h-8 border-white/15 bg-black/30 px-2 text-xs text-white placeholder:text-white/30"
            />
            <div className="mt-3 flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setReportDraft(null)} className="text-white/70 hover:bg-white/10 hover:text-white">Cancel</Button>
              <Button type="button" size="sm" onClick={submitReport} disabled={reportBusy || !connected} className="bg-amber-500 font-black text-black hover:bg-amber-400">
                {reportBusy ? "Sending…" : "Send report"}
              </Button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* 🖥 expanded chat — a PAGE-style panel rendered into the lobby's centre stage (like the
          Battle Pass page): the top menu bar, the left Season/Suggested/Daily icons, this Chat
          icon and the play buttons all stay visible around it. */}
      {open && full && stageEl && createPortal(
        <motion.div
          role="region"
          aria-label="Global chat — expanded"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15 }}
          className="absolute inset-0 z-30 flex"
        >
          <Panel className="flex min-h-0 w-full flex-col bg-slate-950/90">
            <Strip
              right={
                <span className="flex items-center gap-3">
                  {onlinePill}
                  <button
                    onClick={() => { sfx.click(); setShowUsers((v) => !v); setShowSettings(false); }}
                    aria-label={showUsers ? "Back to messages" : "Show players"}
                    aria-pressed={showUsers}
                    title="Players"
                    className={`rounded p-0.5 transition-colors hover:bg-black/25 md:hidden ${showUsers ? "bg-black/35 text-white" : "text-white/85 hover:text-white"}`}
                  >
                    <Users size={15} />
                  </button>
                  {settingsToggle}
                  <button onClick={() => { sfx.click(); closeFull(); }} aria-label="Back to the small chat" title="Back to the small chat (Esc)" className="rounded p-0.5 text-white/85 transition-colors hover:bg-black/25 hover:text-white">
                    <Minimize2 size={15} />
                  </button>
                  <button onClick={toggle} aria-label="Close global chat" className="rounded p-0.5 text-white/85 transition-colors hover:bg-black/25 hover:text-white">
                    <X size={15} />
                  </button>
                </span>
              }
            >
              <span className="flex items-center gap-2"><MessageSquare size={13} /> Global chat</span>
            </Strip>
            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
              {/* 👥 users: left side. Phones: shown instead of the messages via the Players button. */}
              <aside
                aria-label="Players"
                className={`${showSettings ? "hidden lg:flex" : showUsers ? "flex" : "hidden md:flex"} min-h-0 w-full shrink-0 flex-col border-b border-white/10 md:w-60 md:border-b-0 md:border-r`}
              >
                {usersPane}
              </aside>
              {/* 💬 chat window: right side */}
              <div className={`${showSettings ? "hidden lg:flex" : showUsers ? "hidden md:flex" : "flex"} min-h-0 min-w-0 flex-1 flex-col`}>
                {selectedBar}
                {messagesBody}
                {restrictionBar}
                {composer}
              </div>
              <aside className={`${showSettings ? "flex" : "hidden"} max-h-full min-h-0 w-full shrink-0 flex-col border-t border-white/10 lg:w-80 lg:border-l lg:border-t-0`}>
                <div className="flex items-center justify-between border-b border-white/10 px-2.5 py-1.5">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-300/90">Chat settings</span>
                  <button onClick={() => setShowSettings(false)} aria-label="Close chat settings" className="rounded p-0.5 text-white/60 hover:bg-white/10 hover:text-white"><X size={13} /></button>
                </div>
                {settingsBody}
              </aside>
            </div>
          </Panel>
        </motion.div>,
        stageEl,
      )}
    </div>
  );
}

/* ============================ the lobby ============================ */

/** 🍪 cookies & progress bar — the player system is consent-gated: accepting
 *  turns on the cloud profile sync (device save + server upsert + download
 *  backup). Local play works regardless. Rendered by GameRoot so it is
 *  reachable from every screen (lobby, locker, profile…). */
export function CookieBar() {
  const consent = useGame((s) => s.consent);
  const setConsent = useGame((s) => s.setConsent);
  const [later, setLater] = useState(false);
  // 🛡️ the preview panel runs the game in a sandboxed iframe — many browsers
  // block storage there; the game still plays (session-only) via the safe
  // storage fallback, and the banner says so instead of silently not saving
  const [blocked] = useState(() => storageBlocked());
  if (consent || later) return null;
  return (
    <div
      role="dialog"
      aria-label="Cookies and saved progress"
      className="fixed bottom-3 left-3 z-50 w-[min(21rem,calc(100vw-1.5rem))] rounded-xl border border-white/20 bg-slate-950/92 p-3 shadow-2xl backdrop-blur"
    >
      <div className="text-[11px] font-black uppercase tracking-wider text-white/85">🍪 Cookies &amp; your progress</div>
      <p className="mt-1 text-[11px] font-semibold leading-snug text-white/65">
        7Nights saves your hero, cash, purchases and stats on this device — and syncs them to your
        <b className="text-white"> player profile</b> so nothing is ever lost. Accept to turn on the cloud save.
      </p>
      {blocked && (
        <p className="mt-1.5 rounded-lg bg-amber-400/15 px-2 py-1.5 text-[10px] font-bold leading-snug text-amber-200">
          ⚠️ This view blocks saving (sandboxed panel) — progress lasts this session only.
          Open the game in a new tab to keep your hero, cash &amp; purchases forever.
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <button
          onClick={() => { sfx.pickup(); setConsent(true); }}
          aria-label="Accept cookies and enable profile sync"
          className="flex-1 rounded-lg bg-orange-600 px-3 py-2 text-[11px] font-black uppercase text-white transition-colors hover:bg-orange-500"
        >
          Accept
        </button>
        <button
          onClick={() => { sfx.click(); setLater(true); }}
          aria-label="Not now"
          className="rounded-lg border border-white/20 px-3 py-2 text-[11px] font-black text-white/70 transition-colors hover:bg-white/10"
        >
          Not now
        </button>
      </div>
    </div>
  );
}

/* ---------------- 👋 first-visit name card ---------------- */
const LS_NAME_CARD = "vc_name_card_v1";
/** names nobody may wear: the system voice, staff words, and the auto guest tags */
const RESERVED_NAME = /^(nightline|admin|administrator|moderator|mod|system|server|guest([-_ ]?\w{0,6})?)$/i;
/** why a typed name can't be used (null = good to go) */
function nameProblem(raw: string): string | null {
  const n = raw.trim();
  if (n.length < 2) return "At least 2 characters.";
  if (n.length > 16) return "16 characters max.";
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _.-]*$/u.test(n)) return "Letters, numbers, spaces, - _ . only (start with a letter or number).";
  if (/\s{2,}/.test(n)) return "One space at a time.";
  if (RESERVED_NAME.test(n)) return "That name is reserved — pick another.";
  return null;
}

/** One-time welcome card: a brand-new player names their survivor before
 *  anything else. Shown once per device (the flag is set on save or skip);
 *  players who already have a name never see it. */
function WelcomeNameCard() {
  const playerName = useGame((s) => s.playerName);
  // the game renders client-only (ssr: false), so storage is safe to read here
  const [done, setDone] = useState(() => lsGet(LS_NAME_CARD) === "1");
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  // a name that arrives some other way (the multiplayer form, Profile) also retires the card
  if (done || playerName.trim()) return null;
  const problem = nameProblem(name);
  const finish = (n: string) => {
    lsSet(LS_NAME_CARD, "1");
    setDone(true);
    useGame.getState().setName(n.trim().replace(/\s+/g, " "));
  };
  const save = () => {
    setTouched(true);
    if (problem) { sfx.deny(); return; }
    sfx.pickup();
    finish(name);
  };
  const roll = () => {
    sfx.click();
    const pool = NAME_SUGGESTIONS.filter((s) => s !== name);
    setName(pool[Math.floor(Math.random() * pool.length)] ?? NAME_SUGGESTIONS[0]);
    setTouched(false);
  };
  const skip = () => {
    sfx.click();
    finish(NAME_SUGGESTIONS[Math.floor(Math.random() * NAME_SUGGESTIONS.length)]);
  };
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="name-card-title"
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900/95 p-5 text-white shadow-2xl"
      >
        <div className="text-3xl">🌙</div>
        <h2 id="name-card-title" className="mt-1 text-xl font-black uppercase tracking-wide">Welcome to 7Nights</h2>
        <p className="mt-1 text-sm font-semibold text-white/65">
          What should the town call you? Your name shows in chat, in matches and on the leaderboard.
        </p>
        <form
          className="mt-4"
          onSubmit={(e) => { e.preventDefault(); save(); }}
        >
          <label htmlFor="name-card-input" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-white/70">
            Survivor name
          </label>
          <div className="flex gap-2">
            <Input
              id="name-card-input"
              autoFocus
              value={name}
              maxLength={16}
              autoComplete="off"
              spellCheck={false}
              placeholder="e.g. Chintu"
              onChange={(e) => { setName(e.target.value.slice(0, 16)); setTouched(true); }}
              aria-invalid={touched && !!problem}
              aria-describedby="name-card-hint"
              className="border-white/25 bg-white/10 text-white placeholder:text-white/40"
            />
            <Button
              type="button"
              onClick={roll}
              aria-label="Suggest a random name"
              title="Suggest a name"
              className="shrink-0 rounded-md bg-white/10 px-3 text-lg ring-1 ring-white/20 hover:bg-white/20"
            >
              🎲
            </Button>
          </div>
          <div id="name-card-hint" className={`mt-1.5 min-h-[1rem] text-[11px] font-bold ${touched && problem ? "text-rose-300" : "text-white/45"}`}>
            {touched && problem ? problem : `${name.trim().length}/16 · you can change it later in Profile`}
          </div>
          <Button
            type="submit"
            disabled={!!problem}
            className="mt-3 h-11 w-full rounded-md bg-yellow-400 text-base font-black uppercase tracking-wide text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
          >
            Let&apos;s go
          </Button>
          <button
            type="button"
            onClick={skip}
            className="mt-2 w-full text-center text-[11px] font-bold text-white/50 underline-offset-2 hover:text-white/80 hover:underline"
          >
            Skip — pick a random name for me
          </button>
        </form>
      </motion.div>
    </div>
  );
}

export function Landing({ onQuickPlay }: { onQuickPlay?: () => void }) {
  const setScreen = useGame((s) => s.setScreen);
  const playerName = useGame((s) => s.playerName);
  const careerXp = useGame((s) => s.careerXp);
  const look = useGame((s) => s.look);
  const coins = useGame((s) => s.coins);
  const consent = useGame((s) => s.consent);
  const setConsent = useGame((s) => s.setConsent);
  const syncStatus = useGame((s) => s.syncStatus);
  const pullProfile = useGame((s) => s.pullProfile);
  const daily = useGame((s) => s.daily);
  const ensureDailyToday = useGame((s) => s.ensureDailyToday);
  /* the live season — synced from the cpanel-scheduled calendar on boot */
  const seasonId = useGame((s) => s.seasonId);
  const seasonNum = Number(seasonId.replace("s", "")) || 1;

  /* 🗂️ lobby tab lives in the store so any panel can deep-link straight into
     a tab (locker → "Open the Item Shop" now lands on the full shop page) */
  const landingTab = useGame((s) => s.landingTab);
  const setLandingTabStore = useGame((s) => s.setLandingTab);
  const tab = landingTab as Tab;
  const setTab = (t: Tab) => setLandingTabStore(t);
  const [help, setHelp] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const hasProfile = playerName.trim().length > 0;
  const { rank } = rankFor(careerXp);

  /* audio unlock + warm the leaderboard cache (same as the old landing) */
  useEffect(() => {
    fetch("/api/scores").then((r) => r.json()).then((d) => useGame.getState().setScores(d.scores ?? [])).catch(() => {});
    const evs = ["pointerdown", "keydown", "touchstart"] as const;
    const unlock = () => { primeAudio(); startMusic(); evs.forEach((e) => window.removeEventListener(e, unlock)); };
    evs.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    return () => evs.forEach((e) => window.removeEventListener(e, unlock));
  }, []);

  /* ☁️ logged in + cookies accepted → pull this player's cloud profile ONCE so
     everything they own (hero, cash, purchases, stats) greets them on load */
  useEffect(() => {
    if (consent && playerName.trim()) void pullProfile();
  }, [consent, playerName, pullProfile]);

  /* roll the daily board at local midnight */
  useEffect(() => {
    const tick = () => { ensureDailyToday(); };
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [ensureDailyToday]);

  /* 🗓️ the cpanel-scheduled LIVE season drives the default match arena —
     every boot syncs it (the MatchLobby picker can still override a room) */
  useEffect(() => {
    fetch("/api/seasons")
      .then((r) => r.json())
      .then((d: { active?: { id?: string } | null }) => {
        const id = d?.active?.id;
        if (id && /^s\d+$/.test(id)) useGame.getState().setSeasonId(id);
      })
      .catch(() => {});
  }, []);

  /* 🗂️ every non-lobby tab is a DEDICATED FULL PAGE now (the Item-Shop pattern):
     old deep-links that still ask for a "battlepass"/"challenges"/"career"/
     "news"/"store" tab land on their page instead (the panel is gone) */
  useEffect(() => {
    if (landingTab === "store") {
      setLandingTabStore("lobby");
      setScreen("shop");
    } else if (landingTab === "battlepass" || landingTab === "challenges" || landingTab === "career" || landingTab === "news") {
      setLandingTabStore("lobby");
      setScreen(landingTab);
    }
  }, [landingTab, setLandingTabStore, setScreen]);

  /* keyboard shortcuts — PC lobby feel (typing in chat never triggers them) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key.toLowerCase()) {
        case "p": sfx.click(); setScreen("profile"); break;
        case "l": sfx.click(); setScreen("locker"); break;
        case "s": sfx.click(); setScreen("shop"); break;
        case "c": sfx.click(); setScreen("challenges"); break;
        case "b": sfx.click(); setScreen("battlepass"); break;
        case "n": sfx.click(); setScreen("news"); break;
        case "h": sfx.click(); setHelp(true); break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setScreen]);

  /* SOLO PLAYER — straight into the PUBG-style match lobby. Customization
     lives in the LOCKER, so a first-timer just gets a rolled name and drops
     in; nothing about playing solo requires a creator detour anymore. */
  const play = () => {
    sfx.click();
    if (!hasProfile) {
      const pool = NAME_SUGGESTIONS;
      useGame.getState().setName(pool[Math.floor(Math.random() * pool.length)]);
    }
    if (onQuickPlay) onQuickPlay();
    else setScreen("creator");
  };

  /** tab rail — every non-lobby tab is a dedicated full page (Item Shop pattern):
      the store stays a tab so the rail reads like the big BR games, but it
      navigates away instead of swapping the panel under the 3D stage */
  const openTab = (id: Tab) => {
    sfx.click();
    if (id === "lobby") { setTab("lobby"); return; }
    setLandingTabStore("lobby"); // the lobby dashboard owns the tab rail again on return
    setScreen(id === "store" ? "shop" : id);
  };

  /** left-rail icons — SEASON / SUGGESTED / DAILY are DEDICATED FULL PAGES
   *  now (the Item-Shop pattern): the icon navigates straight there */
  const openLobbyPage = (id: Screen) => {
    sfx.click();
    setTab("lobby");
    setScreen(id);
  };

  /* 💬 the expanded chat renders INSIDE the centre stage, so the menu + rails never disappear */
  const [chatFull, setChatFull] = useState(false);
  /* ONE chat dock per breakpoint: both used to mount (one hidden by CSS), which opened two socket
   * connections per tab — the online count was doubled and every message rang the bell twice */
  const [wide, setWide] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const doneCount = daily.tasks.filter((t) => t.done).length;

  /* the left rail — three full pages reachable from icons (badges live on them) */
  const lobbyPages: { id: Screen; label: string; icon: LucideIcon; badge?: string }[] = [
    { id: "season", label: "Season", icon: Crown, badge: `S${seasonNum}` },
    { id: "suggested", label: "Suggested", icon: Sparkles },
    { id: "daily", label: "Daily", icon: CalendarDays, badge: `${doneCount}/${daily.tasks.length}` },
  ];

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-slate-950 text-white">
      <style>{`
        .lobby-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
        .lobby-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,.16); border-radius: 4px; }
        .lobby-scroll::-webkit-scrollbar-track { background: transparent; }
      `}</style>

      {/* photoreal horror night backdrop — the lobby matches the rigged GLB cast */}
      <div aria-hidden className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url(/hero-lobby-night.png)" }} />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-slate-950/72 via-slate-950/32 to-slate-950/88" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_42%,rgba(2,6,23,0.48)_100%)]" />

      {/* ================= top bar: logo band + tabs + chips ================= */}
      <header className="relative z-30 flex items-center gap-2 px-2 pt-2 sm:gap-3 sm:px-3">
        {/* angled logo band */}
        <div className="shrink-0 select-none -skew-x-[10deg] rounded-[3px] border border-white/15 bg-slate-950/95 px-3.5 py-1.5 shadow-xl backdrop-blur sm:px-5">
          <span className="block skew-x-[10deg] text-xl font-black italic leading-none tracking-tight text-white sm:text-2xl">
            7<span className="text-orange-500 drop-shadow-[0_0_14px_rgba(249,115,22,0.55)]">NIGHTS</span>
          </span>
        </div>

        {/* tab rail */}
        <nav role="tablist" aria-label="Lobby sections" className="lobby-scroll flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-0.5">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                title={t.id === "store" ? "Open the full Item Shop page [S]" : undefined}
                onClick={() => {
                  if (t.id === "store") { sfx.click(); setScreen("shop"); } // 🛒 the shop is its own page now
                  else openTab(t.id);
                }}
                className={`-skew-x-[10deg] shrink-0 rounded-[3px] px-3 py-1.5 ring-1 transition-all sm:px-3.5 ${
                  active
                    ? "bg-yellow-400 shadow-[0_0_16px_rgba(253,224,71,0.4)] ring-yellow-300"
                    : t.id === "store"
                      ? "bg-slate-950/85 ring-white/15 hover:bg-orange-900/80 hover:ring-orange-300/40"
                      : "bg-slate-950/85 ring-white/15 hover:bg-slate-800/90 hover:ring-white/30"
                }`}
              >
                <span className={`block skew-x-[10deg] whitespace-nowrap text-[10px] font-black uppercase tracking-wider sm:text-[11px] ${active ? "text-slate-950" : "text-white/85"}`}>
                  {t.label}
                  {t.key && <span className={`ml-1 text-[9px] ${active ? "text-slate-800" : "text-white/40"}`}>[{t.key}]</span>}
                </span>
              </button>
            );
          })}
          {/* LOCKER — the PUBG-style loadout hub: equipped purchases + styles */}
          <button
            role="tab"
            aria-selected={false}
            onClick={() => { sfx.click(); setScreen("locker"); }}
            className="-skew-x-[10deg] shrink-0 rounded-[3px] bg-slate-950/85 px-3 py-1.5 ring-1 ring-white/15 transition-all hover:bg-slate-800/90 hover:ring-white/30 sm:px-3.5"
          >
            <span className="flex skew-x-[10deg] items-center gap-1 whitespace-nowrap text-[10px] font-black uppercase tracking-wider text-white/85 sm:text-[11px]">
              <Pencil size={11} /> Locker <span className="text-[9px] text-white/40">[L]</span>
            </span>
          </button>
        </nav>

        {/* right chips — 💰 collected cash, XP wallet, crew count, dialogs, avatar */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div
            title="Collected cash — banked from roaming the town. Spend it in the Item Shop!"
            className="flex items-center gap-1.5 rounded-[3px] border border-yellow-300/40 bg-yellow-400/15 px-2.5 py-1.5 backdrop-blur"
          >
            <span aria-hidden className="text-[13px] leading-none">💰</span>
            <span className="text-xs font-black tabular-nums text-yellow-300">${coins.toLocaleString()}</span>
            <span className="hidden text-[9px] font-bold uppercase text-yellow-200/70 sm:inline">CASH</span>
          </div>
          <div title="Career XP" className="flex items-center gap-1.5 rounded-[3px] border border-white/15 bg-slate-950/85 px-2.5 py-1.5 backdrop-blur">
            <Star size={13} className="text-yellow-300" fill="currentColor" />
            <span className="text-xs font-black tabular-nums text-white">{careerXp.toLocaleString()}</span>
            <span className="hidden text-[9px] font-bold uppercase text-white/45 sm:inline">XP</span>
          </div>
          {consent && (
            <div
              title={`Player profile sync: ${syncStatus}`}
              aria-label={`Profile sync ${syncStatus}`}
              className="hidden items-center rounded-[3px] border border-white/15 bg-slate-950/85 px-2 py-1.5 backdrop-blur sm:flex"
            >
              {syncStatus === "saving" ? (
                <CloudUpload size={13} className="animate-pulse text-yellow-300" />
              ) : syncStatus === "saved" ? (
                <Cloud size={13} className="text-emerald-300" />
              ) : syncStatus === "offline" ? (
                <CloudOff size={13} className="text-rose-300" />
              ) : (
                <Cloud size={13} className="text-white/50" />
              )}
            </div>
          )}
          <div title="Friends online" className="hidden items-center gap-1.5 rounded-[3px] border border-white/15 bg-slate-950/85 px-2.5 py-1.5 backdrop-blur md:flex">
            <Users size={13} className="text-teal-300" />
            <span className="text-xs font-black tabular-nums text-white">0</span>
          </div>
          <Button size="icon" variant="ghost" aria-label="How to play" title="How to play [H]"
            onClick={() => { sfx.click(); setHelp(true); }}
            className="h-9 w-9 rounded-[3px] text-white/80 hover:bg-white/10 hover:text-white">
            <Info size={17} />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Open settings" title="Settings"
            onClick={() => { sfx.click(); setSettingsOpen(true); }}
            className="h-9 w-9 rounded-[3px] text-white/80 hover:bg-white/10 hover:text-white">
            <Settings size={17} />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Open profile" title="Profile [P]"
            onClick={() => { sfx.click(); setScreen("profile"); }}
            className="h-9 w-9 rounded-full p-0 hover:bg-white/10">
            <RankBadge xp={careerXp} size={28} />
          </Button>
        </div>
      </header>

      {/* ================= main: left rail + center stage ================= */}
      <main className="lobby-scroll relative z-0 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-2 py-3 pb-2 sm:px-3 lg:z-40 lg:flex-row lg:overflow-hidden">
        {/* -------- left rail: Season / Suggested / Daily full-page links -------- */}
        <aside className="order-2 w-full shrink-0 lg:order-1 lg:w-14">
          <div role="tablist" aria-label="Lobby pages" className="flex flex-row gap-1.5 lg:mt-8 lg:flex-col">
            {lobbyPages.map((c) => {
              const RailIcon = c.icon;
              return (
                <button
                  key={c.id}
                  role="tab"
                  aria-label={`Open the ${c.label} page`}
                  title={`${c.label}${c.badge ? ` — ${c.badge}` : ""} — full page`}
                  onClick={() => openLobbyPage(c.id)}
                  className="relative flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-md border border-white/15 bg-slate-950/85 text-white/70 backdrop-blur transition-all hover:border-orange-400/60 hover:bg-slate-800/90 hover:text-white"
                >
                  <RailIcon size={18} />
                  <span className="text-[8px] font-black uppercase tracking-wider">{c.label}</span>
                  {c.badge && (
                    <span
                      className={`absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-black text-white ring-2 ring-slate-950 ${
                        c.id === "daily" && doneCount === daily.tasks.length ? "bg-emerald-500" : "bg-orange-600"
                      }`}
                    >
                      {c.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* -------- center: the survivor stage --------
             Left and right rails are the same 56px width now, so a plain
             flex-1 stage sits dead-center — hero, name plate and rank pill
             all line up like the big-game lobbies. */}
        <section
          aria-label="Your survivor — drag to spin"
          className={`relative order-1 w-full lg:order-2 lg:h-auto lg:min-h-0 lg:flex-1 ${chatFull ? "h-[68vh] min-h-[420px]" : "h-[44vh] min-h-[300px]"}`}
        >
          {/* name plate + rank pill (Fortnite center-stage) */}
          {!chatFull && (<>
          <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 text-center">
            <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-slate-950/75 px-4 py-1.5 ring-1 ring-white/20 backdrop-blur">
              {rank.id === "legend" && <Crown size={15} className="shrink-0 text-yellow-300" />}
              <RankBadge xp={careerXp} size={22} />
              <span className="max-w-[190px] truncate text-sm font-black text-white">{hasProfile ? playerName : "Unnamed survivor"}</span>
              <button
                onClick={() => { sfx.click(); setScreen("creator"); }}
                aria-label="Edit survivor in locker"
                title="Edit in locker [L]"
                className="rounded-full bg-white/10 p-1 text-white/75 transition-colors hover:bg-white/25 hover:text-white"
              >
                <Pencil size={12} />
              </button>
            </div>
            {/* rank pill — moved up from under the stage circle into the old
                READY badge's slot (the Not-ready badge is gone for good) */}
            <div className="mt-1.5 inline-block">
              <div className="flex items-center gap-2 whitespace-nowrap rounded-full bg-black/55 px-4 py-1.5 text-[11px] font-black text-yellow-200 ring-1 ring-yellow-300/40 backdrop-blur">
                <Zap size={13} className="shrink-0 text-yellow-300" />
                {rank.emoji} {rank.name} · {careerXp.toLocaleString()} XP
              </div>
            </div>
          </div>

          {/* the rigged GLB survivor standing on the lobby floor (drag to spin) */}
          <div className="absolute inset-0">
            <LobbyStage look={look} />
          </div>
          </>)}
          {/* portal target for the expanded chat page (click-through while the chat is small) */}
          <div ref={setStageEl} className={`absolute inset-0 ${chatFull ? "z-30" : "pointer-events-none"}`} />
        </section>

        {/* -------- right rail: the chat icon rides UP opposite the Season icon --------
             Same rail-icon style, same top offset (mt-8) as the left rail — mirrored.
             Its panel opens DOWNWARD from a fixed spot under the header (placement="rail"). */}
        <div className="order-3 hidden shrink-0 lg:order-3 lg:mt-8 lg:flex lg:w-14 lg:flex-col lg:items-center">
          {wide === true && <GlobalChatDock name={playerName} placement="rail" stageEl={stageEl} onFullChange={setChatFull} />}
        </div>
      </main>

      {/* ================= bottom bar: play buttons + chat dock (mobile) ================= */}
      <footer className="relative z-30 flex flex-col gap-2 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-3 lg:flex-row lg:items-end lg:justify-end">
        <div className="relative flex flex-col gap-2 lg:w-80">
          {/* mobile keeps the chat dock here — desktop moved it to the right rail */}
          <div className="flex items-center justify-end gap-3 lg:hidden">
            {wide === false && <GlobalChatDock name={playerName} placement="dock" stageEl={stageEl} onFullChange={setChatFull} />}
          </div>
          {/* desktop: controller-style hints */}
          <div className="hidden items-center justify-end gap-3 text-[10px] font-bold text-white/45 lg:flex">
            <span><kbd className="rounded bg-white/10 px-1">H</kbd> help</span>
            <span><kbd className="rounded bg-white/10 px-1">P</kbd> profile</span>
            <span><kbd className="rounded bg-white/10 px-1">L</kbd> locker</span>
            <span><kbd className="rounded bg-white/10 px-1">C</kbd> challenges</span>
          </div>

          {/* squads fill — multiplayer lobby */}
          <Button
            onClick={() => { sfx.click(); setScreen("lobby"); }}
            aria-label="Open multiplayer — host or join a night"
            className="h-12 w-full rounded-md bg-slate-700/85 font-black text-white ring-1 ring-white/25 backdrop-blur transition-colors hover:bg-slate-600/90"
          >
            <span className="flex w-full items-center justify-center gap-2">
              <Users size={18} className="shrink-0 text-teal-300" />
              <span className="text-base uppercase tracking-wide">Multiplayer</span>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">squads · host · join</span>
            </span>
          </Button>

          {/* the big yellow SOLO PLAYER — always ready, no creator detour */}
          <Button
            onClick={play}
            aria-label="Solo player — queue into a night"
            className="h-16 w-full rounded-md bg-yellow-400 text-2xl font-black italic uppercase tracking-wide text-slate-950 shadow-[0_6px_0_rgba(161,98,7,0.55)] transition-all hover:bg-yellow-300 active:translate-y-0.5 active:shadow-[0_3px_0_rgba(161,98,7,0.55)]"
          >
            <span className="flex items-center gap-3">
              <Play size={26} fill="currentColor" />
              Solo Player
            </span>
          </Button>
        </div>
      </footer>

      <WelcomeNameCard />
      <HowToPlay open={help} onOpenChange={setHelp} />
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <StatsDialog open={statsOpen} onOpenChange={setStatsOpen} />
      <HistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} />
    </div>
  );
}
