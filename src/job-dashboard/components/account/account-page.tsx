"use client";

import Link from "@/compat/link";
import { useMemo, useState } from "react";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  AccountAuditModal,
  AccountConsentDrawer,
  AccountExportWizard,
  AccountPinWizard,
  BankChangeWizard,
  CancelRequestModal,
  ChangeRequestDrawer,
  DeleteAccountWizard,
  EmploymentDrawer,
  FinanceSummaryDrawer,
  FreezeAccountWizard,
  KycDetailDrawer,
  MobileChangeWizard,
  OtpHelpModal,
  PrivacyModal,
  ProfileEditWizard,
  ProfilePhotoModal,
  RecruiterDrawer,
  RoutingSafetyModal,
} from "@/job-dashboard/components/account/account-overlays";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  employmentHistory as employmentHistorySeed,
  financeSummary as financeSummarySeed,
  kycDocuments as kycDocumentSeed,
  moneyRouting,
  recruiterAttribution as recruiterSeed,
  type AccountAudit,
  type AccountChangeRequest,
  type EmploymentRecord,
  type KycDocument,
  type WorkerProfile,
} from "@/job-dashboard/data/account";
import { privacyFacts } from "@/job-dashboard/data/settings";
import type { ConsentRecord } from "@/job-dashboard/data/settings";

const requestTone = (status: string) =>
  status === "approved" ? "--brand-secondary" : status === "rejected" ? "--brand-danger" : status === "cancelled" ? "--app-saved" : status === "under-review" ? "--brand-warning" : "--brand-primary";

const employmentTone = (status: string) =>
  status === "working" ? "--brand-secondary" : status === "secured" ? "--brand-primary" : status === "verification" ? "--brand-warning" : "--app-completed";

const statusTone = (status: string) =>
  status === "completed" || status === "paid" || status === "approved" ? "--brand-secondary" : status === "pending" || status === "submitted" ? "--brand-warning" : status === "rejected" ? "--brand-danger" : "--brand-primary";

export function AccountPage({
  initialProfile,
  requests: initialRequests,
  audit: initialAudit,
  consent: initialConsent,
  source,
}: {
  initialProfile: WorkerProfile;
  requests: AccountChangeRequest[];
  audit: AccountAudit[];
  consent: ConsentRecord[];
  source: "database" | "mock";
}) {
  const toast = useToast();
  const [profile, setProfile] = useState(initialProfile);
  const [requests, setRequests] = useState<AccountChangeRequest[]>(initialRequests);
  const [audit, setAudit] = useState<AccountAudit[]>(initialAudit);
  const [consent, setConsent] = useState<ConsentRecord[]>(initialConsent);
  const [kycDocs] = useState<KycDocument[]>(kycDocumentSeed);
  const [employments] = useState<EmploymentRecord[]>(employmentHistorySeed);

  const [profileOpen, setProfileOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [kycTarget, setKycTarget] = useState<KycDocument | null>(null);
  const [employmentTarget, setEmploymentTarget] = useState<EmploymentRecord | null>(null);
  const [financeOpen, setFinanceOpen] = useState(false);
  const [requestTarget, setRequestTarget] = useState<AccountChangeRequest | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AccountChangeRequest | null>(null);
  const [recruiterOpen, setRecruiterOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [routingHelpOpen, setRoutingHelpOpen] = useState(false);
  const [otpHelpOpen, setOtpHelpOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<AccountAudit | null>(null);

  const currentPlacement = employments.find((item) => item.id === "er-01") ?? employments[0];
  const financeSummary = financeSummarySeed;
  const recruiter = recruiterSeed;
  const pendingRequests = requests.filter((request) => request.status === "submitted" || request.status === "under-review");
  const currentKycCount = kycDocs.filter((document) => document.status === "verified").length;
  const expiredDocs = kycDocs.filter((document) => document.status === "expired" || document.status === "expiring").length;
  const latestRequest = pendingRequests[0];

  const profileFields = useMemo(
    () => [
      { label: "Legal name", value: profile.legalName, icon: "bi-person-vcard" },
      { label: "Preferred name", value: profile.preferredName, icon: "bi-person" },
      { label: "Date of birth", value: profile.dateOfBirth, icon: "bi-calendar3" },
      { label: "Gender", value: profile.gender, icon: "bi-person-standing" },
      { label: "National ID", value: profile.nationalIdMasked, icon: "bi-card-text" },
      { label: "Passport", value: profile.passportMasked, icon: "bi-passport" },
      { label: "County & sub-county", value: `${profile.county} · ${profile.subCounty}`, icon: "bi-geo-alt" },
      { label: "Current address", value: profile.address, icon: "bi-house" },
      { label: "Email", value: profile.email, icon: "bi-envelope" },
      { label: "Next of kin", value: `${profile.nextOfKinName} · ${profile.nextOfKinRelation} · ${profile.nextOfKinPhoneMasked}`, icon: "bi-people" },
    ],
    [profile],
  );

  const pushAudit = (action: string, detail: string) => {
    setAudit((current) => [{ id: `aa-${Date.now()}`, at: "just now · EAT", actor: "Oscar Kipkania", action, detail }, ...current]);
  };

  const createRequest = (request: AccountChangeRequest) => {
    setRequests((current) => [request, ...current]);
    pushAudit(`${request.label} change requested`, `${request.ref} · ${request.requestedMasked}`);
  };

  const cancelRequest = async () => {
    if (!cancelTarget) return;
    try {
      const response = await fetch("/api/account/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: cancelTarget.ref }),
      });
      const payload = (await response.json()) as { ok: boolean; request?: AccountChangeRequest; error?: string };
      if (!payload.ok) {
        toast.push(payload.error ?? "Could not cancel that request.", "warn");
        return;
      }
      if (payload.request) setRequests((current) => current.map((request) => request.ref === payload.request?.ref ? payload.request as AccountChangeRequest : request));
      pushAudit("Account change request cancelled", cancelTarget.ref);
      toast.push(`${cancelTarget.ref} cancelled. Current route remains active.`, "success");
    } catch {
      toast.push("Request service unavailable. Try again.", "warn");
    } finally {
      setCancelTarget(null);
    }
  };

  const profileSave = async (values: Omit<WorkerProfile, "id" | "nationalIdMasked" | "passportMasked" | "photoInitials" | "mobileMasked" | "nextOfKinPhoneMasked" | "kycStatus" | "profileUpdatedAt">) => {
    const response = await fetch("/api/account/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const payload = (await response.json()) as { ok: boolean; profile?: WorkerProfile; error?: string };
    if (!payload.ok || !payload.profile) {
      toast.push(payload.error ?? "Profile could not be saved.", "warn");
      return;
    }
    setProfile(payload.profile);
    pushAudit("Identity profile updated", Object.keys(values).join(", "));
  };

  const markConsent = async (id: string, status: "granted" | "withdrawn") => {
    setConsent((current) => current.map((record) => record.id === id ? { ...record, status } : record));
    try {
      await fetch("/api/settings/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
    } catch {
      // Reflect in this session; server may be unavailable.
    }
    pushAudit("Consent updated", `${id} → ${status}`);
    toast.push(`Consent ${status}.`, status === "granted" ? "success" : "info");
  };

  const latestAccountAudit = audit.slice(0, 10);

  return (
    <div className="page-app-account">
      {/* S1 — IDENTITY ------------------------------------------------ */}
      <section className="wm-section wm-reveal wm-account-hero" aria-labelledby="account-heading">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div className="d-flex align-items-start gap-3">
            <button type="button" className="wm-avatar wm-avatar--lg wm-account-avatar" onClick={() => setPhotoOpen(true)} aria-label="Change profile photo">
              {profile.photoInitials}
              <span className="wm-avatar-edit"><i className="bi bi-camera" aria-hidden="true" /></span>
            </button>
            <div>
              <div className="wm-label mb-1">J-15 · Account &amp; identity</div>
              <h1 id="account-heading" style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)", margin: 0 }}>
                {profile.preferredName}&apos;s account
              </h1>
              <p className="mb-2 mt-1" style={{ color: "var(--text-secondary)" }}>
                {profile.legalName} · {profile.county} · {profile.id}
              </p>
              <div className="d-flex flex-wrap gap-2">
                <span className="wm-chip wm-chip--dot" style={chipStyle(profile.kycStatus === "verified" ? "--brand-secondary" : "--brand-warning")}>
                  <i className="bi bi-patch-check" aria-hidden="true" />
                  KYC {profile.kycStatus}
                </span>
                <span className="wm-chip wm-chip--neutral">Profile updated {profile.profileUpdatedAt}</span>
                <span className="wm-chip wm-chip--neutral">{source === "database" ? "Synced to account record" : "Session data"}</span>
              </div>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--primary" onClick={() => setProfileOpen(true)}>
              <i className="bi bi-pencil-square" aria-hidden="true" />
              Edit identity
            </button>
            <Link href="/app/documents" className="wm-btn wm-btn--outline">
              <i className="bi bi-folder2-open" aria-hidden="true" />
              My documents
            </Link>
            <button type="button" className="wm-btn wm-btn--ghost" onClick={() => setRoutingHelpOpen(true)}>
              <i className="bi bi-shield-lock" aria-hidden="true" />
              Routing safety
            </button>
          </div>
        </div>

        <div className="wm-kpi-row mt-4">
          <div className="wm-kpi"><div className="wm-kpi-label">Identity checks passed</div><div className="wm-kpi-value"><CountUp value={currentKycCount} /> / {kycDocs.length}</div><div className="wm-kpi-note">National ID, selfie and name match</div></div>
          <div className="wm-kpi"><div className="wm-kpi-label">Pending change requests</div><div className="wm-kpi-value"><CountUp value={pendingRequests.length} /></div><div className="wm-kpi-note">Old payment routes remain active</div></div>
          <div className="wm-kpi"><div className="wm-kpi-label">Current placement</div><div className="wm-kpi-value" style={{ fontSize: "1.125rem" }}>{currentPlacement.country}</div><div className="wm-kpi-note">{currentPlacement.employer}</div></div>
          <div className="wm-kpi"><div className="wm-kpi-label">Wallet + virtual account</div><div className="wm-kpi-value">{kes(financeSummary.walletBalanceKes + financeSummary.virtualBalanceKes)}</div><div className="wm-kpi-note">Read-only · manage in Finance</div></div>
        </div>
      </section>

      {/* S1 — IDENTITY DETAILS ---------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="identity-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="identity-heading"><i className="bi bi-person-vcard" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />Identity details</h2>
            <p className="wm-section-sub">Self-editable profile fields. Verified ID and passport numbers are read-only.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setProfileOpen(true)}><i className="bi bi-pencil" aria-hidden="true" />Edit profile</button>
        </div>
        <div className="row g-3">
          {profileFields.map((field) => (
            <div className="col-12 col-sm-6 col-xl-4" key={field.label}>
              <div className="wm-card p-3 h-100 d-flex align-items-start gap-2">
                <i className={`bi ${field.icon}`} aria-hidden="true" style={{ color: "var(--brand-primary)", marginTop: 2 }} />
                <div className="flex-grow-1" style={{ minWidth: 0 }}><div className="wm-label">{field.label}</div><div style={{ fontSize: "0.8125rem", fontWeight: 600, overflowWrap: "anywhere" }}>{field.value}</div></div>
                {field.label === "National ID" || field.label === "Passport" ? <span className="wm-chip wm-chip--neutral">locked</span> : null}
              </div>
            </div>
          ))}
        </div>
        <div className="d-flex flex-wrap gap-2 mt-3">
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPhotoOpen(true)}><i className="bi bi-camera" aria-hidden="true" />Change photo</button>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setOtpHelpOpen(true)}><i className="bi bi-question-circle" aria-hidden="true" />Why is ID locked?</button>
          <span className="wm-muted align-self-center" style={{ fontSize: "0.6875rem" }}>Changes are audit-logged · {profile.profileUpdatedAt}</span>
        </div>
      </section>

      {/* S2 — CONTACT & MONEY-ROUTING ------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="routing-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="routing-heading"><i className="bi bi-lock" aria-hidden="true" style={{ color: "var(--brand-warning)" }} />Contact &amp; money routing</h2>
            <p className="wm-section-sub">Payment destinations are admin-gated to prevent silent redirection. Existing routes stay active until approval.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setRoutingHelpOpen(true)}><i className="bi bi-info-circle" aria-hidden="true" />Why locked?</button>
        </div>
        <div className="wm-route-grid">
          <article className="wm-route-card">
            <div className="d-flex align-items-center gap-2"><span className="wm-route-icon" style={{ color: "var(--brand-secondary)" }}><i className="bi bi-phone" aria-hidden="true" /></span><div><div className="wm-label">M-Pesa repayment &amp; disbursement</div><div style={{ fontWeight: 700, fontSize: "1rem" }}>{moneyRouting.mobileMasked}</div></div><span className="wm-chip wm-chip--dot ms-auto" style={chipStyle("--brand-warning")}>admin-gated</span></div>
            <div className="d-flex flex-wrap gap-2 mt-3"><span className="wm-chip wm-chip--neutral">Name match · {moneyRouting.mpesaName}</span><span className="wm-chip wm-chip--neutral">Paybill 400200</span></div>
            <div className="d-flex flex-wrap gap-2 mt-3"><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setMobileOpen(true)}>Request number change <i className="bi bi-arrow-right" aria-hidden="true" /></button><span className="wm-muted align-self-center" style={{ fontSize: "0.6875rem" }}>Current line remains active</span></div>
          </article>
          <article className="wm-route-card">
            <div className="d-flex align-items-center gap-2"><span className="wm-route-icon" style={{ color: "var(--brand-primary)" }}><i className="bi bi-bank" aria-hidden="true" /></span><div><div className="wm-label">Bank EFT payout</div><div style={{ fontWeight: 700, fontSize: "1rem" }}>{moneyRouting.bankName} · {moneyRouting.bankAccountMasked}</div></div><span className="wm-chip wm-chip--dot ms-auto" style={chipStyle("--brand-warning")}>admin-gated</span></div>
            <div className="d-flex flex-wrap gap-2 mt-3"><span className="wm-chip wm-chip--neutral">{moneyRouting.bankAccountName}</span><span className="wm-chip wm-chip--neutral">{moneyRouting.bankBranch}</span></div>
            <div className="d-flex flex-wrap gap-2 mt-3"><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setBankOpen(true)}>Request bank change <i className="bi bi-arrow-right" aria-hidden="true" /></button><span className="wm-muted align-self-center" style={{ fontSize: "0.6875rem" }}>Two-admin review</span></div>
          </article>
          <article className="wm-route-card wm-route-card--readonly">
            <div className="d-flex align-items-center gap-2"><span className="wm-route-icon" style={{ color: "var(--brand-info)" }}><i className="bi bi-credit-card-2-front" aria-hidden="true" /></span><div><div className="wm-label">WORKMO virtual account</div><div style={{ fontWeight: 700, fontSize: "0.9375rem" }}>{moneyRouting.virtualBank}</div></div><span className="wm-chip" style={chipStyle("--brand-secondary")}>read-only</span></div>
            <div className="wm-num mt-2" style={{ fontSize: "1rem", fontWeight: 700 }}>{moneyRouting.virtualAccountMasked}</div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Account name · {moneyRouting.virtualAccountName}</div>
            <Link href="/finance/account" className="wm-btn wm-btn--outline wm-btn--sm mt-3">Open virtual account <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
          </article>
          <article className="wm-route-card">
            <div className="d-flex align-items-center gap-2"><span className="wm-route-icon" style={{ color: "var(--brand-accent)" }}><i className="bi bi-shield-lock" aria-hidden="true" /></span><div><div className="wm-label">Wallet PIN</div><div style={{ fontWeight: 700, fontSize: "1rem" }}>•••• · {moneyRouting.walletPinState === "set" ? "set" : "reset required"}</div></div><span className="wm-chip wm-chip--neutral">4-eyes</span></div>
            <p className="wm-muted mt-2 mb-0" style={{ fontSize: "0.75rem" }}>Separate from login password. Finance admin co-sign is required.</p>
            <div className="d-flex flex-wrap gap-2 mt-3"><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPinOpen(true)}>Request PIN change</button><Link href="/finance/wallet" className="wm-btn wm-btn--ghost wm-btn--sm">Wallet <i className="bi bi-arrow-right" aria-hidden="true" /></Link></div>
          </article>
        </div>
        <div className="wm-route-warning mt-3"><i className="bi bi-shield-check" aria-hidden="true" /><div><strong style={{ fontSize: "0.8125rem" }}>Your old route stays active until approval.</strong><p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>An OTP goes to the current registered number. Finance and verification staff review every change; both before/after values are masked in the audit log.</p></div></div>
      </section>

      {/* S3 — KYC & VERIFICATION ------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="kyc-heading">
        <div className="wm-section-head">
          <div><h2 className="wm-section-title" id="kyc-heading"><i className="bi bi-patch-check" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />KYC &amp; verification</h2><p className="wm-section-sub">Identity, document checks and clearance status. Expiring items stay visible before they block a placement.</p></div>
          <div className="d-flex flex-wrap gap-2"><span className="wm-chip" style={chipStyle("--brand-secondary")}>{currentKycCount} verified</span><span className="wm-chip" style={chipStyle("--brand-warning")}>{expiredDocs} action required</span><Link href="/app/documents" className="wm-btn wm-btn--outline wm-btn--sm">Open vault</Link></div>
        </div>
        <div className="row g-2 mb-3">
          {[{ label: "Identity", value: "Verified", icon: "bi-person-check", tone: "--brand-secondary" }, { label: "Passport", value: profile.passportMasked, icon: "bi-passport", tone: "--brand-primary" }, { label: "Police clearance", value: "Expired · renew", icon: "bi-file-earmark-exclamation", tone: "--brand-warning" }, { label: "Saudi clearance", value: "Under procurement", icon: "bi-globe-asia-australia", tone: "--brand-info" }].map((item) => <div className="col-12 col-sm-6 col-xl-3" key={item.label}><div className="wm-card p-3 h-100"><i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: `var(${item.tone})` }} /><div className="wm-label mt-1">{item.label}</div><div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{item.value}</div></div></div>)}
        </div>
        <div className="table-responsive"><table className="wm-table align-middle"><caption className="visually-hidden">Identity and clearance documents</caption><thead><tr><th scope="col">Document</th><th scope="col">Type</th><th scope="col">Status</th><th scope="col">Expiry</th><th scope="col">Source</th><th scope="col">Actions</th></tr></thead><tbody>{kycDocs.map((document) => <tr key={document.id}><td data-label="Document"><div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{document.name}</div><div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>{document.ref}</div></td><td data-label="Type">{document.type}</td><td data-label="Status"><span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(document.status))}>{document.status.replace("-", " ")}</span></td><td data-label="Expiry" className="wm-num" style={{ fontSize: "0.75rem" }}>{document.expiry}</td><td data-label="Source">{document.source}</td><td data-label="Actions"><div className="d-flex justify-content-end"><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setKycTarget(document)}>Details</button></div></td></tr>)}</tbody></table></div>
      </section>

      {/* S4 — EMPLOYMENT PROFILE ------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="employment-heading">
        <div className="wm-section-head"><div><h2 className="wm-section-title" id="employment-heading"><i className="bi bi-briefcase" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />Employment profile</h2><p className="wm-section-sub">Current placement and contract terms sync from application state.</p></div><Link href="/app/status" className="wm-btn wm-btn--outline wm-btn--sm">Application status <i className="bi bi-arrow-right" aria-hidden="true" /></Link></div>
        <div className="wm-current-placement p-3 mb-3">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-2"><div><div className="wm-label">Current placement · {currentPlacement.applicationRef}</div><h3 style={{ fontSize: "1.0625rem", margin: "4px 0 2px" }}>{currentPlacement.role}</h3><div className="wm-muted" style={{ fontSize: "0.8125rem" }}>{currentPlacement.employer} · {currentPlacement.country}</div></div><span className="wm-chip wm-chip--dot" style={chipStyle("--brand-secondary")}>working</span></div>
          <div className="row g-2 mt-2">{[{ label: "Salary band", value: currentPlacement.salaryBand }, { label: "Contract", value: currentPlacement.contract }, { label: "Start date", value: currentPlacement.start }, { label: "Expected end", value: currentPlacement.end }].map((item) => <div className="col-6 col-xl-3" key={item.label}><div className="wm-label">{item.label}</div><div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{item.value}</div></div>)}</div>
          <div className="d-flex flex-wrap gap-2 mt-3"><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setEmploymentTarget(currentPlacement)}>Placement details</button><Link href="/app/employers" className="wm-btn wm-btn--ghost wm-btn--sm">Employer terms</Link><Link href="/app/contracts" className="wm-btn wm-btn--ghost wm-btn--sm">Contract details</Link></div>
        </div>
        <div className="table-responsive"><table className="wm-table align-middle"><caption className="visually-hidden">Employment and placement history</caption><thead><tr><th scope="col">Role / employer</th><th scope="col">Country</th><th scope="col">Salary band</th><th scope="col">Contract</th><th scope="col">Period</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead><tbody>{employments.map((record) => <tr key={record.id}><td data-label="Role / employer"><div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{record.role}</div><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{record.employer} · {record.applicationRef}</div></td><td data-label="Country">{record.country}</td><td data-label="Salary band" className="wm-num" style={{ fontSize: "0.75rem" }}>{record.salaryBand}</td><td data-label="Contract"><span className="wm-chip wm-chip--neutral">{record.contract}</span></td><td data-label="Period" className="wm-num" style={{ fontSize: "0.75rem" }}>{record.start} – {record.end}</td><td data-label="Status"><span className="wm-chip wm-chip--dot" style={chipStyle(employmentTone(record.status))}>{record.status}</span></td><td data-label="Actions"><div className="d-flex justify-content-end"><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setEmploymentTarget(record)}>View</button></div></td></tr>)}</tbody></table></div>
      </section>

      {/* S5 — FINANCE PROFILE ---------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="finance-heading">
        <div className="wm-section-head"><div><h2 className="wm-section-title" id="finance-heading"><i className="bi bi-wallet2" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />Finance profile</h2><p className="wm-section-sub">Read-only balances and recent activity. Manage money in the Financial dashboard.</p></div><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setFinanceOpen(true)}>View finance summary <i className="bi bi-arrow-right" aria-hidden="true" /></button></div>
        <div className="wm-kpi-row mb-3">{[{ label: "Wallet balance", value: financeSummary.walletBalanceKes }, { label: "Virtual account", value: financeSummary.virtualBalanceKes }, { label: "Loan balance", value: financeSummary.activeLoanBalanceKes }, { label: "SOS fund", value: financeSummary.sosFundKes }].map((item) => <div className="wm-kpi" key={item.label}><div className="wm-kpi-label">{item.label}</div><div className="wm-kpi-value" style={{ fontSize: "1.25rem" }}>{kes(item.value)}</div><div className="wm-kpi-note">Read-only summary</div></div>)}</div>
        <div className="d-flex flex-wrap align-items-center gap-2 mb-2"><span className="wm-label">Repayment model</span><span className="wm-chip" style={chipStyle("--brand-accent")}>{financeSummary.repaymentModel}</span><span className="wm-chip wm-chip--neutral">Next due · {financeSummary.nextDue}</span></div>
        <div className="table-responsive"><table className="wm-table align-middle"><caption className="visually-hidden">Account finance activity summary</caption><thead><tr><th scope="col">Date (EAT)</th><th scope="col">Activity</th><th scope="col">Reference</th><th scope="col">Amount</th><th scope="col">Status</th></tr></thead><tbody>{financeSummary.loans.map((record) => <tr key={record.id}><td data-label="Date (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{record.at}</td><td data-label="Activity">{record.activity}</td><td data-label="Reference" className="wm-num" style={{ fontSize: "0.6875rem" }}>{record.ref}</td><td data-label="Amount" className="wm-num" style={{ fontWeight: 600 }}>{kes(record.amountKes)}</td><td data-label="Status"><span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(record.status))}>{record.status}</span></td></tr>)}</tbody></table></div>
        <div className="d-flex flex-wrap gap-2 mt-3"><Link href="/finance" className="wm-btn wm-btn--outline wm-btn--sm">Finance home</Link><Link href="/finance/transactions" className="wm-btn wm-btn--ghost wm-btn--sm">Transactions</Link><Link href="/finance/repayment" className="wm-btn wm-btn--ghost wm-btn--sm">Repayment plan</Link><Link href="/finance/sos-fund" className="wm-btn wm-btn--ghost wm-btn--sm">SOS fund</Link></div>
      </section>

      {/* S6 — MY CHANGE REQUESTS ------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="requests-heading">
        <div className="wm-section-head"><div><h2 className="wm-section-title" id="requests-heading"><i className="bi bi-arrow-repeat" aria-hidden="true" style={{ color: "var(--brand-warning)" }} />My change requests</h2><p className="wm-section-sub">Submitted → under review → approved or rejected. Every state change carries an admin note.</p></div><div className="d-flex flex-wrap gap-2"><span className="wm-chip" style={chipStyle("--brand-warning")}>{pendingRequests.length} pending</span><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setRoutingHelpOpen(true)}>How it works</button></div></div>
        <div className="table-responsive"><table className="wm-table align-middle"><caption className="visually-hidden">Admin-gated account change requests with status and review note</caption><thead><tr><th scope="col">Reference</th><th scope="col">Change</th><th scope="col">Current → requested</th><th scope="col">Submitted</th><th scope="col">Status</th><th scope="col">Admin note / SLA</th><th scope="col">Actions</th></tr></thead><tbody>{requests.map((request) => <tr key={request.id}><td data-label="Reference" className="wm-num" style={{ fontSize: "0.75rem", fontWeight: 600 }}>{request.ref}</td><td data-label="Change"><span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{request.label}</span><div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{request.reason}</div></td><td data-label="Current → requested"><div className="wm-num" style={{ fontSize: "0.75rem" }}>{request.currentMasked}</div><div className="wm-num" style={{ fontSize: "0.75rem", color: "var(--brand-primary)" }}>→ {request.requestedMasked}</div></td><td data-label="Submitted" className="wm-num" style={{ fontSize: "0.6875rem" }}>{request.submittedAt}</td><td data-label="Status"><span className="wm-chip wm-chip--dot" style={chipStyle(requestTone(request.status))}>{request.status.replace("-", " ")}</span></td><td data-label="Admin note / SLA"><div style={{ fontSize: "0.75rem" }}>{request.adminNote}</div><div className="wm-num wm-muted" style={{ fontSize: "0.625rem" }}>{request.sla}</div></td><td data-label="Actions"><div className="d-flex flex-wrap gap-1 justify-content-end"><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setRequestTarget(request)}>Details</button>{request.status === "submitted" || request.status === "under-review" ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setCancelTarget(request)}>Cancel</button> : null}</div></td></tr>)}</tbody></table></div>
        <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.6875rem" }}><i className="bi bi-lock me-1" aria-hidden="true" />No phone, account number or PIN is activated until admin approval; the old route remains live.</p>
      </section>

      {/* S7 — RECRUITER ATTRIBUTION ---------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="recruiter-heading">
        <div className="wm-section-head"><div><h2 className="wm-section-title" id="recruiter-heading"><i className="bi bi-person-lines-fill" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />Recruiter attribution</h2><p className="wm-section-sub">Who introduced you to WORKMO and the commission status recorded against your placement.</p></div><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setRecruiterOpen(true)}>Attribution details <i className="bi bi-arrow-right" aria-hidden="true" /></button></div>
        <div className="row g-3">
          <div className="col-12 col-lg-5"><div className="wm-card p-3 h-100"><div className="d-flex align-items-center gap-3"><span className="wm-avatar wm-avatar--lg" style={{ background: "var(--surface-2)", color: "var(--brand-primary)" }}>FC</span><div><div className="wm-label">Recruited by</div><div style={{ fontWeight: 700, fontSize: "1.0625rem" }}>{recruiter.recruiterName}</div><div className="wm-muted" style={{ fontSize: "0.75rem" }}>{recruiter.source} · {recruiter.county}</div></div><span className="wm-chip" style={chipStyle("--brand-secondary")}>verified</span></div><div className="row g-2 mt-3"><div className="col-6"><div className="wm-label">Recruiter ID</div><div className="wm-num" style={{ fontSize: "0.8125rem" }}>{recruiter.recruiterId}</div></div><div className="col-6"><div className="wm-label">Referral code</div><div className="wm-num" style={{ fontSize: "0.8125rem" }}>{recruiter.referralCode}</div></div><div className="col-6"><div className="wm-label">Placement commission</div><div className="wm-num" style={{ fontWeight: 600 }}>{kes(recruiter.firstPlacementFeeKes)} · {recruiter.firstPlacementStatus}</div></div><div className="col-6"><div className="wm-label">Recurring client fee</div><div className="wm-num" style={{ fontWeight: 600 }}>{kes(recruiter.recurringFeeKes)}/mo · {recruiter.recurringStatus}</div></div></div><p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.75rem" }}>{recruiter.note}</p></div></div>
          <div className="col-12 col-lg-7"><div className="wm-label mb-1">Attribution &amp; commission events · 10 records</div><div className="table-responsive"><table className="wm-table"><thead><tr><th scope="col">Date (EAT)</th><th scope="col">Event</th><th scope="col">Status</th><th scope="col">Commission</th></tr></thead><tbody>{recruiter.history.map((event) => <tr key={event.id}><td data-label="Date (EAT)" className="wm-num" style={{ fontSize: "0.6875rem" }}>{event.at}</td><td data-label="Event">{event.event}</td><td data-label="Status"><span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(event.status))}>{event.status}</span></td><td data-label="Commission" className="wm-num">{event.amountKes ? kes(event.amountKes) : "—"}</td></tr>)}</tbody></table></div></div>
        </div>
      </section>

      {/* S8 — DATA & PRIVACY + DANGER -------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="privacy-heading">
        <div className="wm-section-head"><div><h2 className="wm-section-title" id="privacy-heading"><i className="bi bi-file-earmark-lock" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />Data &amp; privacy</h2><p className="wm-section-sub">Your data rights, consent record, export and account control.</p></div><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setConsentOpen(true)}>Consent &amp; DPA <i className="bi bi-arrow-right" aria-hidden="true" /></button></div>
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-4"><div className="wm-card p-3 h-100"><i className="bi bi-download" aria-hidden="true" style={{ color: "var(--brand-primary)", fontSize: "1.25rem" }} /><div style={{ fontWeight: 600, marginTop: 6 }}>Export my data</div><p className="mb-2 wm-muted" style={{ fontSize: "0.75rem" }}>Request a ZIP, PDF or JSON copy of your profile and records.</p><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setExportOpen(true)}>Start export wizard</button></div></div>
          <div className="col-12 col-md-4"><div className="wm-card p-3 h-100"><i className="bi bi-check2-square" aria-hidden="true" style={{ color: "var(--brand-secondary)", fontSize: "1.25rem" }} /><div style={{ fontWeight: 600, marginTop: 6 }}>Consent log</div><p className="mb-2 wm-muted" style={{ fontSize: "0.75rem" }}>{consent.filter((item) => item.status === "granted").length} active purposes · withdraw marketing any time.</p><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setConsentOpen(true)}>Review consent</button></div></div>
          <div className="col-12 col-md-4"><div className="wm-card p-3 h-100"><i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-accent)", fontSize: "1.25rem" }} /><div style={{ fontWeight: 600, marginTop: 6 }}>DPA 2019</div><p className="mb-2 wm-muted" style={{ fontSize: "0.75rem" }}>Access, correction, portability and deletion rights with legal retention limits.</p><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPrivacyOpen(true)}>Read privacy details</button></div></div>
        </div>
        <div className="wm-danger-zone">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3"><div><div className="wm-label" style={{ color: "var(--brand-danger)" }}>Danger zone</div><h3 style={{ fontSize: "1rem", margin: "2px 0" }}>Pause or close your account</h3><p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Both actions require OTP, typed confirmation where applicable, admin review and an audit entry.</p></div><span className="wm-chip" style={chipStyle("--brand-danger")}><i className="bi bi-exclamation-triangle" aria-hidden="true" />Irreversible actions</span></div>
          <div className="row g-2"><div className="col-12 col-md-6"><div className="wm-card p-3 h-100"><div className="d-flex align-items-center gap-2"><i className="bi bi-snow" aria-hidden="true" style={{ color: "var(--brand-warning)" }} /><strong style={{ fontSize: "0.875rem" }}>Freeze account</strong></div><p className="mb-2 mt-1 wm-muted" style={{ fontSize: "0.75rem" }}>Pauses new applications and disbursements after admin approval. Repayments continue.</p><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setFreezeOpen(true)}>Request freeze</button></div></div><div className="col-12 col-md-6"><div className="wm-card p-3 h-100"><div className="d-flex align-items-center gap-2"><i className="bi bi-trash3" aria-hidden="true" style={{ color: "var(--brand-danger)" }} /><strong style={{ fontSize: "0.875rem" }}>Close account</strong></div><p className="mb-2 mt-1 wm-muted" style={{ fontSize: "0.75rem" }}>7-day cooling-off. Outstanding loans remain due; finance and SOS records are retained as required.</p><button type="button" className="wm-btn wm-btn--sos wm-btn--sm" onClick={() => setDeleteOpen(true)}>Start closure wizard</button></div></div></div>
        </div>
        <div className="wm-section-head mt-4 mb-2"><div><h3 className="wm-section-title" style={{ fontSize: "1rem" }}><i className="bi bi-journal-check" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />Account audit</h3><p className="wm-section-sub">Append-only history of account and routing changes.</p></div><Link href="/app/timeline" className="wm-btn wm-btn--ghost wm-btn--sm">Full timeline <i className="bi bi-arrow-right" aria-hidden="true" /></Link></div>
        <div className="table-responsive"><table className="wm-table"><thead><tr><th scope="col">When (EAT)</th><th scope="col">Actor</th><th scope="col">Action</th><th scope="col">Detail</th><th scope="col">View</th></tr></thead><tbody>{latestAccountAudit.map((entry) => <tr key={entry.id}><td data-label="When (EAT)" className="wm-num" style={{ fontSize: "0.6875rem" }}>{entry.at}</td><td data-label="Actor">{entry.actor}</td><td data-label="Action" style={{ fontWeight: 600 }}>{entry.action}</td><td data-label="Detail" className="wm-muted" style={{ fontSize: "0.75rem" }}>{entry.detail}</td><td data-label="View"><div className="d-flex justify-content-end"><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAuditTarget(entry)}>Details</button></div></td></tr>)}</tbody></table></div>
      </section>

      {/* ——— overlays ——— */}
      <ProfileEditWizard open={profileOpen} onClose={() => setProfileOpen(false)} profile={profile} onSaved={(values) => void profileSave(values)} />
      <ProfilePhotoModal open={photoOpen} onClose={() => setPhotoOpen(false)} initials={profile.photoInitials} onSaved={(photoInitials) => { setProfile((current) => ({ ...current, photoInitials })); pushAudit("Profile avatar changed", "Initials avatar updated"); }} />
      <MobileChangeWizard open={mobileOpen} onClose={() => setMobileOpen(false)} current={moneyRouting.mobileMasked} onSubmitted={createRequest} />
      <BankChangeWizard open={bankOpen} onClose={() => setBankOpen(false)} current={`${moneyRouting.bankName} · ${moneyRouting.bankAccountMasked}`} onSubmitted={createRequest} />
      <AccountPinWizard open={pinOpen} onClose={() => setPinOpen(false)} onSubmitted={createRequest} />
      <KycDetailDrawer document={kycTarget} open={Boolean(kycTarget)} onClose={() => setKycTarget(null)} onRenew={() => { setKycTarget(null); toast.push("Renewal request opened in Facilitation services (J-4).", "info"); window.location.href = "/app/services"; }} />
      <EmploymentDrawer record={employmentTarget} open={Boolean(employmentTarget)} onClose={() => setEmploymentTarget(null)} />
      <FinanceSummaryDrawer open={financeOpen} onClose={() => setFinanceOpen(false)} records={financeSummary.loans} />
      <ChangeRequestDrawer request={requestTarget} open={Boolean(requestTarget)} onClose={() => setRequestTarget(null)} onCancel={() => { setCancelTarget(requestTarget); setRequestTarget(null); }} />
      <CancelRequestModal open={Boolean(cancelTarget)} onClose={() => setCancelTarget(null)} request={cancelTarget} onConfirm={() => void cancelRequest()} />
      <RecruiterDrawer open={recruiterOpen} onClose={() => setRecruiterOpen(false)} recruiter={recruiter} />
      <AccountExportWizard open={exportOpen} onClose={() => setExportOpen(false)} onExported={(ref) => pushAudit("Personal data export requested", `${ref} · SIMULATED`)} />
      <AccountConsentDrawer open={consentOpen} onClose={() => setConsentOpen(false)} consent={consent} onToggle={(id, status) => void markConsent(id, status)} />
      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
      <FreezeAccountWizard open={freezeOpen} onClose={() => setFreezeOpen(false)} onSubmitted={createRequest} />
      <DeleteAccountWizard open={deleteOpen} onClose={() => setDeleteOpen(false)} onSubmitted={createRequest} />
      <RoutingSafetyModal open={routingHelpOpen} onClose={() => setRoutingHelpOpen(false)} />
      <OtpHelpModal open={otpHelpOpen} onClose={() => setOtpHelpOpen(false)} destination={profile.mobileMasked} />
      <AccountAuditModal open={Boolean(auditTarget)} onClose={() => setAuditTarget(null)} entry={auditTarget} />
    </div>
  );
}
