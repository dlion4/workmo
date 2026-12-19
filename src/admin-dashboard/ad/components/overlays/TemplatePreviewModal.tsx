import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { ContractBadge, SimulatedBadge } from "../shared/Badges";
import { fmtDate } from "../../utils/format";

interface TemplatePreviewModalProps {
  templateId: string;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export function TemplatePreviewModal({ templateId, onClose, onNavigate }: TemplatePreviewModalProps) {
  const { contractTemplates, addToast } = useAdminState();
  const t = contractTemplates.find((x) => x.id === templateId) || contractTemplates[0];
  if (!t) return null;

  return (
    <WmModal
      size="lg"
      title={`Template Preview — ${t.name}`}
      subtitle={`${t.id} · ${t.version} · ${t.hash}`}
      badge={<SimulatedBadge note="E-Sign" />}
      onClose={onClose}
      footerBetween
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => { onClose(); onNavigate("/admin/compliance"); }}>
            <i className="bi bi-journal-check" /> Compliance Vault (AD-12)
          </button>
          <div className="d-flex gap-2">
            <button type="button" className="wm-btn wm-btn--outline-primary" onClick={() => addToast("info", "Test Signature Queued (SIMULATED)", `Test send queued for ${t.id}; no external delivery in Phase 1.`)}>
              <i className="bi bi-vector-pen" /> Test E-Sign
            </button>
            <button type="button" className="wm-btn wm-btn--primary" onClick={onClose}>Done</button>
          </div>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card--nested">
          <div className="wm-kv-grid">
            <div><span className="wm-kv-label">Category</span><span className="wm-kv-value text-capitalize">{t.category.replace("-", " ")}</span></div>
            <div><span className="wm-kv-label">Status</span><span className="wm-kv-value text-capitalize">{t.status}</span></div>
            <div><span className="wm-kv-label">Clauses / signers</span><span className="wm-kv-value wm-num">{t.clauses} · {t.signers.length}</span></div>
            <div><span className="wm-kv-label">Last updated</span><span className="wm-kv-value">{fmtDate(t.updatedAt)} by {t.updatedBy}</span></div>
          </div>
        </div>

        <div>
          <div className="wm-fs-label wm-text-tertiary mb-2">Eligible contract types</div>
          <div className="d-flex flex-wrap gap-1">
            {t.contractTypes.map((c) => <ContractBadge key={c} contract={c} compact />)}
          </div>
        </div>

        <div className="wm-preview-shell">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div>
              <div className="fw-bold wm-font-display">{t.name}</div>
              <div className="wm-fs-xs wm-text-tertiary">WORKMO Kenya · Contract {t.version} · EAT</div>
            </div>
            <span className={`wm-chip ${t.eSignEnabled ? "wm-chip--success" : "wm-chip--slate"}`}>
              {t.eSignEnabled ? "E-Sign Ready" : "Paper Copy"}
            </span>
          </div>
          <p className="wm-fs-sm wm-text-secondary">{t.description}</p>
          <div className="wm-fs-label wm-text-tertiary mb-2">Simulated clause preview (1–3 of {t.clauses})</div>
          {[
            "The parties agree that WORKMO computes coverage per line item before the job is secured.",
            "Repayment begins only after the first salary credit on the member's virtual account.",
            "All signatures are timestamped in EAT and retained for 7 years under the Kenya DPA 2019.",
          ].map((clause, i) => (
            <div key={clause} className="d-flex gap-2 wm-fs-xs wm-text-secondary mb-2">
              <span className="wm-mono fw-bold">{i + 1}.</span><span>{clause}</span>
            </div>
          ))}
        </div>

        <div className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <div>
            <span className="wm-kv-label">Signature panel (SIMULATED)</span>
            <div className="wm-fs-xs">{t.signers.join(" · ")}</div>
          </div>
          <span className="wm-mono wm-fs-xs wm-text-tertiary">{t.hash}</span>
        </div>
      </div>
    </WmModal>
  );
}
