import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { ContractProduct } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { ContractBadge } from "../shared/Badges";
import { ConfigGate, useGateValidation } from "../contracts/ConfigGate";
import { kes } from "../../utils/format";

export type ContractConfigMode = "repayment-editor" | "eligibility-editor" | "terms-editor" | "criteria-editor" | "contract-confirm";

interface ContractConfigModalProps {
  mode: ContractConfigMode;
  contractId: string;
  kind?: string;
  onClose: () => void;
}

const META: Record<ContractConfigMode, { title: string; subtitle: string; tone: "default" | "warning" | "purple"; button: string }> = {
  "repayment-editor": { title: "Repayment Defaults Editor", subtitle: "Facility charge, model, term range, and instalment cap", tone: "default", button: "Save Repayment Defaults" },
  "eligibility-editor": { title: "Eligibility Rules Editor", subtitle: "KYC level, references, prior-default policy, and AD-4 factor gates", tone: "purple", button: "Save Eligibility Rules" },
  "terms-editor": { title: "Terms Text Editor", subtitle: "Public terms shown on /contracts and in the contract PDF", tone: "default", button: "Save Terms Text" },
  "criteria-editor": { title: "Sponsor / Endowment Criteria Editor", subtitle: "Award criteria driving AD-4 legitimacy and need audits", tone: "purple", button: "Save Criteria" },
  "contract-confirm": { title: "Confirm Contract Status Change", subtitle: "Activation / deactivation is a money-touching config change", tone: "warning", button: "Confirm & Co-Sign" },
};

export function ContractConfigModal({ mode, contractId, kind, onClose }: ContractConfigModalProps) {
  const { contractProducts, can, saveContractConfig, toggleContractActive, addToast } = useAdminState();
  const validateGate = useGateValidation();
  const c = contractProducts.find((x) => x.id === contractId) || contractProducts[0];

  const [ratePct, setRatePct] = useState(c?.ratePct ?? 0);
  const [fee, setFee] = useState(c?.processingFeeKes ?? 0);
  const [model, setModel] = useState<ContractProduct["defaultModel"]>(c?.defaultModel || "fixed");
  const [tMin, setTMin] = useState(c?.termMonthsMin ?? 12);
  const [tMax, setTMax] = useState(c?.termMonthsMax ?? 24);
  const [cap, setCap] = useState(c?.instalmentCapPct ?? 25);
  const [kyc, setKyc] = useState<ContractProduct["eligibility"]["kycLevel"]>(c?.eligibility.kycLevel || "standard");
  const [refs, setRefs] = useState(c?.eligibility.references ?? 2);
  const [defaults, setDefaults] = useState<ContractProduct["eligibility"]["priorDefaults"]>(c?.eligibility.priorDefaults || "none");
  const [expense, setExpense] = useState(c?.eligibility.expenseLegitimacy || false);
  const [employer, setEmployer] = useState(c?.eligibility.employerConfirmation ?? true);
  const [notes, setNotes] = useState((c?.eligibility.notes || []).join("\n"));
  const [terms, setTerms] = useState(c?.termsText || "");
  const [criteria, setCriteria] = useState((c?.criteria || []).join("\n"));
  const [gate, setGate] = useState({ pin: "", coSigner: "Dr. Lilian Omolo (Finance Lead)", reason: "" });

  if (!c) return null;

  const meta = META[mode];
  const canManage = can("manage:contracts");
  const isConfirm = mode === "contract-confirm";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    if (isConfirm) {
      if (kind === "toggle-active") toggleContractActive(c.id, gate.reason, gate.coSigner);
      onClose();
      return;
    }
    if (mode === "repayment-editor") {
      if (tMax < tMin) {
        addToast("warning", "Invalid Term Range", "Maximum term must be greater than or equal to the minimum term.");
        return;
      }
      saveContractConfig(
        c.id,
        { ratePct: Number(ratePct), processingFeeKes: Number(fee), defaultModel: model, termMonthsMin: Number(tMin), termMonthsMax: Number(tMax), instalmentCapPct: Number(cap) },
        gate.reason, gate.coSigner,
        `${c.ratePct}% · ${c.defaultModel} · ${c.termMonthsMin}–${c.termMonthsMax}m · ${c.instalmentCapPct}% cap`,
        `${ratePct}% · ${model} · ${tMin}–${tMax}m · ${cap}% cap`,
      );
    } else if (mode === "eligibility-editor") {
      saveContractConfig(
        c.id,
        { eligibility: { ...c.eligibility, kycLevel: kyc, references: Number(refs), priorDefaults: defaults, expenseLegitimacy: expense, employerConfirmation: employer, notes: notes.split("\n").map((s) => s.trim()).filter(Boolean) } },
        gate.reason, gate.coSigner,
        `${c.eligibility.kycLevel} · ${c.eligibility.references} refs · ${c.eligibility.priorDefaults}`,
        `${kyc} · ${refs} refs · ${defaults}`,
      );
    } else if (mode === "terms-editor") {
      saveContractConfig(c.id, { termsText: terms.trim() || c.termsText }, gate.reason, gate.coSigner, `${c.termsText.slice(0, 60)}…`, `${terms.slice(0, 60)}…`);
    } else if (mode === "criteria-editor") {
      const list = criteria.split("\n").map((s) => s.trim()).filter(Boolean);
      saveContractConfig(c.id, { criteria: list }, gate.reason, gate.coSigner, `${c.criteria.length} criteria`, `${list.length} criteria`);
    }
    onClose();
  };

  return (
    <WmModal
      size={mode === "repayment-editor" || mode === "eligibility-editor" ? "lg" : "md"}
      headTone={meta.tone}
      title={meta.title}
      subtitle={`${c.label} · ${c.version} · ${meta.subtitle}`}
      badge={<ContractBadge contract={c.id} compact />}
      onClose={onClose}
      footer={
        canManage ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
            <button type="submit" form="wm-cfg-form" className={`wm-btn ${isConfirm ? "wm-btn--warning" : "wm-btn--success"}`}>
              <i className="bi bi-shield-lock-fill" /> {meta.button}
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <form id="wm-cfg-form" onSubmit={submit} className="d-flex flex-column gap-3">
        {isConfirm && (
          <>
            <div className="wm-card--nested">
              <div className="wm-kv-grid">
                <div><span className="wm-kv-label">Product</span><span className="wm-kv-value">{c.label}</span></div>
                <div><span className="wm-kv-label">Clients / financed</span><span className="wm-kv-value wm-num">{c.clientsCount} · {kes(c.financedKes)}</span></div>
                <div><span className="wm-kv-label">Current state</span><span className="wm-kv-value">{c.active ? "Active" : "Inactive"}</span></div>
                <div><span className="wm-kv-label">Resulting state</span><span className="wm-kv-value">{c.active ? "Inactive (hidden from worker flows)" : "Active (live on product shelf)"}</span></div>
              </div>
            </div>
            <div className={`wm-callout ${c.active ? "wm-callout--warning" : "wm-callout--success"}`}>
              <i className={`bi ${c.active ? "bi-exclamation-triangle-fill" : "bi-check-circle-fill"} flex-shrink-0`} />
              <span>{c.active ? "Deactivating hides this contract from worker flows (J-5 / H-6). Existing applications remain untouched." : "Activating makes this product selectable for new applications immediately after publish."}</span>
            </div>
          </>
        )}

        {mode === "repayment-editor" && (
          <div className="wm-editor-grid">
            <div><label className="wm-label" htmlFor="wm-r-rate">Facility charge (% p.a.)</label><input id="wm-r-rate" type="number" min={0} max={40} className="wm-input wm-mono" value={ratePct} onChange={(e) => setRatePct(Number(e.target.value))} /></div>
            <div><label className="wm-label" htmlFor="wm-r-fee">Processing fee (KES)</label><input id="wm-r-fee" type="number" min={0} className="wm-input wm-mono" value={fee} onChange={(e) => setFee(Number(e.target.value))} /></div>
            <div><label className="wm-label" htmlFor="wm-r-model">Default model</label><select id="wm-r-model" className="wm-form-select" value={model} onChange={(e) => setModel(e.target.value as typeof model)}><option value="fixed">Fixed reducing balance</option><option value="payg">Pay-as-you-go</option><option value="lump">Lump-sum / no facility</option></select></div>
            <div><label className="wm-label" htmlFor="wm-r-cap">Instalment cap (%)</label><input id="wm-r-cap" type="number" min={0} max={100} className="wm-input wm-mono" value={cap} onChange={(e) => setCap(Number(e.target.value))} /></div>
            <div><label className="wm-label" htmlFor="wm-r-tmin">Minimum term (months)</label><input id="wm-r-tmin" type="number" min={0} className="wm-input wm-mono" value={tMin} onChange={(e) => setTMin(Number(e.target.value))} /></div>
            <div><label className="wm-label" htmlFor="wm-r-tmax">Maximum term (months)</label><input id="wm-r-tmax" type="number" min={0} className="wm-input wm-mono" value={tMax} onChange={(e) => setTMax(Number(e.target.value))} /></div>
            <div className="col-12 wm-card--nested"><span className="wm-kv-label">Live exposure</span><span className="wm-kv-value wm-mono">{kes(c.financedKes)} across {c.clientsCount} clients</span></div>
          </div>
        )}

        {mode === "eligibility-editor" && (
          <div className="wm-editor-grid">
            <div><label className="wm-label" htmlFor="wm-e-kyc">KYC level</label><select id="wm-e-kyc" className="wm-form-select" value={kyc} onChange={(e) => setKyc(e.target.value as typeof kyc)}><option value="standard">Standard KYC</option><option value="enhanced">Enhanced KYC</option><option value="full">Full KYC / AML</option></select></div>
            <div><label className="wm-label" htmlFor="wm-e-refs">References</label><input id="wm-e-refs" type="number" min={0} max={5} className="wm-input wm-mono" value={refs} onChange={(e) => setRefs(Number(e.target.value))} /></div>
            <div><label className="wm-label" htmlFor="wm-e-def">Prior default policy</label><select id="wm-e-def" className="wm-form-select" value={defaults} onChange={(e) => setDefaults(e.target.value as typeof defaults)}><option value="none">No prior defaults</option><option value="review">Manual review</option><option value="allowed">Allowed</option></select></div>
            <div className="d-flex flex-column justify-content-center gap-2">
              <label className="wm-editor-option" style={{ cursor: "pointer" }}><span className="wm-fs-xs fw-semibold">Expense legitimacy (AD-4)</span><input type="checkbox" className="form-check-input m-0" checked={expense} onChange={(e) => setExpense(e.target.checked)} /></label>
              <label className="wm-editor-option" style={{ cursor: "pointer" }}><span className="wm-fs-xs fw-semibold">Employer confirmation</span><input type="checkbox" className="form-check-input m-0" checked={employer} onChange={(e) => setEmployer(e.target.checked)} /></label>
            </div>
            <div className="col-12"><label className="wm-label" htmlFor="wm-e-notes">Rule notes (one per line)</label><textarea id="wm-e-notes" className="wm-textarea" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
          </div>
        )}

        {mode === "terms-editor" && (
          <div>
            <label className="wm-label" htmlFor="wm-t-terms">Public terms text</label>
            <textarea id="wm-t-terms" className="wm-textarea" rows={8} value={terms} onChange={(e) => setTerms(e.target.value)} />
            <div className="wm-fs-xs wm-text-tertiary mt-1">Rendered on the H-6 public contracts page and in the e-sign PDF template.</div>
          </div>
        )}

        {mode === "criteria-editor" && (
          <>
            <div>
              <label className="wm-label" htmlFor="wm-cr-list">Criteria list (one per line)</label>
              <textarea id="wm-cr-list" className="wm-textarea" rows={7} value={criteria} onChange={(e) => setCriteria(e.target.value)} />
            </div>
            <div className="wm-callout wm-callout--info"><i className="bi bi-info-circle-fill wm-text-brand" /><span>These criteria feed the AD-4 factor checklist for {c.eligibility.sponsorVerification ? "sponsor legitimacy" : "endowment eligibility"}.</span></div>
          </>
        )}

        {canManage ? (
          <ConfigGate value={gate} onChange={setGate} reasonLabel={isConfirm ? "Audit reason for status change *" : "Audit reason for config change *"} />
        ) : (
          <div className="wm-callout wm-callout--warning"><i className="bi bi-shield-lock" /><span>Your RBAC scope does not include contract configuration (manage:contracts).</span></div>
        )}
      </form>
    </WmModal>
  );
}
