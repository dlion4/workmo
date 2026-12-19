import { useEffect, ReactNode } from "react";

interface WmModalProps {
  title: string;
  subtitle?: string;
  size?: "sm" | "md" | "lg" | "xl";
  headTone?: "default" | "danger" | "sos" | "purple" | "warning";
  badge?: ReactNode;
  stepper?: ReactNode;
  footer?: ReactNode;
  footerBetween?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function WmModal({
  title,
  subtitle,
  size = "md",
  headTone = "default",
  badge,
  stepper,
  footer,
  footerBetween,
  onClose,
  children,
}: WmModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const sz = size === "md" ? "" : `wm-modal-panel--${size}`;
  const ht = headTone === "default" ? "" : `wm-modal-head--${headTone}`;

  return (
    <div className="wm-modal-backdrop" onMouseDown={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className={`wm-modal-panel ${sz}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className={`wm-modal-head ${ht}`}>
          <div className="min-w-0">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h3 className="wm-font-display fw-bold fs-6 m-0">{title}</h3>
              {badge}
            </div>
            {subtitle && <p className="wm-fs-xs wm-text-secondary m-0 mt-1">{subtitle}</p>}
          </div>
          <button type="button" className="wm-close-btn" onClick={onClose} aria-label="Close dialog">
            <i className="bi bi-x-lg" />
          </button>
        </div>
        {stepper}
        <div className="wm-modal-body">{children}</div>
        {footer && <div className={`wm-modal-foot ${footerBetween ? "wm-modal-foot--between" : ""}`}>{footer}</div>}
      </div>
    </div>
  );
}

interface WmDrawerProps {
  header: ReactNode;
  tabs?: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  sos?: boolean;
  onClose: () => void;
  children: ReactNode;
  ariaLabel?: string;
}

export function WmDrawer({
  header,
  tabs,
  footer,
  wide = false,
  sos = false,
  onClose,
  children,
  ariaLabel = "Detail drawer",
}: WmDrawerProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <>
      <div className="wm-drawer-backdrop" onClick={onClose} />
      <aside className={`wm-drawer-panel ${wide ? "wm-drawer-panel--wide" : ""}`} role="dialog" aria-modal="true" aria-label={ariaLabel}>
        <div className={`wm-drawer-head ${sos ? "wm-drawer-head--sos" : ""}`}>
          <div className="min-w-0 flex-grow-1">{header}</div>
          <button type="button" className="wm-close-btn" onClick={onClose} aria-label="Close drawer">
            <i className="bi bi-x-lg" />
          </button>
        </div>
        {tabs}
        <div className="wm-drawer-body">{children}</div>
        {footer && <div className="wm-drawer-foot">{footer}</div>}
      </aside>
    </>
  );
}
