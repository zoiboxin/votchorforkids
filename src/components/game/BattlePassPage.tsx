"use client";

/**
 * BattlePassPage — the full-page 🎫 SEASON PASS, professionally presented.
 *
 * PUBG / Fortnite-style: season hero header (name plate, days-left, premium
 * CTA with a real PURCHASE CONFIRMATION dialog), a 50-tier reward track
 * (FREE row on top · PREMIUM gold row below, milestone tiers wear banners),
 * claim buttons that pay REAL rewards (coins → wallet, XP → profile bonus),
 * a Claim-All sweep, the rank ladder, and the game ad carousel.
 *
 * Correctness contract (the "tier is half but I can claim" fix):
 *   • The progress panel shows the tier the player is WORKING TOWARD
 *     (tierProgress), so a half bar always means "not claimable yet".
 *   • claim() re-validates careerXp >= tier.xp — an unreached tier can never
 *     pay out through ANY path, UI or otherwise.
 *   • Premium is behind a confirmation dialog: the unlock button never
 *     charges $999 on a stray click, and locked gold reward boxes deep-link
 *     into the same dialog.
 *
 * Progress = career XP (every banked point + daily/quest bonus, forever).
 * Claims persist per season in localStorage (votechor_bp_v1); the premium
 * unlock is a real wallet purchase (bp-premium) so it survives cloud sync.
 */

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  BadgeCheck, Check, ChevronLeft, ChevronRight, Crown, Flame, Lock,
  ShieldCheck, Sparkles, Ticket, Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useGame } from "./store";
import { sfx } from "@/lib/game/audio";
import { RANKS } from "@/lib/game/ranks";
import {
  BP_PREMIUM_ITEM_ID, BP_PREMIUM_PRICE, BP_TIERS, BP_TIERS_COUNT, XP_PER_TIER,
  bpClaims, bpMarkClaimed, bpMarkManyClaimed, claimKey, seasonWindow, tierProgress,
  type BpReward, type BpTier,
} from "@/lib/game/battlepass";
import { AdCarousel, PageShell, Strip, XpBar } from "./PageKit";

/* ================================================================
 *  reward rarity system — frames, art plates & tags
 * ================================================================ */

interface Rarity {
  tag: string;      // micro label under the reward
  frame: string;    // tile border + wash
  label: string;    // reward-text color
}

function rarityOf(reward: BpReward, milestone: boolean): Rarity {
  if (milestone) {
    return {
      tag: "milestone",
      frame: "border-amber-300/80 bg-gradient-to-b from-amber-400/15 via-rose-500/8 to-transparent shadow-[0_0_18px_rgba(251,191,36,0.3)]",
      label: "text-amber-200",
    };
  }
  if (reward.kind === "coins") {
    return { tag: "cash", frame: "border-amber-300/55 bg-gradient-to-b from-amber-400/12 to-transparent", label: "text-yellow-300" };
  }
  if (reward.kind === "xp") {
    return { tag: "bonus xp", frame: "border-emerald-300/55 bg-gradient-to-b from-emerald-400/12 to-transparent", label: "text-emerald-300" };
  }
  return { tag: "cosmetic", frame: "border-fuchsia-300/60 bg-gradient-to-b from-fuchsia-400/14 to-transparent", label: "text-fuchsia-200" };
}

/* ---------- CSS-drawn reward art (no bare emoji — composed plates) ---------- */

function CoinArt({ big }: { big?: boolean }) {
  return (
    <div aria-hidden className={`relative h-10 w-12 ${big ? "scale-110" : ""}`}>
      {/* stacked coin discs */}
      <div className="absolute bottom-0.5 left-1/2 h-2 w-9 -translate-x-1/2 rounded-[50%] bg-gradient-to-b from-amber-600 to-amber-800 ring-1 ring-amber-400/50" />
      <div className="absolute bottom-[9px] left-1/2 h-2 w-9 -translate-x-1/2 rounded-[50%] bg-gradient-to-b from-amber-500 to-amber-700 ring-1 ring-amber-300/70" />
      <div className="absolute bottom-[18px] left-1/2 flex h-4 w-9 -translate-x-1/2 items-center justify-center rounded-[50%] bg-gradient-to-b from-yellow-200 via-yellow-300 to-amber-500 text-[9px] font-black text-amber-900 ring-1 ring-yellow-100/90 shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
        $
      </div>
      <div className="absolute -right-0.5 top-1 h-1.5 w-1.5 rounded-full bg-yellow-200/90 shadow-[0_0_6px_rgba(253,224,71,0.8)]" />
      <div className="absolute left-0 top-2.5 h-1 w-1 rounded-full bg-amber-200/70" />
    </div>
  );
}

function GemArt({ big }: { big?: boolean }) {
  return (
    <div aria-hidden className="relative flex h-10 w-12 items-center justify-center">
      <div
        className={`relative h-6 w-6 rotate-45 rounded-[5px] bg-gradient-to-br from-emerald-200 via-emerald-400 to-teal-700 ring-1 ring-emerald-100/80 shadow-[0_0_12px_rgba(52,211,153,0.55)] ${big ? "scale-110" : ""}`}
      >
        <div className="absolute inset-1 rounded-[3px] bg-gradient-to-tl from-white/55 to-transparent" />
      </div>
      <div className="absolute right-[26%] top-[22%] h-1 w-1 rotate-45 bg-emerald-100" />
      <div className="absolute bottom-[24%] left-[26%] h-1 w-1 rotate-45 bg-emerald-100/80" />
      <div className="absolute -left-1 bottom-1 h-1.5 w-1.5 rounded-full bg-emerald-300/80 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
    </div>
  );
}

function FlairArt({ emoji, locked }: { emoji: string; locked?: boolean }) {
  return (
    <div aria-hidden className="relative flex h-10 w-12 items-center justify-center">
      <div className="absolute h-9 w-9 rounded-full bg-gradient-to-b from-fuchsia-400/25 to-rose-500/15 ring-2 ring-fuchsia-300/50 shadow-[0_0_12px_rgba(232,121,249,0.4)]" />
      <span className={`relative text-lg leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)] ${locked ? "grayscale" : ""}`}>{emoji}</span>
      <div className="absolute bottom-0.5 left-1/2 h-1 w-7 -translate-x-1/2 rounded-[50%] bg-fuchsia-300/25" />
    </div>
  );
}

function RewardArt({ reward, milestone, locked }: { reward: BpReward; milestone: boolean; locked?: boolean }) {
  if (reward.kind === "coins") return <CoinArt big={milestone} />;
  if (reward.kind === "xp") return <GemArt big={milestone} />;
  return <FlairArt emoji={reward.emoji} locked={locked} />;
}

/* ================================================================
 *  RewardBox — one reward plate inside a tier card
 * ================================================================ */

function RewardBox({
  reward, milestone, premium, owned, unlocked, claimed, onClaim, onLockedClick,
}: {
  reward: BpReward;
  milestone: boolean;
  premium: boolean;      // sits on the gold track?
  owned: boolean;        // premium track unlocked?
  unlocked: boolean;     // tier reached?
  claimed: boolean;
  onClaim: () => void;
  onLockedClick: () => void;
}) {
  const lockedTrack = premium && !owned;
  const canClaim = unlocked && !lockedTrack && !claimed;
  const rar = rarityOf(reward, milestone);

  /* display: big number + unit tag (structured, not bare emoji) */
  const big = reward.kind === "coins" ? `$${reward.n}` : reward.kind === "xp" ? `+${reward.n}` : reward.label;

  return (
    <div
      className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-lg border px-1.5 pb-1.5 pt-2 text-center transition-colors ${
        claimed
          ? "border-emerald-300/50 bg-emerald-400/10"
          : canClaim
            ? "border-yellow-300/80 bg-yellow-400/12 shadow-[0_0_16px_rgba(253,224,71,0.4)]"
            : lockedTrack
              ? "border-white/10 bg-black/30 opacity-80"
              : unlocked
                ? rar.frame
                : "border-white/10 bg-black/25 opacity-55"
      }`}
    >
      {premium && (
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-yellow-300 to-amber-400 px-1.5 py-px text-[8px] font-black uppercase tracking-wider text-slate-950 shadow">
          gold
        </span>
      )}
      {milestone && (
        <span aria-hidden className="absolute inset-x-1.5 top-0 h-px bg-gradient-to-r from-transparent via-amber-300 to-transparent" />
      )}

      <RewardArt reward={reward} milestone={milestone} locked={lockedTrack || !unlocked} />

      {/* structured label: big value + rarity tag */}
      <span className={`text-[11px] font-black leading-none tracking-tight ${rar.label} ${reward.kind === "flair" ? "text-[9px] leading-tight" : ""}`}>
        {big}
      </span>
      <span className="text-[7px] font-black uppercase tracking-[0.14em] text-white/35">{rar.tag}</span>

      {claimed ? (
        <span className="mt-0.5 flex items-center gap-0.5 text-[9px] font-black uppercase text-emerald-300">
          <Check size={10} strokeWidth={3.5} /> claimed
        </span>
      ) : canClaim ? (
        <button
          onClick={onClaim}
          className="mt-0.5 rounded-full bg-yellow-400 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-slate-950 shadow-[0_2px_0_rgba(161,98,7,0.55)] transition-transform hover:scale-105 active:scale-95"
        >
          claim
        </button>
      ) : lockedTrack ? (
        /* locked gold reward — deep-links into the premium purchase dialog */
        <button
          onClick={onLockedClick}
          className="mt-0.5 flex items-center gap-0.5 rounded-full bg-gradient-to-r from-yellow-300/90 to-amber-400/90 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-slate-950 shadow-[0_2px_0_rgba(161,98,7,0.45)] transition-transform hover:scale-105 active:scale-95"
          aria-label="Unlock the gold track to claim this reward"
        >
          <Lock size={9} /> unlock
        </button>
      ) : (
        <span className="mt-0.5 flex items-center gap-0.5 text-[9px] font-black uppercase text-white/40">
          <Lock size={9} /> {unlocked ? "—" : "locked"}
        </span>
      )}
    </div>
  );
}

/* ================================================================
 *  TierCard — one tier: header, state chip, progress, two rows
 * ================================================================ */

function TierCard({
  tier, careerXp, claimed, premiumOwned, onClaim, onLockedClick, mode,
}: {
  tier: BpTier;
  careerXp: number;
  claimed: ReadonlySet<string>;
  premiumOwned: boolean;
  onClaim: (track: "f" | "p", t: number) => void;
  onLockedClick: () => void;
  mode: "all" | "free" | "premium";
}) {
  const prevXp = (tier.tier - 1) * XP_PER_TIER;
  const completed = careerXp >= tier.xp;
  const inProgress = !completed && careerXp >= prevXp;
  const intoPct = inProgress ? Math.min(1, (careerXp - prevXp) / XP_PER_TIER) : 0;
  const milestone = tier.tier % 10 === 0;

  const freeClaimed = claimed.has(claimKey("f", tier.tier));
  const goldClaimed = claimed.has(claimKey("p", tier.tier));
  const done = freeClaimed && (premiumOwned ? goldClaimed : true);

  return (
    <div
      data-tier={tier.tier}
      className={`relative flex w-[124px] shrink-0 snap-center flex-col gap-1 rounded-xl border p-1.5 pt-2 transition-colors sm:w-[136px] ${
        inProgress
          ? "border-yellow-300/80 bg-yellow-400/10 shadow-[0_0_22px_rgba(253,224,71,0.35)]"
          : milestone
            ? "border-amber-300/50 bg-gradient-to-b from-amber-400/8 to-slate-950/80"
            : completed
              ? "border-emerald-300/35 bg-slate-900/70"
              : "border-white/10 bg-slate-950/75"
      }`}
    >
      {/* milestone banner strip */}
      {milestone && (
        <span aria-hidden className="absolute inset-x-2 top-0 h-[3px] rounded-b bg-gradient-to-r from-amber-300 via-rose-300 to-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.5)]" />
      )}

      {/* tier header + state chip */}
      <div className="flex items-center justify-between gap-1 px-1">
        <span className={`flex items-center gap-1 text-[10px] font-black uppercase tabular-nums ${inProgress ? "text-yellow-200" : milestone ? "text-amber-200" : "text-white/65"}`}>
          {milestone && <Crown size={10} className="text-amber-300" />}
          Tier {tier.tier}
        </span>
        {done ? (
          <span className="rounded-[3px] bg-emerald-400/20 px-1 py-px text-[7px] font-black uppercase tracking-wider text-emerald-300">done</span>
        ) : completed ? (
          <span className="rounded-[3px] bg-emerald-400/15 px-1 py-px text-[7px] font-black uppercase tracking-wider text-emerald-200/90">unlocked</span>
        ) : inProgress ? (
          <span className="rounded-[3px] bg-yellow-400/20 px-1 py-px text-[7px] font-black uppercase tracking-wider text-yellow-200">
            {Math.round(intoPct * 100)}%
          </span>
        ) : (
          <span className="rounded-[3px] bg-black/40 px-1 py-px text-[7px] font-black uppercase tracking-wider text-white/40">locked</span>
        )}
      </div>

      {/* in-progress mini bar — the tier fills BEFORE its claim unlocks */}
      {inProgress && (
        <div className="px-1">
          <XpBar pct={intoPct} h="h-1" bar="from-yellow-400 to-amber-300" />
        </div>
      )}

      {/* free reward (hidden on the gold-only view) */}
      {mode !== "premium" && (
        <RewardBox
          reward={tier.free}
          milestone={milestone}
          premium={false}
          owned
          unlocked={completed}
          claimed={freeClaimed}
          onClaim={() => onClaim("f", tier.tier)}
          onLockedClick={onLockedClick}
        />
      )}
      {/* premium reward (hidden on the free-only view) */}
      {mode !== "free" && (
        <RewardBox
          reward={tier.premium}
          milestone={milestone}
          premium
          owned={premiumOwned}
          unlocked={completed}
          claimed={goldClaimed}
          onClaim={() => onClaim("p", tier.tier)}
          onLockedClick={onLockedClick}
        />
      )}
      {/* XP requirement */}
      <div className="px-1 pb-0.5 text-center text-[8px] font-bold uppercase tracking-wider tabular-nums text-white/35">
        {tier.xp.toLocaleString()} xp req
      </div>
    </div>
  );
}

/* ================================================================
 *  ProgressRail — slim season rail with milestone ticks + marker
 * ================================================================ */

function ProgressRail({ careerXp }: { careerXp: number }) {
  const pct = Math.min(1, careerXp / (BP_TIERS_COUNT * XP_PER_TIER));
  return (
    <div className="px-4 pb-1 pt-3">
      <div className="relative h-2 rounded-full bg-black/60 ring-1 ring-white/12">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-500 via-yellow-400 to-amber-300"
          initial={{ width: 0 }}
          animate={{ width: `${pct * 100}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
        {/* milestone nodes */}
        {[10, 20, 30, 40, 50].map((t) => (
          <div
            key={t}
            title={`Tier ${t} milestone`}
            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-200 bg-slate-900 shadow-[0_0_6px_rgba(251,191,36,0.5)]"
            style={{ left: `${(t / BP_TIERS_COUNT) * 100}%` }}
          />
        ))}
        {/* position marker */}
        <div
          className="absolute top-1/2 z-10 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-yellow-300 shadow-[0_0_12px_rgba(253,224,71,0.85)]"
          style={{ left: `${pct * 100}%` }}
        />
      </div>
      <div className="mt-1 flex items-center justify-between text-[8px] font-black uppercase tracking-wider text-white/35">
        <span>tier 1</span>
        <span className="hidden sm:inline">milestones every 10 tiers</span>
        <span>tier 50 · legend crown</span>
      </div>
    </div>
  );
}

/* ================================================================
 *  PremiumDialog — the gold-track purchase flow (confirm before charge)
 * ================================================================ */

function PremiumDialog({
  open, onOpenChange, coins, seasonName, onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  coins: number;
  seasonName: string;
  onConfirm: () => void;
}) {
  const owned = coins >= BP_PREMIUM_PRICE;
  const short = BP_PREMIUM_PRICE - coins;
  const after = coins - BP_PREMIUM_PRICE;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden border border-amber-300/45 bg-slate-950/95 p-0 text-white shadow-[0_0_80px_rgba(251,191,36,0.28)]">
        {/* gold crest header */}
        <div className="relative bg-gradient-to-r from-amber-500/25 via-yellow-400/15 to-rose-500/20 px-5 pb-4 pt-5">
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-yellow-300 to-amber-500 text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.55)] ring-2 ring-yellow-200/70">
              <Crown size={24} />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-black uppercase italic tracking-wide text-amber-200 drop-shadow-[0_2px_0_rgba(0,0,0,0.5)]">
                Unlock BP Premium
              </DialogTitle>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
                {seasonName} · one purchase · whole season
              </p>
            </div>
          </div>
        </div>

        {/* what's inside */}
        <ul className="space-y-2 px-5 py-4 text-[11px] font-bold leading-snug text-white/80">
          <li className="flex items-start gap-2">
            <BadgeCheck size={14} className="mt-0.5 shrink-0 text-amber-300" />
            <span><b className="text-white">All {BP_TIERS_COUNT} gold reward tiers</b> — every tier pays a second, richer reward.</span>
          </li>
          <li className="flex items-start gap-2">
            <BadgeCheck size={14} className="mt-0.5 shrink-0 text-amber-300" />
            <span><b className="text-white">Double milestone jackpots</b> — tiers 10-50 pay up to <b className="text-yellow-300">$2,000</b> cash on the gold row.</span>
          </li>
          <li className="flex items-start gap-2">
            <BadgeCheck size={14} className="mt-0.5 shrink-0 text-amber-300" />
            <span><b className="text-white">12 gold cosmetic skins</b> — the fuchsia flair line goes gold, crowned by the <b className="text-amber-200">Legend Crown</b> at tier 50.</span>
          </li>
          <li className="flex items-start gap-2">
            <BadgeCheck size={14} className="mt-0.5 shrink-0 text-amber-300" />
            <span><b className="text-white">Claims pay for real</b> — cash lands in your wallet, XP on your profile, instantly.</span>
          </li>
        </ul>

        {/* price panel */}
        <div className="mx-5 mb-4 rounded-lg border border-amber-300/30 bg-black/45 px-3.5 py-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-white/70">
            <span className="flex items-center gap-1.5"><Ticket size={12} className="text-amber-300" /> BP Premium</span>
            <span className="font-black tabular-nums text-white">${BP_PREMIUM_PRICE.toLocaleString()}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] font-bold text-white/70">
            <span className="flex items-center gap-1.5"><Wallet size={12} className="text-yellow-300" /> Your balance</span>
            <span className="font-black tabular-nums text-yellow-300">${coins.toLocaleString()}</span>
          </div>
          <div className="mt-1.5 border-t border-white/10 pt-1.5">
            {owned ? (
              <div className="flex items-center justify-between text-[11px] font-black">
                <span className="text-white/80">Balance after purchase</span>
                <span className="tabular-nums text-emerald-300">${after.toLocaleString()}</span>
              </div>
            ) : (
              <div className="flex items-center justify-between text-[11px] font-black">
                <span className="text-white/80">Still needed</span>
                <span className="tabular-nums text-rose-300">${short.toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>

        {/* actions */}
        <div className="flex flex-col gap-2 px-5 pb-5">
          <Button
            onClick={onConfirm}
            disabled={!owned}
            className="w-full rounded-lg bg-gradient-to-r from-yellow-300 to-amber-400 px-4 py-2.5 text-[12px] font-black uppercase tracking-wider text-slate-950 shadow-[0_4px_0_rgba(161,98,7,0.55)] hover:from-yellow-200 hover:to-amber-300 disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-700 disabled:text-white/40 disabled:shadow-none"
            aria-label="Confirm BP Premium purchase"
          >
            <ShieldCheck size={15} className="mr-1.5" />
            {owned ? `Confirm purchase — $${BP_PREMIUM_PRICE.toLocaleString()}` : "Not enough cash"}
          </Button>
          {!owned && (
            <p className="text-center text-[10px] font-bold text-amber-200/80">
              You&apos;re <span className="font-black">${short.toLocaleString()}</span> short — roam the town &amp; bank cash, then come back.
            </p>
          )}
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="w-full rounded-lg border border-white/15 bg-black/30 px-4 py-2 text-[11px] font-black uppercase tracking-wider text-white/70 hover:bg-black/50 hover:text-white"
          >
            {owned ? "Not now" : "Back to the grind"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ================================================================
 *  BattlePassPage
 * ================================================================ */

export function BattlePassPage() {
  const coins = useGame((s) => s.coins);
  const owned = useGame((s) => s.owned);
  const careerXp = useGame((s) => s.careerXp);
  const buyItem = useGame((s) => s.buyItem);
  const bankCoins = useGame((s) => s.bankCoins);
  const addBonusXp = useGame((s) => s.addBonusXp);
  const pushToast = useGame((s) => s.pushToast);

  const season = seasonWindow();
  /* claims hydrate lazily on first render — GameRoot is ssr:false, so the
     window (and localStorage) is always present when this page mounts */
  const [claimed, setClaimed] = useState<ReadonlySet<string>>(() => new Set(bpClaims(season.no)));
  const [filter, setFilter] = useState<"all" | "free" | "premium">("all");
  const [premiumOpen, setPremiumOpen] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrolledRef = useRef(false);

  const premiumOwned = owned.includes(BP_PREMIUM_ITEM_ID);
  /* the tier the player is WORKING TOWARD — a half bar always means
     "this tier is NOT claimable yet" (fixes the off-by-one display) */
  const prog = tierProgress(careerXp);
  const completedTiers = Math.min(BP_TIERS_COUNT, Math.floor(careerXp / XP_PER_TIER));
  const freeClaimedCount = Array.from(claimed).filter((k) => k.startsWith("f")).length;
  const goldClaimedCount = Array.from(claimed).filter((k) => k.startsWith("p")).length;
  const nextMilestone = BP_TIERS.find((t) => t.tier > prog.tier && t.tier % 10 === 0) ?? BP_TIERS[BP_TIERS_COUNT - 1];
  /* the track filter hides one reward row per card — ALL shows both */
  const trackMode = filter;

  /** pay a claim for real — with FULL validation: unreached or already-claimed
   *  tiers can never pay, whatever path pokes this function */
  const claim = (track: "f" | "p", tier: number) => {
    const t = BP_TIERS[tier - 1];
    if (!t) return;
    const key = claimKey(track, tier);
    if (claimed.has(key)) return;                       // 🔒 no double payouts
    if (careerXp < t.xp) {                              // 🔒 tier not earned — the "half tier" guard
      sfx.bonk();
      pushToast(`🔒 Tier ${tier} isn't earned yet — ${t.xp.toLocaleString()} XP needed, you're ${Math.max(0, t.xp - careerXp).toLocaleString()} short.`, "info");
      return;
    }
    if (track === "p" && !premiumOwned) {               // 🔒 gold track not purchased
      sfx.click();
      setPremiumOpen(true);
      return;
    }
    const reward = track === "f" ? t.free : t.premium;
    sfx.pickup();
    if (reward.kind === "coins" && reward.n > 0) {
      bankCoins(reward.n);
      pushToast(`🎫 Pass reward — $${reward.n} cash banked!`, "good");
    } else if (reward.kind === "xp" && reward.n > 0) {
      addBonusXp(reward.n);
      pushToast(`🎫 Pass reward — +${reward.n} bonus XP!`, "good");
    } else {
      pushToast(`🎫 Pass reward — ${reward.emoji} ${reward.label} unlocked!`, "good");
    }
    setClaimed(new Set(bpMarkClaimed(season.no, key)));
  };

  /** Claim All — sweeps every earned, unclaimed reward on the visible filter
   *  and PAYS them for real (cash → wallet, XP → bonus pool) */
  const claimAll = () => {
    const keys: string[] = [];
    let cash = 0, xp = 0, flair = 0;
    for (const t of BP_TIERS) {
      if (careerXp < t.xp) break;                       // tiers are XP-ascending — first gap ends the sweep
      const wantFree = filter !== "premium" && !claimed.has(claimKey("f", t.tier));
      const wantGold = premiumOwned && filter !== "free" && !claimed.has(claimKey("p", t.tier));
      for (const [want, track, r] of [
        [wantFree, "f", t.free],
        [wantGold, "p", t.premium],
      ] as const) {
        if (!want) continue;
        keys.push(claimKey(track, t.tier));
        if (r.kind === "coins") cash += r.n;
        else if (r.kind === "xp") xp += r.n;
        else flair++;
      }
    }
    if (keys.length === 0) {
      sfx.click();
      pushToast(
        premiumOwned || filter === "free"
          ? "Nothing ready to claim — fill a tier's XP bar first."
          : "Free track clear! Gold rewards are waiting behind BP Premium.",
        "info",
      );
      return;
    }
    sfx.deliver();
    /* 💰 pay for real — the sweep must never just mark-and-forget */
    if (cash > 0) bankCoins(cash);
    if (xp > 0) addBonusXp(xp);
    setClaimed(new Set(bpMarkManyClaimed(season.no, keys)));
    const bits = [
      cash ? `$${cash.toLocaleString()} cash` : null,
      xp ? `+${xp.toLocaleString()} XP` : null,
      flair ? `${flair} cosmetic${flair > 1 ? "s" : ""}` : null,
    ].filter(Boolean).join(" · ");
    pushToast(`🎫 Claimed ${keys.length} reward${keys.length > 1 ? "s" : ""} — ${bits}!`, "good");
  };

  /** the unlock CTA — opens the CONFIRMATION dialog, never charges directly */
  const openPremium = () => {
    sfx.click();
    setPremiumOpen(true);
  };

  const confirmPurchase = () => {
    if (buyItem(BP_PREMIUM_ITEM_ID)) {
      sfx.power();
      pushToast(`👑 BP PREMIUM live — all ${BP_TIERS_COUNT} gold tiers unlocked for ${season.name}!`, "good");
      setPremiumOpen(false);
    } else {
      sfx.bonk();
      pushToast(`💰 Not enough cash — the gold track costs $${BP_PREMIUM_PRICE.toLocaleString()}.`, "info");
    }
  };

  const scrollTrack = (dir: 1 | -1) => {
    sfx.click();
    trackRef.current?.scrollBy({ left: dir * 420, behavior: "smooth" });
  };

  /* auto-center the track on the tier being worked toward (once per mount) —
     horizontal only, so the page never jumps vertically past the hero */
  useEffect(() => {
    if (scrolledRef.current || !trackRef.current) return;
    const track = trackRef.current;
    const el = track.querySelector<HTMLElement>(`[data-tier="${prog.tier}"]`);
    if (el) {
      const target = el.offsetLeft - track.offsetLeft + el.offsetWidth / 2 - track.clientWidth / 2;
      track.scrollTo({ left: Math.max(0, target), behavior: "auto" });
      scrolledRef.current = true;
    }
  }, [prog.tier]);

  return (
    <PageShell
      title="BATTLE PASS"
      emoji="🎫"
      subtitle={`Season ${season.no} · ${season.name} — climb the 50-tier reward track with career XP.`}
      screen="battlepass"
    >
      <AdCarousel placement="battle pass" />

      {/* ---------- season hero ---------- */}
      <section className="relative overflow-hidden rounded-2xl border border-fuchsia-300/30 bg-gradient-to-r from-fuchsia-950/85 via-purple-950/80 to-slate-950/85 shadow-[0_10px_40px_rgba(0,0,0,0.45)] backdrop-blur">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_15%_30%,rgba(217,70,239,0.22),transparent_55%),radial-gradient(circle_at_85%_70%,rgba(168,85,247,0.18),transparent_50%)]" />
        <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-stretch sm:gap-6 sm:p-5">
          {/* season plate */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-[0.16em] text-fuchsia-200 ring-1 ring-fuchsia-300/40">
                <Ticket size={11} /> season {season.no}
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-[0.16em] text-white/75 ring-1 ring-white/25">
                <Flame size={11} className="text-orange-400" /> ends in {season.daysLeft} day{season.daysLeft === 1 ? "" : "s"} · {season.endsOn}
              </span>
              {premiumOwned && (
                <span className="flex items-center gap-1 rounded-full bg-gradient-to-r from-yellow-300 to-amber-400 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-[0.16em] text-slate-950">
                  <Crown size={11} /> premium active
                </span>
              )}
            </div>
            <h2 className="mt-2 bg-gradient-to-r from-fuchsia-200 via-white to-amber-200 bg-clip-text text-3xl font-black italic uppercase tracking-tight text-transparent drop-shadow-[0_3px_0_rgba(0,0,0,0.4)] sm:text-4xl">
              {season.name}
            </h2>
            <p className="mt-1 max-w-xl text-[11px] font-bold leading-snug text-white/70 sm:text-xs">
              Every point you bank in town feeds the pass — runs, dailies and quest bonuses all count, and XP never resets.
            </p>

            {/* claim ledger */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-[4px] border border-white/15 bg-black/40 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-white/70">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> free claimed
                <b className="tabular-nums text-emerald-300">{freeClaimedCount}/{BP_TIERS_COUNT}</b>
              </span>
              <span className="flex items-center gap-1.5 rounded-[4px] border border-yellow-300/25 bg-black/40 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-white/70">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-yellow-300" /> gold claimed
                <b className="tabular-nums text-yellow-300">{premiumOwned ? `${goldClaimedCount}/${BP_TIERS_COUNT}` : "locked"}</b>
              </span>
              <span className="flex items-center gap-1.5 rounded-[4px] border border-fuchsia-300/30 bg-black/40 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-white/70">
                <Sparkles size={10} className="text-fuchsia-300" /> next jackpot · tier {nextMilestone.tier}
                <b className="tabular-nums text-fuchsia-200">⭐{nextMilestone.free.n} / 💰${nextMilestone.premium.n}</b>
              </span>
            </div>
          </div>

          {/* season progress panel — shows the tier IN PROGRESS */}
          <div className="shrink-0 rounded-xl border border-white/15 bg-black/35 px-4 py-3 backdrop-blur sm:min-w-[250px]">
            <p className="text-[9px] font-black uppercase tracking-[0.18em] text-white/50">season progress</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-4xl font-black italic tabular-nums text-white">{prog.tier}</span>
              <span className="text-xs font-black uppercase text-white/50">/ {BP_TIERS_COUNT} tier · working on it</span>
            </div>
            <div className="mt-2">
              <XpBar pct={prog.pct} bar="from-fuchsia-400 via-purple-400 to-amber-300" />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold tabular-nums text-white/55">
              <span>{prog.into}/{XP_PER_TIER} xp into tier {prog.tier}</span>
              <span className="text-fuchsia-200/90">{careerXp.toLocaleString()} career xp</span>
            </div>
            <p className="mt-1.5 text-[9px] font-bold leading-snug text-white/40">
              {completedTiers} tier{completedTiers === 1 ? "" : "s"} earned — a tier pays out only when its bar is full.
            </p>
            {!premiumOwned ? (
              <Button
                onClick={openPremium}
                className="mt-3 w-full rounded-lg bg-gradient-to-r from-yellow-300 to-amber-400 px-3 py-2.5 text-[11px] font-black uppercase tracking-wider text-slate-950 shadow-[0_4px_0_rgba(161,98,7,0.55)] hover:from-yellow-200 hover:to-amber-300"
                aria-label={`Open BP Premium purchase — $${BP_PREMIUM_PRICE}`}
              >
                <Crown size={14} className="mr-1.5" /> unlock premium — ${BP_PREMIUM_PRICE}
              </Button>
            ) : (
              <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-yellow-300/40 bg-yellow-400/12 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-yellow-200">
                <Crown size={13} /> gold track unlocked
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------- reward track ---------- */}
      <section className="overflow-hidden rounded-md border border-white/12 bg-slate-950/80 shadow-lg backdrop-blur-md">
        <Strip
          right={
            <div className="flex items-center gap-1.5">
              {(["all", "free", "premium"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => { sfx.click(); setFilter(f); }}
                  aria-pressed={filter === f}
                  className={`rounded-[3px] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider transition-colors ${
                    filter === f ? "bg-yellow-400 text-slate-950" : "bg-black/35 text-white/70 ring-1 ring-white/20 hover:bg-black/55"
                  }`}
                >
                  {f}
                </button>
              ))}
              <button
                onClick={claimAll}
                className="ml-1 whitespace-nowrap rounded-[3px] bg-gradient-to-r from-emerald-400 to-teal-400 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-950 shadow-[0_2px_0_rgba(15,118,110,0.6)] transition-transform hover:scale-105 active:scale-95"
                aria-label="Claim every earned reward"
              >
                claim all
              </button>
              <span className="ml-1 hidden items-center gap-1 sm:flex">
                <button onClick={() => scrollTrack(-1)} aria-label="Scroll rewards left"
                  className="rounded-[3px] bg-black/35 p-1 text-white/75 ring-1 ring-white/20 hover:bg-black/55">
                  <ChevronLeft size={13} />
                </button>
                <button onClick={() => scrollTrack(1)} aria-label="Scroll rewards right"
                  className="rounded-[3px] bg-black/35 p-1 text-white/75 ring-1 ring-white/20 hover:bg-black/55">
                  <ChevronRight size={13} />
                </button>
              </span>
            </div>
          }
        >
          Reward track<span className="hidden sm:inline"> — free &amp; gold</span>
        </Strip>

        <ProgressRail careerXp={careerXp} />

        <div className="relative p-3 pt-2">
          <div
            ref={trackRef}
            className="lobby-scroll flex snap-x gap-2.5 overflow-x-auto pb-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/20 [&::-webkit-scrollbar]:h-2"
            role="list"
            aria-label="Battle pass reward tiers"
          >
            {BP_TIERS.map((t) => (
              <motion.div
                key={t.tier}
                role="listitem"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15, delay: Math.min(0.3, t.tier * 0.008) }}
              >
                <TierCard
                  tier={t}
                  careerXp={careerXp}
                  claimed={claimed}
                  premiumOwned={premiumOwned}
                  onClaim={claim}
                  onLockedClick={openPremium}
                  mode={trackMode}
                />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- rank ladder + pass summary ---------- */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="overflow-hidden rounded-md border border-white/12 bg-slate-950/80 shadow-lg backdrop-blur-md">
          <Strip right={<span className="text-[10px] font-black text-white/85">tied to career XP</span>}>
            Rank ladder
          </Strip>
          <div className="grid grid-cols-1 gap-1.5 p-2.5 sm:grid-cols-2">
            {RANKS.map((r) => {
              const reached = careerXp >= r.min;
              return (
                <div
                  key={r.id}
                  className={`flex items-center gap-2 rounded border px-2.5 py-1.5 ${
                    reached ? "border-white/15 bg-white/5" : "border-white/10 opacity-55"
                  }`}
                >
                  <span aria-hidden className="w-6 text-center text-base">{reached ? r.emoji : "🔒"}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-black text-white/85">{r.name}</div>
                    <div className="text-[9px] font-bold tabular-nums text-white/45">{r.min.toLocaleString()} XP</div>
                  </div>
                  {reached && <Check size={13} className="shrink-0 text-emerald-300" />}
                </div>
              );
            })}
          </div>
        </section>

        <section className="overflow-hidden rounded-md border border-white/12 bg-slate-950/80 shadow-lg backdrop-blur-md">
          <Strip>How the pass works</Strip>
          <div className="space-y-1.5 p-2.5 text-[11px] font-bold leading-relaxed text-white/70">
            <p>🎯 <b className="text-white/90">Earn XP</b> — bank points, rescue friends, finish runs, and clear the daily board (the +100 all-done bonus counts too).</p>
            <p>🎖️ <b className="text-white/90">Climb tiers</b> — {XP_PER_TIER} XP per tier, {BP_TIERS_COUNT} tiers, a jackpot every 10th.</p>
            <p>🔒 <b className="text-white/90">Full bars only</b> — a tier pays out when its XP bar is complete. Half a tier is still locked; the progress panel always shows the tier you&apos;re filling.</p>
            <p>💰 <b className="text-white/90">Claim for real</b> — cash lands in your wallet, XP lands on your profile, flair sticks to your legend. Or sweep everything earned with <b className="text-emerald-300">Claim All</b>.</p>
            <p>👑 <b className="text-white/90">Go gold</b> — premium unlocks behind a confirm step (no stray-click charges) and doubles the jackpots with the gold flair line.</p>
          </div>
        </section>
      </div>

      {/* ---------- premium purchase confirmation ---------- */}
      <PremiumDialog
        open={premiumOpen}
        onOpenChange={setPremiumOpen}
        coins={coins}
        seasonName={`Season ${season.no} · ${season.name}`}
        onConfirm={confirmPurchase}
      />
    </PageShell>
  );
}
