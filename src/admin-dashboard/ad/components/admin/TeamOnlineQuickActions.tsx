import { useState } from "react";
import { teamRoster } from "../../data/mockData";
import { useAdminState } from "../../services/stateStore";
import { MemberAvatar } from "../shared/Badges";

interface TeamOnlineQuickActionsProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

export function TeamOnlineQuickActions({ onOpenOverlay, onNavigate }: TeamOnlineQuickActionsProps) {
  const { can, roleMeta, addToast } = useAdminState();
  const [pinged, setPinged] = useState<Record<string, boolean>>({});

  const ping = (id: string, name: string) => {
    setPinged((p) => ({ ...p, [id]: true }));
    addToast("info", `Pinged ${name}`, "Internal comms ping queued (SIMULATED).");
    setTimeout(() => setPinged((p) => ({ ...p, [id]: false })), 3000);
  };

  const actions = [
    { show: can("onboard:clients"), label: "Onboard Client", sub: "AD-2 wizard", icon: "bi-person-plus-fill", tone: "primary", onClick: () => onOpenOverlay("onboard-client") },
    { show: can("manage:jobs"), label: "Post Job", sub: "AD-3 builder", icon: "bi-briefcase-fill", tone: "navy", onClick: () => onOpenOverlay("job-builder") },
    { show: can("approve:loans"), label: "Approve Loan", sub: "2FA + 4-eyes", icon: "bi-cash-stack", tone: "success", onClick: () => onOpenOverlay("approve-loan") },
    { show: can("dispatch:sos"), label: "Dispatch SOS", sub: "Field rescue", icon: "bi-shield-fill-exclamation", tone: "sos", onClick: () => onOpenOverlay("dispatch-sos") },
    { show: can("pay:commissions"), label: "Pay Recruiters", sub: "M-Pesa B2C", icon: "bi-wallet2", tone: "accent", onClick: () => onOpenOverlay("pay-commissions") },
    { show: can("change:figures"), label: "Change Figure", sub: "Audit-logged", icon: "bi-sliders2", tone: "purple", onClick: () => onOpenOverlay("change-figure") },
    { show: can("manage:rbac"), label: "Delegate RBAC", sub: "Scope teams", icon: "bi-shield-lock-fill", tone: "teal", onClick: () => onOpenOverlay("delegate-permission") },
    { show: can("export:audit"), label: "Audit Export", sub: "HMAC-SHA256", icon: "bi-file-earmark-binary", tone: "info", onClick: () => onOpenOverlay("audit-export") },
  ].filter((a) => a.show);

  return (
    <section className="row g-3 mb-4 wm-reveal">
      <div className="col-12 col-lg-8">
        <div className="wm-card h-100">
          <div className="wm-section-head">
            <div>
              <h2 className="wm-section-title">
                <span className="wm-section-tag">S8</span>
                Quick Actions
                <span className="wm-chip wm-chip--primary">{roleMeta.title}</span>
              </h2>
              <p className="wm-section-sub">Immediate command actions with 2FA, 4-eyes co-sign, and immutable audit logging.</p>
            </div>
          </div>

          <div className="row row-cols-2 row-cols-sm-3 row-cols-md-4 g-2">
            {actions.map((a) => (
              <div className="col" key={a.label}>
                <button type="button" className="wm-qa-tile" onClick={a.onClick}>
                  <span className={`wm-qa-icon wm-tile--${a.tone}`}>
                    <i className={`bi ${a.icon}`} />
                  </span>
                  <span>
                    <strong className="d-block wm-fs-xs wm-text-primary">{a.label}</strong>
                    <span className="d-block wm-fs-xs wm-text-tertiary">{a.sub}</span>
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="col-12 col-lg-4">
        <div className="wm-card h-100 d-flex flex-column justify-content-between">
          <div>
            <div className="wm-section-head mb-3">
              <h2 className="wm-section-title">
                <span className="wm-live-dot" /> Team Online
              </h2>
              <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/teams")}>
                AD-11 <i className="bi bi-arrow-right" />
              </button>
            </div>
            <div className="wm-roster-list">
              {teamRoster.map((m) => (
                <div key={m.id} className="wm-roster-row">
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    <MemberAvatar initials={m.avatar} size="sm" online={m.isOnline} />
                    <div className="min-w-0">
                      <div className="fw-semibold wm-fs-xs text-truncate">{m.name}</div>
                      <div className="wm-fs-xs wm-text-tertiary text-truncate">{m.role} · {m.lastPing}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="wm-btn wm-btn--ghost wm-btn--xs"
                    onClick={() => ping(m.id, m.name)}
                    aria-label={`Ping ${m.name}`}
                  >
                    {pinged[m.id] ? <span className="wm-text-success fw-bold">Sent</span> : <i className="bi bi-chat-dots" />}
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="d-flex justify-content-between pt-3 mt-3 border-top wm-fs-xs wm-text-tertiary">
            <span>5 / 6 active</span>
            <span className="wm-text-success fw-semibold"><i className="bi bi-shield-check me-1" />2FA Enforced</span>
          </div>
        </div>
      </div>
    </section>
  );
}
