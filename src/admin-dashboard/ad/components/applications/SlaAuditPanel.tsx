import { useAdminState } from "../../services/stateStore";
import { fmtDate, relativeTime } from "../../utils/format";
import { displayVerifier, slaFor } from "../../utils/verification";
import { SlaChip } from "./SlaChip";

interface SlaAuditPanelProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

export function SlaAuditPanel({ onOpenOverlay }: SlaAuditPanelProps) {
  const { applications, auditEntries, can } = useAdminState();
  const canVerify = can("verify:applications");

  const active = applications.filter((a) => a.state === "submitted" || a.state === "verifying");
  const ranked = active
    .map((app) => ({ app, sla: slaFor(app) }))
    .sort((x, y) => y.sla.hours / y.sla.target - x.sla.hours / x.sla.target);

  const onTrack = ranked.filter((r) => r.sla.status === "ok").length;
  const atRisk = ranked.filter((r) => r.sla.status === "warning").length;
  const breached = ranked.filter((r) => r.sla.status === "breach").length;

  const appAudit = auditEntries.filter((a) => a.entity === "Application");
  const backlog = ranked.slice(0, 6);

  return (
    <section className="wm-card wm-reveal" aria-label="SLA backlog and application audit">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S8</span>
            SLA, Backlog &amp; Application Audit
            <span className="wm-chip wm-chip--success">{onTrack} on track</span>
            <span className="wm-chip wm-chip--warning">{atRisk} at risk</span>
            <span className={`wm-chip ${breached ? "wm-chip--sos wm-pulse" : "wm-chip--slate"}`}>{breached} breached</span>
          </h2>
          <p className="wm-section-sub">
            Stage targets: Submitted ≤ 24h, Verifying ≤ 48h. Backlog ranked by SLA pressure; every verification action is audit-logged with actor, before/after, and reason.
          </p>
        </div>
        {can("export:audit") && (
          <button type="button" className="wm-btn wm-btn--navy wm-btn--sm" onClick={() => onOpenOverlay("audit-export", { scope: "applications" })}>
            <i className="bi bi-file-earmark-binary" /> HMAC Audit Export
          </button>
        )}
      </div>

      <div className="wm-fs-label wm-text-secondary mb-2">SLA backlog — active verification stages</div>
      {backlog.length === 0 ? (
        <div className="wm-card--nested wm-empty mb-3">
          <i className="bi bi-check2-all wm-text-success" />
          <span className="wm-fs-xs">No applications waiting in submitted or verifying stages.</span>
        </div>
      ) : (
        <div className="row row-cols-1 row-cols-lg-2 g-2 mb-2">
          {backlog.map(({ app, sla }) => (
            <div className="col" key={app.id}>
              <div className={`wm-backlog-row ${sla.status === "breach" ? "wm-backlog-row--breach" : ""}`}>
                <div className="d-flex align-items-center gap-2 min-w-0">
                  <div className="min-w-0">
                    <div className="fw-semibold wm-fs-sm text-truncate">
                      {app.memberName}
                      {sla.status === "breach" && <span className="wm-chip wm-chip--sos ms-2">SLA breach</span>}
                    </div>
                    <div className="wm-fs-xs wm-text-tertiary text-truncate">
                      <span className="wm-mono">{app.id}</span> · {app.jobTitle} · {displayVerifier(app)}
                    </div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <SlaChip app={app} />
                  {canVerify && (
                    <button
                      type="button"
                      className="wm-btn wm-btn--outline wm-btn--xs"
                      onClick={() => onOpenOverlay("assign-verifier", { id: app.id })}
                      title="Assign or rebalance verifier"
                    >
                      <i className="bi bi-person-check" />
                    </button>
                  )}
                  <button
                    type="button"
                    className="wm-btn wm-btn--outline-primary wm-btn--xs"
                    onClick={() => onOpenOverlay("app-detail", { id: app.id })}
                  >
                    Open
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap pt-3 mt-3 border-top">
        <h3 className="wm-section-title" style={{ fontSize: "0.95rem" }}>
          Application Audit Trail
          <span className="wm-chip wm-chip--slate">{appAudit.length} entries</span>
        </h3>
        <span className="wm-fs-xs wm-text-tertiary">Immutable · actor · action · entity · before/after · reason · timestamp · IP</span>
      </div>

      {appAudit.length === 0 ? (
        <div className="wm-empty">
          <i className="bi bi-journal-text" />
          <span className="wm-fs-xs">No application audit entries yet. Decisions made here will appear instantly.</span>
        </div>
      ) : (
        <div className="wm-table-wrap wm-table-wrap--stack mt-3">
          <table className="wm-table wm-table--stack">
            <thead>
              <tr>
                <th>Ref / Time</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Before / After</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {appAudit.slice(0, 8).map((a) => (
                <tr key={a.id}>
                  <td className="wm-td-head" data-label="Ref">
                    <div>
                      <div className="wm-mono fw-bold wm-fs-xs">{a.id}</div>
                      <div className="wm-fs-xs wm-text-tertiary">{fmtDate(a.timestamp)}</div>
                    </div>
                  </td>
                  <td data-label="Actor">
                    <div className="fw-medium wm-fs-xs">{a.actor}</div>
                    <div className="wm-fs-xs wm-text-tertiary">{a.actorRole}</div>
                  </td>
                  <td data-label="Action">
                    <span className="wm-chip wm-chip--sq wm-chip--primary">{a.action}</span>
                  </td>
                  <td data-label="Entity">
                    <span className="wm-mono wm-fs-xs">{a.entityId}</span>
                    <div className="wm-fs-xs wm-text-tertiary">{relativeTime(a.timestamp)}</div>
                  </td>
                  <td data-label="Before / After">
                    <div className="wm-diff">
                      {a.beforeValue && <span className="wm-diff-before">− {a.beforeValue}</span>}
                      {a.afterValue && <span className="wm-diff-after">+ {a.afterValue}</span>}
                    </div>
                  </td>
                  <td data-label="Reason">
                    <span className="wm-fs-xs wm-text-secondary">{a.reason}</span>
                    {a.coSignedBy && (
                      <div className="wm-fs-xs wm-text-tertiary">
                        <i className="bi bi-people-fill me-1" />Co-signed: {a.coSignedBy}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
