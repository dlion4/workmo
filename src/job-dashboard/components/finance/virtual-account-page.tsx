"use client";

import Link from "@/compat/link";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  AccountSecurityModal,
  AutoSweepModal,
  DestinationDrawer,
  QrDepositModal,
  RevealAccountModal,
  SalaryRedirectWizard,
  ShareDepositModal,
  SimulateDepositModal,
  StatementGenerateModal,
  StatementPreviewModal,
  TransferOutWizard,
  VirtualActivityDrawer,
  VirtualAuditDrawer,
  VirtualFilterDrawer,
} from "@/job-dashboard/components/finance/virtual-account-overlays";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import type {
  DepositInstruction,
  LinkedDestination,
  SalaryMandate,
  VirtualActivity,
  VirtualAuditEntry,
  VirtualStatement,
} from "@/job-dashboard/data/virtual-account";

const actTone = (type: VirtualActivity["type"]) =>
  type === "salary-credit" || type === "deposit" || type === "advance-credit"
    ? "--brand-secondary"
    : type === "repayment-sweep"
      ? "--contract-local-first"
      : type === "transfer-out"
        ? "--brand-primary"
        : "--app-saved";

const statusTone = (status: string) =>
  status === "confirmed" || status === "ready"
    ? "--brand-secondary"
    : status === "pending" || status === "awaiting-employer" || status === "generating"
      ? "--brand-warning"
      : status === "paused"
        ? "--app-saved"
        : "--brand-danger";

export function VirtualAccountPage({
  profile,
  depositInstructions,
  initialActivities,
  initialMandates,
  destinations,
  statements,
  initialAudit,
  cashflowChart,
  source,
}: {
  profile: {
    id: string;
    bankName: string;
    branchName: string;
    accountHolder: string;
    accountNoMasked: string;
    sortCode: string;
    swiftCode: string;
    paybill: string;
    paybillAccount: string;
    currency: "KES";
    balanceKes: number;
    pendingCreditsKes: number;
    monthInKes: number;
    monthOutKes: number;
    dailyTransferCapKes: number;
    status: "active";
    issuedAt: string;
    autoSweepRepayment: boolean;
    lockedToMemberId: string;
  };
  depositInstructions: DepositInstruction[];
  initialActivities: VirtualActivity[];
  initialMandates: SalaryMandate[];
  destinations: LinkedDestination[];
  statements: VirtualStatement[];
  initialAudit: VirtualAuditEntry[];
  cashflowChart: { month: string; credits: number; debits: number }[];
  source: "database" | "mock";
}) {
  const toast = useToast();
  const [balanceKes, setBalanceKes] = useState(profile.balanceKes);
  const [flashCredit, setFlashCredit] = useState(false);
  const [revealedNo, setRevealedNo] = useState<string | null>(null);
  const [activities, setActivities] = useState<VirtualActivity[]>(initialActivities);
  const [mandates, setMandates] = useState<SalaryMandate[]>(initialMandates);
  const [audit, setAudit] = useState<VirtualAuditEntry[]>(initialAudit);
  const [autoSweep, setAutoSweep] = useState(profile.autoSweepRepayment);

  const [directionFilter, setDirectionFilter] = useState<"all" | "in" | "out">("all");
  const [channelFilter, setChannelFilter] = useState("all");
  const [searchText, setSearchText] = useState("");

  const [revealOpen, setRevealOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [simDepositOpen, setSimDepositOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferPresetDest, setTransferPresetDest] = useState<LinkedDestination | null>(null);
  const [salaryOpen, setSalaryOpen] = useState(false);
  const [activityTarget, setActivityTarget] = useState<VirtualActivity | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [destTarget, setDestTarget] = useState<LinkedDestination | null>(null);
  const [stmtTarget, setStmtTarget] = useState<VirtualStatement | null>(null);
  const [stmtGenOpen, setStmtGenOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [auditDrawerOpen, setAuditDrawerOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [autoSweepOpen, setAutoSweepOpen] = useState(false);

  const displayAccountNo = revealedNo ?? profile.accountNoMasked;

  const copyValue = async (label: string, val: string) => {
    try {
      await navigator.clipboard?.writeText(val);
      toast.push(`${label} copied (${val}).`, "success");
    } catch {
      toast.push(`${label}: ${val}`, "info");
    }
  };

  const filteredActivities = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return activities.filter((item) => {
      if (directionFilter === "in" && item.amountKes <= 0) return false;
      if (directionFilter === "out" && item.amountKes >= 0) return false;
      if (channelFilter !== "all" && item.channel !== channelFilter) return false;
      if (q && !`${item.title} ${item.counterparty} ${item.ref}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activities, directionFilter, channelFilter, searchText]);

  const toggleMandateAutoRepay = async (mandate: SalaryMandate) => {
    const nextVal = !mandate.autoRepay;
    setMandates((cur) => cur.map((m) => (m.id === mandate.id ? { ...m, autoRepay: nextVal } : m)));
    try {
      const response = await fetch("/api/finance/account/salary-redirect", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: mandate.id, autoRepay: nextVal }),
      });
      const payload = (await response.json()) as { ok: boolean; audit?: VirtualAuditEntry };
      if (payload.audit) setAudit((cur) => [payload.audit as VirtualAuditEntry, ...cur]);
    } catch {
      // Session state updated
    }
    toast.push(`Auto-repay ${nextVal ? "enabled" : "paused"} for ${mandate.employer}.`, "info");
  };

  return (
    <div className="page-fin-account">
      {/* S1 — ACCOUNT CARD -------------------------------------------- */}
      <section className="wm-va-hero wm-reveal" aria-labelledby="f4-heading">
        <div className="wm-va-hero-grid">
          <div className="wm-va-card">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="wm-va-bank-badge"><i className="bi bi-bank" aria-hidden="true" /></span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>{profile.bankName}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-on-navy-muted)" }}>{profile.branchName}</div>
                </div>
              </div>
              <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-secondary")}>
                {profile.status} · {profile.currency}
              </span>
            </div>

            <div className="mt-3">
              <div className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Available balance</div>
              <div className={`wm-va-balance wm-num${flashCredit ? " wm-flash-received" : ""}`}>
                <CountUp value={balanceKes} prefix="KES " />
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-on-navy-soft)" }}>
                +{kes(profile.pendingCreditsKes)} pending settlement · {source === "database" ? "ledger-synced" : "cached"}
              </div>
            </div>

            <div className="wm-va-meta-grid mt-3">
              <div>
                <div className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Account holder</div>
                <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{profile.accountHolder}</div>
              </div>
              <div>
                <div className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Virtual account no.</div>
                <div className="wm-num d-flex align-items-center gap-2" style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                  <span>{displayAccountNo}</span>
                  {revealedNo ? (
                    <button type="button" className="wm-va-inline-btn" onClick={() => setRevealedNo(null)} aria-label="Mask account number">
                      <i className="bi bi-eye-slash" aria-hidden="true" />
                    </button>
                  ) : (
                    <button type="button" className="wm-va-inline-btn" onClick={() => setRevealOpen(true)} aria-label="Reveal account number">
                      <i className="bi bi-eye" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <div>
                <div className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Sort / routing</div>
                <div className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{profile.sortCode} · {profile.swiftCode}</div>
              </div>
              <div>
                <div className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>M-Pesa Paybill</div>
                <div className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{profile.paybill}</div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.12)" }}>
              <button
                type="button"
                className="wm-btn wm-btn--gold wm-btn--sm"
                onClick={() => copyValue("Account number", revealedNo ?? profile.paybillAccount)}
              >
                <i className="bi bi-clipboard" aria-hidden="true" />
                Copy account no
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setQrOpen(true)}>
                <i className="bi bi-qr-code" aria-hidden="true" />
                Show QR
              </button>
              <button
                type="button"
                className="wm-btn wm-btn--primary wm-btn--sm"
                onClick={() => {
                  setTransferPresetDest(null);
                  setTransferOpen(true);
                }}
              >
                <i className="bi bi-send" aria-hidden="true" />
                Transfer out
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSimDepositOpen(true)}>
                <i className="bi bi-lightning-charge" aria-hidden="true" />
                Test credit
              </button>
            </div>
          </div>

          <div className="wm-va-side-kpis">
            <h1 id="f4-heading" style={{ fontSize: "1.25rem", margin: 0 }}>Virtual bank account</h1>
            <p className="wm-muted mb-2" style={{ fontSize: "0.8125rem" }}>
              Holds cash, receives salary &amp; M-Pesa deposits, sweeps repayments, transfers out.
            </p>
            <div className="row g-2">
              <div className="col-6">
                <div className="wm-kpi">
                  <div className="wm-kpi-label">30-day credits</div>
                  <div className="wm-kpi-value" style={{ fontSize: "1.125rem", color: "var(--brand-secondary)" }}>
                    <CountUp value={profile.monthInKes} prefix="KES " />
                  </div>
                </div>
              </div>
              <div className="col-6">
                <div className="wm-kpi">
                  <div className="wm-kpi-label">30-day transfers</div>
                  <div className="wm-kpi-value" style={{ fontSize: "1.125rem" }}>
                    <CountUp value={profile.monthOutKes} prefix="KES " />
                  </div>
                </div>
              </div>
              <div className="col-6">
                <div className="wm-kpi">
                  <div className="wm-kpi-label">Daily cap</div>
                  <div className="wm-kpi-value" style={{ fontSize: "1.125rem" }}>{kes(profile.dailyTransferCapKes)}</div>
                </div>
              </div>
              <div className="col-6">
                <div className="wm-kpi">
                  <div className="wm-kpi-label">Auto-sweep</div>
                  <div className="wm-kpi-value" style={{ fontSize: "1.125rem", color: autoSweep ? "var(--brand-secondary)" : "var(--text-secondary)" }}>
                    {autoSweep ? "Active" : "Paused"}
                  </div>
                </div>
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2 mt-2">
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAutoSweepOpen(true)}>
                <i className="bi bi-sliders" aria-hidden="true" />
                Auto-sweep settings
              </button>
              <Link href="/finance/wallet" className="wm-btn wm-btn--ghost wm-btn--sm">
                Open Wallet <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* S2 — DEPOSIT INSTRUCTIONS ------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f4-deposit">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f4-deposit">
              <i className="bi bi-box-arrow-in-down" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              Send money here
            </h2>
            <p className="wm-section-sub">M-Pesa Paybill, Kenyan bank EFT/PesaLink, or employer payroll credit.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setShareOpen(true)}>
              <i className="bi bi-share" aria-hidden="true" />
              Share details
            </button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setQrOpen(true)}>
              <i className="bi bi-qr-code" aria-hidden="true" />
              QR code
            </button>
          </div>
        </div>

        <div className="row g-3">
          {depositInstructions.map((rail) => (
            <div className="col-12 col-lg-4" key={rail.id}>
              <div className="wm-card p-3 h-100 d-flex flex-column">
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span style={{ fontWeight: 700, fontSize: "0.9375rem" }}>{rail.title}</span>
                  <span className="wm-sim-badge">{rail.badge}</span>
                </div>
                <div className="d-flex flex-wrap gap-2 mt-2 mb-2">
                  <span className="wm-chip wm-chip--neutral">ETA: {rail.eta}</span>
                  <span className="wm-chip wm-chip--neutral">{rail.fee}</span>
                </div>
                <div className="d-flex flex-column gap-2 my-2">
                  {rail.fields.map((field) => {
                    const isMaskedAcc = field.label === "Account no." && revealedNo;
                    const displayVal = isMaskedAcc ? revealedNo : field.value;
                    const canCopy = field.copyable || Boolean(isMaskedAcc);
                    return (
                      <div key={field.label} className="d-flex align-items-center justify-content-between gap-2 p-2 px-3" style={{ background: "var(--surface-2)", borderRadius: 9 }}>
                        <div style={{ minWidth: 0 }}>
                          <div className="wm-label">{field.label}</div>
                          <div className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem", wordBreak: "break-all" }}>{displayVal}</div>
                        </div>
                        {canCopy ? (
                          <button type="button" className="wm-icon-btn" style={{ width: 30, height: 30 }} aria-label={`Copy ${field.label}`} onClick={() => copyValue(field.label, displayVal)}>
                            <i className="bi bi-clipboard" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <p className="wm-muted mt-auto mb-2" style={{ fontSize: "0.75rem" }}>{rail.note}</p>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={() => setSimDepositOpen(true)}>
                  Simulate {rail.rail === "salary" ? "payroll credit" : "deposit"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S3 — ACCOUNT ACTIVITY ---------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f4-activity">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f4-activity">
              <i className="bi bi-arrow-left-right" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Account activity
            </h2>
            <p className="wm-section-sub">Credits and transfers scoped to this virtual account · {filteredActivities.length} records.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setFilterOpen(true)}>
              <i className="bi bi-funnel" aria-hidden="true" />
              Filter
            </button>
            <Link href="/finance/transactions" className="wm-btn wm-btn--ghost wm-btn--sm">
              Full ledger (F-2) <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="row g-3 mb-3">
          <div className="col-12 col-lg-8">
            <div className="d-flex flex-wrap gap-2 mb-2">
              <input
                className="form-control"
                style={{ maxWidth: 280 }}
                placeholder="Search ref or counterparty…"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                aria-label="Search virtual account activity"
              />
              {(["all", "in", "out"] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  className={`wm-btn wm-btn--sm ${directionFilter === dir ? "wm-btn--navy" : "wm-btn--outline"}`}
                  onClick={() => setDirectionFilter(dir)}
                >
                  {dir === "all" ? "All" : dir === "in" ? "Credits" : "Transfers out"}
                </button>
              ))}
            </div>
          </div>
          <div className="col-12 col-lg-4">
            <div className="wm-card p-2 px-3">
              <div className="wm-label mb-1">6-month cashflow</div>
              <div style={{ width: "100%", height: 92 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cashflowChart} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-3)" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(val: number, name: string) => [kes(val), name === "credits" ? "Credits" : "Debits"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10 }} />
                    <Bar dataKey="credits" fill="var(--brand-secondary)" radius={[4, 4, 0, 0]} maxBarSize={14} />
                    <Bar dataKey="debits" fill="var(--brand-primary)" radius={[4, 4, 0, 0]} maxBarSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Virtual bank account activity</caption>
            <thead>
              <tr>
                <th scope="col">Date (EAT)</th>
                <th scope="col">Activity</th>
                <th scope="col">Type</th>
                <th scope="col">Channel</th>
                <th scope="col">Amount</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredActivities.map((item) => (
                <tr key={item.id}>
                  <td data-label="Date (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{item.at}</td>
                  <td data-label="Activity">
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{item.title}</div>
                    <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>{item.counterparty} · {item.ref}</div>
                  </td>
                  <td data-label="Type"><span className="wm-chip" style={chipStyle(actTone(item.type))}>{item.type.replace("-", " ")}</span></td>
                  <td data-label="Channel" style={{ fontSize: "0.75rem" }}>{item.channel}</td>
                  <td data-label="Amount" className="wm-num" style={{ fontWeight: 700, color: item.amountKes > 0 ? "var(--brand-secondary)" : "var(--text-primary)" }}>
                    {item.amountKes > 0 ? "+" : ""}{kes(item.amountKes)}
                  </td>
                  <td data-label="Status"><span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(item.status))}>{item.status}</span></td>
                  <td data-label="Actions">
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setActivityTarget(item)}>Details</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S4 — TRANSFER OUT WIZARD ------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f4-transfer">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f4-transfer">
              <i className="bi bi-send" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Transfer out
            </h2>
            <p className="wm-section-sub">Send cash from your virtual account to M-Pesa, bank EFT, Workmo Wallet or a linked account.</p>
          </div>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              setTransferPresetDest(null);
              setTransferOpen(true);
            }}
          >
            Open 4-step wizard <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </div>

        <div className="row g-3">
          {[
            { label: "To M-Pesa", icon: "bi-phone", detail: "+254 7•• ••• •78 · instant (SIMULATED)", type: "mpesa" as const },
            { label: "To Bank EFT", icon: "bi-bank", detail: "Equity •••• 4412 · PesaLink / EFT", type: "bank" as const },
            { label: "To Workmo Wallet", icon: "bi-wallet2", detail: "Instant internal ledger transfer", type: "wallet" as const },
          ].map((card) => (
            <div className="col-12 col-md-4" key={card.label}>
              <div className="wm-card p-3 h-100 d-flex flex-column">
                <div className="d-flex align-items-center gap-2">
                  <i className={`bi ${card.icon}`} aria-hidden="true" style={{ color: "var(--brand-primary)", fontSize: "1.15rem" }} />
                  <strong style={{ fontSize: "0.9375rem" }}>{card.label}</strong>
                </div>
                <p className="wm-muted mt-1 mb-3" style={{ fontSize: "0.75rem" }}>{card.detail}</p>
                <button
                  type="button"
                  className="wm-btn wm-btn--outline wm-btn--sm mt-auto align-self-start"
                  onClick={() => {
                    const dest = destinations.find((d) => d.type === card.type) ?? null;
                    setTransferPresetDest(dest);
                    setTransferOpen(true);
                  }}
                >
                  Start transfer
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S5 — SALARY REDIRECT ----------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f4-salary">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f4-salary">
              <i className="bi bi-building-check" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Salary redirect
            </h2>
            <p className="wm-section-sub">Employer payroll lands here directly, enabling automatic loan repayments.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setSalaryOpen(true)}>
            <i className="bi bi-plus-lg" aria-hidden="true" />
            Add salary redirect
          </button>
        </div>

        <div className="row g-3">
          {mandates.map((mandate) => (
            <div className="col-12 col-md-6" key={mandate.id}>
              <div className="wm-card p-3 h-100">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <strong style={{ fontSize: "0.9375rem" }}>{mandate.employer}</strong>
                  <span className="wm-chip wm-chip--dot ms-auto" style={chipStyle(statusTone(mandate.status))}>
                    {mandate.status.replace("-", " ")}
                  </span>
                </div>
                <div className="wm-muted" style={{ fontSize: "0.75rem" }}>{mandate.role} · {mandate.country} · {mandate.ref}</div>
                <div className="d-flex flex-wrap gap-2 mt-2">
                  <span className="wm-chip wm-chip--neutral">{mandate.sharePct}% (~{kes(mandate.expectedKes)})</span>
                  <span className="wm-chip wm-chip--neutral">Payday: {mandate.payday}</span>
                </div>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                  <span className="wm-muted" style={{ fontSize: "0.75rem" }}>{mandate.confirmedAt}</span>
                  <button
                    type="button"
                    className={`wm-btn wm-btn--sm ${mandate.autoRepay ? "wm-btn--primary" : "wm-btn--outline"}`}
                    onClick={() => void toggleMandateAutoRepay(mandate)}
                  >
                    <i className={`bi ${mandate.autoRepay ? "bi-check2-circle" : "bi-pause-circle"}`} aria-hidden="true" />
                    Auto-repay {mandate.autoRepay ? "ON" : "OFF"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S6 — LINKED DESTINATIONS ------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f4-linked">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f4-linked">
              <i className="bi bi-link-45deg" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Linked destinations
            </h2>
            <p className="wm-section-sub">Saved M-Pesa, bank and wallet payout accounts · {destinations.length} destinations.</p>
          </div>
          <Link href="/finance/linked" className="wm-btn wm-btn--outline wm-btn--sm">
            Manage in F-12 <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Linked payout destinations</caption>
            <thead>
              <tr>
                <th scope="col">Destination</th>
                <th scope="col">Type</th>
                <th scope="col">Number</th>
                <th scope="col">Status</th>
                <th scope="col">Daily cap</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {destinations.map((dest) => (
                <tr key={dest.id}>
                  <td data-label="Destination">
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{dest.label}</div>
                    <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{dest.holder}</div>
                  </td>
                  <td data-label="Type"><span className="wm-chip wm-chip--neutral">{dest.type}</span></td>
                  <td data-label="Number" className="wm-num" style={{ fontSize: "0.75rem" }}>{dest.masked}</td>
                  <td data-label="Status">
                    <div className="d-flex flex-wrap gap-1">
                      <span className="wm-chip wm-chip--dot" style={chipStyle(dest.verified ? "--brand-secondary" : "--brand-warning")}>
                        {dest.verified ? "verified" : "pending"}
                      </span>
                      {dest.adminGated ? <span className="wm-chip" style={chipStyle("--brand-warning")}>admin-gated</span> : null}
                    </div>
                  </td>
                  <td data-label="Daily cap" className="wm-num">{kes(dest.dailyCapKes)}</td>
                  <td data-label="Actions">
                    <div className="d-flex gap-1 justify-content-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setDestTarget(dest)}>Details</button>
                      <button
                        type="button"
                        className="wm-btn wm-btn--primary wm-btn--sm"
                        disabled={!dest.verified}
                        onClick={() => {
                          setTransferPresetDest(dest);
                          setTransferOpen(true);
                        }}
                      >
                        Send
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S7 — STATEMENTS ---------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f4-statements">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f4-statements">
              <i className="bi bi-file-earmark-spreadsheet" aria-hidden="true" style={{ color: "var(--brand-info)" }} />
              Virtual account statements
            </h2>
            <p className="wm-section-sub">Monthly opening, credits, debits and closing balances · {statements.length} months.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setStmtGenOpen(true)}>
              <i className="bi bi-plus-lg" aria-hidden="true" />
              Generate statement
            </button>
            <Link href="/finance/statements" className="wm-btn wm-btn--ghost wm-btn--sm">
              All statements (F-10) <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Monthly virtual account statements</caption>
            <thead>
              <tr>
                <th scope="col">Period</th>
                <th scope="col">Opening</th>
                <th scope="col">Credits</th>
                <th scope="col">Debits</th>
                <th scope="col">Closing</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {statements.slice(0, 6).map((stmt) => (
                <tr key={stmt.id}>
                  <td data-label="Period">
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{stmt.period}</div>
                    <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>{stmt.ref} · {stmt.txCount} tx</div>
                  </td>
                  <td data-label="Opening" className="wm-num">{kes(stmt.openingKes)}</td>
                  <td data-label="Credits" className="wm-num" style={{ color: "var(--brand-secondary)" }}>+{kes(stmt.creditsKes)}</td>
                  <td data-label="Debits" className="wm-num">-{kes(stmt.debitsKes)}</td>
                  <td data-label="Closing" className="wm-num" style={{ fontWeight: 700 }}>{kes(stmt.closingKes)}</td>
                  <td data-label="Status">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(stmt.status))}>{stmt.status}</span>
                  </td>
                  <td data-label="Actions">
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setStmtTarget(stmt)}>Preview / PDF</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S8 — SECURITY & ACCESS AUDIT --------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f4-security">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f4-security">
              <i className="bi bi-shield-lock" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Security &amp; access audit
            </h2>
            <p className="wm-section-sub">Account locked to {profile.lockedToMemberId} · routing changes are admin-gated.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSecurityOpen(true)}>
              Security rules
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAuditDrawerOpen(true)}>
              Full audit ({audit.length})
            </button>
            <Link href="/app/account" className="wm-btn wm-btn--ghost wm-btn--sm">
              J-15 Account <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Virtual account security and access audit</caption>
            <thead>
              <tr>
                <th scope="col">When (EAT)</th>
                <th scope="col">Actor</th>
                <th scope="col">Action</th>
                <th scope="col">Detail</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {audit.slice(0, 6).map((entry) => (
                <tr key={entry.id}>
                  <td data-label="When (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{entry.at}</td>
                  <td data-label="Actor">{entry.actor}</td>
                  <td data-label="Action" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{entry.action}</td>
                  <td data-label="Detail" className="wm-muted" style={{ fontSize: "0.75rem" }}>{entry.detail}</td>
                  <td data-label="Source" className="wm-num" style={{ fontSize: "0.6875rem" }}>{entry.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ————— overlays (14+) ————— */}
      <RevealAccountModal
        open={revealOpen}
        onClose={() => setRevealOpen(false)}
        masked={profile.accountNoMasked}
        onRevealed={(fullNumber, auditEntry) => {
          setRevealedNo(fullNumber);
          setAudit((cur) => [auditEntry, ...cur]);
        }}
      />
      <QrDepositModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        bankName={profile.bankName}
        holder={profile.accountHolder}
        accountNo={revealedNo ?? profile.paybillAccount}
        paybill={profile.paybill}
        onCopy={copyValue}
        onSimulateDeposit={() => {
          setQrOpen(false);
          setSimDepositOpen(true);
        }}
      />
      <SimulateDepositModal
        open={simDepositOpen}
        onClose={() => setSimDepositOpen(false)}
        currentBalanceKes={balanceKes}
        onCredited={(activity, nextBalance, auditEntry) => {
          setBalanceKes(nextBalance);
          setActivities((cur) => [activity, ...cur]);
          setAudit((cur) => [auditEntry, ...cur]);
          setFlashCredit(true);
          window.setTimeout(() => setFlashCredit(false), 900);
        }}
      />
      <TransferOutWizard
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        balanceKes={balanceKes}
        dailyCapKes={profile.dailyTransferCapKes}
        destinations={destinations}
        initialDestination={transferPresetDest}
        onTransferred={(activity, nextBalance, auditEntry) => {
          setBalanceKes(nextBalance);
          setActivities((cur) => [activity, ...cur]);
          setAudit((cur) => [auditEntry, ...cur]);
        }}
      />
      <SalaryRedirectWizard
        open={salaryOpen}
        onClose={() => setSalaryOpen(false)}
        onCreated={(mandate, auditEntry) => {
          setMandates((cur) => [mandate, ...cur]);
          setAudit((cur) => [auditEntry, ...cur]);
        }}
      />
      <VirtualActivityDrawer open={Boolean(activityTarget)} onClose={() => setActivityTarget(null)} activity={activityTarget} />
      <VirtualFilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        direction={directionFilter}
        channel={channelFilter}
        onChange={(vals) => {
          setDirectionFilter(vals.direction);
          setChannelFilter(vals.channel);
        }}
        onReset={() => {
          setDirectionFilter("all");
          setChannelFilter("all");
          setSearchText("");
        }}
      />
      <DestinationDrawer
        open={Boolean(destTarget)}
        onClose={() => setDestTarget(null)}
        destination={destTarget}
        onTransferHere={(dest) => {
          setTransferPresetDest(dest);
          setTransferOpen(true);
        }}
      />
      <StatementPreviewModal open={Boolean(stmtTarget)} onClose={() => setStmtTarget(null)} statement={stmtTarget} />
      <StatementGenerateModal
        open={stmtGenOpen}
        onClose={() => setStmtGenOpen(false)}
        onGenerated={(_ref, auditEntry) => setAudit((cur) => [auditEntry, ...cur])}
      />
      <AccountSecurityModal open={securityOpen} onClose={() => setSecurityOpen(false)} />
      <VirtualAuditDrawer open={auditDrawerOpen} onClose={() => setAuditDrawerOpen(false)} audit={audit} />
      <ShareDepositModal open={shareOpen} onClose={() => setShareOpen(false)} paybill={profile.paybill} accountNo={profile.paybillAccount} />
      <AutoSweepModal open={autoSweepOpen} onClose={() => setAutoSweepOpen(false)} enabled={autoSweep} onToggle={setAutoSweep} />
    </div>
  );
}
