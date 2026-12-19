import { useAdminState } from "../../services/stateStore";
import { ContractProduct } from "../../types";
import { ActionsMenu, ActionMenuItem } from "../shared/ActionsMenu";
import { ProgressRing } from "../shared/ProgressRing";
import { LINE_ITEMS, initialContractProducts } from "../../data/ad5MockData";
import { contractColorVar, kes, relativeTime } from "../../utils/format";

interface ContractProductsGridProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

export function ContractProductsGrid({ onOpenOverlay }: ContractProductsGridProps) {
  const { contractProducts, flashMap, can } = useAdminState();
  const canManage = can("manage:contracts");
  const canPublish = can("publish:contracts");

  const coveredCount = (c: ContractProduct) =>
    LINE_ITEMS.filter((l) => ["workmo", "sponsor", "split"].includes(c.coverage[l.key])).length;
  const pct = (c: ContractProduct) => (coveredCount(c) / LINE_ITEMS.length) * 100;

  const actions = (c: ContractProduct): ActionMenuItem[] => [
    { label: "Open contract detail", icon: "bi-eye", onClick: () => onOpenOverlay("contract-detail", { id: c.id }) },
    { label: "Public preview", icon: "bi-window", onClick: () => onOpenOverlay("contract-preview", { id: c.id }) },
    { label: "Edit configuration…", icon: "bi-pencil-square", separatorBefore: true, hidden: !canManage, onClick: () => onOpenOverlay("contract-editor", { id: c.id }) },
    { label: "Edit coverage matrix", icon: "bi-grid-3x3", hidden: !canManage, onClick: () => onOpenOverlay("coverage-editor", { id: c.id }) },
    { label: "Repayment defaults", icon: "bi-cash-stack", hidden: !canManage, onClick: () => onOpenOverlay("repayment-editor", { id: c.id }) },
    { label: "Eligibility rules", icon: "bi-shield-check", hidden: !canManage, onClick: () => onOpenOverlay("eligibility-editor", { id: c.id }) },
    { label: "Terms & criteria", icon: "bi-file-earmark-text", hidden: !canManage, onClick: () => onOpenOverlay("terms-editor", { id: c.id }) },
    { label: c.active ? "Deactivate product…" : "Activate product…", icon: c.active ? "bi-pause-circle" : "bi-play-circle", tone: c.active ? "warning" : "success", separatorBefore: true, hidden: !canManage, onClick: () => onOpenOverlay("contract-confirm", { kind: "toggle-active", id: c.id }) },
    { label: "View config audit", icon: "bi-journal-text", hidden: !can("view:audit"), onClick: () => onOpenOverlay("contract-audit", { id: c.id }) },
    { label: "Publish release…", icon: "bi-broadcast", hidden: !canPublish, separatorBefore: true, onClick: () => onOpenOverlay("publish-contracts") },
  ];

  return (
    <section className="wm-card mb-4 wm-reveal" aria-label="Contract products">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S2</span>
            Contract Products
            <span className="wm-chip wm-chip--primary">{contractProducts.filter((c) => c.active).length} active</span>
            <span className="wm-chip wm-chip--slate">7 contract types</span>
          </h2>
          <p className="wm-section-sub">
            The Work-Now-Pay-Later product shelf: coverage, clients, financed capital, active state, and per-type configuration.
          </p>
        </div>
        {canPublish && (
          <button type="button" className="wm-btn wm-btn--navy wm-btn--sm" onClick={() => onOpenOverlay("publish-contracts")}>
            <i className="bi bi-broadcast" /> Publish to /contracts
          </button>
        )}
      </div>

      <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 row-cols-xxl-4 g-3">
        {contractProducts.map((c) => {
          const origin = initialContractProducts.find((o) => o.id === c.id);
          const dirty = origin && origin.version !== c.version;
          return (
            <div className="col" key={c.id}>
              <div
                className={`wm-product-card ${!c.active ? "wm-product-card--inactive" : ""} ${flashMap[c.id] || ""}`}
                style={{ "--product-accent": contractColorVar(c.id) } as React.CSSProperties}
              >
                <div>
                  <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <span className="wm-product-icon"><i className={`bi ${c.icon}`} aria-hidden="true" /></span>
                      <div className="min-w-0">
                        <div className="fw-bold wm-fs-sm text-truncate">{c.label}</div>
                        <div className="wm-fs-xs wm-text-tertiary">
                          <span className="wm-mono">{c.version}</span>{dirty ? " · draft changes" : ""} · {relativeTime(c.lastEditedAt)}
                        </div>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-1 flex-shrink-0">
                      <span className={`wm-chip ${c.active ? "wm-chip--success" : "wm-chip--slate"}`}>
                        {c.active ? "Active" : "Inactive"}
                      </span>
                      <ActionsMenu items={actions(c)} compact label={`Actions for ${c.label}`} />
                    </div>
                  </div>

                  <div className="wm-fs-xs wm-text-secondary mb-3" style={{ minHeight: 32 }}>
                    {c.tagline}
                  </div>

                  <div className="wm-product-stats mb-3">
                    <div className="wm-card--nested">
                      <span className="wm-kv-label">Clients</span>
                      <span className="wm-kv-value wm-num">{c.clientsCount}</span>
                    </div>
                    <div className="wm-card--nested">
                      <span className="wm-kv-label">Financed</span>
                      <span className="wm-kv-value wm-mono">{kes(c.financedKes)}</span>
                    </div>
                  </div>

                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <div>
                      <span className="wm-kv-label">Line items covered</span>
                      <div className="wm-product-cover-line mt-1">
                        {LINE_ITEMS.map((l) => (
                          <span
                            key={l.key}
                            className="wm-product-cover-dot"
                            title={`${l.label}: ${c.coverage[l.key]}`}
                            style={{
                              backgroundColor:
                                c.coverage[l.key] === "workmo"
                                  ? "var(--brand-secondary)"
                                  : c.coverage[l.key] === "split"
                                  ? "var(--brand-accent)"
                                  : c.coverage[l.key] === "sponsor"
                                  ? "var(--brand-purple)"
                                  : c.coverage[l.key] === "worker"
                                  ? "var(--surface-3)"
                                  : "var(--surface-2)",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <ProgressRing
                      percentage={pct(c)}
                      size={40}
                      strokeWidth={4}
                      color={contractColorVar(c.id)}
                    />
                  </div>
                </div>

                <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top">
                  <span className="wm-fs-xs wm-text-tertiary">
                    <i className="bi bi-person-check me-1" />{c.lastEditedBy}
                  </span>
                  <div className="d-flex gap-1">
                    <button
                      type="button"
                      className="wm-btn wm-btn--outline wm-btn--xs"
                      onClick={() => onOpenOverlay("contract-detail", { id: c.id })}
                    >
                      Detail
                    </button>
                    {canManage && (
                      <button
                        type="button"
                        className="wm-btn wm-btn--outline-primary wm-btn--xs"
                        onClick={() => onOpenOverlay("contract-editor", { id: c.id })}
                      >
                        Edit <i className="bi bi-arrow-right" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
