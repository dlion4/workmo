"use client";

/* ConfirmDialog — small destructive/confirm modal with an optional reason field
   (used where the blueprint requires a reason) and a danger or primary action. */

import { useState, type ReactNode } from "react";
import { Modal } from "@/components/ui/modal";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  tone?: "primary" | "danger";
  reason?: { label: string; placeholder: string; required?: boolean; min?: number };
  pending?: boolean;
  icon?: string;
}

export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel, tone = "primary", reason, pending, icon }: ConfirmDialogProps) {
  const [value, setValue] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => { setValue(""); setTouched(false); setError(null); onClose(); };
  const submit = () => {
    if (reason?.required && value.trim().length < (reason.min ?? 5)) {
      setTouched(true);
      setError(`Please give at least ${reason.min ?? 5} characters.`);
      return;
    }
    onConfirm(value.trim());
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={close} disabled={pending}>Cancel</button>
          <button type="button" className={`wm-btn ${tone === "danger" ? "wm-btn--sos" : "wm-btn--primary"}`} onClick={submit} disabled={pending}>
            {pending ? <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Working…</> : confirmLabel}
          </button>
        </>
      }
    >
      <div className="d-flex gap-3">
        <span className={`wm-confirm__icon ${tone === "danger" ? "is-danger" : ""}`} aria-hidden="true">
          <i className={`bi ${icon ?? (tone === "danger" ? "bi-exclamation-triangle" : "bi-question-circle")}`} />
        </span>
        <div className="min-w-0">
          <div className="text-secondary">{body}</div>
          {reason ? (
            <div className="mt-3">
              <label htmlFor="confirm-reason" className="form-label fw-semibold">{reason.label}</label>
              <textarea
                id="confirm-reason"
                rows={3}
                className={`form-control${touched && error ? " is-invalid" : ""}`}
                placeholder={reason.placeholder}
                value={value}
                onChange={(e) => { setValue(e.target.value); setError(null); }}
              />
              {error ? <div className="invalid-feedback d-block">{error}</div> : null}
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
