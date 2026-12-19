import { useAdminState } from "../../services/stateStore";
import { kesCompact } from "../../utils/format";

interface OrgRibbonProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

export function OrgRibbon({ onOpenOverlay, onNavigate }: OrgRibbonProps) {
  const { stats, can } = useAdminState();

  return (
    <section className="wm-ribbon" aria-label="Organization live state ribbon">
      <div className="wm-ribbon-inner">
        <div className="d-flex align-items-center gap-2">
          <span className="wm-live-dot wm-pulse" />
          <span className="wm-fs-label wm-text-primary">S1 · Org State</span>
          <span className="wm-fs-xs wm-text-muted d-none d-sm-inline">EAT Live</span>
        </div>

        <div className="wm-ribbon-pills">
          <button type="button" className="wm-ribbon-pill" onClick={() => onNavigate("/admin/clients")}>
            <i className="bi bi-people wm-text-brand" />
            <span className="wm-text-tertiary">Clients</span>
            <strong className="wm-num">{stats.activeClientsCount}</strong>
          </button>

          <button type="button" className="wm-ribbon-pill" onClick={() => onNavigate("/admin/jobs")}>
            <i className="bi bi-briefcase wm-text-brand" />
            <span className="wm-text-tertiary">Live Jobs</span>
            <strong className="wm-num">{stats.activeJobsCount}</strong>
          </button>

          {can("view:applications") && (
            <button type="button" className="wm-ribbon-pill wm-ribbon-pill--warn" onClick={() => onNavigate("/admin/applications")}>
              <i className="bi bi-shield-check" />
              <span>Verifying</span>
              <strong className="wm-num">{stats.verifyingCount}</strong>
            </button>
          )}

          {can("view:finance") && (
            <>
              <button type="button" className="wm-ribbon-pill wm-ribbon-pill--success" onClick={() => onNavigate("/admin/loans")}>
                <i className="bi bi-cash-stack" />
                <span>Loans</span>
                <strong className="wm-num">{kesCompact(stats.activeLoansKes)}</strong>
              </button>
              <button type="button" className="wm-ribbon-pill" onClick={() => onNavigate("/admin/treasury")}>
                <i className="bi bi-wallet2 wm-text-purple" />
                <span className="wm-text-tertiary">Wallet Pool</span>
                <strong className="wm-num">{kesCompact(stats.walletPoolKes)}</strong>
              </button>
            </>
          )}

          {can("view:sos") && (
            <button type="button" className="wm-ribbon-pill wm-ribbon-pill--sos" onClick={() => onOpenOverlay("dispatch-sos")}>
              <span className="wm-live-dot wm-live-dot--sos wm-pulse" />
              <span>SOS</span>
              <strong className="wm-num">{stats.activeSosCount} active</strong>
            </button>
          )}

          {can("view:recruiters") && (
            <button type="button" className="wm-ribbon-pill" onClick={() => onNavigate("/admin/recruiters")}>
              <i className="bi bi-person-badge wm-text-success" />
              <span className="wm-text-tertiary">Recruiters</span>
              <strong className="wm-num">{stats.recruitersOnGround}</strong>
            </button>
          )}

          <span className="wm-ribbon-pill wm-ribbon-pill--info">
            <span className="wm-live-dot" />
            <span>Team</span>
            <strong className="wm-num">5 online</strong>
          </span>
        </div>
      </div>
    </section>
  );
}
