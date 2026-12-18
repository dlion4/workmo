"use client";

/* Sheet — a right-side drawer (lg+) that becomes a full-width panel on phones.
   Esc closes, backdrop closes, focus is trapped and restored, body scroll locks. */

import { useEffect, useRef, type ReactNode } from "react";
import { isTopmostDialog } from "@/lib/overlay";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: "sm" | "md" | "lg";
  labelledBy?: string;
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function Sheet({ open, onClose, title, subtitle, children, footer, width = "md" }: SheetProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const panel = ref.current;
    (panel?.querySelector<HTMLElement>(FOCUSABLE))?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); if (isTopmostDialog(panel)) closeRef.current(); return; }
      if (e.key === "Tab" && panel) {
        const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hasAttribute("disabled"));
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey, true);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="wm-sheet-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside ref={ref} className={`wm-sheet wm-sheet--${width}`} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : "Panel"}>
        <header className="wm-sheet__head">
          <div className="min-w-0">
            <h2 className="h5 mb-1">{title}</h2>
            {subtitle ? <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{subtitle}</div> : null}
          </div>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose} aria-label="Close panel">
            <i className="bi bi-x-lg" aria-hidden="true" /> Close
          </button>
        </header>
        <div className="wm-sheet__body">{children}</div>
        {footer ? <footer className="wm-sheet__foot">{footer}</footer> : null}
      </aside>
    </div>
  );
}
