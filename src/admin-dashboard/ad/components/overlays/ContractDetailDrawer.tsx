import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmDrawer } from "../shared/OverlayPrimitives";
import { ProgressRing } from "../shared/ProgressRing";
import { ContractBadge, SimulatedBadge } from "../shared/Badges";
import { LINE_ITEMS, COVERAGE_LABELS, initialContractProducts } from "../../data/ad5MockData";
import { contractColorVar, kes, fmtDate } from "../../utils/format";

interface ContractDetailDrawerProps {
  contractId: string;
  onClose: () => void;
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

type Tab = "overview" | "coverage" | "repayment" | "eligibility" | "audit";

const COV_TONE: Record<string, string> = {
  workmo: "wm-chip--success",
  split: "wm-chip--accent",
  sponsor: "wm-chip--purple",
  worker: "wm-chip--slate",
  none: "wm-chip--slate",
};

export function ContractDetailDrawer({ contractId, onClose, onOpenOverlay }: ContractDetailDrawerProps) {
  const { contractProducts, auditEntries, can } = useAdminState();
  const [tab, setTab] = useState<Tab>("overview");
  const c = contractProducts.find((x) => x.id === contractId) || contractProducts[0];
  if (!c) return null;

  const canManage = can("manage:contracts");
  const origin = initialContractProducts.find((o) => o.id === c.id);
  const covered = LINE_ITEMS.filter((l) => ["workmo", "sponsor", "split"].includes(c.coverage[l.key])).length;
  const audit = auditEntries.filter((a) => a.entity === "Contract" && (a.entityId === c.id || a.entityId === c.version));

  const tabs: [Tab, string][] = [
    ["overview", "Overview"],
    ["coverage", `Coverage (${covered}/${LINE_ITEMS.length})`],
    ["repayment", "Repayment"],
    ["eligibility", "Eligibility"],
    ["audit", `Audit (${audit.length})`],
  ];

  return (
    <WmDrawer
      wide
      ariaLabel={`Contract ${c.label}`}
      onClose={onClose}
      header={
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
            <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{c.version}</span>
            <ContractBadge contract={c.id} />
            <span className={`wm-chip ${c.active ? "wm-chip--success" : "wm-chip--slate"}`}>{c.active ? "Active" : "Inactive"}</span>
            <SimulatedBadge note="Product Engine" />
          </div>
          <h3 className="wm-font-display fw-bold fs-6 m-0">{c.label}</h3>
          <div className="wm-fs-xs wm-text-secondary mt-1">{c.tagline}</div>
        </div>
      }
      tabs={
        <div className="wm-tabs">
          {tabs.map(([k, l]) => (
            <button key={k} type="button" className={`wm-tab ${tab === k ? "wm-tab--active" : ""}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
      }
      footer={
        <>
          <div className="d-flex gap-2 flex-wrap">
            {canManage && (
              <>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("coverage-editor", { id: c.id })}>
                  <i className="bi bi-grid-3x3" /> Coverage
                </button>
                <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("contract-editor", { id: c.id })}>
                  <i className="bi bi-pencil-square" /> Edit Config
                </button>
              </>
            )}
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("contract-preview", { id: c.id })}>
              <i className="bi bi-window" /> Public Preview
            </button>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onClose}>Close</button>
        </>
      }
    >
      {tab === "overview" && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card--nested">
            <p className="wm-fs-sm wm-text-secondary m-0">{c.description}</p>
          </div>
          <div className="row row-cols-2 g-2">
            <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Clients on product</span><span className="wm-kv-value wm-num">{c.clientsCount}</span></div></div>
            <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Financed (all-time)</span><span className="wm-kv-value wm-mono">{kes(c.financedKes)}</span></div></div>
            <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Facility charge</span><span className="wm-kv-value wm-mono">{c.ratePct}% p.a.</span></div></div>
            <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Last edited</span><span className="wm-kv-value">{fmtDate(c.lastEditedAt)}</span></div></div>
          </div>
          <div className="d-flex align-items-center gap-2">
            <ProgressRing percentage={(covered / LINE_ITEMS.length) * 100} size={48} strokeWidth={4} color={contractColorVar(c.id)} />
            <div>
              <div className="fw-bold wm-fs-sm">{covered} of {LINE_ITEMS.length} line items covered</div>
              <div className="wm-fs-xs wm-text-tertiary">Edited by {c.lastEditedBy} · {c.version}{origin && origin.version !== c.version ? " · draft changes pending publish" : ""}</div>
            </div>
          </div>
          <div className="wm-card--nested">
            <div className="wm-fs-label wm-text-tertiary mb-2">Terms text (public /contracts)</div>
            <p className="wm-fs-sm wm-text-secondary m-0">{c.termsText}</p>
          </div>
          {canManage && (
            <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--sm align-self-start" onClick={() => onOpenOverlay("terms-editor", { id: c.id })}>
              <i className="bi bi-pencil" /> Edit Terms Text
            </button>
          )}
        </div>
      )}

      {tab === "coverage" && (
        <div className="d-flex flex-column gap-2">
          {LINE_ITEMS.map((l) => (
            <div key={l.key} className="wm-card--nested d-flex align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <i className={`bi ${l.icon} wm-text-brand fs-5`} aria-hidden="true" />
                <div>
                  <div className="fw-semibold wm-fs-sm">{l.label}</div>
                  <div className="wm-fs-xs wm-text-tertiary">Typical {kes(l.typicalKes)}</div>
                </div>
              </div>
              <span className={`wm-chip ${COV_TONE[c.coverage[l.key]] || "wm-chip--slate"}`}>{COVERAGE_LABELS[c.coverage[l.key]]}</span>
            </div>
          ))}
          {canManage && (
            <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--sm align-self-start mt-1" onClick={() => onOpenOverlay("coverage-editor", { id: c.id })}>
              <i className="bi bi-grid-3x3" /> Edit Coverage Matrix
            </button>
          )}
        </div>
      )}

      {tab === "repayment" && (
        <div className="d-flex flex-column gap-2">
          <div className="wm-kv-grid">
            <div className="wm-card--nested"><span className="wm-kv-label">Default model</span><span className="wm-kv-value text-uppercase">{c.defaultModel}</span></div>
            <div className="wm-card--nested"><span className="wm-kv-label">Term range</span><span className="wm-kv-value">{c.termMonthsMin === 0 ? "No facility" : `${c.termMonthsMin}–${c.termMonthsMax} months`}</span></div>
            <div className="wm-card--nested"><span className="wm-kv-label">Facility charge</span><span className="wm-kv-value wm-mono">{c.ratePct}% p.a.</span></div>
            <div className="wm-card--nested"><span className="wm-kv-label">Processing fee</span><span className="wm-kv-value wm-mono">{kes(c.processingFeeKes)}</span></div>
            <div className="wm-card--nested"><span className="wm-kv-label">Instalment cap</span><span className="wm-kv-value">{c.instalmentCapPct}% of net salary</span></div>
          </div>
          {canManage && (
            <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--sm align-self-start" onClick={() => onOpenOverlay("repayment-editor", { id: c.id })}>
              <i className="bi bi-cash-stack" /> Edit Repayment Defaults
            </button>
          )}
        </div>
      )}

      {tab === "eligibility" && (
        <div className="d-flex flex-column gap-2">
          <div className="wm-kv-grid">
            <div className="wm-card--nested"><span className="wm-kv-label">KYC level</span><span className="wm-kv-value text-capitalize">{c.eligibility.kycLevel}</span></div>
            <div className="wm-card--nested"><span className="wm-kv-label">References</span><span className="wm-kv-value wm-num">{c.eligibility.references}</span></div>
            <div className="wm-card--nested"><span className="wm-kv-label">Prior defaults</span><span className="wm-kv-value text-capitalize">{c.eligibility.priorDefaults}</span></div>
            <div className="wm-card--nested"><span className="wm-kv-label">Employer confirmation</span><span className="wm-kv-value">{c.eligibility.employerConfirmation ? "Required" : "Not required"}</span></div>
          </div>
          <div className="wm-fs-label wm-text-tertiary">Rules &amp; notes</div>
          {c.eligibility.notes.map((n) => (
            <div key={n} className="wm-card--nested wm-fs-xs wm-text-secondary">
              <i className="bi bi-check2 wm-text-success me-1" />{n}
            </div>
          ))}
          <div className="wm-fs-label wm-text-tertiary mt-1">Award / verification criteria</div>
          {c.criteria.map((cr) => (
            <div key={cr} className="wm-card--nested wm-fs-xs wm-text-secondary">
              <i className="bi bi-list-check wm-text-brand me-1" />{cr}
            </div>
          ))}
          {canManage && (
            <div className="d-flex gap-2 flex-wrap mt-1">
              <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--sm" onClick={() => onOpenOverlay("eligibility-editor", { id: c.id })}>Edit Rules</button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("criteria-editor", { id: c.id })}>Edit Criteria</button>
            </div>
          )}
        </div>
      )}

      {tab === "audit" && (
        <div className="wm-timeline">
          {audit.length === 0 ? (
            <div className="wm-fs-xs wm-text-tertiary">No config changes recorded for {c.label} yet.</div>
          ) : (
            audit.map((a) => (
              <div key={a.id} className="wm-timeline-item">
                <span className="wm-timeline-dot" />
                <div className="fw-bold wm-fs-xs">{a.action} <span className="wm-mono wm-text-tertiary">({a.id})</span></div>
                <div className="wm-fs-xs wm-text-secondary">{a.reason}</div>
                <div className="wm-fs-xs wm-text-tertiary mt-1">{a.actor} · {fmtDate(a.timestamp)}</div>
              </div>
            ))
          )}
        </div>
      )}
    </WmDrawer>
  );
}
