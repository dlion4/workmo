import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmDrawer } from "../shared/OverlayPrimitives";
import { RegionBadge, SectorBadge, JobStatusChip } from "../shared/Badges";
import { fmtShortDate, kes } from "../../utils/format";

interface EmployerDetailDrawerProps {
  employerId: string;
  onClose: () => void;
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

type Tab = "profile" | "terms" | "jobs" | "templates";

export function EmployerDetailDrawer({ employerId, onClose, onOpenOverlay, onNavigate }: EmployerDetailDrawerProps) {
  const { employers, jobs, can } = useAdminState();
  const [tab, setTab] = useState<Tab>("profile");
  const emp = employers.find((e) => e.id === employerId) || employers[0];
  if (!emp) return null;

  const empJobs = jobs.filter((j) => j.employerId === emp.id);

  return (
    <WmDrawer
      ariaLabel={`Employer ${emp.name}`}
      onClose={onClose}
      header={
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
            <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{emp.id}</span>
            {emp.verified ? (
              <span className="wm-chip wm-chip--success"><i className="bi bi-patch-check-fill" /> Verified</span>
            ) : (
              <span className="wm-chip wm-chip--warning">Pending Vetting</span>
            )}
            <span className={`wm-chip ${emp.complianceStatus === "compliant" ? "wm-chip--success" : emp.complianceStatus === "renewal-due" ? "wm-chip--warning" : "wm-chip--info"}`}>
              {emp.complianceStatus}
            </span>
          </div>
          <h3 className="wm-font-display fw-bold fs-6 m-0">{emp.name}</h3>
          <div className="wm-fs-xs wm-text-secondary mt-1">{emp.city}, {emp.country}</div>
        </div>
      }
      tabs={
        <div className="wm-tabs">
          {([
            ["profile", "Profile"],
            ["terms", "Terms of Work"],
            ["jobs", `Jobs (${empJobs.length})`],
            ["templates", `Templates (${emp.contractTemplates.length})`],
          ] as [Tab, string][]).map(([k, l]) => (
            <button key={k} type="button" className={`wm-tab ${tab === k ? "wm-tab--active" : ""}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
      }
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => { onClose(); onNavigate("/admin/compliance"); }}>
            <i className="bi bi-journal-check" /> Compliance (AD-12)
          </button>
          <div className="d-flex gap-2">
            {can("manage:employers") && (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("employer-form", { id: emp.id })}>
                <i className="bi bi-pencil" /> Edit
              </button>
            )}
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onClose}>Close</button>
          </div>
        </>
      }
    >
      {tab === "profile" && (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex gap-1 flex-wrap"><RegionBadge region={emp.region} /><SectorBadge sector={emp.sector} /></div>
          <div className="wm-card--nested">
            <div className="wm-kv-grid">
              <div><span className="wm-kv-label">License No.</span><span className="wm-kv-value wm-mono">{emp.licenseNo}</span></div>
              <div><span className="wm-kv-label">License Expiry</span><span className="wm-kv-value">{fmtShortDate(emp.licenseExpiry)}</span></div>
              <div><span className="wm-kv-label">Contact Person</span><span className="wm-kv-value">{emp.contactName}</span></div>
              <div><span className="wm-kv-label">Phone</span><span className="wm-kv-value wm-mono">{emp.contactPhone}</span></div>
              <div><span className="wm-kv-label">Email</span><span className="wm-kv-value">{emp.contactEmail}</span></div>
              <div><span className="wm-kv-label">Rating</span><span className="wm-kv-value wm-text-accent">★ {emp.rating.toFixed(1)} / 5.0</span></div>
              <div><span className="wm-kv-label">Total Placed</span><span className="wm-kv-value wm-num">{emp.placementCount}</span></div>
              <div><span className="wm-kv-label">Active Jobs</span><span className="wm-kv-value wm-num">{empJobs.length}</span></div>
            </div>
          </div>
        </div>
      )}

      {tab === "terms" && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card--nested">
            <div className="wm-fs-label wm-text-tertiary mb-1">Summary</div>
            <p className="wm-fs-sm m-0">{emp.termsSummary}</p>
          </div>
          <div className="wm-kv-grid">
            <div className="wm-card--nested"><span className="wm-kv-label">Accommodation</span><span className="wm-kv-value">{emp.accommodationProvided ? "Provided" : "Worker-arranged"}</span></div>
            <div className="wm-card--nested"><span className="wm-kv-label">Medical Cover</span><span className="wm-kv-value">{emp.medicalInsurance ? "Included" : "Statutory only"}</span></div>
            <div className="wm-card--nested"><span className="wm-kv-label">Annual Leave</span><span className="wm-kv-value wm-num">{emp.annualLeaveDays} days/yr</span></div>
          </div>
        </div>
      )}

      {tab === "jobs" && (
        <div className="d-flex flex-column gap-2">
          {empJobs.map((j) => (
            <div key={j.id} className="wm-card--nested d-flex align-items-center justify-content-between gap-2">
              <div>
                <div className="fw-semibold wm-fs-sm">{j.title}</div>
                <div className="wm-fs-xs wm-text-tertiary"><span className="wm-mono">{j.id}</span> · {kes(j.salaryKes)} · {j.applicationsCount} apps</div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <JobStatusChip status={j.status} />
                <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => onOpenOverlay("job-detail", { id: j.id })}>Open</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "templates" && (
        <div className="d-flex flex-column gap-2">
          {emp.contractTemplates.map((t) => (
            <div key={t} className="wm-card--nested d-flex align-items-center justify-content-between">
              <span className="d-flex align-items-center gap-2 wm-fs-sm fw-medium">
                <i className="bi bi-file-earmark-text wm-text-brand" /> {t}
              </span>
              <span className="wm-chip wm-chip--success">E-Sign Ready</span>
            </div>
          ))}
        </div>
      )}
    </WmDrawer>
  );
}
