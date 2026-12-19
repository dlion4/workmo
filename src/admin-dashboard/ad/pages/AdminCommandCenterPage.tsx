import { useEffect } from "react";
import { OrgRibbon } from "../components/admin/OrgRibbon";
import { KpiRow } from "../components/admin/KpiRow";
import { KanbanBoard } from "../components/admin/KanbanBoard";
import { FinanceFlowChart } from "../components/admin/FinanceFlowChart";
import { SosOpsBoard } from "../components/admin/SosOpsBoard";
import { RecruiterPerformance } from "../components/admin/RecruiterPerformance";
import { AlertsActionCenter } from "../components/admin/AlertsActionCenter";
import { TeamOnlineQuickActions } from "../components/admin/TeamOnlineQuickActions";
import { useAdminState } from "../services/stateStore";

interface AdminCommandCenterPageProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

export function AdminCommandCenterPage({ onOpenOverlay, onNavigate }: AdminCommandCenterPageProps) {
  const { can } = useAdminState();

  useEffect(() => {
    document.title = "WORKMO — AD-1 Super Admin Command Center";
  }, []);

  return (
    <div className="page-admin-command-center">
      <OrgRibbon onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />

      <div className="wm-page-container">
        <div className="wm-page-head">
          <div>
            <h1 className="wm-page-title">
              Super Admin Command Center
              <span className="wm-page-code">AD-1</span>
            </h1>
            <p className="wm-page-subtitle">
              Org-wide cockpit — clients, jobs, verification pipeline, money flow, SOS, and ground recruiters.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            {can("export:audit") && (
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("audit-export")}>
                <i className="bi bi-file-earmark-binary" /> Audit Export
              </button>
            )}
            {can("manage:jobs") && (
              <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--sm" onClick={() => onNavigate("/admin/jobs")}>
                <i className="bi bi-briefcase" /> Jobs (AD-3)
              </button>
            )}
            {can("onboard:clients") && (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("onboard-client")}>
                <i className="bi bi-person-plus-fill" /> Onboard Client
              </button>
            )}
          </div>
        </div>

        <KpiRow onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />
        {can("view:applications") && <KanbanBoard onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />}
        {can("view:finance") && <FinanceFlowChart onNavigate={onNavigate} />}
        {can("view:sos") && <SosOpsBoard onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />}
        {can("view:recruiters") && <RecruiterPerformance onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />}
        <AlertsActionCenter onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />
        <TeamOnlineQuickActions onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
