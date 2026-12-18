/**
 * WORKMO · AD-15 state — Org config, 10 integrations, automation jobs & queue,
 * feature flags, platform caps, SOS tiers, appearance, retention & webhooks.
 * Every mutation writes into the shared immutable audit trail (store.tsx).
 */
import { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import type { ReactNode } from "react";
import { useNavigate, useSearch } from "@/admin-dashboard/router";
import type { Role, SettingsSearch } from "@/admin-dashboard/lib/types";
import {
  INITIAL_APPEARANCE, INITIAL_AUTOMATIONS, INITIAL_CAPS, INITIAL_DELIVERIES,
  INITIAL_FLAGS, INITIAL_INTEGRATIONS, INITIAL_OFFICES, INITIAL_ORG,
  INITIAL_QUEUE, INITIAL_SOS_TIERS, INITIAL_WEBHOOKS,
} from "@/admin-dashboard/data/settings";
import type {
  AppearancePrefs, AutomationJob, FeatureFlag, IntegrationAdapter,
  OfficeLocation, OrgProfile, OutboundWebhook, PlatformCap, QueueItem,
  SosTier, WebhookDelivery,
} from "@/admin-dashboard/data/settings";
import { downloadEvidence, hmacManifest } from "@/admin-dashboard/lib/compliance-utils";
import { useData, useRole } from "./store";

export interface RetentionConfig {
  years: number;
  legalHold: boolean;
  holdReason: string;
  region: string;
  updatedAt: string;
}

export interface SettingsDb {
  org: OrgProfile;
  offices: OfficeLocation[];
  integrations: IntegrationAdapter[];
  automations: AutomationJob[];
  allPaused: boolean;
  queue: QueueItem[];
  flags: FeatureFlag[];
  caps: PlatformCap[];
  sosTiers: SosTier[];
  appearance: AppearancePrefs;
  retention: RetentionConfig;
  webhooks: OutboundWebhook[];
  deliveries: WebhookDelivery[];
  pinUpdatedAt: string;
  masterKeyId: string;
  masterKeyRotatedAt: string;
}

const INITIAL: SettingsDb = {
  org: INITIAL_ORG,
  offices: INITIAL_OFFICES,
  integrations: INITIAL_INTEGRATIONS,
  automations: INITIAL_AUTOMATIONS,
  allPaused: false,
  queue: INITIAL_QUEUE,
  flags: INITIAL_FLAGS,
  caps: INITIAL_CAPS,
  sosTiers: INITIAL_SOS_TIERS,
  appearance: INITIAL_APPEARANCE,
  retention: {
    years: 7,
    legalHold: false,
    holdReason: "",
    region: "Kenya · Nairobi (Phase 2 AES-256 Vault)",
    updatedAt: "2026-02-16T15:00:00+03:00",
  },
  webhooks: INITIAL_WEBHOOKS,
  deliveries: INITIAL_DELIVERIES,
  pinUpdatedAt: "2026-01-20T09:00:00+03:00",
  masterKeyId: "WM-HMAC-2026-01",
  masterKeyRotatedAt: "2026-01-01T00:05:00+03:00",
};

const STORAGE_KEY = "wm-settings-v1";

function load(): SettingsDb {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<SettingsDb> | null;
    if (saved && saved.org && Array.isArray(saved.integrations) && Array.isArray(saved.flags) && Array.isArray(saved.webhooks)) {
      return {
        ...INITIAL,
        ...saved,
        offices: Array.isArray(saved.offices) ? saved.offices : INITIAL_OFFICES,
        automations: Array.isArray(saved.automations) ? saved.automations : INITIAL_AUTOMATIONS,
        queue: Array.isArray(saved.queue) ? saved.queue : INITIAL_QUEUE,
        caps: Array.isArray(saved.caps) ? saved.caps : INITIAL_CAPS,
        sosTiers: Array.isArray(saved.sosTiers) ? saved.sosTiers : INITIAL_SOS_TIERS,
        deliveries: Array.isArray(saved.deliveries) ? saved.deliveries : INITIAL_DELIVERIES,
      };
    }
  } catch { /* private mode */ }
  return INITIAL;
}

type Action =
  | { type: "patch"; patch: Partial<SettingsDb> }
  | { type: "integration/update"; id: string; fn: (i: IntegrationAdapter) => IntegrationAdapter }
  | { type: "automation/update"; id: string; fn: (a: AutomationJob) => AutomationJob }
  | { type: "automation/all"; paused: boolean }
  | { type: "queue/add"; item: QueueItem }
  | { type: "queue/update"; id: string; fn: (q: QueueItem) => QueueItem }
  | { type: "queue/clear-failed" }
  | { type: "flag/set"; key: string; enabled: boolean; by: string; at: string }
  | { type: "cap/set"; key: string; value: number; by: string; at: string }
  | { type: "tier/set"; id: SosTier["id"]; monthlyKes: number; coverageCapKes: number; cadence: SosTier["cadence"] }
  | { type: "webhook/upsert"; webhook: OutboundWebhook }
  | { type: "webhook/update"; id: string; fn: (w: OutboundWebhook) => OutboundWebhook }
  | { type: "webhook/delete"; id: string }
  | { type: "delivery/add"; item: WebhookDelivery }
  | { type: "office/upsert"; office: OfficeLocation }
  | { type: "office/delete"; id: string }
  | { type: "reset" };

function reducer(state: SettingsDb, action: Action): SettingsDb {
  switch (action.type) {
    case "patch":
      return { ...state, ...action.patch };
    case "integration/update":
      return { ...state, integrations: state.integrations.map((i) => (i.id === action.id ? action.fn(i) : i)) };
    case "automation/update":
      return { ...state, automations: state.automations.map((a) => (a.id === action.id ? action.fn(a) : a)) };
    case "automation/all":
      return {
        ...state,
        allPaused: action.paused,
        automations: state.automations.map((a) => ({ ...a, status: action.paused ? "paused" : "active" })),
      };
    case "queue/add":
      return { ...state, queue: [action.item, ...state.queue] };
    case "queue/update":
      return { ...state, queue: state.queue.map((q) => (q.id === action.id ? action.fn(q) : q)) };
    case "queue/clear-failed":
      return { ...state, queue: state.queue.filter((q) => q.state !== "failed") };
    case "flag/set":
      return {
        ...state,
        flags: state.flags.map((f) => (f.key === action.key ? { ...f, enabled: action.enabled, updatedBy: action.by, updatedAt: action.at } : f)),
      };
    case "cap/set":
      return {
        ...state,
        caps: state.caps.map((c) => (c.key === action.key ? { ...c, value: action.value, updatedBy: action.by, updatedAt: action.at } : c)),
      };
    case "tier/set":
      return {
        ...state,
        sosTiers: state.sosTiers.map((t) =>
          t.id === action.id ? { ...t, monthlyKes: action.monthlyKes, coverageCapKes: action.coverageCapKes, cadence: action.cadence } : t
        ),
      };
    case "webhook/upsert": {
      const exists = state.webhooks.some((w) => w.id === action.webhook.id);
      return {
        ...state,
        webhooks: exists
          ? state.webhooks.map((w) => (w.id === action.webhook.id ? action.webhook : w))
          : [action.webhook, ...state.webhooks],
      };
    }
    case "webhook/update":
      return { ...state, webhooks: state.webhooks.map((w) => (w.id === action.id ? action.fn(w) : w)) };
    case "webhook/delete":
      return { ...state, webhooks: state.webhooks.filter((w) => w.id !== action.id) };
    case "delivery/add":
      return { ...state, deliveries: [action.item, ...state.deliveries].slice(0, 40) };
    case "office/upsert": {
      const exists = state.offices.some((o) => o.id === action.office.id);
      return {
        ...state,
        offices: exists
          ? state.offices.map((o) => (o.id === action.office.id ? action.office : o))
          : [...state.offices, action.office],
      };
    }
    case "office/delete":
      return { ...state, offices: state.offices.filter((o) => o.id !== action.id) };
    case "reset":
      return INITIAL;
  }
}

const now = () => new Date().toISOString();
const randHex = (len = 4) => Math.floor(Math.random() * Math.pow(16, len)).toString(16).padStart(len, "0");

export function visibleIntegrations(role: Role, list: IntegrationAdapter[]): IntegrationAdapter[] {
  if (role === "super") return list;
  if (role === "finance") return list.filter((i) => i.category === "money");
  if (role === "compliance") return list.filter((i) => i.id === "esign");
  if (role === "jobs") return list.filter((i) => i.id === "employer-feed");
  if (role === "sos") return list.filter((i) => i.id === "sos-dispatch" || i.id === "sms-at" || i.id === "whatsapp");
  if (role === "recruitment") return list.filter((i) => i.id === "sms-at" || i.id === "whatsapp");
  if (role === "verification") return list.filter((i) => i.id === "esign" || i.id === "email-resend");
  return [];
}

interface SettingsContextValue {
  sd: SettingsDb;
  perms: {
    editOrg: boolean;
    integrations: boolean;
    editVault: boolean;
    automation: boolean;
    manageAutomation: boolean;
    flags: boolean;
    editFlags: boolean;
    editCaps: boolean;
    rbacPolicy: boolean;
    privacy: boolean;
    editPrivacy: boolean;
    webhooks: boolean;
    manageWebhooks: boolean;
    audit: boolean;
    export: boolean;
    danger: boolean;
  };
  actions: {
    saveOrg: (patch: Partial<OrgProfile>, reason: string) => boolean;
    saveOffice: (office: Omit<OfficeLocation, "id"> & { id?: string }, reason: string) => OfficeLocation | null;
    deleteOffice: (id: string, reason: string) => boolean;
    testIntegration: (id: string) => Promise<{ ok: boolean; latencyMs: number; note: string }>;
    saveVault: (id: string, values: Record<string, string>, endpointUrl: string, reason: string, cosigner?: string | null) => boolean;
    rotateIntegration: (id: string, reason: string, cosigner?: string | null) => boolean;
    revokeIntegration: (id: string, reason: string, cosigner: string) => boolean;
    toggleAllAutomation: (pause: boolean, reason: string) => boolean;
    toggleAutomation: (id: string, reason: string) => boolean;
    runAutomationNow: (id: string, reason: string) => QueueItem | null;
    updateAutomationCron: (id: string, cron: string, scheduleLabel: string, reason: string) => boolean;
    retryQueueItem: (id: string) => void;
    clearFailedQueue: (reason: string) => void;
    toggleFlag: (key: string, reason: string, cosigner?: string | null) => boolean;
    updateCap: (key: string, value: number, reason: string, cosigner: string) => boolean;
    updateSosTier: (id: SosTier["id"], monthlyKes: number, coverageCapKes: number, cadence: SosTier["cadence"], reason: string, cosigner: string) => boolean;
    saveAppearance: (prefs: Omit<AppearancePrefs, "updatedAt">, reason?: string) => void;
    saveRetention: (years: number, legalHold: boolean, holdReason: string, reason: string, cosigner: string) => boolean;
    saveWebhook: (input: { id?: string; name: string; url: string; events: string[]; timeoutMs: number; retries: number }, reason: string) => OutboundWebhook | null;
    toggleWebhook: (id: string, reason: string) => boolean;
    rotateWebhookSecret: (id: string, reason: string) => boolean;
    deleteWebhook: (id: string, reason: string, cosigner: string) => boolean;
    testFireWebhook: (id: string, event: string) => Promise<WebhookDelivery | null>;
    changeAdminPin: (reason: string, cosigner: string) => boolean;
    rotateMasterKey: (reason: string, cosigner: string) => string | null;
    exportConfigSnapshot: (format: "JSON" | "CSV", reason: string) => Promise<string | null>;
    resetDemoState: (reason: string) => void;
  };
}

const Context = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [sd, dispatch] = useReducer(reducer, INITIAL, load);
  const { role, active, account, has } = useRole();
  const { act } = useData();

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(sd)); } catch { /* private mode */ }
  }, [sd]);

  // Apply chosen org theme on documentElement (default stays "light")
  useEffect(() => {
    const root = document.documentElement;
    if (sd.appearance.theme === "dark") {
      root.setAttribute("data-bs-theme", "dark");
    } else if (sd.appearance.theme === "system") {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.setAttribute("data-bs-theme", prefersDark ? "dark" : "light");
    } else {
      root.setAttribute("data-bs-theme", "light");
    }
    return () => {
      // Keep persisted choice; never disrupt default light mode unless set
    };
  }, [sd.appearance.theme]);

  const perms = useMemo(() => ({
    editOrg: active && role === "super",
    integrations: active && visibleIntegrations(role, sd.integrations).length > 0,
    editVault: active && (role === "super" || role === "finance"),
    automation: active && (role === "super" || role === "finance" || role === "compliance"),
    manageAutomation: active && role === "super",
    flags: active && (role === "super" || role === "finance" || role === "compliance"),
    editFlags: active && role === "super",
    editCaps: active && role === "super",
    rbacPolicy: active && (role === "super" || role === "compliance" || role === "finance"),
    privacy: active && (role === "super" || role === "compliance"),
    editPrivacy: active && (role === "super" || role === "compliance"),
    webhooks: active && (role === "super" || role === "compliance"),
    manageWebhooks: active && role === "super",
    audit: active && (role === "super" || role === "compliance" || has("audit.view")),
    export: active && (role === "super" || role === "compliance" || has("audit.export")),
    danger: active && role === "super",
  }), [role, active, has, sd.integrations]);

  const actions = useMemo<SettingsContextValue["actions"]>(() => {
    const log = (action: string, entity: string, before: string, after: string, reason: string, entityId?: string) =>
      act.auditCompliance(action, entity, before, after, reason, entityId);

    return {
      saveOrg(patch, reason) {
        if (!perms.editOrg || reason.trim().length < 6) return false;
        const nextOrg: OrgProfile = { ...sd.org, ...patch, updatedAt: now(), updatedBy: account.name };
        dispatch({ type: "patch", patch: { org: nextOrg } });
        log("org.profile-updated", nextOrg.legalName, `${sd.org.neaLicense} / ${sd.org.supportPhone}`, `${nextOrg.neaLicense} / ${nextOrg.supportPhone}`, reason, "WM-ORG");
        return true;
      },
      saveOffice(input, reason) {
        if (!perms.editOrg || reason.trim().length < 6) return null;
        const existing = input.id ? sd.offices.find((o) => o.id === input.id) : undefined;
        const nextId = existing?.id ?? `WM-OFF-${String(Math.max(5, ...sd.offices.map((o) => Number(o.id.replace("WM-OFF-", ""))).filter(Number.isFinite)) + 1).padStart(2, "0")}`;
        const office: OfficeLocation = { ...input, id: nextId };
        dispatch({ type: "office/upsert", office });
        log(existing ? "org.office-updated" : "org.office-added", `${office.city} · ${office.label}`, existing?.address ?? "no office", office.address, reason, office.id);
        return office;
      },
      deleteOffice(id, reason) {
        const office = sd.offices.find((o) => o.id === id);
        if (!perms.editOrg || !office || office.isHq || reason.trim().length < 6) return false;
        dispatch({ type: "office/delete", id });
        log("org.office-removed", `${office.city} · ${office.label}`, office.address, "removed", reason, id);
        return true;
      },
      async testIntegration(id) {
        const latencyMs = 85 + Math.floor(Math.random() * 190);
        await new Promise((r) => setTimeout(r, 240));
        const target = sd.integrations.find((i) => i.id === id);
        const at = now();
        dispatch({
          type: "integration/update",
          id,
          fn: (item) => ({
            ...item,
            latencyMs,
            lastCheckedAt: at,
            status: item.status === "revoked" ? "revoked" : "configured",
          }),
        });
        const ok = target?.status !== "revoked";
        const note = ok ? "Ready — SIMULATED healthCheck OK (connects in Phase 2)" : "Credentials revoked — rotate or save new secret first";
        if (target) {
          log("integration.tested", target.label, target.status, `${ok ? "healthy" : "revoked"} · ${latencyMs}ms · SIMULATED`, "Adapter healthCheck() from AD-15", id);
        }
        return { ok, latencyMs, note };
      },
      saveVault(id, values, endpointUrl, reason, cosigner) {
        const target = sd.integrations.find((i) => i.id === id);
        if (!perms.editVault || !target || reason.trim().length < 6) return false;
        if (target.moneyTouching && (!cosigner || cosigner === account.name)) return false;
        const at = now();
        dispatch({
          type: "integration/update",
          id,
          fn: (item) => ({
            ...item,
            endpointUrl: endpointUrl.trim() || item.endpointUrl,
            status: "configured",
            lastRotatedAt: at,
            credentials: item.credentials.map((c) => {
              const nextVal = values[c.key]?.trim();
              if (!nextVal) return c;
              return { ...c, masked: c.secret ? `${c.key.slice(0, 3)}_••••${randHex(4)}` : nextVal };
            }),
          }),
        });
        log("integration.configured", target.label, target.status, "configured · SIMULATED vault", cosigner ? `${reason}; 4-eyes: ${cosigner}` : reason, id);
        return true;
      },
      rotateIntegration(id, reason, cosigner) {
        const target = sd.integrations.find((i) => i.id === id);
        if (!perms.editVault || !target || reason.trim().length < 6) return false;
        if (target.moneyTouching && (!cosigner || cosigner === account.name)) return false;
        const suffix = randHex(4);
        dispatch({
          type: "integration/update",
          id,
          fn: (item) => ({
            ...item,
            status: "configured",
            lastRotatedAt: now(),
            credentials: item.credentials.map((c) => (c.secret ? { ...c, masked: `${c.key.slice(0, 3)}_••••${suffix}` } : c)),
          }),
        });
        log("integration.rotated", target.label, "previous secret", `rotated ••••${suffix} (SIMULATED)`, cosigner ? `${reason}; 4-eyes: ${cosigner}` : reason, id);
        return true;
      },
      revokeIntegration(id, reason, cosigner) {
        const target = sd.integrations.find((i) => i.id === id);
        if (!perms.danger || !target || !cosigner || cosigner === account.name || reason.trim().length < 6) return false;
        dispatch({
          type: "integration/update",
          id,
          fn: (item) => ({
            ...item,
            status: "revoked",
            credentials: item.credentials.map((c) => (c.secret ? { ...c, masked: "REVOKED" } : c)),
          }),
        });
        log("integration.revoked", target.label, target.status, "revoked", `${reason}; 4-eyes: ${cosigner}`, id);
        return true;
      },
      toggleAllAutomation(pause, reason) {
        if (!perms.manageAutomation || reason.trim().length < 6) return false;
        dispatch({ type: "automation/all", paused: pause });
        log(pause ? "automation.paused-all" : "automation.resumed-all", "BullMQ Scheduler", pause ? "running" : "paused", pause ? "ALL PAUSED" : "ALL ACTIVE", reason, "WM-SCHED");
        return true;
      },
      toggleAutomation(id, reason) {
        const job = sd.automations.find((a) => a.id === id);
        if (!perms.manageAutomation || !job || reason.trim().length < 6) return false;
        const nextStatus = job.status === "active" ? "paused" : "active";
        dispatch({ type: "automation/update", id, fn: (a) => ({ ...a, status: nextStatus }) });
        log(`automation.${nextStatus}`, job.name, job.status, nextStatus, reason, id);
        return true;
      },
      runAutomationNow(id, reason) {
        const job = sd.automations.find((a) => a.id === id);
        if (!perms.automation || !job || reason.trim().length < 6) return null;
        const qItem: QueueItem = {
          id: `BQ-${4410 + Math.floor(Math.random() * 500)}`,
          jobName: job.name,
          queue: job.queue,
          state: "active",
          payloadSummary: `Manual trigger by ${account.name} (SIMULATED)`,
          enqueuedAt: now(),
          attempts: 1,
        };
        dispatch({ type: "queue/add", item: qItem });
        window.setTimeout(() => {
          dispatch({ type: "queue/update", id: qItem.id, fn: (q) => ({ ...q, state: "completed" }) });
          dispatch({
            type: "automation/update",
            id,
            fn: (a) => ({ ...a, lastRunAt: now(), lastOutcome: "ok", runsToday: a.runsToday + 1 }),
          });
        }, 700);
        log("automation.triggered", job.name, job.cron, `enqueued ${qItem.id} (SIMULATED)`, reason, id);
        return qItem;
      },
      updateAutomationCron(id, cron, scheduleLabel, reason) {
        const job = sd.automations.find((a) => a.id === id);
        if (!perms.manageAutomation || !job || reason.trim().length < 6) return false;
        dispatch({ type: "automation/update", id, fn: (a) => ({ ...a, cron: cron.trim(), scheduleLabel: scheduleLabel.trim() }) });
        log("automation.schedule-updated", job.name, job.cron, `${cron.trim()} (${scheduleLabel.trim()})`, reason, id);
        return true;
      },
      retryQueueItem(id) {
        if (!perms.automation) return;
        dispatch({ type: "queue/update", id, fn: (q) => ({ ...q, state: "completed", attempts: q.attempts + 1, error: undefined }) });
        log("automation.queue-retried", id, "failed", "completed (SIMULATED)", "Manual queue retry from AD-15", id);
      },
      clearFailedQueue(reason) {
        if (!perms.manageAutomation || reason.trim().length < 6) return;
        const count = sd.queue.filter((q) => q.state === "failed").length;
        dispatch({ type: "queue/clear-failed" });
        log("automation.queue-cleared", "Failed BullMQ jobs", `${count} failed`, "0 failed", reason, "WM-SCHED");
      },
      toggleFlag(key, reason, cosigner) {
        const flag = sd.flags.find((f) => f.key === key);
        if (!perms.editFlags || !flag || reason.trim().length < 6) return false;
        if (flag.sensitive && (!cosigner || cosigner === account.name)) return false;
        const next = !flag.enabled;
        dispatch({ type: "flag/set", key, enabled: next, by: account.name, at: now() });
        log("flag.toggled", flag.key, flag.enabled ? "enabled" : "disabled", next ? "enabled" : "disabled", cosigner ? `${reason}; 4-eyes: ${cosigner}` : reason, key);
        return true;
      },
      updateCap(key, value, reason, cosigner) {
        const cap = sd.caps.find((c) => c.key === key);
        if (!perms.editCaps || !cap || value < cap.min || value > cap.max || value === cap.value || !cosigner || cosigner === account.name || reason.trim().length < 6) return false;
        dispatch({ type: "cap/set", key, value, by: account.name, at: now() });
        log("cap.updated", cap.key, `${cap.value.toLocaleString("en-KE")} ${cap.unit}`, `${value.toLocaleString("en-KE")} ${cap.unit}`, `${reason}; 4-eyes: ${cosigner}`, key);
        return true;
      },
      updateSosTier(id, monthlyKes, coverageCapKes, cadence, reason, cosigner) {
        const tier = sd.sosTiers.find((t) => t.id === id);
        if (!perms.editCaps || !tier || !cosigner || cosigner === account.name || reason.trim().length < 6) return false;
        dispatch({ type: "tier/set", id, monthlyKes, coverageCapKes, cadence });
        log("sos-tier.updated", tier.name, `KES ${tier.monthlyKes} / cap KES ${tier.coverageCapKes}`, `KES ${monthlyKes} / cap KES ${coverageCapKes}`, `${reason}; 4-eyes: ${cosigner}`, id);
        return true;
      },
      saveAppearance(prefs, reason) {
        const next: AppearancePrefs = { ...prefs, updatedAt: now() };
        dispatch({ type: "patch", patch: { appearance: next } });
        log("appearance.updated", "Org theme & locale", `${sd.appearance.theme} / ${sd.appearance.language}`, `${next.theme} / ${next.language} / ${next.displayCurrency}`, reason ?? "Workspace appearance preference saved", "WM-UI");
      },
      saveRetention(years, legalHold, holdReason, reason, cosigner) {
        if (!perms.editPrivacy || years < 7 || years > 10 || !cosigner || cosigner === account.name || reason.trim().length < 6) return false;
        dispatch({
          type: "patch",
          patch: { retention: { ...sd.retention, years, legalHold, holdReason: legalHold ? holdReason : "", updatedAt: now() } },
        });
        log("retention.updated", "DPA 2019 Retention Policy", `${sd.retention.years}y / hold ${sd.retention.legalHold}`, `${years}y / hold ${legalHold}`, `${reason}; 4-eyes: ${cosigner}`, "WM-RET");
        return true;
      },
      saveWebhook(input, reason) {
        if (!perms.manageWebhooks || reason.trim().length < 6) return null;
        const existing = input.id ? sd.webhooks.find((w) => w.id === input.id) : undefined;
        const nextId = existing?.id ?? `WM-WH-${String(Math.max(10, ...sd.webhooks.map((w) => Number(w.id.replace("WM-WH-", ""))).filter(Number.isFinite)) + 1).padStart(3, "0")}`;
        const webhook: OutboundWebhook = {
          id: nextId,
          name: input.name.trim(),
          url: input.url.trim(),
          events: input.events,
          status: existing?.status ?? "active",
          secretMasked: existing?.secretMasked ?? `whsec_••••${randHex(4)}`,
          timeoutMs: input.timeoutMs,
          retries: input.retries,
          lastStatus: existing?.lastStatus,
          lastLatencyMs: existing?.lastLatencyMs,
          lastFiredAt: existing?.lastFiredAt,
          successRate: existing?.successRate ?? 100,
          createdBy: existing?.createdBy ?? account.name,
          createdAt: existing?.createdAt ?? now(),
        };
        dispatch({ type: "webhook/upsert", webhook });
        log(existing ? "webhook.updated" : "webhook.created", webhook.name, existing?.url ?? "no webhook", `${webhook.url} (${webhook.events.length} events)`, reason, webhook.id);
        return webhook;
      },
      toggleWebhook(id, reason) {
        const w = sd.webhooks.find((x) => x.id === id);
        if (!perms.manageWebhooks || !w || reason.trim().length < 6) return false;
        const next = w.status === "paused" ? "active" : "paused";
        dispatch({ type: "webhook/update", id, fn: (item) => ({ ...item, status: next }) });
        log(`webhook.${next}`, w.name, w.status, next, reason, id);
        return true;
      },
      rotateWebhookSecret(id, reason) {
        const w = sd.webhooks.find((x) => x.id === id);
        if (!perms.manageWebhooks || !w || reason.trim().length < 6) return false;
        const masked = `whsec_••••${randHex(4)}`;
        dispatch({ type: "webhook/update", id, fn: (item) => ({ ...item, secretMasked: masked }) });
        log("webhook.secret-rotated", w.name, w.secretMasked, `${masked} (SIMULATED)`, reason, id);
        return true;
      },
      deleteWebhook(id, reason, cosigner) {
        const w = sd.webhooks.find((x) => x.id === id);
        if (!perms.manageWebhooks || !w || !cosigner || cosigner === account.name || reason.trim().length < 6) return false;
        dispatch({ type: "webhook/delete", id });
        log("webhook.deleted", w.name, w.url, "removed", `${reason}; 4-eyes: ${cosigner}`, id);
        return true;
      },
      async testFireWebhook(id, event) {
        const w = sd.webhooks.find((x) => x.id === id);
        if (!perms.webhooks || !w) return null;
        await new Promise((r) => setTimeout(r, 260));
        const latencyMs = 70 + Math.floor(Math.random() * 140);
        const delivery: WebhookDelivery = {
          id: `WD-${7110 + Math.floor(Math.random() * 800)}`,
          webhookId: id,
          event,
          statusCode: 200,
          latencyMs,
          at: now(),
          requestId: `req_sim_${randHex(8)}`,
          responseNote: "200 OK · SIMULATED webhook receiver acknowledged",
        };
        dispatch({ type: "delivery/add", item: delivery });
        dispatch({
          type: "webhook/update",
          id,
          fn: (item) => ({ ...item, lastStatus: 200, lastLatencyMs: latencyMs, lastFiredAt: delivery.at, status: item.status === "failing" ? "active" : item.status }),
        });
        log("webhook.test-fired", w.name, event, `HTTP 200 · ${latencyMs}ms · SIMULATED`, "Test-fire triggered from AD-15", id);
        return delivery;
      },
      changeAdminPin(reason, cosigner) {
        if (!perms.danger || !cosigner || cosigner === account.name || reason.trim().length < 6) return false;
        dispatch({ type: "patch", patch: { pinUpdatedAt: now() } });
        log("pin.changed", `${account.name} wallet PIN`, "••••", "•••• (rotated · AES-256-GCM stub)", `${reason}; 4-eyes: ${cosigner}`, "WM-PIN");
        return true;
      },
      rotateMasterKey(reason, cosigner) {
        if (!perms.danger || !cosigner || cosigner === account.name || reason.trim().length < 6) return null;
        const nextId = `WM-HMAC-2026-${randHex(2).toUpperCase()}`;
        dispatch({ type: "patch", patch: { masterKeyId: nextId, masterKeyRotatedAt: now() } });
        log("settings.master-key-rotated", "Audit HMAC Signing Key", sd.masterKeyId, `${nextId} (SIMULATED)`, `${reason}; 4-eyes: ${cosigner}`, nextId);
        return nextId;
      },
      async exportConfigSnapshot(format, reason) {
        if (!perms.export || reason.trim().length < 6) return null;
        const snapshot = {
          org: sd.org,
          offices: sd.offices,
          flags: sd.flags,
          caps: sd.caps,
          sosTiers: sd.sosTiers,
          retention: sd.retention,
          appearance: sd.appearance,
          integrations: sd.integrations.map(({ credentials, ...rest }) => ({ ...rest, credentialsMaskedCount: credentials.length })),
          webhooks: sd.webhooks,
        };
        const payload = JSON.stringify(snapshot);
        const digest = await hmacManifest(payload);
        if (format === "JSON") {
          downloadEvidence(
            `workmo-settings-snapshot-${Date.now()}.json`,
            JSON.stringify({ manifest: { algorithm: "HMAC-SHA256", keyId: sd.masterKeyId, mode: "SIMULATED / CLIENT-SIDE", exportedBy: account.name, exportedAt: now(), digest }, snapshot }, null, 2),
            "application/json"
          );
        } else {
          const lines = [
            `# WORKMO SETTINGS SNAPSHOT HMAC-SHA256 SIMULATED key ${sd.masterKeyId}`,
            `# digest,${digest}`,
            `section,key,value,status`,
            ...sd.flags.map((f) => `flag,"${f.key}",${f.enabled},active`),
            ...sd.caps.map((c) => `cap,"${c.key}","${c.value} ${c.unit}",active`),
            ...sd.integrations.map((i) => `integration,"${i.id}","${i.vendor}","${i.status}"`),
          ].join("\n");
          downloadEvidence(`workmo-settings-snapshot-${Date.now()}.csv`, lines, "text/csv");
        }
        log("settings.exported", "Org Configuration Snapshot", format, `HMAC ${digest.slice(0, 12)}…`, reason, "WM-CFG");
        return digest;
      },
      resetDemoState(reason) {
        if (!perms.danger || reason.trim().length < 6) return;
        try {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem("wm-reports-v1");
          localStorage.removeItem("wm-comms-v1");
          localStorage.removeItem("wm-compliance-v1");
          localStorage.removeItem("wm-admin-team-state");
        } catch { /* private mode */ }
        dispatch({ type: "reset" });
        log("settings.demo-reset", "Local Phase-1 Demo Store", "modified", "restored defaults", reason, "WM-CFG");
      },
    };
  }, [sd, perms, account.name, act]);

  const value = useMemo(() => ({ sd, perms, actions }), [sd, perms, actions]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSettings() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useSettings outside SettingsProvider");
  return ctx;
}

export function useSettingsSearch(): SettingsSearch {
  return useSearch({ from: "/admin/settings" });
}

export function useSettingsNav() {
  const navigate = useNavigate();
  return useMemo(() => ({
    open: (search: SettingsSearch) => void navigate({ to: "/admin/settings", search: () => search }),
    replace: (search: SettingsSearch) => void navigate({ to: "/admin/settings", search: () => search, replace: true }),
    close: () => void navigate({ to: "/admin/settings", search: () => ({}) }),
    tab: (tab: string) => void navigate({ to: "/admin/settings", search: (p) => ({ ...p, tab }), replace: true }),
  }), [navigate]);
}
