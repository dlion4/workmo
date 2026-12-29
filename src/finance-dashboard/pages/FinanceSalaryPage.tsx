"use client";

/* Salary & Remittances (/finance/salary) — the loop that drives the loan:
   employer pays -> worker remits home -> instalment is deducted.
   Financial-dashboard kit (wm-* classes) + fin-salary.css. */

import { useState } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import { Link } from "@/finance-dashboard/router";
import { CrossLinkChip } from "@/components/shared/cross-link-chip";
import { kes } from "@/finance-dashboard/data/format";
import { nextMonthlyDue } from "@/lib/demo-clock";
import {
  BENEFICIARIES,
  PAST_PAYSLIPS,
  REMITTANCES,
  SALARY,
  SALARY_DISPUTES,
  UPCOMING_PAYSLIP,
  type Beneficiary,
  type Payslip,
} from "@/data/salary";
import { LEGACY_LOAN, WORK_LOAN } from "@/data/loans";

type Tab = "overview" | "payslips" | "remittances" | "family";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "bi-speedometer2" },
  { id: "payslips", label: "Payslips", icon: "bi-file-earmark-text" },
  { id: "remittances", label: "Remittances", icon: "bi-arrow-left-right" },
  { id: "family", label: "Family & beneficiaries", icon: "bi-people" },
];

export function FinanceSalaryPage() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("overview");
  const [slip, setSlip] = useState<Payslip | null>(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [dispute, setDispute] = useState({ period: "Nov 2026", detail: "" });
  const [disputes, setDisputes] = useState(SALARY_DISPUTES);
  const [benOpen, setBenOpen] = useState<Beneficiary | null>(null);
  const [beneficiaries, setBeneficiaries] = useState(BENEFICIARIES);
  const [benShare, setBenShare] = useState("60");
  const [pin, setPin] = useState("");

  const notify = (message: string, tone: "success" | "info" | "warning" = "success") => toast.notify(message, tone);

  return (
    <div className="d-flex flex-column gap-3 p-3 p-lg-4">
      <header className="d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Salary & remittances</h1>
          <p className="wm-muted small mb-0">Employer pays → you remit home → loan instalment deducted. One loop, all inside Workmo.</p>
        </div>
        <CrossLinkChip href="/app/placement" icon="bi-geo-alt" label="Job · WM-APP-2026-00412 · Gulf Star Security" title="Open My Placement on the Jobs dashboard" solid />
      </header>

      <div className="wm-sal-tabs" role="tablist" aria-label="Salary sections">
        {TABS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)}>
            <i className={`bi ${item.icon}`} aria-hidden="true" />{item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="d-flex flex-column gap-3">
          <div className="row g-2">
            <div className="col-6 col-lg-3"><div className="wm-sal-stat"><small>Past employer · ended {SALARY.pastEnded}</small><strong className="wm-num">{kes(SALARY.pastMonthlyKes)}/mo</strong><small>{SALARY.pastEmployer}</small></div></div>
            <div className="col-6 col-lg-3"><div className="wm-sal-stat"><small>Upcoming · from 15 Jan 2027</small><strong className="wm-num text-primary">{kes(SALARY.nextMonthlyKes)}/mo</strong><small>SAR {SALARY.nextMonthlySar.toLocaleString("en-KE")} · 1 SAR ≈ KES {SALARY.sarRate}</small></div></div>
            <div className="col-6 col-lg-3"><div className="wm-sal-stat"><small>Next payday</small><strong className="wm-num">28 Feb 2027</strong><small>{SALARY.paydayRule}</small></div></div>
            <div className="col-6 col-lg-3"><div className="wm-sal-stat"><small>Salary disputes</small><strong className="wm-num">{disputes.length === 0 ? "None" : disputes.length}</strong><small>{disputes.length === 0 ? "clean record — good sign" : "open cases in Support"}</small></div></div>
          </div>

          {/* Loan alignment panel — S-4 bridge */}
          <section className="wm-sal-align">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
              <strong style={{ fontSize: "0.85rem" }}><i className="bi bi-bank2 me-1" />Loan alignment — your instalments this year</strong>
              <Link className="btn btn-sm btn-outline-secondary" to="/finance/repayment">Open repayment plan <i className="bi bi-arrow-up-right" /></Link>
            </div>
            <div className="wm-sal-align__row">
              <span><span className="wm-mono">{LEGACY_LOAN.id}</span> · legacy cover</span>
              <span className="wm-num">{kes(LEGACY_LOAN.instalmentKes)} on {nextMonthlyDue(LEGACY_LOAN.instalmentDayOfMonth ?? 14)}</span>
              <span className="wm-sal-badge wm-sal-badge--paid">auto-collect · Equity ••••4412</span>
            </div>
            <div className="wm-sal-align__row">
              <span><span className="wm-mono">{WORK_LOAN.id}</span> · active job loan</span>
              <span className="wm-num">{kes(WORK_LOAN.instalmentKes)}/mo starting after first remittance</span>
              <span className="wm-sal-badge wm-sal-badge--projected">trigger · first remittance ~28 Feb 2027</span>
            </div>
            <div className="wm-sal-align__row">
              <span className="wm-muted" style={{ fontSize: "0.72rem" }}><i className="bi bi-lock me-1" />Instalments auto-deduct from each foreign remittance — no manual action needed.</span>
              <CrossLinkChip href="/app/status" icon="bi-activity" label="See repayment status on Jobs" title="Open application & repayment status" />
            </div>
          </section>

          <section className="wm-card p-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <strong style={{ fontSize: "0.85rem" }}><i className="bi bi-calendar3 me-1" />Salary calendar</strong>
              <span className="wm-muted" style={{ fontSize: "0.72rem" }}>projection from contract dates</span>
            </div>
            <div className="wm-sal-align__row"><span>28 Jan 2027</span><span className="wm-muted">— pre-departure · no salary yet</span><span className="wm-sal-badge wm-sal-badge--projected">planned</span></div>
            <div className="wm-sal-align__row"><span>28 Feb 2027</span><span className="wm-num">{kes(SALARY.nextMonthlyKes)} · first Riyadh salary</span><span className="wm-sal-badge wm-sal-badge--delivered">remittance + instalment auto</span></div>
            <div className="wm-sal-align__row"><span>28 Mar 2027</span><span className="wm-num">{kes(SALARY.nextMonthlyKes)}</span><span className="wm-sal-badge wm-sal-badge--projected">projected</span></div>
            <div className="d-flex flex-wrap gap-2 mt-3 wm-sal-actions">
              <button type="button" className="btn btn-sm btn-outline-warning" onClick={() => setDisputeOpen(true)}><i className="bi bi-exclamation-triangle me-1" />Employer didn't pay — open dispute</button>
              <Link className="btn btn-sm btn-outline-secondary" to="/finance/support">Talk to a finance officer</Link>
            </div>
            {disputes.map((row) => (
              <div key={row.id} className="wm-sal-align__row"><span><i className="bi bi-exclamation-triangle text-warning me-1" />{row.period}</span><span className="wm-muted">{row.note}</span><span className="wm-sal-badge wm-sal-badge--under-review">{row.status}</span></div>
            ))}
          </section>
        </div>
      )}

      {tab === "payslips" && (
        <section className="wm-card p-3">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <strong style={{ fontSize: "0.85rem" }}><i className="bi bi-file-earmark-text me-1" />Payslips</strong>
            <span className="wm-muted" style={{ fontSize: "0.72rem" }}>{SALARY.pastEmployer} · next employer joins on first pay</span>
          </div>
          <div className="table-responsive">
            <table className="table wm-sal-table align-middle">
              <thead><tr><th scope="col">Period</th><th scope="col">Employer</th><th scope="col">Gross</th><th scope="col">Deductions</th><th scope="col">Net</th><th scope="col">Status</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
              <tbody>
                <tr className="table-light">
                  <td className="fw-semibold">{UPCOMING_PAYSLIP.period}</td>
                  <td>{UPCOMING_PAYSLIP.employer}</td>
                  <td className="wm-num">{kes(UPCOMING_PAYSLIP.grossKes)}</td>
                  <td style={{ fontSize: "0.7rem" }}>{UPCOMING_PAYSLIP.deductions.map((line) => <div key={line.label} className="wm-num">−{kes(line.amountKes)} · {line.label}</div>)}</td>
                  <td className="wm-num fw-semibold">{kes(UPCOMING_PAYSLIP.netKes)}</td>
                  <td><span className="wm-sal-badge wm-sal-badge--projected">projected</span></td>
                  <td className="text-end"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setSlip(UPCOMING_PAYSLIP)}>Preview</button></td>
                </tr>
                {PAST_PAYSLIPS.map((row) => (
                  <tr key={row.id}>
                    <td className="fw-semibold">{row.period}</td>
                    <td>{row.employer}</td>
                    <td className="wm-num">{kes(row.grossKes)}</td>
                    <td className="wm-muted" style={{ fontSize: "0.7rem" }}>{row.deductions.length} statutory lines</td>
                    <td className="wm-num">{kes(row.netKes)}</td>
                    <td><span className="wm-sal-badge wm-sal-badge--paid">paid {row.paidOn.slice(0, 6)}</span></td>
                    <td className="text-end"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setSlip(row)}>View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "remittances" && (
        <section className="wm-card p-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <strong style={{ fontSize: "0.85rem" }}><i className="bi bi-arrow-left-right me-1" />Remittances home</strong>
            <div className="d-flex flex-wrap gap-2">
              <span className="wm-muted" style={{ fontSize: "0.72rem" }}>Riyadh rate: 1 SAR ≈ KES {SALARY.sarRate} · fees KES 0 inside Workmo</span>
              <Link className="btn btn-sm btn-primary" to="/finance/pay"><i className="bi bi-phone me-1" />Send money</Link>
            </div>
          </div>
          <div className="table-responsive">
            <table className="table wm-sal-table align-middle">
              <thead><tr><th scope="col">Date</th><th scope="col">To</th><th scope="col">Amount</th><th scope="col">Channel</th><th scope="col">Status</th><th scope="col">Ref</th></tr></thead>
              <tbody>
                {REMITTANCES.map((row) => (
                  <tr key={row.id}>
                    <td>{row.at}</td>
                    <td><strong>{row.to}</strong><div className="wm-muted" style={{ fontSize: "0.7rem" }}>{row.relation}</div></td>
                    <td className="wm-num fw-semibold">{kes(row.amountKes)}</td>
                    <td style={{ fontSize: "0.75rem" }}>{row.channel}</td>
                    <td><span className={`wm-sal-badge wm-sal-badge--${row.status}`}>{row.status}</span></td>
                    <td className="wm-mono" style={{ fontSize: "0.7rem" }}>{row.ref}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "family" && (
        <div className="row g-2">
          {beneficiaries.map((beneficiary) => (
            <div className="col-12 col-md-6" key={beneficiary.id}>
              <div className="wm-sal-beneficiary">
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <div className="fw-semibold"><i className="bi bi-person-heart me-1" />{beneficiary.name}</div>
                    <div className="wm-muted" style={{ fontSize: "0.74rem" }}>{beneficiary.relation} · {beneficiary.location} · {beneficiary.payoutTo}</div>
                  </div>
                  <span className="wm-num fw-bold">{beneficiary.sharePct}%</span>
                </div>
                <div className="wm-sal-sharebar my-2" role="img" aria-label={`Share ${beneficiary.sharePct}%`}><span style={{ width: `${beneficiary.sharePct}%` }} /></div>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => { setBenOpen(beneficiary); setBenShare(String(beneficiary.sharePct)); setPin(""); }}>Edit share (PIN)</button>
                  <Link className="btn btn-sm btn-outline-secondary" to="/finance/protection">Family cover <i className="bi bi-arrow-up-right" /></Link>
                </div>
              </div>
            </div>
          ))}
          <div className="col-12">
            <div className="wm-sal-align">
              <span className="wm-muted" style={{ fontSize: "0.76rem" }}><i className="bi bi-shield-check me-1" />Your family also carries Workmo cover — manage dependents in the Protection Center.</span>
            </div>
          </div>
        </div>
      )}

      {/* Payslip detail modal */}
      <Overlay open={Boolean(slip)} onClose={() => setSlip(null)} title={slip ? `Payslip · ${slip.period}` : "Payslip"} eyebrow="Salary" description={slip?.employer} size="md" type="drawer">
        {slip && (
          <div className="d-flex flex-column gap-2">
            <dl className="wm-review">
              <div><dt>Gross</dt><dd className="wm-num">{kes(slip.grossKes)}</dd></div>
              {slip.deductions.map((line) => <div key={line.label}><dt>{line.label}</dt><dd className="wm-neg wm-num">−{kes(line.amountKes)}</dd></div>)}
              <div className="is-total"><dt>Net paid {slip.status === "projected" ? "(projected)" : ""}</dt><dd className="wm-num">{kes(slip.netKes)}</dd></div>
            </dl>
            {slip.loanLine && <p className="wm-note"><i className="bi bi-info-circle" />{slip.loanLine}</p>}
            <button type="button" className="btn wm-btn wm-btn--primary w-100" onClick={() => notify(`Payslip ${slip.id} downloaded (demo PDF).`)}>
              Download payslip PDF
            </button>
          </div>
        )}
      </Overlay>

      {/* Dispute modal */}
      <Overlay open={disputeOpen} onClose={() => setDisputeOpen(false)} title="Employer didn't pay" eyebrow="Salary dispute" description="Opens a case with a Workmo officer and marks the payslip disputed — nothing is deleted." size="md">
        <div className="d-flex flex-column gap-2">
          <label className="form-label small mb-0" htmlFor="wm-dispute-period">Salary period</label>
          <select id="wm-dispute-period" className="form-select" value={dispute.period} onChange={(event) => setDispute({ ...dispute, period: event.target.value })}>
            {["Feb 2027 (upcoming)", "Nov 2026", "Oct 2026", "Sep 2026"].map((option) => <option key={option}>{option}</option>)}
          </select>
          <label className="form-label small mb-0" htmlFor="wm-dispute-detail">What happened?</label>
          <textarea id="wm-dispute-detail" className="form-control" rows={3} placeholder="e.g. Salary not received on 28th, employer unresponsive." value={dispute.detail} onChange={(event) => setDispute({ ...dispute, detail: event.target.value })} />
          <button
            type="button"
            className="btn wm-btn wm-btn--primary w-100"
            onClick={() => {
              setDisputes((list) => [...list, { id: `DSP-${list.length + 1}`, period: dispute.period, status: "under-review", note: dispute.detail || "Reported via Salary page" }]);
              setDisputeOpen(false);
              notify(`Dispute filed for ${dispute.period} — case WM-GRV-2026-0078. Workmo officer replies within 24h.`, "warning");
            }}
          >
            File dispute
          </button>
        </div>
      </Overlay>

      {/* Beneficiary share edit (PIN) */}
      <Overlay open={Boolean(benOpen)} onClose={() => setBenOpen(null)} title={benOpen ? `Edit share — ${benOpen.name}` : "Edit share"} eyebrow="Beneficiary" description="Changes require your wallet PIN (demo: 2580)." size="sm">
        {benOpen && (
          <div className="d-flex flex-column gap-2">
            <label className="form-label small mb-0" htmlFor="wm-ben-share">Share %</label>
            <select id="wm-ben-share" className="form-select" value={benShare} onChange={(event) => setBenShare(event.target.value)}>
              {["30", "40", "50", "60", "70"].map((option) => <option key={option} value={option}>{option}%</option>)}
            </select>
            <label className="form-label small mb-0" htmlFor="wm-ben-pin">Wallet PIN</label>
            <input id="wm-ben-pin" className="form-control" inputMode="numeric" type="password" placeholder="••••" value={pin} onChange={(event) => setPin(event.target.value)} />
            <button
              type="button"
              className="btn wm-btn wm-btn--primary w-100"
              onClick={() => {
                if (pin !== "2580") {
                  notify("Wrong PIN — demo PIN is 2580.", "warning");
                  return;
                }
                const value = Number(benShare);
                const other = beneficiaries.find((item) => item.id !== benOpen.id);
                setBeneficiaries((list) => list.map((item) => {
                  if (item.id === benOpen.id) return { ...item, sharePct: value };
                  return other && item.id === other.id ? { ...item, sharePct: Math.max(0, 100 - value) } : item;
                }));
                setBenOpen(null);
                notify(`Share updated — ${benOpen.name} now receives ${value}%. Confirmation receipt filed to Messages.`);
              }}
            >
              Confirm change
            </button>
          </div>
        )}
      </Overlay>
    </div>
  );
}
