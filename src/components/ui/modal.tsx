"use client";

/* Modal — React-driven (no jQuery/Bootstrap JS). Closes on Esc, backdrop click
   and explicit Cancel; traps Tab focus inside; restores focus on close.
   The focus trap is set up ONCE per opening (onClose is read through a ref), so
   parent re-renders — validation errors, pending states — never steal focus. */

import { useEffect, useRef, type ReactNode } from "react";
import { isTopmostDialog } from "@/lib/overlay";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function Modal({ open, onClose, title, subtitle, children, footer, wide = false }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    // forms start in their first field; other dialogs on their first control
    const firstField = dialog?.querySelector<HTMLElement>("input, select, textarea");
    (firstField ?? dialog?.querySelector<HTMLElement>(FOCUSABLE))?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (isTopmostDialog(dialog)) onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && dialog) {
        const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hasAttribute("disabled"));
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = "";
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="wm-modal-bg"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={`wm-modal${wide ? " wm-modal--wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : "Dialog"}
      >
        <div className="wm-modal__head">
          <div>
            <h2 className="h4 mb-1">{title}</h2>
            {subtitle ? <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{subtitle}</div> : null}
          </div>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose} aria-label="Close dialog">
            <i className="bi bi-x-lg" aria-hidden="true" /> Close
          </button>
        </div>
        <div className="wm-modal__body">{children}</div>
        {footer ? <div className="wm-modal__foot">{footer}</div> : null}
      </div>
    </div>
  );
}
