import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { CoverageValue, LineItemKey } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { ContractBadge } from "../shared/Badges";
import { ConfigGate, useGateValidation } from "../contracts/ConfigGate";
import { LINE_ITEMS, COVERAGE_LABELS } from "../../data/ad5MockData";
import { kes } from "../../utils/format";

interface CoverageCellModalProps {
  contractId: string;
  itemKey: string;
  onClose: () => void;
}

const OPTIONS: { value: CoverageValue; icon: string; hint: string }[] = [
  { value: "workmo", icon: "bi-check-circle-fill", hint: "WORKMO finances this line item and recovers via repayment." },
  { value: "split", icon: "bi-pie-chart-fill", hint: "50% WORKMO / 50% worker upfront." },
  { value: "sponsor", icon: "bi-heart-fill", hint: "Third-party or employer sponsor covers this item." },
  { value: "worker", icon: "bi-person-fill", hint: "Worker pays upfront before processing." },
  { value: "none", icon: "bi-dash-circle-fill", hint: "Not applicable for this contract type." },
];

export function CoverageCellModal({ contractId, itemKey, onClose }: CoverageCellModalProps) {
  const { contractProducts, can, setCoverageCell } = useAdminState();
  const validateGate = useGateValidation();
  const contract = contractProducts.find((c) => c.id === contractId) || contractProducts[0];
  const item = LINE_ITEMS.find((l) => l.key === itemKey) || LINE_ITEMS[0];
  const [value, setValue] = useState<CoverageValue>(contract?.coverage[item.key as LineItemKey] || "workmo");
  const [gate, setGate] = useState({ pin: "", coSigner: "Dr. Lilian Omolo (Finance Lead)", reason: "" });

  if (!contract) return null;
  const before = contract.coverage[item.key as LineItemKey];
  const canManage = can("manage:contracts");

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    if (value === before) {
      onClose();
      return;
    }
    setCoverageCell(contract.id, item.key as LineItemKey, value, gate.reason, gate.coSigner);
    onClose();
  };

  return (
    <WmModal
      size="md"
      title="Edit Coverage Matrix Cell"
      subtitle={`${contract.label} · ${item.label}`}
      badge={<ContractBadge contract={contract.id} compact />}
      onClose={onClose}
      footer={
        canManage ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
            <button type="submit" form="wm-cov-form" className="wm-btn wm-btn--primary">
              <i className="bi bi-shield-lock-fill" /> Co-Sign &amp; Apply
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <form id="wm-cov-form" onSubmit={save} className="d-flex flex-column gap-3">
        <div className="wm-card--nested">
          <div className="wm-kv-grid">
            <div><span className="wm-kv-label">Line item</span><span className="wm-kv-value">{item.label} · typical {kes(item.typicalKes)}</span></div>
            <div><span className="wm-kv-label">Current coverage</span><span className="wm-kv-value">{COVERAGE_LABELS[before]}</span></div>
          </div>
        </div>

        {canManage ? (
          <>
            <div className="d-flex flex-column gap-2">
              {OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className={`wm-option-card ${value === o.value ? "wm-option-card--selected" : ""}`}
                  onClick={() => setValue(o.value)}
                  aria-pressed={value === o.value}
                >
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <span className="d-flex align-items-center gap-2 fw-bold wm-fs-sm">
                      <i className={`bi ${o.icon}`} aria-hidden="true" /> {COVERAGE_LABELS[o.value]}
                    </span>
                    {value === o.value && <i className="bi bi-check-circle-fill wm-text-brand" />}
                  </div>
                  <div className="wm-fs-xs wm-text-tertiary mt-1">{o.hint}</div>
                </button>
              ))}
            </div>
            <ConfigGate value={gate} onChange={setGate} reasonLabel="Why is this coverage changing? *" />
          </>
        ) : (
          <div className="wm-callout wm-callout--warning">
            <i className="bi bi-shield-lock flex-shrink-0" />
            <span>Your RBAC scope cannot edit the coverage matrix (requires manage:contracts).</span>
          </div>
        )}
      </form>
    </WmModal>
  );
}
