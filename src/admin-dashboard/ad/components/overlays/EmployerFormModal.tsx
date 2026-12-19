import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { Region, Sector } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { REGION_LABELS, SECTOR_LABELS } from "../../utils/format";

interface EmployerFormModalProps {
  editEmployerId?: string;
  onClose: () => void;
}

export function EmployerFormModal({ editEmployerId, onClose }: EmployerFormModalProps) {
  const { employers, saveEmployer } = useAdminState();
  const existing = editEmployerId ? employers.find((e) => e.id === editEmployerId) : undefined;

  const [name, setName] = useState(existing?.name || "");
  const [region, setRegion] = useState<Region>(existing?.region || "gulf");
  const [sector, setSector] = useState<Sector>(existing?.sector || "construction");
  const [country, setCountry] = useState(existing?.country || "United Arab Emirates");
  const [city, setCity] = useState(existing?.city || "Dubai");
  const [licenseNo, setLicenseNo] = useState(existing?.licenseNo || "");
  // eslint-disable-next-line react-hooks/purity -- Date.now() default in useState initializer (zip original)
  const [licenseExpiry, setLicenseExpiry] = useState((existing?.licenseExpiry || new Date(Date.now() + 365 * 86_400_000).toISOString()).slice(0, 10));
  const [contactName, setContactName] = useState(existing?.contactName || "");
  const [contactEmail, setContactEmail] = useState(existing?.contactEmail || "");
  const [contactPhone, setContactPhone] = useState(existing?.contactPhone || "");
  const [termsSummary, setTermsSummary] = useState(existing?.termsSummary || "2-year renewable contract · medical insurance · return airfare");
  const [verified, setVerified] = useState(existing?.verified ?? false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveEmployer({
      id: existing?.id,
      name: name.trim(),
      region,
      sector,
      country,
      city,
      licenseNo: licenseNo || "PENDING",
      licenseExpiry: new Date(`${licenseExpiry}T00:00:00Z`).toISOString(),
      contactName,
      contactEmail,
      contactPhone,
      termsSummary,
      verified,
      rating: existing?.rating ?? 4.5,
      accommodationProvided: existing?.accommodationProvided ?? true,
      medicalInsurance: existing?.medicalInsurance ?? true,
      annualLeaveDays: existing?.annualLeaveDays ?? 21,
      contractTemplates: existing?.contractTemplates ?? ["Standard Employment Contract v1"],
      complianceStatus: verified ? "compliant" : "under-review",
    });
    onClose();
  };

  return (
    <WmModal
      size="lg"
      title={existing ? `Edit Employer — ${existing.name}` : "Add Partner Employer"}
      subtitle="Employer Relations & Compliance Registry (AD-3 S4)"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-emp-form" className="wm-btn wm-btn--primary">
            <i className="bi bi-check2" /> {existing ? "Save Employer" : "Add Employer"}
          </button>
        </>
      }
    >
      <form id="wm-emp-form" onSubmit={submit} className="row g-3">
        <div className="col-12">
          <label className="wm-label">Company Legal Name *</label>
          <input className="wm-input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Gulf Horizon Hospitality LLC" />
        </div>
        <div className="col-6">
          <label className="wm-label">Region</label>
          <select className="wm-form-select" value={region} onChange={(e) => setRegion(e.target.value as Region)}>
            {Object.entries(REGION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="col-6">
          <label className="wm-label">Primary Sector</label>
          <select className="wm-form-select" value={sector} onChange={(e) => setSector(e.target.value as Sector)}>
            {Object.entries(SECTOR_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="col-6">
          <label className="wm-label">Country</label>
          <input className="wm-input" value={country} onChange={(e) => setCountry(e.target.value)} />
        </div>
        <div className="col-6">
          <label className="wm-label">City</label>
          <input className="wm-input" value={city} onChange={(e) => setCity(e.target.value)} />
        </div>
        <div className="col-6">
          <label className="wm-label">License / Registration No.</label>
          <input className="wm-input wm-mono" value={licenseNo} onChange={(e) => setLicenseNo(e.target.value)} placeholder="AE-MOHRE-88210" />
        </div>
        <div className="col-6">
          <label className="wm-label">License Expiry</label>
          <input type="date" className="wm-input" value={licenseExpiry} onChange={(e) => setLicenseExpiry(e.target.value)} />
        </div>
        <div className="col-12 col-md-4">
          <label className="wm-label">Contact Person</label>
          <input className="wm-input" value={contactName} onChange={(e) => setContactName(e.target.value)} />
        </div>
        <div className="col-12 col-md-4">
          <label className="wm-label">Email</label>
          <input className="wm-input" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
        </div>
        <div className="col-12 col-md-4">
          <label className="wm-label">Phone</label>
          <input className="wm-input wm-mono" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
        </div>
        <div className="col-12">
          <label className="wm-label">Terms of Work Summary</label>
          <textarea className="wm-textarea" rows={2} value={termsSummary} onChange={(e) => setTermsSummary(e.target.value)} />
        </div>
        <div className="col-12">
          <label className="d-inline-flex align-items-center gap-2" style={{ cursor: "pointer" }}>
            <input type="checkbox" className="form-check-input m-0" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
            <span className="wm-fs-xs fw-semibold">Mark as Vetted &amp; Verified Employer</span>
          </label>
        </div>
      </form>
    </WmModal>
  );
}
