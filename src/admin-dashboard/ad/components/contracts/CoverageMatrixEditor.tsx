import { useAdminState } from "../../services/stateStore";
import { CoverageValue, LineItemKey } from "../../types";
import { LINE_ITEMS, COVERAGE_LABELS } from "../../data/ad5MockData";
import { contractInkVar, kes } from "../../utils/format";

interface CoverageMatrixEditorProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

export function CoverageMatrixEditor({ onOpenOverlay }: CoverageMatrixEditorProps) {
  const { contractProducts, can } = useAdminState();
  const canManage = can("manage:contracts");

  const symbol: Record<CoverageValue, string> = {
    workmo: "✓",
    split: "◐",
    sponsor: "S",
    worker: "✕",
    none: "—",
  };

  const cellClass = (v: CoverageValue) => `wm-matrix-cell wm-matrix-cell--${v}`;

  return (
    <section className="wm-card mb-4 wm-reveal" aria-label="Coverage matrix editor">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S4</span>
            Coverage Matrix Editor
            <span className="wm-chip wm-chip--warning">2FA + 4-Eyes</span>
          </h2>
          <p className="wm-section-sub">
            Line items × contract types. ✓ WORKMO covers · ◐ 50/50 split · S sponsor · ✕ worker · — not applicable.
            {canManage ? " Click any cell to edit with an audit reason and co-sign." : " Read-only under your current RBAC scope."}
          </p>
        </div>
        {canManage && (
          <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--sm" onClick={() => onOpenOverlay("coverage-editor")}>
            <i className="bi bi-grid-3x3" /> Bulk Editor
          </button>
        )}
      </div>

      <div className="wm-matrix-wrap">
        <table className="wm-matrix">
          <thead>
            <tr>
              <th>Line item / typical cost</th>
              {contractProducts.map((c) => (
                <th key={c.id} style={{ color: contractInkVar(c.id) }} title={c.label}>
                  {c.shortLabel}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {LINE_ITEMS.map((item) => (
              <tr key={item.key}>
                <th scope="row">
                  <div className="d-flex align-items-center gap-2">
                    <i className={`bi ${item.icon} wm-text-brand`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </div>
                  <div className="wm-fs-xs wm-text-tertiary fw-normal ms-4">{kes(item.typicalKes)} typical</div>
                </th>
                {contractProducts.map((c) => {
                  const v = c.coverage[item.key as LineItemKey];
                  return (
                    <td key={c.id}>
                      {canManage ? (
                        <button
                          type="button"
                          className={cellClass(v)}
                          title={`${c.label} · ${item.label}: ${COVERAGE_LABELS[v]}`}
                          aria-label={`Edit ${c.label} ${item.label}, currently ${COVERAGE_LABELS[v]}`}
                          onClick={() => onOpenOverlay("coverage-cell", { contract: c.id, item: item.key })}
                        >
                          {symbol[v]} <span className="d-none d-xl-inline">{COVERAGE_LABELS[v]}</span>
                        </button>
                      ) : (
                        <span className={`wm-matrix-static ${v === "workmo" ? "wm-text-success" : v === "none" ? "wm-text-muted" : "wm-text-secondary"}`}>
                          {symbol[v]}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <th scope="row" className="fw-bold">
                WORKMO-funded share
              </th>
              {contractProducts.map((c) => {
                const full = LINE_ITEMS.filter((l) => c.coverage[l.key] === "workmo").length;
                const partial = LINE_ITEMS.filter((l) => c.coverage[l.key] === "split").length;
                return (
                  <td key={c.id} className="fw-bold wm-num">
                    {full} + {partial}◐
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      <div className="wm-matrix-legend mt-3">
        {(["workmo", "split", "sponsor", "worker", "none"] as CoverageValue[]).map((v) => (
          <span key={v} className="d-inline-flex align-items-center gap-1 wm-fs-xs wm-text-secondary">
            <span className={`wm-product-cover-dot ${v === "workmo" ? "wm-chip--success" : v === "split" ? "wm-chip--accent" : v === "sponsor" ? "wm-chip--purple" : v === "worker" ? "wm-chip--slate" : "wm-chip--slate"}`} />
            {symbol[v]} {COVERAGE_LABELS[v]}
          </span>
        ))}
        <span className="wm-fs-xs wm-text-tertiary ms-auto">
          <i className="bi bi-arrow-left-right me-1" />Scroll matrix horizontally on smaller screens
        </span>
      </div>
    </section>
  );
}
