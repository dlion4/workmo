// src/pages/recruiter/recruits/RecruitsAuxDrawers.tsx — Conversion Funnel Drawer & Full Audit Drawer
import { useMemo, useState } from "react";
import { REGION_OPTIONS, SECTOR_OPTIONS } from "../../../data/mockRecruiter";
import { fmtDate, kes, leadStateColorVar, regionColorVar, sectorColorVar } from "../../../data/format";
import type { CommissionModel, LeadStatus, RecruitAuditEntry, RecruitLead } from "../../../types/workmo";
import { Drawer } from "../../../components/shared/Overlays";
import { StatusBarRow } from "../../../components/shared/Charts";
import { CommissionBreakdown } from "../../../components/shared/DataTable";
import { MoneyBadge, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

const AUDIT_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "lead", label: "Leads" },
  { id: "status", label: "Status" },
  { id: "comms", label: "Comms" },
  { id: "followup", label: "Follow-ups" },
  { id: "export", label: "Exports" },
  { id: "privacy", label: "Privacy" },
] as const;

export function RecruitsAuxDrawers({
  activeDrawer,
  onClose,
  leads,
  auditEntries,
  commissionModel,
  onFilterStatus,
  onOpenLead,
}: {
  activeDrawer: string;
  onClose: () => void;
  leads: RecruitLead[];
  auditEntries: RecruitAuditEntry[];
  commissionModel: CommissionModel;
  onFilterStatus: (status: LeadStatus) => void;
  onOpenLead: (leadId: string) => void;
}) {
  const [auditCat, setAuditCat] = useState<string>("all");
  const [auditQuery, setAuditQuery] = useState("");
  const [funnelTab, setFunnelTab] = useState<"stage" | "region" | "sector">("stage");

  const activeLeads = useMemo(() => leads.filter((l) => !l.archived), [leads]);
  const total = activeLeads.length;
  const solidCount = activeLeads.filter((l) => l.status === "solid").length;
  const conversionPct = total > 0 ? Math.round((solidCount / total) * 100) : 0;
  const actualKes = activeLeads.reduce((s, l) => s + l.commissionKes, 0);
  const projectedKes = activeLeads.filter((l) => !l.commissioned).reduce((s, l) => s + l.projectedKes, 0);

  const filteredAudit = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return auditEntries.filter((a) => {
      if (auditCat !== "all" && a.category !== auditCat) return false;
      if (!q) return true;
      return (
        a.action.toLowerCase().includes(q) ||
        (a.leadName ?? "").toLowerCase().includes(q) ||
        (a.leadId ?? "").toLowerCase().includes(q) ||
        a.actor.toLowerCase().includes(q)
      );
    });
  }, [auditEntries, auditCat, auditQuery]);

  return (
    <>
      {/* Drawer: Conversion Funnel & Breakdown (?drawer=funnel) */}
      <Drawer
        open={activeDrawer === "funnel"}
        onClose={onClose}
        wide
        title="Conversion Funnel & Pipeline Breakdown"
        subtitle="Track how recruited leads advance toward verified solid placements."
        headerBadge={<span className="wm-chip" style={{ background: "var(--brand-success-soft)", color: "var(--brand-success)" }}>{conversionPct}% Solid</span>}
      >
        <div className="row g-2 mb-3">
          <div className="col-4">
            <div className="wm-card-muted p-3 rounded-3 text-center">
              <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Active Leads</div>
              <div className="fw-bold wm-font-display fs-4 wm-tabular">{total}</div>
            </div>
          </div>
          <div className="col-4">
            <div className="wm-card-muted p-3 rounded-3 text-center">
              <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Actual Earned</div>
              <div className="mt-1"><MoneyBadge amount={actualKes} tone="positive" /></div>
            </div>
          </div>
          <div className="col-4">
            <div className="wm-card-muted p-3 rounded-3 text-center">
              <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Projected</div>
              <div className="mt-1"><MoneyBadge amount={projectedKes} tone="projected" /></div>
            </div>
          </div>
        </div>

        <div className="wm-tabs mb-3">
          {[
            { id: "stage", label: "By Status" },
            { id: "region", label: "By Region" },
            { id: "sector", label: "By Sector" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`wm-tab-btn ${funnelTab === t.id ? "is-active" : ""}`}
              onClick={() => setFunnelTab(t.id as typeof funnelTab)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {funnelTab === "stage" && (
          <div className="d-flex flex-column gap-3 mb-4">
            {(["new", "inactive", "pending", "active", "onboarded", "solid"] as LeadStatus[]).map((st) => {
              const subset = activeLeads.filter((l) => l.status === st);
              const amt = subset.reduce((s, l) => s + (l.commissioned ? l.commissionKes : l.projectedKes), 0);
              return (
                <div
                  key={st}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    onFilterStatus(st);
                    onClose();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onFilterStatus(st);
                      onClose();
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <StatusBarRow
                    label={`${st.charAt(0).toUpperCase() + st.slice(1)}`}
                    count={subset.length}
                    total={Math.max(1, total)}
                    amountKes={amt}
                    color={leadStateColorVar(st)}
                  />
                </div>
              );
            })}
            <div className="small text-secondary">
              <i className="bi bi-hand-index me-1" />
              Click any status bar to filter the table immediately.
            </div>
          </div>
        )}

        {funnelTab === "region" && (
          <div className="d-flex flex-column gap-3 mb-4">
            {REGION_OPTIONS.map((r) => {
              const subset = activeLeads.filter((l) => l.targetRegion === r.id);
              if (subset.length === 0) return null;
              const amt = subset.reduce((s, l) => s + (l.commissioned ? l.commissionKes : l.projectedKes), 0);
              return (
                <StatusBarRow
                  key={r.id}
                  label={r.label}
                  count={subset.length}
                  total={Math.max(1, total)}
                  amountKes={amt}
                  color={regionColorVar(r.id)}
                />
              );
            })}
          </div>
        )}

        {funnelTab === "sector" && (
          <div className="d-flex flex-column gap-3 mb-4">
            {SECTOR_OPTIONS.map((s) => {
              const subset = activeLeads.filter((l) => l.sector === s.id);
              if (subset.length === 0) return null;
              const amt = subset.reduce((sum, l) => sum + (l.commissioned ? l.commissionKes : l.projectedKes), 0);
              return (
                <StatusBarRow
                  key={s.id}
                  label={s.label}
                  count={subset.length}
                  total={Math.max(1, total)}
                  amountKes={amt}
                  color={sectorColorVar(s.id)}
                />
              );
            })}
          </div>
        )}

        <CommissionBreakdown
          selectedModel={commissionModel}
          solidCount={solidCount}
          abroadActiveCount={activeLeads.filter((l) => l.targetRegion !== "local" && (l.status === "solid" || l.status === "onboarded")).length}
          referralActiveClients={13}
        />

        <div className="small text-secondary mt-3">
          <strong>Conversion tip:</strong> Moving 2 <em>onboarded</em> recruits to <em>solid</em> unlocks an extra{" "}
          <strong>{kes(1000)}</strong> in vested commissions.
        </div>
      </Drawer>

      {/* Drawer: Full Audit Trail (?drawer=audit) */}
      <Drawer
        open={activeDrawer === "audit"}
        onClose={onClose}
        wide
        title="Recruits Audit Trail"
        subtitle="Chronological EAT record of intake, edits, status transitions, comms, phone reveals & exports."
        headerBadge={<SimulatedBadge label="HMAC · SIM" />}
      >
        <div className="mb-3">
          <input
            type="search"
            className="wm-input"
            placeholder="Search by lead name, WM-LEAD, actor, or action…"
            value={auditQuery}
            onChange={(e) => setAuditQuery(e.target.value)}
          />
        </div>

        <div className="wm-tabs mb-3">
          {AUDIT_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`wm-tab-btn ${auditCat === c.id ? "is-active" : ""}`}
              onClick={() => setAuditCat(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="d-flex flex-column gap-2">
          {filteredAudit.map((entry) => (
            <div key={entry.id} className="wm-card-muted p-3 rounded-3 small">
              <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                <div>
                  <span className="fw-semibold">{entry.action}</span>
                  {entry.leadId && (
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 ms-2 text-decoration-none wm-tabular"
                      onClick={() => onOpenLead(entry.leadId!)}
                    >
                      {entry.leadId}
                    </button>
                  )}
                </div>
                <span className="badge rounded-pill text-bg-light text-uppercase" style={{ fontSize: "0.65rem" }}>
                  {entry.category}
                </span>
              </div>
              <div className="text-secondary mt-1" style={{ fontSize: "0.74rem" }}>
                <strong>{entry.actor}</strong>
                {entry.leadName ? ` · ${entry.leadName}` : ""}
                {entry.before && entry.after ? ` · ${entry.before} → ${entry.after}` : ""}
              </div>
              {entry.reason && (
                <div className="text-secondary mt-1" style={{ fontSize: "0.74rem" }}>
                  Reason: “{entry.reason}”
                </div>
              )}
              <div className="text-secondary mt-1 wm-tabular" style={{ fontSize: "0.68rem" }}>
                {fmtDate(entry.at, true)} · <code>{entry.hmac}</code>
              </div>
            </div>
          ))}
          {filteredAudit.length === 0 && (
            <div className="wm-card-muted p-4 text-center text-secondary small">
              No audit records match your search.
            </div>
          )}
        </div>
      </Drawer>
    </>
  );
}
