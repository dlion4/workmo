import { useEffect, useMemo } from "react";
import { useAdminState } from "../services/stateStore";
import { StatCard } from "../components/shared/StatCard";
import { SosOpsBoard } from "../components/admin/SosOpsBoard";
import { SeverityBadge } from "../components/shared/Badges";
import { kes, kesCompact } from "../utils/format";

interface AdminSosPageProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

const CATEGORY_CHIP: Record<string, string> = {
  "medical-emergency": "wm-chip--danger",
  "passport-seized": "wm-chip--warning",
  "workplace-distress": "wm-chip--sos",
  "stranded-transport": "wm-chip--purple",
  "contract-breach": "wm-chip--primary",
};

const CATEGORY_LABEL: Record<string, string> = {
  "medical-emergency": "Medical emergency",
  "passport-seized": "Passport seized",
  "workplace-distress": "Workplace distress",
  "stranded-transport": "Stranded transport",
  "contract-breach": "Contract breach",
};

const SOP_STEPS = [
  { icon: "bi-broadcast-pin", title: "Trigger acknowledged", desc: "SOS receipt confirmed to the member within 2 minutes — ref issued, timeline opened." },
  { icon: "bi-person-walking-arrow-right", title: "Field agent dispatched", desc: "Nearest vetted agent assigned with phone, ETA and live status on the ops board." },
  { icon: "bi-building-lock", title: "Consulate liaison", desc: "Embassy/consulate reference logged for detention, passport and extraction cases." },
  { icon: "bi-cash-stack", title: "Fund claim & repatriation", desc: "Emergency pool releases validated under 4-eyes; repatriation or local care closed out." },
];

export function AdminSosPage({ onOpenOverlay, onNavigate }: AdminSosPageProps) {
  const { sosIncidents, stats, roleMeta, can } = useAdminState();
  const { activeSosCount, sosFundPoolKes } = stats;

  useEffect(() => {
    document.title = "WORKMO — AD-9 SOS Operations";
  }, []);

  const metrics = useMemo(() => {
    const active = sosIncidents.filter((s) => s.status !== "resolved");
    const critical = active.filter((s) => s.severity === "critical").length;
    const unassigned = active.filter((s) => !s.agentName).length;
    const fundClaims = active.reduce((a, s) => a + s.fundClaimKes, 0);
    const mix: Record<string, { count: number; worst: "critical" | "high" | "medium" }> = {};
    for (const s of active) {
      const slot = mix[s.category] ?? { count: 0, worst: "medium" as const };
      slot.count += 1;
      if (s.severity === "critical" || (s.severity === "high" && slot.worst !== "critical")) slot.worst = s.severity;
      mix[s.category] = slot;
    }
    return { active: active.length, critical, unassigned, fundClaims, mix };
  }, [sosIncidents]);

  const scopeOk = can("view:sos");
  const canDispatch = can("dispatch:sos");
  const mixEntries = Object.entries(metrics.mix).sort((a, b) => b[1].count - a[1].count);

  return (
    <div className="page-admin-sos">
      {/* S5 · SOS state ribbon */}
      <section className="wm-sos-ribbon" aria-label="SOS state ribbon">
        <div className="wm-sos-ribbon-inner">
          <div className="d-flex align-items-center gap-2">
            <span className="wm-live-dot wm-live-dot--sos wm-pulse" />
            <span className="wm-fs-label wm-text-primary">S5 · SOS Command</span>
            <span className="wm-fs-xs wm-text-muted d-none d-md-inline">24/7 crisis line · EAT</span>
          </div>
          <div className="wm-sos-ribbon-pills">
            <span className="wm-sos-pill">
              <i className="bi bi-broadcast-pin" />
              <span>In-Flight</span>
              <strong className="wm-mono">{activeSosCount}</strong>
            </span>
            <span className="wm-sos-pill wm-sos-pill--alert">
              <i className="bi bi-heart-pulse-fill" />
              <span>Critical</span>
              <strong className="wm-mono">{metrics.critical}</strong>
            </span>
            <span className="wm-sos-pill wm-sos-pill--gold">
              <i className="bi bi-safe2" />
              <span>Fund Pool</span>
              <strong className="wm-mono">{kesCompact(sosFundPoolKes)}</strong>
            </span>
          </div>
        </div>
      </section>

      <div className="wm-page-container">
        {/* Header */}
        <div className="wm-page-head">
          <div>
            <div className="wm-breadcrumb">
              <button type="button" onClick={() => onNavigate("/admin")}>Command</button>
              <i className="bi bi-chevron-right" />
              <span>SOS Operations</span>
            </div>
            <h1 className="wm-page-title">
              SOS Operations
              <span className="wm-page-code">AD-9</span>
            </h1>
            <p className="wm-page-subtitle">
              24/7 crisis command — field agent dispatch, consulate liaison, repatriation logistics and emergency-fund claims.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="wm-chip wm-chip--slate"><i className="bi bi-person-badge" /> {roleMeta.title}</span>
            <span className="wm-chip wm-chip--sos"><i className="bi bi-heart-pulse-fill" /> 24/7 Live</span>
            {canDispatch && (
              <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" onClick={() => onOpenOverlay("dispatch-sos")}>
                <i className="bi bi-broadcast-pin" /> Dispatch Agent
              </button>
            )}
          </div>
        </div>

        {!scopeOk ? (
          <div className="wm-card wm-scope-notice wm-reveal">
            <span className="wm-stat-icon wm-tile--warning mx-auto mb-3" style={{ width: 56, height: 56, fontSize: "1.4rem" }}>
              <i className="bi bi-shield-lock-fill" />
            </span>
            <h2 className="wm-font-display fw-bold fs-4 mb-2">SOS Operations is outside your RBAC scope</h2>
            <p className="wm-fs-sm wm-text-secondary mb-2">
              Signed in as <strong>{roleMeta.title}</strong> ({roleMeta.subtitle}).
            </p>
            <p className="wm-fs-sm wm-text-secondary mb-4">
              Incident command, field-agent dispatch and emergency-fund claims belong to Super Admin and SOS Admin scopes. For every other role this section is removed from the DOM entirely — hidden, never disabled.
            </p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onNavigate("/admin")}>
                <i className="bi bi-speedometer2" /> Back to Command (AD-1)
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onNavigate("/admin/compliance")}>
                Compliance (AD-12)
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* KPI row */}
            <div className="row g-3 mb-4">
              <div className="col-12 col-md-6 col-xl">
                <StatCard
                  label="In-Flight Incidents"
                  value={metrics.active}
                  icon="bi-broadcast-pin"
                  tone="sos"
                  pulse={metrics.active > 0}
                  delta={`${activeSosCount} open`}
                  deltaType={metrics.active > 0 ? "urgent" : "positive"}
                  subtext="Across all categories"
                  onClick={() => onNavigate("/admin/sos")}
                />
              </div>
              <div className="col-12 col-md-6 col-xl">
                <StatCard
                  label="Critical Severity"
                  value={metrics.critical}
                  icon="bi-heart-pulse-fill"
                  tone="danger"
                  delta={metrics.critical > 0 ? "Immediate command" : "All stable"}
                  deltaType={metrics.critical > 0 ? "urgent" : "positive"}
                  subtext="Life-safety first"
                />
              </div>
              <div className="col-12 col-md-6 col-xl">
                <StatCard
                  label="Awaiting Dispatch"
                  value={metrics.unassigned}
                  icon="bi-person-plus-fill"
                  tone={metrics.unassigned > 0 ? "warning" : "success"}
                  delta={metrics.unassigned > 0 ? "Needs an agent" : "All covered"}
                  deltaType={metrics.unassigned > 0 ? "urgent" : "positive"}
                  subtext="No agent assigned yet"
                />
              </div>
              <div className="col-12 col-md-6 col-xl">
                <StatCard
                  label="Open Fund Claims"
                  value={metrics.fundClaims}
                  formatter={kesCompact}
                  icon="bi-cash-stack"
                  tone="accent"
                  delta="4-eyes release"
                  deltaType="neutral"
                  subtext={kes(metrics.fundClaims)}
                />
              </div>
              <div className="col-12 col-md-6 col-xl">
                <StatCard
                  label="Emergency Fund Pool"
                  value={sosFundPoolKes}
                  formatter={kesCompact}
                  icon="bi-safe2"
                  tone="primary"
                  delta="Reserved 24/7"
                  deltaType="positive"
                  subtext="Repatriation &amp; care"
                />
              </div>
            </div>

            {/* Full incident table (shared with AD-1 rail) */}
            <SosOpsBoard onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />

            {/* Incident mix + command SOP */}
            <div className="row g-3">
              <div className="col-12 col-lg-7">
                <section className="wm-card wm-reveal">
                  <div className="wm-section-head">
                    <div>
                      <h2 className="wm-section-title">
                        <span className="wm-section-tag">S5.1</span>
                        Active Incident Mix
                      </h2>
                      <p className="wm-section-sub">Open incidents by category — worst severity per lane.</p>
                    </div>
                    <span className="wm-chip wm-chip--sos">{metrics.active} open</span>
                  </div>
                  {mixEntries.length === 0 ? (
                    <p className="wm-fs-sm wm-text-secondary mb-0">No open incidents — all channels quiet.</p>
                  ) : (
                    <div className="wm-sos-mix">
                      {mixEntries.map(([cat, slot]) => (
                        <div key={cat} className="wm-sos-mix-row">
                          <div className="wm-sos-mix-top">
                            <span className={`wm-chip ${CATEGORY_CHIP[cat] || "wm-chip--slate"}`}>{CATEGORY_LABEL[cat] || cat}</span>
                            <div className="d-flex align-items-center gap-2">
                              <SeverityBadge severity={slot.worst} />
                              <strong className="wm-mono wm-fs-sm">{slot.count}</strong>
                            </div>
                          </div>
                          <div className="wm-sos-bar">
                            <span
                              className={`wm-sos-bar-fill wm-sos-bar-fill--${cat}`}
                              style={{ width: `${Math.round((slot.count / Math.max(metrics.active, 1)) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
              <div className="col-12 col-lg-5">
                <section className="wm-card wm-reveal">
                  <div className="wm-section-head">
                    <div>
                      <h2 className="wm-section-title">
                        <span className="wm-section-tag">S5.2</span>
                        Command SOP
                      </h2>
                      <p className="wm-section-sub">Standard response for every triggered incident.</p>
                    </div>
                  </div>
                  <ol className="wm-sos-sop">
                    {SOP_STEPS.map((step, i) => (
                      <li key={step.title}>
                        <span className="wm-sos-sop-num">{i + 1}</span>
                        <span className="wm-sos-sop-icon"><i className={`bi ${step.icon}`} /></span>
                        <div>
                          <strong className="wm-fs-sm">{step.title}</strong>
                          <p className="wm-fs-xs wm-text-secondary mb-0">{step.desc}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
