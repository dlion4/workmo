import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { Application } from "../../types";
import { WmDrawer } from "../shared/OverlayPrimitives";
import { RegionBadge, ContractBadge, AppStatusChip, SectorBadge, SimulatedBadge } from "../shared/Badges";
import { ProgressRing } from "../shared/ProgressRing";
import { kes, fmtDate, fmtShortDate } from "../../utils/format";
import {
  buildChecklist,
  displayVerifier,
  factorCounts,
  fmtDuration,
  slaFor,
  verifyDurationHours,
} from "../../utils/verification";

interface ApplicationDetailDrawerProps {
  appId: string;
  onClose: () => void;
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

type Tab = "application" | "documents" | "factors" | "comms" | "audit";

const DOC_META: { key: keyof Application["documentsStatus"]; label: string; icon: string }[] = [
  { key: "passport", label: "Passport bio-data page", icon: "bi-person-vcard" },
  { key: "medical", label: "Medical fitness / GAMCA", icon: "bi-heart-pulse" },
  { key: "policeClearance", label: "DCI police clearance", icon: "bi-shield-check" },
  { key: "visa", label: "Visa / work permit", icon: "bi-airplane" },
  { key: "contract", label: "Signed financing contract", icon: "bi-file-earmark-check" },
];

const STATUS_TONE: Record<string, string> = {
  verified: "wm-chip--success",
  signed: "wm-chip--success",
  pending: "wm-chip--warning",
  uploading: "wm-chip--warning",
  missing: "wm-chip--danger",
  rejected: "wm-chip--danger",
  approved: "wm-chip--success",
  disbursed: "wm-chip--success",
};

export function ApplicationDetailDrawer({ appId, onClose, onOpenOverlay }: ApplicationDetailDrawerProps) {
  const { applications, members, jobs, localCoverRequests, sponsorCases, auditEntries, can, rectifyApplication, addToast } = useAdminState();
  const [tab, setTab] = useState<Tab>("application");
  const [message, setMessage] = useState("");

  const app = applications.find((a) => a.id === appId) || applications[0];

  if (!app) return null;

  const canVerify = can("verify:applications");
  const canViewClients = can("view:clients");
  const canViewJobs = can("view:jobs");

  const lc = localCoverRequests.find((l) => l.applicationId === app.id);
  const sc = sponsorCases.find((s) => s.applicationId === app.id);
  const checklist = buildChecklist(app, { localCover: lc, sponsorCase: sc });
  const fc = factorCounts(checklist);
  const sla = slaFor(app);
  const dur = verifyDurationHours(app);
  const member = members.find((m) => m.id === app.memberId);
  const job = jobs.find((j) => j.id === app.jobId);
  const appAudit = auditEntries.filter((a) => a.entity === "Application" && a.entityId === app.id);
  const openState = app.state === "submitted" || app.state === "verifying";

  const tabs: { key: Tab; label: string }[] = [
    { key: "application", label: "Application" },
    { key: "documents", label: "Documents" },
    { key: "factors", label: `Factors (${fc.verified}/${fc.total})` },
    { key: "comms", label: "Comms" },
    { key: "audit", label: `Audit (${appAudit.length})` },
  ];

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    addToast("info", "Message Queued (SIMULATED)", `WhatsApp/SMS message sent to ${app.memberName} (${app.memberPhone}).`);
    setMessage("");
  };

  return (
    <WmDrawer
      wide
      ariaLabel={`Application ${app.id}`}
      onClose={onClose}
      header={
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
            <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{app.id}</span>
            <AppStatusChip state={app.state} />
            {app.flagged && <span className="wm-chip wm-chip--sos wm-pulse">SLA backlog</span>}
          </div>
          <h3 className="wm-font-display fw-bold fs-6 m-0">{app.memberName}</h3>
          <div className="wm-fs-xs wm-text-secondary mt-1">
            {app.jobTitle} · {app.country} · submitted {fmtShortDate(app.createdAt)}
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
            <span className="wm-fs-xs wm-text-tertiary">Verifier:</span>
            <span className="wm-chip wm-chip--slate">{displayVerifier(app)}</span>
            {sla.status !== "decided" ? (
              <span className={`wm-chip ${sla.status === "breach" ? "wm-chip--sos" : sla.status === "warning" ? "wm-chip--warning" : "wm-chip--success"}`}>
                {Math.floor(sla.hours)}h in stage / {sla.target}h SLA
              </span>
            ) : dur !== null ? (
              <span className="wm-chip wm-chip--slate">Verified in {fmtDuration(dur)}</span>
            ) : null}
          </div>
        </div>
      }
      tabs={
        <div className="wm-tabs">
          {tabs.map((t) => (
            <button key={t.key} type="button" className={`wm-tab ${tab === t.key ? "wm-tab--active" : ""}`} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
      }
      footer={
        <>
          <div className="d-flex gap-2 flex-wrap">
            {canVerify && (
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("request-info", { id: app.id })}>
                <i className="bi bi-question-circle" /> Request Info
              </button>
            )}
            {canVerify && (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("verify-wizard", { id: app.id })}>
                <i className="bi bi-shield-check" /> Verify Wizard
              </button>
            )}
            {canVerify && app.state === "submitted" && (
              <button type="button" className="wm-btn wm-btn--warning wm-btn--sm" onClick={() => rectifyApplication(app.id, "verifying", "Verification started from detail drawer")}>
                Start Verify
              </button>
            )}
            {canVerify && app.state === "approved" && (
              <button type="button" className="wm-btn wm-btn--purple wm-btn--sm" onClick={() => rectifyApplication(app.id, "contracted", "Financing contract signed")}>
                Contract
              </button>
            )}
            {canVerify && app.state === "contracted" && (
              <button type="button" className="wm-btn wm-btn--navy wm-btn--sm" onClick={() => rectifyApplication(app.id, "secured", "Visa & air ticket confirmed")}>
                Mark Secured
              </button>
            )}
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onClose}>Close</button>
        </>
      }
    >
      {/* ── Tab: Application ── */}
      {tab === "application" && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card--nested">
            <div className="wm-fs-label wm-text-tertiary mb-2">Applicant &amp; Submission</div>
            <div className="wm-kv-grid">
              <div><span className="wm-kv-label">Member</span><span className="wm-kv-value wm-mono">{app.memberId}</span></div>
              <div><span className="wm-kv-label">Phone</span><span className="wm-kv-value wm-mono">{app.memberPhone}</span></div>
              <div><span className="wm-kv-label">County</span><span className="wm-kv-value">{app.memberCounty}</span></div>
              <div><span className="wm-kv-label">Recruiter</span><span className="wm-kv-value">{app.recruiterName || "Direct applicant"}</span></div>
              <div><span className="wm-kv-label">Submitted</span><span className="wm-kv-value">{fmtDate(app.createdAt)}</span></div>
              <div><span className="wm-kv-label">Assigned Verifier</span><span className="wm-kv-value">{displayVerifier(app)}</span></div>
            </div>
          </div>

          <div className="wm-card--nested">
            <span className="wm-kv-label mb-1">Target Placement</span>
            <div className="fw-bold wm-fs-sm mb-1">{app.jobTitle}</div>
            <div className="wm-fs-xs wm-text-secondary mb-2">{job?.employerName || "Partner employer"} · {app.country}</div>
            <div className="d-flex flex-wrap gap-1">
              <RegionBadge region={app.region} />
              <SectorBadge sector={app.sector} />
              <ContractBadge contract={app.contractType} />
            </div>
            <div className="d-flex gap-2 flex-wrap mt-3">
              {canViewClients && member && (
                <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--xs" onClick={() => onOpenOverlay("client-detail", { id: app.memberId })}>
                  <i className="bi bi-person-badge" /> Open Client 360°
                </button>
              )}
              {canViewJobs && job && (
                <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => onOpenOverlay("job-detail", { id: app.jobId })}>
                  <i className="bi bi-briefcase" /> Open Job Posting
                </button>
              )}
            </div>
          </div>

          <div className="row row-cols-2 g-2">
            <div className="col">
              <div className="wm-card--nested h-100">
                <span className="wm-kv-label">WORKMO Financed</span>
                <span className="wm-kv-value wm-mono wm-text-brand">{kes(app.workmoFinancedKes)}</span>
              </div>
            </div>
            <div className="col">
              <div className="wm-card--nested h-100">
                <span className="wm-kv-label">Worker Upfront</span>
                <span className="wm-kv-value wm-mono">{kes(app.workerPaidUpfrontKes)}</span>
              </div>
            </div>
          </div>

          {(lc || sc) && (
            <div className="d-flex flex-column gap-2">
              {lc && (
                <div className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{lc.id}</span>
                      <span className={`wm-chip text-capitalize ${STATUS_TONE[lc.status] || "wm-chip--slate"}`}>{lc.status}</span>
                    </div>
                    <div className="wm-fs-xs wm-text-secondary">First-month cover request · {kes(lc.requestedKes)}</div>
                  </div>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => onOpenOverlay("local-cover", { id: lc.id })}>
                    {canVerify && lc.status === "pending" ? "Review Cover" : "View Cover"}
                  </button>
                </div>
              )}
              {sc && (
                <div className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{sc.id}</span>
                      <span className={`wm-chip text-capitalize ${STATUS_TONE[sc.status] || "wm-chip--slate"}`}>{sc.status}</span>
                    </div>
                    <div className="wm-fs-xs wm-text-secondary text-capitalize">
                      {sc.kind} case{sc.sponsorName ? ` · ${sc.sponsorName}` : ""}
                    </div>
                  </div>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => onOpenOverlay("sponsor-case", { id: sc.id })}>
                    {canVerify && sc.status === "pending" ? "Review Case" : "View Case"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Tab: Documents ── */}
      {tab === "documents" && (
        <div className="d-flex flex-column gap-2">
          <div className="wm-callout wm-callout--info">
            <i className="bi bi-info-circle-fill wm-text-brand" />
            <span>Document vault runs in simulated e-sign mode in Phase 1. Attach or verify documents in the Verify Wizard (S5).</span>
          </div>
          {DOC_META.map((d) => {
            const status = app.documentsStatus[d.key];
            return (
              <div key={d.key} className="wm-card--nested d-flex align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2">
                  <i className={`bi ${d.icon} wm-text-brand fs-5`} aria-hidden="true" />
                  <div>
                    <div className="fw-semibold wm-fs-sm">{d.label}</div>
                    <div className="wm-mono wm-fs-xs wm-text-tertiary">WM-DOC-{app.id.slice(-5)}-{d.key.slice(0, 2).toUpperCase()}</div>
                  </div>
                </div>
                <span className={`wm-chip text-capitalize ${STATUS_TONE[status] || "wm-chip--slate"}`}>{status}</span>
              </div>
            );
          })}
          <div className="wm-fs-xs wm-text-tertiary mt-1">
            e-Sign hash stub: <span className="wm-mono">sha256:9d41c0…a7f2</span> · simulated signature audit retained for 7 years (DPA 2019).
          </div>
        </div>
      )}

      {/* ── Tab: Factors ── */}
      {tab === "factors" && (
        <div className="d-flex flex-column gap-2">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-1">
            <div className="d-flex align-items-center gap-2">
              <ProgressRing
                percentage={fc.total ? (fc.verified / fc.total) * 100 : 0}
                size={44}
                strokeWidth={4}
                color={fc.rejected ? "var(--brand-danger)" : fc.pending ? "var(--brand-accent)" : "var(--brand-success)"}
              />
              <div>
                <div className="fw-bold wm-fs-sm">{fc.verified} of {fc.total} factors verified</div>
                <div className="wm-fs-xs wm-text-tertiary">{fc.pending} pending · {fc.rejected} rejected</div>
              </div>
            </div>
            {canVerify && (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("verify-wizard", { id: app.id })}>
                <i className="bi bi-shield-check" /> Run Verification
              </button>
            )}
          </div>
          {checklist.map((f) => (
            <div
              key={f.factor}
              className="wm-card--nested"
              style={{
                borderLeft: `3px solid ${f.status === "verified" ? "var(--brand-success)" : f.status === "rejected" ? "var(--brand-danger)" : "var(--brand-warning)"}`,
              }}
            >
              <div className="d-flex align-items-start justify-content-between gap-2">
                <div>
                  <div className="fw-semibold wm-fs-sm">{f.factor}</div>
                  <div className="wm-fs-xs wm-text-secondary mt-1">{f.evidence}</div>
                </div>
                <span className={`wm-chip text-capitalize flex-shrink-0 ${STATUS_TONE[f.status] || "wm-chip--slate"}`}>{f.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Tab: Comms ── */}
      {tab === "comms" && (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex align-items-center justify-content-between gap-2">
            <span className="wm-fs-label wm-text-tertiary">Client Thread · {app.memberName}</span>
            <SimulatedBadge />
          </div>
          <div className="d-flex flex-column gap-2">
            <div className="wm-card--nested">
              <div className="wm-fs-xs wm-text-tertiary mb-1">WORKMO System · {fmtDate(app.createdAt)}</div>
              <div className="wm-fs-xs">
                Application {app.id} received for {app.jobTitle} ({app.country}). Verification SLA started with {displayVerifier(app)}.
              </div>
            </div>
            {app.stateTrail.slice(1).map((t, i) => (
              <div key={`${t.state}-${i}`} className="wm-card--nested">
                <div className="wm-fs-xs wm-text-tertiary mb-1">{t.actor} · {fmtDate(t.at)}</div>
                <div className="wm-fs-xs">
                  State update: <strong className="text-capitalize">{t.state}</strong>. Client notified via in-app + SMS (SIMULATED).
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={sendMessage} className="d-flex flex-column gap-2">
            <label className="wm-label" htmlFor="wm-app-msg">Send a message to {app.memberPhone}</label>
            <textarea
              id="wm-app-msg"
              className="wm-textarea"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Please upload the GAMCA medical certificate before 26 Mar."
            />
            <div className="d-flex justify-content-end">
              <button type="submit" className="wm-btn wm-btn--primary wm-btn--sm">
                <i className="bi bi-send" /> Send Message (SIMULATED)
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Tab: Audit ── */}
      {tab === "audit" && (
        <div className="wm-timeline">
          {appAudit.length > 0 ? (
            appAudit.map((a) => (
              <div key={a.id} className="wm-timeline-item">
                <span className="wm-timeline-dot" />
                <div className="fw-bold wm-fs-xs">
                  {a.action} <span className="wm-mono wm-text-tertiary">({a.id})</span>
                </div>
                {a.beforeValue && <div className="wm-fs-xs wm-text-tertiary">Before: {a.beforeValue}</div>}
                {a.afterValue && <div className="wm-fs-xs wm-text-tertiary">After: {a.afterValue}</div>}
                <div className="wm-fs-xs wm-text-secondary mt-1">{a.reason}</div>
                <div className="wm-fs-xs wm-text-tertiary mt-1">{a.actor} · {fmtDate(a.timestamp)}</div>
              </div>
            ))
          ) : (
            app.stateTrail.map((t, i) => (
              <div key={i} className="wm-timeline-item">
                <span className="wm-timeline-dot" />
                <div className="fw-bold wm-fs-xs text-capitalize">State → {t.state}</div>
                <div className="wm-fs-xs wm-text-tertiary">{t.actor} · {fmtDate(t.at)}</div>
              </div>
            ))
          )}
          {canVerify && openState && (
            <div className="wm-fs-xs wm-text-tertiary mt-1">
              <i className="bi bi-info-circle me-1" />
              Decisions taken in this session are appended to the immutable HMAC audit trail.
            </div>
          )}
        </div>
      )}
    </WmDrawer>
  );
}
