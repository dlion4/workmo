"use client";

import Link from "@/compat/link";
import { useEffect, useRef, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  AutoCollectModal,
  CompareModelsModal,
  ContractModal,
  EarlyRepayWizard,
  HistoryDetailModal,
  LockModelWizard,
  MissedPaymentModal,
  RepaymentHelpModal,
  RestructureWizard,
  ScheduleExportModal,
} from "@/job-dashboard/components/finance/repayment-overlays";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  buildFixedSchedule,
  buildLumpProjection,
  buildPaygProjection,
  modelLabels,
  type AutoCollection,
  type ModelHistoryEntry,
  type RepaymentContract,
  type RepaymentLoan,
  type RepaymentModel,
} from "@/job-dashboard/data/repayment";

function useInView(threshold = 0.2) {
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

export function RepaymentPage({
  initialLoans,
  autoCollection: initialAuto,
  history: initialHistory,
  contracts,
  termOptions,
  paygOptions,
  source,
}: {
  initialLoans: RepaymentLoan[];
  autoCollection: AutoCollection;
  history: ModelHistoryEntry[];
  contracts: RepaymentContract[];
  termOptions: number[];
  paygOptions: number[];
  source: "database" | "mock";
}) {
  const toast = useToast();
  const [loans, setLoans] = useState<RepaymentLoan[]>(initialLoans);
  const [history, setHistory] = useState<ModelHistoryEntry[]>(initialHistory);
  const [autoCollection, setAutoCollection] = useState<AutoCollection>(initialAuto);
  const [selectedRef, setSelectedRef] = useState(initialLoans[0]?.ref ?? "");
  const [model, setModel] = useState<RepaymentModel>(initialLoans[0]?.lockedModel ?? "fixed");
  const [term, setTerm] = useState(initialLoans[0]?.termMonths ?? 3);
  const [paygShare, setPaygShare] = useState(10);
  const [lumpAmount, setLumpAmount] = useState(10000);

  const [lockOpen, setLockOpen] = useState(false);
  const [earlyOpen, setEarlyOpen] = useState(false);
  const [restructureOpen, setRestructureOpen] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<ModelHistoryEntry | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [contractTarget, setContractTarget] = useState<RepaymentContract | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [missedOpen, setMissedOpen] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);

  const amortCurve = useInView(0.2);
  const compareChart = useInView(0.2);

  const loan = loans.find((item) => item.ref === selectedRef) ?? loans[0];
  const outstanding = loan.outstandingKes;

  const fixedSchedule = buildFixedSchedule(outstanding, loan.interestPct, term);
  const fixedInstalment = fixedSchedule[0]?.instalmentKes ?? 0;
  const fixedTotal = fixedSchedule.reduce((sum, row) => sum + row.instalmentKes, 0);

  const payg = buildPaygProjection(outstanding, loan.monthlySalaryKes, paygShare);
  const lump = buildLumpProjection(outstanding, lumpAmount, loan.interestPct);

  const activeSummary = model === "fixed"
    ? { instalmentKes: fixedInstalment, months: term, totalKes: fixedTotal, interestKes: Math.max(0, fixedTotal - outstanding), bonusKes: 0, savedKes: 0 }
    : model === "payg"
      ? { instalmentKes: payg.monthlyKes, months: payg.months, totalKes: payg.totalKes, interestKes: Math.max(0, payg.totalKes - outstanding), bonusKes: 0, savedKes: 0 }
      : { instalmentKes: lumpAmount, months: lump.months, totalKes: lump.totalKes, interestKes: lump.interestKes, bonusKes: lump.bonusKes, savedKes: lump.savedKes };

  const schedule = model === "fixed" ? fixedSchedule : buildFixedSchedule(outstanding, loan.interestPct, Math.max(1, activeSummary.months));
  const curve = schedule.slice(0, 24).map((row) => ({ period: `P${row.period}`, balance: row.balanceKes, principal: row.principalKes, interest: row.interestKes }));

  const comparisonRows: { model: RepaymentModel; instalmentKes: number; months: number; totalKes: number; interestKes: number; savingKes: number }[] = [
    { model: "fixed", instalmentKes: fixedInstalment, months: term, totalKes: fixedTotal, interestKes: Math.max(0, fixedTotal - outstanding), savingKes: 0 },
    { model: "payg", instalmentKes: payg.monthlyKes, months: payg.months, totalKes: payg.totalKes, interestKes: Math.max(0, payg.totalKes - outstanding), savingKes: Math.max(0, fixedTotal - payg.totalKes) },
    { model: "lump", instalmentKes: lumpAmount, months: lump.months, totalKes: lump.totalKes, interestKes: lump.interestKes, savingKes: Math.max(0, fixedTotal - lump.totalKes) },
  ];

  const paidPct = Math.round((loan.repaidKes / Math.max(1, loan.totalRepayableKes)) * 100);

  const selectLoan = (ref: string) => {
    const next = loans.find((item) => item.ref === ref);
    setSelectedRef(ref);
    if (next) {
      setModel(next.lockedModel ?? "fixed");
      setTerm(next.termMonths || 3);
    }
  };

  const refreshPreview = async () => {
    setPreviewBusy(true);
    try {
      await fetch("/api/finance/repayment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loanRef: loan.ref, model, termMonths: term, sharePct: paygShare, monthlyKes: lumpAmount }),
      });
      toast.push(`Schedule recalculated: ${modelLabels[model].label} (SIMULATED preview).`, "info");
    } catch {
      toast.push("Preview service unavailable — figures computed locally.", "warn");
    } finally {
      setPreviewBusy(false);
    }
  };

  return (
    <div className="page-fin-repayment">
      {/* S1 — LOAN SUMMARY -------------------------------------------- */}
      <section className="wm-section wm-reveal" aria-labelledby="f3-summary">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f3-summary">
              <i className="bi bi-calendar3" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Loan summary
            </h2>
            <p className="wm-section-sub">Pick a loan, then compare and lock a repayment model · {source === "database" ? "ledger-synced" : "session snapshot"}.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <label className="wm-btn wm-btn--outline wm-btn--sm align-self-center" style={{ cursor: "pointer" }}>
              <i className="bi bi-list-ul" aria-hidden="true" />
              <select value={selectedRef} onChange={(event) => selectLoan(event.target.value)} style={{ border: 0, background: "transparent", font: "inherit", color: "inherit", maxWidth: 220 }} aria-label="Select loan">
                {loans.map((item) => (
                  <option key={item.ref} value={item.ref}>{item.ref} · {item.contractType}</option>
                ))}
              </select>
            </label>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setHelpOpen(true)}>
              <i className="bi bi-question-circle" aria-hidden="true" />
              How models work
            </button>
          </div>
        </div>

        <div className="wm-repay-summary">
          <div className="wm-repay-summary-main">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-num" style={{ fontWeight: 700 }}>{loan.ref}</span>
              <span className="wm-chip" style={chipStyle(loan.contractType.includes("Local") ? "--contract-local-first" : loan.contractType === "Customizable" ? "--contract-customizable" : "--contract-total-cover")}>{loan.contractType}</span>
              <span className="wm-chip wm-chip--dot" style={chipStyle(loan.status === "repaying" ? "--brand-primary" : loan.status === "settled" ? "--brand-secondary" : "--brand-danger")}>{loan.status}</span>
              {loan.lockedModel ? (
                <span className="wm-chip" style={chipStyle(modelLabels[loan.lockedModel].tone)}>locked · {modelLabels[loan.lockedModel].label}</span>
              ) : (
                <span className="wm-chip" style={chipStyle("--brand-warning")}>model not locked</span>
              )}
            </div>
            <h3 style={{ fontSize: "1.0625rem", margin: "6px 0 2px" }}>{loan.employer}</h3>
            <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>
              {loan.country} · disbursed {loan.disbursedAt} · repaid {paidPct}%
            </div>
            <div className="d-flex flex-wrap gap-2 mt-3">
              {[
                { label: "Principal", value: kes(loan.principalKes) },
                { label: "Interest / fee", value: `${loan.interestPct}%` },
                { label: "Total repayable", value: kes(loan.totalRepayableKes) },
                { label: "Outstanding", value: kes(loan.outstandingKes) },
                { label: "Repaid", value: kes(loan.repaidKes) },
              ].map((item) => (
                <div key={item.label} className="wm-repay-fact">
                  <div className="wm-label">{item.label}</div>
                  <div className="wm-num" style={{ fontWeight: 700 }}>{item.value}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="wm-repay-summary-side">
            <div className="wm-ring">
              <svg viewBox="0 0 96 96" width="96" height="96" role="img" aria-label={`${paidPct}% repaid`}>
                <circle cx="48" cy="48" r="39" fill="none" stroke="var(--surface-3)" strokeWidth="9" />
                <circle cx="48" cy="48" r="39" fill="none" stroke="var(--brand-primary)" strokeWidth="9" strokeLinecap="round" strokeDasharray={245} strokeDashoffset={245 * (1 - paidPct / 100)} transform="rotate(-90 48 48)" style={{ transition: "stroke-dashoffset 600ms var(--ease-out)" }} />
                <text x="48" y="53" textAnchor="middle" style={{ fontFamily: "var(--font-numeric)", fontSize: "18px", fontWeight: 700, fill: "var(--text-primary)" }}>{paidPct}%</text>
              </svg>
              <span className="wm-label">repaid</span>
            </div>
            <div className="mt-2">
              <div className="wm-label">Repayment start trigger</div>
              <div style={{ fontSize: "0.8125rem" }}>{loan.repaymentStartTrigger}</div>
              <div className="wm-label mt-2">Next instalment</div>
              <div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{loan.nextInstalmentAt}</div>
            </div>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-3 w-100" onClick={() => setLockOpen(true)}>
              <i className="bi bi-lock" aria-hidden="true" />
              {loan.lockedModel ? "Change locked model" : "Lock a model"}
            </button>
          </div>
        </div>

        <div className="wm-kpi-row mt-3">
          <div className="wm-kpi"><div className="wm-kpi-label">Outstanding</div><div className="wm-kpi-value">{kes(loan.outstandingKes)}</div><div className="wm-kpi-note">{loan.ref}</div></div>
          <div className="wm-kpi"><div className="wm-kpi-label">Monthly salary</div><div className="wm-kpi-value">{kes(loan.monthlySalaryKes)}</div><div className="wm-kpi-note">Used for pay-as-you-go</div></div>
          <div className="wm-kpi"><div className="wm-kpi-label">Active model</div><div className="wm-kpi-value" style={{ fontSize: "1.125rem" }}>{modelLabels[model].label}</div><div className="wm-kpi-note">{activeSummary.months} months</div></div>
          <div className="wm-kpi"><div className="wm-kpi-label">Grace period</div><div className="wm-kpi-value">{loan.graceDays} days</div><div className="wm-kpi-note">{loan.channel}</div></div>
        </div>
      </section>

      {/* S2 — MODEL COMPARISON ---------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f3-models">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f3-models">
              <i className="bi bi-sliders" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Repayment model comparison
            </h2>
            <p className="wm-section-sub">Live figures on {kes(outstanding)} outstanding — choose the one that matches your income.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setCompareOpen(true)}>
              <i className="bi bi-columns-gap" aria-hidden="true" />
              Compare side-by-side
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => void refreshPreview()} disabled={previewBusy}>
              <i className="bi bi-arrow-clockwise" aria-hidden="true" />
              {previewBusy ? "Recalculating…" : "Recalculate"}
            </button>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-12 col-xl-4">
            <div className={`wm-model-card${model === "fixed" ? " wm-model-card--active" : ""}`}>
              <div className="d-flex align-items-center gap-2">
                <span className="wm-model-icon" style={{ color: "var(--brand-primary)" }}><i className="bi bi-calendar3" aria-hidden="true" /></span>
                <div><div className="wm-label">Fixed duration</div><div style={{ fontWeight: 700 }}>Same amount monthly</div></div>
                <button type="button" className="wm-btn wm-btn--sm ms-auto" style={model === "fixed" ? { background: "var(--brand-primary)", color: "var(--text-on-primary)", borderColor: "transparent" } : { borderColor: "var(--border-strong)", color: "var(--text-primary)", background: "var(--surface-1)" }} onClick={() => setModel("fixed")} aria-pressed={model === "fixed"}>
                  {model === "fixed" ? "Selected" : "Select"}
                </button>
              </div>
              <div className="wm-num mt-3" style={{ fontSize: "1.5rem", fontWeight: 700 }}>{kes(fixedInstalment)}<span className="wm-muted" style={{ fontSize: "0.75rem", fontWeight: 500 }}> / month</span></div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>{kes(fixedTotal)} total · {kes(Math.max(0, fixedTotal - outstanding))} interest</div>
              <div className="d-flex flex-wrap gap-1 mt-2">
                {termOptions.filter((value) => value <= 12 || value === 18 || value === 24).map((value) => (
                  <button key={value} type="button" className={`wm-btn wm-btn--sm ${term === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => { setTerm(value); setModel("fixed"); }} aria-pressed={term === value}>
                    {value}mo
                  </button>
                ))}
              </div>
              <div className="wm-muted mt-2" style={{ fontSize: "0.6875rem" }}>Reducing balance · no early-clear penalty.</div>
            </div>
          </div>

          <div className="col-12 col-xl-4">
            <div className={`wm-model-card${model === "payg" ? " wm-model-card--active" : ""}`}>
              <div className="d-flex align-items-center gap-2">
                <span className="wm-model-icon" style={{ color: "var(--brand-accent)" }}><i className="bi bi-percent" aria-hidden="true" /></span>
                <div><div className="wm-label">Pay-as-you-go</div><div style={{ fontWeight: 700 }}>Share of salary</div></div>
                <button type="button" className="wm-btn wm-btn--sm ms-auto" style={model === "payg" ? { background: "var(--brand-accent)", color: "var(--text-on-accent)", borderColor: "transparent" } : { borderColor: "var(--border-strong)", color: "var(--text-primary)", background: "var(--surface-1)" }} onClick={() => setModel("payg")} aria-pressed={model === "payg"}>
                  {model === "payg" ? "Selected" : "Select"}
                </button>
              </div>
              <div className="wm-num mt-3" style={{ fontSize: "1.5rem", fontWeight: 700 }}>{kes(payg.monthlyKes)}<span className="wm-muted" style={{ fontSize: "0.75rem", fontWeight: 500 }}> / month</span></div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Range {kes(payg.lowKes)}–{kes(payg.highKes)} · clears in about {payg.months} months</div>
              <label className="wm-label mt-3" htmlFor="payg-share">{paygShare}% of salary</label>
              <input id="payg-share" type="range" className="form-range" min={5} max={20} step={1} value={paygShare} onChange={(event) => { setPaygShare(Number(event.target.value)); setModel("payg"); }} />
              <div className="d-flex flex-wrap gap-1">
                {paygOptions.map((value) => (
                  <button key={value} type="button" className={`wm-btn wm-btn--sm ${paygShare === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => { setPaygShare(value); setModel("payg"); }}>{value}%</button>
                ))}
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-4">
            <div className={`wm-model-card${model === "lump" ? " wm-model-card--active" : ""}`}>
              <div className="d-flex align-items-center gap-2">
                <span className="wm-model-icon" style={{ color: "var(--brand-secondary)" }}><i className="bi bi-lightning-charge" aria-hidden="true" /></span>
                <div><div className="wm-label">Lump-sum / early-clear</div><div style={{ fontWeight: 700 }}>Pay more, clear sooner</div></div>
                <button type="button" className="wm-btn wm-btn--sm ms-auto" style={model === "lump" ? { background: "var(--brand-secondary)", color: "var(--text-on-primary)", borderColor: "transparent" } : { borderColor: "var(--border-strong)", color: "var(--text-primary)", background: "var(--surface-1)" }} onClick={() => setModel("lump")} aria-pressed={model === "lump"}>
                  {model === "lump" ? "Selected" : "Select"}
                </button>
              </div>
              <div className="wm-num mt-3" style={{ fontSize: "1.5rem", fontWeight: 700 }}>{kes(lumpAmount)}<span className="wm-muted" style={{ fontSize: "0.75rem", fontWeight: 500 }}> / month</span></div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Clears in {lump.months} months · {kes(lump.bonusKes)} early-clear bonus</div>
              <label className="wm-label mt-3" htmlFor="lump-amount">Monthly amount (KES)</label>
              <input id="lump-amount" type="number" className="form-control mt-1 wm-num" min={500} max={outstanding} step={500} value={lumpAmount} onChange={(event) => { setLumpAmount(Math.max(0, Math.min(outstanding, Number(event.target.value) || 0))); setModel("lump"); }} />
              <div className="d-flex flex-wrap gap-1 mt-2">
                {[5000, 10000, Math.round(outstanding / 4), outstanding].map((value) => (
                  <button key={value} type="button" className={`wm-btn wm-btn--sm ${lumpAmount === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => { setLumpAmount(value); setModel("lump"); }}>{value === outstanding ? "Clear now" : kes(value)}</button>
                ))}
              </div>
              <div className="wm-muted mt-2" style={{ fontSize: "0.6875rem" }}>{kes(lump.savedKes)} total interest/bonus saved.</div>
            </div>
          </div>
        </div>

        <div className="wm-compare-strip mt-3">
          <div className="d-flex flex-wrap align-items-center gap-3">
            <span className="wm-label">Selected plan</span>
            <span className="wm-chip" style={chipStyle(modelLabels[model].tone)}>{modelLabels[model].label}</span>
            <span className="wm-num" style={{ fontWeight: 700 }}>{kes(activeSummary.instalmentKes)} × {activeSummary.months} months</span>
            <span className="wm-muted wm-num" style={{ fontSize: "0.8125rem" }}>Total {kes(activeSummary.totalKes)} · interest {kes(activeSummary.interestKes)}</span>
            <span className="wm-chip wm-chip--neutral ms-auto">{comparisonRows.find((row) => row.model === model)?.savingKes ? `saves ${kes(comparisonRows.find((row) => row.model === model)?.savingKes ?? 0)}` : "baseline plan"}</span>
          </div>
          <div ref={compareChart.ref} className={`wm-os-draw ${compareChart.seen ? "wm-os-draw--in" : ""}`} style={{ width: "100%", height: 104 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonRows.map((row) => ({ name: modelLabels[row.model].label.split(" ")[0], total: row.totalKes }))} margin={{ top: 6, right: 8, bottom: 0, left: -20 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value: number) => [kes(value), "Total cost"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10 }} />
                <Bar dataKey="total" radius={[4, 4, 0, 0]} maxBarSize={44}>
                  {comparisonRows.map((row) => (
                    <Cell key={row.model} fill={`var(${modelLabels[row.model].tone})`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* S3 — AMORTIZATION -------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f3-amort">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f3-amort">
              <i className="bi bi-graph-up" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Amortisation schedule
            </h2>
            <p className="wm-section-sub">{modelLabels[model].label} · {schedule.length} periods · recalculates live when you change the term or amount.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setExportOpen(true)}>
            <i className="bi bi-download" aria-hidden="true" />
            Export schedule
          </button>
        </div>

        <div ref={amortCurve.ref} className={`wm-os-draw ${amortCurve.seen ? "wm-os-draw--in" : ""}`} style={{ width: "100%", height: 200 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curve} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="var(--surface-3)" vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value: number, name: string) => [kes(value), name === "balance" ? "Balance" : name === "principal" ? "Principal" : "Interest"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10 }} />
              <Line type="monotone" dataKey="balance" stroke="var(--brand-warning)" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="principal" stroke="var(--brand-primary)" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="interest" stroke="var(--brand-purple)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="table-responsive mt-3">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Amortisation schedule for the selected model</caption>
            <thead>
              <tr>
                <th scope="col">Period</th>
                <th scope="col">Date (EAT)</th>
                <th scope="col">Principal</th>
                <th scope="col">Interest</th>
                <th scope="col">Instalment</th>
                <th scope="col">Balance</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {schedule.slice(0, 18).map((row) => (
                <tr key={row.period}>
                  <td data-label="Period" className="wm-num">{row.period}</td>
                  <td data-label="Date (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{row.date}</td>
                  <td data-label="Principal" className="wm-num">{kes(row.principalKes)}</td>
                  <td data-label="Interest" className="wm-num">{kes(row.interestKes)}</td>
                  <td data-label="Instalment" className="wm-num" style={{ fontWeight: 600 }}>{kes(row.instalmentKes)}</td>
                  <td data-label="Balance" className="wm-num">{kes(row.balanceKes)}</td>
                  <td data-label="Status">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(row.status === "paid" ? "--brand-secondary" : row.status === "due" ? "--brand-warning" : "--app-saved")}>{row.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {schedule.length > 18 ? (
          <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.75rem" }}>Showing the first 18 of {schedule.length} periods — export for the full schedule.</p>
        ) : null}
      </section>

      {/* S4 — CONFIRM / CHANGE MODEL ---------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f3-lock">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f3-lock">
              <i className="bi bi-lock" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Confirm or change your model
            </h2>
            <p className="wm-section-sub">Locking with 2FA fixes your schedule. Changing a locked plan needs 2FA and writes an audit entry.</p>
          </div>
        </div>
        <div className="row g-3">
          <div className="col-12 col-lg-7">
            <div className="wm-card p-3 h-100">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="wm-chip" style={chipStyle(modelLabels[model].tone)}>{modelLabels[model].label}</span>
                <span className="wm-chip wm-chip--neutral">{activeSummary.months} months</span>
                <span className="wm-chip wm-chip--neutral">{kes(activeSummary.instalmentKes)} / month</span>
                {loan.lockedModel ? <span className="wm-chip" style={chipStyle("--brand-secondary")}>locked since {loan.lockedAt}</span> : null}
              </div>
              <div className="row g-2 mt-2">
                <div className="col-6"><div className="wm-label">Total repayable</div><div className="wm-num" style={{ fontWeight: 700 }}>{kes(activeSummary.totalKes)}</div></div>
                <div className="col-6"><div className="wm-label">Interest / fee</div><div className="wm-num" style={{ fontWeight: 700 }}>{kes(activeSummary.interestKes)}</div></div>
                <div className="col-6"><div className="wm-label">Next instalment</div><div className="wm-num" style={{ fontWeight: 700 }}>{loan.nextInstalmentAt}</div></div>
                <div className="col-6"><div className="wm-label">Channel</div><div style={{ fontWeight: 700, fontSize: "0.8125rem" }}>{loan.channel}</div></div>
              </div>
              <div className="d-flex flex-wrap gap-2 mt-3">
                <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setLockOpen(true)}>
                  <i className="bi bi-shield-lock" aria-hidden="true" />
                  {loan.lockedModel ? "Change model (2FA)" : "Lock this model (2FA)"}
                </button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setRestructureOpen(true)}>
                  Restructure term
                </button>
                <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setMissedOpen(true)}>
                  If I miss a payment
                </button>
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-5">
            <div className="wm-card p-3 h-100" style={{ background: "var(--surface-2)" }}>
              <div className="wm-label">Model change policy</div>
              <ul className="mb-0 ps-3 mt-1" style={{ fontSize: "0.8125rem" }}>
                <li>One free model change before the first instalment.</li>
                <li>After locking, changes need 2FA and an audit entry.</li>
                <li>Restructures above {kes(loan.adminThresholdKes)} need admin approval.</li>
                <li>No penalty for early repayment or early clearing.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* S5 — EARLY REPAYMENT ----------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f3-early">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f3-early">
              <i className="bi bi-lightning-charge" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              Early repayment
            </h2>
            <p className="wm-section-sub">Pay any amount now — the balance and remaining schedule update immediately.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setEarlyOpen(true)}>
            Clear early now
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </div>
        <div className="row g-3">
          <div className="col-12 col-md-4"><div className="wm-card p-3 h-100"><div className="wm-label">Outstanding</div><div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(loan.outstandingKes)}</div><div className="wm-muted" style={{ fontSize: "0.75rem" }}>{loan.ref}</div><button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-2" onClick={() => setEarlyOpen(true)}>Pay part now</button></div></div>
          <div className="col-12 col-md-4"><div className="wm-card p-3 h-100"><div className="wm-label">Clear-all amount</div><div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(loan.outstandingKes)}</div><div className="wm-muted" style={{ fontSize: "0.75rem" }}>Settle in one payment · loan-free status</div><button type="button" className="wm-btn wm-btn--primary wm-btn--sm mt-2" onClick={() => setEarlyOpen(true)}>Clear in full</button></div></div>
          <div className="col-12 col-md-4"><div className="wm-card p-3 h-100" style={{ background: "rgba(255,176,32,0.08)", borderColor: "rgba(255,176,32,0.35)" }}><div className="wm-label">Early-clear benefit</div><div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(lump.bonusKes)}</div><div className="wm-muted" style={{ fontSize: "0.75rem" }}>0.5% bonus on a full early settlement</div><Link href="/finance/transactions" className="wm-btn wm-btn--ghost wm-btn--sm mt-2">See past early repays</Link></div></div>
        </div>
      </section>

      {/* S6 — AUTO-COLLECTION ----------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f3-collect">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f3-collect">
              <i className="bi bi-arrow-repeat" aria-hidden="true" style={{ color: "var(--brand-info)" }} />
              Auto-collection
            </h2>
            <p className="wm-section-sub">STK push on the due date from your chosen channel — SIMULATED rail.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAutoOpen(true)}>
            <i className="bi bi-sliders" aria-hidden="true" />
            Configure
          </button>
        </div>
        <div className="wm-auto-strip">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="wm-chip wm-chip--dot" style={chipStyle(autoCollection.enabled ? "--brand-secondary" : "--brand-warning")}>{autoCollection.enabled ? "enabled" : "paused"}</span>
            <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{autoCollection.channel}</span>
            <span className="wm-chip wm-chip--neutral">M-Pesa line {autoCollection.mpesaLine}</span>
            <span className="wm-chip wm-chip--neutral">Grace {autoCollection.graceDays} days</span>
            <span className="wm-chip wm-chip--neutral">Reminder {autoCollection.reminderDaysBefore} days before</span>
            <span className="wm-num wm-muted ms-auto" style={{ fontSize: "0.75rem" }}>Last attempt {autoCollection.lastAttempt} · {autoCollection.lastResult}</span>
          </div>
          <div className="d-flex flex-wrap gap-2 mt-3">
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setAutoOpen(true)}>Change collection channel</button>
            <Link href="/app/account" className="wm-btn wm-btn--outline wm-btn--sm">Payment routing (admin-gated)</Link>
            <span className="wm-sim-badge align-self-center">SIMULATED MANDATE</span>
          </div>
        </div>
      </section>

      {/* S7 — RESTRUCTURE -------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f3-restructure">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f3-restructure">
              <i className="bi bi-shuffle" aria-hidden="true" style={{ color: "var(--brand-purple)" }} />
              Restructure
            </h2>
            <p className="wm-section-sub">Extend the term to lower the instalment — reason, 2FA, and admin approval above {kes(loan.adminThresholdKes)}.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setRestructureOpen(true)}>
            Request restructure
          </button>
        </div>
        <div className="row g-2">
          {[2, 3, 4, 6, 9, 12].map((value) => {
            const instalment = Math.round(outstanding / value);
            const change = instalment - (loan.instalmentKes || instalment);
            return (
              <div className="col-12 col-sm-6 col-xl-4" key={value}>
                <div className="wm-card p-3 h-100">
                  <div className="d-flex align-items-center gap-2">
                    <span className="wm-label">{value} months</span>
                    {value === loan.termMonths ? <span className="wm-chip" style={chipStyle("--brand-secondary")}>current</span> : null}
                  </div>
                  <div className="wm-num" style={{ fontSize: "1.125rem", fontWeight: 700 }}>{kes(instalment)}<span className="wm-muted" style={{ fontSize: "0.75rem" }}> / month</span></div>
                  <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                    {change === 0 ? "No change to instalment" : change < 0 ? `${kes(Math.abs(change))} lower than now` : `${kes(change)} higher than now`}
                  </div>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-2" onClick={() => { setTerm(value); setRestructureOpen(true); }}>
                    Restructure to {value} months
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* S8 — HISTORY ------------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f3-history">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f3-history">
              <i className="bi bi-clock-history" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Repayment history &amp; contracts
            </h2>
            <p className="wm-section-sub">Model locks, restructures, early repayments and auto-collection changes — newest first.</p>
          </div>
          <Link href="/app/documents" className="wm-btn wm-btn--outline wm-btn--sm">Document vault</Link>
        </div>

        <div className="row g-3">
          <div className="col-12 col-lg-8">
            <div className="table-responsive">
              <table className="wm-table align-middle">
                <caption className="visually-hidden">Repayment history and audit entries</caption>
                <thead>
                  <tr><th scope="col">When (EAT)</th><th scope="col">Event</th><th scope="col">Loan</th><th scope="col">Amount</th><th scope="col">Actor</th><th scope="col">Actions</th></tr>
                </thead>
                <tbody>
                  {history.map((entry) => (
                    <tr key={entry.id}>
                      <td data-label="When (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{entry.at}</td>
                      <td data-label="Event"><div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{entry.title}</div><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{entry.detail}</div></td>
                      <td data-label="Loan" className="wm-num" style={{ fontSize: "0.6875rem" }}>{entry.ref}</td>
                      <td data-label="Amount" className="wm-num">{entry.amountKes ? kes(entry.amountKes) : "—"}</td>
                      <td data-label="Actor">{entry.actor}</td>
                      <td data-label="Actions"><div className="d-flex justify-content-end"><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setHistoryTarget(entry)}>View</button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="col-12 col-lg-4">
            <div className="wm-label mb-1">Signed repayment contracts</div>
            <div className="d-flex flex-column gap-2">
              {contracts.map((contract) => (
                <button key={contract.id} type="button" className="wm-card p-3 text-start wm-hover-lift" onClick={() => setContractTarget(contract)}>
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(contract.status === "signed" ? "--brand-secondary" : "--brand-warning")}>{contract.status.replace("-", " ")}</span>
                    <span className="wm-num ms-auto" style={{ fontSize: "0.6875rem" }}>{contract.docId}</span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: "0.8125rem", marginTop: 4 }}>{contract.name}</div>
                  <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{contract.ref} · {contract.signedAt}</div>
                </button>
              ))}
            </div>
            <Link href="/finance/transactions" className="wm-btn wm-btn--ghost wm-btn--sm mt-3 w-100">See repayment transactions</Link>
            <Link href="/finance/statements" className="wm-btn wm-btn--outline wm-btn--sm mt-2 w-100">Loan statement</Link>
          </div>
        </div>
      </section>

      {/* ————— overlays ————— */}
      <LockModelWizard
        open={lockOpen}
        onClose={() => setLockOpen(false)}
        loan={loan}
        model={model}
        termMonths={activeSummary.months}
        instalmentKes={activeSummary.instalmentKes}
        totalKes={activeSummary.totalKes}
        onLocked={(ref, lockedModel) => {
          setLoans((current) => current.map((item) => (item.ref === ref ? { ...item, lockedModel, lockedAt: "just now · EAT", termMonths: activeSummary.months, instalmentKes: activeSummary.instalmentKes } : item)));
          setHistory((current) => [{ id: `mh-${Date.now()}`, at: "just now · EAT", kind: "model-locked", actor: "Oscar Kipkania", title: `${modelLabels[lockedModel].label} model locked`, detail: `Term ${activeSummary.months} months · ${kes(activeSummary.instalmentKes)} per month · 2FA verified.`, ref }, ...current]);
        }}
      />

      <EarlyRepayWizard
        open={earlyOpen}
        onClose={() => setEarlyOpen(false)}
        loan={loan}
        onApplied={(newBalance, amount) => {
          setLoans((current) => current.map((item) => (item.ref === loan.ref ? { ...item, outstandingKes: newBalance, repaidKes: item.repaidKes + amount, status: newBalance === 0 ? "settled" : item.status } : item)));
          setHistory((current) => [{ id: `mh-${Date.now()}`, at: "just now · EAT", kind: "early-repay", actor: "Oscar Kipkania", title: "Early repayment applied", detail: `${kes(amount)} applied to ${loan.ref}. New balance ${kes(newBalance)}.`, amountKes: amount, ref: loan.ref }, ...current]);
        }}
      />

      <RestructureWizard open={restructureOpen} onClose={() => setRestructureOpen(false)} loan={loan} onSubmitted={(entry) => setHistory((current) => [entry, ...current])} />

      <AutoCollectModal
        open={autoOpen}
        onClose={() => setAutoOpen(false)}
        loan={loan}
        enabled={autoCollection.enabled}
        channel={autoCollection.channel}
        onSaved={(enabled, channel, graceDays) => {
          setAutoCollection((current) => ({ ...current, enabled, channel, graceDays, lastAttempt: "just now · EAT", lastResult: enabled ? "pending" : "skipped" }));
          setHistory((current) => [{ id: `mh-${Date.now()}`, at: "just now · EAT", kind: "auto-collect", actor: "Oscar Kipkania", title: enabled ? "Auto-collection switched on" : "Auto-collection paused", detail: `${channel} · grace ${graceDays} days.`, ref: loan.ref }, ...current]);
        }}
      />

      <HistoryDetailModal open={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} entry={historyTarget} />

      <CompareModelsModal open={compareOpen} onClose={() => setCompareOpen(false)} rows={comparisonRows} />

      <ScheduleExportModal open={exportOpen} onClose={() => setExportOpen(false)} onExported={(ref) => toast.push(`${ref} export queued — SIMULATED.`, "warn")} />

      <ContractModal open={Boolean(contractTarget)} onClose={() => setContractTarget(null)} contract={contractTarget} />

      <RepaymentHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <MissedPaymentModal open={missedOpen} onClose={() => setMissedOpen(false)} loan={loan} />
    </div>
  );
}
