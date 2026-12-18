"use client";

/* Wizard — one modal shell with a step rail, per-step body and Back/Next/Submit.
   Steps declare a validator so a step can't advance until it is satisfied. */

import { useState, type ReactNode } from "react";
import { Modal } from "@/components/ui/modal";

export interface WizardStep {
  id: string;
  label: string;
  icon: string;
  body: ReactNode;
  validate?: () => boolean;
  hint?: string;
}

interface WizardProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  steps: WizardStep[];
  submitLabel: string;
  onSubmit: () => void;
  pending?: boolean;
  wide?: boolean;
}

export function Wizard({ open, onClose, title, subtitle, steps, submitLabel, onSubmit, pending, wide = true }: WizardProps) {
  const [i, setI] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const last = i === steps.length - 1;
  const step = steps[i];

  const reset = () => { setI(0); setError(null); };
  const close = () => { reset(); onClose(); };
  const next = () => {
    if (step.validate && !step.validate()) { setError("Check the highlighted options before continuing."); return; }
    setError(null);
    if (last) { onSubmit(); return; }
    setI((v) => Math.min(steps.length - 1, v + 1));
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      subtitle={subtitle}
      wide={wide}
      footer={
        <>
          <span className="wm-wiz__count wm-num me-auto">Step {i + 1} of {steps.length}</span>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={close} disabled={pending}>Cancel</button>
          {i > 0 ? <button type="button" className="wm-btn wm-btn--outline" onClick={() => setI((v) => v - 1)} disabled={pending}><i className="bi bi-arrow-left" aria-hidden="true" /> Back</button> : null}
          <button type="button" className="wm-btn wm-btn--primary" onClick={next} disabled={pending}>
            {pending ? <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Working…</> : last ? <>{submitLabel} <i className="bi bi-check2" aria-hidden="true" /></> : <>Next <i className="bi bi-arrow-right" aria-hidden="true" /></>}
          </button>
        </>
      }
    >
      <ol className="wm-wiz__rail" aria-label="Wizard steps">
        {steps.map((s, n) => (
          <li key={s.id} className={n === i ? "is-current" : n < i ? "is-done" : ""}>
            <button type="button" className="wm-wiz__pill" aria-current={n === i ? "step" : undefined} onClick={() => { if (n <= i) { setI(n); setError(null); } }} disabled={n > i}>
              <span className="wm-wiz__dot" aria-hidden="true">{n < i ? <i className="bi bi-check-lg" /> : n + 1}</span>
              <span className="wm-wiz__label"><i className={`bi ${s.icon}`} aria-hidden="true" /> {s.label}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="wm-wiz__body">{step.body}</div>
      {error ? <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">{error}</div> : null}
      {step.hint ? <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>{step.hint}</p> : null}
    </Modal>
  );
}
