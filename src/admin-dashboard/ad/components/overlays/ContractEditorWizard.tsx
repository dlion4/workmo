import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { ContractProduct, CoverageValue, LineItemKey } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { ContractBadge, SimulatedBadge } from "../shared/Badges";
import { ConfigGate, useGateValidation } from "../contracts/ConfigGate";
import { LINE_ITEMS, COVERAGE_LABELS } from "../../data/ad5MockData";
import { kes, contractColorVar } from "../../utils/format";

interface ContractEditorWizardProps {
  contractId: string;
  onClose: () => void;
}

const STEPS = ["Details", "Coverage", "Rates & Repayment", "Eligibility", "Terms & Guardrails"];
const COVERAGE_OPTIONS: CoverageValue[] = ["workmo", "split", "sponsor", "worker", "none"];

export function ContractEditorWizard({ contractId, onClose }: ContractEditorWizardProps) {
  const { contractProducts, can, saveContractConfig, addToast } = useAdminState();
  const original = contractProducts.find((c) => c.id === contractId) || contractProducts[0];
  const validateGate = useGateValidation();

  const [step, setStep] = useState(1);
  const [label, setLabel] = useState(original?.label || "");
  const [tagline, setTagline] = useState(original?.tagline || "");
  const [description, setDescription] = useState(original?.description || "");
  const [coverage, setCoverage] = useState<Record<LineItemKey, CoverageValue>>(
    original ? { ...original.coverage } : ({} as Record<LineItemKey, CoverageValue>)
  );
  const [ratePct, setRatePct] = useState(original?.ratePct ?? 0);
  const [processingFeeKes, setProcessingFeeKes] = useState(original?.processingFeeKes ?? 0);
  const [defaultModel, setDefaultModel] = useState<ContractProduct["defaultModel"]>(original?.defaultModel || "fixed");
  const [termMin, setTermMin] = useState(original?.termMonthsMin ?? 12);
  const [termMax, setTermMax] = useState(original?.termMonthsMax ?? 24);
  const [instalmentCapPct, setInstalmentCapPct] = useState(original?.instalmentCapPct ?? 25);
  const [kycLevel, setKycLevel] = useState<ContractProduct["eligibility"]["kycLevel"]>(original?.eligibility.kycLevel || "standard");
  const [references, setReferences] = useState(original?.eligibility.references ?? 2);
  const [priorDefaults, setPriorDefaults] = useState<ContractProduct["eligibility"]["priorDefaults"]>(original?.eligibility.priorDefaults || "none");
  const [expenseLegitimacy, setExpenseLegitimacy] = useState(original?.eligibility.expenseLegitimacy || false);
  const [employerConfirmation, setEmployerConfirmation] = useState(original?.eligibility.employerConfirmation ?? true);
  const [notes, setNotes] = useState((original?.eligibility.notes || []).join("\n"));
  const [termsText, setTermsText] = useState(original?.termsText || "");
  const [gate, setGate] = useState({ pin: "", coSigner: "Dr. Lilian Omolo (Finance Lead)", reason: "" });

  if (!original) return null;

  if (!can("manage:contracts")) {
    return (
      <WmModal title="Contract Editor" subtitle={original.label} onClose={onClose} footer={<button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>}>
        <div className="wm-callout wm-callout--warning">
          <i className="bi bi-shield-lock" />
          <span>Contract configuration requires the <strong>manage:contracts</strong> permission (Super Admin / Finance Admin). It is outside your current scope.</span>
        </div>
      </WmModal>
    );
  }

  const diffCount = () => {
    let n = 0;
    if (label !== original.label || tagline !== original.tagline || description !== original.description) n++;
    LINE_ITEMS.forEach((l) => { if (coverage[l.key] !== original.coverage[l.key]) n++; });
    if (ratePct !== original.ratePct || processingFeeKes !== original.processingFeeKes || defaultModel !== original.defaultModel || termMin !== original.termMonthsMin || termMax !== original.termMonthsMax || instalmentCapPct !== original.instalmentCapPct) n++;
    if (kycLevel !== original.eligibility.kycLevel || references !== original.eligibility.references || priorDefaults !== original.eligibility.priorDefaults || expenseLegitimacy !== original.eligibility.expenseLegitimacy || employerConfirmation !== original.eligibility.employerConfirmation || notes !== original.eligibility.notes.join("\n")) n++;
    if (termsText !== original.termsText) n++;
    return n;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    const n = diffCount();
    if (n === 0) {
      addToast("info", "No Changes Detected", `${original.label} configuration is unchanged.`);
      onClose();
      return;
    }
    if (termMax < termMin) {
      addToast("warning", "Invalid Term Range", "Maximum term must be greater than or equal to minimum term.");
      setStep(3);
      return;
    }
    saveContractConfig(
      original.id,
      {
        label: label.trim() || original.label,
        tagline: tagline.trim() || original.tagline,
        description: description.trim() || original.description,
        coverage,
        ratePct: Number(ratePct),
        processingFeeKes: Number(processingFeeKes),
        defaultModel,
        termMonthsMin: Number(termMin),
        termMonthsMax: Number(termMax),
        instalmentCapPct: Number(instalmentCapPct),
        eligibility: {
          ...original.eligibility,
          kycLevel,
          references: Number(references),
          priorDefaults,
          expenseLegitimacy,
          employerConfirmation,
          notes: notes.split("\n").map((s) => s.trim()).filter(Boolean),
        },
        termsText: termsText.trim() || original.termsText,
      },
      gate.reason,
      gate.coSigner,
      `${original.version} · ${original.ratePct}% · ${original.defaultModel} · ${original.termMonthsMin}–${original.termMonthsMax}m`,
      `${n} field(s) changed · rate ${ratePct}% · ${defaultModel} · ${termMin}–${termMax}m · kyc ${kycLevel}`,
    );
    onClose();
  };

  return (
    <WmModal
      size="xl"
      title="Contract Editor"
      subtitle={`${original.id} · ${original.label} · ${original.version}`}
      badge={<><ContractBadge contract={original.id} compact /><SimulatedBadge note="AD-5 S3" /></>}
      onClose={onClose}
      stepper={
        <div className="wm-stepper">
          {STEPS.map((s, i) => {
            const n = i + 1;
            return (
              <div key={s} className="d-inline-flex align-items-center gap-2">
                <span className={`wm-step ${n === step ? "wm-step--active" : n < step ? "wm-step--done" : ""}`}>
                  <span className="wm-step-num">{n < step ? <i className="bi bi-check" /> : n}</span>
                  <span className="d-none d-sm-inline">{s}</span>
                </span>
                {i < STEPS.length - 1 && <span className="wm-step-line" />}
              </div>
            );
          })}
        </div>
      }
      footerBetween
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => (step > 1 ? setStep(step - 1) : onClose())}>
            {step > 1 ? "Back" : "Cancel"}
          </button>
          {step < 5 ? (
            <button type="button" className="wm-btn wm-btn--primary" onClick={() => setStep(step + 1)}>
              Next <i className="bi bi-arrow-right" />
            </button>
          ) : (
            <button type="submit" form="wm-contract-editor" className="wm-btn wm-btn--success">
              <i className="bi bi-shield-lock-fill" /> Co-Sign &amp; Save Config
            </button>
          )}
        </>
      }
    >
      <form id="wm-contract-editor" onSubmit={submit} className="d-flex flex-column gap-3">
        {step === 1 && (
          <div className="wm-editor-grid">
            <div>
              <label className="wm-label" htmlFor="wm-c-label">Product label</label>
              <input id="wm-c-label" className="wm-input" value={label} onChange={(e) => setLabel(e.target.value)} />
            </div>
            <div>
              <label className="wm-label" htmlFor="wm-c-tagline">Tagline (public /contracts)</label>
              <input id="wm-c-tagline" className="wm-input" value={tagline} onChange={(e) => setTagline(e.target.value)} />
            </div>
            <div className="col-12">
              <label className="wm-label" htmlFor="wm-c-desc">Description shown to workers</label>
              <textarea id="wm-c-desc" className="wm-textarea" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="col-12 wm-callout wm-callout--info">
              <i className="bi bi-info-circle-fill wm-text-brand flex-shrink-0" />
              <span>Editing product text, coverage or rates is a money-touching config change: 2FA + 4-eyes co-sign are required before save, and the release must be published to /contracts afterwards.</span>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="d-flex flex-column gap-2">
            <div className="wm-fs-label wm-text-tertiary">Covered line items — pick who pays each line item</div>
            {LINE_ITEMS.map((l) => (
              <div key={l.key} className="wm-editor-option flex-wrap">
                <div className="d-flex align-items-center gap-2">
                  <i className={`bi ${l.icon} wm-text-brand`} aria-hidden="true" />
                  <div>
                    <div className="fw-semibold wm-fs-xs">{l.label}</div>
                    <div className="wm-fs-xs wm-text-tertiary">Typical {kes(l.typicalKes)}</div>
                  </div>
                </div>
                <div className="d-flex flex-wrap gap-1">
                  {COVERAGE_OPTIONS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={`wm-btn wm-btn--xs ${coverage[l.key] === v ? "wm-btn--primary" : "wm-btn--outline"}`}
                      onClick={() => setCoverage((prev) => ({ ...prev, [l.key]: v }))}
                      aria-pressed={coverage[l.key] === v}
                    >
                      {COVERAGE_LABELS[v]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <>
            <div className="wm-editor-grid">
              <div>
                <label className="wm-label" htmlFor="wm-c-rate">Facility charge (% p.a.)</label>
                <input id="wm-c-rate" type="number" min={0} max={40} className="wm-input wm-mono" value={ratePct} onChange={(e) => setRatePct(Number(e.target.value))} />
              </div>
              <div>
                <label className="wm-label" htmlFor="wm-c-fee">Processing fee (KES)</label>
                <input id="wm-c-fee" type="number" min={0} className="wm-input wm-mono" value={processingFeeKes} onChange={(e) => setProcessingFeeKes(Number(e.target.value))} />
              </div>
              <div>
                <label className="wm-label" htmlFor="wm-c-model">Default repayment model</label>
                <select id="wm-c-model" className="wm-form-select" value={defaultModel} onChange={(e) => setDefaultModel(e.target.value as ContractProduct["defaultModel"])}>
                  <option value="fixed">Fixed reducing balance</option>
                  <option value="payg">Pay-as-you-go (salary %)</option>
                  <option value="lump">Lump-sum / no facility</option>
                </select>
              </div>
              <div>
                <label className="wm-label" htmlFor="wm-c-cap">Instalment cap (% net salary)</label>
                <input id="wm-c-cap" type="number" min={0} max={100} className="wm-input wm-mono" value={instalmentCapPct} onChange={(e) => setInstalmentCapPct(Number(e.target.value))} />
              </div>
              <div>
                <label className="wm-label" htmlFor="wm-c-tmin">Minimum term (months)</label>
                <input id="wm-c-tmin" type="number" min={0} className="wm-input wm-mono" value={termMin} onChange={(e) => setTermMin(Number(e.target.value))} />
              </div>
              <div>
                <label className="wm-label" htmlFor="wm-c-tmax">Maximum term (months)</label>
                <input id="wm-c-tmax" type="number" min={0} className="wm-input wm-mono" value={termMax} onChange={(e) => setTermMax(Number(e.target.value))} />
              </div>
            </div>
            <div className="wm-card--nested d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <span className="wm-kv-label">Current financing band on this product</span>
                <span className="wm-kv-value wm-mono">{kes(original.financedKes)} across {original.clientsCount} clients</span>
              </div>
              <span className="wm-chip" style={{ color: contractColorVar(original.id) }}>{original.version}</span>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div className="wm-editor-grid">
              <div>
                <label className="wm-label" htmlFor="wm-c-kyc">KYC level</label>
                <select id="wm-c-kyc" className="wm-form-select" value={kycLevel} onChange={(e) => setKycLevel(e.target.value as typeof kycLevel)}>
                  <option value="standard">Standard KYC</option>
                  <option value="enhanced">Enhanced KYC</option>
                  <option value="full">Full KYC / AML</option>
                </select>
              </div>
              <div>
                <label className="wm-label" htmlFor="wm-c-refs">Verified references required</label>
                <input id="wm-c-refs" type="number" min={0} max={5} className="wm-input wm-mono" value={references} onChange={(e) => setReferences(Number(e.target.value))} />
              </div>
              <div>
                <label className="wm-label" htmlFor="wm-c-defaults">Prior default policy</label>
                <select id="wm-c-defaults" className="wm-form-select" value={priorDefaults} onChange={(e) => setPriorDefaults(e.target.value as typeof priorDefaults)}>
                  <option value="none">No prior defaults</option>
                  <option value="review">Manual review</option>
                  <option value="allowed">Allowed</option>
                </select>
              </div>
              <div className="d-flex flex-column justify-content-center gap-2">
                <label className="wm-editor-option" style={{ cursor: "pointer" }}>
                  <span className="wm-fs-xs fw-semibold">Expense legitimacy check (AD-4)</span>
                  <input type="checkbox" className="form-check-input m-0" checked={expenseLegitimacy} onChange={(e) => setExpenseLegitimacy(e.target.checked)} />
                </label>
                <label className="wm-editor-option" style={{ cursor: "pointer" }}>
                  <span className="wm-fs-xs fw-semibold">Employer confirmation required</span>
                  <input type="checkbox" className="form-check-input m-0" checked={employerConfirmation} onChange={(e) => setEmployerConfirmation(e.target.checked)} />
                </label>
              </div>
              <div className="col-12">
                <label className="wm-label" htmlFor="wm-c-notes">Rule notes (one per line)</label>
                <textarea id="wm-c-notes" className="wm-textarea" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <div>
              <label className="wm-label" htmlFor="wm-c-terms">Public terms text</label>
              <textarea id="wm-c-terms" className="wm-textarea" rows={5} value={termsText} onChange={(e) => setTermsText(e.target.value)} />
            </div>
            <div className="wm-card--nested">
              <div className="wm-fs-label wm-text-tertiary mb-2">Change summary</div>
              <div className="wm-kv-grid">
                <div><span className="wm-kv-label">Fields changed</span><span className="wm-kv-value wm-num">{diffCount()}</span></div>
                <div><span className="wm-kv-label">Current version</span><span className="wm-kv-value wm-mono">{original.version}</span></div>
                <div><span className="wm-kv-label">New rate / model</span><span className="wm-kv-value">{ratePct}% · {defaultModel}</span></div>
                <div><span className="wm-kv-label">KYC / references</span><span className="wm-kv-value">{kycLevel} · {references}</span></div>
              </div>
            </div>
            <ConfigGate value={gate} onChange={setGate} reasonLabel="Audit reason for this config change *" />
          </>
        )}
      </form>
    </WmModal>
  );
}
