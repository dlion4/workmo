/** AD-13 state · local simulated comms fanout + immutable shared audit. */
import { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import type { ReactNode } from "react";
import { useNavigate, useSearch } from "@/admin-dashboard/router";
import type { CommsSearch, Role } from "@/admin-dashboard/lib/types";
import {
  BROADCASTS, CAMPAIGNS, SETTINGS, TEMPLATES, THREADS,
  audienceFor, channelCost, recipientsFor,
} from "@/admin-dashboard/data/comms";
import type {
  AudienceId, Broadcast, Campaign, CommChannel, CommsSettings, DeliveryReceipt,
  MessageTemplate, Recipient, ReceiptStatus, Thread, ThreadStatus,
} from "@/admin-dashboard/data/comms";
import { seeded } from "@/admin-dashboard/lib/format";
import { hmacManifest } from "@/admin-dashboard/lib/compliance-utils";
import { useData, useRole } from "./store";

export interface CommsDb {
  broadcasts: Broadcast[]; templates: MessageTemplate[]; threads: Thread[]; campaigns: Campaign[];
  settings: CommsSettings; receipts: DeliveryReceipt[];
}
const INITIAL: CommsDb = {
  broadcasts: BROADCASTS, templates: TEMPLATES, threads: THREADS, campaigns: CAMPAIGNS,
  settings: SETTINGS, receipts: seedReceipts(),
};
function seedReceipts(): DeliveryReceipt[] {
  const out: DeliveryReceipt[] = [];
  BROADCASTS.filter((b) => b.status === "sent" || b.status === "failed").forEach((b, bi) => {
    const sample = recipientsFor(b.audience).slice(0, 10);
    sample.forEach((r, ri) => b.channels.forEach((ch, ci) => {
      const rand = seeded(`${b.id}-${r.id}-${ch}`)();
      const status: ReceiptStatus = b.status === "failed" ? "failed" : rand > 0.9 ? "read" : rand > 0.55 ? "delivered" : rand > 0.25 ? "sent" : rand > 0.12 ? "read" : "failed";
      out.push({ id: `WM-DLV-${String(bi * 100 + ri * 10 + ci + 1).padStart(5, "0")}`, broadcastId: b.id, recipientId: r.id,
        recipientName: r.name, channel: ch, status, at: b.sentAt ?? b.createdAt, ref: status === "failed" ? "PROVIDER-RETRY" : `SIM-${(0x5c100 + bi * 100 + ri * 10 + ci).toString(16).toUpperCase()}`,
        attempts: status === "failed" ? 2 : 1, error: status === "failed" ? "SIMULATED delivery failure — recipient unreachable" : undefined });
    }));
  });
  return out;
}
function load(): CommsDb {
  try {
    const saved = JSON.parse(localStorage.getItem("wm-comms-v1") ?? "null") as CommsDb | null;
    if (saved && Array.isArray(saved.broadcasts) && Array.isArray(saved.templates) && Array.isArray(saved.threads) && Array.isArray(saved.receipts)) return { ...INITIAL, ...saved };
  } catch { /* private mode */ }
  return INITIAL;
}
function reducer(state: CommsDb, patch: Partial<CommsDb>): CommsDb { return { ...state, ...patch }; }
const now = () => new Date().toISOString();
const nextNumber = (ids: string[], prefix: string) => Math.max(0, ...ids.map((id) => Number(id.replace(prefix, ""))).filter(Number.isFinite)) + 1;
const nextBroadcastId = (ids: string[]) => `WM-BC-2026-${String(nextNumber(ids, "WM-BC-2026-")).padStart(3, "0")}`;

export interface BroadcastInput {
  name: string; subject: string; templateId: string; audience: AudienceId; channels: CommChannel[];
  body: string; scheduledAt?: string; priority: "standard" | "high"; quietHours: boolean; tags: string[];
}
export interface CommsActions {
  createBroadcast: (input: BroadcastInput, mode: "draft" | "schedule" | "send") => Broadcast | null;
  pauseBroadcast: (id: string, reason: string) => boolean;
  resumeBroadcast: (id: string, reason: string) => boolean;
  duplicateBroadcast: (id: string, reason: string) => Broadcast | null;
  deleteBroadcast: (id: string, reason: string) => boolean;
  retryBroadcast: (id: string, reason: string) => boolean;
  sendMessage: (threadId: string, body: string, channel: CommChannel, reason: string) => boolean;
  markThreadRead: (threadId: string) => void;
  archiveThread: (threadId: string, reason: string) => boolean;
  pinThread: (threadId: string) => void;
  saveTemplate: (template: MessageTemplate, reason: string, cosigner: string) => MessageTemplate | null;
  duplicateTemplate: (id: string, reason: string) => MessageTemplate | null;
  archiveTemplate: (id: string, reason: string) => boolean;
  launchCampaign: (id: string, reason: string) => boolean;
  pauseCampaign: (id: string, reason: string) => boolean;
  saveSettings: (settings: CommsSettings, reason: string) => boolean;
  exportReceipts: (broadcastId: string, format: "json" | "csv") => Promise<string | null>;
  logView: (entity: string, id: string) => void;
}
interface CommsContextValue {
  cd: CommsDb; can: { broadcast: boolean; templates: boolean; settings: boolean; audit: boolean; threads: boolean; campaigns: boolean };
  actions: CommsActions;
}
const Context = createContext<CommsContextValue | null>(null);
const SEND_ROLES: Role[] = ["super", "jobs", "recruitment", "sos", "compliance"];
const FULL: Role[] = ["super", "compliance"];
export function CommsProvider({ children }: { children: ReactNode }) {
  const [cd, dispatch] = useReducer(reducer, INITIAL, load);
  const { role, active, account } = useRole();
  const { act } = useData();
  useEffect(() => { try { localStorage.setItem("wm-comms-v1", JSON.stringify(cd)); } catch { /* private mode */ } }, [cd]);
  const can = useMemo(() => ({
    broadcast: active && SEND_ROLES.includes(role),
    templates: active,
    settings: active && FULL.includes(role),
    audit: active && (FULL.includes(role) || role === "finance"),
    threads: active,
    campaigns: active && SEND_ROLES.includes(role),
  }), [role, active]);
  const actions = useMemo<CommsActions>(() => {
    const log = (action: string, entity: string, before: string, after: string, reason: string, id?: string) =>
      act.auditCompliance(action, entity, before, after, reason, id);
    const receiptsFor = (b: Broadcast): DeliveryReceipt[] => {
      const sample = recipientsFor(b.audience).slice(0, 12);
      let receiptSeq = nextNumber(cd.receipts.map((x) => x.id), "WM-DLV-");
      return b.channels.flatMap((ch) => sample.map((r, i) => {
        const rand = seeded(`${b.id}-${r.id}-${ch}-${i}`)();
        const status: ReceiptStatus = rand > 0.88 ? "read" : rand > 0.55 ? "delivered" : rand > 0.25 ? "sent" : rand > 0.1 ? "fallback" : "failed";
        return { id: `WM-DLV-${String(receiptSeq++).padStart(5, "0")}`, broadcastId: b.id, recipientId: r.id, recipientName: r.name,
          channel: ch, status, at: now(), ref: status === "failed" ? "PROVIDER-RETRY" : `SIM-${(0x6d100 + i * 17).toString(16).toUpperCase()}`,
          attempts: status === "failed" ? 2 : 1, error: status === "failed" ? "SIMULATED delivery failure — recipient unreachable" : undefined };
      }));
    };
    return {
      createBroadcast(input, mode) {
        if (!can.broadcast) return null;
        const id = nextBroadcastId(cd.broadcasts.map((b) => b.id));
        const audience = audienceFor(input.audience);
        const base: Broadcast = { id, name: input.name, subject: input.subject, templateId: input.templateId, audience: input.audience,
          channels: input.channels, status: mode === "draft" ? "draft" : mode === "schedule" ? "scheduled" : "sending",
          createdBy: account.name, createdAt: now(), scheduledAt: mode === "schedule" ? input.scheduledAt : undefined,
          sentAt: mode === "send" ? now() : undefined, recipientCount: audience.count, delivered: 0, read: 0, replied: 0, failed: 0,
          costKes: input.channels.reduce((sum, ch) => sum + channelCost(ch, cd.settings) * audience.count, 0), priority: input.priority,
          quietHours: input.quietHours, replies: 0, tags: input.tags, body: input.body };
        const receipts = mode === "send" ? receiptsFor(base) : [];
        const counts = receipts.reduce((acc, r) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc; }, {} as Partial<Record<ReceiptStatus, number>>);
        const final: Broadcast = mode === "send" ? { ...base, status: "sent", delivered: (counts.delivered ?? 0) + (counts.read ?? 0), read: counts.read ?? 0, failed: counts.failed ?? 0 } : base;
        dispatch({ broadcasts: [final, ...cd.broadcasts], receipts: [...receipts, ...cd.receipts] });
        log(`broadcast.${mode === "send" ? "sent" : mode}`, final.name, "no broadcast", `${final.status} / ${final.recipientCount} audience / SIMULATED`, "Admin comms broadcast from AD-13", final.id);
        return final;
      },
      pauseBroadcast(id, reason) {
        const b = cd.broadcasts.find((x) => x.id === id);
        if (!can.broadcast || !b || b.status === "draft" || b.status === "sent" || reason.trim().length < 6) return false;
        dispatch({ broadcasts: cd.broadcasts.map((x) => x.id === id ? { ...x, status: "paused" } : x) });
        log("broadcast.paused", b.name, b.status, "paused", reason, id); return true;
      },
      resumeBroadcast(id, reason) {
        const b = cd.broadcasts.find((x) => x.id === id);
        if (!can.broadcast || !b || b.status !== "paused" || reason.trim().length < 6) return false;
        dispatch({ broadcasts: cd.broadcasts.map((x) => x.id === id ? { ...x, status: "sent" } : x) });
        log("broadcast.resumed", b.name, b.status, "sent", reason, id); return true;
      },
      duplicateBroadcast(id, reason) {
        const b = cd.broadcasts.find((x) => x.id === id);
        if (!can.broadcast || !b || reason.trim().length < 6) return null;
        const copy: Broadcast = { ...b, id: nextBroadcastId(cd.broadcasts.map((x) => x.id)), name: `${b.name} · copy`, status: "draft", createdAt: now(), sentAt: undefined, scheduledAt: undefined, delivered: 0, read: 0, replied: 0, failed: 0, costKes: b.costKes, createdBy: account.name };
        dispatch({ broadcasts: [copy, ...cd.broadcasts] });
        log("broadcast.duplicated", b.name, b.status, `${copy.id} / draft`, reason, copy.id); return copy;
      },
      deleteBroadcast(id, reason) {
        const b = cd.broadcasts.find((x) => x.id === id);
        if (!can.broadcast || !b || b.status !== "draft" || reason.trim().length < 6) return false;
        dispatch({ broadcasts: cd.broadcasts.filter((x) => x.id !== id), receipts: cd.receipts.filter((r) => r.broadcastId !== id) });
        log("broadcast.deleted", b.name, "draft", "removed; audit retained", reason, id); return true;
      },
      retryBroadcast(id, reason) {
        const b = cd.broadcasts.find((x) => x.id === id);
        if (!can.broadcast || !b || reason.trim().length < 6) return false;
        const receipts = cd.receipts.map((r) => r.broadcastId === id && r.status === "failed" ? { ...r, status: "delivered" as ReceiptStatus, at: now(), attempts: r.attempts + 1, ref: `SIM-RETRY-${r.id.slice(-4)}`, error: undefined } : r);
        dispatch({ broadcasts: cd.broadcasts.map((x) => x.id === id ? { ...x, status: "sent", failed: 0 } : x), receipts });
        log("broadcast.retried", b.name, `${b.failed} failed`, "retry / SIMULATED delivered", reason, id); return true;
      },
      sendMessage(threadId, body, channel, reason) {
        const t = cd.threads.find((x) => x.id === threadId);
        if (!can.threads || !t || body.trim().length < 2 || reason.trim().length < 6) return false;
        const message = { id: `WM-MSG-${nextNumber(cd.threads.flatMap((x) => x.messages.map((m) => m.id)), "WM-MSG-")}`, direction: "out" as const,
          channel, at: now(), body: body.trim(), sender: account.name, status: "delivered" as const };
        dispatch({ threads: cd.threads.map((x) => x.id === threadId ? { ...x, messages: [...x.messages, message], lastAt: message.at, unread: 0, channel } : x) });
        log("thread.message-sent", t.contactName, t.channel, `outgoing / ${channel} / SIMULATED`, reason, threadId); return true;
      },
      markThreadRead(threadId) { dispatch({ threads: cd.threads.map((t) => t.id === threadId ? { ...t, unread: 0 } : t) }); },
      archiveThread(threadId, reason) {
        const t = cd.threads.find((x) => x.id === threadId);
        if (!can.threads || !t || reason.trim().length < 6) return false;
        const status: ThreadStatus = t.status === "archived" ? "open" : "archived";
        dispatch({ threads: cd.threads.map((x) => x.id === threadId ? { ...x, status } : x) });
        log("thread.archived", t.contactName, t.status, status, reason, threadId); return true;
      },
      pinThread(threadId) { dispatch({ threads: cd.threads.map((t) => t.id === threadId ? { ...t, pinned: !t.pinned } : t) }); },
      saveTemplate(template, reason, cosigner) {
        if (!can.templates || !cosigner || cosigner === account.name || reason.trim().length < 8) return null;
        const old = cd.templates.find((x) => x.id === template.id);
        const saved = { ...template, updatedAt: now(), owner: account.name };
        dispatch({ templates: old ? cd.templates.map((x) => x.id === template.id ? saved : x) : [saved, ...cd.templates] });
        log("template.updated", saved.name, old?.status ?? "new", `${saved.status} / ${saved.channel}`, `${reason}; 4-eyes: ${cosigner}`, saved.id);
        return saved;
      },
      duplicateTemplate(id, reason) {
        const source = cd.templates.find((x) => x.id === id);
        if (!can.templates || !source || reason.trim().length < 6) return null;
        const copy: MessageTemplate = { ...source, id: `WM-TPL-C${String(nextNumber(cd.templates.map((t) => t.id), "WM-TPL-C")).padStart(2, "0")}`, name: `${source.name} · copy`, status: "draft", updatedAt: now(), owner: account.name };
        dispatch({ templates: [copy, ...cd.templates] });
        log("template.duplicated", source.name, source.status, "draft copy", reason, copy.id); return copy;
      },
      archiveTemplate(id, reason) {
        const t = cd.templates.find((x) => x.id === id);
        if (!can.templates || !t || t.status === "archived" || reason.trim().length < 6) return false;
        dispatch({ templates: cd.templates.map((x) => x.id === id ? { ...x, status: "archived" } : x) });
        log("template.archived", t.name, t.status, "archived", reason, id); return true;
      },
      launchCampaign(id, reason) {
        const c = cd.campaigns.find((x) => x.id === id);
        if (!can.campaigns || !c || reason.trim().length < 6 || c.status === "active") return false;
        dispatch({ campaigns: cd.campaigns.map((x) => x.id === id ? { ...x, status: "active", startedAt: now() } : x) });
        log("campaign.launched", c.name, c.status, "active", reason, id); return true;
      },
      pauseCampaign(id, reason) {
        const c = cd.campaigns.find((x) => x.id === id);
        if (!can.campaigns || !c || c.status !== "active" || reason.trim().length < 6) return false;
        dispatch({ campaigns: cd.campaigns.map((x) => x.id === id ? { ...x, status: "paused" } : x) });
        log("campaign.paused", c.name, c.status, "paused", reason, id); return true;
      },
      saveSettings(settings, reason) {
        if (!can.settings || reason.trim().length < 8) return false;
        dispatch({ settings: { ...settings, updatedAt: now() } });
        log("quiet-hours.updated", "Comms settings", `${cd.settings.quietStart}–${cd.settings.quietEnd}`, `${settings.quietStart}–${settings.quietEnd}`, reason, "WM-CFG-COMMS");
        return true;
      },
      async exportReceipts(broadcastId, format) {
        if (!can.audit) return null;
        const rows = cd.receipts.filter((r) => r.broadcastId === broadcastId);
        const payload = JSON.stringify(rows);
        const digest = await hmacManifest(payload);
        const content = format === "json" ? JSON.stringify({ manifest: { algorithm: "HMAC-SHA256", keyId: "WM-DEMO-01", mode: "SIMULATED", records: rows.length, digest }, records: rows }, null, 2)
          : [`# WORKMO HMAC-SHA256 SIMULATED key WM-DEMO-01`, `# digest,${digest}`, "id,broadcastId,recipientId,recipientName,channel,status,at,ref,attempts,error", ...rows.map((r) => [r.id, r.broadcastId, r.recipientId, r.recipientName, r.channel, r.status, r.at, r.ref, r.attempts, r.error ?? ""].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n");
        const a = document.createElement("a"); const url = URL.createObjectURL(new Blob([content], { type: format === "json" ? "application/json" : "text/csv" })); a.href = url; a.download = `workmo-${broadcastId}-receipts.${format}`; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 2000);
        log("delivery.exported", broadcastId, `${rows.length} receipts`, `HMAC demo ${digest.slice(0, 16)}`, "On-demand delivery proof export", broadcastId);
        return digest;
      },
      logView(entity, id) { if (active) log("broadcast.viewed", entity, "vault record", "read by assigned admin", "Role-scoped evidence access", id); },
    };
  }, [cd, can, account.name, act, active]);
  const value = useMemo(() => ({ cd, can, actions }), [cd, can, actions]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useComms() { const ctx = useContext(Context); if (!ctx) throw new Error("CommsProvider missing"); return ctx; }
export function useCommsSearch(): CommsSearch { return useSearch({ from: "/admin/comms" }); }
export function useCommsNav() {
  const navigate = useNavigate();
  return useMemo(() => ({
    open: (search: CommsSearch) => void navigate({ to: "/admin/comms", search: () => search }),
    replace: (search: CommsSearch) => void navigate({ to: "/admin/comms", search: () => search, replace: true }),
    close: () => void navigate({ to: "/admin/comms", search: () => ({}) }),
    tab: (tab: string) => void navigate({ to: "/admin/comms", search: (p) => ({ ...p, tab }), replace: true }),
  }), [navigate]);
}
export function audienceName(id: AudienceId) { return audienceFor(id).label; }
export function recipientsOf(id: AudienceId): Recipient[] { return recipientsFor(id); }
export function channelLabel(id: CommChannel) { return id === "inapp" ? "In-app" : id === "sms" ? "SMS" : id === "whatsapp" ? "WhatsApp" : "Email"; }
export function broadcastStatus(status: Broadcast["status"]) { return status; }
