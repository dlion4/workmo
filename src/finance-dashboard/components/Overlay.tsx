import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

interface OverlayProps {
  open: boolean;
  title: string;
  eyebrow?: string;
  description?: string;
  size?: "sm" | "md" | "lg" | "xl";
  type?: "dialog" | "drawer";
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

export function Overlay({
  open,
  title,
  eyebrow,
  description,
  size = "md",
  type = "dialog",
  onClose,
  children,
  className = "",
}: OverlayProps) {
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => panelRef.current?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      if (!focusable.length) {
        event.preventDefault();
        panelRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [open]);

  const panelClass = type === "drawer" ? "wm-overlay__panel wm-overlay__panel--drawer" : `wm-overlay__panel wm-overlay__panel--${size}`;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="wm-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.section
            ref={panelRef}
            className={`${panelClass} ${className}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wm-overlay-title"
            aria-describedby={description ? "wm-overlay-description" : undefined}
            tabIndex={-1}
            initial={type === "drawer" ? { x: "100%" } : { y: 16, scale: 0.98 }}
            animate={type === "drawer" ? { x: 0 } : { y: 0, scale: 1 }}
            exit={type === "drawer" ? { x: "100%" } : { y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <header className="wm-overlay__header">
              <div className="min-w-0">
                {eyebrow && <div className="wm-overlay__eyebrow">{eyebrow}</div>}
                <h2 id="wm-overlay-title" className="wm-overlay__title">{title}</h2>
                {description && <p id="wm-overlay-description" className="wm-overlay__description">{description}</p>}
              </div>
              <button type="button" className="wm-icon-button" aria-label="Close dialog" onClick={onClose}>
                <i className="bi bi-x-lg" aria-hidden="true" />
              </button>
            </header>
            <div className="wm-overlay__body">{children}</div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}