"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

type OverlayProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  kind?: "modal" | "drawer";
  size?: "sm" | "md" | "lg" | "xl" | "drawer-wide";
  children: ReactNode;
  footer?: ReactNode;
  eyebrow?: string;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export function Overlay({
  open,
  onClose,
  title,
  subtitle,
  kind = "modal",
  size = "md",
  children,
  footer,
  eyebrow,
}: OverlayProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusFirst = () => {
      const panel = panelRef.current;
      if (!panel) return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (node) => node.offsetParent !== null,
      );
      (nodes[0] ?? panel).focus();
    };

    const timer = window.setTimeout(focusFirst, 30);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (node) => node.offsetParent !== null,
      );
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = originalOverflow;
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const panelClass =
    kind === "drawer"
      ? `wm-overlay-panel wm-overlay-panel--drawer${size === "drawer-wide" ? " wm-overlay-panel--drawer-wide" : ""}`
      : `wm-overlay-panel wm-overlay-panel--${size === "drawer-wide" ? "lg" : size}`;

  return createPortal(
    <>
      <div className="wm-overlay-backdrop" onClick={onClose} aria-hidden="true" />
      <div className={`wm-overlay ${kind === "drawer" ? "wm-overlay--end" : "wm-overlay--center"}`}>
        <div
          ref={panelRef}
          className={panelClass}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={subtitle ? descId : undefined}
          tabIndex={-1}
        >
          <div className="wm-overlay-head">
            <div>
              {eyebrow ? <div className="wm-label mb-1">{eyebrow}</div> : null}
              <h2 className="wm-overlay-title" id={titleId}>
                {title}
              </h2>
              {subtitle ? (
                <p className="wm-overlay-sub" id={descId}>
                  {subtitle}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              className="wm-icon-btn wm-overlay-close"
              onClick={onClose}
              aria-label="Close dialog"
            >
              <i className="bi bi-x-lg" aria-hidden="true" />
            </button>
          </div>
          <div className="wm-overlay-body">{children}</div>
          {footer ? <div className="wm-overlay-foot">{footer}</div> : null}
        </div>
      </div>
    </>,
    document.querySelector(".wm-imported-dashboard > [class*='page-app-'], .wm-imported-dashboard > [class*='page-fin-']") ?? document.body,
  );
}
