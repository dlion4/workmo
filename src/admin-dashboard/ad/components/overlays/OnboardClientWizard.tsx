import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { ContractType, Region } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { SimulatedBadge } from "../shared/Badges";
import { CONTRACT_LABELS, REGION_LABELS } from "../../utils/format";

interface OnboardClientWizardProps {
  editMemberId?: string;
  onClose: () => void;
}

const STEPS = ["Identity", "KYC & Kin", "Region & Job", "Contract", "Finance", "Review"];

export function OnboardClientWizard({ editMemberId, onClose }: OnboardClientWizardProps) {
  const { members, recruiters, onboardNewClient, editClient } = useAdminState();
  const existing = editMemberId ? members.find((m) => m.id === editMemberId) : undefined;

  const [step, setStep] = useState(1);
  const [name, setName] = useState(existing?.name || "");
  const [phone, setPhone] = useState(existing?.phone || "+254 7");
  const [email, setEmail] = useState(existing?.email || "");
  const [county, setCounty] = useState(existing?.county || "Nairobi");
  const [nationalId, setNationalId] = useState(existing?.nationalId || "");
  const [passportNo, setPassportNo] = useState(existing?.passportNo || "");
  const [nextOfKin, setNextOfKin] = useState(existing?.nextOfKin || "");
  const [nextOfKinPhone, setNextOfKinPhone] = useState(existing?.nextOfKinPhone || "+254 7");
  const [region, setRegion] = useState<Region>(existing?.region || "gulf");
  const [country, setCountry] = useState(existing?.country || "Saudi Arabia");
  const [jobTitle, setJobTitle] = useState(existing?.jobTitle || "");
  const [recruiterId, setRecruiterId] = useState(existing?.recruiterId || "");
  const [contractType, setContractType] = useState<ContractType>(existing?.contractType || "total-cover");
  const [bankName, setBankName] = useState(existing?.bankName || "KCB Bank (522522)");
  const [bankAccount, setBankAccount] = useState(existing?.bankAccount || "");
  const [notes, setNotes] = useState(existing?.notes || "");

  const submit = () => {
    const rec = recruiters.find((r) => r.id === recruiterId);
    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      county,
      nationalId: nationalId.trim(),
      passportNo: passportNo.trim() || "Pending",
      nextOfKin: nextOfKin.trim() || "Not provided",
      nextOfKinPhone: nextOfKinPhone.trim(),
      region,
      country,
      jobTitle: jobTitle.trim() || "Awaiting match",
      recruiterId: rec?.id,
      recruiterName: rec?.name || "Direct (Admin)",
      contractType,
      bankName,
      bankAccount: bankAccount.trim() || "Pending",
      mpesaPhone: phone.trim(),
      notes: notes.trim(),
    };
    if (existing) {
      editClient(existing.id, payload, notes || "Updated via AD-2 Edit Wizard");
    } else {
      onboardNewClient(payload);
    }
    onClose();
  };

  const canNext = () => {
    if (step === 1) return name.trim().length >= 3 && phone.trim().length >= 9;
    if (step === 2) return nationalId.trim().length >= 6;
    return true;
  };

  return (
    <WmModal
      size="lg"
      title={existing ? `Edit Client — ${existing.name}` : "Admin-Assisted Client Onboarding"}
      subtitle={`Step ${step} of ${STEPS.length} · ${STEPS[step - 1]} (mirrors A-3)`}
      badge={<SimulatedBadge note="AD-2 S5" />}
      onClose={onClose}
      stepper={
        <div className="wm-stepper">
          {STEPS.map((s, i) => {
            const n = i + 1;
            const cls = n === step ? "wm-step--active" : n < step ? "wm-step--done" : "";
            return (
              <div key={s} className="d-inline-flex align-items-center gap-2">
                <span className={`wm-step ${cls}`}>
                  <span className="wm-step-num">{n < step ? <i className="bi bi-check" /> : n}</span>
                  <span className="d-none d-sm-inline">{s}</span>
                </span>
                {i < STEPS.length - 1 && <span className="wm-step-line" />}
              </div>
            );
          })}
        </div>
      }
      footerBetween
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => (step > 1 ? setStep(step - 1) : onClose())}>
            {step > 1 ? "Back" : "Cancel"}
          </button>
          {step < STEPS.length ? (
            <button type="button" className="wm-btn wm-btn--primary" onClick={() => canNext() && setStep(step + 1)}>
              Continue <i className="bi bi-arrow-right" />
            </button>
          ) : (
            <button type="button" className="wm-btn wm-btn--success" onClick={submit}>
              <i className="bi bi-check2-circle" /> {existing ? "Save Changes" : "Complete Onboarding"}
            </button>
          )}
        </>
      }
    >
      {step === 1 && (
        <div className="row g-3">
          <div className="col-12">
            <label className="wm-label">Full Legal Name *</label>
            <input className="wm-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Wycliffe Omondi" required />
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Phone (+254 E.164) *</label>
            <input className="wm-input wm-mono" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+254 712 345 678" required />
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Email</label>
            <input className="wm-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="worker@gmail.com" />
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Home County</label>
            <select className="wm-form-select" value={county} onChange={(e) => setCounty(e.target.value)}>
              {["Nairobi", "Mombasa", "Kisumu", "Uasin Gishu", "Bungoma", "Kakamega", "Trans-Nzoia", "Nakuru", "Kiambu", "Machakos", "Nyeri", "Kilifi"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Referring Recruiter</label>
            <select className="wm-form-select" value={recruiterId} onChange={(e) => setRecruiterId(e.target.value)}>
              <option value="">Direct (Admin)</option>
              {recruiters.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.county})</option>)}
            </select>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label className="wm-label">National ID (8 digits) *</label>
            <input className="wm-input wm-mono" value={nationalId} onChange={(e) => setNationalId(e.target.value)} placeholder="34981022" required />
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Passport No. (if abroad)</label>
            <input className="wm-input wm-mono" value={passportNo} onChange={(e) => setPassportNo(e.target.value)} placeholder="AK0812345" />
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Next of Kin (Name &amp; Relation)</label>
            <input className="wm-input" value={nextOfKin} onChange={(e) => setNextOfKin(e.target.value)} placeholder="e.g. Mary Omondi (Mother)" />
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Next of Kin Phone</label>
            <input className="wm-input wm-mono" value={nextOfKinPhone} onChange={(e) => setNextOfKinPhone(e.target.value)} placeholder="+254 722 000 111" />
          </div>
          <div className="col-12">
            <div className="wm-callout wm-callout--info">
              <i className="bi bi-info-circle-fill wm-text-brand" />
              IPRS &amp; watchlist screening runs in simulated mode in Phase 1; verified badge updates upon AD-4 sign-off.
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label className="wm-label">Target Region</label>
            <select className="wm-form-select" value={region} onChange={(e) => setRegion(e.target.value as Region)}>
              {Object.entries(REGION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Destination Country</label>
            <input className="wm-input" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Saudi Arabia" />
          </div>
          <div className="col-12">
            <label className="wm-label">Preferred Job Role</label>
            <input className="wm-input" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="e.g. Industrial Welder, Care Assistant, Driver" />
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="row row-cols-1 row-cols-md-2 g-2">
          {(["total-cover", "half-half", "customizable", "user-covers-all", "sponsored", "endowment", "local-first"] as ContractType[]).map((c) => (
            <div className="col" key={c}>
              <button
                type="button"
                className={`wm-option-card ${contractType === c ? "wm-option-card--selected" : ""}`}
                onClick={() => setContractType(c)}
              >
                <div className="d-flex justify-content-between align-items-center">
                  <strong className="wm-fs-sm">{CONTRACT_LABELS[c]}</strong>
                  {contractType === c && <i className="bi bi-check-circle-fill wm-text-brand" />}
                </div>
                <div className="wm-fs-xs wm-text-tertiary mt-1">
                  {c === "total-cover" && "WORKMO covers 100% upfront; worker repays from salary."}
                  {c === "half-half" && "50% WORKMO / 50% worker upfront split."}
                  {c === "customizable" && "Worker chooses specific line items to self-fund."}
                  {c === "user-covers-all" && "Worker self-funds; WORKMO secures placement."}
                  {c === "sponsored" && "Employer, NGO, or third-party sponsor pays."}
                  {c === "endowment" && "Fully free placement for vetted qualifying applicants."}
                  {c === "local-first" && "Kenya jobs: first-month expenses covered, repay in 3 mos."}
                </div>
              </button>
            </div>
          ))}
        </div>
      )}

      {step === 5 && (
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label className="wm-label">Primary Kenyan Bank</label>
            <select className="wm-form-select" value={bankName} onChange={(e) => setBankName(e.target.value)}>
              <option>KCB Bank (522522)</option>
              <option>Equity Bank (247247)</option>
              <option>Co-operative Bank (400200)</option>
              <option>NCBA Bank (885100)</option>
              <option>ABSA Kenya</option>
              <option>Stanbic Bank</option>
              <option>DTB Kenya</option>
              <option>Family Bank</option>
            </select>
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Bank Account Number</label>
            <input className="wm-input wm-mono" value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} placeholder="1290483712" />
          </div>
          <div className="col-12">
            <label className="wm-label">Admin Notes / Audit Reason</label>
            <textarea className="wm-textarea" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Reason for onboarding or edit…" />
          </div>
        </div>
      )}

      {step === 6 && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card--nested">
            <div className="wm-kv-grid">
              <div><span className="wm-kv-label">Name</span><span className="wm-kv-value">{name || "—"}</span></div>
              <div><span className="wm-kv-label">Phone</span><span className="wm-kv-value wm-mono">{phone}</span></div>
              <div><span className="wm-kv-label">National ID</span><span className="wm-kv-value wm-mono">{nationalId || "—"}</span></div>
              <div><span className="wm-kv-label">County</span><span className="wm-kv-value">{county}</span></div>
              <div><span className="wm-kv-label">Target</span><span className="wm-kv-value">{REGION_LABELS[region]} · {country}</span></div>
              <div><span className="wm-kv-label">Contract</span><span className="wm-kv-value">{CONTRACT_LABELS[contractType]}</span></div>
              <div><span className="wm-kv-label">Bank</span><span className="wm-kv-value">{bankName}</span></div>
              <div><span className="wm-kv-label">Next of Kin</span><span className="wm-kv-value">{nextOfKin || "—"}</span></div>
            </div>
          </div>
          <div className="wm-callout wm-callout--success">
            <i className="bi bi-shield-check" />
            {existing ? "Changes will be stamped into the immutable client audit trail." : "A new WM-MBR ID, wallet, and simulated virtual bank account will be provisioned."}
          </div>
        </div>
      )}
    </WmModal>
  );
}
