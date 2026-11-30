import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { chatAdminFetch } from "@/lib/chat-admin";
export const dynamic = "force-dynamic";
/**
 * GET /api/admin/reports                 → open abuse reports, grouped per reported player
 * GET /api/admin/reports?status=resolved → already-handled reports (also: all)
 * GET /api/admin/reports?summary=1       → counters only { open, targets, latest } — cheap, polled for the live badge
 * Player reports are filed from the lobby chat (user list / message menu) and stored by the chat relay.
 */
export async function GET(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  const qs = sp.get("summary")
    ? "?summary=1"
    : `?status=${["open", "resolved", "all"].includes(sp.get("status") ?? "") ? sp.get("status") : "open"}`;
  const r = await chatAdminFetch(`/admin/reports${qs}`);
  if (!r.ok || !r.data) return NextResponse.json({ ok: false, error: r.error ?? "Chat relay unreachable." }, { status: 502 });
  return NextResponse.json(r.data);
}
/**
 * POST /api/admin/reports { target?, rids?, resolution: "dismissed" | "actioned" }
 * Marks every open report of `target` (or the listed report ids) as resolved.
 * Taking the action itself (mute / chat-ban / delete a line) goes through /api/admin/chatmod and /api/admin/chat.
 */
export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { target?: unknown; rids?: unknown; resolution?: unknown } | null;
  const target = typeof body?.target === "string" ? body.target.trim().slice(0, 24) : "";
  const rids = Array.isArray(body?.rids) ? (body.rids as unknown[]).filter((n): n is number => typeof n === "number").slice(0, 200) : [];
  const resolution = body?.resolution === "actioned" ? "actioned" : "dismissed";
  if (!target && rids.length === 0) return NextResponse.json({ ok: false, error: "A player or report id is required." }, { status: 400 });
  const r = await chatAdminFetch("/admin/reports/resolve", { method: "POST", body: { target, rids, resolution } });
  if (!r.ok) return NextResponse.json({ ok: false, error: r.error ?? "Chat relay unreachable." }, { status: 502 });
  return NextResponse.json({ ok: true, changed: (r.data as { changed?: number } | null)?.changed ?? 0 });
}
