import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { fmtDate, relativeTime } from "../../utils/format";

interface ContractAuditDetailModalProps {
  entryId: string;
  onClose: () => void;
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

export function ContractAuditDetailModal({ entryId, onClose, onOpenOverlay }: ContractAuditDetailModalProps) {
  const { auditEntries } = useAdminState();
  const entry = auditEntries.find((a) => a.id === entryId) || auditEntries.find((a) => a.entity === "Contract") || auditEntries[0];
  if (!entry) return null;

  return (
    <WmModal
      size="md"
      title="Immutable Contract Audit Entry"
      subtitle={`${entry.id} · ${entry.action}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
          <button type="button" className="wm-btn wm-btn--navy" onClick={() => onOpenOverlay("audit-export", { scope: "contracts" })}>
            <i className="bi bi-file-earmark-binary" /> Export HMAC Trail
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card--nested">
          <div className="wm-kv-grid">
            <div><span className="wm-kv-label">Actor</span><span className="wm-kv-value">{entry.actor} ({entry.actorRole})</span></div>
            <div><span className="wm-kv-label">Action</span><span className="wm-kv-value">{entry.action}</span></div>
            <div><span className="wm-kv-label">Entity</span><span className="wm-kv-value wm-mono">{entry.entity} · {entry.entityId}</span></div>
            <div><span className="wm-kv-label">Timestamp (EAT)</span><span className="wm-kv-value">{fmtDate(entry.timestamp)}</span></div>
            <div><span className="wm-kv-label">IP / UA stub</span><span className="wm-kv-value wm-mono">{entry.ip} · Chrome/126 (Nairobi, KE)</span></div>
            <div><span className="wm-kv-label">Age</span><span className="wm-kv-value">{relativeTime(entry.timestamp)}</span></div>
          </div>
        </div>

        <div>
          <div className="wm-fs-label wm-text-tertiary mb-2">Before / after</div>
          <div className="wm-diff">
            {entry.beforeValue && <span className="wm-diff-before">− {entry.beforeValue}</span>}
            {entry.afterValue && <span className="wm-diff-after">+ {entry.afterValue}</span>}
          </div>
        </div>

        <div>
          <div className="wm-fs-label wm-text-tertiary mb-2">Reason</div>
          <p className="wm-fs-sm wm-text-secondary m-0">{entry.reason}</p>
        </div>

        {entry.requiresCoSign && (
          <div className="wm-callout wm-callout--success">
            <i className="bi bi-people-fill flex-shrink-0" />
            <span>4-eyes co-signed by <strong>{entry.coSignedBy || "Dr. Lilian Omolo"}</strong>; 2FA gate cleared before this entry was written.</span>
          </div>
        )}

        <div className="wm-code-seal">
          <div className="d-flex justify-content-between mb-1"><span style={{ color: "var(--text-on-navy-muted)" }}>HMAC SEAL</span><span style={{ color: "var(--brand-secondary-light)" }}>VERIFIED</span></div>
          <div>sha256:{entry.id.toLowerCase().replace(/-/g, "")}.4f98c19a02bd3e918c50e29d71aa88ef71c</div>
        </div>
      </div>
    </WmModal>
  );
}
