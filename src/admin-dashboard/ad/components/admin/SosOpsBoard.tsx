import { useAdminState } from "../../services/stateStore";
import { SeverityBadge } from "../shared/Badges";
import { kes, relativeTime } from "../../utils/format";

interface SosOpsBoardProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

export function SosOpsBoard({ onOpenOverlay, onNavigate }: SosOpsBoardProps) {
  const { sosIncidents, can } = useAdminState();
  const activeCount = sosIncidents.filter((s) => s.status !== "resolved").length;

  const statusTone: Record<string, string> = {
    triggered: "wm-chip--sos",
    acknowledged: "wm-chip--warning",
    dispatched: "wm-chip--primary",
    extracting: "wm-chip--purple",
    repatriated: "wm-chip--success",
    resolved: "wm-chip--slate",
  };

  return (
    <section className="wm-card mb-4 wm-reveal">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S5</span>
            <span className="wm-live-dot wm-live-dot--sos wm-pulse" />
            SOS Ops Board
            <span className="wm-chip wm-chip--sos">{activeCount} in-flight</span>
          </h2>
          <p className="wm-section-sub">Active emergency incidents — field agent dispatch, consulate liaison &amp; fund claims.</p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          {can("dispatch:sos") && (
            <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" onClick={() => onOpenOverlay("dispatch-sos")}>
              <i className="bi bi-broadcast-pin" /> Dispatch Agent
            </button>
          )}
          <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/sos")}>
            Open AD-9 <i className="bi bi-arrow-right" />
          </button>
        </div>
      </div>

      <div className="wm-table-wrap wm-table-wrap--stack">
        <table className="wm-table wm-table--stack">
          <thead>
            <tr>
              <th>Ref / Age</th>
              <th>Member / Location</th>
              <th>Category &amp; Severity</th>
              <th>Agent</th>
              <th>Status &amp; ETA</th>
              <th>Fund Claim</th>
              <th className="text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            {sosIncidents.map((inc) => (
              <tr key={inc.id} className="wm-row-clickable" onClick={() => onOpenOverlay("sos-incident", { id: inc.id })}>
                <td className="wm-td-head" data-label="Ref">
                  <div>
                    <div className="wm-mono fw-bold wm-fs-xs wm-text-brand">{inc.id}</div>
                    <div className="wm-fs-xs wm-text-tertiary">{relativeTime(inc.createdAt)}</div>
                  </div>
                </td>
                <td data-label="Member">
                  <div>
                    <div className="fw-semibold wm-fs-sm">{inc.memberName}</div>
                    <div className="wm-fs-xs wm-text-secondary">
                      <i className="bi bi-geo-alt-fill wm-text-sos me-1" />{inc.city}, {inc.country}
                    </div>
                  </div>
                </td>
                <td data-label="Severity">
                  <div className="d-flex flex-column align-items-md-start align-items-end gap-1">
                    <span className="wm-fs-xs text-capitalize">{inc.category.replace("-", " ")}</span>
                    <SeverityBadge severity={inc.severity} />
                  </div>
                </td>
                <td data-label="Agent">
                  {inc.agentName ? (
                    <div>
                      <div className="fw-medium wm-fs-xs">{inc.agentName}</div>
                      <div className="wm-mono wm-fs-xs wm-text-tertiary">{inc.agentPhone}</div>
                    </div>
                  ) : (
                    <span className="wm-chip wm-chip--warning">Unassigned</span>
                  )}
                </td>
                <td data-label="Status">
                  <div className="d-flex flex-column align-items-md-start align-items-end gap-1">
                    <span className={`wm-chip text-capitalize ${statusTone[inc.status] || "wm-chip--slate"}`}>{inc.status}</span>
                    <span className="wm-fs-xs wm-text-tertiary">ETA: <strong>{inc.eta}</strong></span>
                  </div>
                </td>
                <td data-label="Fund Claim">
                  <span className="wm-mono fw-bold wm-fs-xs">{kes(inc.fundClaimKes)}</span>
                </td>
                <td className="text-end" data-label="Action" onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="wm-btn wm-btn--navy wm-btn--xs" onClick={() => onOpenOverlay("sos-incident", { id: inc.id })}>
                    Command <i className="bi bi-arrow-right" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
