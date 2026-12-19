import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { Application, ApplicationState } from "../../types";
import { RegionBadge, ContractBadge } from "../shared/Badges";
import { ProgressRing } from "../shared/ProgressRing";
import { kes, fmtShortDate } from "../../utils/format";
import { buildChecklist, factorCounts, displayVerifier } from "../../utils/verification";
import { SlaChip } from "./SlaChip";

interface VerificationKanbanProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

type ColKey = "submitted" | "verifying" | "approved-rejected" | "contracted" | "secured";

const COLUMNS: { key: ColKey; cls: string; title: string; icon: string }[] = [
  { key: "submitted", cls: "submitted", title: "Submitted", icon: "bi-send" },
  { key: "verifying", cls: "verifying", title: "Verifying", icon: "bi-search" },
  { key: "approved-rejected", cls: "approved", title: "Approved / Rejected", icon: "bi-check2-circle" },
  { key: "contracted", cls: "contracted", title: "Contracted", icon: "bi-file-earmark-check" },
  { key: "secured", cls: "secured", title: "Secured", icon: "bi-shield-check" },
];

/** Only forward transitions are accepted as drag-and-drop moves. */
function dropTarget(app: Application, colKey: string): { state: ApplicationState; reason: string } | null {
  if (colKey === "verifying" && app.state === "submitted") {
    return { state: "verifying", reason: "Kanban drag: verification started (submitted → verifying)" };
  }
  if (colKey === "approved-rejected" && app.state === "verifying") {
    return { state: "approved", reason: "Kanban drag: verification factors passed (verifying → approved)" };
  }
  if (colKey === "contracted" && app.state === "approved") {
    return { state: "contracted", reason: "Kanban drag: financing contract signed (approved → contracted)" };
  }
  if (colKey === "secured" && app.state === "contracted") {
    return { state: "secured", reason: "Kanban drag: visa & air ticket confirmed (contracted → secured)" };
  }
  return null;
}

export function VerificationKanban({ onOpenOverlay }: VerificationKanbanProps) {
  const { applications, localCoverRequests, sponsorCases, flashMap, can, rectifyApplication } = useAdminState();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);
  const canVerify = can("verify:applications");

  const draggingApp = draggingId ? applications.find((a) => a.id === draggingId) ?? null : null;

  const appsForCol = (key: ColKey): Application[] =>
    applications.filter((a) =>
      key === "approved-rejected" ? a.state === "approved" || a.state === "rejected" : a.state === key
    );

  const onDragOver = (e: React.DragEvent, colKey: ColKey) => {
    if (!draggingApp || !canVerify) return;
    if (!dropTarget(draggingApp, colKey)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (overCol !== colKey) setOverCol(colKey);
  };

  const onDrop = (e: React.DragEvent, colKey: ColKey) => {
    e.preventDefault();
    const id = draggingId || e.dataTransfer.getData("text/plain");
    setDraggingId(null);
    setOverCol(null);
    if (!id || !canVerify) return;
    const app = applications.find((a) => a.id === id);
    if (!app) return;
    const target = dropTarget(app, colKey);
    if (target) rectifyApplication(app.id, target.state, target.reason);
  };

  return (
    <section className="wm-card mb-4 wm-reveal" aria-label="Verification kanban">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S2</span>
            Verification Kanban
            <span className="wm-chip wm-chip--primary">{applications.length} applications</span>
            <span className="wm-chip wm-chip--warning"><span className="wm-live-dot wm-live-dot--warn wm-pulse" /> Live queue</span>
          </h2>
          <p className="wm-section-sub">
            Submitted → Verifying → Approved/Rejected → Contracted → Secured.
            {canVerify
              ? " Drag cards forward across stages; use the Verify Wizard for rejections and evidence."
              : " Drag-to-advance is available to verification and super-admin scopes only."}
          </p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span className="wm-fs-xs wm-text-tertiary">
            <i className="bi bi-grip-vertical me-1" />Drag handle
          </span>
          {canVerify && (
            <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--sm" onClick={() => onOpenOverlay("verify-wizard")}>
              <i className="bi bi-shield-check" /> Verify Wizard
            </button>
          )}
        </div>
      </div>

      <div className="wm-app-kanban">
        {COLUMNS.map((col) => {
          const items = appsForCol(col.key);
          const sum = items.reduce((s, a) => s + a.workmoFinancedKes, 0);
          const target = draggingApp ? dropTarget(draggingApp, col.key) : null;
          const isDroppable = Boolean(target);
          return (
            <div
              key={col.key}
              className={`wm-app-col wm-app-col--${col.cls} ${overCol === col.key && isDroppable ? "wm-app-col--droppable" : ""}`}
              onDragOver={(e) => onDragOver(e, col.key)}
              onDragLeave={() => setOverCol((prev) => (prev === col.key ? null : prev))}
              onDrop={(e) => onDrop(e, col.key)}
            >
              <div className="wm-app-col-head">
                <span className="d-flex align-items-center gap-2 fw-bold wm-fs-xs text-uppercase">
                  <i className={`bi ${col.icon}`} aria-hidden="true" />
                  {col.title}
                </span>
                <span className="wm-chip wm-chip--slate wm-num">{items.length}</span>
              </div>
              <div className="wm-app-col-sub">
                <span>Financed</span>
                <strong className="wm-mono wm-text-primary">{kes(sum)}</strong>
              </div>
              {draggingApp && isDroppable && target && (
                <div className="wm-app-col-hint">
                  <i className="bi bi-box-arrow-in-down me-1" />
                  {col.key === "approved-rejected"
                    ? "Drop to quick-approve this application"
                    : `Drop to move ${draggingApp.memberName.split(" ")[0]} → ${col.title}`}
                </div>
              )}

              <div className="wm-app-col-list">
                {items.length === 0 ? (
                  <div className="wm-empty">
                    <i className="bi bi-inbox" />
                    <span className="wm-fs-xs">No applications in this stage</span>
                  </div>
                ) : (
                  items.map((app) => {
                    const lc = localCoverRequests.find((l) => l.applicationId === app.id);
                    const sc = sponsorCases.find((s) => s.applicationId === app.id);
                    const checklist = buildChecklist(app, { localCover: lc, sponsorCase: sc });
                    const fc = factorCounts(checklist);
                    const pct = fc.total ? (fc.verified / fc.total) * 100 : 0;
                    const ringColor = fc.rejected
                      ? "var(--brand-danger)"
                      : fc.pending
                      ? "var(--brand-accent)"
                      : "var(--brand-success)";
                    const rejectish = app.state === "rejected";
                    const draggable = canVerify && ["submitted", "verifying", "approved", "contracted"].includes(app.state);

                    return (
                      <div
                        key={app.id}
                        className={`wm-app-card ${rejectish ? "wm-app-card--rejected" : ""} ${draggingId === app.id ? "wm-app-card--dragging" : ""} ${flashMap[app.id] || ""}`}
                        draggable={draggable}
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", app.id);
                          e.dataTransfer.effectAllowed = "move";
                          setDraggingId(app.id);
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setOverCol(null);
                        }}
                        onClick={() => onOpenOverlay("app-detail", { id: app.id })}
                      >
                        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                          <div className="min-w-0">
                            <div className="d-flex align-items-center gap-1 flex-wrap">
                              <span className="wm-mono wm-fs-xs wm-text-tertiary">{app.id}</span>
                              {draggable && <i className="bi bi-grip-vertical wm-text-muted wm-fs-xs" aria-hidden="true" />}
                              {app.flagged && <span className="wm-chip wm-chip--sos wm-pulse">SLA</span>}
                            </div>
                            <div className="fw-bold wm-fs-sm text-truncate">{app.memberName}</div>
                          </div>
                          <ProgressRing percentage={pct} size={36} strokeWidth={3} color={ringColor} />
                        </div>

                        <div className="wm-fs-xs wm-text-secondary text-truncate mb-2" title={app.jobTitle}>
                          {app.jobTitle} · {app.country}
                        </div>

                        <div className="d-flex flex-wrap gap-1 mb-2">
                          <RegionBadge region={app.region} />
                          <ContractBadge contract={app.contractType} compact />
                        </div>

                        <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top wm-fs-xs">
                          <strong className="wm-mono">{kes(app.workmoFinancedKes)}</strong>
                          <span className="wm-text-tertiary text-truncate">{displayVerifier(app)}</span>
                        </div>

                        <div className="d-flex align-items-center justify-content-between gap-2 mt-2">
                          <SlaChip app={app} />
                          <span className="wm-fs-xs wm-text-tertiary ms-auto">{fmtShortDate(app.createdAt)}</span>
                        </div>

                        {canVerify && (
                          <div className="d-flex justify-content-end gap-1 mt-2" onClick={(e) => e.stopPropagation()}>
                            {app.state === "submitted" && (
                              <button
                                type="button"
                                className="wm-btn wm-btn--soft-warning wm-btn--xs"
                                onClick={() => rectifyApplication(app.id, "verifying", "Verification started from kanban")}
                              >
                                Start Verify
                              </button>
                            )}
                            {app.state === "verifying" && (
                              <button
                                type="button"
                                className="wm-btn wm-btn--soft-success wm-btn--xs"
                                onClick={() => onOpenOverlay("verify-wizard", { id: app.id })}
                              >
                                <i className="bi bi-shield-check" /> Verify…
                              </button>
                            )}
                            {app.state === "approved" && (
                              <button
                                type="button"
                                className="wm-btn wm-btn--soft-purple wm-btn--xs"
                                onClick={() => rectifyApplication(app.id, "contracted", "Financing contract signed")}
                              >
                                Contract
                              </button>
                            )}
                            {app.state === "contracted" && (
                              <button
                                type="button"
                                className="wm-btn wm-btn--soft-primary wm-btn--xs"
                                onClick={() => rectifyApplication(app.id, "secured", "Visa & air ticket confirmed")}
                              >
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
