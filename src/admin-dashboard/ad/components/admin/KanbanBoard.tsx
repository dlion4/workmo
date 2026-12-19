import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { Application, ApplicationState } from "../../types";
import { RegionBadge, ContractBadge } from "../shared/Badges";
import { ProgressRing } from "../shared/ProgressRing";
import { kes, fmtShortDate } from "../../utils/format";

interface KanbanBoardProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

export function KanbanBoard({ onOpenOverlay, onNavigate }: KanbanBoardProps) {
  const { applications, rectifyApplication, can, flashMap } = useAdminState();
  const [filterRegion, setFilterRegion] = useState("all");

  const columns: { key: ApplicationState | "approved-rejected"; cls: string; title: string; icon: string }[] = [
    { key: "submitted", cls: "submitted", title: "Submitted", icon: "bi-send" },
    { key: "verifying", cls: "verifying", title: "Verifying", icon: "bi-search" },
    { key: "approved-rejected", cls: "approved", title: "Approved / Rejected", icon: "bi-check2-circle" },
    { key: "contracted", cls: "contracted", title: "Contracted", icon: "bi-file-earmark-check" },
    { key: "secured", cls: "secured", title: "Secured", icon: "bi-shield-check" },
  ];

  const filtered = applications.filter((a) => filterRegion === "all" || a.region === filterRegion);
  const forCol = (k: string): Application[] =>
    k === "approved-rejected"
      ? filtered.filter((a) => a.state === "approved" || a.state === "rejected")
      : filtered.filter((a) => a.state === k);

  const docPct = (d: Application["documentsStatus"]) => {
    const done = [d.passport === "verified", d.medical === "verified", d.policeClearance === "verified", d.visa === "verified", d.contract === "signed"].filter(Boolean).length;
    return (done / 5) * 100;
  };

  return (
    <section className="wm-card mb-4 wm-reveal">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S3</span>
            Applications Verification Board
            <span className="wm-chip wm-chip--primary">{applications.length} total</span>
          </h2>
          <p className="wm-section-sub">Submitted → Verifying → Approved/Rejected → Contracted → Secured. Click any card to inspect.</p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <select
            aria-label="Filter applications by region"
            className="wm-select"
            value={filterRegion}
            onChange={(e) => setFilterRegion(e.target.value)}
          >
            <option value="all">All Regions</option>
            <option value="gulf">Gulf</option>
            <option value="europe">Europe</option>
            <option value="uk">UK</option>
            <option value="local">Kenya / Local</option>
          </select>
          <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/applications")}>
            Open AD-4 <i className="bi bi-arrow-right" />
          </button>
        </div>
      </div>

      <div className="wm-kanban-track">
        {columns.map((col) => {
          const items = forCol(col.key);
          const sum = items.reduce((s, a) => s + a.workmoFinancedKes, 0);
          return (
            <div key={col.key} className={`wm-kanban-col wm-kanban-col--${col.cls}`}>
              <div className="wm-kanban-head">
                <span className="d-flex align-items-center gap-2 fw-bold wm-fs-xs text-uppercase">
                  <i className={`bi ${col.icon}`} />
                  {col.title}
                </span>
                <span className="wm-chip wm-chip--slate wm-num">{items.length}</span>
              </div>
              <div className="wm-kanban-sub">
                <span>Financed</span>
                <strong className="wm-mono wm-text-primary">{kes(sum)}</strong>
              </div>
              <div className="wm-kanban-list">
                {items.length === 0 ? (
                  <div className="wm-empty">
                    <i className="bi bi-inbox" />
                    <span className="wm-fs-xs">Empty stage</span>
                  </div>
                ) : (
                  items.map((app) => {
                    const pct = docPct(app.documentsStatus);
                    const rej = app.state === "rejected";
                    return (
                      <div
                        key={app.id}
                        className={`wm-kanban-card ${rej ? "wm-kanban-card--rejected" : ""} ${flashMap[app.id] || ""}`}
                        onClick={() => onOpenOverlay("app-detail", { id: app.id })}
                      >
                        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                          <div className="min-w-0">
                            <span className="wm-mono wm-fs-xs wm-text-tertiary d-block">{app.id}</span>
                            <div className="fw-bold wm-fs-sm text-truncate">{app.memberName}</div>
                          </div>
                          <ProgressRing
                            percentage={pct}
                            size={34}
                            strokeWidth={3}
                            color={rej ? "var(--brand-danger)" : pct >= 80 ? "var(--brand-success)" : "var(--brand-accent)"}
                          />
                        </div>
                        <div className="wm-fs-xs wm-text-secondary text-truncate mb-2">{app.jobTitle}</div>
                        <div className="d-flex flex-wrap gap-1 mb-2">
                          <RegionBadge region={app.region} />
                          <ContractBadge contract={app.contractType} compact />
                          {app.flagged && <span className="wm-chip wm-chip--sos wm-pulse">SLA</span>}
                        </div>
                        <div className="d-flex align-items-center justify-content-between pt-2 border-top wm-fs-xs">
                          <strong className="wm-mono">{kes(app.workmoFinancedKes)}</strong>
                          <span className="wm-text-tertiary">{fmtShortDate(app.createdAt)}</span>
                        </div>
                        {can("verify:applications") && (
                          <div className="d-flex justify-content-end gap-1 mt-2" onClick={(e) => e.stopPropagation()}>
                            {app.state === "submitted" && (
                              <button type="button" className="wm-btn wm-btn--soft-warning wm-btn--xs" onClick={() => rectifyApplication(app.id, "verifying", "Moved to verification")}>
                                Start Verify
                              </button>
                            )}
                            {app.state === "verifying" && (
                              <button type="button" className="wm-btn wm-btn--soft-success wm-btn--xs" onClick={() => rectifyApplication(app.id, "approved", "Quick approved")}>
                                Approve
                              </button>
                            )}
                            {app.state === "approved" && (
                              <button type="button" className="wm-btn wm-btn--soft-purple wm-btn--xs" onClick={() => rectifyApplication(app.id, "contracted", "Contract signed")}>
                                Contract
                              </button>
                            )}
                            {app.state === "contracted" && (
                              <button type="button" className="wm-btn wm-btn--soft-primary wm-btn--xs" onClick={() => rectifyApplication(app.id, "secured", "Visa & ticket issued")}>
                                Mark Secured
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
