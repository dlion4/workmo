// src/pages/recruiter/ReferralsPage.tsx — Page R-5: Referrals (/recruiter/referrals)
// Implements all 8 blueprint sections from workmoMO.md §9 + 16 deep-linkable overlays.
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { REFERRAL_RULES_FAQ } from "../../data/mockRecruiter";
import {
  buildInviteUrl,
  fmtDate,
  kes,
  memberInitials,
  relativeTime,
} from "../../data/format";
import { recruiterService } from "../../services/recruiterService";
import { useToast } from "../../hooks/useToast";
import type {
  OnboardingDraft,
  RecruiterRoute,
  ReferralAuditEntry,
  ReferralEntry,
  ReferralLedgerEntry,
  ReferralPayoutSweep,
} from "../../types/workmo";
import {
  EmptyState,
  MoneyBadge,
  RegionBadge,
  SimulatedBadge,
} from "../../components/shared/ChipsAndBadges";
import { ActionsMenu, DataTable } from "../../components/shared/DataTable";
import { CountUpKes } from "../../components/shared/CountUpKes";
import { StatusBarRow } from "../../components/shared/Charts";
import { ReferSomeoneWizardModal } from "./referrals/ReferSomeoneWizardModal";
import { ReferralsDrawers } from "./referrals/ReferralsDrawers";
import { ReferralsModals } from "./referrals/ReferralsModals";

export function ReferralsPage({
  draft,
  urlParams,
  setUrlParams,
  onNavigate,
  onUpdateDraft,
}: {
  draft: OnboardingDraft;
  urlParams: Record<string, string>;
  setUrlParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
  onNavigate: (route: RecruiterRoute) => void;
  onUpdateDraft: (patch: Partial<OnboardingDraft>) => void;
}) {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  /* ── Queries (300–520ms fake latency) ── */
  const referralsQuery = useQuery({
    queryKey: ["r5-referrals"],
    queryFn: () => recruiterService.listReferrals(),
  });
  const ledgerQuery = useQuery({
    queryKey: ["r5-ref-ledger"],
    queryFn: () => recruiterService.listReferralLedger(),
  });
  const sweepsQuery = useQuery({
    queryKey: ["r5-ref-sweeps"],
    queryFn: () => recruiterService.listReferralSweeps(),
  });
  const auditQuery = useQuery({
    queryKey: ["r5-ref-audit"],
    queryFn: () => recruiterService.listReferralAudit(),
  });

  const referrals: ReferralEntry[] = referralsQuery.data ?? [];
  const ledger: ReferralLedgerEntry[] = ledgerQuery.data ?? [];
  const sweeps: ReferralPayoutSweep[] = sweepsQuery.data ?? [];
  const auditEntries: ReferralAuditEntry[] = auditQuery.data ?? [];

  /* ── Local state ── */
  const [statusFilter, setStatusFilter] = useState<"all" | ReferralEntry["status"]>("all");
  const [ledgerRefFilter, setLedgerRefFilter] = useState("all");
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState<"all" | ReferralLedgerEntry["status"]>("all");
  const [chainSelectedId, setChainSelectedId] = useState<string>("WM-REF-0002");
  const [chainView, setChainView] = useState<"tree" | "county" | "top">("tree");
  const [openRuleId, setOpenRuleId] = useState<string>(REFERRAL_RULES_FAQ[0].id);
  const [recentRefId, setRecentRefId] = useState<string | null>(null);
  const [flashCreditId, setFlashCreditId] = useState<string | null>(null);

  /* ── Deep-link params ── */
  const referOpen = urlParams.refer === "1";
  const activeModal = urlParams.modal ?? "";
  const activeDrawer = urlParams.drawer ?? "";
  const refParam = urlParams.ref ?? "";
  const targetParam = urlParams.target ?? "";

  const selectedReferral = useMemo(
    () => (refParam && !referOpen && !activeModal ? referrals.find((r) => r.id === refParam) ?? null : null),
    [refParam, referOpen, activeModal, referrals]
  );
  const targetReferral = useMemo(
    () => referrals.find((r) => r.id === (targetParam || refParam)) ?? null,
    [referrals, targetParam, refParam]
  );

  const openReferWizard = (step = 1) =>
    setUrlParams({ refer: "1", step: String(step), modal: null, drawer: null, ref: null });
  const closeReferWizard = () => setUrlParams({ refer: null, step: null });
  const openModal = (modal: string, extra: Record<string, string> = {}) =>
    setUrlParams({ modal, target: extra.target ?? null, refer: null, drawer: null });
  const closeModal = () => setUrlParams({ modal: null, target: null });
  const openDrawer = (drawer: "audit" | "clients" | "chain-expand") =>
    setUrlParams({ drawer, modal: null, refer: null, ref: null });
  const closeDrawer = () => setUrlParams({ drawer: null });
  const openRefDrawer = (id: string, tab = "overview") =>
    setUrlParams({ ref: id, tab, modal: null, drawer: null, refer: null });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["r5-referrals"] });
    queryClient.invalidateQueries({ queryKey: ["r5-ref-ledger"] });
    queryClient.invalidateQueries({ queryKey: ["r5-ref-sweeps"] });
    queryClient.invalidateQueries({ queryKey: ["r5-ref-audit"] });
    queryClient.invalidateQueries({ queryKey: ["cc-referrals"] });
    queryClient.invalidateQueries({ queryKey: ["r4-wallet-summary"] });
    queryClient.invalidateQueries({ queryKey: ["r4-ledger"] });
  };

  /* ── Metrics ── */
  const metrics = useMemo(() => {
    const total = referrals.length;
    const active = referrals.filter((r) => r.status === "active").length;
    const onboarding = referrals.filter((r) => r.status === "onboarding").length;
    const flagged = referrals.filter((r) => r.status === "flagged").length;
    const activeClientsBrought = referrals.reduce((s, r) => s + r.activeClientsBrought, 0);
    const totalEarnedKes = referrals.reduce((s, r) => s + r.earningsKes, 0);
    const pendingLedgerCount = ledger.filter((e) => e.status === "pending").length;
    const sweptTotalKes = sweeps.reduce((s, sw) => s + sw.amountKes, 0);
    return { total, active, onboarding, flagged, activeClientsBrought, totalEarnedKes, pendingLedgerCount, sweptTotalKes };
  }, [referrals, ledger, sweeps]);

  const filteredReferrals = useMemo(
    () => referrals.filter((r) => statusFilter === "all" || r.status === statusFilter),
    [referrals, statusFilter]
  );

  const filteredLedger = useMemo(
    () =>
      ledger.filter((e) => {
        if (ledgerRefFilter !== "all" && e.referredById !== ledgerRefFilter) return false;
        if (ledgerStatusFilter !== "all" && e.status !== ledgerStatusFilter) return false;
        return true;
      }),
    [ledger, ledgerRefFilter, ledgerStatusFilter]
  );

  const activeChainRecruiter =
    referrals.find((r) => r.id === chainSelectedId) ?? referrals[0] ?? null;
  const chainClients = useMemo(
    () => (activeChainRecruiter ? ledger.filter((l) => l.referredById === activeChainRecruiter.id) : []),
    [ledger, activeChainRecruiter]
  );

  const countyStats = useMemo(() => {
    const map = new Map<string, { county: string; refs: number; clients: number; kes: number }>();
    for (const r of referrals) {
      const cur = map.get(r.county) ?? { county: r.county, refs: 0, clients: 0, kes: 0 };
      cur.refs += 1;
      cur.clients += r.activeClientsBrought;
      cur.kes += r.earningsKes;
      map.set(r.county, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.kes - a.kes || b.refs - a.refs);
  }, [referrals]);

  const inviteUrl = buildInviteUrl(draft.referralCode);

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    pushToast("success", `${label} copied`, val);
  };

  /* ── S4 Table Columns ── */
  const referralColumns = useMemo<
    (ColumnDef<ReferralEntry, unknown> & { meta?: { label?: string; numeric?: boolean } })[]
  >(
    () => [
      {
        accessorKey: "referredName",
        header: "Recruiter",
        meta: { label: "Recruiter" },
        cell: ({ row }) => {
          const r = row.original;
          return (
            <div className="d-flex align-items-center gap-2 justify-content-end justify-content-md-start">
              <span className="wm-ref-avatar d-none d-sm-inline-flex">{memberInitials(r.referredName)}</span>
              <div className="min-w-0 text-end text-md-start">
                <button
                  type="button"
                  className="wm-name-btn text-truncate d-block"
                  style={{ maxWidth: 195 }}
                  onClick={() => openRefDrawer(r.id)}
                >
                  {r.referredName}
                </button>
                <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                  {r.id} · {r.county}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { label: "Status" },
        cell: ({ row }) => {
          const st = row.original.status;
          return (
            <span className={`wm-rstat wm-rstat--${st} text-capitalize`}>
              <i
                className={`bi ${
                  st === "active"
                    ? "bi-check-circle-fill"
                    : st === "onboarding"
                    ? "bi-hourglass-split"
                    : st === "flagged"
                    ? "bi-shield-exclamation"
                    : "bi-pause-circle"
                }`}
              />
              {st}
            </span>
          );
        },
      },
      {
        accessorKey: "targetRegion",
        header: "Focus",
        meta: { label: "Focus" },
        cell: ({ row }) =>
          row.original.targetRegion ? <RegionBadge region={row.original.targetRegion} /> : <span className="text-secondary small">—</span>,
      },
      {
        accessorKey: "recruitsBrought",
        header: "Recruits Brought",
        meta: { label: "Recruits", numeric: true },
        cell: ({ row }) => (
          <span className="wm-tabular fw-semibold">
            {row.original.recruitsBrought ?? row.original.activeClientsBrought}
          </span>
        ),
      },
      {
        accessorKey: "activeClientsBrought",
        header: "Active Clients",
        meta: { label: "Active", numeric: true },
        cell: ({ row }) => (
          <span className="wm-tabular fw-bold text-primary">
            {row.original.activeClientsBrought}
          </span>
        ),
      },
      {
        accessorKey: "creditEvents",
        header: "50 KES Credits",
        meta: { label: "Credits", numeric: true },
        cell: ({ row }) => (
          <span className="wm-tabular">{row.original.creditEvents ?? row.original.activeClientsBrought}</span>
        ),
      },
      {
        accessorKey: "earningsKes",
        header: "Total Earned",
        meta: { label: "Earned", numeric: true },
        cell: ({ row }) => (
          <MoneyBadge amount={row.original.earningsKes} tone={row.original.earningsKes > 0 ? "positive" : "neutral"} />
        ),
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        meta: { label: "Actions" },
        cell: ({ row }) => {
          const r = row.original;
          return (
            <div className="d-inline-flex align-items-center gap-1">
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                onClick={() => openRefDrawer(r.id, "overview")}
              >
                <i className="bi bi-eye" />
                <span className="d-none d-lg-inline">View</span>
              </button>
              <ActionsMenu
                ariaLabel={`Actions for ${r.referredName}`}
                items={[
                  {
                    label: "View detail drawer",
                    icon: "bi-window-sidebar",
                    tone: "primary",
                    onClick: () => openRefDrawer(r.id, "overview"),
                  },
                  {
                    label: "Inspect clients brought",
                    icon: "bi-people",
                    onClick: () => openRefDrawer(r.id, "clients"),
                  },
                  {
                    label: "Nudge via WhatsApp / SMS",
                    icon: "bi-whatsapp",
                    note: "SIMULATED · Requires reason",
                    onClick: () => openModal("nudge", { target: r.id }),
                  },
                  {
                    label: "Simulate active client (+KES 50)",
                    icon: "bi-plus-circle",
                    note: "SIMULATED · Syncs R-4 Wallet",
                    onClick: () => openModal("simulate-client", { target: r.id }),
                  },
                  {
                    label: "Flag for fraud review",
                    icon: "bi-flag",
                    tone: "danger",
                    note: "Clawback escalation (AD-12)",
                    onClick: () => openModal("flag-fraud", { target: r.id }),
                  },
                ]}
              />
            </div>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  /* ── S5 Ledger Columns ── */
  const ledgerColumns = useMemo<
    (ColumnDef<ReferralLedgerEntry, unknown> & { meta?: { label?: string; numeric?: boolean } })[]
  >(
    () => [
      {
        accessorKey: "date",
        header: "Date (EAT)",
        meta: { label: "Date" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="small wm-tabular fw-medium">{fmtDate(row.original.date)}</div>
            <div className="text-secondary" style={{ fontSize: "0.7rem" }}>{row.original.cycleLabel}</div>
          </div>
        ),
      },
      {
        accessorKey: "clientName",
        header: "Active Client",
        meta: { label: "Client" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="fw-semibold small">{row.original.clientName}</div>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
              {row.original.clientId} · {row.original.clientRegion.toUpperCase()}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "referredByName",
        header: "Referred By",
        meta: { label: "Referred By" },
        cell: ({ row }) => (
          <button
            type="button"
            className="btn btn-link p-0 small fw-semibold text-decoration-none text-start"
            onClick={() => openRefDrawer(row.original.referredById)}
          >
            {row.original.referredByName}
          </button>
        ),
      },
      {
        accessorKey: "amountKes",
        header: "Amount",
        meta: { label: "Amount", numeric: true },
        cell: ({ row }) => (
          <MoneyBadge
            amount={row.original.amountKes}
            tone={
              row.original.status === "credited"
                ? "positive"
                : row.original.status === "reversed-fraud"
                ? "danger"
                : "projected"
            }
          />
        ),
      },
      {
        accessorKey: "ref",
        header: "Reference",
        meta: { label: "Ref" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <code className="small">{row.original.ref}</code>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.68rem" }}>
              {row.original.ledgerRef}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { label: "Status" },
        cell: ({ row }) => {
          const st = row.original.status;
          return (
            <span
              className={`wm-rstat ${
                st === "credited"
                  ? "wm-rstat--active"
                  : st === "reversed-fraud"
                  ? "wm-rstat--flagged"
                  : "wm-rstat--pending"
              }`}
            >
              {st === "credited" ? "Credited" : st === "reversed-fraud" ? "Reversed (Fraud)" : "Pending"}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { label: "Actions" },
        cell: ({ row }) => (
          <ActionsMenu
            ariaLabel={`Ledger actions for ${row.original.id}`}
            items={[
              {
                label: "Open referrer drawer",
                icon: "bi-window-sidebar",
                tone: "primary",
                onClick: () => openRefDrawer(row.original.referredById, "ledger"),
              },
              {
                label: "Copy reference",
                icon: "bi-clipboard",
                onClick: () => copyText(row.original.ref, "Credit reference"),
              },
              {
                label: "Open R-4 Wallet",
                icon: "bi-wallet2",
                onClick: () => onNavigate("/recruiter/wallet"),
              },
            ]}
          />
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <div className="page-recr-referrals">
      {/* ══ S1 — HEADER + REFERRAL CODE ══ */}
      <section aria-labelledby="r5-hero-heading" className="wm-ref-hero mb-4">
        <div className="row g-4 align-items-center">
          <div className="col-12 col-xl-6">
            <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span className="wm-ref-hero__pill">
                <i className="bi bi-share-fill" />
                R-5 · Referrals Network
              </span>
              <SimulatedBadge label="KES 50 / Active Client" />
            </div>
            <h1 id="r5-hero-heading" className="h3 fw-bold text-white mb-1">
              Build Your Recruiter Team &amp; Earn Recurring KES 50
            </h1>
            <p className="text-white-50 small mb-3" style={{ maxWidth: 560 }}>
              Invite trusted Kenyans to join WORKMO as ground recruiters. You earn{" "}
              <strong className="text-white">{kes(50)}</strong> for every active client brought by someone you refer — recurring every month while the client stays active.
            </p>
            <div className="d-flex gap-2 flex-wrap">
              <button type="button" className="wm-btn wm-btn-accent" onClick={() => openReferWizard(1)}>
                <i className="bi bi-person-plus-fill" />
                Refer Someone
              </button>
              <button type="button" className="wm-btn wm-btn-secondary" onClick={() => openModal("calculator")}>
                <i className="bi bi-calculator" />
                Income Estimator
              </button>
              <button type="button" className="wm-btn wm-btn-ghost text-white border-white border-opacity-25" onClick={() => openModal("rules")}>
                <i className="bi bi-shield-check" />
                Rules &amp; Fraud Policy
              </button>
            </div>
          </div>

          <div className="col-12 col-xl-6">
            <div className="wm-code-panel">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1">
                <span className="text-white-50 text-uppercase fw-bold" style={{ fontSize: "0.68rem", letterSpacing: "0.06em" }}>
                  Your Official Referral Code
                </span>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none text-white-50"
                  style={{ fontSize: "0.72rem" }}
                  onClick={() => openModal("regenerate")}
                >
                  <i className="bi bi-arrow-clockwise me-1" />
                  Rotate code
                </button>
              </div>
              <div className="wm-code-value">{draft.referralCode}</div>
              <div className="wm-link-preview mt-1 mb-3">{inviteUrl}</div>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="wm-btn wm-btn-accent wm-btn-sm" onClick={() => copyText(draft.referralCode, "Referral code")}>
                  <i className="bi bi-clipboard-check" />
                  Copy Code
                </button>
                <button type="button" className="wm-btn wm-btn-success wm-btn-sm" onClick={() => openModal("share")}>
                  <i className="bi bi-whatsapp" />
                  Share WA / SMS (SIM)
                </button>
                <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("qr")}>
                  <i className="bi bi-qr-code" />
                  QR Poster
                </button>
                <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm text-white border-white border-opacity-25" onClick={() => copyText(inviteUrl, "Invite link")}>
                  <i className="bi bi-link-45deg" />
                  Copy Link
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Overlay Tools Bar */}
      <div className="d-flex align-items-center gap-2 flex-wrap mb-4">
        <button type="button" className="wm-tool-pill" onClick={() => openDrawer("clients")}>
          <i className="bi bi-people text-primary" />
          All Network Clients ({ledger.length})
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openDrawer("chain-expand")}>
          <i className="bi bi-diagram-3 text-success" />
          Chain Analytics
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openDrawer("audit")}>
          <i className="bi bi-journal-check text-secondary" />
          Audit Log ({auditEntries.length})
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openModal("sweep")}>
          <i className="bi bi-arrow-left-right text-warning" />
          Sweep → R-4 Wallet ({metrics.pendingLedgerCount} pending)
        </button>
        <button type="button" className="wm-tool-pill ms-auto" onClick={() => openModal("export")}>
          <i className="bi bi-download text-primary" />
          Export CSV
        </button>
      </div>

      {/* ══ S2 — KPI ROW (4 clickable tiles) ══ */}
      <section aria-labelledby="r5-kpi-heading" className="mb-4">
        <h2 id="r5-kpi-heading" className="visually-hidden">Referral KPIs</h2>
        {referralsQuery.isLoading ? (
          <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3 placeholder-glow">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="col"><div className="wm-ref-kpi"><span className="placeholder col-6" /><span className="placeholder col-4 mt-2" /></div></div>
            ))}
          </div>
        ) : (
          <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3">
            <div className="col">
              <button
                type="button"
                className={`wm-ref-kpi ${statusFilter === "all" ? "is-active" : ""}`}
                onClick={() => setStatusFilter("all")}
              >
                <div className="d-flex justify-content-between align-items-center">
                  <span className="wm-ref-kpi__label">Referred Recruiters</span>
                  <span className="wm-ref-kpi__icon" style={{ background: "var(--brand-primary-soft)", color: "var(--brand-primary)" }}>
                    <i className="bi bi-people-fill" />
                  </span>
                </div>
                <div className="wm-ref-kpi__value">{metrics.total}</div>
                <div className="wm-ref-kpi__sub">{metrics.onboarding} onboarding · {metrics.flagged} flagged</div>
              </button>
            </div>
            <div className="col">
              <button
                type="button"
                className={`wm-ref-kpi ${statusFilter === "active" ? "is-active" : ""}`}
                onClick={() => setStatusFilter(statusFilter === "active" ? "all" : "active")}
              >
                <div className="d-flex justify-content-between align-items-center">
                  <span className="wm-ref-kpi__label">Active Recruiters</span>
                  <span className="wm-ref-kpi__icon" style={{ background: "var(--brand-success-soft)", color: "var(--brand-success)" }}>
                    <i className="bi bi-patch-check-fill" />
                  </span>
                </div>
                <div className="wm-ref-kpi__value">{metrics.active}</div>
                <div className="wm-ref-kpi__sub">
                  {metrics.total > 0 ? Math.round((metrics.active / metrics.total) * 100) : 0}% activation rate
                </div>
              </button>
            </div>
            <div className="col">
              <button type="button" className="wm-ref-kpi" onClick={() => openDrawer("clients")}>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="wm-ref-kpi__label">Clients They Brought</span>
                  <span className="wm-ref-kpi__icon" style={{ background: "var(--brand-info-soft)", color: "var(--brand-info)" }}>
                    <i className="bi bi-diagram-3-fill" />
                  </span>
                </div>
                <div className="wm-ref-kpi__value">{metrics.activeClientsBrought}</div>
                <div className="wm-ref-kpi__sub">Active clients earning KES 50 each →</div>
              </button>
            </div>
            <div className="col">
              <button type="button" className="wm-ref-kpi" onClick={() => onNavigate("/recruiter/wallet")}>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="wm-ref-kpi__label">Referral Earnings</span>
                  <span className="wm-ref-kpi__icon" style={{ background: "var(--brand-accent-soft)", color: "var(--text-on-accent)" }}>
                    <i className="bi bi-cash-coin" />
                  </span>
                </div>
                <div className="wm-ref-kpi__value">
                  <CountUpKes value={metrics.totalEarnedKes} />
                </div>
                <div className="wm-ref-kpi__sub text-success fw-semibold">
                  {kes(metrics.sweptTotalKes)} swept to R-4 Wallet →
                </div>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ══ S3 — REFER SOMEONE WIZARD (Inline Strip) ══ */}
      <section aria-labelledby="r5-wizard-heading" className="wm-refer-strip mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-xl-8">
            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
              <h2 id="r5-wizard-heading" className="h6 fw-bold mb-0">
                S3 · Refer Someone Wizard
              </h2>
              <SimulatedBadge label="3 Steps · WhatsApp / SMS SIM" />
            </div>
            <p className="text-secondary small mb-3">
              Invite a friend, community leader, or polytechnic coordinator. Once they onboard and bring active clients, you earn {kes(50)} per active client automatically.
            </p>
            <div className="row g-2 small">
              {[
                { n: 1, title: "Recruiter Info", sub: "Name, +254, county & region" },
                { n: 2, title: "Channel & Pitch", sub: "EN/SW WhatsApp, SMS or link" },
                { n: 3, title: "Compliance & Send", sub: "Anti-fraud ACK + QR receipt" },
              ].map((s) => (
                <div key={s.n} className="col-12 col-sm-4">
                  <div className="d-flex align-items-center gap-2">
                    <span className="wm-step-dot">{s.n}</span>
                    <div className="min-w-0">
                      <div className="fw-semibold text-truncate">{s.title}</div>
                      <div className="text-secondary text-truncate" style={{ fontSize: "0.7rem" }}>{s.sub}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="col-12 col-xl-4 text-xl-end">
            <div className="d-flex gap-2 justify-content-xl-end flex-wrap">
              <button type="button" className="wm-btn wm-btn-accent" onClick={() => openReferWizard(1)}>
                <i className="bi bi-person-plus-fill" />
                Launch Refer Wizard
              </button>
              <button type="button" className="wm-btn wm-btn-secondary" onClick={() => openModal("share")}>
                <i className="bi bi-whatsapp" />
                Quick Share
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══ S4 — REFERRED RECRUITERS TABLE ══ */}
      <section aria-labelledby="r5-table-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r5-table-heading" className="h6 fw-bold mb-0">
              S4 · Referred Recruiters ({filteredReferrals.length})
            </h2>
            <span className="text-secondary small">
              Name · status · recruits brought · active clients · 50 KES credits · total earned · View
            </span>
          </div>
          <div className="wm-mini-tabs" role="tablist" aria-label="Filter referred recruiters">
            {(["all", "active", "onboarding", "inactive", "flagged"] as const).map((st) => (
              <button
                key={st}
                type="button"
                role="tab"
                aria-selected={statusFilter === st}
                className={`wm-mini-tab text-capitalize ${statusFilter === st ? "is-active" : ""}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {referralsQuery.isLoading ? (
          <div className="d-flex flex-column gap-2 placeholder-glow">
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="wm-card-muted p-3 rounded-3" />)}
          </div>
        ) : (
          <DataTable
            data={filteredReferrals}
            columns={referralColumns}
            searchPlaceholder="Search recruiter name, county, WM-REF…"
            filterKeys={["referredName", "id", "county", "status"]}
            tableAriaLabel="Referred recruiters table"
            getRowClassName={(row) => (row.id === recentRefId ? "wm-row-in" : "")}
            emptyNode={
              <EmptyState
                icon="bi-people"
                title="No referred recruiters in this status"
                description="Reset the filter or invite a new recruiter with the 3-step wizard."
                actionLabel="Reset filter"
                onAction={() => setStatusFilter("all")}
              />
            }
          />
        )}
      </section>

      {/* ══ S5 — REFERRAL EARNINGS LEDGER ══ */}
      <section aria-labelledby="r5-ledger-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r5-ledger-heading" className="h6 fw-bold mb-0">
              S5 · Referral Earnings Ledger ({filteredLedger.length})
            </h2>
            <span className="text-secondary small">
              KES 50 credit row per active client brought by a referred member (date · client · referred-by · amount · ref)
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <select
              className="wm-select py-1 px-2"
              style={{ width: "auto", fontSize: "0.8rem" }}
              aria-label="Filter ledger by referrer"
              value={ledgerRefFilter}
              onChange={(e) => setLedgerRefFilter(e.target.value)}
            >
              <option value="all">All referred recruiters</option>
              {referrals.map((r) => (
                <option key={r.id} value={r.id}>{r.referredName}</option>
              ))}
            </select>
            <select
              className="wm-select py-1 px-2"
              style={{ width: "auto", fontSize: "0.8rem" }}
              aria-label="Filter ledger by status"
              value={ledgerStatusFilter}
              onChange={(e) => setLedgerStatusFilter(e.target.value as typeof ledgerStatusFilter)}
            >
              <option value="all">All states</option>
              <option value="credited">Credited</option>
              <option value="pending">Pending</option>
              <option value="reversed-fraud">Reversed (Fraud)</option>
            </select>
          </div>
        </div>

        {ledgerQuery.isLoading ? (
          <div className="d-flex flex-column gap-2 placeholder-glow">
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="wm-card-muted p-3 rounded-3" />)}
          </div>
        ) : (
          <DataTable
            data={filteredLedger}
            columns={ledgerColumns}
            searchPlaceholder="Search client, referrer, credit ref…"
            filterKeys={["clientName", "clientId", "referredByName", "ref", "ledgerRef"]}
            tableAriaLabel="Referral 50 KES earnings ledger"
            getRowClassName={(row) => (row.id === flashCreditId ? "wm-flash-received" : "")}
            emptyNode={
              <EmptyState
                icon="bi-journal-text"
                title="No ledger entries match"
                description="Clear the referrer/status filters to see all KES 50 credits."
                actionLabel="Reset filters"
                onAction={() => {
                  setLedgerRefFilter("all");
                  setLedgerStatusFilter("all");
                }}
              />
            }
          />
        )}
      </section>

      {/* ══ S6 — REFERRAL CHAIN VISUALIZATION ══ */}
      <section aria-labelledby="r5-chain-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r5-chain-heading" className="h6 fw-bold mb-0">
              S6 · Referral Chain Visualization
            </h2>
            <span className="text-secondary small">
              You ({draft.recruiterId ?? "WM-RCT-0412"}) → Referred Recruiters → Their Active Clients
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap align-items-center">
            <div className="wm-mini-tabs">
              <button type="button" className={`wm-mini-tab ${chainView === "tree" ? "is-active" : ""}`} onClick={() => setChainView("tree")}>Tree</button>
              <button type="button" className={`wm-mini-tab ${chainView === "county" ? "is-active" : ""}`} onClick={() => setChainView("county")}>By County</button>
              <button type="button" className={`wm-mini-tab ${chainView === "top" ? "is-active" : ""}`} onClick={() => setChainView("top")}>Top Performers</button>
            </div>
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("chain-expand")}>
              Expand →
            </button>
          </div>
        </div>

        {chainView === "tree" && (
          <div className="wm-chain-wrap">
            {/* Tier 0: YOU */}
            <div className="wm-chain-root">
              <div className="text-white-50 text-uppercase fw-bold" style={{ fontSize: "0.66rem", letterSpacing: "0.08em" }}>
                Tier 0 · You
              </div>
              <div className="fw-bold mt-1">{draft.fullName || "Recruiter"}</div>
              <div className="small wm-tabular" style={{ color: "var(--brand-accent)" }}>
                {draft.referralCode} · {kes(metrics.totalEarnedKes)}
              </div>
            </div>
            <div className="wm-chain-trunk" aria-hidden="true" />

            {/* Tier 1: Referred Recruiters */}
            <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-2 mb-3">
              {referrals.slice(0, 6).map((r) => (
                <div key={r.id} className="col">
                  <button
                    type="button"
                    className={`wm-chain-node ${activeChainRecruiter?.id === r.id ? "is-selected" : ""}`}
                    onClick={() => setChainSelectedId(r.id)}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="small fw-bold wm-tabular text-secondary">{r.id.slice(-4)}</span>
                      <span className="badge rounded-pill text-bg-light wm-tabular">{r.activeClientsBrought}</span>
                    </div>
                    <div className="fw-semibold small text-truncate">{r.referredName.split(" ")[0]} {r.referredName.split(" ")[1]}</div>
                    <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                      {r.county.split(" ")[0]} · {kes(r.earningsKes)}
                    </div>
                  </button>
                </div>
              ))}
            </div>

            {/* Tier 2: Selected Recruiter's Clients */}
            {activeChainRecruiter && (
              <div className="wm-card p-3">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                  <div className="small fw-bold">
                    <i className="bi bi-arrow-return-right text-primary me-1" />
                    Tier 2 · Clients brought by {activeChainRecruiter.referredName} ({chainClients.length})
                  </div>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={() => openRefDrawer(activeChainRecruiter.id)}
                  >
                    Open recruiter drawer →
                  </button>
                </div>
                {chainClients.length === 0 ? (
                  <div className="text-secondary small">
                    No clients yet under {activeChainRecruiter.referredName}.{" "}
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none"
                      onClick={() => openModal("simulate-client", { target: activeChainRecruiter.id })}
                    >
                      Simulate +KES 50 client
                    </button>
                  </div>
                ) : (
                  <div className="row g-2">
                    {chainClients.map((c) => (
                      <div key={c.id} className="col-12 col-md-6 col-xl-4">
                        <div className="wm-chain-client-pill">
                          <div className="min-w-0">
                            <div className="fw-semibold small text-truncate">{c.clientName}</div>
                            <div className="text-secondary wm-tabular" style={{ fontSize: "0.68rem" }}>
                              {c.clientId} · {c.clientRegion.toUpperCase()}
                            </div>
                          </div>
                          <MoneyBadge amount={c.amountKes} tone={c.status === "credited" ? "positive" : "projected"} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {chainView === "county" && (
          <div className="d-flex flex-column gap-3">
            {countyStats.slice(0, 8).map((c) => (
              <StatusBarRow
                key={c.county}
                label={`${c.county} (${c.refs} recruiter${c.refs === 1 ? "" : "s"})`}
                count={c.clients}
                total={Math.max(1, metrics.activeClientsBrought)}
                amountKes={c.kes}
                color="var(--brand-primary)"
              />
            ))}
          </div>
        )}

        {chainView === "top" && (
          <div className="row g-2">
            {[...referrals]
              .sort((a, b) => b.earningsKes - a.earningsKes)
              .slice(0, 6)
              .map((r, idx) => (
                <div key={r.id} className="col-12 col-md-6 col-xl-4">
                  <button
                    type="button"
                    className="wm-chain-node d-flex align-items-center justify-content-between gap-2"
                    onClick={() => openRefDrawer(r.id)}
                  >
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <span
                        className="rounded-circle fw-bold d-inline-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                          width: 28,
                          height: 28,
                          fontSize: "0.75rem",
                          background: idx < 3 ? "var(--brand-accent-soft)" : "var(--surface-2)",
                          color: idx < 3 ? "var(--text-on-accent)" : "var(--text-secondary)",
                        }}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="fw-semibold small text-truncate">{r.referredName}</div>
                        <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                          {r.activeClientsBrought} active · {r.county}
                        </div>
                      </div>
                    </div>
                    <MoneyBadge amount={r.earningsKes} tone="positive" />
                  </button>
                </div>
              ))}
          </div>
        )}
      </section>

      {/* ══ S7 — RULES & FRAUD PROTECTION ══ */}
      <section aria-labelledby="r5-rules-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r5-rules-heading" className="h6 fw-bold mb-0">
              S7 · Program Rules &amp; Anti-Fraud Policy
            </h2>
            <span className="text-secondary small">Transparent rules so your earnings remain protected and clawback-free</span>
          </div>
          <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openModal("rules")}>
            Full Terms →
          </button>
        </div>

        <div className="row row-cols-1 row-cols-md-3 g-3 mb-3">
          <div className="col">
            <div className="wm-rule-card wm-rule-card--green">
              <div className="fw-bold small text-success"><i className="bi bi-check-circle-fill me-1" />KES 50 / Active Client</div>
              <p className="text-secondary small mb-0">
                Earned for every active client brought by a recruiter who joined via your <code>WM-REF</code> code.
              </p>
            </div>
          </div>
          <div className="col">
            <div className="wm-rule-card wm-rule-card--gold">
              <div className="fw-bold small"><i className="bi bi-arrow-repeat text-warning me-1" />Recurring While Active</div>
              <p className="text-secondary small mb-0">
                Credits recur each monthly cycle for as long as the referred member&apos;s client stays active inside WORKMO.
              </p>
            </div>
          </div>
          <div className="col">
            <div className="wm-rule-card wm-rule-card--danger">
              <div className="fw-bold small text-danger"><i className="bi bi-shield-exclamation me-1" />Clawback on Fraud</div>
              <p className="text-secondary small mb-0">
                Zero self-referrals, duplicate SIM lines, or synthetic IDs. Flagged credits reverse automatically to Compliance.
              </p>
            </div>
          </div>
        </div>

        <div>
          {REFERRAL_RULES_FAQ.map((item) => {
            const isOpen = openRuleId === item.id;
            return (
              <div key={item.id} className="wm-accordion-item">
                <button
                  type="button"
                  className="wm-accordion-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenRuleId(isOpen ? "" : item.id)}
                >
                  <span className="d-flex align-items-center gap-2">
                    <span>{item.title}</span>
                    <span className="badge rounded-pill text-bg-light d-none d-sm-inline" style={{ fontSize: "0.66rem" }}>
                      {item.badge}
                    </span>
                  </span>
                  <i className={`bi ${isOpen ? "bi-chevron-up" : "bi-chevron-down"} text-secondary`} />
                </button>
                {isOpen && (
                  <div className="px-3 pb-3 pt-2 border-top text-secondary small" style={{ lineHeight: 1.65 }}>
                    {item.body}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ══ S8 — PAYOUTS (→ R-4 WALLET) + AUDIT ══ */}
      <section aria-labelledby="r5-payouts-heading" className="row g-3">
        <div className="col-12 col-xl-6">
          <div className="wm-card p-3 p-md-4 h-100 d-flex flex-column">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <h2 id="r5-payouts-heading" className="h6 fw-bold mb-0">
                  S8 · Referral Sweeps → R-4 Wallet
                </h2>
                <span className="text-secondary small">
                  Total swept into <code>WM-WAL-0412</code>: <strong>{kes(metrics.sweptTotalKes)}</strong>
                </span>
              </div>
              <div className="d-flex gap-2 flex-wrap">
                <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("sweep")}>
                  Sweep Pending
                </button>
                <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={() => onNavigate("/recruiter/wallet")}>
                  R-4 Wallet →
                </button>
              </div>
            </div>

            {sweepsQuery.isLoading ? (
              <div className="d-flex flex-column gap-2 placeholder-glow">
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="wm-card-muted p-3 rounded-3" />)}
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {sweeps.map((sw) => (
                  <div key={sw.id} className="wm-sweep-row small">
                    <div>
                      <div className="fw-bold">{sw.cycleLabel}</div>
                      <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
                        <code>{sw.ref}</code> · {sw.clientsCount} active client{sw.clientsCount === 1 ? "" : "s"} · {fmtDate(sw.date)}
                      </div>
                    </div>
                    <div className="text-end">
                      <MoneyBadge amount={sw.amountKes} tone="positive" />
                      <div style={{ fontSize: "0.68rem" }}>
                        <span className={`wm-rstat ${sw.status === "settled-wallet" ? "wm-rstat--active" : "wm-rstat--sim"}`}>
                          {sw.status === "settled-wallet" ? "In WM-WAL-0412" : "SIMULATED"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              className="btn btn-link btn-sm text-secondary text-decoration-none align-self-start p-0 mt-auto pt-3"
              onClick={() => {
                recruiterService.resetReferralsDemo();
                invalidateAll();
                pushToast("info", "Referrals demo reset", "Restored 12 seeded Kenyan recruiters & 17 ledger credits.");
              }}
            >
              Reset referrals demo data
            </button>
          </div>
        </div>

        <div className="col-12 col-xl-6">
          <div className="wm-card p-3 p-md-4 h-100 d-flex flex-column">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <h3 className="h6 fw-bold mb-0">Recent Referral Audit Log</h3>
                <span className="text-secondary small wm-tabular">{auditEntries.length} events · HMAC-chained (SIM)</span>
              </div>
              <div className="d-flex gap-2 flex-wrap">
                <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("audit")}>
                  Full Audit ({auditEntries.length})
                </button>
                <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => onNavigate("/recruiter/logs")}>
                  R-6 Logs →
                </button>
              </div>
            </div>

            {auditQuery.isLoading ? (
              <div className="d-flex flex-column gap-2 placeholder-glow">
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="wm-card-muted p-3 rounded-3" />)}
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {auditEntries.slice(0, 6).map((a) => (
                  <div key={a.id} className="wm-sweep-row small align-items-start">
                    <div className="min-w-0">
                      <div className="fw-semibold">
                        {a.action}
                        {a.referralId && (
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 ms-2 text-decoration-none wm-tabular"
                            onClick={() => openRefDrawer(a.referralId!)}
                          >
                            {a.referralId}
                          </button>
                        )}
                      </div>
                      <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                        {a.actor}{a.reason ? ` · “${a.reason}”` : ""}
                      </div>
                    </div>
                    <span className="text-secondary wm-tabular flex-shrink-0" style={{ fontSize: "0.7rem" }}>
                      {relativeTime(a.at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ══ Deep-Linkable Overlays ══ */}
      <ReferSomeoneWizardModal
        open={referOpen}
        onClose={closeReferWizard}
        stepParam={urlParams.step}
        onStepChange={(s) => setUrlParams({ step: String(s) }, true)}
        referralCode={draft.referralCode}
        defaultCounty={draft.homeCounty}
        onOpenReferral={(id) => openRefDrawer(id)}
        onCreated={(created) => {
          invalidateAll();
          setRecentRefId(created.id);
          window.setTimeout(() => setRecentRefId(null), 1600);
        }}
      />

      <ReferralsDrawers
        selectedReferral={selectedReferral}
        activeDrawer={activeDrawer}
        activeTab={urlParams.tab ?? ""}
        onTabChange={(t) => setUrlParams({ tab: t }, true)}
        onCloseReferral={() => setUrlParams({ ref: null, tab: null })}
        onCloseDrawer={closeDrawer}
        referrals={referrals}
        ledger={ledger}
        auditEntries={auditEntries}
        onOpenReferral={(id) => openRefDrawer(id)}
        onOpenModal={(m, extra) => openModal(m, extra)}
        onNavigate={onNavigate}
      />

      <ReferralsModals
        activeModal={activeModal}
        targetReferral={targetReferral}
        allReferrals={referrals}
        pendingCount={metrics.pendingLedgerCount}
        referralCode={draft.referralCode}
        fullName={draft.fullName}
        homeCounty={draft.homeCounty}
        onClose={closeModal}
        onCodeRegenerated={(nextCode) => onUpdateDraft({ referralCode: nextCode })}
        onReferralUpdated={() => invalidateAll()}
        onClientSimulated={({ credit }) => {
          invalidateAll();
          setFlashCreditId(credit.id);
          window.setTimeout(() => setFlashCreditId(null), 1600);
        }}
        onSweepCompleted={() => invalidateAll()}
        onAuditChanged={() => queryClient.invalidateQueries({ queryKey: ["r5-ref-audit"] })}
      />
    </div>
  );
}
