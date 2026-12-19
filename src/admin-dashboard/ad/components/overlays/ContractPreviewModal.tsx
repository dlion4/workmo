import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { ContractBadge, SimulatedBadge } from "../shared/Badges";
import { LINE_ITEMS, COVERAGE_LABELS } from "../../data/ad5MockData";
import { contractInkVar, kes } from "../../utils/format";

interface ContractPreviewModalProps {
  contractId: string;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export function ContractPreviewModal({ contractId, onClose, onNavigate }: ContractPreviewModalProps) {
  const { contractProducts, contractPublishState, can } = useAdminState();
  const [selected, setSelected] = useState(contractId);
  const active = contractProducts.filter((c) => c.active);
  const c = active.find((x) => x.id === selected) || active[0] || contractProducts[0];

  if (!c) return null;
  const listed = LINE_ITEMS.filter((l) => ["workmo", "split", "sponsor"].includes(c.coverage[l.key]));

  return (
    <WmModal
      size="lg"
      title="Public /contracts Preview"
      subtitle={`Release ${contractPublishState.version} · simulated worker-facing H-6 view`}
      badge={<SimulatedBadge note="Public View" />}
      onClose={onClose}
      footerBetween
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => { onClose(); onNavigate("/contracts"); }}>
            <i className="bi bi-box-arrow-up-right" /> Open /contracts
          </button>
          <div className="d-flex gap-2">
            {can("manage:contracts") && (
              <button type="button" className="wm-btn wm-btn--outline-primary" onClick={() => onClose()}>
                <i className="bi bi-pencil-square" /> Back to Config
              </button>
            )}
            <button type="button" className="wm-btn wm-btn--primary" onClick={onClose}>Done</button>
          </div>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-seg" role="group" aria-label="Preview another contract">
          {active.map((p) => (
            <button key={p.id} type="button" className={`wm-seg-btn ${selected === p.id ? "wm-seg-btn--active" : ""}`} onClick={() => setSelected(p.id)}>
              {p.shortLabel}
            </button>
          ))}
        </div>

        <div className="wm-preview-shell">
          <div className="wm-preview-hero">
            <div className="wm-fs-xs wm-text-on-navy-muted">WORKMO · CONTRACTS</div>
            <div className="fw-bold wm-font-display fs-5 mt-1">Work now. Pay later. Go further.</div>
            <div className="wm-fs-xs mt-2" style={{ color: "var(--text-on-navy)" }}>
              Pick the contract that fits you. We tell you exactly what we cover before the job is secured.
            </div>
          </div>

          <div className="p-3 rounded wm-card">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-2">
              <div>
                <div className="fw-bold wm-font-display">{c.label}</div>
                <div className="wm-fs-xs wm-text-secondary">{c.tagline}</div>
              </div>
              <ContractBadge contract={c.id} />
            </div>
            <p className="wm-fs-sm wm-text-secondary">{c.description}</p>

            <div className="wm-fs-label wm-text-tertiary mb-2">Coverage breakdown (public)</div>
            <div className="d-flex flex-column gap-1 mb-3">
              {listed.map((l) => (
                <div key={l.key} className="d-flex align-items-center justify-content-between wm-fs-xs">
                  <span className="wm-text-secondary">{l.label}</span>
                  <span className={`wm-chip wm-chip--sq ${c.coverage[l.key] === "workmo" ? "wm-chip--success" : c.coverage[l.key] === "split" ? "wm-chip--accent" : "wm-chip--purple"}`}>
                    {COVERAGE_LABELS[c.coverage[l.key]]}
                  </span>
                </div>
              ))}
            </div>

            <div className="d-flex gap-2 flex-wrap">
              <span className="wm-chip wm-chip--primary">{c.ratePct}% facility charge</span>
              <span className="wm-chip wm-chip--slate">Up to {c.termMonthsMax} months</span>
              <span className="wm-chip wm-chip--slate" style={{ color: contractInkVar(c.id) }}>{c.version}</span>
            </div>
          </div>

          <div className="wm-fs-xs wm-text-tertiary mt-2">
            Live shelf: {kes(contractProducts.reduce((s, p) => s + p.financedKes, 0))} financed · {contractProducts.reduce((s, p) => s + p.clientsCount, 0)} clients on contract products.
          </div>
        </div>

        <div className="wm-callout wm-callout--info">
          <i className="bi bi-info-circle-fill wm-text-brand flex-shrink-0" />
          <span>Preview reflects the currently published release {contractPublishState.version}. Unpublished config edits appear here only after a co-signed publish (S8).</span>
        </div>
      </div>
    </WmModal>
  );
}
