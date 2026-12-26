"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle } from "@/job-dashboard/lib/format";
import {
  appearanceOptions,
  consentLog,
  dangerActions,
  integrations,
  loginAlerts,
  privacyFacts,
  recoveryCodes,
  sessions,
  type Integration,
  type LoginAlert,
  type RecoveryCode,
  type Session,
} from "@/job-dashboard/data/settings";

/* ------------------------------------------------------------------ */
/* 1 — Change password (3 steps)                                        */
/* ------------------------------------------------------------------ */

const passwordSchema = z
  .object({
    current: z.string().min(8, "Enter your current password"),
    next: z.string().min(8, "Use at least 8 characters").regex(/[0-9]/, "Include at least one number"),
    confirm: z.string().min(8, "Confirm the new password"),
  })
  .refine((values) => values.next === values.confirm, { message: "Passwords do not match", path: ["confirm"] });

type PasswordValues = z.infer<typeof passwordSchema>;

export function PasswordModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [show, setShow] = useState(false);
  const {
    register,
    handleSubmit,
    trigger,
    reset,
    watch,
    formState: { errors },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema), mode: "onTouched" });

  useEffect(() => {
    if (open) {
      setStep(1);
      setShow(false);
      reset({ current: "", next: "", confirm: "" });
    }
  }, [open, reset]);

  const submit = handleSubmit(() => {
    onSaved();
    toast.push("Password updated. Other sessions were signed out (SIMULATED).", "success");
    onClose();
  });

  const strength = (() => {
    const value = watch("next") ?? "";
    let score = 0;
    if (value.length >= 8) score += 1;
    if (/[0-9]/.test(value)) score += 1;
    if (/[A-Z]/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value)) score += 1;
    return score;
  })();

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Change password"
      subtitle="Three steps · all other devices are signed out"
      eyebrow="Security"
      size="sm"
      footer={
        <>
          {step > 1 ? (
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>
              Back
            </button>
          ) : null}
          {step < 3 ? (
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              onClick={async () => {
                const field = step === 1 ? "current" : "next";
                const valid = await trigger(field as keyof PasswordValues, { shouldFocus: true });
                if (valid) {
                  if (step === 1) setStep(2);
                  else if (await trigger(["next", "confirm"], { shouldFocus: true })) setStep(3);
                }
              }}
            >
              Continue
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" form="wm-password-form" className="wm-btn wm-btn--primary wm-btn--sm">
              Update password
            </button>
          )}
        </>
      }
    >
      <form id="wm-password-form" onSubmit={submit} noValidate className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {["Current", "New", "Confirm"].map((label, index) => (
            <span key={label} className={`wm-chip ${step > index ? "wm-chip--solid" : "wm-chip--neutral"}`} style={step > index ? chipStyle("--brand-primary") : undefined}>
              {step > index ? "✓ " : ""}
              {label}
            </span>
          ))}
        </div>
        {step === 1 ? (
          <div>
            <label className="wm-label" htmlFor="pw-current">
              Current password
            </label>
            <input id="pw-current" type="password" className="form-control mt-1" {...register("current")} />
            {errors.current ? <div className="wm-field-error">{errors.current.message}</div> : null}
            <Link href="/auth/forgot-password" className="d-inline-block mt-2" style={{ fontSize: "0.75rem" }}>
              I forgot my password
            </Link>
          </div>
        ) : null}
        {step === 2 ? (
          <>
            <div>
              <label className="wm-label" htmlFor="pw-next">
                New password
              </label>
              <div className="position-relative">
                <input id="pw-next" type={show ? "text" : "password"} className="form-control mt-1" {...register("next")} />
                <button
                  type="button"
                  className="wm-icon-btn position-absolute"
                  style={{ right: 4, top: 4, width: 30, height: 30, border: 0, background: "transparent" }}
                  onClick={() => setShow(!show)}
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  <i className={`bi ${show ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true" />
                </button>
              </div>
              {errors.next ? <div className="wm-field-error">{errors.next.message}</div> : null}
              <div className="d-flex gap-1 mt-2" aria-hidden="true">
                {[0, 1, 2, 3].map((index) => (
                  <span
                    key={index}
                    style={{
                      height: 5,
                      flex: 1,
                      borderRadius: 3,
                      background: index < strength ? (strength < 2 ? "var(--brand-danger)" : strength < 3 ? "var(--brand-warning)" : "var(--brand-secondary)") : "var(--surface-3)",
                    }}
                  />
                ))}
              </div>
              <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>
                8+ characters, one number. Add a capital and a symbol for a stronger password.
              </div>
            </div>
            <div>
              <label className="wm-label" htmlFor="pw-confirm">
                Confirm new password
              </label>
              <input id="pw-confirm" type={show ? "text" : "password"} className="form-control mt-1" {...register("confirm")} />
              {errors.confirm ? <div className="wm-field-error">{errors.confirm.message}</div> : null}
            </div>
          </>
        ) : null}
        {step === 3 ? (
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label mb-1">Ready to update</div>
            <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              <li>All other devices are signed out.</li>
              <li>Your wallet PIN is unchanged — change it separately.</li>
              <li>An audit entry is written to your settings log.</li>
            </ul>
          </div>
        ) : null}
      </form>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 2 — 2FA re-enrol                                                     */
/* ------------------------------------------------------------------ */

export function TwoFactorModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [code, setCode] = useState("");

  useEffect(() => {
    if (open) {
      setStep(1);
      setCode("");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Re-enrol two-factor authentication"
      subtitle="Authenticator app · TOTP 30 seconds"
      eyebrow="2FA"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          {step < 3 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>
              {step === 1 ? "Show the QR code" : "Continue"}
            </button>
          ) : (
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              disabled={code.replace(/\D/g, "").length !== 6}
              onClick={() => {
                onSaved();
                toast.push("2FA re-enrolled. New recovery codes generated (SIMULATED).", "success");
                onClose();
              }}
            >
              Verify &amp; enable
            </button>
          )}
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        {step === 1 ? (
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label mb-1">Before you start</div>
            <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              <li>Install Google Authenticator or Authy.</li>
              <li>Your current TOTP secret is replaced once you finish.</li>
              <li>Recovery codes are regenerated — save them.</li>
            </ul>
          </div>
        ) : null}
        {step === 2 ? (
          <>
            <div className="d-grid mx-auto p-3" style={{ placeItems: "center", width: 172, height: 172, background: "var(--surface-1)", border: "1px solid var(--border-strong)", borderRadius: 12 }}>
              <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Simulated authenticator QR code">
                {Array.from({ length: 49 }).map((_, index) => {
                  const col = index % 7;
                  const row = Math.floor(index / 7);
                  const filled = (index * 7 + row * 3 + col) % 3 !== 0;
                  return filled ? <rect key={index} x={col * 18 + 4} y={row * 18 + 4} width="15" height="15" fill="var(--brand-navy)" /> : null;
                })}
              </svg>
            </div>
            <div className="wm-num p-2 px-3 text-center" style={{ background: "var(--surface-2)", borderRadius: 8, fontSize: "0.75rem", letterSpacing: "0.1em" }}>
              JBSW Y3DP EHPK 3PXP
            </div>
            <span className="wm-sim-badge align-self-start">SIMULATED SECRET</span>
          </>
        ) : null}
        {step === 3 ? (
          <div>
            <label className="wm-label" htmlFor="totp-code">
              6-digit code from your app
            </label>
            <input
              id="totp-code"
              className="form-control mt-1 wm-num"
              style={{ fontSize: "1.25rem", letterSpacing: "0.4em" }}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6}
              placeholder="000000"
            />
            <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.75rem" }}>
              In this build any 6 digits are accepted and no code is transmitted.
            </p>
          </div>
        ) : null}
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 3 — Wallet PIN (4-eyes)                                              */
/* ------------------------------------------------------------------ */

export function WalletPinModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [cosign, setCosign] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(1);
      setCurrent("");
      setNext("");
      setConfirm("");
      setCosign(false);
    }
  }, [open]);

  const valid = current.length === 4 && next.length === 4 && next === confirm && cosign;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Change wallet PIN"
      subtitle="Requires admin co-sign (4-eyes) · never shared with your login password"
      eyebrow="Wallet security"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          {step === 1 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={current.length !== 4} onClick={() => setStep(2)}>
              Continue
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              disabled={!valid}
              onClick={() => {
                onSaved();
                toast.push("Wallet PIN change requested — admin co-sign applied (SIMULATED).", "success");
                onClose();
              }}
            >
              Request change
            </button>
          )}
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        {step === 1 ? (
          <div>
            <label className="wm-label" htmlFor="pin-current">
              Current wallet PIN
            </label>
            <input
              id="pin-current"
              type="password"
              inputMode="numeric"
              className="form-control mt-1 wm-num"
              style={{ letterSpacing: "0.5em", fontSize: "1.125rem" }}
              value={current}
              onChange={(event) => setCurrent(event.target.value.replace(/\D/g, "").slice(0, 4))}
              maxLength={4}
            />
            <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.75rem" }}>
              Four digits. Never reuse your bank or M-Pesa PIN.
            </p>
          </div>
        ) : (
          <>
            <div>
              <label className="wm-label" htmlFor="pin-next">
                New PIN
              </label>
              <input
                id="pin-next"
                type="password"
                inputMode="numeric"
                className="form-control mt-1 wm-num"
                style={{ letterSpacing: "0.5em", fontSize: "1.125rem" }}
                value={next}
                onChange={(event) => setNext(event.target.value.replace(/\D/g, "").slice(0, 4))}
                maxLength={4}
              />
            </div>
            <div>
              <label className="wm-label" htmlFor="pin-confirm">
                Confirm new PIN
              </label>
              <input
                id="pin-confirm"
                type="password"
                inputMode="numeric"
                className="form-control mt-1 wm-num"
                style={{ letterSpacing: "0.5em", fontSize: "1.125rem" }}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value.replace(/\D/g, "").slice(0, 4))}
                maxLength={4}
              />
              {confirm.length === 4 && next !== confirm ? <div className="wm-field-error">PINs do not match</div> : null}
            </div>
            <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
              <input type="checkbox" className="mt-1" checked={cosign} onChange={(event) => setCosign(event.target.checked)} />
              I understand a WORKMO admin must co-sign this change within one working day.
            </label>
          </>
        )}
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 4 — Sessions                                                         */
/* ------------------------------------------------------------------ */

export function SessionsModal({
  open,
  onClose,
  onRevoke,
}: {
  open: boolean;
  onClose: () => void;
  onRevoke: (ids: string[]) => void;
}) {
  const toast = useToast();
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (open) setSelected(sessions.filter((session) => !session.trusted && !session.current).map((session) => session.id));
  }, [open]);

  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Active sessions"
      subtitle={`${sessions.length} devices · ${sessions.filter((session) => !session.trusted).length} untrusted`}
      eyebrow="Security"
      size="lg"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            disabled={selected.length === 0}
            onClick={() => {
              onRevoke(selected);
              toast.push(`${selected.length} session(s) revoked (SIMULATED).`, "warn");
              setSelected([]);
            }}
          >
            Revoke selected ({selected.length})
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--sos wm-btn--sm"
            onClick={() => {
              onRevoke(sessions.filter((session) => !session.current).map((session) => session.id));
              toast.push("All other sessions revoked (SIMULATED).", "warn");
              onClose();
            }}
          >
            Sign out everywhere
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        {sessions.map((session) => (
          <label
            key={session.id}
            className="d-flex align-items-start gap-2 p-3"
            style={{ border: `1px solid ${session.current ? "var(--brand-primary)" : "var(--border-subtle)"}`, borderRadius: 12, fontSize: "0.8125rem" }}
          >
            <input
              type="checkbox"
              className="mt-1"
              checked={session.current ? false : selected.includes(session.id)}
              disabled={session.current}
              onChange={() => toggle(session.id)}
            />
            <i className={`bi ${session.icon}`} aria-hidden="true" style={{ color: session.trusted ? "var(--brand-primary)" : "var(--brand-warning)" }} />
            <span className="flex-grow-1">
              <span style={{ display: "block", fontWeight: 600 }}>
                {session.device} {session.current ? <span className="wm-chip" style={chipStyle("--brand-secondary")}>this device</span> : null}
              </span>
              <span className="d-block wm-muted" style={{ fontSize: "0.6875rem" }}>
                {session.browser} · {session.location}
              </span>
              <span className="d-block wm-num" style={{ fontSize: "0.6875rem" }}>
                {session.ip} · {session.lastActive}
              </span>
            </span>
            <span className="wm-chip wm-chip--neutral">{session.trusted ? "trusted" : "untrusted"}</span>
          </label>
        ))}
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 5 — Recovery codes                                                   */
/* ------------------------------------------------------------------ */

export function RecoveryCodesModal({
  open,
  onClose,
  codes,
}: {
  open: boolean;
  onClose: () => void;
  codes: RecoveryCode[];
}) {
  const toast = useToast();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Recovery codes"
      subtitle={`${codes.filter((code) => !code.used).length} unused · store them offline`}
      eyebrow="Security"
      size="md"
      footer={
        <>
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={() => toast.push("SIMULATED download of recovery-codes.txt. No file was created.", "warn")}
          >
            <i className="bi bi-download" aria-hidden="true" />
            Download
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => toast.push("Recovery codes regenerated. Old codes no longer work (SIMULATED).", "success")}
          >
            Regenerate codes
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="row g-2">
          {codes.map((code) => (
            <div className="col-12 col-sm-6" key={code.id}>
              <div className="d-flex align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 8 }}>
                <span className="wm-num" style={{ fontSize: "0.8125rem", letterSpacing: "0.04em", textDecoration: code.used ? "line-through" : "none", opacity: code.used ? 0.55 : 1 }}>
                  {code.code}
                </span>
                {code.used ? <span className="wm-chip wm-chip--neutral ms-auto">used</span> : null}
              </div>
            </div>
          ))}
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          Each code works once. Keep them somewhere offline — never in a WhatsApp message or email to yourself.
        </p>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 6 — Login alerts                                                     */
/* ------------------------------------------------------------------ */

export function LoginAlertsModal({
  open,
  onClose,
  alerts,
}: {
  open: boolean;
  onClose: () => void;
  alerts: LoginAlert[];
}) {
  const toast = useToast();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Login alerts"
      subtitle="Every sign-in attempt, blocked or successful."
      eyebrow="Security"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--sos wm-btn--sm"
            onClick={() => {
              toast.push("Alert sent to support; untrusted devices flagged (SIMULATED).", "warn");
              onClose();
            }}
          >
            Report unrecognised activity
          </button>
        </>
      }
    >
      <div className="table-responsive">
        <table className="wm-table">
          <thead>
            <tr>
              <th scope="col">Time (EAT)</th>
              <th scope="col">Device</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => (
              <tr key={alert.id}>
                <td data-label="Time (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>
                  {alert.at}
                </td>
                <td data-label="Device" style={{ fontSize: "0.8125rem" }}>
                  {alert.device}
                </td>
                <td data-label="Result">
                  <span className="wm-chip wm-chip--dot" style={chipStyle(alert.result === "success" ? "--brand-secondary" : "--brand-danger")}>
                    {alert.result}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 7 — Profile preferences                                              */
/* ------------------------------------------------------------------ */

const profileSchema = z.object({
  preferredName: z.string().min(2, "Preferred name is required"),
  language: z.string().min(2, "Choose a language"),
  timezone: z.string().min(2, "Choose a timezone"),
  defaultDashboard: z.string().min(2, "Choose a default dashboard"),
});

type ProfileValues = z.infer<typeof profileSchema>;

export function ProfilePrefsModal({
  open,
  onClose,
  defaults,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  defaults: { preferredName: string; language: string; timezone: string; defaultDashboard: string };
  onSaved: (values: ProfileValues) => void;
}) {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), mode: "onTouched", defaultValues: defaults });

  useEffect(() => {
    if (open) reset(defaults);
  }, [open, defaults, reset]);

  const submit = handleSubmit((values) => {
    onSaved(values);
    toast.push("Profile preferences saved.", "success");
    onClose();
  });

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Profile preferences"
      subtitle="How WORKMO addresses you and which dashboard opens first."
      eyebrow="Preferences"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="wm-profile-form" className="wm-btn wm-btn--primary wm-btn--sm">
            Save preferences
          </button>
        </>
      }
    >
      <form id="wm-profile-form" onSubmit={submit} noValidate className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="pref-name">
            Preferred name
          </label>
          <input id="pref-name" className="form-control mt-1" {...register("preferredName")} />
          {errors.preferredName ? <div className="wm-field-error">{errors.preferredName.message}</div> : null}
        </div>
        <div>
          <label className="wm-label" htmlFor="pref-language">
            Language
          </label>
          <select id="pref-language" className="form-select mt-1" {...register("language")}>
            {appearanceOptions.languages.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="pref-timezone">
            Timezone
          </label>
          <select id="pref-timezone" className="form-select mt-1" {...register("timezone")}>
            {appearanceOptions.timezones.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>
            All dates and deadlines in WORKMO are shown in East Africa Time.
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="pref-dashboard">
            Default dashboard
          </label>
          <select id="pref-dashboard" className="form-select mt-1" {...register("defaultDashboard")}>
            {appearanceOptions.dashboards.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
      </form>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 8 — Appearance                                                       */
/* ------------------------------------------------------------------ */

export function AppearanceModal({
  open,
  onClose,
  theme,
  density,
  motion,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  theme: string;
  density: string;
  motion: string;
  onSaved: (values: { theme: string; density: string; motion: string }) => void;
}) {
  const toast = useToast();
  const [draftTheme, setDraftTheme] = useState(theme);
  const [draftDensity, setDraftDensity] = useState(density);
  const [draftMotion, setDraftMotion] = useState(motion);

  useEffect(() => {
    if (open) {
      setDraftTheme(theme);
      setDraftDensity(density);
      setDraftMotion(motion);
    }
  }, [open, theme, density, motion]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Appearance"
      subtitle="Theme, density and motion. Light mode is the default."
      eyebrow="Display"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onSaved({ theme: draftTheme, density: draftDensity, motion: draftMotion });
              toast.push(`Appearance saved: ${draftTheme}, ${draftDensity} density.`, "success");
              onClose();
            }}
          >
            Save appearance
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Theme</span>
          <div className="d-flex gap-2 mt-1">
            {appearanceOptions.themes.map((option) => (
              <button
                key={option.key}
                type="button"
                className={`wm-btn wm-btn--sm ${draftTheme === option.key ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setDraftTheme(option.key)}
                aria-pressed={draftTheme === option.key}
              >
                <i className={`bi ${option.icon}`} aria-hidden="true" />
                {option.label}
              </button>
            ))}
          </div>
          <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>
            Dark mode is a preview in this build — the light theme stays locked on.
          </div>
        </div>
        <div>
          <span className="wm-label">Density</span>
          <div className="d-flex flex-column gap-1 mt-1">
            {appearanceOptions.densities.map((option) => (
              <button
                key={option.key}
                type="button"
                className={`wm-btn wm-btn--sm justify-content-start ${draftDensity === option.key ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setDraftDensity(option.key)}
                aria-pressed={draftDensity === option.key}
              >
                {option.label} — {option.detail}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label">Motion</span>
          <div className="d-flex flex-column gap-1 mt-1">
            {appearanceOptions.motion.map((option) => (
              <button
                key={option.key}
                type="button"
                className={`wm-btn wm-btn--sm justify-content-start ${draftMotion === option.key ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setDraftMotion(option.key)}
                aria-pressed={draftMotion === option.key}
              >
                {option.label} — {option.detail}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 9 — Data export                                                      */
/* ------------------------------------------------------------------ */

export function DataExportModal({ open, onClose, onExported }: { open: boolean; onClose: () => void; onExported: (ref: string) => void }) {
  const toast = useToast();
  const [scope, setScope] = useState<string[]>(["Profile", "Applications", "Documents"]);
  const [format, setFormat] = useState("ZIP archive");
  const [busy, setBusy] = useState(false);
  const options = ["Profile", "Applications", "Documents", "Finance & ledger", "Communications", "SOS incidents", "Consent log"];

  useEffect(() => {
    if (open) setScope(["Profile", "Applications", "Documents"]);
  }, [open]);

  const toggle = (value: string) => setScope((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Export my data"
      subtitle="A copy of everything WORKMO holds about you."
      eyebrow="Privacy · DPA 2019"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="wm-export-form"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={scope.length === 0 || busy}
            onClick={async (event) => {
              event.preventDefault();
              setBusy(true);
              try {
                const response = await fetch("/api/settings/export", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ scope }),
                });
                const payload = (await response.json()) as { ok: boolean; ref?: string };
                const ref = payload.ref ?? `WM-DSR-${new Date().getFullYear()}-000`;
                onExported(ref);
                toast.push(`SIMULATED export ${ref} (${format}). No file was created.`, "warn");
                onClose();
              } catch {
                toast.push("Export service unavailable. Try again.", "warn");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Preparing…" : "Request export"}
          </button>
        </>
      }
    >
      <form id="wm-export-form" className="d-flex flex-column gap-3" onSubmit={(event) => event.preventDefault()}>
        <div>
          <span className="wm-label">Include</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${scope.includes(option) ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => toggle(option)}
                aria-pressed={scope.includes(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="export-format">
            Format
          </label>
          <select id="export-format" className="form-select mt-1" value={format} onChange={(event) => setFormat(event.target.value)}>
            <option>ZIP archive</option>
            <option>PDF bundle</option>
            <option>JSON</option>
          </select>
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          Exports are prepared within 24 hours. Your data is encrypted and only you can open the archive.
        </p>
        <span className="wm-sim-badge">SIMULATED EXPORT</span>
      </form>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 10 — Consent                                                         */
/* ------------------------------------------------------------------ */

export function ConsentModal({
  open,
  onClose,
  onToggle,
}: {
  open: boolean;
  onClose: () => void;
  onToggle: (id: string, status: "granted" | "withdrawn") => void;
}) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Consent log"
      subtitle="Every purpose, the legal basis and when you granted it."
      eyebrow="Privacy"
      size="lg"
      footer={
        <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>
          Done
        </button>
      }
    >
      <div className="table-responsive">
        <table className="wm-table">
          <thead>
            <tr>
              <th scope="col">Purpose</th>
              <th scope="col">Basis</th>
              <th scope="col">Granted</th>
              <th scope="col">Status</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {consentLog.map((record) => (
              <tr key={record.id}>
                <td data-label="Purpose">
                  <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{record.purpose}</div>
                  <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                    {record.scope}
                  </div>
                </td>
                <td data-label="Basis" style={{ fontSize: "0.75rem" }}>
                  {record.basis}
                </td>
                <td data-label="Granted" className="wm-num" style={{ fontSize: "0.75rem" }}>
                  {record.granted}
                </td>
                <td data-label="Status">
                  <span
                    className="wm-chip wm-chip--dot"
                    style={chipStyle(record.status === "granted" ? "--brand-secondary" : record.status === "withdrawn" ? "--brand-warning" : "--app-saved")}
                  >
                    {record.status}
                  </span>
                </td>
                <td data-label="Actions">
                  <div className="d-flex justify-content-end">
                    <button
                      type="button"
                      className="wm-btn wm-btn--outline wm-btn--sm"
                      onClick={() => onToggle(record.id, record.status === "granted" ? "withdrawn" : "granted")}
                    >
                      {record.status === "granted" ? "Withdraw" : "Grant"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 11 — Privacy / DPA facts                                             */
/* ------------------------------------------------------------------ */

export function PrivacyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="How we handle your data"
      subtitle="Kenya Data Protection Act 2019 · ODPC registered"
      eyebrow="Privacy"
      size="md"
      footer={
        <Link href="/policies" className="wm-btn wm-btn--primary wm-btn--sm">
          Read full policies
        </Link>
      }
    >
      <div className="d-flex flex-column gap-3">
        {privacyFacts.map((fact) => (
          <div key={fact.label} className="d-flex flex-wrap align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <span className="wm-label" style={{ minWidth: 120 }}>
              {fact.label}
            </span>
            <span className="flex-grow-1" style={{ fontSize: "0.8125rem" }}>
              {fact.value}
            </span>
          </div>
        ))}
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          You can request access, correction, export or deletion at any time. Deletion is limited where we must keep finance and SOS
          records for 7 years.
        </p>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 12 — Integrations                                                    */
/* ------------------------------------------------------------------ */

export function IntegrationsModal({
  open,
  onClose,
  onConnect,
}: {
  open: boolean;
  onClose: () => void;
  onConnect: (integration: Integration) => void;
}) {
  const toast = useToast();
  const [filter, setFilter] = useState("All");

  const categories = ["All", ...Array.from(new Set(integrations.map((integration) => integration.category)))];
  const visible = integrations.filter((integration) => filter === "All" || integration.category === filter);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Linked integrations"
      subtitle="Payments, banking, messaging and documents."
      eyebrow="Integrations"
      size="lg"
      footer={
        <>
          <button
            type="button"
            className="wm-btn wm-btn--ghost wm-btn--sm"
            onClick={() => toast.push("Integration health re-checked. All states unchanged (SIMULATED).", "info")}
          >
            Re-check health
          </button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>
            Done
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={`wm-btn wm-btn--sm ${filter === category ? "wm-btn--primary" : "wm-btn--outline"}`}
              onClick={() => setFilter(category)}
              aria-pressed={filter === category}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="d-flex flex-column gap-2">
          {visible.map((integration) => (
            <div key={integration.id} className="d-flex flex-wrap align-items-center gap-2 p-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 12 }}>
              <i className={`bi ${integration.icon}`} aria-hidden="true" style={{ color: "var(--brand-primary)", fontSize: "1.125rem" }} />
              <div className="flex-grow-1" style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>
                  {integration.name}
                  {integration.primary ? <span className="wm-chip ms-2" style={chipStyle("--brand-secondary")}>default</span> : null}
                </div>
                <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                  {integration.detail}
                </div>
                <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>
                  Last sync {integration.lastSync}
                </div>
              </div>
              <span
                className="wm-chip wm-chip--dot"
                style={chipStyle(
                  integration.status === "connected"
                    ? "--brand-secondary"
                    : integration.status === "pending"
                      ? "--brand-warning"
                      : integration.status === "simulated"
                        ? "--brand-info"
                        : "--app-saved",
                )}
              >
                {integration.status}
              </span>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onConnect(integration)}>
                {integration.status === "connected" ? "Manage" : "Connect"}
              </button>
            </div>
          ))}
        </div>
        <span className="wm-sim-badge">SIMULATED CONNECTIONS · NO REAL CREDENTIALS STORED</span>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 13 — Integration connect                                             */
/* ------------------------------------------------------------------ */

export function IntegrationConnectModal({
  integration,
  open,
  onClose,
}: {
  integration: Integration | null;
  open: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const [identifier, setIdentifier] = useState("");
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (open) {
      setStep(1);
      setIdentifier("");
    }
  }, [open]);

  if (!integration) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`${integration.status === "connected" ? "Manage" : "Connect"} ${integration.name}`}
      subtitle={integration.detail}
      eyebrow={integration.category}
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          {step === 1 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(2)}>
              Continue
            </button>
          ) : (
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              onClick={() => {
                toast.push(`${integration.name} ${integration.status === "connected" ? "updated" : "linked"} — SIMULATED, no credentials sent.`, "warn");
                onClose();
              }}
            >
              {integration.status === "connected" ? "Save changes" : "Link account"}
            </button>
          )}
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip" style={chipStyle("--brand-info")}>
            {integration.status}
          </span>
          <span className="wm-chip wm-chip--neutral">{integration.category}</span>
        </div>
        {step === 1 ? (
          <div>
            <label className="wm-label" htmlFor="integration-id">
              {integration.category === "Payments" ? "M-Pesa / Airtel number" : integration.category === "Banking" ? "Account number" : "Account identifier"}
            </label>
            <input
              id="integration-id"
              className="form-control mt-1"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="+254 712 345 678"
            />
            <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.75rem" }}>
              We only store a token, never your bank or M-Pesa password.
            </p>
          </div>
        ) : (
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label mb-1">What happens next</div>
            <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              <li>A verification request is sent (SIMULATED).</li>
              <li>Status moves to pending until confirmation.</li>
              <li>You can disconnect at any time without affecting repayments.</li>
            </ul>
          </div>
        )}
        <span className="wm-sim-badge">SIMULATED INTEGRATION</span>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 14 — Notification preferences                                        */
/* ------------------------------------------------------------------ */

export function NotificationsModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (values: { quietHours: boolean; digest: string; bellSound: boolean }) => void;
}) {
  const toast = useToast();
  const [bellSound, setBellSound] = useState(true);
  const [desktop, setDesktop] = useState(false);
  const [quiet, setQuiet] = useState(true);
  const [from, setFrom] = useState("21:00");
  const [to, setTo] = useState("06:00");
  const [digest, setDigest] = useState("Weekly digest");

  useEffect(() => {
    if (open) {
      setBellSound(true);
      setDesktop(false);
      setQuiet(true);
      setFrom("21:00");
      setTo("06:00");
      setDigest("Weekly digest");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Notification preferences"
      subtitle="Bell behaviour, quiet hours and digests — all in EAT."
      eyebrow="Notifications"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onSaved({ quietHours: quiet, digest, bellSound });
              toast.push("Notification preferences saved.", "success");
              onClose();
            }}
          >
            Save notifications
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.875rem" }}>
          <input type="checkbox" checked={bellSound} onChange={(event) => setBellSound(event.target.checked)} />
          Play a sound for in-app notifications
        </label>
        <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.875rem" }}>
          <input type="checkbox" checked={desktop} onChange={(event) => setDesktop(event.target.checked)} />
          Enable desktop notifications (browser permission required)
        </label>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.875rem" }}>
            <input type="checkbox" checked={quiet} onChange={(event) => setQuiet(event.target.checked)} />
            Quiet hours
          </label>
          <div className="row g-2 mt-1">
            <div className="col-6">
              <label className="wm-label" htmlFor="quiet-from">
                From
              </label>
              <input id="quiet-from" type="time" className="form-control mt-1" value={from} onChange={(event) => setFrom(event.target.value)} />
            </div>
            <div className="col-6">
              <label className="wm-label" htmlFor="quiet-to">
                To
              </label>
              <input id="quiet-to" type="time" className="form-control mt-1" value={to} onChange={(event) => setTo(event.target.value)} />
            </div>
          </div>
          <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>
            SOS alerts always break through quiet hours.
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="digest-select">
            Digest
          </label>
          <select id="digest-select" className="form-select mt-1" value={digest} onChange={(event) => setDigest(event.target.value)}>
            {appearanceOptions.digests.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 15 — Danger zone wizard (4 steps)                                    */
/* ------------------------------------------------------------------ */

export function DangerWizard({
  open,
  onClose,
  action,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  action: { id: string; title: string; detail: string };
  onSubmitted: (ref: string) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [reason, setReason] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [ack, setAck] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ref: string; status: string; coolingOffDays: number } | null>(null);

  const kind = action.id === "dg-02" ? "close" : action.id === "dg-04" ? "marketing-withdrawal" : "freeze";
  const needsTyped = kind === "close";

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setOtp("");
    setReason("");
    setConfirmation("");
    setAck(false);
    setResult(null);
  }, [open]);

  const submit = async () => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/settings/danger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: kind, reason, confirmation, otp }),
      });
      const payload = (await response.json()) as { ok: boolean; ref?: string; status?: string; coolingOffDays?: number; error?: string };
      if (payload.ok && payload.ref) {
        setResult({ ref: payload.ref, status: payload.status ?? "pending-admin", coolingOffDays: payload.coolingOffDays ?? 0 });
        onSubmitted(payload.ref);
        toast.push(`${payload.ref} submitted — SIMULATED request, nothing was changed.`, "warn");
        setStep(5);
      } else {
        toast.push(payload.error ?? "Request could not be submitted.", "warn");
      }
    } catch {
      toast.push("Service unavailable. Contact support to continue.", "warn");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={action.title}
      subtitle={result ? `Reference ${result.ref}` : action.detail}
      eyebrow="Danger zone"
      size="md"
      footer={
        result ? (
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>
            Done
          </button>
        ) : (
          <>
            {step > 1 ? (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>
                Back
              </button>
            ) : null}
            {step < 4 ? (
              <button
                type="button"
                className="wm-btn wm-btn--primary wm-btn--sm"
                disabled={step === 2 && otp.replace(/\D/g, "").length !== 6}
                onClick={() => setStep(step + 1)}
              >
                Continue
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="wm-btn wm-btn--sos wm-btn--sm"
                disabled={!ack || reason.trim().length < 15 || (needsTyped && confirmation.trim().toUpperCase() !== "CLOSE MY ACCOUNT") || submitting}
                onClick={submit}
              >
                {submitting ? "Submitting…" : "Submit request"}
              </button>
            )}
          </>
        )
      }
    >
      {result ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(220,38,38,0.07)", borderColor: "rgba(220,38,38,0.3)" }}>
            <div className="wm-label">Request</div>
            <div className="wm-num" style={{ fontSize: "1.125rem", fontWeight: 700 }}>
              {result.ref}
            </div>
            <div style={{ fontSize: "0.8125rem" }}>
              Status <strong>{result.status.replace("-", " ")}</strong>
              {result.coolingOffDays > 0 ? ` · ${result.coolingOffDays}-day cooling-off` : ""}
            </div>
          </div>
          <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            <li>An admin reviews every request. You get an SMS and in-app update.</li>
            <li>You can reverse a freeze at any time before it is processed.</li>
            <li>
              <span className="wm-sim-badge">SIMULATED</span> Nothing changed in this build.
            </li>
          </ul>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex flex-wrap gap-2">
            {["Review", "Verify OTP", "Reason", "Confirm"].map((label, index) => (
              <span key={label} className={`wm-chip ${step > index ? "wm-chip--solid" : "wm-chip--neutral"}`} style={step > index ? chipStyle("--brand-sos") : undefined}>
                {step > index ? "✓ " : `${index + 1}. `}
                {label}
              </span>
            ))}
          </div>
          {step === 1 ? (
            <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
              <div className="wm-label mb-1">What this does</div>
              <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                {action.detail}
              </p>
            </div>
          ) : null}
          {step === 2 ? (
            <div>
              <label className="wm-label" htmlFor="danger-otp">
                6-digit OTP sent to +254 7•• ••• •78 (SIMULATED)
              </label>
              <input
                id="danger-otp"
                className="form-control mt-1 wm-num"
                style={{ fontSize: "1.25rem", letterSpacing: "0.4em" }}
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                maxLength={6}
                placeholder="000000"
              />
              <button
                type="button"
                className="wm-btn wm-btn--ghost wm-btn--sm mt-2 px-0"
                onClick={() => toast.push("SIMULATED OTP resend — use any 6 digits.", "info")}
              >
                Resend code
              </button>
            </div>
          ) : null}
          {step === 3 ? (
            <div>
              <label className="wm-label" htmlFor="danger-reason">
                Why are you doing this? (min 15 characters)
              </label>
              <textarea id="danger-reason" className="form-control mt-1" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
              <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>
                {reason.trim().length}/15 characters
              </div>
            </div>
          ) : null}
          {step === 4 ? (
            <div className="d-flex flex-column gap-3">
              {needsTyped ? (
                <div>
                  <label className="wm-label" htmlFor="danger-confirm">
                    Type CLOSE MY ACCOUNT to confirm
                  </label>
                  <input id="danger-confirm" className="form-control mt-1" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
                </div>
              ) : null}
              <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
                <input type="checkbox" className="mt-1" checked={ack} onChange={(event) => setAck(event.target.checked)} />
                I understand an admin must approve this, and I have read what it does.
              </label>
              <span className="wm-sim-badge">SIMULATED REQUEST · NOTHING CHANGES</span>
            </div>
          ) : null}
        </div>
      )}
    </Overlay>
  );
}

