// src/components/shared/Overlays.tsx — ModalShell, Drawer, ConfirmDialog (Esc/backdrop/Cancel clean close)
import React, { useEffect, useState } from "react";

export function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  size = "md",
  headerBadge,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: "sm" | "md" | "lg" | "xl";
  headerBadge?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="wm-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`wm-modal-dialog wm-modal-${size}`}>
        <div className="wm-modal-header">
          <div className="min-w-0">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h5 className="mb-0 fw-bold">{title}</h5>
              {headerBadge}
            </div>
            {subtitle && <div className="text-secondary small mt-1">{subtitle}</div>}
          </div>
          <button
            type="button"
            className="btn-close flex-shrink-0 mt-1"
            aria-label="Close modal"
            onClick={onClose}
          />
        </div>
        <div className="wm-modal-body">{children}</div>
        {footer && <div className="wm-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  wide = false,
  headerBadge,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  wide?: boolean;
  headerBadge?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="wm-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className={`wm-drawer-panel ${wide ? "wm-drawer-wide" : ""}`}>
        <div className="wm-modal-header">
          <div className="min-w-0">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h5 className="mb-0 fw-bold">{title}</h5>
              {headerBadge}
            </div>
            {subtitle && <div className="text-secondary small mt-1">{subtitle}</div>}
          </div>
          <button
            type="button"
            className="btn-close flex-shrink-0 mt-1"
            aria-label="Close drawer"
            onClick={onClose}
          />
        </div>
        <div className="wm-modal-body">{children}</div>
        {footer && <div className="wm-modal-footer">{footer}</div>}
      </aside>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  confirmTone = "primary",
  requireReason = false,
  reasonLabel = "Reason (required for audit trail)",
  reasonPlaceholder = "Explain why you are taking this action…",
  busy = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  confirmTone?: "primary" | "danger" | "accent" | "success" | "navy";
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  busy?: boolean;
  children?: React.ReactNode;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setReason("");
      setError("");
    }
  }, [open]);

  const handleConfirm = () => {
    if (requireReason && reason.trim().length < 6) {
      setError("Please enter a short reason (at least 6 characters).");
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={`wm-btn wm-btn-${confirmTone}`}
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-secondary mb-3">{description}</p>
      {children}
      {requireReason && (
        <div className="mt-3">
          <label className="wm-form-label" htmlFor="confirm-reason-input">
            {reasonLabel}
          </label>
          <textarea
            id="confirm-reason-input"
            className={`wm-textarea ${error ? "is-invalid" : ""}`}
            rows={3}
            placeholder={reasonPlaceholder}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError("");
            }}
          />
          {error && (
            <div className="wm-form-error">
              <i className="bi bi-exclamation-circle" />
              {error}
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
}
