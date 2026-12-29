"use client";

import Link from "@/compat/link";
import { useEffect, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  AdvanceWizard,
  AlertDetailModal,
  AlertRuleModal,
  AskFinanceModal,
  FinanceExportModal,
  LimitsModal,
  LoanDrawer,
  MoneyMoveWizard,
  PayModal,
  SalaryRedirectModal,
  SosContributionModal,
  StatementModal,
  TransactionDrawer,
  type MoneyMoveKind,
} from "@/job-dashboard/components/finance/finance-overlays";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import { CrossLinkChip } from "@/components/shared/cross-link-chip";
import { StatusChip } from "@/components/shared/status-chip";
import { WORK_LOAN } from "@/data/loans";
import { PLACEMENT } from "@/data/app-status";
import { daysToNextMonthly, nextMonthlyDate } from "@/lib/demo-clock";
import { daysUntil, fmtDay } from "@/lib/format-kit";
import type { FinanceAlert, FinanceLoan, FinanceTransaction } from "@/job-dashboard/data/finance";

const alertTone = (priority: string) =>
  priority === "warning" ? "--brand-warning" : priority === "positive" ? "--brand-secondary" : priority === "critical" ? "--brand-danger" : "--brand-info";

function useInView(threshold = 0.25) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);
  return { ref, seen };
}

export function FinancePage({
  summary,
  wallet,
  virtual,
  sosFund,
  advances,
  loans,
  transactions,
  alerts,
  repaymentCurve,
  walletFlow,
  source,
}: {
  summary: {
    totalFinancedKes: number;
    totalRepaidKes: number;
    outstandingKes: number;
    walletBalanceKes: number;
    sosFundKes: number;
    advancesEligibleKes: number;
    nextInstalmentKes: number;
    nextInstalmentAt: string;
    repaymentModel: string;
    arrearsKes: number;
    monthsClean: number;
    loanCount: number;
    settledCount: number;
  };
  wallet: {
    balanceKes: number;
    savingsBalanceKes: number;
    pendingInKes: number;
    pendingOutKes: number;
    todayNetKes: number;
    limitDailyKes: number;
    limitMonthlyKes: number;
    monthlyUsedKes: number;
    lastCreditAt: string;
  };
  virtual: {
    bank: string;
    accountName: string;
    accountMasked: string;
    balanceKes: number;
    status: string;
    salaryRedirect: boolean;
    sortCode: string;
  };
  sosFund: {
    balanceKes: number;
    contributionKes: number;
    cadence: string;
    nextContributionAt: string;
    tier: string;
    tierCeilingKes: number;
    contributionsToDateKes: number;
    claimsPaidKes: number;
    status: string;
  };
  advances: { eligibleKes: number; maxTermMonths: number; ratePct: number; basedOn: string[]; nextStep: string };
  loans: FinanceLoan[];
  transactions: FinanceTransaction[];
  alerts: FinanceAlert[];
  repaymentCurve: { month: string; repaid: number; balance: number }[];
  walletFlow: { day: string; credit: number; debit: number }[];
  source: "database" | "mock";
}) {
  const toast = useToast();
  const [txList, setTxList] = useState<FinanceTransaction[]>(transactions);
  const [alertList, setAlertList] = useState<FinanceAlert[]>(alerts);
  const [balance, setBalance] = useState(wallet.balanceKes);

  const [moneyMove, setMoneyMove] = useState<{ open: boolean; kind: MoneyMoveKind }>({ open: false, kind: "transfer" });
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [loanDrawer, setLoanDrawer] = useState<FinanceLoan | null>(null);
  const [txDrawer, setTxDrawer] = useState<FinanceTransaction | null>(null);
  const [alertDetail, setAlertDetail] = useState<FinanceAlert | null>(null);
  const [alertRuleOpen, setAlertRuleOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [redirectOpen, setRedirectOpen] = useState(false);
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [statementOpen, setStatementOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const curve = useInView(0.2);
  const flow = useInView(0.2);

  const activeLoans = loans.filter((loan) => loan.status === "repaying");
  const primaryLoan = activeLoans[0] ?? loans[0];
  const repaidPct = primaryLoan ? Math.round((primaryLoan.repaidKes / primaryLoan.totalRepayableKes) * 100) : 0;
  const daysToNext = daysToNextMonthly(5);
  const recentTx = txList.slice(0, 6);
  const walletTxs = txList.slice(0, 5);
  const unreadAlerts = alertList.filter((alert) => !alert.read);

  const addTransaction = (transaction: FinanceTransaction) => {
    setTxList((current) => [transaction, ...current]);
    setBalance((current) => (transaction.amountKes > 0 ? current + transaction.amountKes : current + transaction.amountKes));
  };

  const markAlertRead = async (id: string, next = true) => {
    setAlertList((current) => current.map((alert) => (alert.id === id ? { ...alert, read: next } : alert)));
    try {
      await fetch("/api/finance/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, read: next }),
      });
    } catch {
      // Session state already reflects the change.
    }
  };

  return (
    <div className="page-fin-command-center">
      {/* S1 — FINANCIAL STATE RIBBON ---------------------------------- */}
      <section className="wm-fin-ribbon wm-reveal" aria-label="Financial state">
        <div className="wm-fin-ribbon-item">
          <div className="wm-label">Wallet</div>
          <div className="wm-num wm-fin-ribbon-value">{kes(balance)}</div>
          <div className="wm-fin-ribbon-note">+{kes(wallet.pendingInKes)} pending in</div>
        </div>
        <div className="wm-fin-ribbon-item">
          <div className="wm-label">Loan balance</div>
          <div className="wm-num wm-fin-ribbon-value">{kes(summary.outstandingKes)}</div>
          <div className="wm-fin-ribbon-note">{summary.loanCount} active · {summary.settledCount} settled</div>
        </div>
        <div className="wm-fin-ribbon-item wm-fin-ribbon-item--accent">
          <div className="wm-label">Next instalment</div>
          <div className="wm-num wm-fin-ribbon-value">{kes(summary.nextInstalmentKes)}</div>
          <div className="wm-fin-ribbon-note">{nextMonthlyDate(5)} · in {daysToNext} days</div>
        </div>
        <div className="wm-fin-ribbon-item">
          <div className="wm-label">SOS fund</div>
          <div className="wm-num wm-fin-ribbon-value">{kes(sosFund.balanceKes)}</div>
          <div className="wm-fin-ribbon-note">{sosFund.tier}</div>
        </div>
        <div className="wm-fin-ribbon-item">
          <div className="wm-label">Advances eligible</div>
          <div className="wm-num wm-fin-ribbon-value">{kes(advances.eligibleKes)}</div>
          <div className="wm-fin-ribbon-note">0% fee · up to 3 months</div>
        </div>
      </section>

      {/* S1b — YOUR JOB (sync bridge) ------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f1-job">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f1-job">
              <i className="bi bi-geo-alt" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Your job
            </h2>
            <p className="wm-section-sub">Where the money comes from — placement, salary and the repayment trigger, synced live with the Jobs dashboard.</p>
          </div>
          <CrossLinkChip href="/app/placement" icon="bi-geo-alt" label="Open My Placement" title="Full 24-month placement record on the Jobs dashboard" solid />
        </div>
        <div className="p-3" style={{ border: "1px dashed var(--border-subtle, #cbd5e1)", borderRadius: 12, background: "var(--surface-1, rgba(148,163,184,0.08))" }}>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <strong style={{ fontSize: "0.88rem" }}>{PLACEMENT.jobTitle} · {PLACEMENT.employerName}</strong>
            <StatusChip domain="application" value="approved" />
            <span className="wm-chip wm-chip--neutral">{PLACEMENT.city}, {PLACEMENT.country}</span>
          </div>
          <div className="row g-2" style={{ fontSize: "0.76rem" }}>
            <div className="col-6 col-md-3">
              <div className="wm-muted">Departs</div>
              <div style={{ fontWeight: 600 }}>{fmtDay(PLACEMENT.startDate)} · in {daysUntil(PLACEMENT.startDate)} days</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="wm-muted">Monthly salary</div>
              <div style={{ fontWeight: 600 }}>{kes(PLACEMENT.monthlySalaryKes)}</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="wm-muted">First payday</div>
              <div style={{ fontWeight: 600 }}>28 Feb 2027 · first remittance</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="wm-muted">Loan being repaid</div>
              <div style={{ fontWeight: 600 }}>{WORK_LOAN.id} · {kes(WORK_LOAN.balanceKes)} left</div>
            </div>
          </div>
        </div>
      </section>

      {/* S2 — KPI ROW ------------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f1-kpis">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f1-kpis">
              <i className="bi bi-speedometer2" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Financial position
            </h2>
            <p className="wm-section-sub">All-time financing and where you stand today · {source === "database" ? "ledger-synced" : "session snapshot"}.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setExportOpen(true)}>
              <i className="bi bi-download" aria-hidden="true" />
              Export
            </button>
            <Link href="/finance/transactions" className="wm-btn wm-btn--ghost wm-btn--sm">
              All transactions
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="wm-kpi-grid">
          {[
            { label: "Total financed (all-time)", value: summary.totalFinancedKes, note: `${summary.settledCount + summary.loanCount} loans since 2020`, tone: "--brand-primary" },
            { label: "Total repaid", value: summary.totalRepaidKes, note: `${summary.monthsClean} clean months`, tone: "--brand-secondary" },
            { label: "Outstanding", value: summary.outstandingKes, note: summary.arrearsKes ? `${kes(summary.arrearsKes)} in arrears` : "No arrears", tone: "--brand-warning" },
            { label: "Wallet balance", value: balance, note: `Daily cap ${kes(wallet.limitDailyKes)}`, tone: "--brand-info" },
            { label: "SOS fund", value: sosFund.balanceKes, note: `${kes(sosFund.contributionKes)} per month`, tone: "--brand-sos" },
            { label: "Advances eligible", value: advances.eligibleKes, note: `${advances.maxTermMonths} months · ${advances.ratePct}% fee`, tone: "--brand-accent" },
          ].map((kpi) => (
            <div className="wm-kpi" key={kpi.label}>
              <div className="wm-kpi-label">{kpi.label}</div>
              <div className="wm-kpi-value" style={{ color: `var(${kpi.tone})` }}>
                <CountUp value={kpi.value} prefix="KES " />
              </div>
              <div className="wm-kpi-note">{kpi.note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* S3 — REPAYMENT OVERVIEW -------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f1-repayment">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f1-repayment">
              <i className="bi bi-calendar3" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Repayment overview
            </h2>
            <p className="wm-section-sub">{summary.repaymentModel} · collected from {primaryLoan?.channel ?? "your linked account"}.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setStatementOpen(true)}>
              <i className="bi bi-file-earmark-spreadsheet" aria-hidden="true" />
              Statement
            </button>
            <Link href="/finance/repayment" className="wm-btn wm-btn--primary wm-btn--sm">
              Manage repayment
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-12 col-lg-5">
            <div className="wm-card p-3 h-100">
              <div className="d-flex align-items-start justify-content-between gap-2">
                <div>
                  <div className="wm-label">{primaryLoan?.contractType ?? "Cover loan"}</div>
                  <h3 style={{ fontSize: "1rem", margin: "2px 0" }}>{primaryLoan?.employer ?? "—"}</h3>
                  <div className="wm-num wm-muted" style={{ fontSize: "0.75rem" }}>{primaryLoan?.ref}</div>
                </div>
                <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-primary")}>{primaryLoan?.status ?? "settled"}</span>
              </div>

              <div className="d-flex align-items-center gap-3 mt-3">
                <div className="wm-ring" aria-label={`${repaidPct}% repaid`}>
                  <svg viewBox="0 0 92 92" width="92" height="92" role="img">
                    <circle cx="46" cy="46" r="38" fill="none" stroke="var(--surface-3)" strokeWidth="9" />
                    <circle
                      cx="46"
                      cy="46"
                      r="38"
                      fill="none"
                      stroke="var(--brand-primary)"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={238.76}
                      strokeDashoffset={238.76 * (1 - repaidPct / 100)}
                      transform="rotate(-90 46 46)"
                      style={{ transition: "stroke-dashoffset 600ms var(--ease-out)" }}
                    />
                    <text x="46" y="51" textAnchor="middle" style={{ fontFamily: "var(--font-numeric)", fontSize: "18px", fontWeight: 700, fill: "var(--text-primary)" }}>
                      {repaidPct}%
                    </text>
                  </svg>
                  <span className="wm-label">repaid</span>
                </div>
                <div className="flex-grow-1">
                  <div className="wm-label">Next instalment</div>
                  <div className="wm-num" style={{ fontSize: "1.125rem", fontWeight: 700 }}>{kes(primaryLoan?.instalmentKes ?? 0)}</div>
                  <div className="wm-muted" style={{ fontSize: "0.75rem" }}>{primaryLoan?.nextInstalmentAt ?? "—"}</div>
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    <span className="wm-chip wm-chip--neutral">{primaryLoan?.repaymentModel ?? "fixed"} model</span>
                    <span className="wm-chip wm-chip--neutral">{primaryLoan?.termMonths ?? 3} months</span>
                    <span className="wm-chip" style={chipStyle(summary.arrearsKes ? "--brand-danger" : "--brand-secondary")}>{summary.arrearsKes ? "arrears" : "on track"}</span>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2 mt-3">
                <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setMoneyMove({ open: true, kind: "repay" })}>
                  <i className="bi bi-cash-coin" aria-hidden="true" />
                  Pay instalment
                </button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setLoanDrawer(primaryLoan ?? null)}>
                  Loan detail
                </button>
                <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setAskOpen(true)}>
                  Restructure
                </button>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-7">
            <div className="wm-card p-3 h-100">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <div className="wm-label">Repayment curve · cover loan</div>
                <div className="d-flex flex-wrap gap-1">
                  <span className="wm-chip" style={chipStyle("--brand-primary")}>Repaid</span>
                  <span className="wm-chip" style={chipStyle("--brand-warning")}>Balance</span>
                </div>
              </div>
              <div ref={curve.ref} className={`wm-os-draw ${curve.seen ? "wm-os-draw--in" : ""}`} style={{ width: "100%", height: 210 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={repaymentCurve} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="var(--surface-3)" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(value: number, name: string) => [kes(value), name === "repaid" ? "Repaid" : "Balance"]}
                      contentStyle={{ fontSize: "0.75rem", borderRadius: 10, border: "1px solid var(--border-subtle)" }}
                    />
                    <Line type="monotone" dataKey="balance" stroke="var(--brand-warning)" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="repaid" stroke="var(--brand-primary)" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="d-flex flex-wrap gap-2 mt-2">
                <span className="wm-chip wm-chip--neutral">{kes(summary.totalRepaidKes)} repaid</span>
                <span className="wm-chip wm-chip--neutral">{kes(summary.outstandingKes)} outstanding</span>
                <span className="wm-chip wm-chip--neutral">March target: loan-free</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* S4 — WALLET SNAPSHOT ----------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f1-wallet">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f1-wallet">
              <i className="bi bi-wallet2" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              Wallet snapshot
            </h2>
            <p className="wm-section-sub">Wallet, virtual account and the last five movements.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setLimitsOpen(true)}>
              <i className="bi bi-sliders" aria-hidden="true" />
              Limits
            </button>
            <Link href="/finance/wallet" className="wm-btn wm-btn--primary wm-btn--sm">
              Open wallet
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100">
              <div className="wm-label">Wallet balance</div>
              <div className="wm-num wm-flash-received" style={{ fontSize: "1.75rem", fontWeight: 700 }}>{kes(balance)}</div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Savings {kes(wallet.savingsBalanceKes)} · last credit {wallet.lastCreditAt}</div>
              <div className="d-flex flex-wrap gap-1 mt-3">
                <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setMoneyMove({ open: true, kind: "deposit" })}>
                  <i className="bi bi-box-arrow-in-down" aria-hidden="true" />
                  Deposit
                </button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setMoneyMove({ open: true, kind: "withdrawal" })}>
                  Withdraw
                </button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setMoneyMove({ open: true, kind: "transfer" })}>
                  Transfer
                </button>
                <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setPayOpen(true)}>
                  <i className="bi bi-phone" aria-hidden="true" />
                  Pay
                </button>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100">
              <div className="d-flex align-items-start justify-content-between gap-2">
                <div>
                  <div className="wm-label">Virtual account</div>
                  <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{virtual.bank}</div>
                  <div className="wm-num" style={{ fontSize: "0.8125rem" }}>{virtual.accountMasked}</div>
                </div>
                <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-secondary")}>{virtual.status}</span>
              </div>
              <div className="wm-num mt-3" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(virtual.balanceKes)}</div>
              <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>Sort code {virtual.sortCode} · salary redirect {virtual.salaryRedirect ? "on" : "off"}</div>
              <div className="d-flex flex-wrap gap-1 mt-3">
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setRedirectOpen(true)}>
                  Salary redirect
                </button>
                <Link href="/finance/account" className="wm-btn wm-btn--ghost wm-btn--sm">
                  Open account
                </Link>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100">
              <div className="wm-label">7-day wallet flow</div>
              <div ref={flow.ref} className={`wm-os-draw ${flow.seen ? "wm-os-draw--in" : ""}`} style={{ width: "100%", height: 120 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={walletFlow} margin={{ top: 8, right: 4, bottom: 0, left: -22 }}>
                    <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value: number, name: string) => [kes(value), name === "credit" ? "Credit" : "Debit"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10, border: "1px solid var(--border-subtle)" }} />
                    <Bar dataKey="credit" fill="var(--brand-secondary)" radius={[4, 4, 0, 0]} maxBarSize={16} />
                    <Bar dataKey="debit" fill="var(--brand-primary)" radius={[4, 4, 0, 0]} maxBarSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="d-flex flex-wrap gap-1 mt-2">
                <span className="wm-chip" style={chipStyle("--brand-secondary")}>+{kes(wallet.todayNetKes)} today</span>
                <span className="wm-chip wm-chip--neutral">{kes(wallet.monthlyUsedKes)} used this month</span>
              </div>
            </div>
          </div>
        </div>

        <div className="wm-label mt-3 mb-1">Recent wallet movements</div>
        <div className="wm-fin-movements">
          {walletTxs.map((tx) => (
            <button key={tx.id} type="button" className="wm-fin-movement wm-hover-lift" onClick={() => setTxDrawer(tx)}>
              <span className={`wm-fin-movement-icon ${tx.amountKes > 0 ? "wm-fin-movement-icon--in" : ""}`}>
                <i className={`bi ${tx.amountKes > 0 ? "bi-arrow-down-left" : "bi-arrow-up-right"}`} aria-hidden="true" />
              </span>
              <span className="flex-grow-1" style={{ minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: 600, fontSize: "0.8125rem" }}>{tx.title}</span>
                <span className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>{tx.at} · {tx.ref}</span>
              </span>
              <span className="wm-num" style={{ fontWeight: 700, color: tx.amountKes > 0 ? "var(--brand-secondary)" : "var(--text-primary)" }}>
                {tx.amountKes > 0 ? "+" : ""}{kes(tx.amountKes)}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* S5 — ADVANCES & QUICK LOANS ---------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f1-advances">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f1-advances">
              <i className="bi bi-cash-stack" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Advances &amp; quick loans
            </h2>
            <p className="wm-section-sub">Eligibility is based on salary, repayment history and current obligations.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--gold wm-btn--sm" onClick={() => setAdvanceOpen(true)}>
            Borrow up to {kes(advances.eligibleKes)} · 1–3 months
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </div>
        <div className="row g-3">
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100" style={{ background: "rgba(255,176,32,0.08)", borderColor: "rgba(255,176,32,0.35)" }}>
              <div className="wm-label">You can borrow</div>
              <div className="wm-num" style={{ fontSize: "1.75rem", fontWeight: 700 }}>{kes(advances.eligibleKes)}</div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Up to {advances.maxTermMonths} months · {advances.ratePct}% arrangement fee</div>
              <div className="d-flex flex-wrap gap-1 mt-3">
                {[5000, 10000, advances.eligibleKes].map((value) => (
                  <button key={value} type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAdvanceOpen(true)}>
                    {kes(value)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100">
              <div className="wm-label">Why this limit</div>
              <div className="d-flex flex-column gap-1 mt-2">
                {advances.basedOn.map((reason) => (
                  <div key={reason} className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
                    <i className="bi bi-check2-circle" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
                    {reason}
                  </div>
                ))}
              </div>
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm px-0 mt-2" onClick={() => setAskOpen(true)}>
                Ask about my limit
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100">
              <div className="wm-label">Advances on record</div>
              <div className="d-flex flex-column gap-2 mt-2">
                {loans.filter((loan) => loan.contractType === "Quick advance" || loan.contractType.includes("Half")).slice(0, 3).map((loan) => (
                  <button key={loan.id} type="button" className="d-flex align-items-center gap-2 p-2 px-3 text-start" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, background: "var(--surface-1)", cursor: "pointer" }} onClick={() => setLoanDrawer(loan)}>
                    <span className="flex-grow-1" style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontWeight: 600, fontSize: "0.8125rem" }}>{loan.contractType}</span>
                      <span className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>{loan.ref} · {kes(loan.balanceKes)} left</span>
                    </span>
                    <span className="wm-chip wm-chip--dot" style={chipStyle(loan.status === "repaying" ? "--brand-primary" : "--brand-secondary")}>{loan.status}</span>
                  </button>
                ))}
              </div>
              <Link href="/finance/advances" className="wm-btn wm-btn--outline wm-btn--sm mt-3">
                All advances
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* S6 — SOS FUND SNAPSHOT --------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f1-sos">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f1-sos">
              <i className="bi bi-heart-pulse" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
              SOS fund snapshot
            </h2>
            <p className="wm-section-sub">Your contributory emergency fund — repatriation, agents and legal cover.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSosOpen(true)}>
              <i className="bi bi-sliders" aria-hidden="true" />
              Manage contribution
            </button>
            <Link href="/finance/sos-fund" className="wm-btn wm-btn--primary wm-btn--sm">
              Open SOS fund
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="row g-3">
          <div className="col-12 col-lg-5">
            <div className="wm-card p-3 h-100" style={{ background: "rgba(225,29,72,0.05)", borderColor: "rgba(225,29,72,0.25)" }}>
              <div className="d-flex align-items-center gap-3">
                <div className="wm-ring">
                  <svg viewBox="0 0 92 92" width="92" height="92" role="img" aria-label="SOS fund balance versus ceiling">
                    <circle cx="46" cy="46" r="38" fill="none" stroke="var(--surface-3)" strokeWidth="9" />
                    <circle
                      cx="46"
                      cy="46"
                      r="38"
                      fill="none"
                      stroke="var(--brand-sos)"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={238.76}
                      strokeDashoffset={238.76 * (1 - Math.min(100, Math.round((sosFund.balanceKes / sosFund.tierCeilingKes) * 100)))}
                      transform="rotate(-90 46 46)"
                      style={{ transition: "stroke-dashoffset 600ms var(--ease-out)" }}
                    />
                    <text x="46" y="51" textAnchor="middle" style={{ fontFamily: "var(--font-numeric)", fontSize: "16px", fontWeight: 700, fill: "var(--text-primary)" }}>
                      {Math.round((sosFund.balanceKes / sosFund.tierCeilingKes) * 100)}%
                    </text>
                  </svg>
                  <span className="wm-label">of ceiling</span>
                </div>
                <div>
                  <div className="wm-label">Fund balance</div>
                  <div className="wm-num" style={{ fontSize: "1.5rem", fontWeight: 700 }}>{kes(sosFund.balanceKes)}</div>
                  <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Ceiling {kes(sosFund.tierCeilingKes)} · {sosFund.tier}</div>
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    <span className="wm-chip" style={chipStyle("--brand-sos")}>{sosFund.status}</span>
                    <span className="wm-chip wm-chip--neutral">{kes(sosFund.contributionKes)}/month</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100">
              <div className="wm-label">Contribution</div>
              <div className="wm-num" style={{ fontSize: "1.125rem", fontWeight: 700 }}>{kes(sosFund.contributionKes)}</div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>{sosFund.cadence}</div>
              <div className="wm-label mt-2">Next contribution</div>
              <div className="wm-num" style={{ fontSize: "0.8125rem" }}>{sosFund.nextContributionAt}</div>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-3" onClick={() => setSosOpen(true)}>
                Change cadence or amount
              </button>
            </div>
          </div>
          <div className="col-12 col-lg-3">
            <div className="wm-card p-3 h-100">
              <div className="wm-label">Coverage tier</div>
              <div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>{sosFund.tier}</div>
              <div className="d-flex flex-column gap-1 mt-2" style={{ fontSize: "0.75rem" }}>
                <span><i className="bi bi-check2 me-1" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />Agent dispatch</span>
                <span><i className="bi bi-check2 me-1" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />Repatriation flight</span>
                <span><i className="bi bi-check2 me-1" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />Emergency legal</span>
                <span><i className="bi bi-check2 me-1" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />Family notification</span>
              </div>
              <Link href="/app/sos" className="wm-btn wm-btn--sos wm-btn--sm mt-2">
                SOS console
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* S7 — ALERTS & NEXT ACTIONS ------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f1-alerts">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f1-alerts">
              <i className="bi bi-bell" aria-hidden="true" style={{ color: "var(--brand-warning)" }} />
              Alerts &amp; next actions
            </h2>
            <p className="wm-section-sub">Repayments, credits, eligibility and statements — sorted by what needs you first.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAlertRuleOpen(true)}>
              <i className="bi bi-plus-lg" aria-hidden="true" />
              Alert rule
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--ghost wm-btn--sm"
              onClick={async () => {
                setAlertList((current) => current.map((alert) => ({ ...alert, read: true })));
                try {
                  await fetch("/api/finance/alerts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }) });
                } catch {
                  // Session state already reflects the change.
                }
                toast.push("All finance alerts marked read.", "success");
              }}
            >
              <i className="bi bi-check2-all" aria-hidden="true" />
              Mark all read
            </button>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          <span className="wm-chip" style={chipStyle("--brand-primary")}>{unreadAlerts.length} unread</span>
          <span className="wm-chip" style={chipStyle("--brand-warning")}>{alertList.filter((alert) => alert.kind === "repayment-due").length} repayments due</span>
          <span className="wm-chip" style={chipStyle("--brand-secondary")}>{alertList.filter((alert) => alert.priority === "positive").length} good news</span>
          <span className="wm-chip wm-chip--neutral">{alertList.length} total</span>
        </div>

        <div className="row g-2">
          {alertList.map((alert) => (
            <div className="col-12 col-lg-6" key={alert.id}>
              <div className={`wm-card p-3 h-100 wm-fin-alert ${alert.read ? "" : "wm-fin-alert--unread"}`}>
                <div className="d-flex align-items-start gap-2">
                  <span className="wm-fin-alert-icon" style={{ color: `var(${alertTone(alert.priority)})`, borderColor: `color-mix(in srgb, var(${alertTone(alert.priority)}) 35%, transparent)` }}>
                    <i
                      className={`bi ${alert.kind === "repayment-due" ? "bi-calendar3" : alert.kind === "virtual-credit" ? "bi-bank" : alert.kind === "advance-eligible" ? "bi-cash-stack" : alert.kind === "statement-ready" ? "bi-file-earmark-spreadsheet" : alert.kind === "sos-claim" ? "bi-heart-pulse" : alert.kind === "overdue" ? "bi-exclamation-triangle" : "bi-info-circle"}`}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    <div className="d-flex flex-wrap align-items-center gap-1">
                      <span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{alert.title}</span>
                      {!alert.read ? <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-primary")}>new</span> : null}
                    </div>
                    <p className="mb-1 wm-muted" style={{ fontSize: "0.75rem" }}>{alert.body}</p>
                    <div className="d-flex flex-wrap align-items-center gap-1">
                      <span className="wm-num wm-muted" style={{ fontSize: "0.625rem" }}>{alert.at}</span>
                      {alert.amountKes ? <span className="wm-chip" style={chipStyle("--brand-accent")}>{kes(alert.amountKes)}</span> : null}
                    </div>
                  </div>
                </div>
                <div className="d-flex flex-wrap gap-1 mt-2">
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAlertDetail(alert)}>
                    Details
                  </button>
                  <Link href={alert.href} className="wm-btn wm-btn--ghost wm-btn--sm">
                    {alert.actionLabel}
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                  {!alert.read ? (
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm ms-auto" onClick={() => void markAlertRead(alert.id)}>
                      <i className="bi bi-check2" aria-hidden="true" />
                      Mark read
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S8 — RECENT TRANSACTIONS + CTA -------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f1-recent">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f1-recent">
              <i className="bi bi-arrow-left-right" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Recent transactions
            </h2>
            <p className="wm-section-sub">Every movement is backed by a balanced double-entry ledger.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setStatementOpen(true)}>
              Generate statement
            </button>
            <Link href="/finance/transactions" className="wm-btn wm-btn--primary wm-btn--sm">
              Full ledger
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Recent finance transactions</caption>
            <thead>
              <tr>
                <th scope="col">Date (EAT)</th>
                <th scope="col">Transaction</th>
                <th scope="col">Counterparty</th>
                <th scope="col">Channel</th>
                <th scope="col">Amount</th>
                <th scope="col">Balance after</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {recentTx.map((tx) => (
                <tr key={tx.id}>
                  <td data-label="Date (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{tx.at}</td>
                  <td data-label="Transaction">
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{tx.title}</div>
                    <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>{tx.ref}</div>
                  </td>
                  <td data-label="Counterparty" style={{ fontSize: "0.75rem" }}>{tx.counterparty}</td>
                  <td data-label="Channel" style={{ fontSize: "0.75rem" }}>{tx.channel}</td>
                  <td data-label="Amount" className="wm-num" style={{ fontWeight: 700, color: tx.amountKes > 0 ? "var(--brand-secondary)" : "var(--text-primary)" }}>
                    {tx.amountKes > 0 ? "+" : ""}{kes(tx.amountKes)}
                  </td>
                  <td data-label="Balance after" className="wm-num">{kes(tx.balanceAfterKes)}</td>
                  <td data-label="Status">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(tx.status === "completed" ? "--brand-secondary" : tx.status === "pending" ? "--brand-warning" : "--app-saved")}>{tx.status}</span>
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex flex-wrap gap-1 justify-content-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setTxDrawer(tx)}>View</button>
                      <Link href="/finance/statements" className="wm-btn wm-btn--ghost wm-btn--sm">Statement</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="wm-fin-cta mt-3">
          <div className="flex-grow-1" style={{ minWidth: 220 }}>
            <div className="wm-label" style={{ color: "var(--brand-accent)" }}>Next step</div>
            <h3 style={{ color: "var(--text-on-navy)", fontSize: "1.0625rem", margin: "2px 0" }}>Back to Jobs &amp; Services.</h3>
            <p className="mb-0" style={{ color: "var(--text-on-navy-soft)", fontSize: "0.8125rem" }}>
              Applications, documents and employer terms live in the Jobs dashboard.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Link href="/app" className="wm-btn wm-btn--gold">
              <i className="bi bi-briefcase" aria-hidden="true" />
              Jobs &amp; Services
            </Link>
            <Link href="/app/status" className="wm-btn wm-btn--outline">Application status</Link>
            <Link href="/app/documents" className="wm-btn wm-btn--ghost" style={{ color: "var(--text-on-navy)" }}>Documents</Link>
            <Link href="/app/sos" className="wm-btn wm-btn--sos">SOS console</Link>
          </div>
        </div>
      </section>

      {/* ————— overlays ————— */}
      <MoneyMoveWizard
        open={moneyMove.open}
        onClose={() => setMoneyMove((current) => ({ ...current, open: false }))}
        kind={moneyMove.kind}
        maxAmount={moneyMove.kind === "withdrawal" ? wallet.limitDailyKes : moneyMove.kind === "repay" ? summary.nextInstalmentKes : 50000}
        onSubmitted={addTransaction}
      />

      <AdvanceWizard open={advanceOpen} onClose={() => setAdvanceOpen(false)} eligibleKes={advances.eligibleKes} onSubmitted={addTransaction} />

      <PayModal open={payOpen} onClose={() => setPayOpen(false)} onSubmitted={addTransaction} />

      <LoanDrawer
        open={Boolean(loanDrawer)}
        onClose={() => setLoanDrawer(null)}
        loan={loanDrawer}
        onRepay={() => {
          setLoanDrawer(null);
          setMoneyMove({ open: true, kind: "repay" });
        }}
      />

      <TransactionDrawer open={Boolean(txDrawer)} onClose={() => setTxDrawer(null)} transaction={txDrawer} />

      <AlertDetailModal
        open={Boolean(alertDetail)}
        onClose={() => setAlertDetail(null)}
        alert={alertDetail}
      />

      <AlertRuleModal open={alertRuleOpen} onClose={() => setAlertRuleOpen(false)} onSaved={(label) => toast.push(`Alert rule active: ${label}.`, "success")} />

      <SosContributionModal
        open={sosOpen}
        onClose={() => setSosOpen(false)}
        onSaved={(amount, cadence) => toast.push(`SOS contribution ${kes(amount)} · ${cadence} saved.`, "success")}
      />

      <SalaryRedirectModal open={redirectOpen} onClose={() => setRedirectOpen(false)} onSaved={(enabled) => toast.push(`Salary redirect ${enabled ? "on" : "paused"}.`, "info")} />

      <LimitsModal open={limitsOpen} onClose={() => setLimitsOpen(false)} onSaved={(daily) => toast.push(`Daily cap set to ${kes(daily)}.`, "success")} />

      <StatementModal open={statementOpen} onClose={() => setStatementOpen(false)} onGenerated={(ref) => toast.push(`${ref} queued — SIMULATED file.`, "warn")} />

      <AskFinanceModal open={askOpen} onClose={() => setAskOpen(false)} />

      <FinanceExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        onExported={(ref) => toast.push(`${ref} export queued — SIMULATED.`, "warn")}
      />
    </div>
  );
}
