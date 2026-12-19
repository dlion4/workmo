import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { Job } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";

interface BoostJobModalProps {
  initialJobId?: string;
  onClose: () => void;
}

export function BoostJobModal({ initialJobId, onClose }: BoostJobModalProps) {
  const { jobs, boostJob } = useAdminState();
  const eligible = jobs.filter((j) => j.status === "published");
  const [jobId, setJobId] = useState(initialJobId || eligible[0]?.id || "");
  const [badge, setBadge] = useState<NonNullable<Job["boostBadge"]>>("Featured");
  const [days, setDays] = useState(14);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobId) return;
    boostJob(jobId, badge, days);
    onClose();
  };

  return (
    <WmModal
      size="sm"
      headTone="warning"
      title="Boost Job to Priority Queue"
      subtitle="Promotes listing to H-1 / H-5 / J-2 featured carousel"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-boost-form" className="wm-btn wm-btn--accent">
            <i className="bi bi-star-fill" /> Apply Boost
          </button>
        </>
      }
    >
      <form id="wm-boost-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label">Published Job</label>
          <select className="wm-form-select" value={jobId} onChange={(e) => setJobId(e.target.value)}>
            {eligible.map((j) => <option key={j.id} value={j.id}>{j.id} — {j.title}</option>)}
          </select>
        </div>
        <div>
          <label className="wm-label">Highlight Badge</label>
          <div className="row row-cols-2 g-2">
            {(["Featured", "Urgent Hire", "Zero Upfront", "High Pay"] as const).map((b) => (
              <div className="col" key={b}>
                <button type="button" className={`wm-option-card ${badge === b ? "wm-option-card--selected" : ""}`} onClick={() => setBadge(b)}>
                  <strong className="wm-fs-xs">{b}</strong>
                </button>
              </div>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label">Boost Duration (days)</label>
          <select className="wm-form-select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>7 days</option>
            <option value={14}>14 days</option>
            <option value={21}>21 days</option>
            <option value={30}>30 days</option>
          </select>
        </div>
      </form>
    </WmModal>
  );
}
