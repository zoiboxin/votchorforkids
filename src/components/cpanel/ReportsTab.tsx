"use client";
import * as React from "react";
import { motion } from "framer-motion";
import { Ban, CheckCheck, EyeOff, Flag, MicOff, Trash2 } from "lucide-react";
import { api, fmtClock, relTime } from "./api";
import type { ReportGroup, ReportItem, ReportReason } from "./types";
import { EmptyState, ErrorBanner, PANEL, SkeletonRows, ToneBadge } from "./shared";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
interface ReportsTabProps {
  refreshTick: number;
  /** called after any action so the sidebar badge refreshes immediately */
  onChanged?: () => void;
}
type Filter = "open" | "resolved";
const POLL_MS = 5000;
const REASON_LABEL: Record<ReportReason, string> = {
  harassment: "Bullying / harassment",
  hate: "Hate speech / slurs",
  threat: "Threats",
  spam: "Spam",
  other: "Other",
};
const REASON_TONE: Record<ReportReason, "red" | "amber" | "slate"> = {
  harassment: "amber",
  hate: "red",
  threat: "red",
  spam: "slate",
  other: "slate",
};
/** Review queue for abuse reports players file from the lobby chat (user list + message menu). */
export function ReportsTab({ refreshTick, onChanged }: ReportsTabProps) {
  const { toast } = useToast();
  const [filter, setFilter] = React.useState<Filter>("open");
  const [groups, setGroups] = React.useState<ReportGroup[] | null>(null);
  const [open, setOpen] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [now, setNow] = React.useState(() => Date.now());
  const load = React.useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return;
    try {
      setError(null);
      const d = await api.getReports(filter);
      setGroups(d.groups);
      setOpen(d.open);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reports.");
    }
  }, [filter]);
  React.useEffect(() => {
    setGroups(null);
    void load();
    const id = window.setInterval(() => void load(), POLL_MS);
    const onVis = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [load, refreshTick]);
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);
  async function run(key: string, title: string, work: () => Promise<unknown>) {
    setBusy(key);
    try {
      await work();
      toast({ title });
      await load();
      onChanged?.();
    } catch (err) {
      toast({ title: "Action failed", description: err instanceof Error ? err.message : "Please try again.", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  }
  const muteAndResolve = (g: ReportGroup, hours: number, label: string) =>
    run(`${g.target}:mute`, `${g.target} muted ${label}`, async () => {
      await api.chatMod({ action: "mute", name: g.target, hours, reason: "Muted by a moderator after player reports" });
      await api.resolveReports({ target: g.target, resolution: "actioned" });
    });
  const banAndResolve = (g: ReportGroup) =>
    run(`${g.target}:ban`, `${g.target} banned from chat`, async () => {
      await api.chatMod({ action: "chatban", name: g.target, reason: "Banned from chat after player reports" });
      await api.resolveReports({ target: g.target, resolution: "actioned" });
    });
  const deleteLines = (g: ReportGroup) =>
    run(`${g.target}:del`, `Removed ${g.reports.filter((r) => r.status === "open").length} reported line(s)`, async () => {
      const ids = [...new Set(g.reports.filter((r) => r.status === "open").map((r) => r.id))];
      for (const id of ids) await api.deleteChatMessage(id).catch(() => null); // already-deleted lines are fine
      await api.resolveReports({ target: g.target, resolution: "actioned" });
    });
  const dismiss = (g: ReportGroup) =>
    run(`${g.target}:dismiss`, `Dismissed reports against ${g.target}`, () => api.resolveReports({ target: g.target, resolution: "dismissed" }));
  return (
    <div className="space-y-4">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <Flag className="size-4 text-orange-400" aria-hidden="true" />
          <p className="text-sm text-slate-300" aria-live="polite">
            <span className="font-semibold tabular-nums text-slate-100">{open}</span> open report{open === 1 ? "" : "s"}
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-400">
            <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
            live · refresh 5s
          </span>
        </div>
        <div role="tablist" aria-label="Report status" className="inline-flex rounded-lg border border-white/10 bg-white/5 p-0.5">
          {(["open", "resolved"] as const).map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                filter === f ? "bg-orange-500/20 text-orange-300" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </motion.div>
      {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
      {groups === null ? (
        <div className={`${PANEL} p-4`}><SkeletonRows rows={4} /></div>
      ) : groups.length === 0 ? (
        <div className={PANEL}>
          <EmptyState
            icon={CheckCheck}
            title={filter === "open" ? "No open reports" : "Nothing resolved yet"}
            hint={filter === "open" ? "When a player reports someone from the lobby chat it shows up here within seconds." : "Handled reports are kept here for review."}
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {groups.map((g) => (
            <GroupCard
              key={g.target}
              g={g}
              now={now}
              busyKey={busy}
              resolved={filter === "resolved"}
              onMute={muteAndResolve}
              onBan={banAndResolve}
              onDelete={deleteLines}
              onDismiss={dismiss}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
function GroupCard({
  g, now, busyKey, resolved, onMute, onBan, onDelete, onDismiss,
}: {
  g: ReportGroup;
  now: number;
  busyKey: string | null;
  resolved: boolean;
  onMute: (g: ReportGroup, hours: number, label: string) => void;
  onBan: (g: ReportGroup) => void;
  onDelete: (g: ReportGroup) => void;
  onDismiss: (g: ReportGroup) => void;
}) {
  const working = !!busyKey && busyKey.startsWith(`${g.target}:`);
  return (
    <motion.li initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className={`${PANEL} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-slate-100">{g.target}</h3>
          <ToneBadge tone={g.open >= 3 ? "red" : "amber"}>{resolved ? g.reports.length : g.open} report{(resolved ? g.reports.length : g.open) === 1 ? "" : "s"}</ToneBadge>
          <ToneBadge tone="slate" title="Different players who reported them">{g.reporters} reporter{g.reporters === 1 ? "" : "s"}</ToneBadge>
          {(Object.entries(g.reasons) as [ReportReason, number][]).map(([r, n]) => (
            <ToneBadge key={r} tone={REASON_TONE[r] ?? "slate"}>{REASON_LABEL[r] ?? r} · {n}</ToneBadge>
          ))}
          {g.muted ? <ToneBadge tone="amber">muted</ToneBadge> : null}
          {g.banned ? <ToneBadge tone="red">chat-banned</ToneBadge> : null}
        </div>
        {!resolved && (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={working} onClick={() => onDismiss(g)} className="border-white/15 bg-transparent text-slate-300 hover:bg-white/5">
              <EyeOff className="mr-1.5 size-3.5" aria-hidden="true" /> Dismiss
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" disabled={working} className="bg-orange-500 text-white hover:bg-orange-400">
                  <MicOff className="mr-1.5 size-3.5" aria-hidden="true" /> Take action
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onSelect={() => onMute(g, 0.5, "for 30 min")}><MicOff className="mr-2 size-4" /> Mute 30 minutes</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onMute(g, 24, "for 24 hours")}><MicOff className="mr-2 size-4" /> Mute 24 hours</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onMute(g, 24 * 7, "for 7 days")}><MicOff className="mr-2 size-4" /> Mute 7 days</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => onDelete(g)}><Trash2 className="mr-2 size-4" /> Delete reported lines</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onBan(g)} className="text-red-400 focus:text-red-300"><Ban className="mr-2 size-4" /> Ban from chat</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
      <ul className="divide-y divide-white/5">
        {g.reports.slice(0, 8).map((r) => <ReportRow key={r.rid} r={r} now={now} />)}
        {g.reports.length > 8 ? <li className="px-4 py-2 text-xs text-slate-500">+ {g.reports.length - 8} older report(s)</li> : null}
      </ul>
    </motion.li>
  );
}
function ReportRow({ r, now }: { r: ReportItem; now: number }) {
  return (
    <li className="px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
        <span className="font-medium text-slate-300">{r.reporter ?? "a player"}</span>
        <span>reported</span>
        {r.reason ? <ToneBadge tone={REASON_TONE[r.reason] ?? "slate"}>{REASON_LABEL[r.reason] ?? r.reason}</ToneBadge> : null}
        <span title={new Date(r.ts).toLocaleString()}>{relTime(r.ts, now)} · {fmtClock(r.ts)}</span>
        {r.status === "resolved" ? (
          <ToneBadge tone={r.resolution === "actioned" ? "green" : "slate"}>{r.resolution === "actioned" ? "action taken" : "dismissed"}</ToneBadge>
        ) : null}
      </div>
      <p className="mt-1 break-words rounded-md border border-white/5 bg-black/20 px-2.5 py-1.5 text-sm text-slate-200">&ldquo;{r.msg}&rdquo;</p>
      {r.note ? <p className="mt-1 text-xs italic text-slate-500">Reporter note: {r.note}</p> : null}
    </li>
  );
}
