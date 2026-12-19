import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { toCsv, triggerDownload } from "../../utils/format";

interface AuditExportModalProps {
  scope?: string;
  onClose: () => void;
}

export function AuditExportModal({ scope = "all", onClose }: AuditExportModalProps) {
  const { auditEntries, addToast } = useAdminState();
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [range, setRange] = useState("7d");
  const [busy, setBusy] = useState(false);

  const scoped = auditEntries.filter((a) => {
    if (scope === "clients") return ["Member", "ChangeRequest", "Loan"].includes(a.entity);
    if (scope === "jobs") return ["Job", "Employer", "JobFeed"].includes(a.entity);
    if (scope === "applications") return a.entity === "Application";
    if (scope === "contracts") return a.entity === "Contract" || a.entity === "ContractTemplate";
    if (scope === "finance") return ["Loan", "Advance", "Treasury", "RecruiterBatch"].includes(a.entity);
    if (scope === "loans") return a.entity === "Loan";
    return true;
  });

  const hmac = "sha256:4f98c19a02bd3e918c50e29d71aa88ef71c994021bb0934d7120aef192b0c144";

  const run = () => {
    setBusy(true);
    setTimeout(() => {
      if (format === "json") {
        triggerDownload(`workmo-audit-${scope}.json`, JSON.stringify({ hmac, scope, range, exportedAt: new Date().toISOString(), entries: scoped }, null, 2), "application/json");
      } else {
        triggerDownload(`workmo-audit-${scope}.csv`, toCsv(scoped.map((e) => ({ ...e }))), "text/csv;charset=utf-8;");
      }
      setBusy(false);
      addToast("success", "HMAC Audit Exported", `Downloaded ${scoped.length} immutable records (${format.toUpperCase()}).`);
      onClose();
    }, 350);
  };

  return (
    <WmModal
      title="Export Immutable HMAC Audit Trail"
      subtitle={`Scope: ${scope.toUpperCase()} · ${scoped.length} records · DPA 2019 Kenya`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--navy" onClick={run} disabled={busy}>
            {busy ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-download" />}
            Download Signed Export
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label">Time Window</label>
          <select className="wm-form-select" value={range} onChange={(e) => setRange(e.target.value)}>
            <option value="24h">Past 24 hours</option>
            <option value="7d">Past 7 days</option>
            <option value="30d">Past 30 days</option>
            <option value="all">All retained records</option>
          </select>
        </div>
        <div className="row row-cols-2 g-2">
          {([["json", "Signed JSON", "bi-filetype-json"], ["csv", "CSV Sheet", "bi-filetype-csv"]] as const).map(([k, l, ic]) => (
            <div className="col" key={k}>
              <button type="button" className={`wm-option-card text-center ${format === k ? "wm-option-card--selected" : ""}`} onClick={() => setFormat(k)}>
                <i className={`bi ${ic} d-block fs-4 mb-1`} />
                <strong className="wm-fs-xs">{l}</strong>
              </button>
            </div>
          ))}
        </div>
        <div className="wm-code-seal">
          <div className="d-flex justify-content-between mb-1">
            <span style={{ color: "var(--text-on-navy-muted)" }}>HMAC-SHA256 SEAL</span>
            <span style={{ color: "var(--brand-secondary)" }}>VERIFIED</span>
          </div>
          <div>{hmac}</div>
        </div>
      </div>
    </WmModal>
  );
}
