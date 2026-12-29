"use client";

/* Protection Center (/finance/protection) — policies, claims, family cover,
   beneficiaries and help. Third-party moments handled inside Workmo. */

import { useState } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import { Link } from "@/finance-dashboard/router";
import { CrossLinkChip } from "@/components/shared/cross-link-chip";
import { kes } from "@/finance-dashboard/data/format";
import {
  CLAIMS,
  CLAIM_TYPES,
  FAMILY_COVER,
  FAMILY_TIER,
  INSURANCE_BENEFICIARIES,
  POLICIES,
  PROTECTION_FAQ,
  type Claim,
  type DependentCover,
  type InsBeneficiary,
} from "@/data/insurance";

type Tab = "policies" | "claims" | "family" | "beneficiaries" | "help";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "policies", label: "My policies", icon: "bi-shield-check" },
  { id: "claims", label: "Claims", icon: "bi-file-earmark-medical" },
  { id: "family", label: "Family cover", icon: "bi-people" },
  { id: "beneficiaries", label: "Beneficiaries", icon: "bi-person-heart" },
  { id: "help", label: "Help", icon: "bi-question-circle" },
];

const claimTone: Record<string, string> = {
  paid: "wm-prt-badge--paid",
  approved: "wm-prt-badge--paid",
  "under-review": "wm-prt-badge--under-review",
  rejected: "wm-prt-badge--under-review",
};

const policyTone: Record<string, string> = {
  active: "wm-prt-badge--active",
  "active-from-departure": "wm-prt-badge--active-from-departure",
  closed: "wm-prt-badge--under-review",
};

export function FinanceProtectionPage() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("policies");
  const [claims, setClaims] = useState<Claim[]>(CLAIMS);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [wizard, setWizard] = useState({ type: "medical", when: "", where: "", detail: "" });
  const [depOpen, setDepOpen] = useState<DependentCover | null>(null);
  const [depMode, setDepMode] = useState<"add" | "remove">("add");
  const [depName, setDepName] = useState("");
  const [depPlan, setDepPlan] = useState("Family Guard · medical");
  const [depPin, setDepPin] = useState("");
  const [dependents, setDependents] = useState(FAMILY_COVER);
  const [benOpen, setBenOpen] = useState<InsBeneficiary | null>(null);
  const [benShare, setBenShare] = useState("60");
  const [benPin, setBenPin] = useState("");
  const [beneficiaries, setBeneficiaries] = useState(INSURANCE_BENEFICIARIES);
  const [checkType, setCheckType] = useState("medical");

  const notify = (message: string, tone: "success" | "info" | "warning" = "success") => toast.notify(message, tone);
  const checker = CLAIM_TYPES.find((item) => item.id === checkType);

  return (
    <div className="d-flex flex-column gap-3 p-3 p-lg-4">
      <header className="d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Protection Center</h1>
          <p className="wm-muted small mb-0">Insurance claims, family cover and payout beneficiaries — no third parties, all inside Workmo.</p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <CrossLinkChip href="/app/placement" icon="bi-geo-alt" label="Tied to placement · departs 15 Jan 2027" title="Cover windows derive from your placement contract" />
          <CrossLinkChip href="/app/completion" icon="bi-flag" label="Cover end: contract end + 30 days" title="See wind-down in the End of Contract Center" />
        </div>
      </header>

      <div className="wm-prt-tabs" role="tablist" aria-label="Protection sections">
        {TABS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)}>
            <i className={`bi ${item.icon}`} aria-hidden="true" />{item.label}
          </button>
        ))}
      </div>

      {tab === "policies" && (
        <div className="row g-3">
          {POLICIES.map((policy) => (
            <div className="col-12 col-lg-4" key={policy.id}>
              <div className="wm-prt-policy">
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <div className="fw-semibold"><i className={`bi ${policy.id.startsWith("POL-INJ") ? "bi-bandaid" : policy.id.startsWith("POL-MED") ? "bi-heart-pulse" : "bi-shield-heart"} me-2`} />{policy.name}</div>
                    <div className="wm-mono wm-muted" style={{ fontSize: "0.68rem" }}>{policy.id}</div>
                  </div>
                  <span className={`wm-prt-badge ${policyTone[policy.status]}`}>{policy.status === "active-from-departure" ? "from departure" : policy.status}</span>
                </div>
                <div className="wm-num fw-bold" style={{ fontSize: "1.1rem" }}>{kes(policy.sumAssuredKes)}</div>
                <div className="wm-muted" style={{ fontSize: "0.72rem" }}>sum assured · premium {kes(policy.premiumKes)}/mo · {policy.paidBy}</div>
                <div className="wm-muted" style={{ fontSize: "0.72rem" }}><i className="bi bi-calendar-range me-1" />{policy.validFrom} → {policy.validTo}</div>
                <ul>{policy.points.map((point) => <li key={point}>{point}</li>)}</ul>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "claims" && (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <span className="wm-muted small">Decision SLA: 10 working days · payouts land in your wallet.</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => { setWizardStep(0); setWizard({ type: "medical", when: "", where: "", detail: "" }); setWizardOpen(true); }}>
              <i className="bi bi-plus-lg me-1" />File a claim
            </button>
          </div>
          <div className="row g-3">
            {claims.map((claim) => (
              <div className="col-12 col-lg-6" key={claim.id}>
                <div className="wm-prt-claim">
                  <div className="d-flex justify-content-between align-items-start mb-1">
                    <div>
                      <div className="fw-semibold">{claim.title}</div>
                      <div className="wm-mono wm-muted" style={{ fontSize: "0.68rem" }}>{claim.id} · {claim.policyId}</div>
                    </div>
                    <span className={`wm-prt-badge ${claimTone[claim.status]}`}>{claim.status}</span>
                  </div>
                  <div className="wm-muted" style={{ fontSize: "0.74rem" }}>Incident {claim.incidentOn} · filed {claim.filedOn} · <strong className="wm-num">{kes(claim.amountKes)}</strong></div>
                  <ol className="wm-prt-steps">
                    {claim.steps.map((step) => (
                      <li key={step.label} className={step.done ? "is-done" : undefined} title={step.at}>{step.label}</li>
                    ))}
                  </ol>
                  {claim.note && <p className="wm-note mb-0"><i className="bi bi-info-circle" />{claim.note}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "family" && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-sal-align">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <strong style={{ fontSize: "0.85rem" }}><i className="bi bi-people me-1" />{FAMILY_TIER.name}</strong>
              <span className="wm-muted" style={{ fontSize: "0.72rem" }}>{FAMILY_TIER.note}</span>
            </div>
            <div className="wm-muted" style={{ fontSize: "0.76rem" }}>{FAMILY_TIER.covers}</div>
          </div>
          <div className="row g-2">
            {dependents.map((dependent) => (
              <div className="col-12 col-md-6" key={dependent.id}>
                <div className="wm-prt-dep">
                  <div className="fw-semibold"><i className="bi bi-person-heart me-1" />{dependent.name} <span className="wm-muted" style={{ fontSize: "0.72rem" }}>· {dependent.relation}</span></div>
                  <div className="wm-muted" style={{ fontSize: "0.74rem" }}>{dependent.plan}</div>
                  <div className="wm-num fw-bold">{kes(dependent.coverKes)} <span className="wm-muted" style={{ fontSize: "0.7rem", fontWeight: 400 }}>cover · premium {kes(dependent.premiumKes)}/mo</span></div>
                  <div className="d-flex gap-2 mt-2">
                    <span className={`wm-prt-badge ${dependent.status === "active" ? "wm-prt-badge--active" : "wm-prt-badge--under-review"}`}>{dependent.status}</span>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => { setDepMode("remove"); setDepOpen(dependent); setDepName(dependent.name); setDepPin(""); }}>Remove (PIN)</button>
                  </div>
                </div>
              </div>
            ))}
            <div className="col-12">
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => { setDepMode("add"); setDepOpen({} as DependentCover); setDepName(""); setDepPlan("Family Guard · medical"); setDepPin(""); }}>
                <i className="bi bi-plus-lg me-1" />Add dependent (PIN)
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "beneficiaries" && (
        <div className="d-flex flex-column gap-3">
          <p className="wm-muted small mb-0">Life & repatriation benefits pay these people, in these shares. Edits need your wallet PIN (demo: <strong>2580</strong>).</p>
          <div className="row g-2">
            {beneficiaries.map((beneficiary) => (
              <div className="col-12 col-md-6" key={beneficiary.id}>
                <div className="wm-prt-dep">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="fw-semibold"><i className="bi bi-person-check me-1" />{beneficiary.name}</div>
                      <div className="wm-muted" style={{ fontSize: "0.74rem" }}>{beneficiary.relation} · {beneficiary.phone}</div>
                    </div>
                    <span className="wm-num fw-bold">{beneficiary.sharePct}%</span>
                  </div>
                  <div className="wm-sal-sharebar my-2" role="img" aria-label={`Share ${beneficiary.sharePct}%`}><span style={{ width: `${beneficiary.sharePct}%` }} /></div>
                  <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => { setBenOpen(beneficiary); setBenShare(String(beneficiary.sharePct)); setBenPin(""); }}>Edit share (PIN)</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "help" && (
        <div className="row g-3">
          <div className="col-12 col-lg-6 d-flex flex-column gap-2">
            <strong style={{ fontSize: "0.85rem" }}><i className="bi bi-patch-question me-1" />Is this covered?</strong>
            <select className="form-select" value={checkType} onChange={(event) => setCheckType(event.target.value)} aria-label="Claim type">
              {CLAIM_TYPES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            {checker && (
              <div className={`wm-sal-align ${checker.covered ? "" : "border-warning"}`}>
                <span className={`wm-prt-badge ${checker.covered ? "wm-prt-badge--active" : "wm-prt-badge--under-review"}`}>{checker.covered ? "Covered" : "Not an insurance claim"}</span>
                <div className="wm-muted" style={{ fontSize: "0.76rem" }}>{checker.note}</div>
                {!checker.covered && <Link className="btn btn-sm btn-outline-secondary mt-1" to="/app/support">Open grievance desk <i className="bi bi-arrow-up-right" /></Link>}
              </div>
            )}
            <div className="wm-sal-align">
              <span className="wm-muted" style={{ fontSize: "0.76rem" }}><i className="bi bi-headset me-1" />Talk to a Workmo officer · <Link to="/finance/support">open support</Link> · claims line +254 711 000 123</span>
            </div>
          </div>
          <div className="col-12 col-lg-6">
            <div className="wm-prt-faq d-flex flex-column gap-2">
              {PROTECTION_FAQ.map((faq) => (
                <details key={faq.q} className="wm-card p-3">
                  <summary>{faq.q}</summary>
                  <p>{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Claim wizard */}
      <Overlay open={wizardOpen} onClose={() => setWizardOpen(false)} title="File a claim" eyebrow="Protection center" description={`Step ${wizardStep + 1} of 3 — ${["What happened?", "Incident details", "Review & submit"][wizardStep]}`} size="md">
        {wizardStep === 0 && (
          <div className="d-flex flex-column gap-2">
            <label className="form-label small mb-0" htmlFor="wm-claim-type">Claim type</label>
            <select id="wm-claim-type" className="form-select" value={wizard.type} onChange={(event) => setWizard({ ...wizard, type: event.target.value })}>
              {CLAIM_TYPES.filter((item) => item.covered).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            <button type="button" className="btn wm-btn wm-btn--primary w-100" onClick={() => setWizardStep(1)}>Continue</button>
          </div>
        )}
        {wizardStep === 1 && (
          <div className="d-flex flex-column gap-2">
            <label className="form-label small mb-0" htmlFor="wm-claim-when">Incident date</label>
            <input id="wm-claim-when" className="form-control" type="date" value={wizard.when} onChange={(event) => setWizard({ ...wizard, when: event.target.value })} />
            <label className="form-label small mb-0" htmlFor="wm-claim-where">Place / clinic</label>
            <input id="wm-claim-where" className="form-control" placeholder="e.g. Riyadh panel clinic" value={wizard.where} onChange={(event) => setWizard({ ...wizard, where: event.target.value })} />
            <label className="form-label small mb-0" htmlFor="wm-claim-detail">Description</label>
            <textarea id="wm-claim-detail" className="form-control" rows={3} value={wizard.detail} onChange={(event) => setWizard({ ...wizard, detail: event.target.value })} />
            <label className="form-label small mb-0" htmlFor="wm-claim-docs">Documents</label>
            <input id="wm-claim-docs" className="form-control" type="file" multiple />
            <div className="d-flex gap-2">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setWizardStep(0)}>Back</button>
              <button type="button" className="btn wm-btn wm-btn--primary flex-grow-1" onClick={() => setWizardStep(2)}>Review</button>
            </div>
          </div>
        )}
        {wizardStep === 2 && (
          <div className="d-flex flex-column gap-2">
            <dl className="wm-review">
              <div><dt>Type</dt><dd>{CLAIM_TYPES.find((item) => item.id === wizard.type)?.label}</dd></div>
              <div><dt>Incident</dt><dd>{wizard.when || "—"} · {wizard.where || "—"}</dd></div>
              <div><dt>Description</dt><dd>{wizard.detail || "—"}</dd></div>
              <div className="is-total"><dt>Decision SLA</dt><dd>10 working days</dd></div>
            </dl>
            <p className="wm-note"><i className="bi bi-info-circle" />DEMO — claims are simulated; nothing is sent to an insurer.</p>
            <div className="d-flex gap-2">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setWizardStep(1)}>Back</button>
              <button
                type="button"
                className="btn wm-btn wm-btn--primary flex-grow-1"
                onClick={() => {
                  const id = `WM-CLM-2026-0${120 + claims.length}`;
                  setClaims((list) => [{
                    id,
                    title: CLAIM_TYPES.find((item) => item.id === wizard.type)?.label ?? "Claim",
                    policyId: "POL-MED-00412",
                    filedOn: "18 Dec 2026",
                    incidentOn: wizard.when || "—",
                    amountKes: 0,
                    status: "under-review",
                    steps: [
                      { label: "Submitted", at: "18 Dec 2026 · just now", done: true },
                      { label: "Under review", at: "18 Dec 2026", done: true },
                      { label: "Approved", done: false },
                      { label: "Paid out", done: false },
                    ],
                    note: "SLA: decision within 10 working days · payout to wallet.",
                  }, ...list]);
                  setWizardOpen(false);
                  notify(`Claim ${id} filed — officer assigned, decision within 10 working days.`);
                }}
              >
                Submit claim
              </button>
            </div>
          </div>
        )}
      </Overlay>

      {/* Dependent add/remove modal (PIN) */}
      <Overlay open={Boolean(depOpen)} onClose={() => setDepOpen(null)} title={depMode === "add" ? "Add dependent" : `Remove — ${depOpen?.name ?? ""}`} eyebrow="Family cover" description="PIN-protected (demo: 2580)." size="sm">
        <div className="d-flex flex-column gap-2">
          <label className="form-label small mb-0" htmlFor="wm-dep-name">Dependent name</label>
          <input id="wm-dep-name" className="form-control" value={depName} onChange={(event) => setDepName(event.target.value)} placeholder={depMode === "add" ? "Full name" : depOpen?.name ?? ""} />
          <label className="form-label small mb-0" htmlFor="wm-dep-plan">Plan</label>
          <select id="wm-dep-plan" className="form-select" value={depPlan} onChange={(event) => setDepPlan(event.target.value)}>
            {["Family Guard · medical", "Family Guard · student", "Family Guard · accident"].map((option) => <option key={option}>{option}</option>)}
          </select>
          <label className="form-label small mb-0" htmlFor="wm-dep-pin">Wallet PIN</label>
          <input id="wm-dep-pin" className="form-control" inputMode="numeric" type="password" placeholder="••••" value={depPin} onChange={(event) => setDepPin(event.target.value)} />
          <button
            type="button"
            className="btn wm-btn wm-btn--primary w-100"
            onClick={() => {
              if (depPin !== "2580") {
                notify("Wrong PIN — demo PIN is 2580.", "warning");
                return;
              }
              if (depMode === "add" && depName) {
                setDependents((list) => [...list, { id: `FC-${list.length + 3}`, name: depName, relation: "Family", plan: depPlan, coverKes: 100_000, premiumKes: 500, status: "pending" }]);
                notify(`${depName} added to ${depPlan} — cover activates on the 1st of next month.`);
              } else if (depMode === "remove" && depOpen?.name) {
                setDependents((list) => list.filter((item) => item.id !== depOpen.id));
                notify(`${depOpen.name} removed from family cover.`);
              }
              setDepOpen(null);
            }}
          >
            {depMode === "add" ? "Add to cover" : "Remove from cover"}
          </button>
        </div>
      </Overlay>

      {/* Beneficiary share edit (PIN) */}
      <Overlay open={Boolean(benOpen)} onClose={() => setBenOpen(null)} title={benOpen ? `Edit share — ${benOpen.name}` : "Edit share"} eyebrow="Beneficiaries" description="Life-benefit shares · PIN-protected (demo: 2580)." size="sm">
        {benOpen && (
          <div className="d-flex flex-column gap-2">
            <label className="form-label small mb-0" htmlFor="wm-iben-share">Share %</label>
            <select id="wm-iben-share" className="form-select" value={benShare} onChange={(event) => setBenShare(event.target.value)}>
              {["30", "40", "50", "60", "70"].map((option) => <option key={option} value={option}>{option}%</option>)}
            </select>
            <label className="form-label small mb-0" htmlFor="wm-iben-pin">Wallet PIN</label>
            <input id="wm-iben-pin" className="form-control" inputMode="numeric" type="password" placeholder="••••" value={benPin} onChange={(event) => setBenPin(event.target.value)} />
            <button
              type="button"
              className="btn wm-btn wm-btn--primary w-100"
              onClick={() => {
                if (benPin !== "2580") {
                  notify("Wrong PIN — demo PIN is 2580.", "warning");
                  return;
                }
                const value = Number(benShare);
                setBeneficiaries((list) => list.map((item) => (item.id === benOpen.id ? { ...item, sharePct: value } : { ...item, sharePct: Math.max(0, 100 - value) })));
                setBenOpen(null);
                notify(`Shares updated — ${benOpen.name} ${value}% · confirmation receipt filed to Messages.`);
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
