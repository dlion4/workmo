import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { ContractTemplate, ContractType } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { ContractBadge, SimulatedBadge } from "../shared/Badges";
import { initialContractProducts } from "../../data/ad5MockData";
import { CONTRACT_LABELS } from "../../utils/format";

interface TemplateEditorModalProps {
  templateId?: string;
  onClose: () => void;
}

const CATEGORIES: ContractTemplate["category"][] = ["employment", "repayment", "endowment", "sponsor", "local-cover", "recruiter"];

export function TemplateEditorModal({ templateId, onClose }: TemplateEditorModalProps) {
  const { contractTemplates, can, saveContractTemplate, addToast } = useAdminState();
  const existing = templateId ? contractTemplates.find((t) => t.id === templateId) : undefined;

  const [name, setName] = useState(existing?.name || "");
  const [category, setCategory] = useState<ContractTemplate["category"]>(existing?.category || "employment");
  const [description, setDescription] = useState(existing?.description || "");
  const [types, setTypes] = useState<ContractType[]>(existing?.contractTypes || []);
  const [eSign, setESign] = useState(existing?.eSignEnabled ?? true);
  const [version, setVersion] = useState(existing?.version || "v1.0");
  const [clauses, setClauses] = useState(existing?.clauses ?? 12);
  const [signers, setSigners] = useState((existing?.signers || ["Worker", "WORKMO"]).join(", "));
  const [status, setStatus] = useState<ContractTemplate["status"]>(existing?.status || "draft");
  const [reason, setReason] = useState("");
  const canEdit = can("edit:templates");

  const toggleType = (t: ContractType) => setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast("warning", "Template Name Required", "Enter a name for the e-sign template.");
      return;
    }
    if (reason.trim().length < 6) {
      addToast("warning", "Audit Reason Required", "Describe the template change for the audit trail.");
      return;
    }
    saveContractTemplate(existing?.id, {
      name: name.trim(), category, description: description.trim(), contractTypes: types,
      eSignEnabled: eSign, version, clauses: Number(clauses),
      signers: signers.split(",").map((s) => s.trim()).filter(Boolean), status,
    }, reason);
    onClose();
  };

  return (
    <WmModal
      size="lg"
      title={existing ? `Edit Template — ${existing.name}` : "New E-Sign Template"}
      subtitle={existing ? `${existing.id} · ${existing.version} · ${existing.hash}` : "Add a contract template to the AD-5 / AD-12 e-sign library"}
      badge={<SimulatedBadge note="E-Sign" />}
      onClose={onClose}
      footer={
        canEdit ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
            <button type="submit" form="wm-tpl-form" className="wm-btn wm-btn--primary">
              <i className="bi bi-check2-circle" /> {existing ? "Save Template" : "Create Template"}
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <form id="wm-tpl-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-editor-grid">
          <div><label className="wm-label" htmlFor="wm-tpl-name">Template name *</label><input id="wm-tpl-name" className="wm-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Gulf Repayment Contract — 2026" /></div>
          <div><label className="wm-label" htmlFor="wm-tpl-cat">Category</label><select id="wm-tpl-cat" className="wm-form-select" value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>{CATEGORIES.map((c) => <option key={c} value={c}>{c.replace("-", " ")}</option>)}</select></div>
          <div><label className="wm-label" htmlFor="wm-tpl-ver">Version</label><input id="wm-tpl-ver" className="wm-input wm-mono" value={version} onChange={(e) => setVersion(e.target.value)} /></div>
          <div><label className="wm-label" htmlFor="wm-tpl-status">Status</label><select id="wm-tpl-status" className="wm-form-select" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select></div>
          <div><label className="wm-label" htmlFor="wm-tpl-clauses">Clauses</label><input id="wm-tpl-clauses" type="number" min={1} className="wm-input wm-mono" value={clauses} onChange={(e) => setClauses(Number(e.target.value))} /></div>
          <div><label className="wm-label" htmlFor="wm-tpl-signers">Signers (comma separated)</label><input id="wm-tpl-signers" className="wm-input" value={signers} onChange={(e) => setSigners(e.target.value)} /></div>
          <div className="col-12"><label className="wm-label" htmlFor="wm-tpl-desc">Description</label><textarea id="wm-tpl-desc" className="wm-textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
        </div>

        <div>
          <span className="wm-label">Eligible contract types</span>
          <div className="d-flex flex-wrap gap-1">
            {initialContractProducts.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`wm-btn wm-btn--xs ${types.includes(c.id) ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => canEdit && toggleType(c.id)}
                aria-pressed={types.includes(c.id)}
              >
                {CONTRACT_LABELS[c.id]}
              </button>
            ))}
          </div>
          {types.length > 0 && <div className="d-flex flex-wrap gap-1 mt-2">{types.map((t) => <ContractBadge key={t} contract={t} compact />)}</div>}
        </div>

        <label className="wm-editor-option" style={{ cursor: "pointer" }}>
          <span className="wm-fs-sm fw-semibold"><i className="bi bi-vector-pen wm-text-brand me-2" />E-Sign enabled (SIMULATED signature pad + hash)</span>
          <input type="checkbox" className="form-check-input m-0" checked={eSign} onChange={(e) => setESign(e.target.checked)} />
        </label>

        {canEdit ? (
          <div>
            <label className="wm-label" htmlFor="wm-tpl-reason">Audit reason *</label>
            <textarea id="wm-tpl-reason" className="wm-textarea" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this template being created or changed?" />
          </div>
        ) : (
          <div className="wm-callout wm-callout--warning"><i className="bi bi-shield-lock" /><span>Your RBAC scope does not include template editing (edit:templates).</span></div>
        )}
      </form>
    </WmModal>
  );
}
