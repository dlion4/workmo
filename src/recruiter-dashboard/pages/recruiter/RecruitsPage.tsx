// src/pages/recruiter/RecruitsPage.tsx — Page R-3: Recruits (/recruiter/recruits)
// Implements all 8 blueprint sections from workmoMO.md §9 + ≥15 deep-linkable overlays.
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import {
  REGION_OPTIONS,
  SECTOR_OPTIONS,
  STATUS_LEGEND_META,
} from "../../data/mockRecruiter";
import {
  fmtDate,
  kes,
  leadStateColorVar,
  maskPhone,
  memberInitials,
  relativeTime,
} from "../../data/format";
import { recruiterService } from "../../services/recruiterService";
import { useToast } from "../../hooks/useToast";
import type {
  CommissionEntry,
  FollowUpTask,
  LeadStatus,
  OnboardingDraft,
  RecruitAuditEntry,
  RecruitLead,
  RecruiterRoute,
} from "../../types/workmo";
import {
  EmptyState,
  LeadStatusChip,
  MoneyBadge,
  RegionBadge,
  SectorBadge,
  SimulatedBadge,
} from "../../components/shared/ChipsAndBadges";
import { ActionsMenu, DataTable } from "../../components/shared/DataTable";
import { AddRecruitWizardModal } from "./recruits/AddRecruitWizardModal";
import { RecruitDetailDrawer } from "./recruits/RecruitDetailDrawer";
import { RecruitsAuxDrawers } from "./recruits/RecruitsAuxDrawers";
import { RecruitsModals } from "./recruits/RecruitsModals";

const ALL_STATUSES: LeadStatus[] = ["new", "inactive", "pending", "active", "onboarded", "solid"];

const DATE_PRESETS = [
  { id: "all", label: "All dates" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "custom", label: "Custom range…" },
] as const;

export function RecruitsPage({
  draft,
  urlParams,
  setUrlParams,
  onNavigate,
}: {
  draft: OnboardingDraft;
  urlParams: Record<string, string>;
  setUrlParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
  onNavigate: (route: RecruiterRoute) => void;
}) {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  /* ── Data queries (300–600ms simulated latency) ── */
  const leadsQuery = useQuery({
    queryKey: ["r3-recruits"],
    queryFn: () => recruiterService.listRecruits(),
  });
  const commissionsQuery = useQuery({
    queryKey: ["r3-commissions"],
    queryFn: () => recruiterService.listCommissions(),
  });
  const followUpsQuery = useQuery({
    queryKey: ["r3-followups"],
    queryFn: () => recruiterService.listFollowUps(),
  });
  const auditQuery = useQuery({
    queryKey: ["r3-audit"],
    queryFn: () => recruiterService.listRecruitAudit(),
  });

  const allLeads: RecruitLead[] = leadsQuery.data ?? [];
  const commissions: CommissionEntry[] = commissionsQuery.data ?? [];
  const followUps: FollowUpTask[] = followUpsQuery.data ?? [];
  const auditEntries: RecruitAuditEntry[] = auditQuery.data ?? [];

  /* ── Ephemeral UI animation & selection state ── */
  const [recentAddedId, setRecentAddedId] = useState<string | null>(null);
  const [flashRow, setFlashRow] = useState<{ id: string; kind: "approved" | "received" } | null>(null);
  const [revealedPhones, setRevealedPhones] = useState<Record<string, boolean>>({});
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [showArchived, setShowArchived] = useState(false);

  /* ── S2 Filter state (mirrored to URL via replace) ── */
  const statusFilter = urlParams.status ?? "all";
  const regionFilter = urlParams.region ?? "all";
  const sectorFilter = urlParams.sector ?? "all";
  const dateFilter = urlParams.date ?? "all";
  const commFilter = urlParams.comm ?? "all";
  const searchQuery = urlParams.q ?? "";
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  /* ── S6 Follow-ups state ── */
  const [fuTab, setFuTab] = useState<"all" | "overdue" | "today" | "upcoming" | "completed">("all");
  const [fuPriorityOnly, setFuPriorityOnly] = useState(true);
  const [showAllFu, setShowAllFu] = useState(false);
  const [busyFuId, setBusyFuId] = useState<string | null>(null);

  /* ── S8 Export state ── */
  const [exportConfig, setExportConfig] = useState<{
    format: "CSV" | "XLSX" | "PDF";
    scope: "filtered" | "all" | "selected";
    maskPhones: boolean;
    includeAudit: boolean;
  }>({
    format: "CSV",
    scope: "filtered",
    maskPhones: true,
    includeAudit: false,
  });

  /* ── Deep-link overlay params ── */
  const activeModal = urlParams.modal ?? "";
  const activeDrawer = urlParams.drawer ?? "";
  const addOpen = urlParams.add === "1";
  const drawerLeadId = urlParams.lead ?? "";
  const targetLeadId = urlParams.target || urlParams.lead || "";
  const targetFuId = urlParams.fu ?? "";

  const drawerLead = useMemo(
    () => allLeads.find((l) => l.id === drawerLeadId) ?? null,
    [allLeads, drawerLeadId]
  );
  const targetLead = useMemo(
    () => allLeads.find((l) => l.id === targetLeadId) ?? null,
    [allLeads, targetLeadId]
  );
  const targetFollowUp = useMemo(
    () => followUps.find((f) => f.id === targetFuId) ?? null,
    [followUps, targetFuId]
  );

  const detailDrawerOpen = Boolean(drawerLeadId) && !addOpen && !activeDrawer && !activeModal;

  const setFilter = (patch: Record<string, string | null>) => setUrlParams(patch, true);
  const openLeadDrawer = (leadId: string, tab = "profile") =>
    setUrlParams({ lead: leadId, tab, modal: null, target: null, drawer: null, add: null });
  const closeLeadDrawer = () => setUrlParams({ lead: null, tab: null });
  const openAddWizard = (step = 1) =>
    setUrlParams({ add: "1", step: String(step), modal: null, drawer: null });
  const closeAddWizard = () => setUrlParams({ add: null, step: null });
  const openModalFromTable = (modal: string, extra: Record<string, string> = {}) =>
    setUrlParams({ modal, target: extra.lead ?? null, fu: extra.fu ?? null, drawer: null, add: null });
  const openModalFromDrawer = (modal: string, extra: Record<string, string> = {}) =>
    setUrlParams({ modal, target: extra.lead ?? drawerLeadId, fu: extra.fu ?? null });
  const closeModal = () => setUrlParams({ modal: null, target: null, fu: null });
  const openAuxDrawer = (drawer: "funnel" | "audit") =>
    setUrlParams({ drawer, modal: null, add: null, lead: null, tab: null });
  const closeAuxDrawer = () => setUrlParams({ drawer: null });

  /* ── Cache sync helpers ── */
  const syncLead = (updated: RecruitLead) => {
    queryClient.setQueryData<RecruitLead[]>(["r3-recruits"], (prev = []) =>
      prev.map((l) => (l.id === updated.id ? updated : l))
    );
    queryClient.invalidateQueries({ queryKey: ["cc-leads"] });
  };
  const prependLead = (created: RecruitLead) => {
    queryClient.setQueryData<RecruitLead[]>(["r3-recruits"], (prev = []) => [created, ...prev]);
    queryClient.invalidateQueries({ queryKey: ["cc-leads"] });
    queryClient.invalidateQueries({ queryKey: ["r3-followups"] });
    queryClient.invalidateQueries({ queryKey: ["r3-audit"] });
    setRecentAddedId(created.id);
    window.setTimeout(() => setRecentAddedId(null), 1600);
  };
  const refreshAudit = () => queryClient.invalidateQueries({ queryKey: ["r3-audit"] });
  const refreshFollowUps = () => {
    queryClient.invalidateQueries({ queryKey: ["r3-followups"] });
    queryClient.invalidateQueries({ queryKey: ["cc-followups"] });
  };

  /* ── KPI counts (active/non-archived pool) ── */
  const visiblePool = useMemo(
    () => (showArchived ? allLeads : allLeads.filter((l) => !l.archived)),
    [allLeads, showArchived]
  );
  const archivedCount = useMemo(() => allLeads.filter((l) => l.archived).length, [allLeads]);

  const counts = useMemo(() => {
    const byStatus: Record<LeadStatus, number> = {
      new: 0,
      inactive: 0,
      pending: 0,
      active: 0,
      onboarded: 0,
      solid: 0,
    };
    for (const l of visiblePool) byStatus[l.status] += 1;
    const total = visiblePool.length;
    const solid = byStatus.solid;
    const conversionPct = total > 0 ? Math.round((solid / total) * 100) : 0;
    const actualKes = visiblePool.reduce((s, l) => s + l.commissionKes, 0);
    const projectedKes = visiblePool
      .filter((l) => !l.commissioned)
      .reduce((s, l) => s + l.projectedKes, 0);
    return { byStatus, total, solid, conversionPct, actualKes, projectedKes };
  }, [visiblePool]);

  /* ── Filtered rows ── */
  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    // eslint-disable-next-line react-hooks/purity -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
    const now = Date.now();
    const cutoff =
      dateFilter === "7d"
        ? now - 7 * 86400_000
        : dateFilter === "30d"
        ? now - 30 * 86400_000
        : dateFilter === "90d"
        ? now - 90 * 86400_000
        : 0;

    return visiblePool.filter((l) => {
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (regionFilter !== "all" && l.targetRegion !== regionFilter) return false;
      if (sectorFilter !== "all" && l.sector !== sectorFilter) return false;
      if (commFilter === "yes" && !l.commissioned) return false;
      if (commFilter === "projected" && (l.commissioned || l.projectedKes <= 0)) return false;

      const ts = Date.parse(l.recruitedAt);
      if (cutoff && ts < cutoff) return false;
      if (dateFilter === "custom") {
        if (dateFrom && ts < Date.parse(`${dateFrom}T00:00:00+03:00`)) return false;
        if (dateTo && ts > Date.parse(`${dateTo}T23:59:59+03:00`)) return false;
      }

      if (q) {
        const hay = `${l.name} ${l.id} ${l.phone} ${l.county} ${l.town ?? ""} ${l.targetRole} ${l.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visiblePool, statusFilter, regionFilter, sectorFilter, commFilter, dateFilter, dateFrom, dateTo, searchQuery]);

  const hasActiveFilters =
    statusFilter !== "all" ||
    regionFilter !== "all" ||
    sectorFilter !== "all" ||
    dateFilter !== "all" ||
    commFilter !== "all" ||
    Boolean(searchQuery.trim());

  const clearAllFilters = () => {
    setDateFrom("");
    setDateTo("");
    setFilter({ status: null, region: null, sector: null, date: null, comm: null, q: null });
  };

  /* ── Bulk selection ── */
  const selectedLeads = useMemo(
    () => filteredLeads.filter((l) => selectedIds[l.id]),
    [filteredLeads, selectedIds]
  );
  const allFilteredSelected =
    filteredLeads.length > 0 && selectedLeads.length === filteredLeads.length;

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const l of filteredLeads) next[l.id] = true;
      setSelectedIds(next);
    }
  };

  /* ── S3 TanStack Table Columns ── */
  const columns = useMemo<
    (ColumnDef<RecruitLead, unknown> & { meta?: { label?: string; numeric?: boolean } })[]
  >(
    () => [
      {
        id: "select",
        enableSorting: false,
        meta: { label: "Select" },
        header: () => (
          <input
            type="checkbox"
            className="form-check-input"
            aria-label="Select all visible recruits"
            checked={allFilteredSelected}
            onChange={toggleSelectAll}
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            className="form-check-input"
            aria-label={`Select ${row.original.name}`}
            checked={Boolean(selectedIds[row.original.id])}
            onChange={(e) =>
              setSelectedIds((prev) => ({ ...prev, [row.original.id]: e.target.checked }))
            }
          />
        ),
      },
      {
        accessorKey: "name",
        header: "Recruit / WM-LEAD",
        meta: { label: "Recruit" },
        cell: ({ row }) => {
          const l = row.original;
          return (
            <div className="d-flex align-items-center gap-2 justify-content-end justify-content-md-start">
              <span className="wm-lead-avatar d-none d-sm-inline-flex" aria-hidden="true">
                {memberInitials(l.name)}
              </span>
              <div className="min-w-0 text-end text-md-start">
                <button
                  type="button"
                  className="wm-lead-name-btn text-truncate d-block"
                  style={{ maxWidth: 200 }}
                  onClick={() => openLeadDrawer(l.id)}
                >
                  {l.name}
                </button>
                <div className="d-flex align-items-center gap-1 flex-wrap justify-content-end justify-content-md-start mt-1">
                  <span className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                    {l.id}
                  </span>
                  <span className="text-secondary" style={{ fontSize: "0.7rem" }}>· {l.county}</span>
                  <SectorBadge sector={l.sector} />
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "phone",
        header: "Phone",
        enableSorting: false,
        meta: { label: "Phone" },
        cell: ({ row }) => {
          const l = row.original;
          const shown = Boolean(revealedPhones[l.id]);
          return (
            <button
              type="button"
              className="wm-phone-btn"
              title={shown ? "Click to mask phone" : "Click to reveal (audited)"}
              onClick={() => {
                if (!shown) {
                  recruiterService.logPhoneReveal(l);
                  refreshAudit();
                  pushToast("info", "Phone revealed (audited)", `${l.id} view recorded under DPA 2019.`);
                }
                setRevealedPhones((prev) => ({ ...prev, [l.id]: !prev[l.id] }));
              }}
            >
              <i className={`bi ${shown ? "bi-eye-slash" : "bi-eye"}`} />
              {shown ? l.phone : maskPhone(l.phone)}
            </button>
          );
        },
      },
      {
        accessorKey: "targetRegion",
        header: "Region / Role",
        meta: { label: "Region" },
        cell: ({ row }) => (
          <div className="d-flex flex-column align-items-end align-items-md-start gap-1">
            <RegionBadge region={row.original.targetRegion} />
            <span className="wm-role-trunc" title={row.original.targetRole}>
              {row.original.targetRole}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { label: "Status" },
        cell: ({ row }) => (
          <div className="d-flex flex-column align-items-end align-items-md-start gap-1">
            <LeadStatusChip status={row.original.status} />
            {row.original.archived && (
              <span className="text-secondary" style={{ fontSize: "0.66rem" }}>
                Archived
              </span>
            )}
          </div>
        ),
      },
      {
        accessorKey: "recruitedAt",
        header: "Recruited At",
        meta: { label: "Recruited At" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="small wm-tabular fw-medium">{fmtDate(row.original.recruitedAt)}</div>
            <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
              {relativeTime(row.original.recruitedAt)}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "commissioned",
        header: "Commissioned?",
        meta: { label: "Commissioned?" },
        cell: ({ row }) => {
          const l = row.original;
          if (l.commissioned) {
            return (
              <span className="wm-comm-yes">
                <i className="bi bi-check-circle-fill" />
                Yes
              </span>
            );
          }
          if (l.status === "inactive") {
            return (
              <span className="wm-comm-none">
                <i className="bi bi-pause-circle" />
                Paused
              </span>
            );
          }
          return (
            <span className="wm-comm-wait">
              <i className="bi bi-hourglass-split" />
              On solid
            </span>
          );
        },
      },
      {
        accessorKey: "commissionKes",
        header: "Commission KES",
        meta: { label: "Commission KES", numeric: true },
        cell: ({ row }) => {
          const l = row.original;
          if (l.commissioned) {
            return <MoneyBadge amount={l.commissionKes} tone="positive" />;
          }
          return (
            <div className="text-end text-md-start">
              <MoneyBadge amount={l.projectedKes} tone={l.projectedKes > 0 ? "projected" : "neutral"} />
              <div className="text-secondary" style={{ fontSize: "0.68rem" }}>
                {l.projectedKes > 0 ? "Projected" : "Inactive"}
              </div>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        meta: { label: "Actions" },
        cell: ({ row }) => {
          const l = row.original;
          return (
            <ActionsMenu
              ariaLabel={`Actions for ${l.name}`}
              items={[
                {
                  label: "View details",
                  icon: "bi-window-sidebar",
                  tone: "primary",
                  note: "Profile, trail, commission & comms",
                  onClick: () => openLeadDrawer(l.id, "profile"),
                },
                {
                  label: "Edit brief details",
                  icon: "bi-pencil-square",
                  note: "Status remains system-locked",
                  onClick: () => openModalFromTable("edit", { lead: l.id }),
                },
                {
                  label: "Follow-up nudge",
                  icon: "bi-whatsapp",
                  note: "SIMULATED · WhatsApp / SMS / Call",
                  onClick: () => openModalFromTable("followup", { lead: l.id }),
                },
                {
                  label: "Refer to signup",
                  icon: "bi-qr-code",
                  note: "Copy link, QR or resend invite",
                  onClick: () => openModalFromTable("invite", { lead: l.id }),
                },
                {
                  label: "Schedule reminder",
                  icon: "bi-calendar-plus",
                  onClick: () => openModalFromTable("schedule-fu", { lead: l.id }),
                },
                ...(l.status !== "solid"
                  ? [
                      {
                        label: "Simulate status advance",
                        icon: "bi-fast-forward-circle",
                        note: "SIMULATED · Admin/system event",
                        onClick: () => openModalFromTable("advance", { lead: l.id }),
                      },
                    ]
                  : []),
                ...(l.archived
                  ? [
                      {
                        label: "Restore lead",
                        icon: "bi-arrow-counterclockwise",
                        onClick: async () => {
                          const restored = await recruiterService.restoreRecruit(l.id);
                          syncLead(restored);
                          refreshAudit();
                          pushToast("success", "Lead restored", `${l.name} returned to active recruits.`);
                        },
                      },
                    ]
                  : [
                      {
                        label: "Archive lead",
                        icon: "bi-archive",
                        tone: "danger" as const,
                        note: "Requires audit reason",
                        onClick: () => openModalFromTable("archive", { lead: l.id }),
                      },
                    ]),
              ]}
            />
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allFilteredSelected, selectedIds, revealedPhones, filteredLeads]
  );

  /* ── S6 Follow-ups filtered ── */
  const leadMap = useMemo(() => new Map(allLeads.map((l) => [l.id, l])), [allLeads]);
  const filteredFollowUps = useMemo(() => {
    return followUps.filter((f) => {
      if (fuTab !== "all" && f.status !== fuTab) return false;
      if (fuTab === "all" && f.status === "completed") return false;
      if (fuPriorityOnly && fuTab !== "completed") {
        const linked = leadMap.get(f.leadId);
        if (linked && !["inactive", "pending", "new"].includes(linked.status)) return false;
      }
      return true;
    });
  }, [followUps, fuTab, fuPriorityOnly, leadMap]);

  const fuCounts = useMemo(
    () => ({
      overdue: followUps.filter((f) => f.status === "overdue").length,
      today: followUps.filter((f) => f.status === "today").length,
      upcoming: followUps.filter((f) => f.status === "upcoming").length,
      completed: followUps.filter((f) => f.status === "completed").length,
    }),
    [followUps]
  );

  const handleQuickSendFollowUp = async (task: FollowUpTask) => {
    setBusyFuId(task.id);
    try {
      const linked = leadMap.get(task.leadId);
      if (linked) {
        const res = await recruiterService.sendLeadMessageSimulated(
          linked.id,
          task.channel,
          task.note,
          `Executed scheduled follow-up ${task.id}`
        );
        syncLead(res.lead);
      }
      await recruiterService.completeFollowUp(task.id);
      refreshFollowUps();
      refreshAudit();
      pushToast(
        "info",
        `SIMULATED ${task.channel.toUpperCase()} sent & logged`,
        `${task.leadName} · ${task.id} marked completed.`
      );
    } finally {
      setBusyFuId(null);
    }
  };

  const handleMarkFollowUpDone = async (task: FollowUpTask) => {
    setBusyFuId(task.id);
    try {
      await recruiterService.completeFollowUp(task.id);
      refreshFollowUps();
      refreshAudit();
      pushToast("success", "Follow-up completed", `${task.leadName} (${task.id}).`);
    } finally {
      setBusyFuId(null);
    }
  };

  return (
    <div className="page-recr-recruits">
      {/* ══ Header Strip (consistent with R-1 & R-2) ══ */}
      <section className="wm-recr-hero mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-lg-7">
            <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span className="wm-recr-hero__pill">
                <i className="bi bi-people-fill" />
                R-3 · Users Recruited
              </span>
              <SimulatedBadge label="Status: System-Driven" />
            </div>
            <h1 className="h3 fw-bold text-white mb-1">Recruits Pipeline &amp; Follow-Ups</h1>
            <p className="text-white-50 small mb-0" style={{ maxWidth: 620 }}>
              Add brief details for each candidate and follow them from <strong>new</strong> through{" "}
              <strong>solid</strong> (job officially acquired). Statuses are advanced by client signup, Admin
              verification, and the Employer Feed — you observe, nudge, and earn <strong>{kes(500)}</strong> on solid.
            </p>
          </div>
          <div className="col-12 col-lg-5">
            <div className="d-flex align-items-stretch justify-content-lg-end gap-2 flex-wrap">
              <div className="wm-recr-hero__stat">
                <div className="text-white-50 text-uppercase" style={{ fontSize: "0.64rem", letterSpacing: "0.06em" }}>
                  Actual Earned
                </div>
                <div className="fw-bold wm-font-display wm-tabular fs-5" style={{ color: "var(--brand-accent)" }}>
                  {kes(counts.actualKes)}
                </div>
              </div>
              <div className="wm-recr-hero__stat">
                <div className="text-white-50 text-uppercase" style={{ fontSize: "0.64rem", letterSpacing: "0.06em" }}>
                  Projected Pipeline
                </div>
                <div className="fw-bold wm-font-display wm-tabular fs-5 text-white">
                  {kes(counts.projectedKes)}
                </div>
              </div>
            </div>
            <div className="d-flex justify-content-lg-end gap-2 flex-wrap mt-2">
              <button
                type="button"
                className="wm-btn wm-btn-accent wm-btn-sm"
                onClick={() => openAddWizard(1)}
              >
                <i className="bi bi-person-plus-fill" />
                Add Recruit
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-secondary wm-btn-sm"
                onClick={() => openAuxDrawer("funnel")}
              >
                <i className="bi bi-funnel" />
                Conversion Funnel
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm text-white border-white border-opacity-25"
                onClick={() => openModalFromTable("import-guide")}
              >
                <i className="bi bi-file-earmark-spreadsheet" />
                CSV Guide
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══ S1 — KPI (total · new · inactive · pending · active · onboarded · solid · conversion rate) ══ */}
      <section aria-labelledby="r3-kpi-heading" className="mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
          <h2 id="r3-kpi-heading" className="h6 fw-bold mb-0">S1 · Pipeline KPIs</h2>
          <span className="text-secondary small">Click any tile to filter the recruits table</span>
        </div>

        {leadsQuery.isLoading ? (
          <div className="row row-cols-2 row-cols-md-4 g-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="col">
                <div className="wm-rkpi placeholder-glow">
                  <span className="placeholder col-6" />
                  <span className="placeholder col-4 mt-2 d-block" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="row row-cols-2 row-cols-md-4 g-3">
            <div className="col">
              <button
                type="button"
                className={`wm-rkpi ${statusFilter === "all" ? "is-active" : ""}`}
                onClick={() => setFilter({ status: null })}
              >
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="wm-rkpi__label">Total Recruits</span>
                  <i className="bi bi-people text-primary" />
                </div>
                <div className="wm-rkpi__value">{counts.total}</div>
                <div className="wm-rkpi__sub">{archivedCount} archived</div>
              </button>
            </div>

            <div className="col">
              <button
                type="button"
                className={`wm-rkpi ${statusFilter === "new" ? "is-active" : ""}`}
                onClick={() => setFilter({ status: statusFilter === "new" ? null : "new" })}
              >
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="wm-rkpi__label">New</span>
                  <span className="wm-rkpi__dot" style={{ background: "var(--lead-new)" }} />
                </div>
                <div className="wm-rkpi__value">{counts.byStatus.new}</div>
                <div className="wm-rkpi__sub">Invite issued</div>
              </button>
            </div>

            <div className="col">
              <button
                type="button"
                className={`wm-rkpi ${statusFilter === "inactive" ? "is-active" : ""}`}
                onClick={() => setFilter({ status: statusFilter === "inactive" ? null : "inactive" })}
              >
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="wm-rkpi__label">Inactive</span>
                  <span className="wm-rkpi__dot" style={{ background: "var(--lead-inactive)" }} />
                </div>
                <div className="wm-rkpi__value">{counts.byStatus.inactive}</div>
                <div className="wm-rkpi__sub">Needs follow-up</div>
              </button>
            </div>

            <div className="col">
              <button
                type="button"
                className={`wm-rkpi ${statusFilter === "pending" ? "is-active" : ""}`}
                onClick={() => setFilter({ status: statusFilter === "pending" ? null : "pending" })}
              >
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="wm-rkpi__label">Pending</span>
                  <span className="wm-rkpi__dot" style={{ background: "var(--lead-pending)" }} />
                </div>
                <div className="wm-rkpi__value">{counts.byStatus.pending}</div>
                <div className="wm-rkpi__sub">Signup started</div>
              </button>
            </div>

            <div className="col">
              <button
                type="button"
                className={`wm-rkpi ${statusFilter === "active" ? "is-active" : ""}`}
                onClick={() => setFilter({ status: statusFilter === "active" ? null : "active" })}
              >
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="wm-rkpi__label">Active</span>
                  <span className="wm-rkpi__dot" style={{ background: "var(--lead-active)" }} />
                </div>
                <div className="wm-rkpi__value">{counts.byStatus.active}</div>
                <div className="wm-rkpi__sub">Applying for jobs</div>
              </button>
            </div>

            <div className="col">
              <button
                type="button"
                className={`wm-rkpi ${statusFilter === "onboarded" ? "is-active" : ""}`}
                onClick={() => setFilter({ status: statusFilter === "onboarded" ? null : "onboarded" })}
              >
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="wm-rkpi__label">Onboarded</span>
                  <span className="wm-rkpi__dot" style={{ background: "var(--lead-onboarded)" }} />
                </div>
                <div className="wm-rkpi__value">{counts.byStatus.onboarded}</div>
                <div className="wm-rkpi__sub">Contract signed</div>
              </button>
            </div>

            <div className="col">
              <button
                type="button"
                className={`wm-rkpi ${statusFilter === "solid" ? "is-active" : ""} ${
                  flashRow?.kind === "received" ? "wm-flash-received" : ""
                }`}
                onClick={() => setFilter({ status: statusFilter === "solid" ? null : "solid" })}
              >
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="wm-rkpi__label">Solid (Job)</span>
                  <span className="wm-rkpi__dot" style={{ background: "var(--lead-solid)" }} />
                </div>
                <div className="wm-rkpi__value">{counts.solid}</div>
                <div className="wm-rkpi__sub text-success fw-semibold">{kes(counts.actualKes)} vested</div>
              </button>
            </div>

            <div className="col">
              <button type="button" className="wm-rkpi" onClick={() => openAuxDrawer("funnel")}>
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="wm-rkpi__label">Conversion Rate</span>
                  <i className="bi bi-graph-up-arrow text-success" />
                </div>
                <div className="wm-rkpi__value">{counts.conversionPct}%</div>
                <div className="wm-rkpi__sub">
                  {counts.solid} of {counts.total} solid · View funnel →
                </div>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ══ S2 — FILTER BAR (status · region · sector-interest · date · search) ══ */}
      <section aria-labelledby="r3-filter-heading" className="wm-filter-bar mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <h2 id="r3-filter-heading" className="h6 fw-bold mb-0">
            S2 · Filter &amp; Search
          </h2>
          <div className="d-flex align-items-center gap-3 flex-wrap">
            {archivedCount > 0 && (
              <div className="form-check form-switch mb-0">
                <input
                  id="r3-show-arch"
                  type="checkbox"
                  className="form-check-input"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                />
                <label className="form-check-label small text-secondary" htmlFor="r3-show-arch">
                  Show archived ({archivedCount})
                </label>
              </div>
            )}
            {hasActiveFilters && (
              <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={clearAllFilters}>
                <i className="bi bi-x-circle" />
                Clear all filters
              </button>
            )}
          </div>
        </div>

        {/* Status pills */}
        <div className="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Filter by status">
          <button
            type="button"
            className={`wm-status-pill-btn ${statusFilter === "all" ? "is-active" : ""}`}
            onClick={() => setFilter({ status: null })}
          >
            All
            <span className="wm-status-pill-btn__count">{counts.total}</span>
          </button>
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              className={`wm-status-pill-btn ${statusFilter === st ? "is-active" : ""}`}
              onClick={() => setFilter({ status: statusFilter === st ? null : st })}
            >
              <span className="rounded-circle" style={{ width: 7, height: 7, background: leadStateColorVar(st) }} />
              {st.charAt(0).toUpperCase() + st.slice(1)}
              <span className="wm-status-pill-btn__count">{counts.byStatus[st]}</span>
            </button>
          ))}
        </div>

        {/* Search + Region + Sector + Date + Commission */}
        <div className="row g-2 align-items-end">
          <div className="col-12 col-md-4 col-xl-3">
            <label className="wm-form-label" htmlFor="r3-search">Search</label>
            <div className="position-relative">
              <i
                className="bi bi-search position-absolute text-secondary"
                style={{ left: 11, top: "50%", transform: "translateY(-50%)", fontSize: "0.84rem" }}
              />
              <input
                id="r3-search"
                type="search"
                className="wm-input"
                style={{ paddingLeft: 34 }}
                placeholder="Name, WM-LEAD, county, role…"
                value={searchQuery}
                onChange={(e) => setFilter({ q: e.target.value || null })}
              />
            </div>
          </div>

          <div className="col-6 col-md-4 col-xl-2">
            <label className="wm-form-label" htmlFor="r3-region">Target Region</label>
            <select
              id="r3-region"
              className="wm-select"
              value={regionFilter}
              onChange={(e) => setFilter({ region: e.target.value === "all" ? null : e.target.value })}
            >
              <option value="all">All regions</option>
              {REGION_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-xl-2">
            <label className="wm-form-label" htmlFor="r3-sector">Sector Interest</label>
            <select
              id="r3-sector"
              className="wm-select"
              value={sectorFilter}
              onChange={(e) => setFilter({ sector: e.target.value === "all" ? null : e.target.value })}
            >
              <option value="all">All sectors</option>
              {SECTOR_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-6 col-xl-2">
            <label className="wm-form-label" htmlFor="r3-date">Recruited Date</label>
            <select
              id="r3-date"
              className="wm-select"
              value={dateFilter}
              onChange={(e) => setFilter({ date: e.target.value === "all" ? null : e.target.value })}
            >
              {DATE_PRESETS.map((d) => (
                <option key={d.id} value={d.id}>{d.label}</option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-6 col-xl-3">
            <label className="wm-form-label" htmlFor="r3-comm">Commission State</label>
            <select
              id="r3-comm"
              className="wm-select"
              value={commFilter}
              onChange={(e) => setFilter({ comm: e.target.value === "all" ? null : e.target.value })}
            >
              <option value="all">All (actual + projected)</option>
              <option value="yes">Commissioned only (Yes)</option>
              <option value="projected">Projected only (Awaiting solid)</option>
            </select>
          </div>

          {dateFilter === "custom" && (
            <>
              <div className="col-6 col-md-3">
                <label className="wm-form-label" htmlFor="r3-from">From (EAT)</label>
                <input
                  id="r3-from"
                  type="date"
                  className="wm-input"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div className="col-6 col-md-3">
                <label className="wm-form-label" htmlFor="r3-to">To (EAT)</label>
                <input
                  id="r3-to"
                  type="date"
                  className="wm-input"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
            </>
          )}
        </div>
      </section>

      {/* ══ S3 — RECRUITS TABLE ══ */}
      <section aria-labelledby="r3-table-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r3-table-heading" className="h6 fw-bold mb-0">
              S3 · Recruits Directory
            </h2>
            <span className="text-secondary small wm-tabular">
              Showing <strong>{filteredLeads.length}</strong> of {visiblePool.length} recruits · Click any name for the 5-tab drawer
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button
              type="button"
              className="wm-btn wm-btn-secondary wm-btn-sm"
              onClick={() => openModalFromTable("schedule-fu")}
            >
              <i className="bi bi-calendar-plus" />
              Schedule Follow-up
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary wm-btn-sm"
              onClick={() => openAddWizard(1)}
            >
              <i className="bi bi-person-plus-fill" />
              Add Recruit
            </button>
          </div>
        </div>

        {/* Bulk action bar when rows selected */}
        {selectedLeads.length > 0 && (
          <div className="wm-bulk-bar mb-3 wm-reveal">
            <div className="small fw-semibold wm-tabular">
              <i className="bi bi-check2-square me-1 text-warning" />
              {selectedLeads.length} recruit{selectedLeads.length === 1 ? "" : "s"} selected
            </div>
            <div className="d-flex gap-2 flex-wrap">
              <button
                type="button"
                className="wm-btn wm-btn-accent wm-btn-sm"
                onClick={() => openModalFromTable("bulk-nudge")}
              >
                <i className="bi bi-whatsapp" />
                Bulk Follow-up (SIM)
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-secondary wm-btn-sm"
                onClick={() => openModalFromTable("bulk-invite")}
              >
                <i className="bi bi-send" />
                Re-send Invites
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm text-white border-white border-opacity-25"
                onClick={() => {
                  setExportConfig((prev) => ({ ...prev, scope: "selected" }));
                  openModalFromTable("export");
                }}
              >
                <i className="bi bi-download" />
                Export Selected
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm text-white border-white border-opacity-25"
                onClick={() => setSelectedIds({})}
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {leadsQuery.isLoading ? (
          <div className="d-flex flex-column gap-2 py-2 placeholder-glow">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between gap-3">
                <span className="placeholder col-3" />
                <span className="placeholder col-2" />
                <span className="placeholder col-2" />
                <span className="placeholder col-1" />
              </div>
            ))}
          </div>
        ) : (
          <DataTable
            data={filteredLeads}
            columns={columns}
            hideSearch
            tableAriaLabel="Recruited users directory"
            getRowClassName={(row) => {
              if (row.id === recentAddedId) return "wm-row-in";
              if (flashRow && flashRow.id === row.id) {
                return flashRow.kind === "received" ? "wm-flash-received" : "wm-flash-approved";
              }
              return "";
            }}
            emptyNode={
              <EmptyState
                icon="bi-funnel"
                title="No recruits match your active filters"
                description="Try clearing one or more filters, or register a new candidate using the 4-step Add Recruit Wizard."
                actionLabel={hasActiveFilters ? "Clear all filters" : "Add first recruit"}
                onAction={() => (hasActiveFilters ? clearAllFilters() : openAddWizard(1))}
              />
            }
          />
        )}
      </section>

      {/* ══ S4 — ADD RECRUIT WIZARD (Quick-Launch Strip & 4-Step Preview) ══ */}
      <section aria-labelledby="r3-add-heading" className="wm-add-strip mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-xl-8">
            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
              <h2 id="r3-add-heading" className="h6 fw-bold mb-0">
                S4 · Add Recruit Wizard
              </h2>
              <SimulatedBadge label="4 Steps · Zod Validated" />
            </div>
            <p className="text-secondary small mb-3">
              Keep intake under 60 seconds. Submitting creates a <code>WM-LEAD</code> in <strong>new</strong> status and queues a tracked signup link stamped with <code>{draft.referralCode}</code>.
            </p>
            <div className="row g-2 small">
              {[
                { n: 1, title: "Brief Details", sub: "Name, +254, county" },
                { n: 2, title: "Sector & Region", sub: "Role & contract type" },
                { n: 3, title: "Consent & Invite", sub: "DPA 2019 + EN/SW" },
                { n: 4, title: "Review & Send", sub: "QR + invite link" },
              ].map((s) => (
                <div key={s.n} className="col-6 col-md-3">
                  <div className="d-flex align-items-center gap-2">
                    <span className="wm-add-step-dot">{s.n}</span>
                    <div className="min-w-0">
                      <div className="fw-semibold text-truncate">{s.title}</div>
                      <div className="text-secondary text-truncate" style={{ fontSize: "0.7rem" }}>
                        {s.sub}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="col-12 col-xl-4 text-xl-end">
            <div className="d-flex gap-2 justify-content-xl-end flex-wrap">
              <button type="button" className="wm-btn wm-btn-primary" onClick={() => openAddWizard(1)}>
                <i className="bi bi-person-plus-fill" />
                Launch Add Wizard
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-secondary"
                onClick={() => openModalFromTable("invite", { lead: allLeads[0]?.id ?? "" })}
                disabled={allLeads.length === 0}
              >
                <i className="bi bi-qr-code" />
                Share Code
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══ S6 — FOLLOW-UPS (Scheduled calls/messages to inactive/pending recruits) ══ */}
      <section aria-labelledby="r3-fu-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r3-fu-heading" className="h6 fw-bold mb-0">
              S6 · Scheduled Follow-Ups &amp; Reminders
            </h2>
            <span className="text-secondary small">
              Calls and messages targeting inactive, new, and pending recruits before they drop off (EAT)
            </span>
          </div>
          <button
            type="button"
            className="wm-btn wm-btn-secondary wm-btn-sm"
            onClick={() => openModalFromTable("schedule-fu")}
          >
            <i className="bi bi-calendar-plus" />
            Schedule Follow-up
          </button>
        </div>

        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div className="wm-mini-tabs" role="tablist" aria-label="Follow-up status buckets">
            {([
              { id: "all", label: `Open (${fuCounts.overdue + fuCounts.today + fuCounts.upcoming})` },
              { id: "overdue", label: `Overdue (${fuCounts.overdue})` },
              { id: "today", label: `Today (${fuCounts.today})` },
              { id: "upcoming", label: `Upcoming (${fuCounts.upcoming})` },
              { id: "completed", label: `Completed (${fuCounts.completed})` },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={fuTab === t.id}
                className={`wm-mini-tab ${fuTab === t.id ? "is-active" : ""}`}
                onClick={() => setFuTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="form-check form-switch mb-0">
            <input
              id="r3-fu-prio"
              type="checkbox"
              className="form-check-input"
              checked={fuPriorityOnly}
              onChange={(e) => setFuPriorityOnly(e.target.checked)}
            />
            <label className="form-check-label small fw-medium text-secondary" htmlFor="r3-fu-prio">
              Inactive / New / Pending priority only
            </label>
          </div>
        </div>

        {followUpsQuery.isLoading ? (
          <div className="row g-3 placeholder-glow">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="col-12 col-md-6 col-xl-4">
                <div className="wm-card-muted p-4 rounded-3" />
              </div>
            ))}
          </div>
        ) : filteredFollowUps.length === 0 ? (
          <EmptyState
            icon="bi-check2-circle"
            title="No follow-ups in this bucket"
            description="Toggle off the priority filter to view active/solid reminders, or schedule a new follow-up."
            actionLabel="Schedule Follow-up"
            onAction={() => openModalFromTable("schedule-fu")}
          />
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
            {(showAllFu ? filteredFollowUps : filteredFollowUps.slice(0, 6)).map((task) => {
              const linked = leadMap.get(task.leadId);
              const toneClass =
                task.status === "completed"
                  ? "wm-fu-card--done"
                  : task.status === "overdue"
                  ? "wm-fu-card--overdue"
                  : task.status === "today"
                  ? "wm-fu-card--today"
                  : "wm-fu-card--upcoming";
              const isBusy = busyFuId === task.id;
              return (
                <div key={task.id} className="col">
                  <div className={`wm-fu-card ${toneClass}`}>
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <div className="min-w-0">
                        <button
                          type="button"
                          className="wm-lead-name-btn small text-truncate d-block"
                          style={{ maxWidth: 200 }}
                          onClick={() => openLeadDrawer(task.leadId)}
                        >
                          {task.leadName}
                        </button>
                        <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                          {task.leadId} · {maskPhone(task.phone)}
                        </div>
                      </div>
                      {linked && <LeadStatusChip status={linked.status} />}
                    </div>

                    <p className="text-secondary small mb-1 flex-grow-1">{task.note}</p>

                    <div className="d-flex justify-content-between align-items-center small text-secondary wm-tabular">
                      <span>
                        <i
                          className={`bi ${
                            task.channel === "whatsapp"
                              ? "bi-whatsapp text-success"
                              : task.channel === "sms"
                              ? "bi-chat-dots text-primary"
                              : "bi-telephone"
                          } me-1`}
                        />
                        {fmtDate(task.dueAt, true)}
                      </span>
                      <span
                        className="badge rounded-pill text-uppercase"
                        style={{
                          fontSize: "0.62rem",
                          background:
                            task.status === "overdue"
                              ? "var(--brand-danger-soft)"
                              : task.status === "completed"
                              ? "var(--brand-success-soft)"
                              : "var(--surface-2)",
                          color:
                            task.status === "overdue"
                              ? "var(--brand-danger)"
                              : task.status === "completed"
                              ? "var(--brand-success)"
                              : "var(--text-secondary)",
                        }}
                      >
                        {task.status}
                      </span>
                    </div>

                    {task.status !== "completed" && (
                      <div className="d-flex gap-1 flex-wrap pt-2 border-top">
                        <button
                          type="button"
                          className="wm-btn wm-btn-primary wm-btn-sm flex-grow-1"
                          disabled={isBusy}
                          onClick={() => handleQuickSendFollowUp(task)}
                        >
                          {isBusy && <span className="spinner-border spinner-border-sm" />}
                          Send (SIM)
                        </button>
                        <button
                          type="button"
                          className="wm-btn wm-btn-secondary wm-btn-sm"
                          disabled={isBusy}
                          onClick={() => openModalFromTable("reschedule", { fu: task.id })}
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          className="wm-btn wm-btn-ghost wm-btn-sm"
                          disabled={isBusy}
                          onClick={() => handleMarkFollowUpDone(task)}
                          title="Mark completed"
                        >
                          <i className="bi bi-check-lg" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {filteredFollowUps.length > 6 && (
          <div className="mt-3 text-end">
            <button
              type="button"
              className="wm-btn wm-btn-ghost wm-btn-sm"
              onClick={() => setShowAllFu((v) => !v)}
            >
              {showAllFu ? "Show fewer" : `Show all ${filteredFollowUps.length} follow-ups`}
            </button>
          </div>
        )}
      </section>

      {/* ══ S7 — STATUS LEGEND ══ */}
      <section aria-labelledby="r3-legend-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r3-legend-heading" className="h6 fw-bold mb-0">
              S7 · Recruit Status Legend &amp; Progression
            </h2>
            <span className="text-secondary small">
              What each status means, who advances it, and how commission ties to <strong>solid</strong>
            </span>
          </div>
          <button
            type="button"
            className="wm-btn wm-btn-secondary wm-btn-sm"
            onClick={() => openAuxDrawer("funnel")}
          >
            <i className="bi bi-bar-chart-steps" />
            Inspect Funnel
          </button>
        </div>

        {/* Progression strip */}
        <div className="wm-card-muted p-3 rounded-3 mb-3 d-flex align-items-center gap-2 flex-wrap">
          {ALL_STATUSES.map((st, idx) => (
            <span key={st} className="d-inline-flex align-items-center gap-2">
              <LeadStatusChip status={st} />
              {idx < ALL_STATUSES.length - 1 && <i className="bi bi-arrow-right wm-flow-arrow" aria-hidden="true" />}
            </span>
          ))}
        </div>

        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
          {STATUS_LEGEND_META.map((item) => {
            const color = leadStateColorVar(item.status);
            const cnt = counts.byStatus[item.status];
            return (
              <div key={item.status} className="col">
                <div className="wm-legend-card" style={{ borderTopColor: color }}>
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <LeadStatusChip status={item.status} />
                    <span className="wm-tabular fw-bold small text-secondary">{cnt} in stage</span>
                  </div>
                  <p className="text-secondary small mb-1 flex-grow-1">{item.meaning}</p>
                  <div className="small d-flex flex-column gap-1 text-secondary" style={{ fontSize: "0.75rem" }}>
                    <div><strong>Advanced by:</strong> {item.advancedBy}</div>
                    <div><strong>Commission:</strong> {item.commissionState}</div>
                  </div>
                  <button
                    type="button"
                    className="wm-btn wm-btn-ghost wm-btn-sm align-self-start mt-1"
                    onClick={() => {
                      setFilter({ status: item.status });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Filter {item.status} ({cnt}) →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ══ S8 — EXPORT + AUDIT ══ */}
      <section aria-labelledby="r3-export-heading" className="row g-3">
        <div className="col-12 col-xl-5">
          <div className="wm-card p-3 p-md-4 h-100 d-flex flex-column">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
              <h2 id="r3-export-heading" className="h6 fw-bold mb-0">
                S8 · Export Recruits
              </h2>
              <SimulatedBadge label="DPA 2019 Audited" />
            </div>
            <p className="text-secondary small mb-3">
              Generate a KES-denominated list for offline county briefings. Every export requires a reason and records an HMAC audit row.
            </p>

            <div className="row g-2 mb-3">
              <div className="col-6">
                <label className="wm-form-label" htmlFor="r3-exp-fmt">Format</label>
                <select
                  id="r3-exp-fmt"
                  className="wm-select"
                  value={exportConfig.format}
                  onChange={(e) =>
                    setExportConfig((p) => ({ ...p, format: e.target.value as "CSV" | "XLSX" | "PDF" }))
                  }
                >
                  <option value="CSV">CSV (with preview)</option>
                  <option value="XLSX">Excel (.xlsx · SIM)</option>
                  <option value="PDF">PDF Summary (SIM)</option>
                </select>
              </div>
              <div className="col-6">
                <label className="wm-form-label" htmlFor="r3-exp-scope">Scope</label>
                <select
                  id="r3-exp-scope"
                  className="wm-select"
                  value={exportConfig.scope}
                  onChange={(e) =>
                    setExportConfig((p) => ({ ...p, scope: e.target.value as "filtered" | "all" | "selected" }))
                  }
                >
                  <option value="filtered">Filtered ({filteredLeads.length})</option>
                  <option value="all">All active ({counts.total})</option>
                  <option value="selected" disabled={selectedLeads.length === 0}>
                    Selected ({selectedLeads.length})
                  </option>
                </select>
              </div>
            </div>

            <div className="d-flex flex-column gap-2 mb-3 small">
              <div className="form-check form-switch">
                <input
                  id="r3-exp-mask"
                  type="checkbox"
                  className="form-check-input"
                  checked={exportConfig.maskPhones}
                  onChange={(e) => setExportConfig((p) => ({ ...p, maskPhones: e.target.checked }))}
                />
                <label className="form-check-label fw-medium" htmlFor="r3-exp-mask">
                  Mask phone numbers (+254712•••601) — recommended
                </label>
              </div>
              <div className="form-check form-switch">
                <input
                  id="r3-exp-audit"
                  type="checkbox"
                  className="form-check-input"
                  checked={exportConfig.includeAudit}
                  onChange={(e) => setExportConfig((p) => ({ ...p, includeAudit: e.target.checked }))}
                />
                <label className="form-check-label fw-medium" htmlFor="r3-exp-audit">
                  Include status trail &amp; audit reference column
                </label>
              </div>
            </div>

            <div className="d-flex gap-2 flex-wrap mt-auto">
              <button
                type="button"
                className="wm-btn wm-btn-navy flex-grow-1"
                onClick={() => openModalFromTable("export")}
              >
                <i className="bi bi-file-earmark-arrow-down" />
                Export {exportConfig.format} (SIM)
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                onClick={() => {
                  recruiterService.resetRecruitsDemo();
                  setSelectedIds({});
                  setRevealedPhones({});
                  queryClient.invalidateQueries({ queryKey: ["r3-recruits"] });
                  queryClient.invalidateQueries({ queryKey: ["r3-followups"] });
                  queryClient.invalidateQueries({ queryKey: ["r3-audit"] });
                  pushToast("info", "Demo recruits restored", "Reset to the 14 seeded Kenyan records.");
                }}
              >
                Reset demo data
              </button>
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-7">
          <div className="wm-card p-3 p-md-4 h-100 d-flex flex-column">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <h3 className="h6 fw-bold mb-0">Recent Recruits Audit Log</h3>
                <span className="text-secondary small wm-tabular">
                  {auditEntries.length} EAT-timestamped events · HMAC-chained (SIMULATED)
                </span>
              </div>
              <div className="d-flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm"
                  onClick={() => openAuxDrawer("audit")}
                >
                  Open full drawer ({auditEntries.length})
                </button>
                <button
                  type="button"
                  className="wm-btn wm-btn-ghost wm-btn-sm"
                  onClick={() => onNavigate("/recruiter/logs")}
                >
                  R-6 Logs →
                </button>
              </div>
            </div>

            {auditQuery.isLoading ? (
              <div className="d-flex flex-column gap-2 placeholder-glow">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="wm-card-muted p-3 rounded-3" />
                ))}
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {auditEntries.slice(0, 6).map((a: RecruitAuditEntry) => (
                  <div
                    key={a.id}
                    className="wm-card-muted px-3 py-2 rounded-3 d-flex justify-content-between align-items-start gap-2 flex-wrap small"
                  >
                    <div className="min-w-0">
                      <div className="fw-semibold">
                        {a.action}
                        {a.leadId && (
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 ms-2 text-decoration-none wm-tabular"
                            onClick={() => openLeadDrawer(a.leadId!)}
                          >
                            {a.leadId}
                          </button>
                        )}
                      </div>
                      <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                        {a.actor}
                        {a.leadName ? ` · ${a.leadName}` : ""}
                        {a.before && a.after ? ` · ${a.before} → ${a.after}` : ""}
                      </div>
                    </div>
                    <span className="text-secondary wm-tabular flex-shrink-0" style={{ fontSize: "0.7rem" }}>
                      {fmtDate(a.at, true)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ══ S4 Modal: 4-Step Add Recruit Wizard (?add=1) ══ */}
      <AddRecruitWizardModal
        open={addOpen}
        onClose={closeAddWizard}
        stepParam={urlParams.step}
        onStepChange={(s) => setUrlParams({ step: String(s) }, true)}
        recruiterId={draft.recruiterId ?? "WM-RCT-0412"}
        referralCode={draft.referralCode}
        defaultCounty={draft.homeCounty}
        onCreated={prependLead}
        onOpenLead={(id) => openLeadDrawer(id, "profile")}
      />

      {/* ══ S5 Drawer: 5-Tab Recruit Detail Drawer (?lead=WM-LEAD-0007) ══ */}
      <RecruitDetailDrawer
        open={detailDrawerOpen}
        lead={drawerLead}
        activeTab={urlParams.tab ?? "profile"}
        onTabChange={(t) => setUrlParams({ tab: t }, true)}
        onClose={closeLeadDrawer}
        commissions={commissions}
        auditEntries={auditEntries}
        commissionModel={draft.commissionModel}
        referralCode={draft.referralCode}
        onOpenModal={openModalFromDrawer}
        onLeadUpdated={syncLead}
        onAuditChanged={refreshAudit}
        onNavigate={onNavigate}
      />

      {/* ══ Aux Drawers: Funnel & Full Audit ══ */}
      <RecruitsAuxDrawers
        activeDrawer={activeDrawer}
        onClose={closeAuxDrawer}
        leads={allLeads}
        auditEntries={auditEntries}
        commissionModel={draft.commissionModel}
        onFilterStatus={(st) => setFilter({ status: st })}
        onOpenLead={(id) => openLeadDrawer(id, "profile")}
      />

      {/* ══ Modals: Edit, Invite, Follow-up, Schedule, Reschedule, Advance, Archive, Bulk Nudge, Bulk Invite, Export, Import Guide ══ */}
      <RecruitsModals
        activeModal={activeModal}
        targetLead={targetLead}
        targetFollowUp={targetFollowUp}
        allLeads={allLeads}
        selectedLeads={selectedLeads}
        filteredLeads={filteredLeads}
        exportConfig={exportConfig}
        referralCode={draft.referralCode}
        onClose={closeModal}
        onLeadUpdated={syncLead}
        onStatusAdvanced={(updated, nextStatus) => {
          syncLead(updated);
          setFlashRow({ id: updated.id, kind: nextStatus === "solid" ? "received" : "approved" });
          window.setTimeout(() => setFlashRow(null), 1500);
        }}
        onFollowUpsChanged={refreshFollowUps}
        onAuditChanged={refreshAudit}
        onClearSelection={() => {
          setSelectedIds({});
          queryClient.invalidateQueries({ queryKey: ["r3-recruits"] });
        }}
      />
    </div>
  );
}
