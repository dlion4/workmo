"use client";

/* A-7 Verify OTP — one page for every OTP in the product. Routes onward by
   context (otp-flow.ts): signup → onboarding, sign-in 2FA → dashboard,
   forgot → reset password, wallet → release. Phase 1 demo code: 123456. */

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "@/compat/navigation";
import Link from "@/components/ui/wm-link";
import { AuthShell, AuthLegalLinks } from "@/components/auth/auth-shell";
import { OTPInput } from "@/components/ui/otp-input";
import { useToast } from "@/components/providers";
import { useResendOtp, useVerifyOtp } from "@/services/hooks";
import { buildFlow } from "@/services/otp-flow";
import { maskPhone } from "@/data/format";

const RESEND_AFTER = 30;

const KIND: Record<string, { title: string; sub: string }> = {
  signup: { title: "Enter the code we sent you", sub: "This confirms your phone so we can finish setting up your account." },
  "signin-2fa": { title: "Confirm it's you", sub: "Your account has 2FA on. Enter the 6-digit code to finish signing in." },
  forgot: { title: "Enter the reset code", sub: "Enter the 6-digit code and you can choose a new password." },
  wallet: { title: "Confirm this wallet action", sub: "Enter the code sent to your wallet channel to release the action." },
};

export function VerifyOtpForm() {
  const router = useRouter();
  const toast = useToast();
  const params = useSearchParams();
  const flow = useMemo(() => buildFlow(new URLSearchParams(params.toString())), [params]);

  const [code, setCode] = useState("");
  const [shake, setShake] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [seconds, setSeconds] = useState(RESEND_AFTER);

  const verify = useVerifyOtp();
  const resend = useResendOtp();

  // countdown for resend (S3)
  useEffect(() => {
    if (seconds <= 0) return;
    const t = window.setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [seconds]);

  const to = params.get("to") ?? "+254 700 000 000";
  const channel = params.get("channel") === "whatsapp" ? "whatsapp" : params.get("channel") === "email" ? "email" : "sms";

  const locked = attempts >= 5;

  const onVerify = () => {
    if (code.length < 6) {
      setShake(true);
      window.setTimeout(() => setShake(false), 500);
      return;
    }
    verify.mutate(
      { phone: to, code },
      {
        onSuccess: (r) => {
          if (!r.valid) {
            setAttempts((a) => a + 1);
            setShake(true);
            window.setTimeout(() => setShake(false), 500);
            setCode("");
            toast.push({ variant: "bad", title: "Wrong code", body: attempts + 1 >= 5 ? "Too many tries — request a new code or contact support." : "Check the message and try again." });
            return;
          }
          toast.push({ variant: "sim", title: `Code verified — SIMULATED (${r.ref})`, body: r.note });
          router.push(flow.next);
        },
      },
    );
  };

  const onResend = () => {
    if (seconds > 0) return;
    resend.mutate(
      { phone: to, channel },
      {
        onSuccess: (r) => {
          toast.push({ variant: "sim", title: `New code sent — SIMULATED (${r.ref})`, body: r.note });
          setSeconds(RESEND_AFTER);
          setAttempts(0);
          setCode("");
        },
      },
    );
  };

  const copy = KIND[flow.kind];

  // auto-verify when the 6th digit lands (auto-advance UX)
  useEffect(() => {
    if (code.length === 6 && !verify.isPending && !locked) onVerify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const helpHref = `/contact?topic=${encodeURIComponent(flow.kind === "wallet" ? "Repayment / wallet / virtual account" : "Job application help")}`;

  return (
    <div className={`wm-card wm-otp-card d-flex flex-column gap-4${shake ? " wm-shake" : ""}`}>
      {/* S1 masked channel */}
      <div className="d-flex flex-wrap align-items-center gap-2">
        <span className="wm-chip wm-chip--info wm-num">
          <i className={`bi ${channel === "whatsapp" ? "bi-whatsapp" : channel === "email" ? "bi-envelope" : "bi-chat-square-text"}`} aria-hidden="true" />
          {flow.destination}
        </span>
        <span className="wm-chip wm-chip--simulated"><i className="bi bi-stars" aria-hidden="true" /> Demo code 123456</span>
      </div>
      {flow.chips.length ? (
        <div className="d-flex flex-wrap gap-1">
          {flow.chips.map((c, i) => (
            <span key={i} className="wm-chip"><i className={`bi ${c.icon}`} aria-hidden="true" /> {c.label}</span>
          ))}
        </div>
      ) : null}

      {/* S2 the code */}
      <div>
        <OTPInput id="otp" value={code} onChange={setCode} invalid={shake} disabled={locked || verify.isPending} label="6-digit code" />
        <div className="text-secondary mt-2" style={{ fontSize: "var(--fs-sm)" }} aria-live="polite">
          {locked
            ? "Too many wrong codes. Request a new one to continue."
            : verify.isPending
              ? "Checking…"
              : code.length === 0
                ? "Type or paste the 6-digit code. It fills in as you type."
                : "Verifying automatically…"}
        </div>
      </div>

      {/* S3 resend */}
      <div className="d-flex flex-wrap align-items-center gap-2">
        <button type="button" className="wm-btn wm-btn--outline" onClick={onResend} disabled={seconds > 0 || resend.isPending || locked}>
          {resend.isPending ? (
            <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Sending…</>
          ) : seconds > 0 ? (
            <>Resend code in <span className="wm-num">{seconds}s</span></>
          ) : (
            <><i className="bi bi-arrow-clockwise" aria-hidden="true" /> Resend code (SIMULATED)</>
          )}
        </button>
        <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>via {channel === "whatsapp" ? "WhatsApp" : channel === "email" ? "email" : "SMS"}</span>
      </div>

      {/* S4 verify (auto, but explicit too) */}
      <button type="button" className="wm-btn wm-btn--primary wm-btn--lg" onClick={onVerify} disabled={code.length < 6 || verify.isPending || locked}>
        {verify.isPending ? (
          <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Verifying…</>
        ) : (
          <>Verify <i className="bi bi-arrow-right" aria-hidden="true" /></>
        )}
      </button>

      {/* S5 trouble */}
      <div className="wm-otp-trouble">
        <span className="wm-label">Didn't get it?</span>
        <ul className="mb-0 mt-1">
          <li>Wait 60 seconds — networks in Kenya can delay SMS during peak hours.</li>
          <li>
            Try WhatsApp instead:{" "}
            <button
              type="button"
              className="wm-linkbtn"
              onClick={() =>
                resend.mutate(
                  { phone: to, channel: "whatsapp" },
                  { onSuccess: (r) => { toast.push({ variant: "sim", title: `WhatsApp code — SIMULATED (${r.ref})`, body: r.note }); setSeconds(RESEND_AFTER); } },
                )
              }
            >
              send to WhatsApp (SIMULATED)
            </button>
          </li>
          <li>Still nothing? <Link href={helpHref}>Contact WORKMO</Link> — have your member ID or {maskPhone(to)} ready.</li>
          <li>Wrong number? <Link href="/auth/forgot-password">Start again</Link>.</li>
        </ul>
      </div>
      <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>
        Codes expire after 5 minutes. This page verifies the code locally — nothing is sent.
      </p>
    </div>
  );
}

export function VerifyOtpPage() {
  return (
    <AuthShell
      step={1}
      pageClass="page-auth-verify-otp"
      title="Enter the code we sent"
      sub="We text a 6-digit code to your phone — or send it by WhatsApp or email, depending on the channel."
      topRight={<AuthLegalLinks />}
      footer={<AuthLegalLinks />}
    >
      <VerifyOtpForm />
    </AuthShell>
  );
}
