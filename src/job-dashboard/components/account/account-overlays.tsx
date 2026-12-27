"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  financeSummary,
  moneyRouting,
  type AccountChangeRequest,
  type EmploymentRecord,
  type FinanceRecord,
  type KycDocument,
  type RecruiterAttribution,
  type WorkerProfile,
} from "@/job-dashboard/data/account";
import type { ConsentRecord } from "@/job-dashboard/data/settings";
import { privacyFacts } from "@/job-dashboard/data/settings";

const statusTone = (status: string) => {
  if (["verified", "approved", "completed", "paid", "working"].includes(status)) return "--brand-secondary";
  if (["under-review", "submitted", "pending", "secured", "expiring"].includes(status)) return "--brand-warning";
  if (["rejected", "expired", "blocked"].includes(status)) return "--brand-danger";
  if (["cancelled", "missing", "inactive"].includes(status)) return "--app-saved";
  return "--brand-primary";
};

type ProfileValues = Pick<WorkerProfile, "legalName" | "preferredName" | "dateOfBirth" | "gender" | "county" | "subCounty" | "address" | "email" | "nextOfKinName" | "nextOfKinRelation">;

const profileSchema = z.object({
  legalName: z.string().min(3, "Enter your name as it appears on your ID").max(80),
  preferredName: z.string().min(2, "Preferred name is required").max(40),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date"),
  gender: z.enum(["Female", "Male", "Non-binary", "Prefer not to say"]),
  county: z.string().min(2, "Choose a county"),
  subCounty: z.string().min(2, "Sub-county is required"),
  address: z.string().min(5, "Enter your current address").max(120),
  email: z.string().email("Enter a valid email address"),
  nextOfKinName: z.string().min(3, "Next-of-kin name is required"),
  nextOfKinRelation: z.string().min(2, "Relationship is required"),
});

function Stepper({ steps, step, tone = "--brand-primary" }: { steps: string[]; step: number; tone?: string }) {
  return (
    <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
      {steps.map((label, index) => (
        <li key={label} className="flex-grow-1">
          <div
            className="d-flex align-items-center gap-2 p-2 px-3 h-100"
            style={{
              borderRadius: 10,
              border: `1px solid ${step >= index + 1 ? `var(${tone})` : "var(--border-subtle)"}`,
              background: step >= index + 1 ? `color-mix(in srgb, var(${tone}) 7%, var(--surface-1))` : "var(--surface-1)",
              fontSize: "0.75rem",
              fontWeight: 600,
            }}
          >
            <span
              className="wm-num d-grid"
              style={{
                width: 20,
                height: 20,
                placeItems: "center",
                borderRadius: 999,
                fontSize: "0.6875rem",
                background: step >= index + 1 ? `var(${tone})` : "var(--surface-3)",
                color: step >= index + 1 ? "var(--text-on-primary)" : "var(--text-secondary)",
              }}
            >
              {step > index + 1 ? "✓" : index + 1}
            </span>
            <span className="text-truncate">{label}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* 1. Profile editor — 4 steps */
export function ProfileEditWizard({
  open,
  onClose,
  profile,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  profile: WorkerProfile;
  onSaved: (values: ProfileValues) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const {
    register,
    handleSubmit,
    trigger,
    reset,
    formState: { errors },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), mode: "onTouched" });

  useEffect(() => {
    if (!open) return;
    setStep(1);
    reset({
      legalName: profile.legalName,
      preferredName: profile.preferredName,
      dateOfBirth: profile.dateOfBirth,
      gender: profile.gender,
      county: profile.county,
      subCounty: profile.subCounty,
      address: profile.address,
      email: profile.email,
      nextOfKinName: profile.nextOfKinName,
      nextOfKinRelation: profile.nextOfKinRelation,
    });
  }, [open, profile, reset]);

  const fieldsByStep: Record<number, (keyof ProfileValues)[]> = {
    1: ["legalName", "preferredName", "dateOfBirth", "gender"],
    2: ["county", "subCounty", "address"],
    3: ["email", "nextOfKinName", "nextOfKinRelation"],
  };

  const next = async () => {
    if (step < 4) {
      const valid = await trigger(fieldsByStep[step] ?? [], { shouldFocus: true });
      if (valid) setStep(step + 1);
    }
  };

  const submit = handleSubmit((values) => {
    onSaved(values);
    toast.push("Identity profile updated and audit-logged.", "success");
    onClose();
  });

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Edit identity profile"
      subtitle="Profile fields are self-editable. Payment routes require admin approval."
      eyebrow="Identity · 4 steps"
      size="lg"
      footer={
        <>
          {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}
          {step < 4 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={next}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
          ) : (
            <button type="submit" form="wm-profile-edit" className="wm-btn wm-btn--primary wm-btn--sm">Save profile</button>
          )}
        </>
      }
    >
      <form id="wm-profile-edit" onSubmit={submit} noValidate>
        <Stepper steps={["Identity", "Address", "Contacts", "Review"]} step={step} />
        {step === 1 ? (
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="wm-label" htmlFor="profile-legal-name">Legal name</label>
              <input id="profile-legal-name" className="form-control mt-1" {...register("legalName")} />
              {errors.legalName ? <div className="wm-field-error">{errors.legalName.message}</div> : null}
            </div>
            <div className="col-12 col-md-6">
              <label className="wm-label" htmlFor="profile-preferred">Preferred name</label>
              <input id="profile-preferred" className="form-control mt-1" {...register("preferredName")} />
              {errors.preferredName ? <div className="wm-field-error">{errors.preferredName.message}</div> : null}
            </div>
            <div className="col-12 col-md-6">
              <label className="wm-label" htmlFor="profile-dob">Date of birth</label>
              <input id="profile-dob" type="date" className="form-control mt-1" {...register("dateOfBirth")} />
              {errors.dateOfBirth ? <div className="wm-field-error">{errors.dateOfBirth.message}</div> : null}
            </div>
            <div className="col-12 col-md-6">
              <label className="wm-label" htmlFor="profile-gender">Gender</label>
              <select id="profile-gender" className="form-select mt-1" {...register("gender")}>
                {["Male", "Female", "Non-binary", "Prefer not to say"].map((option) => <option key={option}>{option}</option>)}
              </select>
            </div>
          </div>
        ) : null}
        {step === 2 ? (
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="wm-label" htmlFor="profile-county">County</label>
              <select id="profile-county" className="form-select mt-1" {...register("county")}>
                {["Bungoma", "Kakamega", "Kisumu", "Nairobi", "Mombasa", "Nakuru", "Machakos", "Trans-Nzoia", "Uasin Gishu"].map((county) => <option key={county}>{county}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-6">
              <label className="wm-label" htmlFor="profile-subcounty">Sub-county</label>
              <input id="profile-subcounty" className="form-control mt-1" {...register("subCounty")} />
              {errors.subCounty ? <div className="wm-field-error">{errors.subCounty.message}</div> : null}
            </div>
            <div className="col-12">
              <label className="wm-label" htmlFor="profile-address">Current address</label>
              <input id="profile-address" className="form-control mt-1" {...register("address")} />
              {errors.address ? <div className="wm-field-error">{errors.address.message}</div> : null}
            </div>
          </div>
        ) : null}
        {step === 3 ? (
          <div className="row g-3">
            <div className="col-12">
              <label className="wm-label" htmlFor="profile-email">Email</label>
              <input id="profile-email" type="email" className="form-control mt-1" {...register("email")} />
              {errors.email ? <div className="wm-field-error">{errors.email.message}</div> : null}
            </div>
            <div className="col-12 col-md-6">
              <label className="wm-label" htmlFor="profile-kin">Next-of-kin name</label>
              <input id="profile-kin" className="form-control mt-1" {...register("nextOfKinName")} />
              {errors.nextOfKinName ? <div className="wm-field-error">{errors.nextOfKinName.message}</div> : null}
            </div>
            <div className="col-12 col-md-6">
              <label className="wm-label" htmlFor="profile-kin-relation">Relationship</label>
              <input id="profile-kin-relation" className="form-control mt-1" {...register("nextOfKinRelation")} />
              {errors.nextOfKinRelation ? <div className="wm-field-error">{errors.nextOfKinRelation.message}</div> : null}
            </div>
            <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Changing your mobile number is admin-gated under S2 — it is not changed here.</p>
          </div>
        ) : null}
        {step === 4 ? (
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label mb-1">Review</div>
            <p className="mb-0" style={{ fontSize: "0.8125rem" }}>Changes to identity details are saved to your profile audit. National ID and passport numbers remain locked to verified documents.</p>
            <Link href="/app/documents" className="wm-btn wm-btn--ghost wm-btn--sm px-0 mt-1">Update a document instead <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
          </div>
        ) : null}
      </form>
    </Overlay>
  );
}

/* 2. Profile-photo chooser */
export function ProfilePhotoModal({ open, onClose, initials, onSaved }: { open: boolean; onClose: () => void; initials: string; onSaved: (initials: string) => void }) {
  const toast = useToast();
  const [choice, setChoice] = useState(initials);
  const options = ["OK", "O.K.", "Oscar", "WORKMO"];
  useEffect(() => { if (open) setChoice(initials); }, [open, initials]);
  return (
    <Overlay open={open} onClose={onClose} title="Profile photo" subtitle="Choose an avatar label or upload through the secure identity flow." eyebrow="Identity" size="sm" footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onSaved(choice); toast.push("Avatar updated (SIMULATED).", "success"); onClose(); }}>Save avatar</button></>}>
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap justify-content-center gap-2">
          {options.map((option) => <button key={option} type="button" className="wm-avatar wm-avatar--lg" style={{ background: choice === option ? "var(--brand-primary)" : "var(--surface-2)", color: choice === option ? "var(--text-on-primary)" : "var(--text-secondary)", border: "1px solid var(--border-subtle)", cursor: "pointer" }} onClick={() => setChoice(option)} aria-pressed={choice === option}>{option}</button>)}
        </div>
        <label className="wm-btn wm-btn--outline wm-btn--sm align-self-center" style={{ cursor: "pointer" }}>
          <i className="bi bi-upload" aria-hidden="true" /> Select photo (SIMULATED)
          <input type="file" accept="image/*" hidden onChange={() => toast.push("Photo upload selected. Secure upload is SIMULATED in this build.", "warn")} />
        </label>
        <p className="mb-0 wm-muted text-center" style={{ fontSize: "0.75rem" }}>Identity photos are visible only to you and WORKMO verification staff.</p>
      </div>
    </Overlay>
  );
}

/* 3. Mobile change request — four steps */
export function MobileChangeWizard({ open, onClose, current, onSubmitted }: { open: boolean; onClose: () => void; current: string; onSubmitted: (request: AccountChangeRequest) => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState("+254 712 345 162");
  const [reason, setReason] = useState("Safaricom SIM replacement after my old phone was stolen while travelling.");
  const [otp, setOtp] = useState("482913");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AccountChangeRequest | null>(null);
  useEffect(() => { if (open) { setStep(1); setPhone("+254 712 345 162"); setReason("Safaricom SIM replacement after my old phone was stolen while travelling."); setOtp("482913"); setResult(null); } }, [open]);
  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/account/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "mobile", newValue: phone, reason, otp }) });
      const payload = (await response.json()) as { ok: boolean; request?: AccountChangeRequest; error?: string };
      if (!payload.ok || !payload.request) { toast.push(payload.error ?? "Request failed.", "warn"); return; }
      setResult(payload.request); onSubmitted(payload.request); toast.push(`${payload.request.ref} submitted. Existing M-Pesa number stays active until admin approval.`, "success"); setStep(5);
    } catch { toast.push("Could not reach the account service.", "warn"); } finally { setBusy(false); }
  };
  return (
    <Overlay open={open} onClose={onClose} title={result ? "Mobile change requested" : "Request mobile number change"} subtitle={result ? `${result.ref} · existing number remains active` : "M-Pesa repayment and disbursement route · admin-gated"} eyebrow="Money routing" size="md" footer={result ? <><Link href="/app/support" className="wm-btn wm-btn--outline wm-btn--sm">Ask support</Link><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button></> : <>{step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}{step < 4 ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button> : <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy} onClick={submit}>{busy ? "Submitting…" : "Submit to admin"}</button>}</>}>
      {result ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "rgba(245,158,11,0.08)" }}><div className="wm-label">Request reference</div><div className="wm-num" style={{ fontWeight: 700 }}>{result.ref}</div><div className="wm-muted" style={{ fontSize: "0.8125rem" }}>{result.currentMasked} remains the active route. New route {result.requestedMasked} activates only after approval.</div></div><span className="wm-chip wm-chip--dot" style={chipStyle("--brand-warning")}>Admin review · 2 working days</span></div> : <>
        <Stepper steps={["New number", "Reason", "Verify current", "Review"]} step={step} />
        {step === 1 ? <div className="d-flex flex-column gap-2"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Current active number</div><div className="wm-num" style={{ fontWeight: 700 }}>{current}</div><div className="wm-muted" style={{ fontSize: "0.75rem" }}>This number keeps collecting repayments until the request is approved.</div></div><label className="wm-label" htmlFor="new-mobile">New Kenyan mobile number</label><input id="new-mobile" className="form-control" value={phone} onChange={(event) => setPhone(event.target.value)} /><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>Format +254 7xx xxx xxx · M-Pesa account name must match Oscar Kipkania.</div></div> : null}
        {step === 2 ? <div className="d-flex flex-column gap-2"><label className="wm-label" htmlFor="mobile-reason">Reason for change (min 20 characters)</label><textarea id="mobile-reason" className="form-control" rows={4} value={reason} onChange={(event) => setReason(event.target.value)} /><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{reason.trim().length}/20 characters</div></div> : null}
        {step === 3 ? <div className="d-flex flex-column gap-2"><label className="wm-label" htmlFor="mobile-otp">OTP sent to current number · {current}</label><input id="mobile-otp" className="form-control wm-num" style={{ letterSpacing: "0.35em", fontSize: "1.125rem" }} maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} /><span className="wm-sim-badge align-self-start">SIMULATED OTP · USE 6 DIGITS</span><p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>The OTP confirms control of your current repayment number.</p></div> : null}
        {step === 4 ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Change summary</div><div className="wm-num" style={{ fontWeight: 600 }}>{current} <i className="bi bi-arrow-right" aria-hidden="true" /> {phone}</div><div className="wm-muted mt-1" style={{ fontSize: "0.8125rem" }}>{reason}</div></div><div className="wm-card p-3"><div className="wm-label">Why admin approval?</div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>The mobile number controls both loan repayments and disbursements. The old number stays active to prevent silent payment redirection.</p></div></div> : null}
      </>}
    </Overlay>
  );
}

/* 4. Bank account change request — five steps */
export function BankChangeWizard({ open, onClose, current, onSubmitted }: { open: boolean; onClose: () => void; current: string; onSubmitted: (request: AccountChangeRequest) => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [bank, setBank] = useState("KCB Bank");
  const [accountName, setAccountName] = useState("BRIAN OTIENO");
  const [accountNumber, setAccountNumber] = useState("1234569071");
  const [reason, setReason] = useState("My salary is moving to my KCB Bungoma account.");
  const [otp, setOtp] = useState("482913");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AccountChangeRequest | null>(null);
  useEffect(() => { if (open) { setStep(1); setResult(null); setBank("KCB Bank"); setAccountName("BRIAN OTIENO"); setAccountNumber("1234569071"); setReason("My salary is moving to my KCB Bungoma account."); setOtp("482913"); } }, [open]);
  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/account/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "bank", institution: bank, newValue: accountNumber, reason, otp }) });
      const payload = (await response.json()) as { ok: boolean; request?: AccountChangeRequest; error?: string };
      if (!payload.ok || !payload.request) { toast.push(payload.error ?? "Request failed.", "warn"); return; }
      setResult(payload.request); onSubmitted(payload.request); toast.push(`${payload.request.ref} submitted. Existing bank remains active until approval.`, "success"); setStep(6);
    } catch { toast.push("Could not reach the account service.", "warn"); } finally { setBusy(false); }
  };
  return (
    <Overlay open={open} onClose={onClose} title={result ? "Bank change requested" : "Request bank account change"} subtitle={result ? result.ref : "EFT payout route · admin-gated · old bank stays active"} eyebrow="Money routing" size="lg" footer={result ? <><Link href="/app/support" className="wm-btn wm-btn--outline wm-btn--sm">Ask support</Link><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button></> : <>{step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}{step < 5 ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button> : <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy} onClick={submit}>{busy ? "Submitting…" : "Submit to admin"}</button>}</>}>
      {result ? <div className="wm-card p-3" style={{ background: "rgba(245,158,11,0.08)" }}><div className="wm-label">Pending request</div><div className="wm-num" style={{ fontWeight: 700 }}>{result.ref}</div><p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>{result.currentMasked} remains active. The new account activates after KYC and 4-eyes approval.</p></div> : <>
        <Stepper steps={["Bank", "Account", "Reason", "OTP", "Review"]} step={step} />
        {step === 1 ? <div className="d-flex flex-column gap-2"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Current account</div><div className="wm-num" style={{ fontWeight: 600 }}>{current}</div><div className="wm-muted" style={{ fontSize: "0.75rem" }}>This remains the active disbursement destination.</div></div><label className="wm-label" htmlFor="bank-choice">Bank</label><select id="bank-choice" className="form-select" value={bank} onChange={(event) => setBank(event.target.value)}>{["Equity Bank", "KCB Bank", "Co-operative Bank", "NCBA Bank", "Absa Bank", "Family Bank", "SBM Bank"].map((option) => <option key={option}>{option}</option>)}</select></div> : null}
        {step === 2 ? <div className="row g-3"><div className="col-12 col-md-6"><label className="wm-label" htmlFor="bank-account-name">Account holder name</label><input id="bank-account-name" className="form-control mt-1" value={accountName} onChange={(event) => setAccountName(event.target.value.toUpperCase())} /><div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>Must match your national ID exactly.</div></div><div className="col-12 col-md-6"><label className="wm-label" htmlFor="bank-account-number">Account number</label><input id="bank-account-number" className="form-control mt-1 wm-num" value={accountNumber} onChange={(event) => setAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 16))} /><div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>Only the last 4 digits are stored in this request.</div></div><div className="col-12"><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => { setAccountName("BRIAN OTIENO"); setAccountNumber("1234569071"); toast.push("Demo account details filled.", "info"); }}>Fill demo account details</button></div></div> : null}
        {step === 3 ? <div className="d-flex flex-column gap-2"><label className="wm-label" htmlFor="bank-reason">Reason for change (min 20 characters)</label><textarea id="bank-reason" className="form-control" rows={4} value={reason} onChange={(event) => setReason(event.target.value)} /><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{reason.trim().length}/20 characters</div></div> : null}
        {step === 4 ? <div className="d-flex flex-column gap-2"><label className="wm-label" htmlFor="bank-otp">OTP sent to {moneyRouting.mobileMasked}</label><input id="bank-otp" className="form-control wm-num" style={{ letterSpacing: "0.35em", fontSize: "1.125rem" }} maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} /><span className="wm-sim-badge align-self-start">SIMULATED OTP</span><p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Your bank account name is checked against Oscar Kipkania on the verified ID.</p></div> : null}
        {step === 5 ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Requested route</div><div style={{ fontWeight: 600 }}>{bank} · {accountName}</div><div className="wm-num">•••• {accountNumber.slice(-4)}</div><div className="wm-muted mt-1" style={{ fontSize: "0.8125rem" }}>{reason}</div></div><div className="wm-card p-3"><div className="wm-label">Control</div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>Old account stays active until two administrators approve the change. Repayments cannot be redirected silently.</p></div></div> : null}
      </>}
    </Overlay>
  );
}

/* 5. Wallet PIN change — four steps, PIN never sent to server */
export function AccountPinWizard({ open, onClose, onSubmitted }: { open: boolean; onClose: () => void; onSubmitted: (request: AccountChangeRequest) => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("482913");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [reason, setReason] = useState("Routine security reset after replacing my phone.");
  const [cosign, setCosign] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AccountChangeRequest | null>(null);
  useEffect(() => { if (open) { setStep(1); setOtp("482913"); setPin(""); setConfirmPin(""); setReason("Routine security reset after replacing my phone."); setCosign(false); setResult(null); } }, [open]);
  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/account/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "wallet-pin", reason, otp, pinConfirmed: pin.length === 4 && pin === confirmPin, cosignAccepted: cosign }) });
      const payload = (await response.json()) as { ok: boolean; request?: AccountChangeRequest; error?: string };
      if (!payload.ok || !payload.request) { toast.push(payload.error ?? "Request failed.", "warn"); return; }
      setResult(payload.request); onSubmitted(payload.request); toast.push(`${payload.request.ref} sent for finance admin co-sign. PIN was not stored.`, "success"); setStep(5);
    } catch { toast.push("Could not reach the account service.", "warn"); } finally { setBusy(false); }
  };
  return (
    <Overlay open={open} onClose={onClose} title={result ? "PIN change requested" : "Change wallet PIN"} subtitle="4-digit PIN · OTP + finance admin co-sign (4-eyes)" eyebrow="Wallet security" size="md" footer={result ? <><Link href="/app/support" className="wm-btn wm-btn--outline wm-btn--sm">Ask finance</Link><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button></> : <>{step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}{step < 4 ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button> : <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || !cosign} onClick={submit}>{busy ? "Submitting…" : "Request co-sign"}</button>}</>}>
      {result ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "rgba(245,158,11,0.08)" }}><div className="wm-label">Request reference</div><div className="wm-num" style={{ fontWeight: 700 }}>{result.ref}</div><p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>New PIN is never stored by this request. Finance admin co-sign must complete before it becomes active.</p></div><span className="wm-sim-badge">PIN NOT STORED · SIMULATED REVIEW</span></div> : <>
        <Stepper steps={["OTP", "New PIN", "Reason", "Co-sign"]} step={step} tone="--brand-accent" />
        {step === 1 ? <div className="d-flex flex-column gap-2"><label className="wm-label" htmlFor="pin-otp">OTP to your verified mobile</label><input id="pin-otp" className="form-control wm-num" style={{ letterSpacing: "0.35em", fontSize: "1.125rem" }} value={otp} maxLength={6} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} /><span className="wm-sim-badge align-self-start">SIMULATED OTP</span></div> : null}
        {step === 2 ? <div className="d-flex flex-column gap-3"><div><label className="wm-label" htmlFor="new-pin">New 4-digit PIN</label><input id="new-pin" type="password" inputMode="numeric" className="form-control wm-num mt-1" style={{ letterSpacing: "0.5em", fontSize: "1.125rem" }} value={pin} maxLength={4} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} /></div><div><label className="wm-label" htmlFor="confirm-pin">Confirm PIN</label><input id="confirm-pin" type="password" inputMode="numeric" className="form-control wm-num mt-1" style={{ letterSpacing: "0.5em", fontSize: "1.125rem" }} value={confirmPin} maxLength={4} onChange={(event) => setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />{confirmPin.length === 4 && pin !== confirmPin ? <div className="wm-field-error">PINs do not match.</div> : null}</div><p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>PIN is validated in your browser only. It is never sent to the admin queue or stored.</p></div> : null}
        {step === 3 ? <div className="d-flex flex-column gap-2"><label className="wm-label" htmlFor="pin-reason">Reason for change</label><textarea id="pin-reason" className="form-control" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} /><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{reason.trim().length}/15 characters minimum</div></div> : null}
        {step === 4 ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">4-eyes review</div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>Your request is checked by a second finance administrator. Neither your old nor new PIN appears in the audit trail.</p></div><label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}><input type="checkbox" className="mt-1" checked={cosign} onChange={(event) => setCosign(event.target.checked)} />I understand the PIN stays unchanged until finance approves the request.</label></div> : null}
      </>}
    </Overlay>
  );
}

/* 6. KYC document detail drawer — 3 tabs */
export function KycDetailDrawer({ document, open, onClose, onRenew }: { document: KycDocument | null; open: boolean; onClose: () => void; onRenew: () => void }) {
  const [tab, setTab] = useState<"overview" | "verification" | "audit">("overview");
  useEffect(() => { if (open) setTab("overview"); }, [open, document?.id]);
  if (!document) return null;
  return (
    <Overlay open={open} onClose={onClose} title={document.name} subtitle={`${document.ref} · ${document.type}`} eyebrow="KYC document" kind="drawer" size="drawer-wide" footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button>{document.status === "expired" || document.status === "expiring" || document.status === "missing" ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onRenew}>Renew / request</button> : <Link href="/app/documents" className="wm-btn wm-btn--primary wm-btn--sm">Open vault <i className="bi bi-arrow-right" aria-hidden="true" /></Link>}</>}>
      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="KYC document tabs">
        {[{ key: "overview" as const, label: "Overview", icon: "bi-file-text" }, { key: "verification" as const, label: "Verification", icon: "bi-patch-check" }, { key: "audit" as const, label: "Audit", icon: "bi-clock-history" }].map((item) => <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(item.key)}><i className={`bi ${item.icon}`} aria-hidden="true" />{item.label}</button>)}
      </div>
      {tab === "overview" ? <div className="d-flex flex-column gap-3"><div className="d-flex flex-wrap gap-2"><span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(document.status))}>{document.status}</span><span className="wm-chip wm-chip--neutral">Source · {document.source}</span></div><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label mb-1">Verifier note</div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>{document.note}</p></div><div className="row g-2"><div className="col-6"><div className="wm-label">Issued</div><div className="wm-num" style={{ fontSize: "0.8125rem" }}>{document.issued}</div></div><div className="col-6"><div className="wm-label">Expiry</div><div className="wm-num" style={{ fontSize: "0.8125rem" }}>{document.expiry}</div></div></div></div> : null}
      {tab === "verification" ? <div className="d-flex flex-column gap-2">{[{ name: "Identity match", state: document.status === "verified" ? "passed" : "pending" }, { name: "Document integrity", state: document.status === "verified" ? "passed" : "pending" }, { name: "Expiry check", state: document.status === "expired" ? "expired" : document.status === "expiring" ? "due soon" : "passed" }, { name: "Source confirmation", state: document.source }].map((item) => <div key={item.name} className="d-flex align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}><i className="bi bi-check2-circle" aria-hidden="true" style={{ color: item.state === "passed" ? "var(--brand-secondary)" : "var(--brand-warning)" }} /><span className="flex-grow-1" style={{ fontSize: "0.8125rem" }}>{item.name}</span><span className="wm-chip wm-chip--neutral">{item.state}</span></div>)}</div> : null}
      {tab === "audit" ? <div className="d-flex flex-column gap-2">{[{ at: document.issued, action: "Document issued / uploaded", actor: document.source }, { at: "22 Jan 2025 · 10:50 EAT", action: "WORKMO verification performed", actor: "Verification team" }, { at: document.expiry, action: "Expiry check", actor: "System" }].map((item) => <div key={item.action} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}><i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-primary)" }} /><div><div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{item.action}</div><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{item.actor} · {item.at}</div></div></div>)}</div> : null}
    </Overlay>
  );
}

/* 7. Employment drawer — 3 tabs */
export function EmploymentDrawer({ record, open, onClose }: { record: EmploymentRecord | null; open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<"placement" | "terms" | "application">("placement");
  useEffect(() => { if (open) setTab("placement"); }, [open, record?.id]);
  if (!record) return null;
  return (
    <Overlay open={open} onClose={onClose} title={record.role} subtitle={`${record.employer} · ${record.country}`} eyebrow="Employment profile" kind="drawer" size="drawer-wide" footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button><Link href="/app/employers" className="wm-btn wm-btn--outline wm-btn--sm">Employer terms</Link><Link href="/app/status" className="wm-btn wm-btn--primary wm-btn--sm">Application status</Link></>}>
      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Placement tabs">{[{ key: "placement" as const, label: "Placement" }, { key: "terms" as const, label: "Terms" }, { key: "application" as const, label: "Application" }].map((item) => <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(item.key)}>{item.label}</button>)}</div>
      {tab === "placement" ? <div className="row g-3">{[{ label: "Employer", value: record.employer }, { label: "Country", value: record.country }, { label: "Role", value: record.role }, { label: "Status", value: record.status }, { label: "Start", value: record.start }, { label: "End", value: record.end }].map((item) => <div className="col-6" key={item.label}><div className="wm-label">{item.label}</div><div style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{item.value}</div></div>)}</div> : null}
      {tab === "terms" ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Contract type</div><span className="wm-chip" style={chipStyle(record.contract === "Local First-Month" ? "--contract-local-first" : record.contract === "Half-Half" ? "--contract-half-half" : "--contract-total-cover")}>{record.contract}</span></div><div><div className="wm-label">Salary band (monthly)</div><div className="wm-num" style={{ fontSize: "1.125rem", fontWeight: 700 }}>{record.salaryBand}</div></div><p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Employment terms sync from the signed application. To correct a term, open a support ticket with the employer reference.</p></div> : null}
      {tab === "application" ? <div className="d-flex flex-column gap-2"><div className="wm-label">Application reference</div><div className="wm-num" style={{ fontWeight: 700 }}>{record.applicationRef}</div><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><p className="mb-0" style={{ fontSize: "0.8125rem" }}>Placement data is read-only here and synced from the application state machine.</p></div></div> : null}
    </Overlay>
  );
}

/* 8. Finance summary drawer — 3 tabs */
export function FinanceSummaryDrawer({ open, onClose, records }: { open: boolean; onClose: () => void; records: FinanceRecord[] }) {
  const [tab, setTab] = useState<"overview" | "activity" | "routing">("overview");
  useEffect(() => { if (open) setTab("overview"); }, [open]);
  return (
    <Overlay open={open} onClose={onClose} title="Finance profile" subtitle="Read-only account summary · manage transactions in Finance" eyebrow="Money summary" kind="drawer" size="drawer-wide" footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button><Link href="/finance" className="wm-btn wm-btn--primary wm-btn--sm">Open Finance <i className="bi bi-arrow-right" aria-hidden="true" /></Link></>}>
      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Finance tabs">{[{ key: "overview" as const, label: "Overview" }, { key: "activity" as const, label: "Activity" }, { key: "routing" as const, label: "Routing" }].map((item) => <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(item.key)}>{item.label}</button>)}</div>
      {tab === "overview" ? <div className="row g-2">{[{ label: "Wallet", value: kes(financeSummary.walletBalanceKes) }, { label: "Virtual account", value: kes(financeSummary.virtualBalanceKes) }, { label: "Active loan balance", value: kes(financeSummary.activeLoanBalanceKes) }, { label: "SOS fund", value: kes(financeSummary.sosFundKes) }].map((item) => <div className="col-6" key={item.label}><div className="wm-card p-3 h-100"><div className="wm-label">{item.label}</div><div className="wm-num" style={{ fontWeight: 700 }}>{item.value}</div></div></div>)}<div className="col-12"><div className="wm-card p-3"><div className="wm-label">Repayment model</div><div style={{ fontWeight: 600 }}>{financeSummary.repaymentModel}</div><div className="wm-muted" style={{ fontSize: "0.75rem" }}>Next due {financeSummary.nextDue}</div></div></div></div> : null}
      {tab === "activity" ? <div className="d-flex flex-column gap-2">{records.map((record) => <div key={record.id} className="d-flex align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}><i className="bi bi-arrow-left-right" aria-hidden="true" style={{ color: "var(--brand-primary)" }} /><div className="flex-grow-1"><div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{record.activity}</div><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{record.at} · {record.ref}</div></div><span className="wm-num" style={{ fontWeight: 600 }}>{kes(record.amountKes)}</span></div>)}</div> : null}
      {tab === "routing" ? <div className="d-flex flex-column gap-2"><div className="wm-card p-3"><div className="wm-label">Repayment route</div><div style={{ fontWeight: 600 }}>M-Pesa · +254 7•• ••• •78</div><div className="wm-muted" style={{ fontSize: "0.75rem" }}>Admin-gated — change via Account request.</div></div><div className="wm-card p-3"><div className="wm-label">Disbursement route</div><div style={{ fontWeight: 600 }}>Equity Bank · •••• 4412</div><div className="wm-muted" style={{ fontSize: "0.75rem" }}>Old route stays active until admin approves a change.</div></div><Link href="/app/account" className="wm-btn wm-btn--outline wm-btn--sm align-self-start">Open account settings</Link></div> : null}
    </Overlay>
  );
}

/* 9. Change request detail drawer — 3 tabs */
export function ChangeRequestDrawer({ request, open, onClose, onCancel }: { request: AccountChangeRequest | null; open: boolean; onClose: () => void; onCancel: () => void }) {
  const [tab, setTab] = useState<"overview" | "timeline" | "admin-note">("overview");
  useEffect(() => { if (open) setTab("overview"); }, [open, request?.id]);
  if (!request) return null;
  const cancelable = request.status === "submitted" || request.status === "under-review";
  return (
    <Overlay open={open} onClose={onClose} title={request.ref} subtitle={request.label} eyebrow="Account change request" kind="drawer" size="drawer-wide" footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button>{cancelable ? <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onCancel}>Cancel request</button> : null}<Link href="/app/support" className="wm-btn wm-btn--primary wm-btn--sm">Ask support</Link></>}>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3"><span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(request.status))}>{request.status.replace("-", " ")}</span><span className="wm-chip wm-chip--neutral">{request.label}</span><span className="wm-num ms-auto" style={{ fontSize: "0.75rem" }}>{request.sla}</span></div>
      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Request tabs">{[{ key: "overview" as const, label: "Overview" }, { key: "timeline" as const, label: "Timeline" }, { key: "admin-note" as const, label: "Admin note" }].map((item) => <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(item.key)}>{item.label}</button>)}</div>
      {tab === "overview" ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Current active value</div><div className="wm-num" style={{ fontWeight: 700 }}>{request.currentMasked}</div><div className="wm-muted mt-2" style={{ fontSize: "0.6875rem" }}>Requested value (masked)</div><div className="wm-num" style={{ fontWeight: 600 }}>{request.requestedMasked}</div></div><div><div className="wm-label">Reason</div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>{request.reason}</p></div><div className="d-flex flex-wrap gap-2"><span className="wm-chip wm-chip--neutral">Submitted {request.submittedAt}</span><span className="wm-chip wm-chip--neutral">Updated {request.updatedAt}</span></div><p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>The active phone/bank route does not change until admin approval.</p></div> : null}
      {tab === "timeline" ? <div className="d-flex flex-column gap-2">{request.timeline.map((item, index) => <div key={`${item.at}-${index}`} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}><i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-primary)" }} /><div><div style={{ fontSize: "0.8125rem" }}>{item.text}</div><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{item.actor} · {item.at}</div></div></div>)}</div> : null}
      {tab === "admin-note" ? <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label mb-1">WORKMO admin note</div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>{request.adminNote}</p></div> : null}
    </Overlay>
  );
}

/* 10. Cancel request confirm */
export function CancelRequestModal({ open, onClose, request, onConfirm }: { open: boolean; onClose: () => void; request: AccountChangeRequest | null; onConfirm: () => void }) {
  return (
    <Overlay open={open} onClose={onClose} title="Cancel change request?" subtitle={request?.ref} eyebrow="Confirmation" size="sm" footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Keep request</button><button type="button" className="wm-btn wm-btn--sos wm-btn--sm" onClick={onConfirm}>Cancel request</button></>}>
      <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Current route remains active</div><div className="wm-num" style={{ fontWeight: 600 }}>{request?.currentMasked}</div></div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>The admin review stops. You can open a new request any time.</p></div>
    </Overlay>
  );
}

/* 11. Recruiter attribution — 2 tabs */
export function RecruiterDrawer({ open, onClose, recruiter }: { open: boolean; onClose: () => void; recruiter: RecruiterAttribution }) {
  const [tab, setTab] = useState<"profile" | "commission">("profile");
  useEffect(() => { if (open) setTab("profile"); }, [open]);
  return (
    <Overlay open={open} onClose={onClose} title={recruiter.recruiterName} subtitle={`${recruiter.recruiterId} · ${recruiter.referralCode}`} eyebrow="Recruiter attribution · read-only" kind="drawer" size="drawer-wide" footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button><Link href="/recruiter" className="wm-btn wm-btn--primary wm-btn--sm">Recruiter dashboard</Link></>}>
      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Recruiter tabs">{[{ key: "profile" as const, label: "Attribution" }, { key: "commission" as const, label: "Commission history" }].map((item) => <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(item.key)}>{item.label}</button>)}</div>
      {tab === "profile" ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Recruited by</div><div style={{ fontWeight: 700, fontSize: "1.125rem" }}>{recruiter.recruiterName}</div><div className="wm-muted" style={{ fontSize: "0.8125rem" }}>{recruiter.source} · {recruiter.county}</div></div><div className="row g-2">{[{ label: "Recruiter ID", value: recruiter.recruiterId }, { label: "Referral code", value: recruiter.referralCode }, { label: "Recruited", value: recruiter.recruitedAt }, { label: "First placement fee", value: `${kes(recruiter.firstPlacementFeeKes)} · ${recruiter.firstPlacementStatus}` }, { label: "Recurring active-client fee", value: `${kes(recruiter.recurringFeeKes)} / month · ${recruiter.recurringStatus}` }].map((item) => <div className="col-12 col-sm-6" key={item.label}><div className="wm-label">{item.label}</div><div className="wm-num" style={{ fontSize: "0.8125rem" }}>{item.value}</div></div>)}</div><p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>{recruiter.note}</p></div> : null}
      {tab === "commission" ? <div className="table-responsive"><table className="wm-table"><thead><tr><th scope="col">Date</th><th scope="col">Event</th><th scope="col">Status</th><th scope="col">Commission</th></tr></thead><tbody>{recruiter.history.map((item) => <tr key={item.id}><td data-label="Date" className="wm-num" style={{ fontSize: "0.75rem" }}>{item.at}</td><td data-label="Event">{item.event}</td><td data-label="Status"><span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(item.status))}>{item.status}</span></td><td data-label="Commission" className="wm-num">{item.amountKes ? kes(item.amountKes) : "—"}</td></tr>)}</tbody></table></div> : null}
    </Overlay>
  );
}

/* 12. Export data wizard — 3 steps */
export function AccountExportWizard({ open, onClose, onExported }: { open: boolean; onClose: () => void; onExported: (ref: string) => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [scope, setScope] = useState<string[]>(["Profile", "Applications", "Documents"]);
  const [format, setFormat] = useState("ZIP archive");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setStep(1); setScope(["Profile", "Applications", "Documents"]); setFormat("ZIP archive"); } }, [open]);
  const options = ["Profile", "Applications", "Documents", "Finance & ledger", "Communications", "SOS incidents", "Consent log"];
  const toggle = (option: string) => setScope((current) => current.includes(option) ? current.filter((value) => value !== option) : [...current, option]);
  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/account/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scope }) });
      const payload = (await response.json()) as { ok: boolean; ref?: string; error?: string };
      if (!payload.ok) { toast.push(payload.error ?? "Export request failed.", "warn"); return; }
      const ref = payload.ref ?? "WM-DSR-000";
      onExported(ref); setStep(4); toast.push(`${ref} export request accepted (SIMULATED). No archive was created.`, "warn");
    } catch { toast.push("Export service unavailable.", "warn"); } finally { setBusy(false); }
  };
  return (
    <Overlay open={open} onClose={onClose} title={step === 4 ? "Data export requested" : "Export my personal data"} subtitle={step === 4 ? "Your request is recorded with a reference." : "Three steps · access right under the Data Protection Act 2019"} eyebrow="Privacy · data access" size="md" footer={step === 4 ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button> : <>{step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}{step < 3 ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button> : <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || scope.length === 0} onClick={submit}>{busy ? "Requesting…" : "Request export"}</button>}</>}>
      {step < 4 ? <><Stepper steps={["Select data", "Format", "Confirm"]} step={step} /><div className="d-flex flex-column gap-3">{step === 1 ? <div><span className="wm-label">Data to include</span><div className="d-flex flex-wrap gap-2 mt-1">{options.map((option) => <button key={option} type="button" className={`wm-btn wm-btn--sm ${scope.includes(option) ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => toggle(option)} aria-pressed={scope.includes(option)}>{option}</button>)}</div></div> : null}{step === 2 ? <div><label className="wm-label" htmlFor="account-export-format">Format</label><select id="account-export-format" className="form-select mt-1" value={format} onChange={(event) => setFormat(event.target.value)}><option>ZIP archive</option><option>PDF bundle</option><option>JSON</option></select><div className="wm-card p-3 mt-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Delivery</div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>Ready within 24 hours, then available in your Documents vault for 7 days.</p></div></div> : null}{step === 3 ? <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Review export</div><div className="d-flex flex-wrap gap-1 mt-1">{scope.map((option) => <span key={option} className="wm-chip wm-chip--neutral">{option}</span>)}</div><p className="mb-0 mt-2" style={{ fontSize: "0.8125rem" }}>Your request is audit-logged. No file is generated in this demo build.</p><span className="wm-sim-badge mt-2">SIMULATED EXPORT</span></div> : null}</div></> : <div className="wm-card p-3" style={{ background: "rgba(21,101,216,0.06)" }}><div className="wm-label">Request reference</div><div className="wm-num" style={{ fontWeight: 700 }}>WM-DSR-{new Date().getFullYear()}- queued</div><p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>Open Data &amp; Privacy in your account to see status. <span className="wm-sim-badge">SIMULATED</span></p></div>}
    </Overlay>
  );
}

/* 13. Consent + DPA drawer — 2 tabs */
export function AccountConsentDrawer({ open, onClose, consent, onToggle }: { open: boolean; onClose: () => void; consent: ConsentRecord[]; onToggle: (id: string, status: "granted" | "withdrawn") => void }) {
  const [tab, setTab] = useState<"consent" | "rights">("consent");
  useEffect(() => { if (open) setTab("consent"); }, [open]);
  return (
    <Overlay open={open} onClose={onClose} title="Consent & data rights" subtitle="Manage purposes and understand your rights under Kenya's DPA 2019." eyebrow="Privacy" kind="drawer" size="drawer-wide" footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}>
      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Privacy tabs">{[{ key: "consent" as const, label: "Consent log" }, { key: "rights" as const, label: "DPA rights" }].map((item) => <button key={item.key} type="button" role="tab" aria-selected={tab === item.key} className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(item.key)}>{item.label}</button>)}</div>
      {tab === "consent" ? <div className="table-responsive"><table className="wm-table"><thead><tr><th scope="col">Purpose</th><th scope="col">Basis</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead><tbody>{consent.map((record) => <tr key={record.id}><td data-label="Purpose"><strong>{record.purpose}</strong><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{record.scope}</div></td><td data-label="Basis">{record.basis}</td><td data-label="Status"><span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(record.status))}>{record.status}</span></td><td data-label="Action"><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onToggle(record.id, record.status === "granted" ? "withdrawn" : "granted")}>{record.status === "granted" ? "Withdraw" : "Grant"}</button></td></tr>)}</tbody></table></div> : null}
      {tab === "rights" ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Your rights</div><ul className="mb-0 ps-3 mt-1" style={{ fontSize: "0.8125rem" }}><li>Access and receive a copy of your personal data.</li><li>Correct inaccurate or incomplete data.</li><li>Withdraw consent where processing is consent-based.</li><li>Request deletion subject to 7-year finance/SOS retention duties.</li><li>Complain to the Office of the Data Protection Commissioner.</li></ul></div><div className="wm-label">Controller · WORKMO Ltd · Nairobi · DPA 2019</div><div className="d-flex flex-wrap gap-2"><Link href="/policies" className="wm-btn wm-btn--outline wm-btn--sm">Privacy policy</Link><Link href="/app/support" className="wm-btn wm-btn--outline wm-btn--sm">Ask the privacy desk</Link></div></div> : null}
    </Overlay>
  );
}

/* 14. Freeze account — 4 steps */
export function FreezeAccountWizard({ open, onClose, onSubmitted }: { open: boolean; onClose: () => void; onSubmitted: (request: AccountChangeRequest) => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("482913");
  const [reason, setReason] = useState("I lost my phone while travelling and want to pause new disbursements.");
  const [ack, setAck] = useState(false);
  const [result, setResult] = useState<AccountChangeRequest | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setStep(1); setOtp("482913"); setReason("I lost my phone while travelling and want to pause new disbursements."); setAck(false); setResult(null); } }, [open]);
  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/account/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "freeze", reason, otp }) });
      const payload = (await response.json()) as { ok: boolean; request?: AccountChangeRequest; error?: string };
      if (!payload.ok || !payload.request) { toast.push(payload.error ?? "Freeze request failed.", "warn"); return; }
      setResult(payload.request); onSubmitted(payload.request); toast.push(`${payload.request.ref} submitted for admin review. Account remains active until approved.`, "warn"); setStep(5);
    } catch { toast.push("Could not reach the account service.", "warn"); } finally { setBusy(false); }
  };
  return (
    <Overlay open={open} onClose={onClose} title={result ? "Freeze request submitted" : "Freeze my account"} subtitle={result ? result.ref : "Pauses new activity after admin approval; repayments continue"} eyebrow="Danger zone · freeze" size="md" footer={result ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button> : <>{step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}{step < 4 ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button> : <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" disabled={!ack || busy} onClick={submit}>{busy ? "Submitting…" : "Request freeze"}</button>}</>}>
      {result ? <div className="wm-card p-3" style={{ background: "rgba(245,158,11,0.08)" }}><div className="wm-label">Admin-gated request</div><div className="wm-num" style={{ fontWeight: 700 }}>{result.ref}</div><p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>New loans and disbursements pause only after approval. Scheduled repayments remain active.</p><span className="wm-sim-badge mt-2">SIMULATED · NO ACCOUNT STATE CHANGED</span></div> : <><Stepper steps={["Impact", "OTP", "Reason", "Confirm"]} step={step} tone="--brand-warning" />{step === 1 ? <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">During a freeze</div><ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem" }}><li>No new applications, loans or disbursements.</li><li>Existing repayments continue on schedule.</li><li>Unfreeze request can be submitted at any time.</li><li>Admin review is required within one working day.</li></ul></div> : null}{step === 2 ? <div><label className="wm-label" htmlFor="freeze-otp">6-digit OTP to your registered mobile</label><input id="freeze-otp" className="form-control mt-1 wm-num" style={{ letterSpacing: "0.35em", fontSize: "1.125rem" }} value={otp} maxLength={6} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} /><span className="wm-sim-badge mt-2">SIMULATED OTP</span></div> : null}{step === 3 ? <div><label className="wm-label" htmlFor="freeze-reason">Reason for freeze (min 20 characters)</label><textarea id="freeze-reason" className="form-control mt-1" rows={4} value={reason} onChange={(event) => setReason(event.target.value)} /></div> : null}{step === 4 ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Review</div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>{reason}</p></div><label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}><input className="mt-1" type="checkbox" checked={ack} onChange={(event) => setAck(event.target.checked)} />I understand the current M-Pesa and bank routes remain active for existing repayments.</label></div> : null}</>}</Overlay>
  );
}

/* 15. Delete-account wizard — 5 steps */
export function DeleteAccountWizard({ open, onClose, onSubmitted }: { open: boolean; onClose: () => void; onSubmitted: (request: AccountChangeRequest) => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("482913");
  const [reason, setReason] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AccountChangeRequest | null>(null);
  useEffect(() => { if (open) { setStep(1); setOtp("482913"); setReason(""); setConfirmation(""); setAck(false); setResult(null); } }, [open]);
  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/account/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "close", reason, otp, confirmation }) });
      const payload = (await response.json()) as { ok: boolean; request?: AccountChangeRequest; error?: string };
      if (!payload.ok || !payload.request) { toast.push(payload.error ?? "Closure request failed.", "warn"); return; }
      setResult(payload.request); onSubmitted(payload.request); toast.push(`${payload.request.ref} submitted. 7-day cooling-off and admin review apply.`, "warn"); setStep(6);
    } catch { toast.push("Could not reach the account service.", "warn"); } finally { setBusy(false); }
  };
  return (
    <Overlay open={open} onClose={onClose} title={result ? "Closure request submitted" : "Close my account"} subtitle={result ? result.ref : "Irreversible after admin approval · 7-day cooling-off"} eyebrow="Danger zone · account closure" size="md" footer={result ? <><Link href="/app/support" className="wm-btn wm-btn--outline wm-btn--sm">Talk to support</Link><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button></> : <>{step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}{step < 5 ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={step === 2 && otp.replace(/\D/g, "").length !== 6} onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button> : <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" disabled={!ack || reason.trim().length < 20 || confirmation.trim().toUpperCase() !== "CLOSE MY ACCOUNT" || busy} onClick={submit}>{busy ? "Submitting…" : "Submit closure request"}</button>}</>}>
      {result ? <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "rgba(220,38,38,0.07)", borderColor: "rgba(220,38,38,0.3)" }}><div className="wm-label">7-day cooling-off period</div><div className="wm-num" style={{ fontWeight: 700 }}>{result.ref}</div><p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>An admin reviews the request. You can cancel it during the cooling-off period. Finance and SOS records required by law are retained for 7 years.</p></div><span className="wm-sim-badge">SIMULATED · ACCOUNT REMAINS ACTIVE</span></div> : <><Stepper steps={["Consequences", "OTP", "Reason", "Type phrase", "Confirm"]} step={step} tone="--brand-sos" />{step === 1 ? <div className="wm-card p-3" style={{ background: "rgba(220,38,38,0.06)" }}><div className="wm-label">Before closing</div><ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem" }}><li>You lose access to jobs, wallet and in-app statements.</li><li>Outstanding loans remain due and must be settled.</li><li>Finance and SOS records are retained for 7 years under DPA/financial rules.</li><li>Admin review and a 7-day cooling-off apply.</li></ul></div> : null}{step === 2 ? <div><label className="wm-label" htmlFor="delete-otp">6-digit OTP to your registered mobile</label><input id="delete-otp" className="form-control mt-1 wm-num" style={{ letterSpacing: "0.35em", fontSize: "1.125rem" }} value={otp} maxLength={6} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} /><span className="wm-sim-badge mt-2">SIMULATED OTP</span></div> : null}{step === 3 ? <div><label className="wm-label" htmlFor="delete-reason">Why are you closing the account? (min 20 characters)</label><textarea id="delete-reason" className="form-control mt-1" rows={4} value={reason} onChange={(event) => setReason(event.target.value)} /></div> : null}{step === 4 ? <div><label className="wm-label" htmlFor="delete-confirm">Type CLOSE MY ACCOUNT</label><input id="delete-confirm" className="form-control mt-1" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /><div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>This checks you understand the request. It does not instantly delete records.</div></div> : null}{step === 5 ? <div className="d-flex flex-column gap-3"><label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}><input className="mt-1" type="checkbox" checked={ack} onChange={(event) => setAck(event.target.checked)} />I understand this is a request, not an instant deletion. I can withdraw during the 7-day cooling-off period.</label><span className="wm-sim-badge">SIMULATED REQUEST · NO DELETION PERFORMED</span></div> : null}</>}</Overlay>
  );
}

/* 16. Audit event detail */
export function AccountAuditModal({ open, onClose, entry }: { open: boolean; onClose: () => void; entry: { id: string; at: string; actor: string; action: string; detail: string } | null }) {
  if (!entry) return null;
  return (
    <Overlay open={open} onClose={onClose} title={entry.action} subtitle={`${entry.at} · ${entry.actor}`} eyebrow="Account audit" size="sm" footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}>
      <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label mb-1">Detail</div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>{entry.detail}</p><div className="wm-num wm-muted mt-2" style={{ fontSize: "0.6875rem" }}>Audit ID · {entry.id}</div></div>
      <p className="mb-0 mt-3 wm-muted" style={{ fontSize: "0.75rem" }}>Account audit entries are append-only. Corrections are recorded as new events.</p>
    </Overlay>
  );
}

/* 17. OTP help */
export function OtpHelpModal({ open, onClose, destination }: { open: boolean; onClose: () => void; destination: string }) {
  const toast = useToast();
  return (
    <Overlay open={open} onClose={onClose} title="OTP help" subtitle={`Code sent to ${destination}`} eyebrow="Verification" size="sm" footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}>
      <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">Troubleshooting</div><ul className="mb-0 ps-3 mt-1" style={{ fontSize: "0.8125rem" }}><li>Check the current SIM is active and has network coverage.</li><li>Wait 60 seconds before requesting a resend.</li><li>Never share an OTP with an employer, recruiter or caller.</li></ul></div><button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={() => toast.push("SIMULATED OTP resend requested.", "info")}>Resend OTP</button><Link href="/app/support" className="wm-btn wm-btn--ghost wm-btn--sm align-self-start">Contact support</Link></div>
    </Overlay>
  );
}

/* 17. DPA 2019 privacy detail */
export function PrivacyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Your data and privacy rights"
      subtitle="WORKMO Ltd · Data Protection Act 2019 · Office of the Data Protection Commissioner"
      eyebrow="Privacy & data"
      size="md"
      footer={
        <>
          <Link href="/policies" className="wm-btn wm-btn--outline wm-btn--sm">Full privacy policy</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        {privacyFacts.map((fact) => (
          <div key={fact.label} className="d-flex flex-wrap align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <span className="wm-label" style={{ minWidth: 120 }}>{fact.label}</span>
            <span className="flex-grow-1" style={{ fontSize: "0.8125rem" }}>{fact.value}</span>
          </div>
        ))}
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label mb-1">Your rights</div>
          <p className="mb-0" style={{ fontSize: "0.8125rem" }}>Request access, correction, portability or deletion. Finance and SOS records may be retained for 7 years where the law requires it. We never sell your personal data.</p>
        </div>
        <Link href="/app/support" className="wm-btn wm-btn--ghost wm-btn--sm align-self-start px-0">Ask the privacy desk <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
      </div>
    </Overlay>
  );
}

/* 18. Account help / routing safety */
export function RoutingSafetyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Overlay open={open} onClose={onClose} title="Why money routes are admin-gated" subtitle="Protecting your salary, disbursements and repayments." eyebrow="Security control" size="md" footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Understood</button>}>
      <div className="d-flex flex-column gap-3"><div className="wm-card p-3" style={{ background: "var(--surface-2)" }}><div className="wm-label">The risk</div><p className="mb-0" style={{ fontSize: "0.8125rem" }}>A silent phone or bank change can redirect your loan disbursement or leave a repayment mandate pointed at the wrong person.</p></div><div className="d-flex flex-column gap-2">{["Your current route stays active until approval.", "An OTP must arrive on the number already on file.", "Finance + verification admins provide a 4-eyes check.", "Every before/after value is masked in the audit log."].map((item) => <div key={item} className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}><i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />{item}</div>)}</div></div>
    </Overlay>
  );
}
