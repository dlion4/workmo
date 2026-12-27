"use client";

/* A-2 Sign In — redesigned: five ways in, one card.
   ① Password (phone/email + password) ② PIN + OTP (SMS code + 4-digit PIN)
   ③ Instant code (passwordless OTP) ④ Passkey (biometric, WebAuthn-aware,
   simulated ceremony) ⑤ Social (Google / Microsoft / Apple simulated OAuth
   account chooser). Phase 1 is fully local — nothing leaves this browser. */

import { useEffect, useState } from "react";
import { demoAccount } from "@/lib/demo";
import { useRouter } from "@/compat/navigation";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "@/components/ui/wm-link";
import { OTPInput } from "@/components/ui/otp-input";
import { useSignIn, useSendOtp, useVerifyOtp } from "@/services/hooks";
import { useToast } from "@/components/providers";
import { writeSession } from "@/lib/storage";
import { PHONE_PATTERN } from "@/data/counties";
import { DEMO_PASSWORD, MEMBERS, type Member } from "@/data/members";
import { DASHBOARDS, roleHome } from "@/data/onboarding";
import { maskPhone } from "@/data/format";

type Method = "password" | "pin-otp" | "code" | "passkey" | "social";

const passwordSchema = z.object({
  identifier: z
    .string()
    .min(3, "Enter your phone or email")
    .refine(
      (v) => v.includes("@") || PHONE_PATTERN.test(v.replace(/[\s-]/g, "")),
      "Enter a Kenyan number (07… or +254…) or an email",
    ),
  password: z.string().min(1, "Enter your password"),
});
type PasswordValues = z.infer<typeof passwordSchema>;

const METHODS: { id: Method; label: string; icon: string; hint: string }[] = [
  {
    id: "password",
    label: "Password",
    icon: "bi-shield-lock",
    hint: "Phone/email + password",
  },
  {
    id: "pin-otp",
    label: "PIN + OTP",
    icon: "bi-phone",
    hint: "SMS code + wallet PIN",
  },
  {
    id: "code",
    label: "Instant code",
    icon: "bi-lightning-charge",
    hint: "Passwordless OTP",
  },
  {
    id: "passkey",
    label: "Passkey",
    icon: "bi-fingerprint",
    hint: "Face / fingerprint",
  },
  {
    id: "social",
    label: "Social",
    icon: "bi-globe2",
    hint: "Google · Microsoft · Apple",
  },
];

const OTP_DEMO_CODE = "123456";
const PIN_DEMO = "2580";
const WEAK_PINS = [
  "0123",
  "1234",
  "2345",
  "3456",
  "4567",
  "5678",
  "6789",
  "9876",
  "8765",
  "7654",
  "6543",
  "5432",
  "4321",
  "3210",
];

function normalizePhone(raw: string): string {
  const v = raw.replace(/[\s-]/g, "");
  if (/^0[17]\d{8}$/.test(v)) return `+254${v.slice(1)}`;
  if (/^254[17]\d{8}$/.test(v)) return `+${v}`;
  return v.startsWith("+") ? v : `+${v}`;
}

const isPhone = (v: string) => PHONE_PATTERN.test(v.replace(/[\s-]/g, ""));
const findMember = (identifier: string): Member | undefined =>
  MEMBERS.find(
    (m) =>
      m.email.toLowerCase() === identifier.trim().toLowerCase() ||
      m.phone === normalizePhone(identifier),
  );

export function SigninForm() {
  const router = useRouter();
  const toast = useToast();

  const [method, setMethod] = useState<Method>("password");
  const [remember, setRemember] = useState(true);
  const pwForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    mode: "onTouched",
    defaultValues: { identifier: "", password: "" },
  });

  /* ?demo=worker|recruiter|staff pre-fills the password form (never auto-submits) */
  useEffect(() => {
    const key = new URLSearchParams(window.location.search).get("demo");
    if (key !== "worker" && key !== "recruiter" && key !== "staff") return;
    const m = demoAccount(key);
    setMethod("password");
    pwForm.setValue("identifier", m.phone, { shouldValidate: true });
    pwForm.setValue("password", DEMO_PASSWORD, { shouldValidate: true });
    toast.push({
      variant: "sim",
      title: `Demo details filled — ${m.name}`,
      body: "Press Sign in to continue. Nothing leaves this browser.",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finishSignIn = (m: Member, headline: string, detail: string) => {
    writeSession(
      {
        memberId: m.id,
        name: m.name,
        phone: m.phone,
        role: m.role,
        twoFactor: m.twoFactor,
      },
      remember,
    );
    const dest = roleHome(m.role);
    toast.push({
      variant: "sim",
      title: headline,
      body: `${m.name} · ${m.id} · ${detail}`,
    });
    router.push(
      m.twoFactor
        ? `/auth/verify-otp?to=${encodeURIComponent(m.phone)}&next=${encodeURIComponent("/auth/2fa")}&then=${encodeURIComponent(dest)}`
        : dest,
    );
  };

  return (
    <div className="wm-card wm-signin d-flex flex-column gap-4">
      {/* ── Method switcher ─────────────────────────────────────────────── */}
      <div
        className="wm-auth-methods"
        role="tablist"
        aria-label="Sign-in method"
      >
        {METHODS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={method === m.id}
            className={`wm-auth-method${method === m.id ? " is-active" : ""}`}
            onClick={() => setMethod(m.id)}
          >
            <i className={`bi ${m.icon}`} aria-hidden="true" />
            <span>{m.label}</span>
          </button>
        ))}
      </div>
      <p className="wm-auth-methods__hint text-secondary mb-0">
        {METHODS.find((m) => m.id === method)!.hint}
        {method === "pin-otp" ? (
          <>
            {" "}
            — demo PIN <span className="wm-num fw-semibold">{PIN_DEMO}</span>
          </>
        ) : null}
        {method === "code" || method === "pin-otp" ? (
          <>
            {" "}
            — demo code{" "}
            <span className="wm-num fw-semibold">{OTP_DEMO_CODE}</span>
          </>
        ) : null}
      </p>

      {method === "password" && (
        <PasswordMethod
          form={pwForm}
          onFinish={finishSignIn}
          remember={remember}
          onRemember={setRemember}
        />
      )}
      {method === "pin-otp" && <PinOtpMethod onFinish={finishSignIn} />}
      {method === "code" && <CodeMethod onFinish={finishSignIn} />}
      {method === "passkey" && <PasskeyMethod onFinish={finishSignIn} />}
      {method === "social" && <SocialMethod onFinish={finishSignIn} />}

      {/* S4 dashboard reminder */}
      <div className="wm-signin__land">
        <span className="wm-label">You&apos;ll land on your dashboard</span>
        <div className="d-flex flex-wrap gap-1 mt-2">
          {DASHBOARDS.map((d) => (
            <span key={d.id} className="wm-chip">
              <i className={`bi ${d.icon}`} aria-hidden="true" /> {d.title}
            </span>
          ))}
        </div>
        <p
          className="text-secondary mb-0 mt-2"
          style={{ fontSize: "var(--fs-sm)" }}
        >
          Jobs &amp; Services for workers, Recruiter for recruiters, Admin for
          WORKMO staff. Accounts with 2FA confirm a code first.
        </p>
      </div>

      {/* Phase-1 demo accounts */}
      <section className="wm-demo" aria-labelledby="demo-heading">
        <h2 id="demo-heading" className="wm-label mb-2">
          Phase-1 demo accounts
        </h2>
        <div className="row row-cols-1 row-cols-sm-3 g-2">
          {MEMBERS.map((m) => (
            <div className="col" key={m.id}>
              <button
                type="button"
                className="wm-demo__btn"
                onClick={() => {
                  setMethod("password");
                  pwForm.setValue("identifier", m.phone, {
                    shouldValidate: true,
                  });
                  pwForm.setValue("password", DEMO_PASSWORD, {
                    shouldValidate: true,
                  });
                  toast.push({
                    variant: "sim",
                    title: `Demo account filled — ${m.name}`,
                    body: "Press Sign in. Demo accounts only; nothing leaves this browser.",
                  });
                }}
              >
                <span className="fw-semibold">{m.name}</span>
                <span
                  className="text-secondary"
                  style={{ fontSize: "var(--fs-label)" }}
                >
                  {m.role === "staff"
                    ? m.staffRole
                    : m.role === "recruiter"
                      ? "Recruiter"
                      : "Worker"}
                  {m.twoFactor ? " · 2FA" : ""} · {m.county}
                </span>
              </button>
            </div>
          ))}
        </div>
        <p
          className="text-secondary mb-0 mt-2"
          style={{ fontSize: "var(--fs-label)" }}
        >
          Password for all demo accounts:{" "}
          <span className="wm-num fw-semibold">{DEMO_PASSWORD}</span>
        </p>
      </section>

      <p className="mb-0 text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
        New to WORKMO?{" "}
        <Link
          href="/auth/signup"
          className="fw-semibold"
          style={{ color: "var(--brand-primary)" }}
        >
          Create a free account{" "}
          <i className="bi bi-arrow-right" aria-hidden="true" />
        </Link>
      </p>
    </div>
  );
}

/* ── Method panels ──────────────────────────────────────────────────────
 Defined at module level on purpose: declaring components inside
 SigninForm gave them a new identity on every render, so React unmounted
 and remounted the active panel — killing in-flight mutations and making
 sign-in appear to do nothing. */

/* ── ① Password ─────────────────────────────────────────────────────── */

function PasswordMethod({
  form,
  onFinish,
  remember,
  onRemember,
}: {
  form: UseFormReturn<PasswordValues>;
  onFinish: (m: Member, headline: string, detail: string) => void;
  remember: boolean;
  onRemember: (v: boolean) => void;
}) {
  const signIn = useSignIn();
  const [show, setShow] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = form;

  const onSubmit = handleSubmit(
    (v) => {
      signIn.mutate(
        { identifier: v.identifier, password: v.password },
        {
          onSuccess: (r) => {
            if (!r.ok && r.reason === "not-found") {
              setError("identifier", {
                message:
                  "No WORKMO account with that number or email. Create one — it's free.",
              });
              return;
            }
            if (!r.ok) {
              setError("password", {
                message: "That password doesn't match this account.",
              });
              return;
            }
            onFinish(
              r.member!,
              `Signed in — SIMULATED (${r.ref})`,
              "Password method · Phase 1 keeps this session in your browser only.",
            );
          },
        },
      );
    },
  );

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      noValidate
      className="d-flex flex-column gap-3"
      aria-label="Sign in with password"
    >
      <div>
        <label htmlFor="si-id" className="form-label fw-semibold">
          Phone or email
        </label>
        <input
          id="si-id"
          className={`form-control form-control-lg wm-num${errors.identifier ? " is-invalid" : ""}`}
          placeholder="0712 345 678 or you@example.co.ke"
          autoComplete="username"
          inputMode="email"
          {...register("identifier")}
        />
        {errors.identifier ? (
          <div className="invalid-feedback">{errors.identifier.message}</div>
        ) : null}
      </div>

      <div>
        <div className="d-flex justify-content-between align-items-end">
          <label htmlFor="si-pass" className="form-label fw-semibold">
            Password
          </label>
          <Link href="/auth/forgot-password" className="wm-signin__forgot">
            Forgot? Reset it{" "}
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
        <div className="input-group input-group-lg">
          <input
            id="si-pass"
            type={show ? "text" : "password"}
            className={`form-control${errors.password ? " is-invalid" : ""}`}
            placeholder="Your password"
            autoComplete="current-password"
            {...register("password")}
          />
          <button
            type="button"
            className="btn btn-outline-secondary"
            aria-pressed={show}
            aria-controls="si-pass"
            onClick={() => setShow((v) => !v)}
          >
            <i
              className={`bi ${show ? "bi-eye-slash" : "bi-eye"}`}
              aria-hidden="true"
            />
            <span className="visually-hidden">
              {show ? "Hide password" : "Show password"}
            </span>
          </button>
          {errors.password ? (
            <div className="invalid-feedback d-block">
              {errors.password.message}
            </div>
          ) : null}
        </div>
      </div>

      {/* S3 remember device */}
      <label className="wm-toggle">
        <input
          type="checkbox"
          className="form-check-input"
          checked={remember}
          onChange={(e) => onRemember(e.target.checked)}
        />
        <span>
          <span className="fw-semibold">Remember this device</span>
          <span
            className="d-block text-secondary"
            style={{ fontSize: "var(--fs-label)" }}
          >
            Applies to every method. Off = the session ends when you close this
            browser tab.
          </span>
        </span>
      </label>

      <button
        type="submit"
        className="wm-btn wm-btn--primary wm-btn--lg w-100"
        disabled={signIn.isPending}
      >
        {signIn.isPending ? (
          <>
            <span
              className="spinner-border spinner-border-sm"
              aria-hidden="true"
            />{" "}
            Signing you in…
          </>
        ) : (
          <>
            Sign in <i className="bi bi-arrow-right" aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}

/* ── ② PIN + OTP ────────────────────────────────────────────────────── */

function PinOtpMethod({
  onFinish,
}: {
  onFinish: (m: Member, headline: string, detail: string) => void;
}) {
  const toast = useToast();
  const send = useSendOtp();
  const verify = useVerifyOtp();
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = window.setInterval(
      () => setSeconds((s) => Math.max(0, s - 1)),
      1000,
    );
    return () => window.clearInterval(t);
  }, [seconds]);

  const member = isPhone(phone) ? findMember(phone) : undefined;

  const sendCode = () => {
    if (!isPhone(phone)) {
      setError(
        "Enter your Kenyan number (07… or +254…) — the code goes out by SMS.",
      );
      return;
    }
    if (!member) {
      setError("No WORKMO account with that number. Create one — it's free.");
      return;
    }
    setError(null);
    send.mutate(normalizePhone(phone), {
      onSuccess: () => {
        setSent(true);
        setSeconds(30);
        setCode(OTP_DEMO_CODE); // phase-1 convenience, user can retype
        toast.push({
          variant: "sim",
          title: "Code sent — SIMULATED",
          body: `In production an SMS lands on ${maskPhone(member.phone)}. Demo code ${OTP_DEMO_CODE} prefilled.`,
        });
      },
    });
  };

  const verifyBoth = () => {
    if (code.length !== 6) {
      setError("Enter the 6-digit code from your SMS.");
      return;
    }
    if (pin.length !== 4) {
      setError("Enter your 4-digit wallet PIN.");
      return;
    }
    if (WEAK_PINS.includes(pin)) {
      setError(
        "That PIN is too common — use your real wallet PIN (demo: 2580).",
      );
      return;
    }
    verify.mutate(
      { phone: normalizePhone(phone), code },
      {
        onSuccess: (r) => {
          if (!r.valid) {
            setError(
              "Wrong code. In this build the only accepted demo code is 123456.",
            );
            return;
          }
          if (member)
            onFinish(
              member,
              "Signed in — SIMULATED",
              "PIN + OTP method · code verified, wallet PIN accepted locally.",
            );
        },
      },
    );
  };

  return (
    <div
      className="d-flex flex-column gap-3"
      aria-label="Sign in with PIN and OTP"
    >
      {!sent ? (
        <>
          <div>
            <label htmlFor="po-phone" className="form-label fw-semibold">
              Phone number
            </label>
            <input
              id="po-phone"
              className={`form-control form-control-lg wm-num${error ? " is-invalid" : ""}`}
              placeholder="0712 345 678"
              autoComplete="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setError(null);
              }}
            />
            {error ? (
              <div className="invalid-feedback d-block">{error}</div>
            ) : null}
          </div>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--lg w-100"
            disabled={send.isPending}
            onClick={sendCode}
          >
            {send.isPending ? (
              <>
                <span
                  className="spinner-border spinner-border-sm"
                  aria-hidden="true"
                />{" "}
                Sending code…
              </>
            ) : (
              <>
                Send SMS code <i className="bi bi-phone" aria-hidden="true" />
              </>
            )}
          </button>
        </>
      ) : (
        <>
          <p
            className="text-secondary mb-0"
            style={{ fontSize: "var(--fs-sm)" }}
          >
            Code sent to{" "}
            <strong className="wm-num">
              {maskPhone(normalizePhone(phone))}
            </strong>{" "}
            —{" "}
            <button
              type="button"
              className="btn btn-link btn-sm p-0"
              disabled={seconds > 0}
              onClick={() => {
                setSent(false);
                setError(null);
              }}
            >
              {seconds > 0 ? `change number (${seconds}s)` : "change number"}
            </button>
          </p>
          <OTPInput
            id="po-otp"
            label="6-digit SMS code"
            value={code}
            onChange={(v) => {
              setCode(v);
              setError(null);
            }}
            invalid={!!error}
            autoFocus
          />
          <div>
            <span className="form-label fw-semibold d-block">
              Wallet PIN (4 digits)
            </span>
            <OTPInput
              id="po-pin"
              length={4}
              masked
              label="4-digit wallet PIN"
              value={pin}
              onChange={(v) => {
                setPin(v);
                setError(null);
              }}
              invalid={!!error}
              autoFocus={false}
            />
          </div>
          {error ? (
            <div className="wm-auth-error">
              <i
                className="bi bi-exclamation-triangle-fill"
                aria-hidden="true"
              />{" "}
              {error}
            </div>
          ) : null}
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--lg w-100"
            disabled={verify.isPending}
            onClick={verifyBoth}
          >
            {verify.isPending ? (
              <>
                <span
                  className="spinner-border spinner-border-sm"
                  aria-hidden="true"
                />{" "}
                Verifying…
              </>
            ) : (
              <>
                Verify &amp; sign in{" "}
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </>
            )}
          </button>
          <p
            className="text-secondary mb-0"
            style={{ fontSize: "var(--fs-label)" }}
          >
            Your wallet PIN never leaves this device — it is checked locally,
            then re-checked at every money action.
          </p>
        </>
      )}
    </div>
  );
}

/* ── ③ Instant code (passwordless) ──────────────────────────────────── */

function CodeMethod({
  onFinish,
}: {
  onFinish: (m: Member, headline: string, detail: string) => void;
}) {
  const toast = useToast();
  const send = useSendOtp();
  const verify = useVerifyOtp();
  const [identifier, setIdentifier] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const target = identifier.includes("@")
    ? {
        member: MEMBERS.find(
          (m) => m.email.toLowerCase() === identifier.trim().toLowerCase(),
        ),
        channel: "email",
      }
    : isPhone(identifier)
      ? { member: findMember(identifier), channel: "SMS" }
      : { member: undefined, channel: "SMS" };

  const sendCode = () => {
    if (!identifier.includes("@") && !isPhone(identifier)) {
      setError("Enter a Kenyan number (07… or +254…) or your email.");
      return;
    }
    if (!target.member) {
      setError(
        "No WORKMO account with that number or email. Create one — it's free.",
      );
      return;
    }
    setError(null);
    send.mutate(
      target.channel === "SMS" ? normalizePhone(identifier) : identifier,
      {
        onSuccess: () => {
          setSent(true);
          setCode(OTP_DEMO_CODE);
          toast.push({
            variant: "sim",
            title: "Code sent — SIMULATED",
            body: `A 6-digit code would land in your ${target.channel}. Demo code ${OTP_DEMO_CODE} prefilled.`,
          });
        },
      },
    );
  };

  return (
    <div
      className="d-flex flex-column gap-3"
      aria-label="Sign in with an instant code"
    >
      {!sent ? (
        <>
          <p
            className="text-secondary mb-0"
            style={{ fontSize: "var(--fs-sm)" }}
          >
            No password needed — we send a one-time code to your phone or email
            and you&apos;re in.
          </p>
          <div>
            <label htmlFor="co-id" className="form-label fw-semibold">
              Phone or email
            </label>
            <input
              id="co-id"
              className={`form-control form-control-lg wm-num${error ? " is-invalid" : ""}`}
              placeholder="0712 345 678 or you@example.co.ke"
              autoComplete="username webauthn"
              inputMode="email"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                setError(null);
              }}
            />
            {error ? (
              <div className="invalid-feedback d-block">{error}</div>
            ) : null}
          </div>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--lg w-100"
            disabled={send.isPending}
            onClick={sendCode}
          >
            {send.isPending ? (
              <>
                <span
                  className="spinner-border spinner-border-sm"
                  aria-hidden="true"
                />{" "}
                Sending code…
              </>
            ) : (
              <>
                Send my code{" "}
                <i className="bi bi-lightning-charge" aria-hidden="true" />
              </>
            )}
          </button>
        </>
      ) : (
        <>
          <p
            className="text-secondary mb-0"
            style={{ fontSize: "var(--fs-sm)" }}
          >
            Sent to{" "}
            <strong className="wm-num">
              {target.channel === "SMS"
                ? maskPhone(normalizePhone(identifier))
                : identifier}
            </strong>{" "}
            {target.member ? `(${target.member.name})` : ""} —{" "}
            <button
              type="button"
              className="btn btn-link btn-sm p-0"
              onClick={() => {
                setSent(false);
                setError(null);
              }}
            >
              change
            </button>
          </p>
          <OTPInput
            id="co-otp"
            label="6-digit code"
            value={code}
            onChange={(v) => {
              setCode(v);
              setError(null);
            }}
            invalid={!!error}
            autoFocus
          />
          {error ? (
            <div className="wm-auth-error">
              <i
                className="bi bi-exclamation-triangle-fill"
                aria-hidden="true"
              />{" "}
              {error}
            </div>
          ) : null}
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--lg w-100"
            disabled={verify.isPending || code.length !== 6}
            onClick={() =>
              verify.mutate(
                {
                  phone:
                    target.channel === "SMS"
                      ? normalizePhone(identifier)
                      : identifier,
                  code,
                },
                {
                  onSuccess: (r) => {
                    if (!r.valid) {
                      setError(
                        "Wrong code. In this build the only accepted demo code is 123456.",
                      );
                      return;
                    }
                    if (target.member)
                      onFinish(
                        target.member,
                        "Signed in — SIMULATED",
                        "Instant code method · passwordless, verified locally.",
                      );
                  },
                },
              )
            }
          >
            {verify.isPending ? (
              <>
                <span
                  className="spinner-border spinner-border-sm"
                  aria-hidden="true"
                />{" "}
                Verifying…
              </>
            ) : (
              <>
                Verify &amp; sign in{" "}
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </>
            )}
          </button>
        </>
      )}
    </div>
  );
}

/* ── ④ Passkey ──────────────────────────────────────────────────────── */

function PasskeyMethod({
  onFinish,
}: {
  onFinish: (m: Member, headline: string, detail: string) => void;
}) {
  const [platformAuth, setPlatformAuth] = useState<boolean | null>(null);
  const [stage, setStage] = useState<"idle" | "ceremony">("idle");
  const [picked, setPicked] = useState<string>(MEMBERS[0]!.id);

  useEffect(() => {
    const available = (
      window as unknown as {
        PublicKeyCredential?: {
          isUserVerifyingPlatformAuthenticatorAvailable?: () => Promise<boolean>;
        };
      }
    ).PublicKeyCredential;
    if (available?.isUserVerifyingPlatformAuthenticatorAvailable) {
      available
        .isUserVerifyingPlatformAuthenticatorAvailable()
        .then(setPlatformAuth)
        .catch(() => setPlatformAuth(false));
    } else {
      setPlatformAuth(false);
    }
  }, []);

  const run = () => {
    const m = MEMBERS.find((x) => x.id === picked) ?? MEMBERS[0]!;
    setStage("ceremony");
    window.setTimeout(() => {
      setStage("idle");
      onFinish(
        m,
        "Signed in — SIMULATED",
        `Passkey method · ${m.name} verified with this device's biometrics.`,
      );
    }, 1500);
  };

  return (
    <div
      className="wm-auth-passkey d-flex flex-column gap-3"
      aria-label="Sign in with a passkey"
    >
      <div className="wm-auth-passkey__badge">
        <i
          className={`bi ${platformAuth ? "bi-shield-check text-success" : "bi-shield-exclamation text-warning"}`}
          aria-hidden="true"
        />
        {platformAuth === null
          ? "Checking this device…"
          : platformAuth
            ? "This device supports passkeys — Face ID / fingerprint / Windows Hello ready."
            : "No platform authenticator detected — you can still simulate the ceremony below."}
      </div>

      <div className="wm-auth-passkey__panel">
        <span
          className={`wm-auth-passkey__fp${stage === "ceremony" ? " is-scanning" : ""}`}
          aria-hidden="true"
        >
          <i className="bi bi-fingerprint" />
        </span>
        {stage === "ceremony" ? (
          <p className="mb-0 fw-semibold">
            <span
              className="spinner-border spinner-border-sm me-2"
              aria-hidden="true"
            />
            Touch your sensor… verifying with this device
          </p>
        ) : (
          <p
            className="mb-0 text-secondary"
            style={{ fontSize: "var(--fs-sm)" }}
          >
            Your passkey lives in this device&apos;s secure enclave — nothing to
            type, nothing to phish. In production WORKMO registers it during
            onboarding via WebAuthn.
          </p>
        )}
      </div>

      <div>
        <span className="form-label fw-semibold d-block">
          Whose passkey? (phase-1 demo)
        </span>
        <div className="d-flex flex-wrap gap-2">
          {MEMBERS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`wm-auth-who${picked === m.id ? " is-active" : ""}`}
              onClick={() => setPicked(m.id)}
            >
              {m.name.split(" ")[0]} ·{" "}
              {m.role === "staff"
                ? "Admin"
                : m.role === "recruiter"
                  ? "Recruiter"
                  : "Worker"}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="wm-btn wm-btn--primary wm-btn--lg w-100"
        onClick={run}
        disabled={stage === "ceremony"}
      >
        <i className="bi bi-fingerprint" aria-hidden="true" /> Sign in with
        passkey
      </button>
      <p
        className="text-secondary mb-0"
        style={{ fontSize: "var(--fs-label)" }}
      >
        SIMULATED — the ceremony runs locally; no biometric data is captured or
        stored in this preview.
      </p>
    </div>
  );
}

/* ── ⑤ Social ───────────────────────────────────────────────────────── */

const PROVIDERS = [
  { id: "google", label: "Google", icon: "bi-google", color: "#ea4335" },
  {
    id: "microsoft",
    label: "Microsoft",
    icon: "bi-microsoft",
    color: "#00a4ef",
  },
  { id: "apple", label: "Apple", icon: "bi-apple", color: "inherit" },
] as const;

function SocialMethod({
  onFinish,
}: {
  onFinish: (m: Member, headline: string, detail: string) => void;
}) {
  const [provider, setProvider] = useState<(typeof PROVIDERS)[number] | null>(
    null,
  );
  const [connecting, setConnecting] = useState<string | null>(null);

  const connect = (m: Member) => {
    if (!provider) return;
    setConnecting(m.id);
    window.setTimeout(() => {
      setConnecting(null);
      setProvider(null);
      onFinish(
        m,
        "Signed in — SIMULATED",
        `${provider.label} OAuth handshake completed locally (no real provider called).`,
      );
    }, 1200);
  };

  return (
    <div
      className="d-flex flex-column gap-3"
      aria-label="Sign in with a social account"
    >
      <div className="wm-auth-social">
        {PROVIDERS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="wm-auth-social__btn"
            style={{ ["--provider" as string]: p.color }}
            onClick={() => setProvider(p)}
            disabled={!!connecting}
          >
            <i
              className={`bi ${p.icon}`}
              aria-hidden="true"
              style={{ color: p.color }}
            />
            Continue with {p.label}
          </button>
        ))}
      </div>

      {provider ? (
        <div
          className="wm-auth-oauth"
          role="dialog"
          aria-label={`${provider.label} account chooser (simulated)`}
        >
          <div className="wm-auth-oauth__head">
            <i
              className={`bi ${provider.icon}`}
              aria-hidden="true"
              style={{ color: provider.color }}
            />
            <div>
              <strong>{provider.label} · choose an account</strong>
              <span
                className="d-block text-secondary"
                style={{ fontSize: "var(--fs-label)" }}
              >
                SIMULATED provider window — no real OAuth call is made.
              </span>
            </div>
            <button
              type="button"
              className="btn-close ms-auto"
              aria-label="Close account chooser"
              onClick={() => setProvider(null)}
            />
          </div>
          {MEMBERS.map((m) => (
            <button
              key={m.id}
              type="button"
              className="wm-auth-oauth__row"
              onClick={() => connect(m)}
              disabled={!!connecting}
            >
              <span className="wm-auth-oauth__avatar" aria-hidden="true">
                {m.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")}
              </span>
              <span className="min-w-0">
                <span className="fw-semibold d-block text-truncate">
                  {m.name}
                </span>
                <span
                  className="text-secondary d-block text-truncate wm-num"
                  style={{ fontSize: "var(--fs-label)" }}
                >
                  {m.email}
                </span>
              </span>
              {connecting === m.id ? (
                <span
                  className="spinner-border spinner-border-sm ms-auto"
                  aria-hidden="true"
                />
              ) : (
                <i className="bi bi-chevron-right ms-auto" aria-hidden="true" />
              )}
            </button>
          ))}
          <div className="wm-auth-oauth__foot">
            WORKMO only receives your name, email and role mapping — never your{" "}
            {provider.label} password.
          </div>
        </div>
      ) : (
        <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>
          Fastest way in for demo reviewers: pick a provider, choose a demo
          account, land straight on its dashboard. In production this becomes
          real OAuth with the same role mapping.
        </p>
      )}
    </div>
  );
}
