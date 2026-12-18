"use client";
import type { ReactNode } from "react";
export function Overlay({ open, onClose, title, children, wide = false, eyebrow, description, size, className }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; eyebrow?: string; description?: string; size?: string; type?: string; className?: string }) {
  if (!open) return null;
  return <div className="wm-overlay-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className={`wm-overlay${wide || size === "lg" ? " wm-overlay--wide" : ""} ${className ?? ""}`} role="dialog" aria-modal="true" aria-label={title}><header className="wm-overlay__head"><div>{eyebrow && <small>{eyebrow}</small>}<h2>{title}</h2>{description && <p>{description}</p>}</div><button type="button" onClick={onClose} aria-label="Close"><i className="bi bi-x-lg" /></button></header>{children}</section></div>;
}
