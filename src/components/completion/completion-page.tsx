"use client";

/* End of Contract Center (/app/completion) — countdown to contract end,
   clearance tracker with owners, final settlement, renewal decision,
   back-home checklist and wallet/SOS wind-down. */

import { useState } from "react";
import Link from "@/compat/link";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/components/providers";
import { SimulatedChip } from "@/components/ui/badges";
import { CrossLinkChip } from "@/components/shared/cross-link-chip";
import { kes } from "@/data/format";
import {
  BACK_HOME_CHECKLIST,
  CLEARANCE_CHECKLIST,
  PHASES,
  RENEWAL_OFFER,
  RENEWAL_EMPLOYER,
  SETTLEMENT,
  WIND_DOWN,
  daysToContractEnd,
} from "@/data/completion";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const statusTone: Record<string, string> = {
  done: "success",
  "in-progress": "warning",
  pending: "info",
  locked: "secondary",
};

export function CompletionPage() {
  const toast = useToast();
  const [renewalOpen, setRenewalOpen] = useState(false);
  const [renewalMode, setRenewalMode] = useState<"accept" | "decline" | "counter">("accept");
  const [counterPct, setCounterPct] = useState("10");
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [escalated, setEscalated] = useState<string[]>([]);

  const days = daysToContractEnd();
  const pushToast = (title: string, body: string, variant: "ok" | "info" | "warn" = "ok") =>
    toast.push({ variant, title, body });

  return (
    <div className="container-xl p-3 p-lg-4 d-flex flex-column gap-3">
      {/* 1 · COUNTDOWN HERO */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
          <div>
            <h1 className="h4 fw-bold mb-1">End of Contract Center</h1>
            <p className="text-secondary small mb-0">From the final three months to back home and settled — everything owned, dated and tracked.</p>
          </div>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <SimulatedChip>DEMO · derived from your placement dates</SimulatedChip>
            <span className="badge bg-primary-subtle text-primary">Phase: Active</span>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
          <div className="wm-cmp-count wm-plc-count"><strong>{days.toLocaleString("en-KE")}</strong><small>days to contract end · {fmtDate("2029-01-15T09:00:00+03:00")}</small></div>
          <div className="wm-plc-count"><strong>15 Nov 2028</strong><small>renewal window opens (month 22)</small></div>
          <div className="wm-plc-count"><strong>{kes(SETTLEMENT.estimatedTotalKes)}</strong><small>estimated final payout</small></div>
        </div>

        <ol className="wm-cmp-stepper" aria-label="Completion phases">
          {PHASES.map((phase) => (
            <li key={phase.id} className={phase.state === "active" ? "is-active" : undefined} title={phase.detail}>
              <i className={`bi ${phase.state === "active" ? "bi-play-fill" : "bi-circle"}`} aria-hidden="true" />
              {phase.label}
            </li>
          ))}
        </ol>
      </section>

      {/* 2 · CLEARANCE TRACKER */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <h2 className="h6 fw-bold mb-0">Clearance tracker</h2>
          <span className="text-muted small">0 of {CLEARANCE_CHECKLIST.length} complete · unlocks at notice period</span>
        </div>
        <p className="text-secondary small mb-2">Every row has an owner and a due window — escalate if an owner is late.</p>
        <div className="table-responsive">
          <table className="table table-sm wm-cmp-clearance mb-0">
            <thead>
              <tr><th scope="col">Item</th><th scope="col">Owner</th><th scope="col">Due</th><th scope="col">Status</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr>
            </thead>
            <tbody>
              {CLEARANCE_CHECKLIST.map((row) => (
                <tr key={row.id}>
                  <td><strong className="text-dark">{row.item}</strong><div className="text-muted" style={{ fontSize: "0.72rem" }}>{row.detail}</div></td>
                  <td><span className="wm-cmp-owner">{row.owner}</span></td>
                  <td className="text-muted">{row.due}</td>
                  <td><span className={`badge bg-${statusTone[row.status]}-subtle text-${statusTone[row.status]}-emphasis`}>{row.status === "locked" ? "locked until final months" : row.status}</span></td>
                  <td className="text-end">
                    {escalated.includes(row.id) ? (
                      <span className="text-success small"><i className="bi bi-check2-circle me-1" />escalated</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => {
                          setEscalated((list) => [...list, row.id]);
                          pushToast("Escalation filed", `Workmo will chase the ${row.owner.toLowerCase()} on "${row.item}". You'll see the reply in Messages.`, "info");
                        }}
                      >
                        Escalate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="row g-3">
        {/* 3 · FINAL SETTLEMENT */}
        <div className="col-12 col-lg-6">
          <section className="bg-white p-4 rounded-3 border shadow-sm h-100 d-flex flex-column">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold mb-0">Final settlement</h2>
              <CrossLinkChip href="/finance/wallet" icon="bi-wallet2" label="Payout lands in your wallet" title="Open your Workmo wallet on the Finance dashboard" />
            </div>
            <div className="d-flex flex-column gap-2 mb-2">
              {SETTLEMENT.rows.map((row) => (
                <div className="wm-cmp-settle d-flex justify-content-between align-items-center" key={row.label}>
                  <div>
                    <div className="fw-semibold text-dark" style={{ fontSize: "0.84rem" }}>{row.label}</div>
                    <div className="text-muted" style={{ fontSize: "0.72rem" }}>{row.note}</div>
                  </div>
                  <strong className="wm-num">{kes(row.amountKes)}</strong>
                </div>
              ))}
            </div>
            <div className="p-2 bg-light rounded border d-flex justify-content-between align-items-center mt-auto">
              <span className="small fw-semibold">Estimated total payout</span>
              <strong className="wm-num text-primary" style={{ fontSize: "1.05rem" }}>{kes(SETTLEMENT.estimatedTotalKes)}</strong>
            </div>
            <p className="text-muted small mb-0 mt-2"><i className="bi bi-info-circle me-1" />{SETTLEMENT.note}</p>
          </section>
        </div>

        {/* 4 · RENEWAL DECISION */}
        <div className="col-12 col-lg-6">
          <section className="bg-white p-4 rounded-3 border shadow-sm h-100 d-flex flex-column">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold mb-0">Renewal decision</h2>
              <span className="badge bg-secondary-subtle text-secondary">window opens {RENEWAL_OFFER.windowOpens}</span>
            </div>
            <p className="text-secondary small mb-2">{RENEWAL_OFFER.note}</p>
            <div className="wm-cmp-settle mb-2">
              <div className="fw-semibold text-dark" style={{ fontSize: "0.84rem" }}><i className="bi bi-buildings me-1" />{RENEWAL_EMPLOYER} — employer option</div>
              <div className="text-muted" style={{ fontSize: "0.74rem" }}>{RENEWAL_OFFER.employerOption} · proposed +{RENEWAL_OFFER.raisePct}% salary review · response due {RENEWAL_OFFER.responseDue}</div>
            </div>
            <div className="d-flex flex-wrap gap-2 mt-auto">
              <button type="button" className="btn btn-outline-success" onClick={() => { setRenewalMode("accept"); setRenewalOpen(true); }}><i className="bi bi-check2-circle me-1" />Accept (preview)</button>
              <button type="button" className="btn btn-outline-danger" onClick={() => { setRenewalMode("decline"); setRenewalOpen(true); }}><i className="bi bi-x-circle me-1" />Decline (repatriation path)</button>
              <button type="button" className="btn btn-outline-primary" onClick={() => { setRenewalMode("counter"); setRenewalOpen(true); }}><i className="bi bi-sliders me-1" />Counter offer</button>
            </div>
          </section>
        </div>
      </div>

      {/* 5 · BACK-HOME CHECKLIST */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <h2 className="h6 fw-bold mb-2">Back-home checklist</h2>
        <div className="row g-2">
          {BACK_HOME_CHECKLIST.map((row) => (
            <div className="col-12 col-md-6" key={row.id}>
              <div className="wm-cmp-check">
                <i className={`bi ${row.icon}`} aria-hidden="true" />
                <div className="min-w-0">
                  <div className="fw-semibold text-dark" style={{ fontSize: "0.84rem" }}>{row.title}</div>
                  <div className="text-muted" style={{ fontSize: "0.74rem" }}>{row.detail}</div>
                  <Link className="btn btn-sm btn-outline-secondary mt-1" to={row.href}>{row.cta} <i className="bi bi-arrow-up-right" /></Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6 · WIND-DOWN */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h2 className="h6 fw-bold mb-0">Wind-down</h2>
          <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setNotifyOpen(true)}><i className="bi bi-people me-1" />Notify family</button>
        </div>
        <div className="row g-2">
          {WIND_DOWN.items.map((item) => (
            <div className="col-12 col-md-6 col-xl-3" key={item.id}>
              <div className="wm-cmp-wind">
                <div className="fw-semibold text-dark"><i className={`bi ${item.icon} me-1`} />{item.title}</div>
                <div className="text-muted" style={{ fontSize: "0.74rem" }}>{item.detail}</div>
                <Link className="stretched-link text-primary small" to={item.href}>Open <i className="bi bi-arrow-up-right" /></Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Renewal modal */}
      <Overlay
        open={renewalOpen}
        onClose={() => setRenewalOpen(false)}
        title={renewalMode === "accept" ? "Accept renewal offer" : renewalMode === "decline" ? "Decline renewal" : "Counter offer"}
        eyebrow="Renewal decision"
        subtitle={`${RENEWAL_EMPLOYER} · response due ${RENEWAL_OFFER.responseDue}`}
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setRenewalOpen(false)}>Cancel</button>
            <button
              type="button"
              className={`btn ${renewalMode === "decline" ? "btn-danger" : "btn-primary"}`}
              onClick={() => {
                setRenewalOpen(false);
                if (renewalMode === "accept") pushToast("Renewal accepted (demo)", "Contract extension logged · new terms attach to your placement in the renewal window.");
                if (renewalMode === "decline") pushToast("Renewal declined (demo)", "Repatriation path unlocked — clearance, exit visa and flight steps will show here from month 23.", "warn");
                if (renewalMode === "counter") pushToast("Counter offer sent (demo)", `Counter of +${counterPct}% routed to ${RENEWAL_EMPLOYER} via Workmo.`);
              }}
            >
              {renewalMode === "accept" ? "Confirm acceptance" : renewalMode === "decline" ? "Confirm decline" : "Send counter"}
            </button>
          </>
        }
      >
        {renewalMode === "counter" ? (
          <div className="d-flex flex-column gap-2">
            <label className="form-label small mb-0" htmlFor="wm-counter-pct">Proposed salary increase</label>
            <select id="wm-counter-pct" className="form-select" value={counterPct} onChange={(event) => setCounterPct(event.target.value)}>
              {["5", "10", "15", "20"].map((option) => <option key={option} value={option}>+{option}%</option>)}
            </select>
            <p className="text-muted small mb-0"><i className="bi bi-info-circle me-1" />DEMO — counter offers are simulated. Real ones route through your Workmo officer.</p>
          </div>
        ) : renewalMode === "decline" ? (
          <div className="d-flex flex-column gap-2">
            <p className="small mb-1">Declining ends this contract at {fmtDate("2029-01-15T09:00:00+03:00")} and switches this page to the repatriation path:</p>
            <ul className="small text-muted mb-0">
              <li>Employer files exit visa + return flight (clause 14)</li>
              <li>Final dues & gratuity paid to your wallet</li>
              <li>Certificate of service issued on return</li>
              <li>Loan repayments continue on the same schedule</li>
            </ul>
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            <p className="small mb-1">You're accepting <strong>same role · +{RENEWAL_OFFER.raisePct}% salary review</strong> for another 24 months.</p>
            <div className="form-check">
              <input className="form-check-input" type="checkbox" id="wm-renew-2fa" defaultChecked />
              <label className="form-check-label small" htmlFor="wm-renew-2fa">Confirm with 2FA (wallet PIN 2580 in demo)</label>
            </div>
          </div>
        )}
      </Overlay>

      {/* Notify family modal */}
      <Overlay
        open={notifyOpen}
        onClose={() => setNotifyOpen(false)}
        title="Notify family"
        eyebrow="Wind-down"
        subtitle="Send your return date and pickup plan to your beneficiaries"
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setNotifyOpen(false)}>Cancel</button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setNotifyOpen(false);
                pushToast("Family notified", "Rose & Dennis Kipkania will receive your return plan in the Workmo app and by SMS.");
              }}
            >
              Send plan
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-2">
          <div className="p-2 bg-light rounded border small">
            <div><strong>Rose Kipkania</strong> · Mother · Bungoma · M-Pesa ••••072</div>
            <div><strong>Dennis Kipkania</strong> · Brother · Bungoma · Equity ••••2288</div>
          </div>
          <label className="form-label small mb-0" htmlFor="wm-return-date">Return date</label>
          <input id="wm-return-date" className="form-control" type="date" defaultValue="2029-01-20" />
          <label className="form-label small mb-0" htmlFor="wm-return-note">Note</label>
          <textarea id="wm-return-note" className="form-control" rows={3} defaultValue="Flight lands JKIA — Dennis to pick me up. Wallet payout covers transport home." />
        </div>
      </Overlay>
    </div>
  );
}
