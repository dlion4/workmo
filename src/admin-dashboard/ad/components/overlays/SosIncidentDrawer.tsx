import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmDrawer } from "../shared/OverlayPrimitives";
import { SeverityBadge, SimulatedBadge } from "../shared/Badges";
import { kes, fmtDate } from "../../utils/format";

interface SosIncidentDrawerProps {
  incidentId: string;
  onClose: () => void;
}

export function SosIncidentDrawer({ incidentId, onClose }: SosIncidentDrawerProps) {
  const { sosIncidents, dispatchSos, addToast } = useAdminState();
  const [tab, setTab] = useState<"command" | "timeline" | "logistics">("command");
  const inc = sosIncidents.find((i) => i.id === incidentId) || sosIncidents[0];
  const [agentName, setAgentName] = useState(inc?.agentName || "Adv. Fahad Al-Mutairi");
  const [agentPhone, setAgentPhone] = useState(inc?.agentPhone || "+966 50 123 4567");
  const [eta, setEta] = useState(inc?.eta || "2h 15m");

  if (!inc) return null;

  return (
    <WmDrawer
      sos
      ariaLabel={`SOS ${inc.id}`}
      onClose={onClose}
      header={
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
            <span className="wm-mono wm-fs-xs fw-bold wm-text-sos">{inc.id}</span>
            <SeverityBadge severity={inc.severity} />
            <SimulatedBadge note="SOS Bus" />
          </div>
          <h3 className="wm-font-display fw-bold fs-6 m-0">{inc.memberName}</h3>
          <div className="wm-fs-xs wm-text-secondary mt-1">{inc.city}, {inc.country} · {inc.category.replace("-", " ")}</div>
        </div>
      }
      tabs={
        <div className="wm-tabs">
          {(["command", "timeline", "logistics"] as const).map((k) => (
            <button key={k} type="button" className={`wm-tab wm-tab--sos text-capitalize ${tab === k ? "wm-tab--active" : ""}`} onClick={() => setTab(k)}>{k}</button>
          ))}
        </div>
      }
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--soft-success wm-btn--sm" onClick={() => { dispatchSos(inc.id, agentName, agentPhone, "Resolved"); onClose(); }}>
            <i className="bi bi-check-circle" /> Mark Resolved
          </button>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onClose}>Close</button>
        </>
      }
    >
      {tab === "command" && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card--nested">
            <div className="wm-fs-label wm-text-tertiary mb-2">Field Agent Dispatch</div>
            <div className="row g-2">
              <div className="col-12 col-sm-6">
                <label className="wm-label">Agent</label>
                <input className="wm-input" value={agentName} onChange={(e) => setAgentName(e.target.value)} />
              </div>
              <div className="col-12 col-sm-6">
                <label className="wm-label">Direct Phone</label>
                <input className="wm-input wm-mono" value={agentPhone} onChange={(e) => setAgentPhone(e.target.value)} />
              </div>
              <div className="col-6">
                <label className="wm-label">ETA</label>
                <input className="wm-input" value={eta} onChange={(e) => setEta(e.target.value)} />
              </div>
              <div className="col-6 d-flex align-items-end">
                <button type="button" className="wm-btn wm-btn--sos w-100" onClick={() => dispatchSos(inc.id, agentName, agentPhone, eta)}>
                  Update Dispatch
                </button>
              </div>
            </div>
          </div>
          <div className="wm-callout wm-callout--warning justify-content-between align-items-center flex-wrap">
            <div>
              <strong className="d-block">SOS Fund Claim: {kes(inc.fundClaimKes)}</strong>
              <span>Debits emergency pool (KES 4.65M available).</span>
            </div>
            <button type="button" className="wm-btn wm-btn--success wm-btn--xs" onClick={() => addToast("success", "Claim Released (SIMULATED)", `${kes(inc.fundClaimKes)} authorized for ${inc.id}.`)}>
              Release Claim
            </button>
          </div>
          <div className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <div>
              <div className="fw-semibold wm-fs-xs">Kenya Embassy / Consulate</div>
              <div className="wm-mono wm-fs-xs wm-text-tertiary">{inc.consulateRef || "Pending reference"}</div>
            </div>
            <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--xs" onClick={() => addToast("info", "Consulate Notified (SIMULATED)", "Cable queued to Diaspora Directorate.")}>
              Send Diplomatic Note
            </button>
          </div>
        </div>
      )}
      {tab === "timeline" && (
        <div className="wm-timeline wm-timeline--sos">
          {inc.timeline.map((t, i) => (
            <div key={i} className="wm-timeline-item">
              <span className="wm-timeline-dot" />
              <div className="fw-bold wm-fs-xs text-uppercase">{t.state}</div>
              <div className="wm-fs-xs wm-text-secondary">{t.note}</div>
              <div className="wm-fs-xs wm-text-tertiary mt-1">{fmtDate(t.at)}</div>
            </div>
          ))}
        </div>
      )}
      {tab === "logistics" && (
        <div className="d-flex flex-column gap-2">
          <div className="wm-card--nested">
            <div className="fw-bold wm-fs-xs mb-1">Safehouse Alpha</div>
            <div className="wm-fs-xs wm-text-secondary">Diplomatic Quarter · Bed reserved · 24/7 guard</div>
          </div>
          <div className="wm-card--nested d-flex align-items-center justify-content-between">
            <div>
              <div className="fw-bold wm-fs-xs">Kenya Airways KQ 311 → JKIA</div>
              <div className="wm-fs-xs wm-text-tertiary">Repatriation seat hold available</div>
            </div>
            <button type="button" className="wm-btn wm-btn--navy wm-btn--xs" onClick={() => addToast("success", "Seat Held (SIMULATED)", "KQ 311 partner desk hold confirmed.")}>
              Hold Seat
            </button>
          </div>
        </div>
      )}
    </WmDrawer>
  );
}
