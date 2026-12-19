// src/pages/recruiter/LogsPage.tsx — Page R-6: Records & Logs (/recruiter/logs)
// Implements all 8 blueprint sections from workmoMO.md §9 + 13 deep-linkable overlays.
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { fmtDate, kes, relativeTime } from "../../data/format";
import { recruiterService } from "../../services/recruiterService";
import { useToast } from "../../hooks/useToast";
import type {
  ActivityLogItem,
  ActivityLogKind,
  CommissionEntry,
  FollowUpTask,
  LeadStatus,
  LogSyncState,
  OnboardingDraft,
  PayoutEntry,
  RecruitAuditEntry,
  RecruitLead,
  RecruiterRoute,
} from "../../types/workmo";
import {
  EmptyState,
  LeadStatusChip,
  MoneyBadge,
  SimulatedBadge,
} from "../../components/shared/ChipsAndBadges";
import { ActionsMenu, DataTable } from "../../components/shared/DataTable";
import { LogsDrawers, KIND_META } from "./logs/LogsDrawers";
import { LogsModals } from "./logs/LogsModals";

const KIND_ORDER: ActivityLogKind[] = [
  "recruit-added",
  "status-change",
  "commission",
  "payout",
  "comms",
  "followup",
  "referral",
  "audit",
];

const ALL_LEAD_STATUSES: LeadStatus[] = ["new", "inactive", "pending", "active", "onboarded", "solid"];

const RANGE_OPTIONS = [
  { id: "all", label: "All time" },
  { id: "7", label: "Last 7 days" },
  { id: "30", label: "Last 30 days" },
  { id: "90", label: "Last 90 days" },
];

function readPref(key: string, fallback: string): string {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writePref(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

export function LogsPage({
  draft,
  urlParams,
  setUrlParams,
  onNavigate,
}: {
  draft: OnboardingDraft;
  urlParams: Record<string, string>;
  setUrlParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
}) {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  /* ── Queries (240–740ms simulated latency) ── */
  const activityQuery = useQuery({ queryKey: ["r6-activity"], queryFn: () => recruiterService.listActivityLog() });
  const annotationsQuery = useQuery({ queryKey: ["r6-annotations"], queryFn: () => recruiterService.listLogAnnotations() });
  const syncQuery = useQuery({ queryKey: ["r6-sync"], queryFn: () => recruiterService.getLogSyncState() });
  const followUpsQuery = useQuery({ queryKey: ["r6-followups"], queryFn: () => recruiterService.listFollowUps() });
  const commissionsQuery = useQuery({ queryKey: ["r6-commissions"], queryFn: () => recruiterService.listCommissions() });
  const payoutsQuery = useQuery({ queryKey: ["r6-payouts"], queryFn: () => recruiterService.listPayouts() });
  const leadsQuery = useQuery({ queryKey: ["r6-recruits"], queryFn: () => recruiterService.listRecruits() });
  const auditQuery = useQuery({ queryKey: ["r6-audit"], queryFn: () => recruiterService.listRecruitAudit() });

  const events: ActivityLogItem[] = activityQuery.data ?? [];
  const annotations = annotationsQuery.data ?? [];
  const syncState: LogSyncState = syncQuery.data ?? {
    refreshedAt: new Date().toISOString(),
    chainStatus: "SYNCED",
    checkedAt: new Date().toISOString(),
    checkedRef: "REC-SIM-10042",
  };
  const followUps: FollowUpTask[] = followUpsQuery.data ?? [];
  const commissions: CommissionEntry[] = commissionsQuery.data ?? [];
  const payouts: PayoutEntry[] = payoutsQuery.data ?? [];
  const leads: RecruitLead[] = leadsQuery.data ?? [];
  const auditEntries: RecruitAuditEntry[] = auditQuery.data ?? [];

  /* ── Session preferences (localStorage) ── */
  const [autoRefresh, setAutoRefreshState] = useState(() => readPref("workmo_r6_autorefresh", "on") === "on");
  const [density, setDensityState] = useState<"comfortable" | "compact">(
    () => (readPref("workmo_r6_density", "comfortable") as "comfortable" | "compact")
  );
  const [visibleCount, setVisibleCount] = useState(24);
  const [commsTab, setCommsTab] = useState<"all" | "whatsapp" | "sms" | "call" | "inapp">("all");
  const [fuSectionTab, setFuSectionTab] = useState<"all" | "overdue" | "today" | "upcoming" | "completed">("all");

  const setAutoRefresh = (v: boolean) => {
    setAutoRefreshState(v);
    writePref("workmo_r6_autorefresh", v ? "on" : "off");
  };
  const setDensity = (v: "comfortable" | "compact") => {
    setDensityState(v);
    writePref("workmo_r6_density", v);
  };

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ["r6-activity"] });
    }, 60_000);
    return () => window.clearInterval(id);
  }, [autoRefresh, queryClient]);

  /* ── Deep-link params ── */
  const typeFilter = (urlParams.type ?? "all") as ActivityLogKind | "all";
  const leadFilter = urlParams.lead ?? "all";
  const rangeFilter = urlParams.range ?? "all";
  const statusFilter = (urlParams.status ?? "all") as LeadStatus | "all";
  const searchQuery = urlParams.q ?? "";
  const eventId = urlParams.event ?? "";
  const activeDrawer = urlParams.drawer ?? "";
  const activeModal = urlParams.modal ?? "";

  const setFilter = (patch: Record<string, string | null>) => setUrlParams(patch, true);
  const openEvent = (id: string) => setUrlParams({ event: id, drawer: null, modal: null });
  const closeEvent = () => setUrlParams({ event: null, tab: null });
  const openDrawer = (name: "comm-log" | "followup-log") =>
    setUrlParams({ drawer: name, modal: null, event: null });
  const closeDrawer = () => setUrlParams({ drawer: null, tab: null });
  const openModal = (name: string, extra: Record<string, string> = {}) => {
    // Keep the event drawer open behind annotate/discrepancy so notes stay in context.
    const keepEvent = name === "annotate" || name === "discrepancy";
    setUrlParams({
      modal: name,
      target: extra.target ?? null,
      ref: extra.ref ?? null,
      drawer: null,
      ...(keepEvent ? {} : { event: null }),
    });
  };
  const closeModal = () => setUrlParams({ modal: null, target: null, ref: null });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["r6-activity"] });
    queryClient.invalidateQueries({ queryKey: ["r6-annotations"] });
    queryClient.invalidateQueries({ queryKey: ["r6-sync"] });
    queryClient.invalidateQueries({ queryKey: ["r6-followups"] });
    queryClient.invalidateQueries({ queryKey: ["r6-audit"] });
  };

  /* ── Global filters (lead · range · status-change · search) ── */
  const cutoff = useMemo(() => {
    if (rangeFilter === "all") return 0;
    // eslint-disable-next-line react-hooks/purity -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
    return Date.now() - Number(rangeFilter) * 86_400_000;
  }, [rangeFilter]);

  const q = searchQuery.trim().toLowerCase();

  const globalFiltered = useMemo(() => {
    return events.filter((e) => {
      if (leadFilter !== "all" && e.leadId !== leadFilter) return false;
      if (cutoff && Date.parse(e.at) < cutoff) return false;
      if (statusFilter !== "all") {
        if (e.kind !== "status-change" || e.toStatus !== statusFilter) return false;
      }
      if (q) {
        const hay = `${e.title} ${e.detail} ${e.actor} ${e.ref ?? ""} ${e.leadName ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, leadFilter, cutoff, statusFilter, q]);

  const kindCounts = useMemo(() => {
    const map: Record<string, number> = { all: globalFiltered.length };
    for (const k of KIND_ORDER) map[k] = 0;
    for (const e of globalFiltered) map[e.kind] = (map[e.kind] ?? 0) + 1;
    return map;
  }, [globalFiltered]);

  const timelineEvents = useMemo(
    () => (typeFilter === "all" ? globalFiltered : globalFiltered.filter((e) => e.kind === typeFilter)),
    [globalFiltered, typeFilter]
  );

  const statusEvents = useMemo(
    () => globalFiltered.filter((e) => e.kind === "status-change"),
    [globalFiltered]
  );

  const moneyEvents = useMemo(
    () => globalFiltered.filter((e) => e.kind === "commission" || e.kind === "payout"),
    [globalFiltered]
  );

  const filteredCommissions = useMemo(() => {
    return commissions.filter((c) => {
      if (leadFilter !== "all" && c.recruitId !== leadFilter) return false;
      if (cutoff && Date.parse(c.date) < cutoff) return false;
      if (q && !`${c.recruitName} ${c.recruitId} ${c.ref} ${c.trigger}`.toLowerCase().includes(q)) return false;
      if (statusFilter !== "all") return false;
      return true;
    });
  }, [commissions, leadFilter, cutoff, q, statusFilter]);

  const filteredPayouts = useMemo(() => {
    return payouts.filter((p) => {
      if (cutoff && Date.parse(p.date) < cutoff) return false;
      if (q && !`${p.ref} ${p.destination} ${p.channel} ${p.status}`.toLowerCase().includes(q)) return false;
      if (statusFilter !== "all") return false;
      return true;
    });
  }, [payouts, cutoff, q, statusFilter]);

  const filteredFollowUps = useMemo(() => {
    return followUps.filter((f) => {
      if (leadFilter !== "all" && f.leadId !== leadFilter) return false;
      const at = f.completedAt ?? f.dueAt;
      if (cutoff && Date.parse(at) < cutoff) return false;
      if (q && !`${f.leadName} ${f.note} ${f.leadId}`.toLowerCase().includes(q)) return false;
      if (statusFilter !== "all") return false;
      return true;
    });
  }, [followUps, leadFilter, cutoff, q, statusFilter]);

  const commsEvents = useMemo(
    () =>
      globalFiltered.filter(
        (e) => e.kind === "comms" && (commsTab === "all" || e.channel === commsTab)
      ),
    [globalFiltered, commsTab]
  );

  const followupEvents = useMemo(
    () =>
      globalFiltered
        .filter((e) => e.kind === "followup")
        .map((e) => ({ event: e, task: followUps.find((f) => f.id === e.ref) }))
        .filter(({ task }) => (fuSectionTab === "all" ? true : (task?.status ?? "upcoming") === fuSectionTab)),
    [globalFiltered, followUps, fuSectionTab]
  );

  const annotatedIds = useMemo(() => new Set(annotations.map((a) => a.eventId)), [annotations]);

  const timelineGroups = useMemo(() => {
    const groups: { day: string; items: ActivityLogItem[] }[] = [];
    for (const e of timelineEvents.slice(0, visibleCount)) {
      const day = fmtDate(e.at);
      const last = groups[groups.length - 1];
      if (last && last.day === day) last.items.push(e);
      else groups.push({ day, items: [e] });
    }
    return groups;
  }, [timelineEvents, visibleCount]);

  const hasActiveFilters = leadFilter !== "all" || rangeFilter !== "all" || statusFilter !== "all" || Boolean(q.trim()) || typeFilter !== "all";

  const clearFilters = () => setFilter({ type: null, lead: null, range: null, status: null, q: null });

  const statLast24h = useMemo(
    // eslint-disable-next-line react-hooks/purity -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
    () => events.filter((e) => Date.parse(e.at) >= Date.now() - 86_400_000).length,
    [events]
  );
  const recruitsTouched = useMemo(
    () => new Set(globalFiltered.map((e) => e.leadId).filter(Boolean)).size,
    [globalFiltered]
  );
  const moneySum = useMemo(
    () => moneyEvents.reduce((s, e) => s + (e.amountKes ?? 0), 0),
    [moneyEvents]
  );

  /* ── S3 status-change columns ── */
  const statusColumns = useMemo<
    (ColumnDef<ActivityLogItem, unknown> & { meta?: { label?: string; numeric?: boolean } })[]
  >(
    () => [
      {
        accessorKey: "leadName",
        header: "Recruit",
        meta: { label: "Recruit" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="fw-semibold small">{row.original.leadName ?? "System"}</div>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
              {row.original.leadId ?? row.original.ref}
            </div>
          </div>
        ),
      },
      {
        id: "transition",
        header: "Transition",
        meta: { label: "Transition" },
        cell: ({ row }) => (
          <div className="d-flex align-items-center gap-1 justify-content-end justify-content-md-start flex-wrap">
            {row.original.fromStatus ? <LeadStatusChip status={row.original.fromStatus} /> : <span className="text-secondary small">start</span>}
            <i className="bi bi-arrow-right text-secondary" />
            {row.original.toStatus && <LeadStatusChip status={row.original.toStatus} />}
          </div>
        ),
      },
      {
        accessorKey: "actor",
        header: "Actor",
        meta: { label: "Actor" },
        cell: ({ row }) => <span className="small">{row.original.actor}</span>,
      },
      {
        accessorKey: "at",
        header: "Timestamp (EAT)",
        meta: { label: "Timestamp" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="small wm-tabular fw-medium">{fmtDate(row.original.at, true)}</div>
            <div className="text-secondary" style={{ fontSize: "0.7rem" }}>{relativeTime(row.original.at)}</div>
          </div>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { label: "Actions" },
        cell: ({ row }) => {
          const ev = row.original;
          return (
            <ActionsMenu
              ariaLabel={`Status event actions for ${ev.leadName ?? ev.id}`}
              items={[
                { label: "Inspect event drawer", icon: "bi-window-sidebar", tone: "primary", onClick: () => openEvent(ev.id) },
                ...(ev.leadId
                  ? [{ label: "Open recruit in R-3", icon: "bi-person-badge", onClick: () => onNavigate("/recruiter/recruits", { lead: ev.leadId! }) }]
                  : []),
                { label: "Copy event text", icon: "bi-clipboard", onClick: () => {
                  navigator.clipboard?.writeText(`${ev.title}\n${ev.detail}\n${fmtDate(ev.at, true)}`).catch(() => {});
                  pushToast("success", "Event copied", ev.title);
                } },
                { label: "Annotate event", icon: "bi-sticky", onClick: () => openModal("annotate", { target: ev.id, ref: ev.ref ?? "" }) },
              ]}
            />
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  /* ── S4 commission columns ── */
  const commissionColumns = useMemo<
    (ColumnDef<CommissionEntry, unknown> & { meta?: { label?: string; numeric?: boolean } })[]
  >(
    () => [
      {
        accessorKey: "recruitName",
        header: "Recruit / Source",
        meta: { label: "Source" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="fw-semibold small">{row.original.recruitName}</div>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>{row.original.recruitId}</div>
          </div>
        ),
      },
      {
        accessorKey: "trigger",
        header: "Trigger",
        meta: { label: "Trigger" },
        cell: ({ row }) => {
          const t = row.original.trigger;
          return (
            <span
              className={`wm-kind-chip ${
                t === "solid"
                  ? "wm-kind-chip--payout"
                  : t === "recurring"
                  ? "wm-kind-chip--commission"
                  : "wm-kind-chip--referral"
              }`}
            >
              {t} · {t === "solid" ? "500" : t === "recurring" ? "350" : "50"}
            </span>
          );
        },
      },
      {
        accessorKey: "amountKes",
        header: "Amount",
        meta: { label: "Amount", numeric: true },
        cell: ({ row }) => (
          <MoneyBadge
            amount={row.original.amountKes}
            tone={row.original.status === "credited" ? "positive" : row.original.status === "pending" ? "accent" : "projected"}
          />
        ),
      },
      {
        accessorKey: "date",
        header: "Date (EAT)",
        meta: { label: "Date" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="small wm-tabular fw-medium">{fmtDate(row.original.date, true)}</div>
            <div className="text-secondary" style={{ fontSize: "0.7rem" }}>{row.original.status}</div>
          </div>
        ),
      },
      {
        accessorKey: "ref",
        header: "Reference",
        meta: { label: "Ref" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <code className="small">{row.original.ref}</code>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.68rem" }}>{row.original.id}</div>
          </div>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { label: "Actions" },
        cell: ({ row }) => {
          const c = row.original;
          return (
            <ActionsMenu
              ariaLabel={`Commission actions for ${c.recruitName}`}
              items={[
                { label: "Inspect in timeline", icon: "bi-clock-history", tone: "primary", onClick: () => openEvent(`ev-cm-${c.id}`) },
                ...(c.recruitId.startsWith("WM-LEAD")
                  ? [{ label: "Open recruit in R-3", icon: "bi-person-badge", onClick: () => onNavigate("/recruiter/recruits", { lead: c.recruitId }) }]
                  : [{ label: "Open R-5 Referrals", icon: "bi-share-fill", onClick: () => onNavigate("/recruiter/referrals") }]),
                { label: "Open R-4 Wallet", icon: "bi-wallet2", onClick: () => onNavigate("/recruiter/wallet") },
                { label: "Copy reference", icon: "bi-clipboard", onClick: () => {
                  navigator.clipboard?.writeText(`${c.id} · ${c.ref}`).catch(() => {});
                  pushToast("success", "Reference copied", c.id);
                } },
              ]}
            />
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  /* ── S5 payout columns ── */
  const payoutColumns = useMemo<
    (ColumnDef<PayoutEntry, unknown> & { meta?: { label?: string; numeric?: boolean } })[]
  >(
    () => [
      {
        accessorKey: "date",
        header: "Date (EAT)",
        meta: { label: "Date" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="small wm-tabular fw-medium">{fmtDate(row.original.date, true)}</div>
            <div className="text-secondary" style={{ fontSize: "0.7rem" }}>{row.original.cycleLabel ?? "—"}</div>
          </div>
        ),
      },
      {
        accessorKey: "amountKes",
        header: "Amount",
        meta: { label: "Amount", numeric: true },
        cell: ({ row }) => <MoneyBadge amount={row.original.amountKes} tone={row.original.status === "completed" ? "positive" : "accent"} />,
      },
      {
        accessorKey: "channel",
        header: "Channel",
        meta: { label: "Channel" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="small fw-semibold text-capitalize">{row.original.channel}</div>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>{row.original.destination}</div>
          </div>
        ),
      },
      {
        accessorKey: "ref",
        header: "Reference",
        meta: { label: "Ref" },
        cell: ({ row }) => <code className="small">{row.original.ref}</code>,
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { label: "Status" },
        cell: ({ row }) => (
          <span
            className={`wm-status-pill ${
              row.original.status === "completed"
                ? "wm-status-pill--ok"
                : row.original.status === "processing"
                ? "wm-status-pill--info"
                : "wm-status-pill--sim"
            }`}
          >
            {row.original.status === "simulated" ? "SIMULATED" : row.original.status}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { label: "Actions" },
        cell: ({ row }) => {
          const p = row.original;
          return (
            <ActionsMenu
              ariaLabel={`Payout actions for ${p.ref}`}
              items={[
                { label: "Open receipt in R-4", icon: "bi-receipt", tone: "primary", onClick: () => onNavigate("/recruiter/wallet", { payout: p.id }) },
                { label: "Inspect in timeline", icon: "bi-clock-history", onClick: () => openEvent(`ev-po-${p.id}`) },
                { label: "Copy reference", icon: "bi-clipboard", onClick: () => {
                  navigator.clipboard?.writeText(`${p.ref} · ${kes(p.amountKes)}`).catch(() => {});
                  pushToast("success", "Payout ref copied", p.ref);
                } },
              ]}
            />
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const loading = activityQuery.isLoading;

  return (
    <div className={`page-recr-logs ${density === "compact" ? "is-compact" : ""}`}>
      {/* ══ S1 — HEADER + FILTER ══ */}
      <section aria-labelledby="r6-hero-heading" className="wm-logs-hero mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-lg-7">
            <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span className="wm-logs-hero__pill">
                <i className="bi bi-journal-text" />
                R-6 · Records &amp; Logs
              </span>
              <SimulatedBadge label="EAT · HMAC Audited" />
            </div>
            <h1 id="r6-hero-heading" className="h3 fw-bold text-white mb-1">
              Full Activity Trail
            </h1>
            <p className="text-white-50 small mb-0" style={{ maxWidth: 620 }}>
              Recruits added → status transitions → commission credits → payouts → comms → follow-ups, merged into one
              immutable, filterable timeline. {autoRefresh && <strong className="text-white">Auto-refresh on (60s, local).</strong>}
            </p>
          </div>
          <div className="col-12 col-lg-5">
            <div className="d-flex gap-2 flex-wrap justify-content-lg-end">
              <button type="button" className="wm-btn wm-btn-accent" onClick={() => openModal("export")}>
                <i className="bi bi-download" />
                Export
              </button>
              <button type="button" className="wm-btn wm-btn-secondary" onClick={() => openModal("verify-chain")}>
                <i className="bi bi-shield-check" />
                Verify chain
              </button>
              <button type="button" className="wm-btn wm-btn-secondary" onClick={() => openModal("resync")}>
                <i className="bi bi-arrow-repeat" />
                Re-sync
              </button>
              <button type="button" className="wm-btn wm-btn-ghost text-white border-white border-opacity-25" onClick={() => openModal("stream-settings")}>
                <i className="bi bi-sliders" />
                Stream
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Card */}
      <section aria-label="Log filters" className="wm-filter-card mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <span className="small fw-bold text-uppercase text-secondary" style={{ letterSpacing: "0.05em" }}>
              Stream type
            </span>
            <button type="button" className="wm-tool-pill" onClick={() => openModal("eat-info")}>
              <i className="bi bi-clock-history text-primary" />
              EAT
            </button>
          </div>
          {hasActiveFilters && (
            <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={clearFilters}>
              <i className="bi bi-x-circle" />
              Clear all filters
            </button>
          )}
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Filter by event type">
          <button
            type="button"
            className={`wm-type-pill ${typeFilter === "all" ? "is-active" : ""}`}
            onClick={() => setFilter({ type: null })}
          >
            <i className="bi bi-list-ul" />
            All streams
            <span className="wm-type-pill__count">{kindCounts.all ?? 0}</span>
          </button>
          {KIND_ORDER.map((k) => (
            <button
              key={k}
              type="button"
              className={`wm-type-pill ${typeFilter === k ? "is-active" : ""}`}
              onClick={() => setFilter({ type: typeFilter === k ? null : k })}
            >
              <i className={`bi ${KIND_META[k].icon}`} />
              {KIND_META[k].label}
              <span className="wm-type-pill__count">{kindCounts[k] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="row g-2 align-items-end">
          <div className="col-12 col-md-6 col-xl-3">
            <label className="wm-form-label" htmlFor="f-lead">Recruit</label>
            <select id="f-lead" className="wm-select" value={leadFilter} onChange={(e) => setFilter({ lead: e.target.value === "all" ? null : e.target.value })}>
              <option value="all">All recruits ({leads.length})</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.id})
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3 col-xl-2">
            <label className="wm-form-label" htmlFor="f-range">Date range</label>
            <select id="f-range" className="wm-select" value={rangeFilter} onChange={(e) => setFilter({ range: e.target.value === "all" ? null : e.target.value })}>
              {RANGE_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3 col-xl-2">
            <label className="wm-form-label" htmlFor="f-status">Status change</label>
            <select id="f-status" className="wm-select" value={statusFilter} onChange={(e) => setFilter({ status: e.target.value === "all" ? null : e.target.value })}>
              <option value="all">Any status</option>
              {ALL_LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>→ {s}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-6 col-xl-3">
            <label className="wm-form-label" htmlFor="f-q">Search</label>
            <div className="position-relative">
              <i className="bi bi-search position-absolute text-secondary" style={{ left: 11, top: "50%", transform: "translateY(-50%)", fontSize: "0.84rem" }} />
              <input
                id="f-q"
                type="search"
                className="wm-input"
                style={{ paddingLeft: 34 }}
                placeholder="Title, actor, WM-LEAD, ref…"
                value={searchQuery}
                onChange={(e) => setFilter({ q: e.target.value || null })}
              />
            </div>
          </div>
          <div className="col-12 col-xl-2 d-flex gap-2">
            <button
              type="button"
              className="wm-btn wm-btn-secondary flex-grow-1"
              onClick={() => {
                invalidateAll();
                pushToast("success", "Logs refreshed", "Re-aggregated from local stores (SIMULATED).");
              }}
            >
              <i className="bi bi-arrow-clockwise" />
              Refresh
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-ghost"
              onClick={() => openModal("jump-lead")}
              title="Jump to a recruit's status trail"
            >
              <i className="bi bi-box-arrow-in-right" />
            </button>
          </div>
        </div>

        {/* Stat tiles */}
        <div className="row row-cols-2 row-cols-md-4 g-2 mt-3">
          <div className="col">
            <div className="wm-stat-tile">
              <div className="wm-stat-tile__label">Events in view</div>
              <div className="wm-stat-tile__value text-primary">{globalFiltered.length}</div>
            </div>
          </div>
          <div className="col">
            <div className="wm-stat-tile">
              <div className="wm-stat-tile__label">Last 24 hours</div>
              <div className="wm-stat-tile__value">{statLast24h}</div>
            </div>
          </div>
          <div className="col">
            <div className="wm-stat-tile">
              <div className="wm-stat-tile__label">Recruits touched</div>
              <div className="wm-stat-tile__value">{recruitsTouched}</div>
            </div>
          </div>
          <div className="col">
            <div className="wm-stat-tile">
              <div className="wm-stat-tile__label">Money logged</div>
              <div className="wm-stat-tile__value" style={{ color: "var(--brand-secondary)" }}>
                {kes(moneySum)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ S2 — VERTICAL TIMELINE ══ */}
      <section aria-labelledby="r6-timeline-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="wm-section-head">
          <div>
            <h2 id="r6-timeline-heading" className="h6 fw-bold mb-0">
              S2 · Activity Timeline
            </h2>
            <span className="text-secondary small">
              {timelineEvents.length} event{timelineEvents.length === 1 ? "" : "s"} · {typeFilter === "all" ? "all streams" : KIND_META[typeFilter as ActivityLogKind].label}
              {autoRefresh && " · auto-refresh 60s"}
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("comm-log")}>
              <i className="bi bi-chat-dots" />
              Comms drawer
            </button>
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("followup-log")}>
              <i className="bi bi-bell" />
              Follow-ups drawer
            </button>
          </div>
        </div>

        {loading ? (
          <div className="d-flex flex-column gap-2 placeholder-glow">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="wm-card-muted p-3 rounded-3" style={{ height: 68 }} />
            ))}
          </div>
        ) : timelineEvents.length === 0 ? (
          <EmptyState
            icon="bi-clock-history"
            title="No events match your filters"
            description="Widen the date range, pick 'All streams', or clear the search query to see the full activity trail."
            actionLabel="Clear all filters"
            onAction={clearFilters}
          />
        ) : (
          <>
            <div className="wm-timeline">
              {timelineGroups.map((group) => (
                <div key={group.day}>
                  <div className="wm-tl-day">
                    <i className="bi bi-calendar-day" />
                    {group.day}
                  </div>
                  {group.items.map((ev, idx) => (
                    <div key={ev.id} className="wm-tl-item" style={{ animationDelay: `${Math.min(idx, 12) * 55}ms` }}>
                      <span className="wm-tl-node" style={{ background: KIND_META[ev.kind].dot }}>
                        <i className={`bi ${KIND_META[ev.kind].icon}`} />
                      </span>
                      <button type="button" className={`wm-tl-card wm-kind--${ev.kind}`} onClick={() => openEvent(ev.id)}>
                        <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                          <span className={`wm-kind-chip ${KIND_META[ev.kind].chip}`}>
                            <i className={`bi ${KIND_META[ev.kind].icon}`} />
                            {KIND_META[ev.kind].label}
                          </span>
                          <span className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
                            {fmtDate(ev.at, true)}
                          </span>
                        </div>
                        <div className="fw-semibold small mt-2">{ev.title}</div>
                        <div className="text-secondary mt-1" style={{ fontSize: "0.78rem", lineHeight: 1.5 }}>
                          {ev.detail.length > 150 ? `${ev.detail.slice(0, 150)}…` : ev.detail}
                        </div>
                        <div className="d-flex align-items-center justify-content-between gap-2 mt-2 flex-wrap">
                          <span className="text-secondary" style={{ fontSize: "0.7rem" }}>
                            <i className="bi bi-person-workspace me-1" />
                            {ev.actor} · {relativeTime(ev.at)}
                          </span>
                          <span className="d-flex align-items-center gap-2">
                            {annotatedIds.has(ev.id) && (
                              <span className="wm-status-pill wm-status-pill--info">
                                <i className="bi bi-sticky" />
                                noted
                              </span>
                            )}
                            {ev.amountKes !== undefined && <MoneyBadge amount={ev.amountKes} tone="positive" />}
                          </span>
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {timelineEvents.length > visibleCount && (
              <div className="text-center mt-2">
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm"
                  onClick={() => setVisibleCount((c) => c + 24)}
                >
                  <i className="bi bi-chevron-down" />
                  Load 24 more ({timelineEvents.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* ══ S3 — STATUS-CHANGE LOG ══ */}
      <section aria-labelledby="r6-status-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="wm-section-head">
          <div>
            <h2 id="r6-status-heading" className="h6 fw-bold mb-0">S3 · Status-Change Log</h2>
            <span className="text-secondary small">
              Each recruit&apos;s status trail with actors and EAT timestamps ({statusEvents.length} transitions)
            </span>
          </div>
          <span className="wm-tool-pill" style={{ cursor: "default" }}>
            <i className="bi bi-arrow-repeat text-primary" />
            Admin / system events only
          </span>
        </div>
        {activityQuery.isLoading ? (
          <div className="d-flex flex-column gap-2 placeholder-glow">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="wm-card-muted p-3 rounded-3" />)}
          </div>
        ) : (
          <DataTable
            data={statusEvents}
            columns={statusColumns}
            hideSearch
            tableAriaLabel="Status change log"
            emptyNode={
              <EmptyState
                icon="bi-arrow-repeat"
                title="No status transitions match"
                description="Clear the status/date filters, or simulate a status advance from R-3 Recruits to populate this log."
                actionLabel="Clear filters"
                onAction={clearFilters}
              />
            }
          />
        )}
      </section>

      {/* ══ S4 — COMMISSION LOG ══ */}
      <section aria-labelledby="r6-commission-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="wm-section-head">
          <div>
            <h2 id="r6-commission-heading" className="h6 fw-bold mb-0">S4 · Commission Log</h2>
            <span className="text-secondary small">
              Every credit: recruit · trigger (solid / recurring / referral) · amount · date ({filteredCommissions.length} entries)
            </span>
          </div>
          <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => onNavigate("/recruiter/wallet")}>
            <i className="bi bi-wallet2" />
            R-4 Wallet
          </button>
        </div>
        {commissionsQuery.isLoading ? (
          <div className="d-flex flex-column gap-2 placeholder-glow">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="wm-card-muted p-3 rounded-3" />)}
          </div>
        ) : (
          <DataTable
            data={filteredCommissions}
            columns={commissionColumns}
            hideSearch
            tableAriaLabel="Commission log"
            emptyNode={
              <EmptyState
                icon="bi-cash-coin"
                title="No commission credits match"
                description="Adjust the recruit, date, or search filters to reveal credit events."
                actionLabel="Clear filters"
                onAction={clearFilters}
              />
            }
          />
        )}
      </section>

      {/* ══ S5 — PAYOUT LOG ══ */}
      <section aria-labelledby="r6-payout-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="wm-section-head">
          <div>
            <h2 id="r6-payout-heading" className="h6 fw-bold mb-0">S5 · Payout Log</h2>
            <span className="text-secondary small">
              Every payout with channel, reference and settle state ({filteredPayouts.length} payouts)
            </span>
          </div>
          <span className="wm-tool-pill" style={{ cursor: "default" }}>
            <i className="bi bi-lock text-warning" />
            Receipts open in R-4
          </span>
        </div>
        {payoutsQuery.isLoading ? (
          <div className="d-flex flex-column gap-2 placeholder-glow">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="wm-card-muted p-3 rounded-3" />)}
          </div>
        ) : (
          <DataTable
            data={filteredPayouts}
            columns={payoutColumns}
            hideSearch
            tableAriaLabel="Payout log"
            emptyNode={
              <EmptyState
                icon="bi-wallet2"
                title="No payouts match"
                description="Clear filters or run a simulated withdrawal from R-4 to generate payout history."
                actionLabel="Clear filters"
                onAction={clearFilters}
              />
            }
          />
        )}
      </section>

      {/* ══ S6 — COMMS LOG ══ */}
      <section aria-labelledby="r6-comms-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="wm-section-head">
          <div>
            <h2 id="r6-comms-heading" className="h6 fw-bold mb-0">S6 · Comms Log</h2>
            <span className="text-secondary small">
              Messages sent to recruits — SIMULATED WhatsApp / SMS / call / in-app ({commsEvents.length} shown)
            </span>
          </div>
          <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("comm-log")}>
            <i className="bi bi-window-sidebar" />
            Full drawer
          </button>
        </div>

        <div className="wm-mini-tabs mb-3">
          {(["all", "whatsapp", "sms", "call", "inapp"] as const).map((c) => (
            <button
              key={c}
              type="button"
              className={`wm-mini-tab text-capitalize ${commsTab === c ? "is-active" : ""}`}
              onClick={() => setCommsTab(c)}
            >
              {c === "all" ? "All" : c === "inapp" ? "In-app" : c}
            </button>
          ))}
        </div>

        {activityQuery.isLoading ? (
          <div className="row g-3 placeholder-glow">
            {Array.from({ length: 3 }).map((_, i) => <div key={i} className="col-12 col-md-6"><div className="wm-card-muted" style={{ height: 120, borderRadius: 12 }} /></div>)}
          </div>
        ) : commsEvents.length === 0 ? (
          <EmptyState
            icon="bi-chat-dots"
            title="No messages for this channel"
            description="Send a follow-up from R-3 Recruits or open the full comms drawer to browse every channel."
            actionLabel="Open R-3 Recruits"
            onAction={() => onNavigate("/recruiter/recruits")}
          />
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
            {commsEvents.slice(0, 9).map((ev) => (
              <div key={ev.id} className="col">
                <div className="wm-log-row">
                  <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                    <div className="min-w-0">
                      <div className="fw-semibold small text-truncate">{ev.leadName ?? "System"}</div>
                      <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                        {ev.channel?.toUpperCase()} · {fmtDate(ev.at, true)}
                      </div>
                    </div>
                    <span className="wm-status-pill wm-status-pill--sim">{ev.actor.includes("SIM") ? "SIM" : "LOG"}</span>
                  </div>
                  <div className="wm-log-row__body">
                    {ev.detail.length > 130 ? `${ev.detail.slice(0, 130)}…` : ev.detail}
                  </div>
                  <div className="d-flex gap-1 flex-wrap pt-1">
                    <button
                      type="button"
                      className="wm-btn wm-btn-ghost wm-btn-sm"
                      onClick={() => {
                        navigator.clipboard?.writeText(ev.detail).catch(() => {});
                        pushToast("success", "Message copied", ev.leadName ?? "");
                      }}
                    >
                      <i className="bi bi-clipboard" />
                    </button>
                    <button
                      type="button"
                      className="wm-btn wm-btn-secondary wm-btn-sm"
                      onClick={async () => {
                        if (!ev.leadId) {
                          pushToast("info", "SIMULATED resend queued", "System event resent to in-app inbox.");
                          return;
                        }
                        const res = await recruiterService.nudgeLeadSimulated(ev.leadId, ev.channel === "sms" ? "sms" : ev.channel === "call" ? "call" : "whatsapp");
                        pushToast("info", "SIMULATED resend queued", `Ref ${res.ref} · ${ev.leadName ?? ev.leadId}`);
                      }}
                    >
                      <i className="bi bi-arrow-repeat" />
                      Resend
                    </button>
                    <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openEvent(ev.id)}>
                      <i className="bi bi-window-sidebar" />
                    </button>
                    {ev.leadId && (
                      <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => onNavigate("/recruiter/recruits", { lead: ev.leadId! })}>
                        <i className="bi bi-person-badge" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ══ S7 — FOLLOW-UP LOG ══ */}
      <section aria-labelledby="r6-followup-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="wm-section-head">
          <div>
            <h2 id="r6-followup-heading" className="h6 fw-bold mb-0">S7 · Follow-up Log</h2>
            <span className="text-secondary small">
              Scheduled reminders and completed outreach ({filteredFollowUps.length} tasks in scope)
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("followup-log")}>
              <i className="bi bi-window-sidebar" />
              Full drawer
            </button>
            <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={() => onNavigate("/recruiter/recruits", { modal: "schedule-fu" })}>
              <i className="bi bi-calendar-plus" />
              Schedule
            </button>
          </div>
        </div>

        <div className="wm-mini-tabs mb-3">
          {(["all", "overdue", "today", "upcoming", "completed"] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={`wm-mini-tab text-capitalize ${fuSectionTab === t ? "is-active" : ""}`}
              onClick={() => setFuSectionTab(t)}
            >
              {t}
            </button>
          ))}
        </div>

        {followUpsQuery.isLoading ? (
          <div className="row g-3 placeholder-glow">
            {Array.from({ length: 3 }).map((_, i) => <div key={i} className="col-12 col-md-6"><div className="wm-card-muted" style={{ height: 120, borderRadius: 12 }} /></div>)}
          </div>
        ) : followupEvents.length === 0 ? (
          <EmptyState
            icon="bi-calendar2-check"
            title="No follow-ups in this bucket"
            description="Switch tabs, clear filters, or schedule a reminder from R-3 Recruits."
            actionLabel="Schedule in R-3"
            onAction={() => onNavigate("/recruiter/recruits", { modal: "schedule-fu" })}
          />
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
            {followupEvents.slice(0, 9).map(({ event: ev, task }) => (
              <div key={ev.id} className="col">
                <div className="wm-log-row">
                  <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                    <div className="min-w-0">
                      <div className="fw-semibold small text-truncate">{ev.leadName ?? ev.ref}</div>
                      <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                        {ev.ref} · due {fmtDate(task?.dueAt ?? ev.at, true)}
                      </div>
                    </div>
                    <span
                      className={`wm-status-pill ${
                        task?.status === "completed"
                          ? "wm-status-pill--ok"
                          : task?.status === "overdue"
                          ? "wm-status-pill--warn"
                          : "wm-status-pill--info"
                      }`}
                    >
                      {task?.status ?? "upcoming"}
                    </span>
                  </div>
                  <div className="wm-log-row__body">{ev.detail}</div>
                  <div className="d-flex gap-1 flex-wrap pt-1">
                    {task && task.status !== "completed" && (
                      <button
                        type="button"
                        className="wm-btn wm-btn-primary wm-btn-sm"
                        onClick={async () => {
                          const res = await recruiterService.nudgeLeadSimulated(task.leadId, task.channel);
                          await recruiterService.completeFollowUp(task.id);
                          invalidateAll();
                          pushToast("info", `SIMULATED ${task.channel.toUpperCase()} sent`, `${task.leadName} · ${res.ref}`);
                        }}
                      >
                        <i className="bi bi-send" />
                        Send &amp; complete
                      </button>
                    )}
                    {task && (
                      <button
                        type="button"
                        className="wm-btn wm-btn-secondary wm-btn-sm"
                        onClick={() => onNavigate("/recruiter/recruits", { modal: "reschedule", fu: task.id })}
                      >
                        <i className="bi bi-calendar-week" />
                      </button>
                    )}
                    <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openEvent(ev.id)}>
                      <i className="bi bi-window-sidebar" />
                    </button>
                    {ev.leadId && (
                      <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => onNavigate("/recruiter/recruits", { lead: ev.leadId! })}>
                        <i className="bi bi-person-badge" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ══ S8 — EXPORT + AUDIT ══ */}
      <section aria-labelledby="r6-export-heading" className="row g-3">
        <div className="col-12 col-xl-5">
          <div className="wm-card p-3 p-md-4 h-100 d-flex flex-column">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
              <h2 id="r6-export-heading" className="h6 fw-bold mb-0">S8 · Export Activity Log</h2>
              <SimulatedBadge label="Audited · DPA 2019" />
            </div>
            <p className="text-secondary small mb-3">
              Generate a scoped, masked CSV/JSON bundle with an HMAC column. Every export requires a reason and is written to the audit trail.
            </p>
            <div className="wm-card-muted p-3 rounded-3 small d-flex flex-column gap-1 mb-3">
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Events available</span>
                <strong className="wm-tabular">{events.length}</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Last export</span>
                <strong className="wm-tabular">
                  {syncState.lastExportRef ? `${syncState.lastExportRef} · ${fmtDate(syncState.lastExportAt ?? "", true)}` : "None yet"}
                </strong>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Chain status</span>
                <strong className="text-success">{syncState.chainStatus}</strong>
              </div>
            </div>
            <div className="d-flex gap-2 flex-wrap mt-auto">
              <button type="button" className="wm-btn wm-btn-navy flex-grow-1" onClick={() => openModal("export")}>
                <i className="bi bi-file-earmark-arrow-down" />
                Export Log (SIM)
              </button>
              <button type="button" className="wm-btn wm-btn-secondary" onClick={() => openModal("retention")}>
                <i className="bi bi-shield-lock" />
                Policy
              </button>
            </div>
            <button
              type="button"
              className="btn btn-link btn-sm text-secondary text-decoration-none align-self-start p-0 mt-2"
              onClick={() => openModal("purge")}
            >
              Clear local annotation cache…
            </button>
          </div>
        </div>

        <div className="col-12 col-xl-7">
          <div className="wm-card p-3 p-md-4 h-100">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
              <div>
                <h3 className="h6 fw-bold mb-0">Audit Trail &amp; Integrity</h3>
                <span className="text-secondary small wm-tabular">
                  {auditEntries.length} recruit audit rows · {annotations.length} annotations · checked {fmtDate(syncState.checkedAt, true)}
                </span>
              </div>
              <div className="d-flex gap-2 flex-wrap">
                <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("verify-chain")}>
                  <i className="bi bi-shield-check" />
                  Verify
                </button>
                <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => onNavigate("/recruiter/referrals", { drawer: "audit" })}>
                  R-5 Audit →
                </button>
              </div>
            </div>

            {annotations.length > 0 && (
              <div className="mb-2">
                {annotations.slice(0, 3).map((a) => (
                  <div key={a.id} className="wm-audit-row small">
                    <div className="min-w-0">
                      <div className="fw-semibold">
                        {a.type === "note" ? "Annotation" : a.type === "reviewed" ? "Marked reviewed" : "Discrepancy"} ·{" "}
                        <span className="text-secondary">{a.ref ?? a.eventId}</span>
                      </div>
                      <div className="text-secondary text-truncate" style={{ fontSize: "0.74rem" }}>
                        {a.body}
                      </div>
                    </div>
                    <span className="text-secondary wm-tabular flex-shrink-0" style={{ fontSize: "0.7rem" }}>
                      {relativeTime(a.at)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div>
              {auditQuery.isLoading ? (
                <div className="d-flex flex-column gap-2 placeholder-glow">
                  {Array.from({ length: 4 }).map((_, i) => <div key={i} className="wm-card-muted" style={{ height: 44, borderRadius: 8 }} />)}
                </div>
              ) : (
                auditEntries.slice(0, 6).map((a) => (
                  <div key={a.id} className="wm-audit-row small">
                    <div className="min-w-0">
                      <div className="fw-semibold">
                        {a.action}
                        {a.leadId && (
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 ms-2 text-decoration-none wm-tabular"
                            onClick={() => onNavigate("/recruiter/recruits", { lead: a.leadId! })}
                          >
                            {a.leadId}
                          </button>
                        )}
                      </div>
                      <div className="text-secondary" style={{ fontSize: "0.74rem" }}>
                        {a.actor}
                        {a.before && a.after ? ` · ${a.before} → ${a.after}` : ""}
                        {a.reason ? ` · ${a.reason}` : ""}
                      </div>
                    </div>
                    <div className="text-end flex-shrink-0">
                      <span className="badge rounded-pill text-bg-light text-uppercase" style={{ fontSize: "0.62rem" }}>
                        {a.category}
                      </span>
                      <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                        {relativeTime(a.at)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="d-flex gap-2 flex-wrap mt-3 pt-3 border-top">
              <button
                type="button"
                className="wm-btn wm-btn-secondary wm-btn-sm"
                onClick={() => {
                  recruiterService.resetLogAnnotationsDemo();
                  invalidateAll();
                  pushToast("info", "Annotation demo reset", "Seeded review & discrepancy notes restored.");
                }}
              >
                <i className="bi bi-arrow-counterclockwise" />
                Reset demo annotations
              </button>
              <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => onNavigate("/recruiter/onboard", { drawer: "draft-history" })}>
                R-1 Draft snapshots →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══ Deep-linkable overlays ══ */}
      <LogsDrawers
        eventId={eventId}
        events={events}
        annotations={annotations}
        followUps={followUps}
        activeDrawer={activeDrawer}
        activeTab={urlParams.tab ?? ""}
        onTabChange={(t) => setUrlParams({ tab: t }, true)}
        onCloseEvent={closeEvent}
        onCloseDrawer={closeDrawer}
        onOpenModal={openModal}
        onNavigate={onNavigate}
        onAnnotationsChanged={invalidateAll}
      />

      <LogsModals
        activeModal={activeModal}
        eventId={urlParams.target ?? eventId}
        eventRef={urlParams.ref ?? ""}
        events={events}
        leads={leads}
        syncState={syncState}
        autoRefresh={autoRefresh}
        density={density}
        recruiterName={draft.fullName || "Recruiter"}
        walletId="WM-WAL-0412"
        onClose={closeModal}
        setAutoRefresh={setAutoRefresh}
        setDensity={setDensity}
        onAnnotationsChanged={invalidateAll}
        onEventsChanged={() => queryClient.invalidateQueries({ queryKey: ["r6-activity"] })}
        onSyncChanged={() => queryClient.invalidateQueries({ queryKey: ["r6-sync"] })}
        onNavigate={onNavigate}
      />
    </div>
  );
}
