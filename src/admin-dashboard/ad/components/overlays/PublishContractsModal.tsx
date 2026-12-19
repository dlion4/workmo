import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { SimulatedBadge } from "../shared/Badges";
import { ConfigGate, useGateValidation } from "../contracts/ConfigGate";
import { LINE_ITEMS, initialContractProducts } from "../../data/ad5MockData";
import { kes, fmtDate } from "../../utils/format";

interface PublishContractsModalProps {
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export function PublishContractsModal({ onClose, onNavigate }: PublishContractsModalProps) {
  const { contractProducts, contractTemplates, contractPublishState, can, publishContracts } = useAdminState();
  const validateGate = useGateValidation();
  const [gate, setGate] = useState({ pin: "", coSigner: "Mercy Jepchumba (Compliance Admin)", reason: "Quarterly contract product release after compliance review" });
  const canPublish = can("publish:contracts");

  const changed = contractProducts.filter((c) => {
    const o = initialContractProducts.find((x) => x.id === c.id);
    return o && (o.version !== c.version || o.active !== c.active);
  });
  const active = contractProducts.filter((c) => c.active);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    publishContracts(gate.reason, gate.coSigner);
    onClose();
  };

  return (
    <WmModal
      size="lg"
      headTone="warning"
      title="Publish Contract Release to /contracts"
      subtitle="Ships the coverage matrix, rates, eligibility & templates to the worker-facing public page"
      badge={<SimulatedBadge note="AD-5 S8" />}
      onClose={onClose}
      footer={
        canPublish ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
            <button type="submit" form="wm-publish-form" className="wm-btn wm-btn--accent">
              <i className="bi bi-broadcast" /> Co-Sign &amp; Publish
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <form id="wm-publish-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-card--nested">
          <div className="wm-kv-grid">
            <div><span className="wm-kv-label">Current release</span><span className="wm-kv-value wm-mono">{contractPublishState.version}</span></div>
            <div><span className="wm-kv-label">Pending changes</span><span className="wm-kv-value wm-num">{contractPublishState.pendingChanges}</span></div>
            <div><span className="wm-kv-label">Last published</span><span className="wm-kv-value">{fmtDate(contractPublishState.publishedAt)}</span></div>
            <div><span className="wm-kv-label">Published by</span><span className="wm-kv-value">{contractPublishState.publishedBy}</span></div>
            <div><span className="wm-kv-label">Active products</span><span className="wm-kv-value wm-num">{active.length} / {contractProducts.length}</span></div>
            <div><span className="wm-kv-label">Line items / templates</span><span className="wm-kv-value wm-num">{LINE_ITEMS.length} · {contractTemplates.filter((t) => t.status === "active").length}</span></div>
          </div>
        </div>

        <div>
          <div className="wm-fs-label wm-text-tertiary mb-2">Included in this release</div>
          <div className="d-flex flex-column gap-1">
            {active.map((c) => (
              <div key={c.id} className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                  <i className={`bi ${c.icon} wm-text-brand`} />
                  <span className="fw-semibold wm-fs-xs">{c.label}</span>
                  <span className="wm-chip wm-chip--slate">{c.version}</span>
                </div>
                <span className="wm-fs-xs wm-text-tertiary">{c.ratePct}% · {kes(c.financedKes)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="wm-card--nested">
          <span className="wm-kv-label">Config drift since last release</span>
          <span className="wm-fs-xs wm-text-secondary">
            {changed.length === 0
              ? "No product config versions changed since the last publish; pending counter changes will still be cleared."
              : changed.map((c) => `${c.shortLabel} ${c.version}`).join(" · ")}
          </span>
        </div>

        {canPublish ? (
          <>
            <ConfigGate value={gate} onChange={setGate} reasonLabel="Release note / audit reason *" />
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={() => { onClose(); onNavigate("/contracts"); }}>
              <i className="bi bi-box-arrow-up-right" /> View live /contracts page
            </button>
          </>
        ) : (
          <div className="wm-callout wm-callout--warning">
            <i className="bi bi-shield-lock flex-shrink-0" />
            <span>Publishing contract config to the public page is restricted to the Super Admin scope and requires 2FA + 4-eyes co-sign.</span>
          </div>
        )}
      </form>
    </WmModal>
  );
}
