// src/pages/recruiter/WalletPage.tsx — Page R-4: Payment Wallet (/recruiter/wallet)
// Implements all 8 blueprint sections from workmoMO.md §9 + 16+ deep-linkable overlays.
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import {
  KENYA_BANKS,
  MOCK_WALLET_SUMMARY,
  WALLET_EARNINGS_HISTORY,
} from "../../data/mockRecruiter";
import {
  DISPLAY_FX_RATES,
  fmtDate,
  formatConverted,
  kes,
  maskAccount,
  maskPhone,
  relativeTime,
} from "../../data/format";
import { recruiterService } from "../../services/recruiterService";
import { useToast } from "../../hooks/useToast";
import type {
  ChangeRequestRecord,
  CommissionEntry,
  DisplayCurrency,
  OnboardingDraft,
  PayoutEntry,
  RecruitLead,
  RecruiterRoute,
  ReferralEntry,
  TaxStubRecord,
  WalletLedgerEntry,
  WalletSummary,
} from "../../types/workmo";
import {
  EmptyState,
  MoneyBadge,
  ProgressRing,
  RegionBadge,
  SimulatedBadge,
} from "../../components/shared/ChipsAndBadges";
import { ActionsMenu, CommissionBreakdown, DataTable } from "../../components/shared/DataTable";
import { EarningsCurve } from "../../components/shared/Charts";
import { CountUpKes } from "../../components/shared/CountUpKes";
import { WithdrawWizardModal } from "./wallet/WithdrawWizardModal";
import { WalletDrawers } from "./wallet/WalletDrawers";
import { WalletModals } from "./wallet/WalletModals";

export function WalletPage({
  draft,
  changeRequests,
  urlParams,
  setUrlParams,
  onNavigate,
  onUpdateDraft,
  onAddChangeRequest,
}: {
  draft: OnboardingDraft;
  changeRequests: ChangeRequestRecord[];
  urlParams: Record<string, string>;
  setUrlParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
  onUpdateDraft: (patch: Partial<OnboardingDraft>) => void;
  onAddChangeRequest: (req: ChangeRequestRecord) => void;
}) {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  /* ── Queries (300–560ms simulated latency) ── */
  const summaryQuery = useQuery({
    queryKey: ["r4-wallet-summary"],
    queryFn: () => recruiterService.getWalletSummary(),
  });
  const payoutsQuery = useQuery({
    queryKey: ["r4-payouts"],
    queryFn: () => recruiterService.listPayouts(),
  });
  const commissionsQuery = useQuery({
    queryKey: ["r4-commissions"],
    queryFn: () => recruiterService.listCommissions(),
  });
  const ledgerQuery = useQuery({
    queryKey: ["r4-ledger"],
    queryFn: () => recruiterService.listWalletLedger(),
  });
  const stubsQuery = useQuery({
    queryKey: ["r4-tax-stubs"],
    queryFn: () => recruiterService.listTaxStubs(),
  });
  const leadsQuery = useQuery({
    queryKey: ["r3-recruits"],
    queryFn: () => recruiterService.listRecruits(),
  });
  const referralsQuery = useQuery({
    queryKey: ["r4-referrals"],
    queryFn: () => recruiterService.listReferrals(),
  });

  const summary: WalletSummary = summaryQuery.data ?? MOCK_WALLET_SUMMARY;
  const payouts: PayoutEntry[] = payoutsQuery.data ?? [];
  const commissions: CommissionEntry[] = commissionsQuery.data ?? [];
  const ledger: WalletLedgerEntry[] = ledgerQuery.data ?? [];
  const stubs: TaxStubRecord[] = stubsQuery.data ?? [];
  const leads: RecruitLead[] = leadsQuery.data ?? [];
  const referrals: ReferralEntry[] = referralsQuery.data ?? [];

  /* ── Local UI state ── */
  const [currency, setCurrency] = useState<DisplayCurrency>("KES");
  const [breakdownView, setBreakdownView] = useState<"actual" | "projected">("actual");
  const [curveRange, setCurveRange] = useState<"6m" | "10m" | "ytd">("10m");
  const [showActualLine, setShowActualLine] = useState(true);
  const [showProjectedLine, setShowProjectedLine] = useState(true);
  const [payoutChannelFilter, setPayoutChannelFilter] = useState<"all" | "mpesa" | "bank" | "wallet">("all");
  const [payoutStatusFilter, setPayoutStatusFilter] = useState<"all" | "completed" | "simulated" | "processing">("all");
  const [creditTriggerFilter, setCreditTriggerFilter] = useState<"all" | "solid" | "recurring" | "referral">("all");
  const [creditStatusFilter, setCreditStatusFilter] = useState<"all" | "credited" | "pending" | "projected">("all");
  const [quickRail, setQuickRail] = useState<"mpesa" | "bank">("mpesa");
  const [quickAmount, setQuickAmount] = useState("1500");
  const [flashWallet, setFlashWallet] = useState(false);
  const [flashPayoutId, setFlashPayoutId] = useState<{ id: string; kind: "received" | "approved" } | null>(null);
  const [flashCreditId, setFlashCreditId] = useState<string | null>(null);

  /* ── Deep-link overlays ── */
  const withdrawOpen = urlParams.withdraw === "1";
  const activeModal = urlParams.modal ?? "";
  const activeDrawer = urlParams.drawer ?? "";
  const payoutParam = urlParams.payout ?? "";
  const creditParam = urlParams.credit ?? "";
  const targetParam = urlParams.target ?? "";
  const stubParam = urlParams.stub ?? "";

  const payoutDrawerItem = useMemo(
    () => (payoutParam && !withdrawOpen && !activeModal ? payouts.find((p) => p.id === payoutParam || p.ref === payoutParam) ?? null : null),
    [payoutParam, withdrawOpen, activeModal, payouts]
  );
  const creditDrawerItem = useMemo(
    () => (creditParam && !withdrawOpen && !activeModal ? commissions.find((c) => c.id === creditParam) ?? null : null),
    [creditParam, withdrawOpen, activeModal, commissions]
  );
  const targetPayout = useMemo(
    () => payouts.find((p) => p.id === (targetParam || payoutParam)) ?? null,
    [payouts, targetParam, payoutParam]
  );
  const targetStub = useMemo(
    () => stubs.find((s) => s.periodCode === stubParam) ?? null,
    [stubs, stubParam]
  );

  const openWithdraw = (step = 1) =>
    setUrlParams({ withdraw: "1", step: String(step), modal: null, drawer: null, payout: null, credit: null });
  const closeWithdraw = () => setUrlParams({ withdraw: null, step: null });
  const openModal = (modal: string, extra: Record<string, string> = {}) =>
    setUrlParams({ modal, target: extra.target ?? null, stub: extra.stub ?? null, withdraw: null, drawer: null });
  const closeModal = () => setUrlParams({ modal: null, target: null, stub: null });
  const openDrawer = (drawer: "ledger" | "projected" | "change-requests", tab?: string) =>
    setUrlParams({ drawer, tab: tab ?? null, modal: null, withdraw: null, payout: null, credit: null });
  const closeDrawer = () => setUrlParams({ drawer: null, tab: null });
  const openPayoutDrawer = (id: string, tab = "receipt") =>
    setUrlParams({ payout: id, tab, credit: null, modal: null, drawer: null, withdraw: null });
  const openCreditDrawer = (id: string, tab = "details") =>
    setUrlParams({ credit: id, tab, payout: null, modal: null, drawer: null, withdraw: null });

  const triggerWalletFlash = () => {
    setFlashWallet(true);
    window.setTimeout(() => setFlashWallet(false), 1100);
  };

  /* ── Derived metrics ── */
  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId) ?? KENYA_BANKS[0];
  const mpesaMasked = maskPhone(draft.mpesaPhone || "+254712849201");
  const acctMasked = maskAccount(draft.bankAccountNumber || "128492044821");

  const activeLeads = useMemo(() => leads.filter((l) => !l.archived), [leads]);
  const solidCount = activeLeads.filter((l) => l.status === "solid").length;
  const abroadActiveCount = activeLeads.filter(
    (l) => l.targetRegion !== "local" && (l.status === "solid" || l.status === "onboarded")
  ).length;
  const pendingActiveLeads = activeLeads.filter(
    (l) => !l.commissioned && ["new", "pending", "active", "onboarded"].includes(l.status)
  );
  const inactiveLeads = activeLeads.filter((l) => l.status === "inactive");
  const projectedPipelineKes = pendingActiveLeads.length * 500;
  const projectedInactiveKes = inactiveLeads.length * 500;
  const referredActiveClients = referrals.reduce((s, r) => s + r.activeClientsBrought, 0);

  // S3 stream breakdown totals from commissions ledger
  const streamTotals = useMemo(() => {
    const credited = commissions.filter((c) => c.status === "credited");
    const projected = commissions.filter((c) => c.status !== "credited");
    const sumBy = (list: CommissionEntry[], trig: CommissionEntry["trigger"]) =>
      list.filter((c) => c.trigger === trig).reduce((s, c) => s + c.amountKes, 0);
    const actualHead = sumBy(credited, "solid");
    const actualRec = sumBy(credited, "recurring");
    const actualRef = sumBy(credited, "referral");
    const projHead = Math.max(projectedPipelineKes, sumBy(projected, "solid"));
    const projRec = Math.max(abroadActiveCount * 350, sumBy(projected, "recurring"));
    const projRef = referredActiveClients * 50;
    return {
      actual: { head: actualHead, rec: actualRec, ref: actualRef, total: actualHead + actualRec + actualRef },
      projected: { head: projHead, rec: projRec, ref: projRef, total: projHead + projRec + projRef },
    };
  }, [commissions, projectedPipelineKes, abroadActiveCount, referredActiveClients]);

  const activeStreams = streamTotals[breakdownView];
  const shareHeadPct = activeStreams.total ? Math.round((activeStreams.head / activeStreams.total) * 100) : 0;
  const shareRecPct = activeStreams.total ? Math.round((activeStreams.rec / activeStreams.total) * 100) : 0;
  const shareRefPct = activeStreams.total ? Math.max(0, 100 - shareHeadPct - shareRecPct) : 0;

  // S4 curve slice
  const curveSlice = useMemo(() => {
    if (curveRange === "6m") return { points: WALLET_EARNINGS_HISTORY.slice(0, 6), until: 5 };
    if (curveRange === "ytd") return { points: WALLET_EARNINGS_HISTORY.slice(4, 10), until: 1 };
    return { points: WALLET_EARNINGS_HISTORY, until: 5 };
  }, [curveRange]);

  // S5 filtered payouts
  const filteredPayouts = useMemo(() => {
    return payouts.filter((p) => {
      if (payoutChannelFilter !== "all" && p.channel !== payoutChannelFilter) return false;
      if (payoutStatusFilter !== "all" && p.status !== payoutStatusFilter) return false;
      return true;
    });
  }, [payouts, payoutChannelFilter, payoutStatusFilter]);

  // S6 filtered commissions
  const filteredCommissions = useMemo(() => {
    return commissions.filter((c) => {
      if (creditTriggerFilter !== "all" && c.trigger !== creditTriggerFilter) return false;
      if (creditStatusFilter !== "all" && c.status !== creditStatusFilter) return false;
      return true;
    });
  }, [commissions, creditTriggerFilter, creditStatusFilter]);

  // S8 YTD tax totals
  const ytdTax = useMemo(() => {
    const gross = stubs.reduce((s, r) => s + r.grossCommissionsKes, 0);
    const wht = stubs.reduce((s, r) => s + r.whtEstimateKes, 0);
    const net = stubs.reduce((s, r) => s + r.netPayoutKes, 0);
    return { gross, wht, net };
  }, [stubs]);

  const dailyRemaining = Math.max(0, summary.dailyLimitKes - summary.dailyUsedKes);
  const dailyUsedPct = Math.min(100, Math.round((summary.dailyUsedKes / summary.dailyLimitKes) * 100));
  const quickFee = quickRail === "bank" ? 50 : 0;
  const quickNum = Number(quickAmount);
  const quickNet = Number.isFinite(quickNum) && quickNum > quickFee ? quickNum - quickFee : 0;

  /* ── S5 Payouts Columns ── */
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
            <div className="small fw-medium wm-tabular">{fmtDate(row.original.date)}</div>
            <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
              {relativeTime(row.original.date)}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "amountKes",
        header: "Amount",
        meta: { label: "Amount", numeric: true },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <MoneyBadge amount={row.original.amountKes} tone={row.original.status === "completed" ? "positive" : "accent"} />
            {(row.original.feeKes ?? 0) > 0 && (
              <div className="text-secondary" style={{ fontSize: "0.68rem" }}>
                Fee {kes(row.original.feeKes ?? 0)}
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "model",
        header: "Model",
        meta: { label: "Model" },
        cell: ({ row }) => (
          <span className="wm-chip text-capitalize" style={{ background: "var(--surface-2)", color: "var(--text-secondary)" }}>
            {(row.original.model ?? "per-head").replace("-", " ")}
          </span>
        ),
      },
      {
        accessorKey: "channel",
        header: "Channel",
        meta: { label: "Channel" },
        cell: ({ row }) => {
          const p = row.original;
          const icon = p.channel === "mpesa" ? "bi-phone-fill text-success" : p.channel === "bank" ? "bi-bank2 text-primary" : "bi-wallet2 text-secondary";
          return (
            <div className="text-end text-md-start">
              <div className="small fw-semibold">
                <i className={`bi ${icon} me-1`} />
                {p.channel === "mpesa" ? "M-Pesa B2C" : p.channel === "bank" ? "Bank EFT" : "Wallet"}
              </div>
              <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                {p.destination}
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "ref",
        header: "Reference",
        meta: { label: "Ref" },
        cell: ({ row }) => (
          <button
            type="button"
            className="wm-ref-btn"
            onClick={() => openPayoutDrawer(row.original.id)}
          >
            {row.original.ref}
          </button>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { label: "Status" },
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="d-flex align-items-center gap-1 justify-content-end justify-content-md-start flex-wrap">
              <span
                className={`wm-st-chip ${
                  p.status === "completed"
                    ? "wm-st-chip--ok"
                    : p.status === "processing"
                    ? "wm-st-chip--proc"
                    : "wm-st-chip--sim"
                }`}
              >
                <i
                  className={`bi ${
                    p.status === "completed"
                      ? "bi-check-circle-fill"
                      : p.status === "processing"
                      ? "bi-arrow-repeat"
                      : "bi-cpu"
                  }`}
                />
                {p.status === "simulated" ? "SIMULATED" : p.status}
              </span>
              {p.disputed && (
                <span className="wm-st-chip wm-st-chip--disp">
                  <i className="bi bi-flag-fill" />
                  Disputed
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "receipt",
        header: "Receipt",
        enableSorting: false,
        meta: { label: "Receipt" },
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="d-inline-flex align-items-center gap-1">
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                onClick={() => openPayoutDrawer(p.id, "receipt")}
              >
                <i className="bi bi-receipt" />
                <span className="d-none d-lg-inline">View</span>
              </button>
              <ActionsMenu
                ariaLabel={`Actions for payout ${p.ref}`}
                items={[
                  {
                    label: "Open receipt drawer",
                    icon: "bi-receipt",
                    tone: "primary",
                    onClick: () => openPayoutDrawer(p.id, "receipt"),
                  },
                  {
                    label: "Copy reference",
                    icon: "bi-clipboard",
                    onClick: () => {
                      navigator.clipboard?.writeText(p.ref).catch(() => {});
                      pushToast("success", "Reference copied", p.ref);
                    },
                  },
                  {
                    label: "Inspect ledger posting",
                    icon: "bi-journal-text",
                    onClick: () => openPayoutDrawer(p.id, "ledger"),
                  },
                  ...(p.status !== "completed"
                    ? [
                        {
                          label: "Simulate webhook settled",
                          icon: "bi-check2-circle",
                          note: "SIMULATED · Clears pending hold",
                          onClick: () => openModal("settle-payout", { target: p.id }),
                        },
                      ]
                    : []),
                  {
                    label: "Dispute / flag payout",
                    icon: "bi-flag",
                    tone: "danger",
                    note: "Requires reason → R-8 Support",
                    onClick: () => openModal("dispute", { target: p.id }),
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

  /* ── S6 Commission Credits Columns ── */
  const commissionColumns = useMemo<
    (ColumnDef<CommissionEntry, unknown> & { meta?: { label?: string; numeric?: boolean } })[]
  >(
    () => [
      {
        accessorKey: "date",
        header: "Date (EAT)",
        meta: { label: "Date" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <div className="small fw-medium wm-tabular">{fmtDate(row.original.date)}</div>
            <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
              {row.original.cycleLabel ?? "Feb 2026"}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "recruitName",
        header: "Recruit / Source",
        meta: { label: "Source" },
        cell: ({ row }) => (
          <div className="text-end text-md-start">
            <button
              type="button"
              className="btn btn-link p-0 fw-semibold small text-decoration-none text-start"
              onClick={() => openCreditDrawer(row.original.id)}
            >
              {row.original.recruitName}
            </button>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
              {row.original.recruitId} · {row.original.country ?? "Kenya"}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "trigger",
        header: "Trigger",
        meta: { label: "Trigger" },
        cell: ({ row }) => {
          const t = row.original.trigger;
          const cls = t === "solid" ? "wm-trig--solid" : t === "recurring" ? "wm-trig--recurring" : "wm-trig--referral";
          const label = t === "solid" ? "Solid · 500" : t === "recurring" ? "Recurring · /mo" : "Referral · 50×";
          return <span className={`wm-st-chip ${cls}`}>{label}</span>;
        },
      },
      {
        accessorKey: "region",
        header: "Region",
        meta: { label: "Region" },
        cell: ({ row }) => (row.original.region ? <RegionBadge region={row.original.region} /> : <span className="text-secondary small">—</span>),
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
        accessorKey: "status",
        header: "Status",
        meta: { label: "Status" },
        cell: ({ row }) => {
          const st = row.original.status;
          const cls = st === "credited" ? "wm-st-chip--ok" : st === "pending" ? "wm-st-chip--pend" : "wm-st-chip--proj";
          return (
            <span className={`wm-st-chip ${cls} text-capitalize`}>
              {st === "credited" ? "Credited" : st === "pending" ? "Pending batch" : "Projected"}
            </span>
          );
        },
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
              ariaLabel={`Actions for commission ${c.id}`}
              items={[
                {
                  label: "Inspect credit drawer",
                  icon: "bi-window-sidebar",
                  tone: "primary",
                  onClick: () => openCreditDrawer(c.id, "details"),
                },
                ...(c.recruitId.startsWith("WM-LEAD")
                  ? [
                      {
                        label: "Open recruit in R-3",
                        icon: "bi-person-badge",
                        onClick: () => onNavigate("/recruiter/recruits", { lead: c.recruitId }),
                      },
                    ]
                  : [
                      {
                        label: "Open R-5 Referrals",
                        icon: "bi-share-fill",
                        onClick: () => onNavigate("/recruiter/referrals"),
                      },
                    ]),
                {
                  label: "Copy reference",
                  icon: "bi-clipboard",
                  onClick: () => {
                    navigator.clipboard?.writeText(`${c.id} · ${c.ref}`).catch(() => {});
                    pushToast("success", "Commission ref copied", c.id);
                  },
                },
              ]}
            />
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <div className="page-recr-wallet">
      {/* ══ S1 — WALLET CARD (balance KES · pending payouts · projected earnings · wallet ID) ══ */}
      <section aria-labelledby="r4-wallet-heading" className={`wm-wallet-hero mb-4 ${flashWallet ? "wm-flash-received" : ""}`}>
        <div className="row g-4 align-items-center">
          <div className="col-12 col-xl-6">
            <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span className="wm-wallet-hero__pill">
                <i className="bi bi-wallet2" />
                R-4 · Payment Wallet
              </span>
              <button
                type="button"
                className="wm-wallet-id-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(summary.walletId).catch(() => {});
                  pushToast("success", "Wallet ID copied", summary.walletId);
                }}
                title="Copy Wallet ID"
              >
                <i className="bi bi-fingerprint" />
                {summary.walletId}
                <i className="bi bi-clipboard small opacity-75" />
              </button>
              <label className="visually-hidden" htmlFor="r4-fx">Display currency</label>
              <select
                id="r4-fx"
                className="wm-currency-select"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as DisplayCurrency)}
                title="Indicative display currency (settlement is always in KES)"
              >
                {(Object.keys(DISPLAY_FX_RATES) as DisplayCurrency[]).map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>

            <h1 id="r4-wallet-heading" className="visually-hidden">Recruiter Payment Wallet</h1>
            <div className="text-white-50 small fw-semibold text-uppercase mt-2" style={{ letterSpacing: "0.06em" }}>
              Available Balance (Actual Credited)
            </div>

            {summaryQuery.isLoading ? (
              <div className="placeholder-glow my-2">
                <span className="placeholder col-6" style={{ height: 42, borderRadius: 8 }} />
              </div>
            ) : (
              <>
                <div className="wm-balance-figure mt-1">
                  <CountUpKes value={summary.availableBalanceKes} />
                </div>
                <div className="text-white-50 small wm-tabular mt-1 d-flex align-items-center gap-2 flex-wrap">
                  {currency !== "KES" && (
                    <span className="fw-semibold" style={{ color: "var(--brand-accent)" }}>
                      {formatConverted(summary.availableBalanceKes, currency)} (indicative) ·
                    </span>
                  )}
                  <span>
                    Lifetime credited: <strong className="text-white">{kes(summary.lifetimeCreditedKes)}</strong>
                  </span>
                  <span>·</span>
                  <span>
                    Next cycle: <strong className="text-white">{fmtDate(summary.nextCycleDate)}</strong>
                  </span>
                </div>
              </>
            )}

            <div className="d-flex gap-2 flex-wrap mt-3">
              <button
                type="button"
                className="wm-btn wm-btn-accent"
                onClick={() => openWithdraw(1)}
              >
                <i className="bi bi-arrow-up-right-circle-fill" />
                Withdraw (PIN + 2FA)
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-secondary"
                onClick={() => openDrawer("ledger")}
              >
                <i className="bi bi-journal-text" />
                Ledger ({ledger.length})
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-ghost text-white border-white border-opacity-25"
                onClick={() => openModal("tax-export")}
              >
                <i className="bi bi-file-earmark-arrow-down" />
                Tax Stub
              </button>
            </div>
          </div>

          <div className="col-12 col-xl-6">
            <div className="row row-cols-1 row-cols-sm-3 g-2">
              <div className="col">
                <button
                  type="button"
                  className="wm-wallet-subcard"
                  onClick={() => {
                    setPayoutStatusFilter("simulated");
                    document.getElementById("r4-payouts-section")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <span className="wm-wallet-subcard__label">Pending Payouts</span>
                  <span className="wm-wallet-subcard__value wm-wallet-subcard__value--gold">
                    <CountUpKes value={summary.pendingPayoutsKes} />
                  </span>
                  <span className="wm-wallet-subcard__sub">
                    {payouts.filter((p) => p.status !== "completed").length} awaiting settle →
                  </span>
                </button>
              </div>
              <div className="col">
                <button
                  type="button"
                  className="wm-wallet-subcard"
                  onClick={() => openDrawer("projected", "pipeline")}
                >
                  <span className="wm-wallet-subcard__label">Projected (Active)</span>
                  <span className="wm-wallet-subcard__value">
                    <CountUpKes value={projectedPipelineKes} />
                  </span>
                  <span className="wm-wallet-subcard__sub">
                    {pendingActiveLeads.length} pending/active × 500 →
                  </span>
                </button>
              </div>
              <div className="col">
                <button
                  type="button"
                  className="wm-wallet-subcard"
                  onClick={() => openDrawer("projected", "inactive")}
                >
                  <span className="wm-wallet-subcard__label">Projected (Inactive)</span>
                  <span className="wm-wallet-subcard__value">
                    <CountUpKes value={projectedInactiveKes} />
                  </span>
                  <span className="wm-wallet-subcard__sub">
                    {inactiveLeads.length} dormant · re-engage →
                  </span>
                </button>
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-3">
              <button
                type="button"
                className="wm-sync-pill"
                onClick={() => openModal("reconcile")}
              >
                <span className="wm-sync-dot wm-pulse" />
                Ledger {summary.reconciliationStatus} · Δ KES 0
              </button>
              <span className="text-white-50" style={{ fontSize: "0.72rem" }}>
                Model: <strong className="text-white">{draft.commissionModel === "per-head" ? "Per-Head (500 KES)" : "Recurring (350/mo)"}</strong> ·{" "}
                {draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Cycle"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Overlay Tools Bar */}
      <div className="d-flex align-items-center gap-2 flex-wrap mb-4">
        <button type="button" className="wm-tool-pill" onClick={() => openModal("simulate-credit")}>
          <i className="bi bi-sparkles text-warning" />
          Simulate Credit (+KES)
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openModal("model-compare")}>
          <i className="bi bi-calculator text-primary" />
          Compare Models
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openModal("limits")}>
          <i className="bi bi-speedometer2 text-success" />
          Limits &amp; Fees
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openModal("schedule")}>
          <i className="bi bi-calendar-event text-secondary" />
          Payout Schedule
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openDrawer("change-requests")}>
          <i className="bi bi-shield-lock text-warning" />
          Change Requests ({changeRequests.length})
        </button>
        <button type="button" className="wm-tool-pill ms-auto" onClick={() => openModal("set-pin")}>
          <i className="bi bi-key text-primary" />
          {draft.walletPinSet ? "Wallet PIN ••••" : "Set Wallet PIN"}
        </button>
      </div>

      {/* ══ S2 — PAYMENT DETAILS (LOCKED) ══ */}
      <section aria-labelledby="r4-payment-heading" className="wm-locked-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-start justify-content-between flex-wrap gap-3 mb-3">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
              <span className="wm-lock-badge">
                <i className="bi bi-lock-fill" />
                Locked Since R-1
              </span>
              <h2 id="r4-payment-heading" className="h6 fw-bold mb-0">
                S2 · Settlement Payment Details
              </h2>
            </div>
            <span className="text-secondary small">
              Submitted once during onboarding. Read-only here to prevent silent redirection of your commissions.
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button
              type="button"
              className="wm-btn wm-btn-navy wm-btn-sm"
              onClick={() => openModal("change-request")}
            >
              <i className="bi bi-arrow-left-right" />
              Request admin to change →
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-ghost wm-btn-sm"
              onClick={() => onNavigate("/recruiter/settings")}
            >
              Open R-9 Settings →
            </button>
          </div>
        </div>

        <div className="row g-2 mb-3">
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">
                M-Pesa B2C Line <i className="bi bi-lock-fill" />
              </div>
              <div className="wm-locked-field__val wm-tabular">{mpesaMasked}</div>
              <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Primary rail · Safaricom Daraja</div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">
                Bank Settlement <i className="bi bi-lock-fill" />
              </div>
              <div className="wm-locked-field__val wm-tabular">
                {bank.name} · {acctMasked}
              </div>
              <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                Paybill {bank.paybill} · SWIFT {bank.swift}
              </div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">
                Account Holder <i className="bi bi-lock-fill" />
              </div>
              <div className="wm-locked-field__val">{draft.bankAccountName || draft.fullName}</div>
              <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Matched to Kenyan National ID</div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">
                Payment Form <i className="bi bi-lock-fill" />
              </div>
              <div className="wm-locked-field__val">
                {draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Batch Cycle"}
              </div>
              <button
                type="button"
                className="btn btn-link p-0 text-decoration-none"
                style={{ fontSize: "0.72rem" }}
                onClick={() => openModal("schedule")}
              >
                Next batch: {fmtDate(summary.nextCycleDate)} →
              </button>
            </div>
          </div>
        </div>

        <div className="wm-lock-notice d-flex align-items-center justify-content-between flex-wrap gap-2">
          <span>
            <i className="bi bi-shield-check me-1" />
            <strong>Change rule:</strong> Submit a written reason + 6-digit SMS OTP. Your existing line stays active until Admin approves.
          </span>
          {changeRequests.length > 0 && (
            <button
              type="button"
              className="btn btn-link btn-sm p-0 fw-bold text-decoration-none"
              style={{ color: "inherit" }}
              onClick={() => openDrawer("change-requests")}
            >
              {changeRequests.length} queued request{changeRequests.length === 1 ? "" : "s"} →
            </button>
          )}
        </div>
      </section>

      {/* ══ S3 — EARNINGS BREAKDOWN (per-head 500 + recurring + referral 50; per-line) ══ */}
      <section aria-labelledby="r4-breakdown-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r4-breakdown-heading" className="h6 fw-bold mb-0">
              S3 · Earnings Breakdown by Stream
            </h2>
            <span className="text-secondary small">
              Per-head 500 KES × solid + monthly recurring × abroad-active + referral 50 KES × referred active clients
            </span>
          </div>
          <div className="wm-mini-tabs" role="tablist" aria-label="Breakdown mode">
            <button
              type="button"
              role="tab"
              aria-selected={breakdownView === "actual"}
              className={`wm-mini-tab ${breakdownView === "actual" ? "is-active" : ""}`}
              onClick={() => setBreakdownView("actual")}
            >
              Actual Credited
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={breakdownView === "projected"}
              className={`wm-mini-tab ${breakdownView === "projected" ? "is-active" : ""}`}
              onClick={() => setBreakdownView("projected")}
            >
              Projected Pipeline
            </button>
          </div>
        </div>

        <div className="row row-cols-1 row-cols-md-3 g-3 mb-3">
          <div className="col">
            <div className="wm-stream-card wm-stream-card--head">
              <div className="d-flex justify-content-between align-items-center">
                <span className="small fw-bold text-uppercase text-secondary">Per-Head (Solid)</span>
                <span className="wm-st-chip wm-trig--solid">500 KES / head</span>
              </div>
              <div className="wm-stream-card__amount">{kes(activeStreams.head)}</div>
              <div className="text-secondary small wm-tabular">
                {breakdownView === "actual"
                  ? `${solidCount} solid client${solidCount === 1 ? "" : "s"} vested (${shareHeadPct}% share)`
                  : `${pendingActiveLeads.length} pending/active × ${kes(500)} (${shareHeadPct}% share)`}
              </div>
            </div>
          </div>

          <div className="col">
            <div className="wm-stream-card wm-stream-card--rec">
              <div className="d-flex justify-content-between align-items-center">
                <span className="small fw-bold text-uppercase text-secondary">Monthly Recurring</span>
                <span className="wm-st-chip wm-trig--recurring">350 KES / mo</span>
              </div>
              <div className="wm-stream-card__amount">{kes(activeStreams.rec)}</div>
              <div className="text-secondary small wm-tabular">
                {abroadActiveCount} abroad-active client{abroadActiveCount === 1 ? "" : "s"} ({shareRecPct}% share)
              </div>
            </div>
          </div>

          <div className="col">
            <div className="wm-stream-card wm-stream-card--ref">
              <div className="d-flex justify-content-between align-items-center">
                <span className="small fw-bold text-uppercase text-secondary">Referral Bonus</span>
                <span className="wm-st-chip wm-trig--referral">50 KES / client</span>
              </div>
              <div className="wm-stream-card__amount">{kes(activeStreams.ref)}</div>
              <div className="text-secondary small wm-tabular">
                {referredActiveClients} active client{referredActiveClients === 1 ? "" : "s"} via referred agents ({shareRefPct}% share)
              </div>
            </div>
          </div>
        </div>

        {/* Proportional composition bar */}
        <div className="wm-share-bar mb-2" aria-label="Commission stream share">
          <div className="wm-share-seg--head" style={{ width: `${shareHeadPct}%` }} title={`Per-Head ${shareHeadPct}%`} />
          <div className="wm-share-seg--rec" style={{ width: `${shareRecPct}%` }} title={`Recurring ${shareRecPct}%`} />
          <div className="wm-share-seg--ref" style={{ width: `${shareRefPct}%` }} title={`Referral ${shareRefPct}%`} />
        </div>
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 small mb-3">
          <span className="text-secondary">
            Total ({breakdownView === "actual" ? "credited entries" : "expected if pipeline converts"}):{" "}
            <strong className="text-primary wm-tabular">{kes(activeStreams.total)}</strong>
          </span>
          <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => openModal("model-compare")}>
            Compare 12-month Per-Head vs Recurring →
          </button>
        </div>

        <CommissionBreakdown
          selectedModel={draft.commissionModel}
          solidCount={solidCount}
          abroadActiveCount={abroadActiveCount}
          referralActiveClients={referredActiveClients}
        />
      </section>

      {/* ══ S4 — PROJECTED vs ACTUAL CURVE ══ */}
      <section aria-labelledby="r4-curve-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r4-curve-heading" className="h6 fw-bold mb-0">
              S4 · Projected vs Actual Earnings Curve
            </h2>
            <span className="text-secondary small">
              Projected = expected from pending/active recruits · Actual = credited to ledger (os-draw)
            </span>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <div className="wm-mini-tabs" role="tablist" aria-label="Curve range">
              {([
                { id: "6m", label: "6M Actual" },
                { id: "10m", label: "10M + Forecast" },
                { id: "ytd", label: "2026 YTD" },
              ] as const).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={curveRange === r.id}
                  className={`wm-mini-tab ${curveRange === r.id ? "is-active" : ""}`}
                  onClick={() => setCurveRange(r.id)}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("curve")}>
              <i className="bi bi-arrows-angle-expand" />
              Expand
            </button>
          </div>
        </div>

        <EarningsCurve
          points={curveSlice.points}
          height={235}
          showActual={showActualLine}
          showProjected={showProjectedLine}
          actualUntilIndex={curveSlice.until}
        />

        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-3">
          <div className="wm-legend">
            <label className="d-inline-flex align-items-center gap-2" style={{ cursor: "pointer" }}>
              <input
                type="checkbox"
                className="form-check-input m-0"
                checked={showActualLine}
                onChange={(e) => setShowActualLine(e.target.checked)}
              />
              <span className="wm-legend__swatch wm-legend__swatch--gold" />
              Actual credited
            </label>
            <label className="d-inline-flex align-items-center gap-2" style={{ cursor: "pointer" }}>
              <input
                type="checkbox"
                className="form-check-input m-0"
                checked={showProjectedLine}
                onChange={(e) => setShowProjectedLine(e.target.checked)}
              />
              <span className="wm-legend__swatch wm-legend__swatch--dashed" />
              Projected forecast
            </label>
          </div>
          <span className="small text-secondary wm-tabular">
            Hover any month to inspect exact KES values
          </span>
        </div>
      </section>

      {/* ══ S5 — PAYOUTS TABLE ══ */}
      <section id="r4-payouts-section" aria-labelledby="r4-payouts-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r4-payouts-heading" className="h6 fw-bold mb-0">
              S5 · Payouts History ({filteredPayouts.length})
            </h2>
            <span className="text-secondary small">
              Date · amount · model · channel · ref · status · receipt — tables collapse to cards below md
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <select
              className="wm-select py-1 px-2"
              style={{ width: "auto", fontSize: "0.8rem" }}
              aria-label="Filter payouts by channel"
              value={payoutChannelFilter}
              onChange={(e) => setPayoutChannelFilter(e.target.value as typeof payoutChannelFilter)}
            >
              <option value="all">All channels</option>
              <option value="mpesa">M-Pesa B2C</option>
              <option value="bank">Bank EFT</option>
              <option value="wallet">Wallet sweep</option>
            </select>
            <select
              className="wm-select py-1 px-2"
              style={{ width: "auto", fontSize: "0.8rem" }}
              aria-label="Filter payouts by status"
              value={payoutStatusFilter}
              onChange={(e) => setPayoutStatusFilter(e.target.value as typeof payoutStatusFilter)}
            >
              <option value="all">All statuses</option>
              <option value="completed">Completed</option>
              <option value="simulated">SIMULATED (Pending)</option>
              <option value="processing">Processing</option>
            </select>
          </div>
        </div>

        {payoutsQuery.isLoading ? (
          <div className="d-flex flex-column gap-2 placeholder-glow">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="wm-card-muted p-3 rounded-3" />
            ))}
          </div>
        ) : (
          <DataTable
            data={filteredPayouts}
            columns={payoutColumns}
            searchPlaceholder="Search payout ref, destination, model…"
            filterKeys={["ref", "destination", "model", "channel", "status"]}
            tableAriaLabel="Recruiter payouts table"
            getRowClassName={(row) => {
              if (!flashPayoutId || flashPayoutId.id !== row.id) return "";
              return flashPayoutId.kind === "received" ? "wm-flash-received" : "wm-flash-approved";
            }}
            emptyNode={
              <EmptyState
                icon="bi-receipt-cutoff"
                title="No payouts match this filter"
                description="Reset the channel/status filter or trigger a simulated withdrawal."
                actionLabel="Reset filters"
                onAction={() => {
                  setPayoutChannelFilter("all");
                  setPayoutStatusFilter("all");
                }}
              />
            }
          />
        )}
      </section>

      {/* ══ S6 — COMMISSION CREDITS ══ */}
      <section aria-labelledby="r4-credits-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r4-credits-heading" className="h6 fw-bold mb-0">
              S6 · Commission Credits ({filteredCommissions.length})
            </h2>
            <span className="text-secondary small">
              KES 500 credited when a recruit turns solid (gold flash) · monthly recurring for abroad clients · KES 50 referrals
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap align-items-center">
            <select
              className="wm-select py-1 px-2"
              style={{ width: "auto", fontSize: "0.8rem" }}
              aria-label="Filter credits by trigger"
              value={creditTriggerFilter}
              onChange={(e) => setCreditTriggerFilter(e.target.value as typeof creditTriggerFilter)}
            >
              <option value="all">All triggers</option>
              <option value="solid">Solid (500 KES)</option>
              <option value="recurring">Recurring (350/mo)</option>
              <option value="referral">Referral (50×)</option>
            </select>
            <select
              className="wm-select py-1 px-2"
              style={{ width: "auto", fontSize: "0.8rem" }}
              aria-label="Filter credits by status"
              value={creditStatusFilter}
              onChange={(e) => setCreditStatusFilter(e.target.value as typeof creditStatusFilter)}
            >
              <option value="all">All states</option>
              <option value="credited">Credited</option>
              <option value="pending">Pending batch</option>
              <option value="projected">Projected</option>
            </select>
            <button
              type="button"
              className="wm-btn wm-btn-accent wm-btn-sm"
              onClick={() => openModal("simulate-credit")}
            >
              <i className="bi bi-plus-circle" />
              Simulate Credit
            </button>
          </div>
        </div>

        {commissionsQuery.isLoading ? (
          <div className="d-flex flex-column gap-2 placeholder-glow">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="wm-card-muted p-3 rounded-3" />
            ))}
          </div>
        ) : (
          <DataTable
            data={filteredCommissions}
            columns={commissionColumns}
            searchPlaceholder="Search recruit name, ref, country…"
            filterKeys={["recruitName", "recruitId", "ref", "country", "trigger", "status"]}
            tableAriaLabel="Commission credits table"
            getRowClassName={(row) => (flashCreditId === row.id ? "wm-flash-received" : "")}
            emptyNode={
              <EmptyState
                icon="bi-award"
                title="No commission credits match"
                description="Try clearing the trigger/status filters or simulate a solid commission credit."
                actionLabel="Clear filters"
                onAction={() => {
                  setCreditTriggerFilter("all");
                  setCreditStatusFilter("all");
                }}
              />
            }
          />
        )}
      </section>

      {/* ══ S7 — WITHDRAW (Inline quick-launch + 4-step PIN + 2FA wizard) ══ */}
      <section aria-labelledby="r4-withdraw-heading" className="wm-withdraw-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
              <h2 id="r4-withdraw-heading" className="h6 fw-bold mb-0">
                S7 · Withdraw Funds (M-Pesa / Bank)
              </h2>
              <SimulatedBadge label="Wallet PIN + 2FA · SIMULATED" />
            </div>
            <span className="text-secondary small">
              Prefill amount &amp; locked rail below, then complete Wallet PIN + 6-digit SMS OTP inside the secure 4-step wizard.
            </span>
          </div>
          <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openModal("limits")}>
            Limits &amp; fees →
          </button>
        </div>

        <div className="row g-3 align-items-stretch">
          <div className="col-12 col-xl-8">
            <div className="row g-2 mb-3">
              <div className="col-12 col-sm-6">
                <button
                  type="button"
                  className={`wm-rail-tile ${quickRail === "mpesa" ? "is-selected" : ""}`}
                  onClick={() => setQuickRail("mpesa")}
                >
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-bold small"><i className="bi bi-phone-fill text-success me-1" />M-Pesa B2C</span>
                    <span className="small text-success fw-semibold">KES 0 fee</span>
                  </div>
                  <div className="text-secondary wm-tabular small mt-1">{mpesaMasked} (Locked)</div>
                </button>
              </div>
              <div className="col-12 col-sm-6">
                <button
                  type="button"
                  className={`wm-rail-tile ${quickRail === "bank" ? "is-selected" : ""}`}
                  onClick={() => setQuickRail("bank")}
                >
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-bold small"><i className="bi bi-bank2 text-primary me-1" />Bank EFT</span>
                    <span className="small text-secondary fw-semibold">KES 50 fee</span>
                  </div>
                  <div className="text-secondary wm-tabular small mt-1">{bank.name.split(" ")[0]} · {acctMasked}</div>
                </button>
              </div>
            </div>

            <div className="row g-2 align-items-end">
              <div className="col-12 col-sm-6">
                <label className="wm-form-label" htmlFor="r4-qamt">Amount (KES)</label>
                <input
                  id="r4-qamt"
                  type="number"
                  min={quickRail === "bank" ? 1000 : 500}
                  step={50}
                  className="wm-input wm-tabular fw-bold"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                />
              </div>
              <div className="col-12 col-sm-6 d-flex flex-wrap gap-1">
                {[500, 1000, 2000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className="wm-preset-btn"
                    disabled={v < (quickRail === "bank" ? 1000 : 500) || v > summary.availableBalanceKes}
                    onClick={() => setQuickAmount(String(v))}
                  >
                    {kes(v)}
                  </button>
                ))}
                <button
                  type="button"
                  className="wm-preset-btn"
                  disabled={summary.availableBalanceKes < (quickRail === "bank" ? 1000 : 500)}
                  onClick={() => setQuickAmount(String(Math.min(summary.availableBalanceKes, dailyRemaining)))}
                >
                  Max
                </button>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-4">
            <div className="wm-card-muted p-3 rounded-3 h-100 d-flex flex-column justify-content-between gap-2 small">
              <div className="d-flex align-items-center gap-3">
                <ProgressRing value={dailyUsedPct} size={50} stroke={5} color="var(--brand-primary)" trackColor="var(--surface-3)" />
                <div>
                  <div className="fw-bold">Daily limit remaining</div>
                  <div className="text-secondary wm-tabular">{kes(dailyRemaining)} of {kes(summary.dailyLimitKes)}</div>
                </div>
              </div>
              <div className="d-flex justify-content-between border-top pt-2">
                <span className="text-secondary">Estimated net payout</span>
                <MoneyBadge amount={quickNet} tone="positive" />
              </div>
              <button
                type="button"
                className="wm-btn wm-btn-primary w-100"
                onClick={() => openWithdraw(1)}
              >
                <i className="bi bi-shield-lock-fill" />
                Launch Withdraw Wizard →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══ S8 — TAX / STATEMENTS ══ */}
      <section aria-labelledby="r4-tax-heading" className="row g-3">
        <div className="col-12 col-xl-5">
          <div className="wm-card p-3 p-md-4 h-100 d-flex flex-column">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
              <h2 id="r4-tax-heading" className="h6 fw-bold mb-0">
                S8 · Tax Stubs &amp; Statements
              </h2>
              <SimulatedBadge label="KRA iTax Stub · SIM" />
            </div>
            <p className="text-secondary small mb-3">
              Download illustrative monthly or YTD commission statements with an estimated{" "}
              <strong>{summary.whtRatePct}% Kenya withholding tax</strong> line for your KRA records.
            </p>
            <div className="wm-card-muted p-3 rounded-3 small d-flex flex-column gap-1 mb-3">
              <div className="d-flex justify-content-between">
                <span className="text-secondary">KRA PIN on file</span>
                <strong className="wm-tabular">{summary.kraPinMasked}</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">6-Month Gross Commissions</span>
                <MoneyBadge amount={ytdTax.gross} />
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-secondary">Est. Withholding Tax (5%)</span>
                <MoneyBadge amount={ytdTax.wht} tone="accent" />
              </div>
              <hr className="my-1 opacity-25" />
              <div className="d-flex justify-content-between fw-bold">
                <span>Est. Net After WHT</span>
                <MoneyBadge amount={ytdTax.net} tone="positive" />
              </div>
            </div>
            <div className="d-flex gap-2 flex-wrap mt-auto">
              <button
                type="button"
                className="wm-btn wm-btn-navy flex-grow-1"
                onClick={() => openModal("tax-export", { stub: "YTD" })}
              >
                <i className="bi bi-file-earmark-arrow-down" />
                Export YTD Stub (SIM)
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-secondary"
                onClick={() => onNavigate("/recruiter/support")}
              >
                <i className="bi bi-life-preserver" />
                Tax Support (R-8) →
              </button>
            </div>
            <button
              type="button"
              className="btn btn-link btn-sm text-secondary text-decoration-none align-self-start p-0 mt-2"
              onClick={() => {
                recruiterService.resetWalletDemo();
                queryClient.invalidateQueries({ queryKey: ["r4-wallet-summary"] });
                queryClient.invalidateQueries({ queryKey: ["r4-payouts"] });
                queryClient.invalidateQueries({ queryKey: ["r4-commissions"] });
                queryClient.invalidateQueries({ queryKey: ["r4-ledger"] });
                queryClient.invalidateQueries({ queryKey: ["cc-payouts"] });
                queryClient.invalidateQueries({ queryKey: ["cc-commissions"] });
                pushToast("info", "Wallet demo reset", "Restored exact KES 4,950 seeded balance & ledger.");
              }}
            >
              Reset wallet demo data
            </button>
          </div>
        </div>

        <div className="col-12 col-xl-7">
          <div className="wm-card p-3 p-md-4 h-100">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <h3 className="h6 fw-bold mb-0">Monthly Statement Stubs ({stubs.length})</h3>
                <span className="text-secondary small">Click Export to inspect the audited CSV/iTax preview</span>
              </div>
              <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openDrawer("ledger")}>
                Full Ledger →
              </button>
            </div>

            {stubsQuery.isLoading ? (
              <div className="d-flex flex-column gap-2 placeholder-glow">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="wm-card-muted p-3 rounded-3" />
                ))}
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {stubs.map((stub) => (
                  <div key={stub.id} className="wm-tax-row small">
                    <div>
                      <div className="fw-bold">{stub.periodLabel}</div>
                      <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
                        <code>{stub.certRef}</code> · {stub.payoutCount} payout{stub.payoutCount === 1 ? "" : "s"} · WHT est. {kes(stub.whtEstimateKes)}
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-3 flex-wrap">
                      <div className="text-end">
                        <MoneyBadge amount={stub.grossCommissionsKes} tone="neutral" />
                        <div className="text-secondary" style={{ fontSize: "0.68rem" }}>Net {kes(stub.netPayoutKes)}</div>
                      </div>
                      <button
                        type="button"
                        className="wm-btn wm-btn-secondary wm-btn-sm"
                        onClick={() => openModal("tax-export", { stub: stub.periodCode })}
                      >
                        <i className="bi bi-download" />
                        Export
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ══ Deep-Linkable Overlays ══ */}
      <WithdrawWizardModal
        open={withdrawOpen}
        onClose={closeWithdraw}
        stepParam={urlParams.step}
        onStepChange={(s) => setUrlParams({ step: String(s) }, true)}
        initialAmount={quickAmount}
        initialRail={quickRail}
        draft={draft}
        summary={summary}
        onUpdateDraft={onUpdateDraft}
        onOpenChangeRequest={() => openModal("change-request")}
        onOpenPayoutDrawer={(id) => openPayoutDrawer(id, "receipt")}
        onSuccess={({ summary: nextSummary, payout }) => {
          queryClient.setQueryData<WalletSummary>(["r4-wallet-summary"], nextSummary);
          queryClient.invalidateQueries({ queryKey: ["r4-payouts"] });
          queryClient.invalidateQueries({ queryKey: ["r4-ledger"] });
          queryClient.invalidateQueries({ queryKey: ["cc-payouts"] });
          triggerWalletFlash();
          setFlashPayoutId({ id: payout.id, kind: "received" });
          window.setTimeout(() => setFlashPayoutId(null), 1600);
        }}
      />

      <WalletDrawers
        payoutDrawerItem={payoutDrawerItem}
        creditDrawerItem={creditDrawerItem}
        activeDrawer={activeDrawer}
        activeTab={urlParams.tab ?? ""}
        onTabChange={(t) => setUrlParams({ tab: t }, true)}
        onClosePayout={() => setUrlParams({ payout: null, tab: null })}
        onCloseCredit={() => setUrlParams({ credit: null, tab: null })}
        onCloseDrawer={closeDrawer}
        summary={summary}
        ledger={ledger}
        leads={leads}
        changeRequests={changeRequests}
        draft={draft}
        onOpenModal={(m, extra) => openModal(m, extra)}
        onNavigate={onNavigate}
      />

      <WalletModals
        activeModal={activeModal}
        targetPayout={targetPayout}
        targetStub={targetStub}
        allStubs={stubs}
        curvePoints={WALLET_EARNINGS_HISTORY}
        draft={draft}
        summary={summary}
        onClose={closeModal}
        onUpdateDraft={onUpdateDraft}
        onAddChangeRequest={onAddChangeRequest}
        onSummaryUpdated={(next) => queryClient.setQueryData<WalletSummary>(["r4-wallet-summary"], next)}
        onPayoutUpdated={() => queryClient.invalidateQueries({ queryKey: ["r4-payouts"] })}
        onPayoutSettled={({ summary: next, payout }) => {
          queryClient.setQueryData<WalletSummary>(["r4-wallet-summary"], next);
          queryClient.invalidateQueries({ queryKey: ["r4-payouts"] });
          queryClient.invalidateQueries({ queryKey: ["r4-ledger"] });
          triggerWalletFlash();
          setFlashPayoutId({ id: payout.id, kind: "approved" });
          window.setTimeout(() => setFlashPayoutId(null), 1600);
        }}
        onCreditSimulated={({ summary: next, credit }) => {
          queryClient.setQueryData<WalletSummary>(["r4-wallet-summary"], next);
          queryClient.invalidateQueries({ queryKey: ["r4-commissions"] });
          queryClient.invalidateQueries({ queryKey: ["r4-ledger"] });
          queryClient.invalidateQueries({ queryKey: ["cc-commissions"] });
          triggerWalletFlash();
          setFlashCreditId(credit.id);
          window.setTimeout(() => setFlashCreditId(null), 1600);
        }}
        onNavigate={(r) => onNavigate(r)}
      />
    </div>
  );
}
