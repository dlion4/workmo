"use client";

/* A-8 2FA & Wallet PIN — two enrollments on one page:
   (a) TOTP 2FA: real otpauth URI + SVG QR (no network), secret, steps, 6-digit
       verify, 8 recovery codes (copy / download);
   (b) 4-digit wallet PIN: masked + confirm, weak-PIN rejection, recovery note,
       wallet OTP channel, and a "try it now" mini confirm (SIMULATED). */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "@/compat/navigation";
import Link from "@/components/ui/wm-link";
import { AuthShell, AuthLegalLinks } from "@/components/auth/auth-shell";
import { OTPInput } from "@/components/ui/otp-input";
import { WalletPinPad, walletPinError } from "@/components/ui/wallet-pin-pad";
import { useToast } from "@/components/providers";
import { useCopyToClipboard, useDownloadText } from "@/components/ui/use-actions";
import { useEnrollTotp, useRequestPinReset, useSetWalletPin, useTestWalletPin, useVerifyTotp } from "@/services/hooks";
import { finishDestination } from "@/services/otp-flow";
import qrcode from "qrcode-generator";
import { readContext, readSession, writeContext, writeSession } from "@/lib/storage";

/* ---- QR: real otpauth:// URI drawn as a QR code (qrcode-generator, in-browser) ---- */

function qrMatrix(text: string): boolean[][] | null {
  try {
    const qr = qrcode(0, "M"); // 0 = smallest version that fits
    qr.addData(text, "Byte");
    qr.make();
    const n = qr.getModuleCount();
    return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
  } catch {
    return null;
  }
}

function QrSvg({ uri, label }: { uri: string; label: string }) {
  const m = qrMatrix(uri);
  if (!m) return <div className="wm-qr wm-qr--fail">QR too large for this payload — enter the secret manually below.</div>;
  const n = m.length;
  const quiet = 2;
  const cells: string[] = [];
  for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (m[r][c]) cells.push(`M${c + quiet} ${r + quiet}h1v1h-1z`);
  return (
    <svg className="wm-qr" viewBox={`0 0 ${n + quiet * 2} ${n + quiet * 2}`} width="168" height="168" role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={n + quiet * 2} height={n + quiet * 2} fill="#fff" />
      <path d={cells.join("")} fill="#0A2540" />
    </svg>
  );
}

export function TwoFactorPage() {
  const router = useRouter();
  const toast = useToast();
  const copy = useCopyToClipboard();
  const download = useDownloadText();

  const enroll = useEnrollTotp();
  const verifyTotp = useVerifyTotp();
  const savePin = useSetWalletPin();
  const testPin = useTestWalletPin();
  const pinReset = useRequestPinReset();

  const [account, setAccount] = useState("member@workmo.co.ke");
  const [totpCode, setTotpCode] = useState("");
  const [totpOn, setTotpOn] = useState(false);
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [pinSet, setPinSet] = useState(false);
  const [pinChannel, setPinChannel] = useState<"sms" | "whatsapp">("sms");
  const [testPinValue, setTestPinValue] = useState("");
  const [testOk, setTestOk] = useState(false);
  const [resetReason, setResetReason] = useState("");
  const [resetSent, setResetSent] = useState(false);

  // generate the secret on mount, for the signed-in member (or a placeholder)
  useEffect(() => {
    const s = readSession();
    const a = s ? `${s.name.toLowerCase().replace(/\s+/g, ".")}@workmo.co.ke` : "member@workmo.co.ke";
    setAccount(a);
    enroll.mutate(a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lastTried = useRef("");

  const secret = enroll.data?.secret ?? "";
  const otpauth = enroll.data?.otpauth ?? "";
  const codes = enroll.data?.recoveryCodes ?? [];

  const doVerifyTotp = () => {
    if (totpCode.length < 6) return;
    verifyTotp.mutate(
      { secret: secret.replace(/\s/g, ""), code: totpCode },
      {
        onSuccess: (r) => {
          if (r.note.includes("matched")) {
            setTotpOn(true);
            const s = readSession();
            if (s) writeSession({ ...s, twoFactor: true }, true);
            toast.push({ variant: "sim", title: `2FA enabled — SIMULATED (${r.ref})`, body: r.note });
          } else {
            setTotpCode("");
            lastTried.current = "";
            toast.push({ variant: "bad", title: "Code didn't match", body: r.note });
          }
        },
      },
    );
  };

  // auto-verify as soon as the 6th digit lands (same UX as A-7); one attempt per code
  useEffect(() => {
    if (totpCode.length !== 6 || totpOn || verifyTotp.isPending) return;
    if (lastTried.current === totpCode) return;
    lastTried.current = totpCode;
    doVerifyTotp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totpCode]);

  const pinErr = pin.length === 4 ? walletPinError(pin) : null;
  const pinMismatch = pin2.length === 4 && pin2 !== pin;

  const doSetPin = () => {
    if (pinErr || pinMismatch || pin2.length !== 4) return;
    savePin.mutate(pin, {
      onSuccess: (r) => {
        if (r.valid) {
          setPinSet(true);
          toast.push({ variant: "sim", title: `Wallet PIN set — SIMULATED (${r.ref})`, body: r.note });
        } else {
          setPin(""); setPin2("");
          toast.push({ variant: "warn", title: "Pick a stronger PIN", body: r.note });
        }
      },
    });
  };

  const doTestPin = () => {
    if (testPinValue.length !== 4) return;
    testPin.mutate(
      { pin: testPinValue, expected: pin },
      {
        onSuccess: (r) => {
          setTestOk(r.valid);
          toast.push(r.valid ? { variant: "sim", title: `Test authorised — SIMULATED (${r.ref})`, body: r.note } : { variant: "bad", title: "Test declined", body: r.note });
          setTestPinValue("");
        },
      },
    );
  };

  const finish = () => {
    const ctx = readContext();
    writeContext({ defaultDashboard: ctx?.defaultDashboard ?? "jobs", quickTour: ctx?.quickTour ?? false });
    toast.push({ variant: "ok", title: "You're all set", body: "2FA and your wallet PIN are ready. Taking you to your dashboard." });
    router.push(finishDestination());
  };

  const canFinish = totpOn || pinSet;

  return (
    <div className="wm-2fa d-flex flex-column gap-4">
      {/* ---------------- S2 TOTP 2FA ---------------- */}
      <section className="wm-card wm-2fa-sec" aria-labelledby="totp-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h2 id="totp-heading" className="h5 mb-0"><i className="bi bi-phone me-2 text-primary" aria-hidden="true" />Authenticator app (2FA)</h2>
          <span className={`wm-chip ${totpOn ? "wm-chip--ok" : "wm-chip--simulated"}`}>
            {totpOn ? <><i className="bi bi-check2-circle" aria-hidden="true" /> Enabled</> : <><i className="bi bi-stars" aria-hidden="true" /> SIMULATED</>}
          </span>
        </div>
        <ol className="wm-2fa-steps">
          <li>Install Google Authenticator, 1Password or Authy on your phone.</li>
          <li>Scan the QR code — or enter the secret by hand.</li>
          <li>Enter the 6-digit code the app shows to switch 2FA on.</li>
        </ol>
        <div className="row g-4 align-items-start">
          <div className="col-12 col-md-5">
            {enroll.isPending ? (
              <div className="wm-skeleton" style={{ width: 168, height: 168 }} aria-busy="true" aria-label="Generating QR" />
            ) : otpauth ? (
              <QrSvg uri={otpauth} label="QR code to enrol WORKMO in your authenticator app" />
            ) : null}
            <div className="mt-2 d-flex flex-wrap gap-2">
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => void copy(secret.replace(/\s/g, ""), "TOTP secret")} disabled={!secret}>
                <i className="bi bi-clipboard" aria-hidden="true" /> Copy secret
              </button>
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => enroll.mutate(account)} disabled={enroll.isPending}>
                <i className="bi bi-arrow-clockwise" aria-hidden="true" /> New secret
              </button>
            </div>
          </div>
          <div className="col-12 col-md-7 d-flex flex-column gap-3">
            <div>
              <span className="wm-label">Secret key (spaces are ignored)</span>
              <div className="wm-2fa-secret wm-num">{secret || "generating…"}</div>
            </div>
            <div>
              <label htmlFor="totp-code" className="form-label fw-semibold mb-2">Enter the 6-digit code from your app</label>
              <OTPInput id="totp-code" value={totpCode} onChange={setTotpCode} disabled={totpOn} label="Authenticator code" />
              <div className="mt-2 d-flex flex-wrap gap-2 align-items-center">
                <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={doVerifyTotp} disabled={totpCode.length < 6 || verifyTotp.isPending || totpOn}>
                  {verifyTotp.isPending ? "Checking…" : "Verify & enable 2FA"}
                </button>
                <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>Codes rotate every 30 seconds; the previous one is also accepted.</span>
              </div>
            </div>
            {totpOn ? (
              <div className="wm-recovery">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <span className="fw-semibold">Recovery codes — keep these offline</span>
                  <span className="wm-chip wm-chip--warn"><i className="bi bi-exclamation-triangle" aria-hidden="true" /> Each works once</span>
                </div>
                <ul className="wm-recovery__codes wm-num">
                  {codes.map((c) => <li key={c}>{c}</li>)}
                </ul>
                <div className="d-flex flex-wrap gap-2">
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => void copy(codes.join("\n"), "Recovery codes")}>
                    <i className="bi bi-clipboard" aria-hidden="true" /> Copy codes
                  </button>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => download("WORKMO-recovery-codes.txt", `WORKMO recovery codes for ${account}\nEach code works once. Keep offline.\n\n${codes.join("\n")}\n`, "Recovery codes")}>
                    <i className="bi bi-download" aria-hidden="true" /> Download
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* ---------------- S3 wallet PIN ---------------- */}
      <section className="wm-card wm-2fa-sec" aria-labelledby="pin-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <h2 id="pin-heading" className="h5 mb-0"><i className="bi bi-wallet2 me-2 text-primary" aria-hidden="true" />Wallet PIN</h2>
          <span className={`wm-chip ${pinSet ? "wm-chip--ok" : ""}`}>{pinSet ? <><i className="bi bi-check2-circle" aria-hidden="true" /> Set</> : "Not set"}</span>
        </div>
        <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>
          Four digits, separate from your password. You&apos;ll enter it for every wallet or finance action: withdraw, pay, request an advance, change an SOS contribution.
        </p>
        <div className="row g-4">
          <div className="col-12 col-md-6">
            <span className="form-label fw-semibold d-block">Choose a 4-digit PIN</span>
            <WalletPinPad id="wp-pin" value={pin} onChange={setPin} invalid={Boolean(pinErr)} disabled={pinSet} label="Wallet PIN" />
            {pinErr ? <div className="text-danger mt-2" style={{ fontSize: "var(--fs-sm)" }}>{pinErr}</div> : null}
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="wp-pin2" className="form-label fw-semibold">Confirm PIN</label>
            <OTPInput id="wp-pin2" length={4} value={pin2} onChange={setPin2} masked invalid={pinMismatch} disabled={pinSet} label="Confirm wallet PIN" />
            {pinMismatch ? <div className="text-danger mt-2" style={{ fontSize: "var(--fs-sm)" }}>PINs don&apos;t match</div> : null}
            <div className="mt-3 d-flex flex-wrap gap-2 align-items-center">
              <button type="button" className="wm-btn wm-btn--primary" onClick={doSetPin} disabled={pinSet || Boolean(pinErr) || pinMismatch || pin.length !== 4 || pin2.length !== 4 || savePin.isPending}>
                {savePin.isPending ? "Saving…" : pinSet ? "PIN saved" : "Save wallet PIN"}
              </button>
              <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>Remember it — it is never shown again.</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- S4 PIN recovery ---------------- */}
      <section className="wm-card wm-2fa-sec" aria-labelledby="pinrec-heading">
        <h2 id="pinrec-heading" className="h6 mb-2"><i className="bi bi-key me-2 text-primary" aria-hidden="true" />Forgot your PIN?</h2>
        <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>
          You cannot read the PIN back. The finance team can reset it: you verify by OTP, say why, and the change is written to the audit trail.
        </p>
        {resetSent ? (
          <span className="wm-chip wm-chip--ok"><i className="bi bi-check2-circle" aria-hidden="true" /> Reset request drafted — SIMULATED</span>
        ) : (
          <div className="row g-2 align-items-end">
            <div className="col-12 col-md-8">
              <label htmlFor="pin-reason" className="form-label fw-semibold">Why do you need a reset?</label>
              <input id="pin-reason" className="form-control" placeholder="e.g. forgot the PIN I set last month" value={resetReason} onChange={(e) => setResetReason(e.target.value)} />
            </div>
            <div className="col-12 col-md-4">
              <button type="button" className="wm-btn wm-btn--outline w-100" disabled={resetReason.trim().length < 5 || pinReset.isPending} onClick={() => pinReset.mutate(resetReason, { onSuccess: (r) => { setResetSent(true); toast.push({ variant: "sim", title: `PIN reset request — SIMULATED (${r.ref})`, body: r.note }); } })}>
                {pinReset.isPending ? "Sending…" : "Request PIN reset (SIMULATED)"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ---------------- S5 wallet OTP channel ---------------- */}
      <section className="wm-card wm-2fa-sec" aria-labelledby="pinch-heading">
        <h2 id="pinch-heading" className="h6 mb-2"><i className="bi bi-chat-square-text me-2 text-primary" aria-hidden="true" />Where we send wallet codes</h2>
        <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>Wallet actions need your PIN <em>and</em> a one-time code. Choose the channel:</p>
        <div className="d-flex flex-wrap gap-2" role="radiogroup" aria-label="Wallet OTP channel">
          {(["sms", "whatsapp"] as const).map((c) => (
            <label key={c} className={`wm-pick${pinChannel === c ? " is-on" : ""}`}>
              <input type="radio" className="visually-hidden" name="pin-channel" value={c} checked={pinChannel === c} onChange={() => { setPinChannel(c); toast.push({ variant: "ok", title: `Wallet codes by ${c === "sms" ? "SMS" : "WhatsApp"}`, body: "Saved on this device." }); }} />
              <span className="wm-pick__icon" aria-hidden="true"><i className={`bi ${c === "sms" ? "bi-chat-square-text" : "bi-whatsapp"}`} /></span>
              <span className="fw-semibold">{c === "sms" ? "SMS" : "WhatsApp"}</span>
            </label>
          ))}
        </div>
      </section>

      {/* ---------------- S6 test the PIN ---------------- */}
      <section className="wm-card wm-2fa-sec" aria-labelledby="pintest-heading">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <h2 id="pintest-heading" className="h6 mb-0"><i className="bi bi-play-circle me-2 text-primary" aria-hidden="true" />Try it now</h2>
          {testOk ? <span className="wm-chip wm-chip--ok"><i className="bi bi-check2-circle" aria-hidden="true" /> Authorised (SIMULATED)</span> : null}
        </div>
        <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>A KES 100 test authorisation — approved and reversed, no money moves.</p>
        <div className="d-flex flex-wrap align-items-center gap-3">
          <OTPInput id="wp-test" length={4} value={testPinValue} onChange={setTestPinValue} masked disabled={!pinSet} label="Test wallet PIN" />
          <button type="button" className="wm-btn wm-btn--accent" onClick={doTestPin} disabled={!pinSet || testPinValue.length !== 4 || testPin.isPending}>
            {testPin.isPending ? "Checking…" : "Authorise KES 100 test (SIMULATED)"}
          </button>
        </div>
        {!pinSet ? <div className="text-secondary mt-2" style={{ fontSize: "var(--fs-sm)" }}>Save your wallet PIN first.</div> : null}
      </section>

      {/* ---------------- S7 finish ---------------- */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 wm-2fa-foot">
        <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>You can skip 2FA for now and turn it on later in Settings. The wallet PIN is required before your first money action.</p>
        <button type="button" className="wm-btn wm-btn--primary wm-btn--lg" onClick={finish}>
          Finish &amp; go to my dashboard <i className="bi bi-arrow-right" aria-hidden="true" />
        </button>
      </div>
      <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>
        <Link href="/auth/signin">Back to sign in</Link> · <Link href="/contact">Contact support</Link>
      </p>
      <span className="visually-hidden">{canFinish ? "At least one protection is set." : "No protection set yet."}</span>
    </div>
  );
}

export default function TwoFactorRoutePage() {
  return (
    <AuthShell
      step={1}
      wide
      pageClass="page-auth-2fa"
      title="Protect your account and your money."
      sub="Two things to set up: an authenticator app for sign-in, and a 4-digit wallet PIN for money actions."
      topRight={<AuthLegalLinks />}
    >
      <TwoFactorPage />
    </AuthShell>
  );
}
