import { useAdminState } from "../../services/stateStore";
import { fmtDate, relativeTime, kes } from "../../utils/format";

interface ContractAuditPanelProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

export function ContractAuditPanel({ onOpenOverlay, onNavigate }: ContractAuditPanelProps) {
  const { auditEntries, contractPublishState, contractProducts, can } = useAdminState();
  const contractAudit = auditEntries.filter((a) => a.entity === "Contract" || a.entity === "ContractTemplate");
  const canPublish = can("publish:contracts");
  const canExport = can("export:audit");
  const totalFinanced = contractProducts.reduce((s, c) => s + c.financedKes, 0);

  return (
    <section className="wm-card wm-reveal" aria-label="Contract audit and publish">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S8</span>
            Contract Config Audit &amp; Public Release
            <span className="wm-chip wm-chip--slate">{contractAudit.length} entries</span>
            <span className={`wm-chip ${contractPublishState.pendingChanges > 0 ? "wm-chip--warning" : "wm-chip--success"}`}>
              {contractPublishState.pendingChanges} pending changes
            </span>
          </h2>
          <p className="wm-section-sub">
            Immutable record of every rate, coverage, eligibility, template, and publish change — signed with actor, before/after, reason, timestamp, and IP.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          {canExport && (
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("audit-export", { scope: "contracts" })}>
              <i className="bi bi-file-earmark-binary" /> HMAC Export
            </button>
          )}
          {canPublish && (
            <button type="button" className="wm-btn wm-btn--navy wm-btn--sm" onClick={() => onOpenOverlay("publish-contracts")}>
              <i className="bi bi-broadcast" /> Publish Release
            </button>
          )}
        </div>
      </div>

      <div className="wm-release-banner mb-3">
        <div>
          <h3>
            <i className="bi bi-rocket-takeoff me-2" />
            Live release <span className="wm-release-version">{contractPublishState.version}</span>
          </h3>
          <p>
            Published {relativeTime(contractPublishState.publishedAt)} by {contractPublishState.publishedBy} · {contractProducts.filter((c) => c.active).length} active products · {kes(totalFinanced)} financed across the shelf.
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onNavigate("/contracts")}>
            <i className="bi bi-box-arrow-up-right" /> Open /contracts
          </button>
          {canPublish && (
            <button type="button" className="wm-btn wm-btn--accent wm-btn--sm" onClick={() => onOpenOverlay("publish-contracts")}>
              <i className="bi bi-arrow-repeat" /> Ship pending changes
            </button>
          )}
        </div>
      </div>

      <div className="wm-table-wrap wm-table-wrap--stack">
        <table className="wm-table wm-table--stack">
          <thead>
            <tr>
              <th>Ref / Time</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Before / After</th>
              <th>Reason</th>
              <th className="text-end">Detail</th>
            </tr>
          </thead>
          <tbody>
            {contractAudit.slice(0, 10).map((a) => (
              <tr key={a.id}>
                <td className="wm-td-head" data-label="Ref">
                  <div>
                    <div className="wm-mono fw-bold wm-fs-xs">{a.id}</div>
                    <div className="wm-fs-xs wm-text-tertiary">{fmtDate(a.timestamp)}</div>
                  </div>
                </td>
                <td data-label="Actor">
                  <div className="fw-medium wm-fs-xs">{a.actor}</div>
                  <div className="wm-fs-xs wm-text-tertiary">{a.actorRole}</div>
                </td>
                <td data-label="Action">
                  <span className={`wm-chip wm-chip--sq ${a.action.includes("PUBLISHED") ? "wm-chip--success" : a.action.includes("COVERAGE") || a.action.includes("CONFIG") ? "wm-chip--primary" : "wm-chip--slate"}`}>
                    {a.action}
                  </span>
                </td>
                <td data-label="Entity">
                  <span className="wm-mono wm-fs-xs">{a.entityId}</span>
                  <div className="wm-fs-xs wm-text-tertiary">{a.entity} · {relativeTime(a.timestamp)}</div>
                </td>
                <td data-label="Before / After">
                  <div className="wm-diff">
                    {a.beforeValue && <span className="wm-diff-before">− {a.beforeValue}</span>}
                    {a.afterValue && <span className="wm-diff-after">+ {a.afterValue}</span>}
                  </div>
                </td>
                <td data-label="Reason">
                  <span className="wm-fs-xs wm-text-secondary">{a.reason}</span>
                  {a.coSignedBy && <div className="wm-fs-xs wm-text-tertiary"><i className="bi bi-people-fill me-1" />Co-signed: {a.coSignedBy}</div>}
                </td>
                <td className="text-end" data-label="Detail">
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => onOpenOverlay("contract-audit", { id: a.id })}>
                    Inspect
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
