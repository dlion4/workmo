import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { SosIncident } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { SimulatedBadge } from "../shared/Badges";

interface DispatchSosWizardProps {
  onClose: () => void;
}

export function DispatchSosWizard({ onClose }: DispatchSosWizardProps) {
  const { members, dispatchSos } = useAdminState();
  const [memberId, setMemberId] = useState(members[0]?.id || "");
  const [category, setCategory] = useState<SosIncident["category"]>("passport-seized");
  const [severity, setSeverity] = useState<SosIncident["severity"]>("critical");
  const [country, setCountry] = useState("Saudi Arabia");
  const [city, setCity] = useState("Riyadh");
  const [agentName, setAgentName] = useState("Maj. (Rtd) Tariq Al-Husseini");
  const [agentPhone, setAgentPhone] = useState("+966 50 123 4567");
  const [eta, setEta] = useState("1h 45m");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const m = members.find((x) => x.id === memberId);
    const id = `WM-SOS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    dispatchSos(id, agentName, agentPhone, eta, {
      memberId,
      memberName: m?.name,
      memberPhone: m?.phone,
      category,
      severity,
      country,
      city,
    });
    onClose();
  };

  return (
    <WmModal
      headTone="sos"
      title="Dispatch Emergency SOS Ops"
      subtitle="Field agent + next-of-kin SMS + Kenya consulate alert"
      badge={<SimulatedBadge />}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-sos-form" className="wm-btn wm-btn--sos">
            <i className="bi bi-broadcast-pin" /> Confirm Dispatch
          </button>
        </>
      }
    >
      <form id="wm-sos-form" onSubmit={submit} className="row g-3">
        <div className="col-12">
          <label className="wm-label">Affected Member</label>
          <select className="wm-form-select" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.phone}) — {m.country}</option>)}
          </select>
        </div>
        <div className="col-6">
          <label className="wm-label">Category</label>
          <select className="wm-form-select" value={category} onChange={(e) => setCategory(e.target.value as SosIncident["category"])}>
            <option value="passport-seized">Passport Seized</option>
            <option value="medical-emergency">Medical Emergency</option>
            <option value="workplace-distress">Workplace Distress</option>
            <option value="stranded-transport">Stranded Transit</option>
            <option value="contract-breach">Contract Breach</option>
          </select>
        </div>
        <div className="col-6">
          <label className="wm-label">Severity</label>
          <select className="wm-form-select" value={severity} onChange={(e) => setSeverity(e.target.value as SosIncident["severity"])}>
            <option value="critical">CRITICAL</option>
            <option value="high">HIGH</option>
            <option value="medium">MEDIUM</option>
          </select>
        </div>
        <div className="col-6"><label className="wm-label">Country</label><input className="wm-input" value={country} onChange={(e) => setCountry(e.target.value)} required /></div>
        <div className="col-6"><label className="wm-label">City</label><input className="wm-input" value={city} onChange={(e) => setCity(e.target.value)} required /></div>
        <div className="col-6"><label className="wm-label">Field Agent</label><input className="wm-input" value={agentName} onChange={(e) => setAgentName(e.target.value)} /></div>
        <div className="col-6"><label className="wm-label">Agent Phone</label><input className="wm-input wm-mono" value={agentPhone} onChange={(e) => setAgentPhone(e.target.value)} /></div>
        <div className="col-12"><label className="wm-label">Target ETA</label><input className="wm-input" value={eta} onChange={(e) => setEta(e.target.value)} /></div>
      </form>
    </WmModal>
  );
}
