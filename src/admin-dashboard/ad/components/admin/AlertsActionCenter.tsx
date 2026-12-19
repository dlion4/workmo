import { useAdminState } from "../../services/stateStore";
import { AlertItem } from "../../types";
import { SeverityBadge } from "../shared/Badges";
import { kes } from "../../utils/format";

interface AlertsActionCenterProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

export function AlertsActionCenter({ onOpenOverlay, onNavigate }: AlertsActionCenterProps) {
  const { alerts, resolveAlert, can } = useAdminState();

  const visible = alerts.filter((a) => {
    if (a.type === "sos-unacknowledged") return can("view:sos");
    if (a.type === "overdue-loan" || a.type === "failed-disbursement") return can("view:finance");
    if (a.type === "compliance-gap") return can("manage:employers") || can("export:audit");
    return true;
  });

  const handleAction = (a: AlertItem) => {
    if (a.type === "sos-unacknowledged") return onOpenOverlay("sos-incident", { id: a.entityRef || "WM-SOS-2026-00021" });
    if (a.type === "overdue-loan") return onOpenOverlay("change-figure", { loanId: a.entityRef || "WM-LON-2026-00043" });
    if (a.type === "failed-disbursement") return onOpenOverlay("reconcile-disbursement", { alertId: a.id });
    if (a.type === "compliance-gap") return onOpenOverlay("employer-detail", { id: a.entityRef || "WM-EMP-001" });
    if (a.entityRef?.startsWith("WM-CR-")) return onNavigate("/admin/clients");
    return onOpenOverlay("app-detail", { id: a.entityRef || "WM-APP-2026-00103" });
  };

  const openCount = visible.filter((a) => a.status !== "resolved").length;

  return (
    <section className="wm-card mb-4 wm-reveal">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S7</span>
            Alerts &amp; Action Center
            <span className="wm-chip wm-chip--danger">{openCount} open</span>
          </h2>
          <p className="wm-section-sub">Verification backlog, overdue loans, failed disbursements, SOS &amp; compliance gaps.</p>
        </div>
        <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/compliance")}>
          Compliance (AD-12) <i className="bi bi-arrow-right" />
        </button>
      </div>

      <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
        {visible.map((alt) => {
          const resolved = alt.status === "resolved";
          const tone = resolved ? "resolved" : alt.severity === "critical" ? "critical" : alt.severity === "warning" ? "warning" : "";
          return (
            <div className="col" key={alt.id}>
              <div className={`wm-alert-card ${tone ? `wm-alert-card--${tone}` : ""}`}>
                <div>
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <SeverityBadge severity={alt.severity} />
                    <span className="wm-mono wm-fs-xs wm-text-tertiary">{alt.deadline}</span>
                  </div>
                  <h3 className="wm-fs-sm fw-bold mb-1">{alt.title}</h3>
                  <p className="wm-fs-xs wm-text-secondary mb-3">{alt.description}</p>
                </div>
                <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top">
                  <div>
                    {alt.amountKes !== undefined && <div className="wm-mono fw-bold wm-fs-xs">{kes(alt.amountKes)}</div>}
                    <div className="wm-mono wm-fs-xs wm-text-tertiary">{alt.entityRef}</div>
                  </div>
                  {resolved ? (
                    <span className="wm-chip wm-chip--success"><i className="bi bi-check-circle-fill" /> Resolved</span>
                  ) : (
                    <div className="d-flex gap-1">
                      <button
                        type="button"
                        className={`wm-btn wm-btn--xs ${alt.severity === "critical" ? "wm-btn--sos" : "wm-btn--primary"}`}
                        onClick={() => handleAction(alt)}
                      >
                        Act
                      </button>
                      <button type="button" className="wm-btn wm-btn--ghost wm-btn--xs" onClick={() => resolveAlert(alt.id, "Dismissed after review")}>
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
