import { useEffect, useMemo } from "react";
import { useAdminState } from "../services/stateStore";
import { StatCard } from "../components/shared/StatCard";
import { VerificationKanban } from "../components/applications/VerificationKanban";
import { ApplicationsTable } from "../components/applications/ApplicationsTable";
import { LocalCoverQueue } from "../components/applications/LocalCoverQueue";
import { SponsorEndowmentPanel } from "../components/applications/SponsorEndowmentPanel";
import { SlaAuditPanel } from "../components/applications/SlaAuditPanel";
import { avgVerifyHours, fmtDuration, slaFor } from "../utils/verification";

interface AdminApplicationsPageProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

export function AdminApplicationsPage({ onOpenOverlay, onNavigate }: AdminApplicationsPageProps) {
  const { applications, can, roleMeta } = useAdminState();

  useEffect(() => {
    document.title = "WORKMO — AD-4 Applications & Verification";
  }, []);

  const kpis = useMemo(() => {
    const count = (s: string) => applications.filter((a) => a.state === s).length;
    const active = applications.filter((a) => a.state === "submitted" || a.state === "verifying");
    const breached = active.filter((a) => slaFor(a).status === "breach").length;
    const atRisk = active.filter((a) => slaFor(a).status === "warning").length;
    return {
      submitted: count("submitted"),
      verifying: count("verifying"),
      approved: count("approved"),
      rejected: count("rejected"),
      contracted: count("contracted"),
      secured: count("secured"),
      frozen: count("frozen"),
      breached,
      atRisk,
      total: applications.length,
    };
  }, [applications]);

  const avg = useMemo(() => avgVerifyHours(applications), [applications]);
  const scopeOk = can("view:applications");
  const canVerify = can("verify:applications");

  return (
    <div className="page-admin-applications">
      <div className="wm-page-container">
        {/* Header */}
        <div className="wm-page-head">
          <div>
            <div className="wm-breadcrumb">
              <button type="button" onClick={() => onNavigate("/admin")}>Command</button>
              <i className="bi bi-chevron-right" />
              <span>Applications &amp; Verification</span>
            </div>
            <h1 className="wm-page-title">
              Applications &amp; Verification
              <span className="wm-page-code">AD-4</span>
            </h1>
            <p className="wm-page-subtitle">
              The verification &amp; onboarding workspace — factor checks, legitimacy decisions, local first-month cover, sponsor/endowment review, and the application state machine.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="wm-chip wm-chip--slate">
              <i className="bi bi-person-badge" aria-hidden="true" /> {roleMeta.title}
            </span>
            {can("export:audit") && (
              <button
                type="button"
                className="wm-btn wm-btn--outline wm-btn--sm"
                onClick={() => onOpenOverlay("audit-export", { scope: "applications" })}
              >
                <i className="bi bi-file-earmark-binary" /> Audit Export
              </button>
            )}
            {canVerify && (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("verify-wizard")}>
                <i className="bi bi-shield-check" /> Verify Wizard
              </button>
            )}
          </div>
        </div>

        {!scopeOk ? (
          <div className="wm-card wm-scope-notice wm-reveal">
            <span className="wm-stat-icon wm-tile--warning mx-auto mb-3" style={{ width: 56, height: 56, fontSize: "1.4rem" }}>
              <i className="bi bi-shield-lock-fill" />
            </span>
            <h2 className="wm-font-display fw-bold fs-4 mb-2">Applications &amp; Verification is outside your scope</h2>
            <p className="wm-fs-sm wm-text-secondary mb-2">
              You are signed in as <strong>{roleMeta.title}</strong> ({roleMeta.subtitle}).
            </p>
            <p className="wm-fs-sm wm-text-secondary mb-4">
              This workspace belongs to the Verification/Onboarding team and Super Admin. Actions and sections outside your scope are removed from the UI entirely — never rendered as disabled controls. Switch role from the top-bar RBAC chip to preview the full command view.
            </p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onNavigate("/admin")}>
                <i className="bi bi-speedometer2" /> Back to Command
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onNavigate("/admin/clients")}>
                <i className="bi bi-people" /> Clients (AD-2)
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onNavigate("/admin/jobs")}>
                <i className="bi bi-briefcase" /> Jobs (AD-3)
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* S1 — KPI Row */}
            <section className="mb-4 wm-reveal" aria-label="Verification KPIs">
              <div className="wm-section-head mb-3">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S1</span>
                    Verification KPIs
                    <span className="wm-chip wm-chip--slate">{kpis.total} applications</span>
                    {kpis.frozen > 0 && <span className="wm-chip wm-chip--slate">{kpis.frozen} frozen</span>}
                  </h2>
                  <p className="wm-section-sub">Pipeline counts across the state machine, with SLA pressure and average verification time.</p>
                </div>
                <div className="wm-sla-box">
                  <span className="wm-stat-icon wm-tile--primary">
                    <i className="bi bi-stopwatch" aria-hidden="true" />
                  </span>
                  <div>
                    <span className="wm-kv-label">Avg verify time</span>
                    <div className="wm-sla-box-value">{avg.avg === null ? "—" : fmtDuration(avg.avg)}</div>
                    <div className="wm-fs-xs wm-text-tertiary">
                      {avg.count} decided · target ≤ 48h
                    </div>
                  </div>
                </div>
              </div>

              <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-3">
                <div className="col">
                  <StatCard
                    label="Submitted"
                    value={kpis.submitted}
                    icon="bi-send"
                    tone="info"
                    delta="Awaiting triage"
                    deltaType="neutral"
                    subtext="≤ 24h SLA"
                    onClick={() => onOpenOverlay("app-detail", { id: applications.find((a) => a.state === "submitted")?.id || "" })}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="Verifying"
                    value={kpis.verifying}
                    icon="bi-search"
                    tone="warning"
                    delta={`${kpis.breached} breach · ${kpis.atRisk} at risk`}
                    deltaType={kpis.breached > 0 ? "urgent" : "neutral"}
                    pulse={kpis.verifying > 0}
                    subtext="≤ 48h SLA"
                    onClick={() => onOpenOverlay("assign-verifier", { id: applications.find((a) => a.state === "verifying")?.id || "" })}
                  />
                </div>
                <div className="col">
                  <StatCard label="Approved" value={kpis.approved} icon="bi-check-circle-fill" tone="success" delta="Ready to contract" deltaType="positive" subtext="Factor checks passed" />
                </div>
                <div className="col">
                  <StatCard
                    label="Rejected"
                    value={kpis.rejected}
                    icon="bi-x-circle-fill"
                    tone="danger"
                    delta="Audit-logged"
                    deltaType={kpis.rejected > 0 ? "negative" : "neutral"}
                    subtext="Client notified"
                  />
                </div>
                <div className="col">
                  <StatCard label="Contracted" value={kpis.contracted} icon="bi-file-earmark-check" tone="purple" delta="Awaiting visa" deltaType="neutral" subtext="Financing signed" />
                </div>
                <div className="col">
                  <StatCard label="Secured" value={kpis.secured} icon="bi-shield-check" tone="primary" delta="Deployable" deltaType="positive" subtext="Visa & ticket done" />
                </div>
              </div>
            </section>

            {/* S2 — Verification Kanban (drag to advance) */}
            <VerificationKanban onOpenOverlay={onOpenOverlay} />

            {/* S3 — Applications Table + S2 filter bar */}
            <ApplicationsTable onOpenOverlay={onOpenOverlay} />

            {/* S6 — Local first-month-cover queue */}
            <LocalCoverQueue onOpenOverlay={onOpenOverlay} />

            {/* S7 — Sponsor / endowment review */}
            <SponsorEndowmentPanel onOpenOverlay={onOpenOverlay} />

            {/* S8 — SLA + backlog + audit */}
            <SlaAuditPanel onOpenOverlay={onOpenOverlay} />

            <p className="wm-fs-xs wm-text-tertiary mt-3 mb-0">
              <i className="bi bi-info-circle me-1" />
              S4 (5-tab verification detail drawer) opens from any kanban card or table row. S5 (Verify Wizard) opens from kanban, table or the header button. Every overlay is deep-linkable via search params — browser Back closes it and reload restores it.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
