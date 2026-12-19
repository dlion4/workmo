import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { ContractType, JobRequirement, JobStatus, Region, Sector } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { CONTRACT_LABELS, REGION_LABELS, SECTOR_LABELS, defaultRequirementsForRegion, kes } from "../../utils/format";

interface JobBuilderWizardProps {
  editJobId?: string;
  template?: string;
  onClose: () => void;
}

const STEPS = ["Details", "Requirements", "Contracts", "Salary", "Employer", "Publish"];

function templateDefaults(tpl?: string) {
  if (tpl === "gulf-construction") return { title: "Certified Scaffolding Specialist", sector: "construction" as Sector, region: "gulf" as Region, country: "Saudi Arabia", city: "Riyadh", salaryNative: "SAR 3,600/mo", salaryKes: 124000, contracts: ["total-cover", "half-half"] as ContractType[], employerId: "WM-EMP-001" };
  if (tpl === "eu-healthcare") return { title: "Registered Care Nurse (B1)", sector: "healthcare" as Sector, region: "europe" as Region, country: "Germany", city: "Munich", salaryNative: "EUR 2,700/mo", salaryKes: 376000, contracts: ["half-half", "customizable"] as ContractType[], employerId: "WM-EMP-002" };
  if (tpl === "japan-factory") return { title: "Precision Assembly Operator", sector: "factory" as Sector, region: "japan" as Region, country: "Japan", city: "Osaka", salaryNative: "JPY 210,000/mo", salaryKes: 180000, contracts: ["total-cover", "half-half"] as ContractType[], employerId: "WM-EMP-006" };
  if (tpl === "local-first") return { title: "Retail Dispatch Supervisor", sector: "sales" as Sector, region: "local" as Region, country: "Kenya", city: "Nairobi", salaryNative: "KES 52,000/mo", salaryKes: 52000, contracts: ["local-first"] as ContractType[], employerId: "WM-EMP-009" };
  return null;
}

export function JobBuilderWizard({ editJobId, template, onClose }: JobBuilderWizardProps) {
  const { jobs, employers, createJob, updateJob } = useAdminState();
  const existing = editJobId ? jobs.find((j) => j.id === editJobId) : undefined;
  const tpl = !existing ? templateDefaults(template) : null;

  const initRegion: Region = existing?.region || tpl?.region || "gulf";
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState(existing?.title || tpl?.title || "");
  const [sector, setSector] = useState<Sector>(existing?.sector || tpl?.sector || "construction");
  const [region, setRegion] = useState<Region>(initRegion);
  const [country, setCountry] = useState(existing?.country || tpl?.country || "Saudi Arabia");
  const [city, setCity] = useState(existing?.city || tpl?.city || "Riyadh");
  const [summary, setSummary] = useState(existing?.summary || "Verified partner role with WORKMO financing, pre-departure orientation, and 24/7 SOS coverage.");
  const [requirements, setRequirements] = useState<JobRequirement[]>(existing?.requirements || defaultRequirementsForRegion(initRegion));
  const [contracts, setContracts] = useState<ContractType[]>(existing?.contractEligible || tpl?.contracts || ["total-cover", "half-half"]);
  const [salaryNative, setSalaryNative] = useState(existing?.salaryNative || tpl?.salaryNative || "SAR 3,500/mo");
  const [salaryKes, setSalaryKes] = useState(existing?.salaryKes || tpl?.salaryKes || 120000);
  const [positionsOpen, setPositionsOpen] = useState(existing?.positionsOpen || 20);
  const [benefitsText, setBenefitsText] = useState((existing?.benefits || ["Accommodation provided", "Medical insurance", "Return flight every 24 mos"]).join("\n"));
  const [employerId, setEmployerId] = useState(existing?.employerId || tpl?.employerId || employers[0]?.id || "");
  const [closingDate, setClosingDate] = useState(
    // eslint-disable-next-line react-hooks/purity -- Date.now() default in useState initializer (zip original)
    (existing?.closingDate || new Date(Date.now() + 30 * 86_400_000).toISOString()).slice(0, 10)
  );
  const [publishScope, setPublishScope] = useState<"public" | "recruiters-only" | "verified-only">(existing?.publishScope || "public");
  const [status, setStatus] = useState<JobStatus>(existing?.status || "published");
  const [featured, setFeatured] = useState(existing?.featured || false);

  const onRegionChange = (r: Region) => {
    setRegion(r);
    setRequirements(defaultRequirementsForRegion(r));
    if (r === "local") { setCountry("Kenya"); setCity("Nairobi"); setContracts(["local-first"]); }
  };

  const toggleReq = (key: string) => {
    setRequirements((prev) => prev.map((r) => (r.key === key ? { ...r, mandatory: !r.mandatory } : r)));
  };

  const toggleContract = (c: ContractType) => {
    setContracts((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const save = () => {
    const emp = employers.find((e) => e.id === employerId) || employers[0];
    const benefits = benefitsText.split("\n").map((s) => s.trim()).filter(Boolean);
    const payload = {
      title: title.trim() || "Untitled Role",
      sector,
      region,
      country,
      city,
      employerId: emp.id,
      employerName: emp.name,
      salaryNative,
      salaryKes: Number(salaryKes) || 0,
      contractEligible: contracts.length ? contracts : (["total-cover"] as ContractType[]),
      requirements,
      positionsOpen: Number(positionsOpen) || 1,
      closingDate: new Date(`${closingDate}T23:59:00+03:00`).toISOString(),
      status,
      publishScope,
      featured,
      boostBadge: featured ? ("Featured" as const) : undefined,
      summary,
      benefits,
    };
    if (existing) updateJob(existing.id, payload, "Edited via AD-3 Job Builder");
    else createJob(payload);
    onClose();
  };

  return (
    <WmModal
      size="lg"
      title={existing ? `Edit Job — ${existing.id}` : "Job Builder Wizard"}
      subtitle={`Step ${step} of ${STEPS.length} · ${STEPS[step - 1]}`}
      badge={<span className="wm-chip wm-chip--accent">AD-3 S3</span>}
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
            <button type="button" className="wm-btn wm-btn--primary" onClick={() => (step === 1 && !title.trim() ? null : setStep(step + 1))}>
              Next <i className="bi bi-arrow-right" />
            </button>
          ) : (
            <button type="button" className="wm-btn wm-btn--success" onClick={save}>
              <i className="bi bi-broadcast" /> {existing ? "Save Job" : status === "published" ? "Publish WM-JOB" : "Save Draft"}
            </button>
          )}
        </>
      }
    >
      {step === 1 && (
        <div className="row g-3">
          <div className="col-12">
            <label className="wm-label">Job Title *</label>
            <input className="wm-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Industrial Welder & Pipefitter" required />
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Sector</label>
            <select className="wm-form-select" value={sector} onChange={(e) => setSector(e.target.value as Sector)}>
              {Object.entries(SECTOR_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Region (auto-loads checklist)</label>
            <select className="wm-form-select" value={region} onChange={(e) => onRegionChange(e.target.value as Region)}>
              {Object.entries(REGION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Country</label>
            <input className="wm-input" value={country} onChange={(e) => setCountry(e.target.value)} />
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">City</label>
            <input className="wm-input" value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <div className="col-12">
            <label className="wm-label">Role Summary</label>
            <textarea className="wm-textarea" rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="d-flex flex-column gap-2">
          <div className="wm-callout wm-callout--info">
            <i className="bi bi-info-circle-fill wm-text-brand" />
            Checklist auto-populated for <strong className="ms-1">{REGION_LABELS[region]}</strong>. Toggle mandatory status per item.
          </div>
          {requirements.map((r) => (
            <label key={r.key} className="wm-card--nested d-flex align-items-center justify-content-between gap-2" style={{ cursor: "pointer" }}>
              <span className="d-flex align-items-center gap-2">
                <input type="checkbox" className="form-check-input m-0" checked={r.mandatory} onChange={() => toggleReq(r.key)} />
                <span className="wm-fs-sm fw-medium">{r.label}</span>
              </span>
              {r.regionSpecific && <span className="wm-chip wm-chip--purple">Region-Specific</span>}
            </label>
          ))}
        </div>
      )}

      {step === 3 && (
        <div className="row row-cols-1 row-cols-md-2 g-2">
          {(Object.keys(CONTRACT_LABELS) as ContractType[]).map((c) => {
            const on = contracts.includes(c);
            return (
              <div className="col" key={c}>
                <button type="button" className={`wm-option-card ${on ? "wm-option-card--selected" : ""}`} onClick={() => toggleContract(c)}>
                  <div className="d-flex justify-content-between align-items-center">
                    <strong className="wm-fs-sm">{CONTRACT_LABELS[c]}</strong>
                    <i className={`bi ${on ? "bi-check-square-fill wm-text-brand" : "bi-square wm-text-muted"}`} />
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {step === 4 && (
        <div className="row g-3">
          <div className="col-12 col-md-4">
            <label className="wm-label">Native Salary</label>
            <input className="wm-input wm-mono" value={salaryNative} onChange={(e) => setSalaryNative(e.target.value)} placeholder="SAR 3,800/mo" />
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-label">KES Equivalent / mo</label>
            <input type="number" className="wm-input wm-mono" value={salaryKes} onChange={(e) => setSalaryKes(Number(e.target.value))} />
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-label">Open Positions</label>
            <input type="number" min={1} className="wm-input wm-mono" value={positionsOpen} onChange={(e) => setPositionsOpen(Number(e.target.value))} />
          </div>
          <div className="col-12">
            <label className="wm-label">Benefits (one per line)</label>
            <textarea className="wm-textarea" rows={4} value={benefitsText} onChange={(e) => setBenefitsText(e.target.value)} />
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="row g-3">
          <div className="col-12">
            <label className="wm-label">Partner Employer</label>
            <select className="wm-form-select" value={employerId} onChange={(e) => setEmployerId(e.target.value)}>
              {employers.map((e) => (
                <option key={e.id} value={e.id}>{e.name} — {e.country} ({e.verified ? "Verified" : "Under Review"})</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Closing Date (EAT)</label>
            <input type="date" className="wm-input" value={closingDate} onChange={(e) => setClosingDate(e.target.value)} />
          </div>
          <div className="col-12 col-md-6">
            <label className="wm-label">Publish Scope</label>
            <select className="wm-form-select" value={publishScope} onChange={(e) => setPublishScope(e.target.value as typeof publishScope)}>
              <option value="public">Public (H-5 + J-2 + Recruiters)</option>
              <option value="verified-only">Verified Workers Only</option>
              <option value="recruiters-only">Recruiters Only (Pre-release)</option>
            </select>
          </div>
        </div>
      )}

      {step === 6 && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card--nested">
            <div className="wm-kv-grid">
              <div><span className="wm-kv-label">Title</span><span className="wm-kv-value">{title}</span></div>
              <div><span className="wm-kv-label">Location</span><span className="wm-kv-value">{city}, {country}</span></div>
              <div><span className="wm-kv-label">Salary</span><span className="wm-kv-value wm-mono">{kes(salaryKes)} ({salaryNative})</span></div>
              <div><span className="wm-kv-label">Seats / Closing</span><span className="wm-kv-value wm-num">{positionsOpen} · {closingDate}</span></div>
              <div><span className="wm-kv-label">Requirements</span><span className="wm-kv-value">{requirements.filter((r) => r.mandatory).length} mandatory</span></div>
              <div><span className="wm-kv-label">Contracts</span><span className="wm-kv-value">{contracts.map((c) => CONTRACT_LABELS[c]).join(", ")}</span></div>
            </div>
          </div>
          <div className="row g-2">
            <div className="col-12 col-md-6">
              <label className="wm-label">Initial Status</label>
              <select className="wm-form-select" value={status} onChange={(e) => setStatus(e.target.value as JobStatus)}>
                <option value="published">Publish Immediately</option>
                <option value="draft">Save as Draft</option>
              </select>
            </div>
            <div className="col-12 col-md-6 d-flex align-items-end">
              <label className="wm-card--nested w-100 d-flex align-items-center gap-2" style={{ cursor: "pointer" }}>
                <input type="checkbox" className="form-check-input m-0" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                <span className="wm-fs-xs fw-semibold">Add to Featured / Priority Queue (S7)</span>
              </label>
            </div>
          </div>
        </div>
      )}
    </WmModal>
  );
}
