import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { CoverageValue, LineItemKey } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { ContractBadge } from "../shared/Badges";
import { ConfigGate, useGateValidation } from "../contracts/ConfigGate";
import { LINE_ITEMS, COVERAGE_LABELS } from "../../data/ad5MockData";
import { kes } from "../../utils/format";

interface CoverageBulkEditorModalProps {
  contractId?: string;
  onClose: () => void;
}

const OPTIONS: CoverageValue[] = ["workmo", "split", "sponsor", "worker", "none"];

export function CoverageBulkEditorModal({ contractId, onClose }: CoverageBulkEditorModalProps) {
  const { contractProducts, can, setCoverageCell } = useAdminState();
  const validateGate = useGateValidation();
  const [selected, setSelected] = useState(contractId || contractProducts[0]?.id || "");
  const contract = contractProducts.find((c) => c.id === selected) || contractProducts[0];
  const [draft, setDraft] = useState<Record<LineItemKey, CoverageValue>>(
    contract ? { ...contract.coverage } : ({} as Record<LineItemKey, CoverageValue>)
  );
  const [gate, setGate] = useState({ pin: "", coSigner: "Dr. Lilian Omolo (Finance Lead)", reason: "" });
  const canManage = can("manage:contracts");

  if (!contract) return null;

  const changes = LINE_ITEMS.filter((l) => draft[l.key] !== contract.coverage[l.key]);

  const onContractChange = (id: string) => {
    const c = contractProducts.find((x) => x.id === id);
    setSelected(id);
    if (c) setDraft({ ...c.coverage });
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    if (!changes.length) {
      onClose();
      return;
    }
    // Each cell is its own immutable audit entry with the shared co-sign.
    changes.forEach((l) => setCoverageCell(contract.id, l.key, draft[l.key], `${gate.reason} · bulk matrix edit`, gate.coSigner));
    onClose();
  };

  return (
    <WmModal
      size="lg"
      title="Bulk Coverage Matrix Editor"
      subtitle="Edit all line items for one contract product in one co-signed batch"
      badge={<ContractBadge contract={contract.id} compact />}
      onClose={onClose}
      footer={
        canManage ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
            <button type="submit" form="wm-cov-bulk" className="wm-btn wm-btn--success" disabled={!changes.length}>
              <i className="bi bi-check2-circle" /> Apply {changes.length} Change{changes.length === 1 ? "" : "s"}
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <form id="wm-cov-bulk" onSubmit={save} className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="wm-cov-contract">Contract product</label>
          <select id="wm-cov-contract" className="wm-form-select" value={selected} onChange={(e) => onContractChange(e.target.value)}>
            {contractProducts.map((c) => <option key={c.id} value={c.id}>{c.label} ({c.version})</option>)}
          </select>
        </div>

        <div className="d-flex flex-column gap-2">
          {LINE_ITEMS.map((l) => (
            <div key={l.key} className="wm-editor-option flex-wrap">
              <div className="d-flex align-items-center gap-2">
                <i className={`bi ${l.icon} wm-text-brand`} aria-hidden="true" />
                <div>
                  <div className="fw-semibold wm-fs-xs">{l.label}</div>
                  <div className="wm-fs-xs wm-text-tertiary">{kes(l.typicalKes)} typical</div>
                </div>
              </div>
              <div className="d-flex flex-wrap gap-1">
                {OPTIONS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    disabled={!canManage}
                    className={`wm-btn wm-btn--xs ${draft[l.key] === v ? "wm-btn--primary" : "wm-btn--outline"}`}
                    onClick={() => setDraft((d) => ({ ...d, [l.key]: v }))}
                    aria-pressed={draft[l.key] === v}
                  >
                    {COVERAGE_LABELS[v]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="wm-card--nested">
          <span className="wm-kv-label">Pending cell changes</span>
          <span className="wm-kv-value">
            {changes.length === 0
              ? "No differences from the live matrix"
              : changes.map((l) => `${l.label}: ${COVERAGE_LABELS[contract.coverage[l.key]]} → ${COVERAGE_LABELS[draft[l.key]]}`).join(" · ")}
          </span>
        </div>

        {canManage ? (
          <ConfigGate value={gate} onChange={setGate} reasonLabel="Audit reason for this batch *" />
        ) : (
          <div className="wm-callout wm-callout--warning"><i className="bi bi-shield-lock" /><span>Read-only: manage:contracts is not in your scope.</span></div>
        )}
      </form>
    </WmModal>
  );
}
