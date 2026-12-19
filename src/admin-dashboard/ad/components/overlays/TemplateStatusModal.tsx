import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { ContractTemplate } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { fmtDate } from "../../utils/format";

interface TemplateStatusModalProps {
  templateId: string;
  onClose: () => void;
}

const OPTIONS: { value: ContractTemplate["status"]; icon: string; desc: string }[] = [
  { value: "active", icon: "bi-check-circle-fill", desc: "Available in the e-sign console and to contract flows." },
  { value: "draft", icon: "bi-pencil-square", desc: "Hidden from worker flows; editable in AD-12." },
  { value: "archived", icon: "bi-archive", desc: "Retained for 7-year DPA 2019 compliance, not usable." },
];

export function TemplateStatusModal({ templateId, onClose }: TemplateStatusModalProps) {
  const { contractTemplates, can, setTemplateStatus } = useAdminState();
  const t = contractTemplates.find((x) => x.id === templateId) || contractTemplates[0];
  const [status, setStatus] = useState<ContractTemplate["status"]>(t?.status || "draft");
  const [reason, setReason] = useState("");
  const canEdit = can("edit:templates");

  if (!t) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 6) return;
    if (status !== t.status) setTemplateStatus(t.id, status, reason);
    onClose();
  };

  return (
    <WmModal
      size="sm"
      title="Template Status Control"
      subtitle={`${t.id} · ${t.name}`}
      onClose={onClose}
      footer={
        canEdit ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
            <button type="submit" form="wm-tpl-status" className="wm-btn wm-btn--primary">Apply Status</button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <form id="wm-tpl-status" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-card--nested">
          <div className="wm-kv-grid">
            <div><span className="wm-kv-label">Current status</span><span className="wm-kv-value text-capitalize">{t.status}</span></div>
            <div><span className="wm-kv-label">Version / hash</span><span className="wm-kv-value wm-mono">{t.version} · {t.hash}</span></div>
            <div><span className="wm-kv-label">Last updated</span><span className="wm-kv-value">{fmtDate(t.updatedAt)}</span></div>
            <div><span className="wm-kv-label">Updated by</span><span className="wm-kv-value">{t.updatedBy}</span></div>
          </div>
        </div>
        {canEdit ? (
          <>
            <div className="d-flex flex-column gap-2">
              {OPTIONS.map((o) => (
                <button key={o.value} type="button" className={`wm-option-card ${status === o.value ? "wm-option-card--selected" : ""}`} onClick={() => setStatus(o.value)}>
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <span className="d-flex align-items-center gap-2 fw-bold wm-fs-sm"><i className={`bi ${o.icon}`} /> <span className="text-capitalize">{o.value}</span></span>
                    {status === o.value && <i className="bi bi-check-circle-fill wm-text-brand" />}
                  </div>
                  <div className="wm-fs-xs wm-text-tertiary mt-1">{o.desc}</div>
                </button>
              ))}
            </div>
            <div>
              <label className="wm-label" htmlFor="wm-tpl-status-reason">Audit reason *</label>
              <textarea id="wm-tpl-status-reason" className="wm-textarea" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this status changing?" />
            </div>
          </>
        ) : (
          <div className="wm-callout wm-callout--warning"><i className="bi bi-shield-lock" /><span>Status control requires edit:templates.</span></div>
        )}
      </form>
    </WmModal>
  );
}
