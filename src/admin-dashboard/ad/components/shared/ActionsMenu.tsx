import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

export interface ActionMenuItem {
  label: string;
  icon: string;
  onClick: () => void;
  tone?: "default" | "danger" | "success" | "warning";
  separatorBefore?: boolean;
  hidden?: boolean;
}

interface ActionsMenuProps {
  items: ActionMenuItem[];
  label?: string;
  compact?: boolean;
}

/**
 * Per-row ActionsMenu — portal-rendered so scrollable tables never clip it.
 * Hidden-not-disabled: items with hidden=true are omitted from DOM.
 */
export function ActionsMenu({ items, label = "Actions", compact = false }: ActionsMenuProps) {
  const visible = items.filter((i) => !i.hidden);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; dropUp: boolean }>({ top: 0, left: 0, dropUp: false });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  if (!visible.length) return null;

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const menuWidth = 220;
      const estHeight = Math.min(360, visible.length * 34 + 16);
      const dropUp = window.innerHeight - rect.bottom < estHeight && rect.top > estHeight;
      const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth));
      setPos({
        top: dropUp ? rect.top - 4 : rect.bottom + 4,
        left,
        dropUp,
      });
    }
    setOpen((o) => !o);
  };

  return (
    <div className="wm-actions-wrap" onClick={(e) => e.stopPropagation()}>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        className={`wm-btn wm-btn--outline ${compact ? "wm-btn--xs" : "wm-btn--sm"}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
      >
        {compact ? (
          <i className="bi bi-three-dots-vertical" />
        ) : (
          <>
            <span>{label}</span>
            <i className="bi bi-chevron-down" />
          </>
        )}
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            className="wm-actions-menu"
            role="menu"
            style={{
              position: "fixed",
              top: pos.dropUp ? "auto" : pos.top,
              bottom: pos.dropUp ? window.innerHeight - pos.top : "auto",
              left: pos.left,
              right: "auto",
              width: 220,
              maxHeight: "70vh",
              overflowY: "auto",
            }}
          >
            {visible.map((item, idx) => (
              <div key={`${item.label}-${idx}`}>
                {item.separatorBefore && idx > 0 && <div className="wm-actions-sep" />}
                <button
                  type="button"
                  role="menuitem"
                  className={`wm-actions-item ${item.tone && item.tone !== "default" ? `wm-actions-item--${item.tone}` : ""}`}
                  onClick={() => {
                    setOpen(false);
                    item.onClick();
                  }}
                >
                  <i className={`bi ${item.icon}`} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              </div>
            ))}
          </div>,
          // Portal into the AD wrapper so the .ad-orig-scoped menu styles apply;
          // positioning stays inline position:fixed via getBoundingClientRect.
          document.getElementById("ad-portal") ?? document.body
        )}
    </div>
  );
}
