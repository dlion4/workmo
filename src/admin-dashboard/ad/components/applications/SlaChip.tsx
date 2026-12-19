import { Application } from "../../types";
import { slaFor } from "../../utils/verification";

/**
 * Stage-SLA chip. Used only inside the AD-4 page scope (.page-admin-applications).
 */
export function SlaChip({ app }: { app: Application }) {
  const sla = slaFor(app);
  if (sla.status === "decided") return null;
  return (
    <span
      className={`wm-sla-chip wm-sla-chip--${sla.status}`}
      title={`SLA for ${app.state}: ${sla.target}h · in stage ${Math.floor(sla.hours)}h`}
    >
      {sla.status === "breach" && <i className="bi bi-exclamation-triangle-fill" aria-hidden="true" />}
      {Math.floor(sla.hours)}h / {sla.target}h
    </span>
  );
}
