"use client";

import Link from "@/compat/link";
import { useMemo, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  AddToGoalModal,
  CreateGoalWizard,
  GoalDetailDrawer,
  SendToLinkedWizard,
  WalletActivityDrawer,
  WalletToWalletWizard,
} from "@/job-dashboard/components/finance/wallet-overlays";
import {
  CreateScheduledWizard,
  MoveToSavingsModal,
  MoveToVirtualModal,
  RequestLimitModal,
  ScheduledDetailModal,
  TopUpQuickModal,
  WalletAuditDrawer,
  WalletFilterDrawer,
  WalletPinManageWizard,
  WalletQrModal,
  WalletTwoFactorModal,
  WithdrawQuickModal,
} from "@/job-dashboard/components/finance/wallet-extra-modals";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  walletTypeMeta,
  type SavingsGoal,
  type ScheduledTransfer,
  type WalletActivity,
  type WalletAuditItem,
  type WalletTxType,
  type WorkmoMember,
} from "@/job-dashboard/data/wallet";
import type { WalletProfileState } from "@/job-dashboard/services/wallet";

const columnHelper = createColumnHelper<WalletActivity>();

function GoalRing({ current, target, tone }: { current: number; target: number; tone: string }) {
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const r = 29;
  const c = 2 * Math.PI * r;
  return (
    <svg width="70" height="70" viewBox="0 0 70 70" role="img" aria-label={`${pct}% saved`}>
      <circle cx="35" cy="35" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="7" />
      <circle
        cx="35"
        cy="35"
        r={r}
        fill="none"
        stroke={`var(${tone})`}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct / 100)}
        transform="rotate(-90 35 35)"
        className="wm-ring-arc"
      />
      <text x="35" y="39" textAnchor="middle" style={{ fontFamily: "var(--font-numeric)", fontSize: "13px", fontWeight: 700, fill: "var(--text-primary)" }}>
        {pct}%
      </text>
    </svg>
  );
}

export function WalletPage({
  initialProfile,
  initialGoals,
  initialActivities,
  members,
  initialScheduled,
  linkedTargets,
  flow7d,
  savingsGrowth,
  initialAudit,
  source,
  syncedAt,
}: {
  initialProfile: WalletProfileState;
  initialGoals: SavingsGoal[];
  initialActivities: WalletActivity[];
  members: WorkmoMember[];
  initialScheduled: ScheduledTransfer[];
  linkedTargets: { id: string; label: string; type: string; verified: boolean; defaultPayout: boolean }[];
  flow7d: { day: string; inKes: number; outKes: number }[];
  savingsGrowth: { month: string; balanceKes: number }[];
  initialAudit: WalletAuditItem[];
  source: "database" | "mock";
  syncedAt: string;
}) {
  const toast = useToast();
  const [profile, setProfile] = useState(initialProfile);
  const [goals, setGoals] = useState<SavingsGoal[]>(initialGoals);
  const [activities, setActivities] = useState<WalletActivity[]>(initialActivities);
  const [scheduled, setScheduled] = useState<ScheduledTransfer[]>(initialScheduled);
  const [audit, setAudit] = useState<WalletAuditItem[]>(initialAudit);
  const [flashCredit, setFlashCredit] = useState(false);

  // Activity table filters
  const [sorting, setSorting] = useState<SortingState>([]);
  const [txSearch, setTxSearch] = useState("");
  const [typeFilters, setTypeFilters] = useState<WalletTxType[]>([]);
  const [dirFilter, setDirFilter] = useState<"all" | "in" | "out">("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // S5 Member search
  const [memberSearch, setMemberSearch] = useState("");

  // 18 Overlays
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [createGoalOpen, setCreateGoalOpen] = useState(false);
  const [goalDrawer, setGoalDrawer] = useState<SavingsGoal | null>(null);
  const [addToGoalTarget, setAddToGoalTarget] = useState<SavingsGoal | null>(null);
  const [activityTarget, setActivityTarget] = useState<WalletActivity | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sendLinkedOpen, setSendLinkedOpen] = useState(false);
  const [moveSavingsOpen, setMoveSavingsOpen] = useState(false);
  const [moveVirtualOpen, setMoveVirtualOpen] = useState(false);
  const [p2pState, setP2pState] = useState<{ open: boolean; member: WorkmoMember | null }>({ open: false, member: null });
  const [createSchOpen, setCreateSchOpen] = useState(false);
  const [schDetailTarget, setSchDetailTarget] = useState<ScheduledTransfer | null>(null);
  const [limitOpen, setLimitOpen] = useState(false);
  const [pinManageOpen, setPinManageOpen] = useState(false);
  const [twoFaOpen, setTwoFaOpen] = useState(false);
  const [auditDrawerOpen, setAuditDrawerOpen] = useState(false);
  const [wlBusy, setWlBusy] = useState(false);

  const pulseCredit = () => {
    setFlashCredit(true);
    window.setTimeout(() => setFlashCredit(false), 950);
  };

  const applyWalletMovement = (res: {
    balanceKes: number;
    savingsBalanceKes?: number;
    dailyUsedKes?: number;
    activity: WalletActivity;
    audit: WalletAuditItem;
  }) => {
    const prevBal = profile.balanceKes;
    setProfile((cur) => ({
      ...cur,
      balanceKes: res.balanceKes,
      savingsBalanceKes: res.savingsBalanceKes ?? cur.savingsBalanceKes,
      dailyUsedKes: res.dailyUsedKes ?? cur.dailyUsedKes,
    }));
    setActivities((cur) => [res.activity, ...cur]);
    setAudit((cur) => [res.audit, ...cur]);
    if (res.balanceKes > prevBal || res.activity.amountKes > 0) pulseCredit();
  };

  const handleWithdrawFromGoal = async (goal: SavingsGoal, amountKes: number) => {
    try {
      const response = await fetch("/api/finance/wallet/goals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goalId: goal.id, direction: "withdraw", amountKes, source: "wallet" }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        goal?: SavingsGoal;
        balanceKes?: number;
        savingsBalanceKes?: number;
        activity?: WalletActivity;
        audit?: WalletAuditItem;
        error?: string;
      };
      if (!payload.ok || !payload.goal || typeof payload.balanceKes !== "number" || typeof payload.savingsBalanceKes !== "number" || !payload.activity || !payload.audit) {
        toast.push(payload.error ?? "Could not withdraw from goal.", "warn");
        return;
      }
      setGoals((cur) => cur.map((g) => (g.id === payload.goal?.id ? (payload.goal as SavingsGoal) : g)));
      setGoalDrawer(payload.goal);
      applyWalletMovement({
        balanceKes: payload.balanceKes,
        savingsBalanceKes: payload.savingsBalanceKes,
        activity: payload.activity,
        audit: payload.audit,
      });
      toast.push(`Moved ${kes(amountKes)} from ${goal.name} to wallet.`, "success");
    } catch {
      toast.push("Wallet service unavailable.", "warn");
    }
  };

  const handleToggleScheduled = async (item: ScheduledTransfer) => {
    const nextStatus: "active" | "paused" = item.status === "active" ? "paused" : "active";
    try {
      const response = await fetch("/api/finance/wallet/scheduled", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, status: nextStatus }),
      });
      const payload = (await response.json()) as { ok: boolean; schedule?: ScheduledTransfer; audit?: WalletAuditItem; error?: string };
      if (!payload.ok || !payload.schedule) {
        toast.push(payload.error ?? "Could not update schedule.", "warn");
        return;
      }
      setScheduled((cur) => cur.map((s) => (s.id === item.id ? (payload.schedule as ScheduledTransfer) : s)));
      if (payload.audit) setAudit((cur) => [payload.audit as WalletAuditItem, ...cur]);
      toast.push(`${item.title} ${nextStatus}.`, "info");
    } catch {
      toast.push("Schedule service unavailable.", "warn");
    }
  };

  const handleWhitelistToggle = async () => {
    setWlBusy(true);
    const next = !profile.whitelistOnly;
    try {
      const response = await fetch("/api/finance/wallet/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "whitelist", whitelistOnly: next }),
      });
      const payload = (await response.json()) as { ok: boolean; whitelistOnly?: boolean; audit?: WalletAuditItem };
      if (payload.ok) {
        setProfile((cur) => ({ ...cur, whitelistOnly: next }));
        if (payload.audit) setAudit((cur) => [payload.audit as WalletAuditItem, ...cur]);
        toast.push(`Withdrawal whitelist ${next ? "enabled" : "relaxed"}.`, next ? "success" : "warn");
      }
    } finally {
      setWlBusy(false);
    }
  };

  const filteredActivities = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return activities.filter((row) => {
      if (typeFilters.length > 0 && !typeFilters.includes(row.type)) return false;
      if (dirFilter === "in" && row.amountKes <= 0) return false;
      if (dirFilter === "out" && row.amountKes >= 0) return false;
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (q && !`${row.title} ${row.counterparty} ${row.ref} ${row.ledgerRef}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activities, typeFilters, dirFilter, statusFilter, txSearch]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => `${m.name} ${m.walletId} ${m.county} ${m.role}`.toLowerCase().includes(q));
  }, [members, memberSearch]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("at", {
        header: "Date (EAT)",
        cell: (info) => <span className="wm-num" style={{ fontSize: "0.75rem" }}>{info.getValue()}</span>,
      }),
      columnHelper.accessor("title", {
        header: "Activity",
        cell: ({ row }) => (
          <div>
            <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{row.original.title}</div>
            <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>{row.original.counterparty} · {row.original.ref}</div>
          </div>
        ),
      }),
      columnHelper.accessor("type", {
        header: "Type",
        cell: (info) => {
          const meta = walletTypeMeta[info.getValue()];
          return <span className="wm-chip" style={chipStyle(meta.tone)}>{meta.label}</span>;
        },
      }),
      columnHelper.accessor("channel", {
        header: "Channel",
        cell: (info) => <span style={{ fontSize: "0.75rem" }}>{info.getValue()}</span>,
      }),
      columnHelper.accessor("amountKes", {
        header: "Amount",
        cell: (info) => (
          <span className="wm-num" style={{ fontWeight: 700, color: info.getValue() > 0 ? "var(--brand-secondary)" : "var(--text-primary)" }}>
            {info.getValue() > 0 ? "+" : ""}{kes(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => {
          const st = info.getValue();
          return (
            <span
              className={`wm-chip wm-chip--dot${st === "pending" ? " wm-pulse" : ""}`}
              style={chipStyle(st === "confirmed" ? "--brand-secondary" : st === "pending" ? "--brand-warning" : "--brand-danger")}
            >
              {st}
            </span>
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={(e) => {
              e.stopPropagation();
              setActivityTarget(row.original);
            }}
          >
            View
          </button>
        ),
      }),
    ],
    [],
  );

  const table = useReactTable({
    data: filteredActivities,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 6 } },
  });

  const copyWalletId = async () => {
    try {
      await navigator.clipboard?.writeText(profile.walletId);
      toast.push(`Copied ${profile.walletId}.`, "success");
    } catch {
      toast.push(`Wallet ID: ${profile.walletId}`, "info");
    }
  };

  return (
    <div className="page-fin-wallet">
      {/* S1 — WALLET CARD */}
      <section className="wm-wal-hero wm-reveal" aria-labelledby="f6-heading">
        <div className="wm-wal-hero-grid">
          <div className="wm-wal-card">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="wm-wal-icon"><i className="bi bi-wallet2" aria-hidden="true" /></span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>Workmo Wallet</div>
                  <div className="wm-num d-flex align-items-center gap-2" style={{ fontSize: "0.75rem", color: "var(--text-on-navy-muted)" }}>
                    <span>{profile.walletId}</span>
                    <button type="button" className="wm-wal-inline-btn" onClick={() => void copyWalletId()} aria-label="Copy wallet ID">
                      <i className="bi bi-clipboard" aria-hidden="true" />
                    </button>
                    <button type="button" className="wm-wal-inline-btn" onClick={() => setQrOpen(true)} aria-label="Show wallet QR">
                      <i className="bi bi-qr-code" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="d-flex flex-wrap gap-1">
                {profile.pendingInKes > 0 ? (
                  <span className="wm-chip wm-chip--dot wm-pulse" style={chipStyle("--brand-accent")}>
                    +{kes(profile.pendingInKes)} pending in
                  </span>
                ) : null}
                <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-secondary")}>{profile.status}</span>
              </div>
            </div>

            <div className="mt-3">
              <div className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Available wallet balance</div>
              <div className={`wm-wal-balance wm-num${flashCredit ? " wm-flash-received" : ""}`}>
                <CountUp value={profile.balanceKes} prefix="KES " />
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2 mt-1" style={{ fontSize: "0.75rem", color: "var(--text-on-navy-soft)" }}>
                <span>Linked virtual:</span>
                <Link href="/finance/account" style={{ color: "var(--brand-accent)", fontWeight: 600 }}>
                  {profile.linkedVirtualLabel} ({kes(profile.linkedVirtualBalanceKes)}) →
                </Link>
                <span>· {source === "database" ? "ledger-synced" : "cached"} ({syncedAt.replace(" · ", " ")})</span>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-4 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.12)" }}>
              <Link href="/finance/deposits" className="wm-btn wm-btn--gold wm-btn--sm">
                <i className="bi bi-box-arrow-in-down" aria-hidden="true" /> Top up →
              </Link>
              <Link href="/finance/withdrawals" className="wm-btn wm-btn--outline wm-btn--sm">
                <i className="bi bi-box-arrow-up" aria-hidden="true" /> Withdraw →
              </Link>
              <Link href="/finance/pay" className="wm-btn wm-btn--primary wm-btn--sm">
                <i className="bi bi-phone" aria-hidden="true" /> Pay →
              </Link>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm ms-sm-auto" onClick={() => setTopUpOpen(true)}>
                Quick top-up (SIM)
              </button>
            </div>
          </div>

          <div className="wm-wal-side">
            <div>
              <h1 id="f6-heading" style={{ fontSize: "1.25rem", margin: 0 }}>Money home</h1>
              <p className="wm-muted mb-2" style={{ fontSize: "0.8125rem" }}>
                Receives salary splits, loan disbursements &amp; refunds. Save at {profile.savingsRatePct}% p.a. (mock).
              </p>
            </div>
            <div className="row g-2">
              <div className="col-6">
                <div className="wm-kpi">
                  <div className="wm-kpi-label">Savings total</div>
                  <div className="wm-kpi-value" style={{ fontSize: "1.125rem", color: "var(--brand-secondary)" }}>
                    <CountUp value={profile.savingsBalanceKes} prefix="KES " />
                  </div>
                </div>
              </div>
              <div className="col-6">
                <div className="wm-kpi">
                  <div className="wm-kpi-label">30d inflows</div>
                  <div className="wm-kpi-value" style={{ fontSize: "1.125rem" }}>
                    <CountUp value={profile.monthInKes} prefix="KES " />
                  </div>
                </div>
              </div>
            </div>
            <div className="wm-card p-2 px-3 mt-2">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="wm-label">7-day wallet flow</span>
                <span className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>Last credit {profile.lastCreditAt.replace(" · ", " ")}</span>
              </div>
              <div style={{ width: "100%", height: 90 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={flow7d} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-3)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(val: number, name: string) => [kes(val), name === "inKes" ? "In" : "Out"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10 }} />
                    <Bar dataKey="inKes" fill="var(--brand-secondary)" radius={[4, 4, 0, 0]} maxBarSize={14} />
                    <Bar dataKey="outKes" fill="var(--brand-primary)" radius={[4, 4, 0, 0]} maxBarSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* S2 — SAVINGS (save with WORKMO) */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f6-savings">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f6-savings">
              <i className="bi bi-piggy-bank" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              Save with WORKMO
            </h2>
            <p className="wm-section-sub">
              Savings balance <strong className="wm-num">{kes(profile.savingsBalanceKes)}</strong> · {profile.savingsRatePct}% p.a. (mock) · +{kes(profile.savingsInterestEarnedKes)} interest earned.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setMoveSavingsOpen(true)}>
              Move wallet ↔ savings
            </button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setCreateGoalOpen(true)}>
              <i className="bi bi-plus-lg" aria-hidden="true" />
              Create goal
            </button>
          </div>
        </div>

        <div className="row g-3 mb-3 align-items-stretch">
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100 d-flex flex-column justify-content-between" style={{ background: "var(--surface-2)" }}>
              <div>
                <div className="d-flex align-items-center justify-content-between">
                  <span className="wm-label">Total saved</span>
                  <span className="wm-sim-badge">{profile.savingsRatePct}% P.A. MOCK</span>
                </div>
                <div className="wm-num mt-1" style={{ fontSize: "1.6rem", fontWeight: 700, color: "var(--brand-secondary)" }}>
                  <CountUp value={profile.savingsBalanceKes} prefix="KES " />
                </div>
                <div className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>
                  Interest earned to date: +{kes(profile.savingsInterestEarnedKes)}
                </div>
              </div>
              <div style={{ width: "100%", height: 112 }} className="mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={savingsGrowth} margin={{ top: 6, right: 6, bottom: 0, left: -24 }}>
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(val: number) => [kes(val), "Saved"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10 }} />
                    <Area type="monotone" dataKey="balanceKes" stroke="var(--brand-secondary)" fill="var(--flash-approved-bg)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-8">
            <div className="row g-3 wm-stagger">
              {goals.map((goal) => (
                <div className="col-12 col-sm-6" key={goal.id}>
                  <article className="wm-card p-3 h-100 d-flex flex-column wm-hover-lift">
                    <div className="d-flex align-items-center gap-3">
                      <GoalRing current={goal.currentKes} target={goal.targetKes} tone={goal.tone} />
                      <div className="flex-grow-1" style={{ minWidth: 0 }}>
                        <div className="d-flex align-items-center gap-1">
                          <i className={`bi ${goal.icon}`} aria-hidden="true" style={{ color: `var(${goal.tone})` }} />
                          <span className="wm-label text-truncate">{goal.category}</span>
                        </div>
                        <h3 style={{ fontSize: "0.9375rem", margin: "2px 0" }}>{goal.name}</h3>
                        <div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 700 }}>
                          {kes(goal.currentKes)} <span className="wm-muted" style={{ fontWeight: 400 }}>/ {kes(goal.targetKes)}</span>
                        </div>
                        <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                          Due {goal.targetDate} · {goal.autoSaveKes ? `auto ${kes(goal.autoSaveKes)}/mo` : "manual"}
                        </div>
                      </div>
                    </div>
                    <div className="d-flex gap-1 mt-3 pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                      <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setAddToGoalTarget(goal)}>
                        <i className="bi bi-plus-lg" aria-hidden="true" /> Add funds
                      </button>
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm ms-auto" onClick={() => setGoalDrawer(goal)}>
                        Manage
                      </button>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* S3 — RECENT ACTIVITY (scoped to wallet → F-2) */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f6-activity">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f6-activity">
              <i className="bi bi-clock-history" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Recent wallet activity
            </h2>
            <p className="wm-section-sub">Credits &amp; debits scoped to {profile.walletId} · {filteredActivities.length} records.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setFilterOpen(true)}>
              <i className="bi bi-funnel" aria-hidden="true" /> Filter
            </button>
            <Link href="/finance/transactions" className="wm-btn wm-btn--ghost wm-btn--sm">
              All in F-2 <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          <input
            className="form-control"
            style={{ maxWidth: 280 }}
            placeholder="Search ref, member, note…"
            value={txSearch}
            onChange={(e) => setTxSearch(e.target.value)}
            aria-label="Search wallet activity"
          />
          {(["all", "in", "out"] as const).map((dir) => (
            <button key={dir} type="button" className={`wm-btn wm-btn--sm ${dirFilter === dir ? "wm-btn--navy" : "wm-btn--outline"}`} onClick={() => setDirFilter(dir)}>
              {dir === "all" ? "All" : dir === "in" ? "Credits" : "Debits"}
            </button>
          ))}
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Wallet transactions scoped to {profile.walletId}</caption>
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th key={header.id} scope="col">
                      {header.column.getCanSort() ? (
                        <button type="button" className="wm-sort-btn" onClick={header.column.getToggleSortingHandler()}>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <i className="bi bi-arrow-down-up" aria-hidden="true" />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} style={{ cursor: "pointer" }} onClick={() => setActivityTarget(row.original)}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} data-label={typeof cell.column.columnDef.header === "string" ? cell.column.columnDef.header : ""}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
          <span className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())} · {filteredActivities.length} items
          </span>
          <div className="d-flex gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>
              <i className="bi bi-chevron-left" aria-hidden="true" /> Prev
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
              Next <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* S4 — QUICK ACTIONS */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f6-quick">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f6-quick">
              <i className="bi bi-lightning-charge" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Quick actions
            </h2>
            <p className="wm-section-sub">Six one-tap money routes across wallet, savings, virtual account, and banks.</p>
          </div>
        </div>

        <div className="row g-2 wm-stagger">
          <div className="col-6 col-md-4 col-xl-2">
            <button type="button" className="wm-quick-tile wm-hover-lift" onClick={() => setTopUpOpen(true)}>
              <i className="bi bi-box-arrow-in-down" style={{ color: "var(--brand-secondary)" }} aria-hidden="true" />
              <strong>Top up</strong>
              <small>M-Pesa / Bank → F-7</small>
            </button>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <button type="button" className="wm-quick-tile wm-hover-lift" onClick={() => setWithdrawOpen(true)}>
              <i className="bi bi-box-arrow-up" style={{ color: "var(--brand-purple)" }} aria-hidden="true" />
              <strong>Withdraw</strong>
              <small>Payout → F-8</small>
            </button>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <Link href="/finance/pay" className="wm-quick-tile wm-hover-lift">
              <i className="bi bi-phone" style={{ color: "var(--brand-info)" }} aria-hidden="true" />
              <strong>Pay</strong>
              <small>Bills &amp; tills → F-9</small>
            </Link>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <button type="button" className="wm-quick-tile wm-hover-lift" onClick={() => setSendLinkedOpen(true)}>
              <i className="bi bi-bank" style={{ color: "var(--brand-primary)" }} aria-hidden="true" />
              <strong>Send to linked</strong>
              <small>Equity / KCB / M-Pesa</small>
            </button>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <button type="button" className="wm-quick-tile wm-hover-lift" onClick={() => setMoveSavingsOpen(true)}>
              <i className="bi bi-piggy-bank" style={{ color: "var(--brand-accent)" }} aria-hidden="true" />
              <strong>Move to savings</strong>
              <small>6.5% p.a. vault</small>
            </button>
          </div>
          <div className="col-6 col-md-4 col-xl-2">
            <button type="button" className="wm-quick-tile wm-hover-lift" onClick={() => setMoveVirtualOpen(true)}>
              <i className="bi bi-credit-card-2-front" style={{ color: "var(--brand-primary)" }} aria-hidden="true" />
              <strong>Move to virtual</strong>
              <small>Equity ••4190 → F-4</small>
            </button>
          </div>
        </div>
      </section>

      {/* S5 — WALLET-TO-WALLET */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f6-p2p">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f6-p2p">
              <i className="bi bi-people" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Wallet-to-Wallet
            </h2>
            <p className="wm-section-sub">Send instantly to another WORKMO member · KES 0 internal fee · PIN protected.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <span className="wm-sim-badge align-self-center">SIMULATED P2P</span>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setP2pState({ open: true, member: null })}>
              <i className="bi bi-send" aria-hidden="true" /> Send to member
            </button>
          </div>
        </div>

        <div className="mb-3" style={{ maxWidth: 340 }}>
          <input
            className="form-control"
            placeholder="Search Kenyan member, county, WM-WAL-…"
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
            aria-label="Search WORKMO members"
          />
        </div>

        <div className="row g-2">
          {filteredMembers.slice(0, 8).map((m) => (
            <div className="col-12 col-sm-6 col-lg-3" key={m.id}>
              <button
                type="button"
                className="wm-card p-3 w-100 text-start wm-hover-lift d-flex align-items-center gap-2"
                style={{ cursor: "pointer" }}
                onClick={() => setP2pState({ open: true, member: m })}
              >
                <span className="wm-avatar wm-avatar--sm" style={{ background: "var(--surface-2)", color: "var(--brand-primary)" }}>{m.initials}</span>
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                  <div className="text-truncate" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{m.name}</div>
                  <div className="wm-muted text-truncate" style={{ fontSize: "0.6875rem" }}>{m.county} · {m.walletId}</div>
                </div>
                <i className="bi bi-arrow-right" style={{ color: "var(--brand-primary)" }} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* S6 — SCHEDULED TRANSFERS */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f6-scheduled">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f6-scheduled">
              <i className="bi bi-calendar-event" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Scheduled transfers
            </h2>
            <p className="wm-section-sub">Recurring savings sweeps, salary splits, and monthly family transfers · {scheduled.length} rules.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setCreateSchOpen(true)}>
            <i className="bi bi-plus-lg" aria-hidden="true" /> New schedule
          </button>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Scheduled wallet transfers and savings rules</caption>
            <thead>
              <tr>
                <th scope="col">Rule</th>
                <th scope="col">Destination</th>
                <th scope="col">Cadence</th>
                <th scope="col">Amount</th>
                <th scope="col">Next run (EAT)</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {scheduled.map((item) => (
                <tr key={item.id}>
                  <td data-label="Rule">
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{item.title}</div>
                    <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>{item.ref} · {item.runsCompleted} runs</div>
                  </td>
                  <td data-label="Destination" style={{ fontSize: "0.75rem" }}>{item.destination}</td>
                  <td data-label="Cadence"><span className="wm-chip wm-chip--neutral">{item.cadence}</span></td>
                  <td data-label="Amount" className="wm-num" style={{ fontWeight: 700 }}>{kes(item.amountKes)}</td>
                  <td data-label="Next run" className="wm-num" style={{ fontSize: "0.75rem" }}>{item.nextRun}</td>
                  <td data-label="Status">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(item.status === "active" ? "--brand-secondary" : "--app-saved")}>
                      {item.status}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex gap-1 justify-content-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => void handleToggleScheduled(item)}>
                        {item.status === "active" ? "Pause" : "Resume"}
                      </button>
                      <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setSchDetailTarget(item)}>
                        Inspect
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S7 — WALLET LIMITS */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f6-limits">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f6-limits">
              <i className="bi bi-sliders" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Wallet limits
            </h2>
            <p className="wm-section-sub">Admin-configurable caps protecting your wallet balance and outbound transfers.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setLimitOpen(true)}>
            <i className="bi bi-arrow-up-right-circle" aria-hidden="true" /> Request limit change
          </button>
        </div>

        <div className="row g-3">
          {[
            { label: "Daily transfer cap", used: profile.dailyUsedKes, cap: profile.dailyTransferCapKes, note: "Resets 00:00 EAT" },
            { label: "Max wallet balance", used: profile.balanceKes, cap: profile.maxBalanceKes, note: "Admin-configurable ceiling" },
            { label: "Monthly outflow cap", used: profile.monthlyOutflowUsedKes, cap: profile.monthlyOutflowCapKes, note: "Across M-Pesa, bank & P2P" },
            { label: "Single P2P transfer", used: 3000, cap: profile.singleP2pCapKes, note: "Instant WORKMO member send" },
          ].map((item) => {
            const pct = Math.min(100, Math.round((item.used / Math.max(1, item.cap)) * 100));
            return (
              <div className="col-12 col-sm-6 col-xl-3" key={item.label}>
                <div className="wm-card p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="wm-label">{item.label}</span>
                    <span className="wm-chip wm-chip--neutral">Admin</span>
                  </div>
                  <div className="wm-num mt-1" style={{ fontSize: "1.125rem", fontWeight: 700 }}>{kes(item.cap)}</div>
                  <div className="mt-2 mb-1" style={{ height: 6, borderRadius: 99, background: "var(--surface-3)", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: "var(--brand-primary)" }} />
                  </div>
                  <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>{kes(item.used)} used ({pct}%) · {item.note}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* S8 — SECURITY & ACCESS AUDIT */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f6-security">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f6-security">
              <i className="bi bi-shield-lock" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              Wallet security &amp; access audit
            </h2>
            <p className="wm-section-sub">Wallet PIN (4-eyes admin co-sign), 2FA, withdrawal whitelist, and immutable audit trail.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAuditDrawerOpen(true)}>
            Full audit ({audit.length})
          </button>
        </div>

        <div className="row g-3 mb-3">
          <div className="col-12 col-md-4">
            <div className="wm-card p-3 h-100 d-flex flex-column">
              <div className="d-flex align-items-center gap-2">
                <i className="bi bi-key" style={{ color: "var(--brand-primary)" }} aria-hidden="true" />
                <strong style={{ fontSize: "0.875rem" }}>Wallet PIN</strong>
                <span className="wm-chip ms-auto" style={chipStyle("--brand-secondary")}>Set · 4-eyes</span>
              </div>
              <p className="wm-muted mt-1 mb-3" style={{ fontSize: "0.75rem" }}>Separate from login password. PIN changes require 2FA + admin co-sign.</p>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-auto align-self-start" onClick={() => setPinManageOpen(true)}>
                Manage wallet PIN
              </button>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="wm-card p-3 h-100 d-flex flex-column">
              <div className="d-flex align-items-center gap-2">
                <i className="bi bi-phone" style={{ color: "var(--brand-secondary)" }} aria-hidden="true" />
                <strong style={{ fontSize: "0.875rem" }}>Two-factor (TOTP)</strong>
                <span className="wm-chip ms-auto" style={chipStyle("--brand-secondary")}>Enabled</span>
              </div>
              <p className="wm-muted mt-1 mb-3" style={{ fontSize: "0.75rem" }}>Required for outbound bank transfers, limit requests, and PIN resets.</p>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-auto align-self-start" onClick={() => setTwoFaOpen(true)}>
                Verify 2FA
              </button>
            </div>
          </div>

          <div className="col-12 col-md-4">
            <div className="wm-card p-3 h-100 d-flex flex-column">
              <div className="d-flex align-items-center gap-2">
                <i className="bi bi-shield-check" style={{ color: "var(--brand-accent)" }} aria-hidden="true" />
                <strong style={{ fontSize: "0.875rem" }}>Whitelist lock</strong>
                <span className="wm-chip ms-auto" style={chipStyle(profile.whitelistOnly ? "--brand-secondary" : "--brand-warning")}>
                  {profile.whitelistOnly ? "Enforced" : "Open"}
                </span>
              </div>
              <p className="wm-muted mt-1 mb-3" style={{ fontSize: "0.75rem" }}>Withdrawals only route to verified linked accounts on file.</p>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-auto align-self-start" disabled={wlBusy} onClick={() => void handleWhitelistToggle()}>
                {profile.whitelistOnly ? "Relax whitelist" : "Enforce whitelist"}
              </button>
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Wallet access audit entries</caption>
            <thead>
              <tr>
                <th scope="col">When (EAT)</th>
                <th scope="col">Action</th>
                <th scope="col">Ref</th>
                <th scope="col">Actor</th>
                <th scope="col">Detail</th>
              </tr>
            </thead>
            <tbody>
              {audit.slice(0, 5).map((entry) => (
                <tr key={entry.id}>
                  <td data-label="When (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{entry.at}</td>
                  <td data-label="Action" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{entry.action}</td>
                  <td data-label="Ref" className="wm-num" style={{ fontSize: "0.75rem" }}>{entry.ref}</td>
                  <td data-label="Actor" style={{ fontSize: "0.75rem" }}>{entry.actor}</td>
                  <td data-label="Detail" className="wm-muted" style={{ fontSize: "0.75rem" }}>{entry.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="wm-nav-strip mt-3">
          <span className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Jump</span>
          <Link href="/finance" className="wm-btn wm-btn--outline wm-btn--sm">F-1 Overview</Link>
          <Link href="/finance/account" className="wm-btn wm-btn--outline wm-btn--sm">F-4 Virtual account</Link>
          <Link href="/finance/advances" className="wm-btn wm-btn--outline wm-btn--sm">F-5 Advances</Link>
          <Link href="/finance/deposits" className="wm-btn wm-btn--outline wm-btn--sm">F-7 Deposits</Link>
          <Link href="/finance/withdrawals" className="wm-btn wm-btn--outline wm-btn--sm">F-8 Withdrawals</Link>
          <Link href="/auth/signin" className="wm-btn wm-btn--gold wm-btn--sm ms-auto">
            <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
            Auth &amp; demo logins
          </Link>
        </div>
      </section>

      {/* ————— 18 OVERLAYS ————— */}
      <TopUpQuickModal open={topUpOpen} onClose={() => setTopUpOpen(false)} onCredited={applyWalletMovement} />
      <WithdrawQuickModal open={withdrawOpen} balanceKes={profile.balanceKes} onClose={() => setWithdrawOpen(false)} onWithdrawn={applyWalletMovement} />
      <WalletQrModal open={qrOpen} onClose={() => setQrOpen(false)} walletId={profile.walletId} holderName={profile.holderName} />

      <CreateGoalWizard
        open={createGoalOpen}
        balanceKes={profile.balanceKes}
        onClose={() => setCreateGoalOpen(false)}
        onCreated={(res) => {
          setGoals((cur) => [res.goal, ...cur]);
          setProfile((cur) => ({ ...cur, balanceKes: res.balanceKes, savingsBalanceKes: res.savingsBalanceKes }));
          if (res.activity) setActivities((cur) => [res.activity as WalletActivity, ...cur]);
          setAudit((cur) => [res.audit, ...cur]);
        }}
      />

      <GoalDetailDrawer
        open={Boolean(goalDrawer)}
        goal={goalDrawer}
        onClose={() => setGoalDrawer(null)}
        onAddFunds={(g) => setAddToGoalTarget(g)}
        onWithdrawFromGoal={handleWithdrawFromGoal}
      />

      <AddToGoalModal
        open={Boolean(addToGoalTarget)}
        goal={addToGoalTarget}
        balanceKes={profile.balanceKes}
        onClose={() => setAddToGoalTarget(null)}
        onFunded={(res) => {
          setGoals((cur) => cur.map((g) => (g.id === res.goal.id ? res.goal : g)));
          applyWalletMovement(res);
        }}
      />

      <WalletActivityDrawer open={Boolean(activityTarget)} activity={activityTarget} onClose={() => setActivityTarget(null)} />

      <WalletFilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        types={typeFilters}
        direction={dirFilter}
        status={statusFilter}
        onChange={(vals) => {
          setTypeFilters(vals.types);
          setDirFilter(vals.direction);
          setStatusFilter(vals.status);
        }}
        onReset={() => {
          setTypeFilters([]);
          setDirFilter("all");
          setStatusFilter("all");
          setTxSearch("");
        }}
        resultCount={filteredActivities.length}
      />

      <SendToLinkedWizard open={sendLinkedOpen} onClose={() => setSendLinkedOpen(false)} targets={linkedTargets} balanceKes={profile.balanceKes} onMoved={applyWalletMovement} />

      <MoveToSavingsModal open={moveSavingsOpen} balanceKes={profile.balanceKes} savingsKes={profile.savingsBalanceKes} onClose={() => setMoveSavingsOpen(false)} onMoved={applyWalletMovement} />

      <MoveToVirtualModal open={moveVirtualOpen} balanceKes={profile.balanceKes} virtualBalanceKes={profile.linkedVirtualBalanceKes} onClose={() => setMoveVirtualOpen(false)} onMoved={applyWalletMovement} />

      <WalletToWalletWizard
        open={p2pState.open}
        onClose={() => setP2pState({ open: false, member: null })}
        members={members}
        initialMember={p2pState.member}
        balanceKes={profile.balanceKes}
        singleP2pCapKes={profile.singleP2pCapKes}
        onSent={applyWalletMovement}
      />

      <CreateScheduledWizard
        open={createSchOpen}
        goals={goals}
        onClose={() => setCreateSchOpen(false)}
        onCreated={(sch, auditEntry) => {
          setScheduled((cur) => [sch, ...cur]);
          setAudit((cur) => [auditEntry, ...cur]);
        }}
      />

      <ScheduledDetailModal
        open={Boolean(schDetailTarget)}
        schedule={schDetailTarget}
        onClose={() => setSchDetailTarget(null)}
        onToggle={(item) => void handleToggleScheduled(item)}
      />

      <RequestLimitModal
        open={limitOpen}
        currentDailyKes={profile.dailyTransferCapKes}
        currentMaxBalKes={profile.maxBalanceKes}
        onClose={() => setLimitOpen(false)}
        onSubmitted={(entry) => setAudit((cur) => [entry, ...cur])}
      />

      <WalletPinManageWizard open={pinManageOpen} onClose={() => setPinManageOpen(false)} onSubmitted={(entry) => setAudit((cur) => [entry, ...cur])} />

      <WalletTwoFactorModal open={twoFaOpen} onClose={() => setTwoFaOpen(false)} onVerified={(entry) => setAudit((cur) => [entry, ...cur])} />

      <WalletAuditDrawer open={auditDrawerOpen} onClose={() => setAuditDrawerOpen(false)} audit={audit} />
    </div>
  );
}
