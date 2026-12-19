import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { ContractTemplate } from "../../types";
import { ActionsMenu, ActionMenuItem } from "../shared/ActionsMenu";
import { ContractBadge } from "../shared/Badges";
import { relativeTime } from "../../utils/format";

interface TemplatesPanelProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

const STATUS_TONE: Record<ContractTemplate["status"], string> = {
  active: "wm-chip--success",
  draft: "wm-chip--warning",
  archived: "wm-chip--slate",
};

export function TemplatesPanel({ onOpenOverlay, onNavigate }: TemplatesPanelProps) {
  const { contractTemplates, flashMap, can, duplicateContractTemplate } = useAdminState();
  const [filter, setFilter] = useState<"all" | ContractTemplate["status"]>("all");
  const canEdit = can("edit:templates");

  const list = contractTemplates.filter((t) => filter === "all" || t.status === filter);

  const actions = (t: ContractTemplate): ActionMenuItem[] => [
    { label: "Preview template", icon: "bi-eye", onClick: () => onOpenOverlay("template-preview", { id: t.id }) },
    { label: "Edit template…", icon: "bi-pencil", hidden: !canEdit, onClick: () => onOpenOverlay("template-editor", { id: t.id }) },
    { label: "Duplicate as draft", icon: "bi-copy", hidden: !canEdit, onClick: () => duplicateContractTemplate(t.id) },
    { label: "Activate / archive…", icon: "bi-toggle-on", separatorBefore: true, hidden: !canEdit, onClick: () => onOpenOverlay("template-status", { id: t.id }) },
    { label: "Compliance vault (AD-12)", icon: "bi-journal-check", onClick: () => onNavigate("/admin/compliance") },
  ];

  return (
    <section className="wm-card mb-4 wm-reveal" aria-label="Contract templates">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S7</span>
            E-Sign Templates
            <span className="wm-chip wm-chip--primary">{contractTemplates.filter((t) => t.status === "active").length} active</span>
            <span className="wm-chip wm-chip--slate">{contractTemplates.length} in library</span>
          </h2>
          <p className="wm-section-sub">
            Employment, repayment, endowment, sponsor, local-cover and recruiter agreements with simulated e-sign hashes. Full vault lives in AD-12 Compliance.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <div className="wm-seg" role="group" aria-label="Filter templates">
            {(["all", "active", "draft", "archived"] as const).map((k) => (
              <button key={k} type="button" className={`wm-seg-btn text-capitalize ${filter === k ? "wm-seg-btn--active" : ""}`} onClick={() => setFilter(k)}>
                {k}
              </button>
            ))}
          </div>
          {canEdit && (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("template-editor")}>
              <i className="bi bi-plus-lg" /> New Template
            </button>
          )}
          <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/compliance")}>
            AD-12 <i className="bi bi-arrow-right" />
          </button>
        </div>
      </div>

      <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
        {list.map((t) => (
          <div className="col" key={t.id}>
            <div className={`wm-tpl-card wm-tpl-card--${t.status} ${flashMap[t.id] || ""}`}>
              <div>
                <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="fw-bold wm-fs-sm">{t.name}</div>
                    <div className="wm-fs-xs wm-text-tertiary">
                      <span className="wm-mono">{t.id}</span> · <span className="text-capitalize">{t.category.replace("-", " ")}</span> · {t.version}
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-1 flex-shrink-0">
                    <span className={`wm-chip text-capitalize ${STATUS_TONE[t.status]}`}>{t.status}</span>
                    <ActionsMenu items={actions(t)} compact label={`Actions for ${t.name}`} />
                  </div>
                </div>

                <p className="wm-fs-xs wm-text-secondary mb-2">{t.description}</p>

                <div className="d-flex flex-wrap gap-1 mb-2">
                  {t.contractTypes.slice(0, 2).map((c) => <ContractBadge key={c} contract={c} compact />)}
                  {t.contractTypes.length > 2 && <span className="wm-chip wm-chip--slate">+{t.contractTypes.length - 2}</span>}
                </div>

                <div className="d-flex flex-wrap gap-1">
                  <span className={`wm-chip ${t.eSignEnabled ? "wm-chip--success" : "wm-chip--slate"}`}>
                    <i className={`bi ${t.eSignEnabled ? "bi-vector-pen" : "bi-file-earmark"}`} />
                    {t.eSignEnabled ? "E-Sign" : "Paper"}
                  </span>
                  <span className="wm-chip wm-chip--slate">{t.clauses} clauses</span>
                  <span className="wm-chip wm-chip--slate">{t.signers.length} signers</span>
                </div>
              </div>

              <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top">
                <div className="wm-fs-xs wm-text-tertiary min-w-0">
                  <div className="text-truncate">{t.updatedBy} · {relativeTime(t.updatedAt)}</div>
                  <div className="wm-mono">{t.hash}</div>
                </div>
                <button
                  type="button"
                  className={`wm-btn wm-btn--xs ${canEdit ? "wm-btn--outline-primary" : "wm-btn--outline"}`}
                  onClick={() => (canEdit ? onOpenOverlay("template-editor", { id: t.id }) : onOpenOverlay("template-preview", { id: t.id }))}
                >
                  {canEdit ? "Edit" : "Preview"} <i className="bi bi-arrow-right" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
