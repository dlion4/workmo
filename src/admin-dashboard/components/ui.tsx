/**
 * WORKMO · shared overlay & display components (§10).
 * Modal / Drawer / ConfirmFlow / Toasts / KPI / badges / actions menu.
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCountUp, useEscape, useScrollLock } from "@/admin-dashboard/lib/hooks";
import { kes } from "@/admin-dashboard/lib/format";
import { COSIGNERS, DEMO_2FA } from "@/admin-dashboard/data/mock";

/* ================= Toasts ================= */

export type ToastTone = "success" | "danger" | "warning" | "info" | "gold";
interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  msg?: string;
  action?: { label: string; onClick: () => void };
}
interface ToastCtx {
  push: (t: Omit<ToastItem, "id">) => void;
}
const ToastContext = createContext<ToastCtx | null>(null);

const TOAST_ICON: Record<ToastTone, string> = {
  success: "bi-check-circle-fill",
  danger: "bi-exclamation-circle-fill",
  warning: "bi-exclamation-triangle-fill",
  info: "bi-info-circle-fill",
  gold: "bi-coin",
};

let toastSeq = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((t: Omit<ToastItem, "id">) => {
    const id = toastSeq++;
    setItems((prev) => [...prev.slice(-3), { ...t, id }]);
    window.setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), 4600);
  }, []);
  const value = useMemo(() => ({ push }), [push]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="wm-toast-stack" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`wm-toast wm-toast--${t.tone}`} role="status">
            <i className={`bi ${TOAST_ICON[t.tone]}`} />
            <div>
              <div className="wm-toast-title">{t.title}</div>
              {t.msg && <div className="wm-toast-msg">{t.msg}</div>}
              {t.action && (
                <button className="wm-toast-action" onClick={t.action.onClick}>
                  {t.action.label} <i className="bi bi-arrow-right" />
                </button>
              )}
            </div>
            <button
              className="btn-close ms-auto mt-1"
              style={{ fontSize: "0.6rem" }}
              aria-label="Dismiss"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== t.id))}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastCtx {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast outside ToastProvider");
  return ctx;
}

/* ================= Modal ================= */

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: string;
  tone?: "blue" | "gold" | "red" | "green" | "navy";
  size?: "sm" | "md" | "lg";
  children: ReactNode;
  footer?: ReactNode;
}

const TONE_BG: Record<string, string> = {
  blue: "wm-kpi-icon--blue",
  gold: "wm-kpi-icon--gold",
  red: "wm-kpi-icon--red",
  green: "wm-kpi-icon--green",
  navy: "wm-kpi-icon--navy",
};

export function Modal({ open, onClose, title, subtitle, icon, tone = "blue", size = "md", children, footer }: ModalProps) {
  const reduced = useReducedMotion();
  useScrollLock(open);
  useEscape(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="wm-modal-scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.16 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className={`wm-modal wm-modal--${size}`}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: reduced ? 0 : 0.2, ease: [0.2, 0.7, 0.3, 1] }}
          >
            <div className="wm-modal-head">
              {icon && <div className={`wm-modal-icon ${TONE_BG[tone]}`}><i className={`bi ${icon}`} /></div>}
              <div className="flex-grow-1">
                <h2 className="h6 mb-0 fw-bold">{title}</h2>
                {subtitle && <div className="wm-section-sub">{subtitle}</div>}
              </div>
              <button className="btn-close" aria-label="Close" onClick={onClose} />
            </div>
            <div className="wm-modal-body wm-scroll">{children}</div>
            {footer && <div className="wm-modal-foot">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ================= Drawer ================= */

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  large?: boolean;
  label: string;
}

export function Drawer({ open, onClose, children, footer, large, label }: DrawerProps) {
  const reduced = useReducedMotion();
  useScrollLock(open);
  useEscape(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="wm-drawer-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.18 }}
            onClick={onClose}
          />
          <motion.aside
            className={`wm-drawer ${large ? "wm-drawer--lg" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: reduced ? 0 : 0.24, ease: [0.2, 0.7, 0.3, 1] }}
          >
            {children}
            {footer && <div className="wm-drawer-foot">{footer}</div>}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/* ================= Confirm flow (reason + 2FA + 4-eyes) ================= */

export interface ConfirmConfig {
  title: string;
  icon: string;
  tone: "blue" | "gold" | "red" | "green" | "navy";
  entity: string;
  entitySub?: string;
  before?: string;
  after?: string;
  reasonPlaceholder?: string;
  requireCosign?: boolean;
  excludedSigner?: string;
  cosignNote?: string;
  submitLabel: string;
  extra?: ReactNode;
}

interface ConfirmFlowProps {
  open: boolean;
  onClose: () => void;
  config: ConfirmConfig;
  onSubmit: (reason: string, cosigner: string | null) => void;
}

export function ConfirmFlow({ open, onClose, config, onSubmit }: ConfirmFlowProps) {
  const [step, setStep] = useState(0);
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [cosigner, setCosigner] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const reset = useCallback(() => {
    setStep(0);
    setReason("");
    setCode("");
    setCosigner("");
    setErr(null);
  }, []);

  const close = useCallback(() => {
    reset();
    onClose();
  }, [onClose, reset]);

  const next = () => {
    if (reason.trim().length < 6) {
      setErr("Give a reason (min 6 characters) — it lands in the immutable audit trail.");
      setShake((s) => s + 1);
      return;
    }
    setErr(null);
    setStep(1);
  };

  const submit = () => {
    if (code !== DEMO_2FA) {
      setErr(`2FA code incorrect — demo code is ${DEMO_2FA}.`);
      setShake((s) => s + 1);
      return;
    }
    if (config.requireCosign && !cosigner) {
      setErr("Select a co-signer — this action is above the 4-eyes threshold.");
      setShake((s) => s + 1);
      return;
    }
    onSubmit(reason.trim(), config.requireCosign ? COSIGNERS.find((c) => c.id === cosigner)?.name ?? cosigner : null);
    reset();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={config.title}
      subtitle="Every action is logged — actor · before/after · reason · IP."
      icon={config.icon}
      tone={config.tone}
      size="md"
      footer={
        step === 0 ? (
          <>
            <button className="btn wm-btn-ghost btn-sm px-3" onClick={close}>Cancel</button>
            <button className="btn wm-btn-primary btn-sm px-3" onClick={next}>
              Continue <i className="bi bi-arrow-right ms-1" />
            </button>
          </>
        ) : (
          <>
            <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => { setStep(0); setErr(null); }}>
              <i className="bi bi-arrow-left me-1" /> Back
            </button>
            <button className={`btn ${config.tone === "red" ? "wm-btn-danger" : "wm-btn-primary"} btn-sm px-3`} onClick={submit}>
              <i className="bi bi-shield-lock me-1" /> {config.submitLabel}
            </button>
          </>
        )
      }
    >
      <Steps current={step} labels={["Reason", "Authorize"]} />
      <div ref={boxRef} key={shake} className={shake ? "wm-shake" : undefined}>
        {step === 0 && (
          <div className="d-grid gap-3">
            <div className="d-flex align-items-center gap-2 p-3 rounded-3" style={{ background: "var(--surface-2)" }}>
              <div className={`wm-modal-icon ${TONE_BG[config.tone]}`}>
                <i className={`bi ${config.icon}`} />
              </div>
              <div>
                <div className="fw-semibold" style={{ fontSize: "0.9rem" }}>{config.entity}</div>
                {config.entitySub && <div className="wm-section-sub">{config.entitySub}</div>}
              </div>
            </div>
            {config.before && config.after && (
              <div className="wm-diff">
                <div className="wm-diff-cell wm-diff-before">{config.before}</div>
                <div className="wm-diff-arrow"><i className="bi bi-arrow-right" /></div>
                <div className="wm-diff-cell wm-diff-after">{config.after}</div>
              </div>
            )}
            {config.extra}
            <div>
              <label className="form-label fw-semibold mb-1" style={{ fontSize: "0.8rem" }}>
                Reason <span className="text-danger">*</span>
              </label>
              <textarea
                className={`form-control ${err && step === 0 ? "is-invalid" : ""}`}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={config.reasonPlaceholder ?? "e.g. Payout channel dispute — freeze until Change Request resolves"}
              />
              {err && step === 0 && <div className="invalid-feedback d-block">{err}</div>}
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="d-grid gap-3">
            <div>
              <label className="form-label fw-semibold mb-1" style={{ fontSize: "0.8rem" }}>
                2FA code <span className="text-danger">*</span>
              </label>
              <input
                className={`form-control wm-2fa-input ${err && code !== DEMO_2FA ? "is-invalid" : ""}`}
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                aria-label="2FA code"
              />
              <div className="wm-2fa-hint mt-2">
                Demo authenticator code:{" "}
                <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button>{" "}
                — tap to fill
              </div>
            </div>
            {config.requireCosign && (
              <div>
                <label className="form-label fw-semibold mb-1" style={{ fontSize: "0.8rem" }}>
                  4-eyes co-signer <span className="text-danger">*</span>
                </label>
                <select className="form-select" value={cosigner} onChange={(e) => setCosigner(e.target.value)}>
                  <option value="">Select second approver…</option>
                  {COSIGNERS.filter((c) => c.name !== config.excludedSigner).map((c) => (
                    <option key={c.id} value={c.id}>{c.name} — {c.role}</option>
                  ))}
                </select>
                <div className="wm-section-sub mt-1">
                  {config.cosignNote ?? "Required above the 4-eyes threshold — both approvals are audit-logged."}
                </div>
              </div>
            )}
            {err && <div className="text-danger" style={{ fontSize: "0.78rem" }}><i className="bi bi-exclamation-circle me-1" />{err}</div>}
          </div>
        )}
      </div>
    </Modal>
  );
}

export function Steps({ current, labels }: { current: number; labels: string[] }) {
  return (
    <div className="wm-steps">
      {labels.map((l, i) => (
        <div key={l} style={{ display: "contents" }}>
          <div className={`wm-step ${i === current ? "is-active" : ""} ${i < current ? "is-done" : ""}`}>
            <div className="wm-step-dot">
              {i < current ? <i className="bi bi-check-lg" /> : i + 1}
            </div>
            <div className="wm-step-label">{l}</div>
          </div>
          {i < labels.length - 1 && <div className="wm-step-line" />}
        </div>
      ))}
    </div>
  );
}

/* ================= KPI card ================= */

interface KpiProps {
  icon: string;
  tone: "blue" | "gold" | "green" | "purple" | "red" | "navy";
  label: string;
  value: number;
  format?: "int" | "kes";
  delta?: { dir: "up" | "down" | "flat"; text: string };
  note?: string;
  spark?: number[];
}

export function KpiCard({ icon, tone, label, value, format = "int", delta, note, spark }: KpiProps) {
  const v = useCountUp(value);
  const shown = format === "kes" ? kes(v) : nf0.format(Math.round(v));
  return (
    <div className="wm-card wm-card-hover wm-kpi">
      <div className="wm-kpi-top">
        <div className={`wm-kpi-icon wm-kpi-icon--${tone}`}><i className={`bi ${icon}`} /></div>
        {spark && <Spark points={spark} tone={tone} />}
      </div>
      <div>
        <div className="wm-kpi-value">{shown}</div>
        <p className="wm-kpi-label mt-1">{label}</p>
      </div>
      <div className="wm-kpi-foot">
        {delta && <span className={`wm-delta wm-delta--${delta.dir}`}>{delta.text}</span>}
        {note && <span className="wm-kpi-note">{note}</span>}
      </div>
    </div>
  );
}

const nf0 = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

function Spark({ points, tone }: { points: number[]; tone: string }) {
  const w = 72;
  const h = 26;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const d = points
    .map((p, i) => `${(i / (points.length - 1)) * w},${h - 3 - ((p - min) / range) * (h - 6)}`)
    .join(" ");
  const color = `wm-spark--${tone}`;
  return (
    <svg className={`wm-spark ${color}`} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline points={d} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ================= Section card ================= */

interface SectionCardProps {
  id?: string;
  title: string;
  sub?: string;
  icon?: string;
  actions?: ReactNode;
  children: ReactNode;
  bodyClass?: string;
  foot?: ReactNode;
}

export function SectionCard({ id, title, sub, icon, actions, children, bodyClass, foot }: SectionCardProps) {
  return (
    <section className="wm-card wm-reveal" id={id}>
      <div className="wm-card-head">
        <div>
          <h2 className="wm-section-title">
            {icon && <i className={`bi ${icon}`} />}
            {title}
          </h2>
          {sub && <p className="wm-section-sub">{sub}</p>}
        </div>
        {actions && <div className="d-flex align-items-center gap-2 flex-wrap">{actions}</div>}
      </div>
      <div className={bodyClass ?? "wm-card-body"}>{children}</div>
      {foot && <div className="wm-card-foot">{foot}</div>}
    </section>
  );
}

/* ================= Status badges ================= */

interface StatusMeta { label: string; cls: string; icon?: string; pulse?: boolean }

export const RECRUITER_STATUS: Record<string, StatusMeta> = {
  active: { label: "Active", cls: "wm-badge--green", icon: "bi-check-circle-fill" },
  pending: { label: "Pending approval", cls: "wm-badge--gold", icon: "bi-hourglass-split", pulse: true },
  frozen: { label: "Frozen", cls: "wm-badge--blue", icon: "bi-snow2" },
  suspended: { label: "Suspended", cls: "wm-badge--red", icon: "bi-slash-circle" },
  removed: { label: "Removed", cls: "wm-badge--slate", icon: "bi-x-circle" },
};
export const LEAD_STATUS: Record<string, StatusMeta> = {
  new: { label: "New", cls: "wm-badge--slate", icon: "bi-star-fill" },
  pending: { label: "Pending docs", cls: "wm-badge--gold", icon: "bi-hourglass-split" },
  active: { label: "Active", cls: "wm-badge--blue", icon: "bi-person-check-fill" },
  onboarded: { label: "Onboarded", cls: "wm-badge--purple", icon: "bi-box-arrow-in-right" },
  solid: { label: "Solid · placed", cls: "wm-badge--green", icon: "bi-award-fill" },
};
export const COMMISSION_STATUS: Record<string, StatusMeta> = {
  pending: { label: "Pending", cls: "wm-badge--gold", pulse: true },
  approved: { label: "Approved", cls: "wm-badge--blue" },
  paid: { label: "Paid", cls: "wm-badge--green", icon: "bi-check-circle-fill" },
  "clawed-back": { label: "Clawed back", cls: "wm-badge--red", icon: "bi-arrow-counterclockwise" },
};
export const PAYOUT_STATUS: Record<string, StatusMeta> = {
  settled: { label: "Settled", cls: "wm-badge--green", icon: "bi-check-circle-fill" },
  processing: { label: "Processing", cls: "wm-badge--blue", pulse: true },
  scheduled: { label: "Scheduled", cls: "wm-badge--slate" },
  failed: { label: "Failed", cls: "wm-badge--red", icon: "bi-exclamation-triangle-fill", pulse: true },
};

export function StatusBadge({ meta }: { meta: StatusMeta }) {
  return (
    <span className={`wm-badge ${meta.cls}`}>
      {meta.pulse && <span className="wm-dot wm-dot--red wm-pulse-gold" style={{ width: 6, height: 6 }} />}
      {meta.icon && <i className={`bi ${meta.icon}`} style={{ fontSize: "0.72rem" }} />}
      {meta.label}
    </span>
  );
}

/* ================= Avatar ================= */

import { avatarTone, initials } from "@/admin-dashboard/lib/format";

export function Avatar({ name, size = "md", tone }: { name: string; size?: "sm" | "md" | "lg"; tone?: string }) {
  const t = tone ?? avatarTone(name);
  return (
    <span className={`wm-avatar wm-avatar--${t} ${size === "sm" ? "wm-avatar--sm" : size === "lg" ? "wm-avatar--lg" : ""}`}>
      {initials(name)}
    </span>
  );
}

/* ================= Actions menu ================= */

export interface ActionItem {
  icon: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
  show?: boolean;
}

export function ActionsMenu({ items, label = "Row actions" }: { items: ActionItem[]; label?: string }) {
  const visible = items.filter((i) => i.show !== false);
  if (visible.length === 0) return null;
  return (
    <div className="dropdown">
      <button
        className="wm-icon-btn"
        style={{ width: 32, height: 32, fontSize: "0.9rem" }}
        data-bs-toggle="dropdown"
        data-bs-auto-close="true"
        aria-expanded="false"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
      >
        <i className="bi bi-three-dots-vertical" />
      </button>
      <ul className="dropdown-menu dropdown-menu-end">
        {visible.map((i, idx) => (
          <li key={`${i.label}-${idx}`}>
            <button
              className={`dropdown-item ${i.danger ? "is-danger" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                i.onClick();
              }}
            >
              <i className={`bi ${i.icon}`} /> {i.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ================= Empty state ================= */

export function Empty({ icon, title, sub, children }: { icon: string; title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="wm-empty">
      <i className={`bi ${icon}`} />
      <div className="fw-semibold">{title}</div>
      {sub && <div className="wm-section-sub mt-1">{sub}</div>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
