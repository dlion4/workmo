import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmDrawer } from "../shared/OverlayPrimitives";
import { RegionBadge, SectorBadge, ContractBadge, JobStatusChip, AppStatusChip } from "../shared/Badges";
import { kes, fmtShortDate, fmtDate, daysUntil } from "../../utils/format";

interface JobDetailDrawerProps {
  jobId: string;
  onClose: () => void;
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

type Tab = "overview" | "requirements" | "applicants" | "employer" | "audit";

export function JobDetailDrawer({ jobId, onClose, onOpenOverlay }: JobDetailDrawerProps) {
  const { jobs, employers, applications, auditEntries, can, duplicateJob, setJobStatus } = useAdminState();
  const [tab, setTab] = useState<Tab>("overview");

  const job = jobs.find((j) => j.id === jobId) || jobs[0];
  if (!job) return null;

  const employer = employers.find((e) => e.id === job.employerId);
  const jobApps = applications.filter((a) => a.jobId === job.id);
  const jobAudit = auditEntries.filter((a) => a.entityId === job.id);
  const dLeft = daysUntil(job.closingDate);

  return (
    <WmDrawer
      wide
      ariaLabel={`Job detail ${job.title}`}
      onClose={onClose}
      header={
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
            <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{job.id}</span>
            <JobStatusChip status={job.status} />
            {job.featured && <span className="wm-chip wm-chip--accent"><i className="bi bi-star-fill" /> #{job.featuredRank} {job.boostBadge}</span>}
          </div>
          <h3 className="wm-font-display fw-bold fs-6 m-0">{job.title}</h3>
          <div className="wm-fs-xs wm-text-secondary mt-1">
            {job.employerName} · {job.city}, {job.country}
          </div>
        </div>
      }
      tabs={
        <div className="wm-tabs">
          {([
            ["overview", "Overview"],
            ["requirements", `Requirements (${job.requirements.length})`],
            ["applicants", `Applicants (${jobApps.length})`],
            ["employer", "Employer"],
            ["audit", `Audit (${jobAudit.length})`],
          ] as [Tab, string][]).map(([k, l]) => (
            <button key={k} type="button" className={`wm-tab ${tab === k ? "wm-tab--active" : ""}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
      }
      footer={
        <>
          <div className="d-flex gap-2 flex-wrap">
            {can("manage:jobs") && (
              <>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("job-builder", { id: job.id })}>
                  <i className="bi bi-pencil" /> Edit
                </button>
                <button type="button" className="wm-btn wm-btn--soft wm-btn--sm" onClick={() => duplicateJob(job.id)}>
                  <i className="bi bi-copy" /> Duplicate
                </button>
                {job.status === "published" ? (
                  <button type="button" className="wm-btn wm-btn--soft-warning wm-btn--sm" onClick={() => onOpenOverlay("confirm-action", { kind: "job-close", id: job.id })}>
                    <i className="bi bi-archive" /> Close
                  </button>
                ) : (
                  <button type="button" className="wm-btn wm-btn--success wm-btn--sm" onClick={() => setJobStatus(job.id, "published", "Published from drawer")}>
                    <i className="bi bi-broadcast" /> Publish
                  </button>
                )}
              </>
            )}
            {can("boost:jobs") && job.status !== "closed" && (
              <button type="button" className="wm-btn wm-btn--accent wm-btn--sm" onClick={() => onOpenOverlay("boost-job", { id: job.id })}>
                <i className="bi bi-star-fill" /> Boost
              </button>
            )}
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onClose}>Close</button>
        </>
      }
    >
      {tab === "overview" && (
        <div className="d-flex flex-column gap-3">
          <div className="row row-cols-1 row-cols-sm-3 g-2">
            <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Salary (KES)</span><span className="wm-kv-value wm-mono">{kes(job.salaryKes)}</span><div className="wm-fs-xs wm-text-tertiary">{job.salaryNative}</div></div></div>
            <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Applications</span><span className="wm-kv-value wm-num">{job.applicationsCount}</span><div className="wm-fs-xs wm-text-tertiary">{job.positionsFilled}/{job.positionsOpen} filled</div></div></div>
            <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Closing</span><span className="wm-kv-value">{fmtShortDate(job.closingDate)}</span><div className="wm-fs-xs wm-text-tertiary">{dLeft < 0 ? "Closed" : `${dLeft}d left`}</div></div></div>
          </div>
          <div className="wm-card--nested">
            <div className="wm-fs-label wm-text-tertiary mb-2">Role Summary</div>
            <p className="wm-fs-sm wm-text-secondary m-0">{job.summary}</p>
            <div className="d-flex flex-wrap gap-1 mt-3">
              <RegionBadge region={job.region} />
              <SectorBadge sector={job.sector} />
              <span className="wm-chip wm-chip--slate text-capitalize">Scope: {job.publishScope}</span>
            </div>
          </div>
          <div className="wm-card--nested">
            <div className="wm-fs-label wm-text-tertiary mb-2">Eligible Financing Contracts</div>
            <div className="d-flex flex-wrap gap-1">
              {job.contractEligible.map((c) => <ContractBadge key={c} contract={c} />)}
            </div>
          </div>
          <div className="wm-card--nested">
            <div className="wm-fs-label wm-text-tertiary mb-2">Benefits &amp; Inclusions</div>
            <ul className="m-0 ps-3 wm-fs-sm wm-text-secondary">
              {job.benefits.map((b) => <li key={b} className="mb-1">{b}</li>)}
            </ul>
          </div>
        </div>
      )}

      {tab === "requirements" && (
        <div className="d-flex flex-column gap-2">
          <div className="wm-callout wm-callout--info">
            <i className="bi bi-info-circle-fill wm-text-brand" />
            Region-aware checklist for <strong className="ms-1">{job.country}</strong>. Drives the worker apply wizard (J-3) &amp; AD-4 verification.
          </div>
          {job.requirements.map((r) => (
            <div key={r.key} className="wm-card--nested d-flex align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <i className={`bi ${r.mandatory ? "bi-check-square-fill wm-text-brand" : "bi-square wm-text-muted"}`} />
                <span className="wm-fs-sm fw-medium">{r.label}</span>
              </div>
              <div className="d-flex gap-1">
                {r.regionSpecific && <span className="wm-chip wm-chip--purple">Region Rule</span>}
                <span className={`wm-chip ${r.mandatory ? "wm-chip--primary" : "wm-chip--slate"}`}>{r.mandatory ? "Mandatory" : "Optional"}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "applicants" && (
        <div className="d-flex flex-column gap-2">
          {jobApps.length === 0 ? (
            <div className="wm-empty"><i className="bi bi-people" /><span className="wm-fs-xs">No linked Phase-1 applicant rows yet ({job.applicationsCount} aggregate).</span></div>
          ) : (
            jobApps.map((a) => (
              <div key={a.id} className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
                <div>
                  <div className="fw-semibold wm-fs-sm">{a.memberName} <span className="wm-mono wm-fs-xs wm-text-tertiary">({a.id})</span></div>
                  <div className="d-flex gap-1 mt-1"><AppStatusChip state={a.state} /><ContractBadge contract={a.contractType} compact /></div>
                  <div className="wm-fs-xs wm-text-tertiary mt-1">Recruiter: {a.recruiterName || "Direct"} · Financed {kes(a.workmoFinancedKes)}</div>
                </div>
                <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--xs" onClick={() => onOpenOverlay("app-detail", { id: a.id })}>Open</button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "employer" && employer && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card--nested">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <strong className="wm-fs-sm">{employer.name}</strong>
              {employer.verified && <span className="wm-chip wm-chip--success"><i className="bi bi-patch-check-fill" /> Verified</span>}
            </div>
            <div className="wm-kv-grid">
              <div><span className="wm-kv-label">License</span><span className="wm-kv-value wm-mono">{employer.licenseNo}</span></div>
              <div><span className="wm-kv-label">Expiry</span><span className="wm-kv-value">{fmtShortDate(employer.licenseExpiry)}</span></div>
              <div><span className="wm-kv-label">Contact</span><span className="wm-kv-value">{employer.contactName}</span></div>
              <div><span className="wm-kv-label">Placements</span><span className="wm-kv-value wm-num">{employer.placementCount}</span></div>
            </div>
            <p className="wm-fs-xs wm-text-secondary mt-3 mb-0">{employer.termsSummary}</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--sm align-self-start" onClick={() => onOpenOverlay("employer-detail", { id: employer.id })}>
            Open Full Employer Profile <i className="bi bi-arrow-right" />
          </button>
        </div>
      )}

      {tab === "audit" && (
        <div className="wm-timeline">
          {jobAudit.length === 0 ? (
            <div className="wm-fs-xs wm-text-tertiary">Created by {job.createdBy} on {fmtDate(job.createdAt)}.</div>
          ) : (
            jobAudit.map((a) => (
              <div key={a.id} className="wm-timeline-item">
                <span className="wm-timeline-dot" />
                <div className="fw-bold wm-fs-xs">{a.action}</div>
                <div className="wm-fs-xs wm-text-secondary">{a.reason}</div>
                <div className="wm-fs-xs wm-text-tertiary mt-1">{a.actor} · {fmtDate(a.timestamp)}</div>
              </div>
            ))
          )}
        </div>
      )}
    </WmDrawer>
  );
}
