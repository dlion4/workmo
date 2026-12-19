// src/pages/recruiter/onboard/Step6Compliance.tsx — S6 Compliance Accordions + E-Sign Pad
import { useState } from "react";
import { COMPLIANCE_ITEMS } from "../../../data/mockRecruiter";
import { fmtDate } from "../../../data/format";
import type { StepErrorMap } from "../../../schemas/onboardSchemas";
import type { OnboardingDraft } from "../../../types/workmo";
import { ESignPad } from "../../../components/shared/SecurityInputs";
import { SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function Step6Compliance({
  draft,
  errors,
  onChange,
  onOpenTerms,
}: {
  draft: OnboardingDraft;
  errors: StepErrorMap;
  onChange: (patch: Partial<OnboardingDraft>) => void;
  onOpenTerms: () => void;
}) {
  const [openKey, setOpenKey] = useState<string>(COMPLIANCE_ITEMS[0].key);

  const allChecked =
    draft.consentCodeOfConduct &&
    draft.consentAmlAwareness &&
    draft.consentDataHandling &&
    draft.consentCommissionPolicy;

  return (
    <div className="wm-reveal">
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <span className="wm-chip mb-2" style={{ background: "var(--brand-primary-soft)", color: "var(--brand-primary)" }}>
            Step 6 of 8 · Legal & Compliance
          </span>
          <h4 className="fw-bold mb-1">Compliance Consents & Electronic Signature</h4>
          <p className="text-secondary small mb-0">
            Review each clause below, accept all four obligations, and sign electronically.
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button
            type="button"
            className="wm-btn wm-btn-secondary wm-btn-sm"
            onClick={() =>
              onChange({
                consentCodeOfConduct: true,
                consentAmlAwareness: true,
                consentDataHandling: true,
                consentCommissionPolicy: true,
              })
            }
            disabled={allChecked}
          >
            <i className="bi bi-check2-all" />
            Accept All 4
          </button>
          <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={onOpenTerms}>
            Read Full Terms (H-8)
          </button>
        </div>
      </div>

      {/* Single-open Accordion list */}
      <div className="mb-4">
        {COMPLIANCE_ITEMS.map((item) => {
          const isOpen = openKey === item.key;
          const checked = draft[item.key];
          const err = errors[item.key];

          return (
            <div key={item.key} className={`wm-accordion-item ${err ? "border-danger" : ""}`}>
              <button
                type="button"
                className="wm-accordion-trigger"
                aria-expanded={isOpen}
                onClick={() => setOpenKey(isOpen ? "" : item.key)}
              >
                <div className="d-flex align-items-center gap-2 min-w-0">
                  <i
                    className={`bi ${
                      checked ? "bi-check-circle-fill text-success" : err ? "bi-exclamation-circle-fill text-danger" : "bi-circle text-secondary"
                    } flex-shrink-0`}
                  />
                  <span className="small text-truncate">{item.title}</span>
                  <span
                    className="badge rounded-pill d-none d-sm-inline-block flex-shrink-0"
                    style={{ background: "var(--surface-2)", color: "var(--text-secondary)", fontSize: "0.66rem" }}
                  >
                    {item.badge}
                  </span>
                </div>
                <i className={`bi ${isOpen ? "bi-chevron-up" : "bi-chevron-down"} text-secondary flex-shrink-0`} />
              </button>

              {isOpen && (
                <div className="px-3 pb-3 pt-1 border-top" style={{ borderColor: "var(--border-subtle)" }}>
                  <p className="text-secondary small mb-3" style={{ lineHeight: 1.65 }}>
                    {item.body}
                  </p>
                  <div className="form-check">
                    <input
                      id={item.key}
                      type="checkbox"
                      className="form-check-input"
                      checked={checked}
                      onChange={(e) => onChange({ [item.key]: e.target.checked })}
                    />
                    <label className="form-check-label small fw-semibold" htmlFor={item.key}>
                      I have read and agree to {item.title.replace(/^\d+\.\s*/, "")}
                    </label>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* E-Sign Pad */}
      <div className={`wm-card p-3 p-md-4 ${errors.signatureDataUrl ? "border-danger" : ""}`}>
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
          <div>
            <h6 className="fw-bold mb-0 d-flex align-items-center gap-2">
              <i className="bi bi-vector-pen text-primary" />
              Electronic Signature Pad
            </h6>
            <div className="text-secondary small">
              Sign below using your finger/mouse or adopt a typed signature.
            </div>
          </div>
          <SimulatedBadge label="E-SIGN · Hash Audited" />
        </div>

        <ESignPad
          signatureDataUrl={draft.signatureDataUrl}
          signatureHash={draft.signatureHash}
          signerName={draft.fullName}
          onSign={(dataUrl, hash, signedAt) =>
            onChange({ signatureDataUrl: dataUrl, signatureHash: hash, signedAt })
          }
          onClear={() => onChange({ signatureDataUrl: "", signatureHash: "", signedAt: "" })}
        />

        {errors.signatureDataUrl && (
          <div className="wm-form-error mt-2">
            <i className="bi bi-exclamation-circle" />
            {errors.signatureDataUrl}
          </div>
        )}

        {draft.signedAt && (
          <div className="small text-secondary mt-2 wm-tabular">
            Signed by <strong>{draft.fullName || "Recruiter"}</strong> on {fmtDate(draft.signedAt, true)}
          </div>
        )}
      </div>
    </div>
  );
}
