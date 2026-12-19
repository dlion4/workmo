import { useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
  ColumnDef,
} from "@tanstack/react-table";
import { useAdminState } from "../services/stateStore";
import { ContractProduct } from "../types";
import { StatCard } from "../components/shared/StatCard";
import { SimulatedBadge } from "../components/shared/Badges";
import { ActionsMenu } from "../components/shared/ActionsMenu";
import { ProgressRing } from "../components/shared/ProgressRing";
import { ContractProductsGrid } from "../components/contracts/ContractProductsGrid";
import { CoverageMatrixEditor } from "../components/contracts/CoverageMatrixEditor";
import { RepaymentDefaultsPanel } from "../components/contracts/RepaymentDefaultsPanel";
import { EligibilityRulesPanel } from "../components/contracts/EligibilityRulesPanel";
import { TemplatesPanel } from "../components/contracts/TemplatesPanel";
import { ContractAuditPanel } from "../components/contracts/ContractAuditPanel";
import { LINE_ITEMS } from "../data/ad5MockData";
import { contractColorVar, kes, kesCompact } from "../utils/format";

interface AdminContractsPageProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

const columnHelper = createColumnHelper<ContractProduct>();
type Col = ColumnDef<ContractProduct, any>;

const EDITOR_LINKS: { label: string; icon: string; overlay: string; tone: string }[] = [
  { label: "Full Contract Editor", icon: "bi-pencil-square", overlay: "contract-editor", tone: "primary" },
  { label: "Coverage Matrix", icon: "bi-grid-3x3", overlay: "coverage-editor", tone: "outline-primary" },
  { label: "Repayment Defaults", icon: "bi-cash-stack", overlay: "repayment-editor", tone: "outline" },
  { label: "Eligibility Rules", icon: "bi-shield-check", overlay: "eligibility-editor", tone: "outline" },
  { label: "Terms Text", icon: "bi-file-earmark-text", overlay: "terms-editor", tone: "outline" },
  { label: "Award Criteria", icon: "bi-list-check", overlay: "criteria-editor", tone: "outline" },
];

export function AdminContractsPage({ onOpenOverlay, onNavigate }: AdminContractsPageProps) {
  const { contractProducts, contractTemplates, contractPublishState, roleMeta, can, auditEntries } = useAdminState();
  const [sorting, setSorting] = useState<SortingState>([]);

  useEffect(() => {
    document.title = "WORKMO — AD-5 Contracts Management";
  }, []);

  const scopeOk = can("view:contracts");
  const canManage = can("manage:contracts");
  const canPublish = can("publish:contracts");
  const canEditTemplates = can("edit:templates");

  const kpis = useMemo(() => {
    const active = contractProducts.filter((c) => c.active);
    const clients = contractProducts.reduce((s, c) => s + c.clientsCount, 0);
    const financed = contractProducts.reduce((s, c) => s + c.financedKes, 0);
    const avgRate = contractProducts.reduce((s, c) => s + c.ratePct, 0) / (contractProducts.length || 1);
    return {
      active: active.length,
      clients,
      financed,
      avgRate,
      lineItems: LINE_ITEMS.length,
      templates: contractTemplates.filter((t) => t.status === "active").length,
      pending: contractPublishState.pendingChanges,
    };
  }, [contractProducts, contractTemplates, contractPublishState]);

  const columns: Col[] = [
    columnHelper.display({
      id: "product",
      header: "Contract type",
      cell: ({ row }) => {
        const c = row.original;
        return (
          <div className="d-flex align-items-center gap-2">
            <span className="wm-chip wm-chip--sq" style={{ color: contractColorVar(c.id) }}><i className={`bi ${c.icon}`} /></span>
            <div>
              <div className="fw-semibold wm-fs-sm">{c.label}</div>
              <div className="wm-fs-xs wm-text-tertiary">{c.version} · {c.active ? "active" : "inactive"}</div>
            </div>
          </div>
        );
      },
    }),
    columnHelper.accessor("clientsCount", {
      header: "Clients",
      cell: (i) => <span className="wm-num fw-bold">{i.getValue()}</span>,
    }),
    columnHelper.accessor("financedKes", {
      header: "Financed (KES)",
      cell: (i) => <span className="wm-mono fw-bold">{kes(i.getValue())}</span>,
    }),
    columnHelper.accessor("ratePct", {
      header: "Charge",
      cell: (i) => <span className="wm-num">{i.getValue()}% p.a.</span>,
    }),
    columnHelper.display({
      id: "coverage",
      header: "Coverage",
      cell: ({ row }) => {
        const covered = LINE_ITEMS.filter((l) => ["workmo", "split", "sponsor"].includes(row.original.coverage[l.key])).length;
        return (
          <div className="d-flex align-items-center gap-2">
            <ProgressRing percentage={(covered / LINE_ITEMS.length) * 100} size={32} strokeWidth={3} color={contractColorVar(row.original.id)} />
            <span className="wm-fs-xs wm-text-tertiary">{covered}/{LINE_ITEMS.length}</span>
          </div>
        );
      },
    }),
    columnHelper.display({
      id: "actions",
      header: () => <span className="d-block text-end">Actions</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <div className="text-end">
          <ActionsMenu
            compact
            label={`Actions for ${row.original.label}`}
            items={[
              { label: "Open detail", icon: "bi-eye", onClick: () => onOpenOverlay("contract-detail", { id: row.original.id }) },
              { label: "Edit configuration", icon: "bi-pencil-square", hidden: !canManage, onClick: () => onOpenOverlay("contract-editor", { id: row.original.id }) },
              { label: "Edit coverage", icon: "bi-grid-3x3", hidden: !canManage, onClick: () => onOpenOverlay("coverage-editor", { id: row.original.id }) },
              { label: "Public preview", icon: "bi-window", onClick: () => onOpenOverlay("contract-preview", { id: row.original.id }) },
            ]}
          />
        </div>
      ),
    }),
  ];

  const table = useReactTable({
    data: contractProducts,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const contractAuditCount = auditEntries.filter((a) => a.entity === "Contract" || a.entity === "ContractTemplate").length;

  return (
    <div className="page-admin-contracts">
      <div className="wm-page-container">
        {/* Header */}
        <div className="wm-page-head">
          <div>
            <div className="wm-breadcrumb">
              <button type="button" onClick={() => onNavigate("/admin")}>Command</button>
              <i className="bi bi-chevron-right" />
              <span>Contracts Management</span>
            </div>
            <h1 className="wm-page-title">
              Contracts Management
              <span className="wm-page-code">AD-5</span>
            </h1>
            <p className="wm-page-subtitle">
              The contract product engine: coverage line-items, rates &amp; fees, repayment defaults, eligibility rules, e-sign templates, and the public release to /contracts.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="wm-chip wm-chip--slate"><i className="bi bi-person-badge" /> {roleMeta.title}</span>
            <span className="wm-chip wm-chip--warning"><i className="bi bi-shield-lock-fill" /> 2FA + 4-Eyes</span>
            {can("export:audit") && (
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("audit-export", { scope: "contracts" })}>
                <i className="bi bi-file-earmark-binary" /> Audit Export
              </button>
            )}
            {canPublish && (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("publish-contracts")}>
                <i className="bi bi-broadcast" /> Publish Release
              </button>
            )}
          </div>
        </div>

        {!scopeOk ? (
          <div className="wm-card wm-scope-notice wm-reveal" style={{ maxWidth: 640, margin: "40px auto", textAlign: "center" }}>
            <span className="wm-stat-icon wm-tile--warning mx-auto mb-3" style={{ width: 56, height: 56, fontSize: "1.4rem" }}><i className="bi bi-shield-lock-fill" /></span>
            <h2 className="wm-font-display fw-bold fs-4 mb-2">Contract configuration is outside your scope</h2>
            <p className="wm-fs-sm wm-text-secondary mb-2">Signed in as <strong>{roleMeta.title}</strong> ({roleMeta.subtitle}).</p>
            <p className="wm-fs-sm wm-text-secondary mb-4">Contract products belong to Super Admin, Finance Admin and Compliance Admin scopes. Unauthorized controls are removed from the UI entirely, never rendered as disabled buttons.</p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onNavigate("/admin")}><i className="bi bi-speedometer2" /> Command (AD-1)</button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onNavigate("/admin/applications")}>Applications (AD-4)</button>
            </div>
          </div>
        ) : (
          <>
            {/* S1 — KPI + per-type breakdown */}
            <section className="mb-4 wm-reveal" aria-label="Contract KPIs">
              <div className="wm-section-head mb-3">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S1</span>
                    Contract Engine KPIs
                    <span className="wm-chip wm-chip--slate">Release {contractPublishState.version}</span>
                  </h2>
                  <p className="wm-section-sub">Active products, per-type clients &amp; financed KES, templates, and pending config drift.</p>
                </div>
                <SimulatedBadge note="Coverage Engine" />
              </div>

              <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-3">
                <div className="col"><StatCard label="Contract Types Active" value={kpis.active} icon="bi-collection-fill" tone="primary" delta={`${contractProducts.length} configured`} deltaType="positive" subtext="7 product engine" /></div>
                <div className="col"><StatCard label="Clients on Contracts" value={kpis.clients} icon="bi-people-fill" tone="info" delta="Across 7 types" deltaType="neutral" subtext="Kenyan counties" /></div>
                <div className="col"><StatCard label="Financed All-Time" value={kpis.financed} formatter={kesCompact} icon="bi-currency-exchange" tone="accent" delta="WNPL capital" deltaType="positive" subtext={kes(kpis.financed)} /></div>
                <div className="col"><StatCard label="Avg Facility Charge" value={kpis.avgRate} formatter={(v) => `${v.toFixed(1)}%`} icon="bi-percent" tone="purple" delta="Fixed / PAYG / lump" deltaType="neutral" subtext="Per product" /></div>
                <div className="col"><StatCard label="Active Templates" value={kpis.templates} icon="bi-vector-pen" tone="success" delta={`${contractTemplates.length} in library`} deltaType="positive" subtext="E-sign ready" /></div>
                <div className="col"><StatCard label="Pending Config Changes" value={kpis.pending} icon="bi-arrow-repeat" tone="warning" delta={kpis.pending > 0 ? "Publish required" : "In sync"} deltaType={kpis.pending > 0 ? "urgent" : "positive"} subtext={`${contractAuditCount} audit entries`} pulse={kpis.pending > 0} /></div>
              </div>

              <div className="wm-card mt-3">
                <div className="wm-section-head mb-2">
                  <div>
                    <h3 className="wm-section-title" style={{ fontSize: "0.98rem" }}>Per-type clients &amp; financed KES</h3>
                    <p className="wm-section-sub">Sortable product ledger — coverage share, facility charge, and config version.</p>
                  </div>
                  <span className="wm-fs-xs wm-text-tertiary">{LINE_ITEMS.length} coverage line-items</span>
                </div>
                <div className="wm-table-wrap wm-table-wrap--stack">
                  <table className="wm-table wm-table--stack">
                    <thead>
                      {table.getHeaderGroups().map((hg) => (
                        <tr key={hg.id}>
                          {hg.headers.map((h) => (
                            <th key={h.id} className={h.column.getCanSort() ? "wm-sortable" : ""} onClick={h.column.getCanSort() ? h.column.getToggleSortingHandler() : undefined}>
                              {flexRender(h.column.columnDef.header, h.getContext())}
                              {h.column.getIsSorted() === "asc" && <i className="bi bi-caret-up-fill ms-1" />}
                              {h.column.getIsSorted() === "desc" && <i className="bi bi-caret-down-fill ms-1" />}
                            </th>
                          ))}
                        </tr>
                      ))}
                    </thead>
                    <tbody>
                      {table.getRowModel().rows.map((row) => (
                        <tr key={row.id} className="wm-row-clickable" onClick={() => onOpenOverlay("contract-detail", { id: row.original.id })}>
                          {row.getVisibleCells().map((cell) => {
                            const header = cell.column.columnDef.header;
                            return (
                              <td key={cell.id} data-label={typeof header === "string" ? header : cell.column.id} className={cell.column.id === "product" ? "wm-td-head" : ""}>
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* S2 — Contract products */}
            <ContractProductsGrid onOpenOverlay={onOpenOverlay} />

            {/* S3 — Contract editor launcher */}
            <section className="wm-release-banner mb-4 wm-reveal" aria-label="Contract editor">
              <div>
                <h3><i className="bi bi-sliders2 me-2" />S3 · Contract Editor Suite</h3>
                <p>Multi-step editor for details, coverage, rates &amp; repayment, eligibility, and terms — or jump straight to a focused config surface. All changes require 2FA + 4-eyes co-sign and are audit-logged.</p>
                <div className="d-flex align-items-center gap-2 flex-wrap mt-2">
                  <span className="wm-release-version">{contractPublishState.version}</span>
                  <span className="wm-fs-xs wm-text-on-navy-muted">{contractPublishState.pendingChanges} pending changes · {contractProducts.filter((c) => c.active).length} products live</span>
                </div>
              </div>
              <div className="d-flex gap-2 flex-wrap">
                {canManage && (
                  <button type="button" className="wm-btn wm-btn--accent wm-btn--sm" onClick={() => onOpenOverlay("contract-editor", { id: contractProducts[0]?.id })}>
                    <i className="bi bi-pencil-square" /> Open Full Editor
                  </button>
                )}
                {canPublish && (
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("publish-contracts")}>
                    <i className="bi bi-broadcast" /> Publish
                  </button>
                )}
              </div>
              {canManage && (
                <div className="w-100 d-flex flex-wrap gap-2 pt-2" style={{ borderTop: "1px solid var(--border-on-navy)" }}>
                  {EDITOR_LINKS.map((link) => (
                    <button
                      key={link.label}
                      type="button"
                      className="wm-template-chip"
                      onClick={() => onOpenOverlay(link.overlay, { id: contractProducts[0]?.id })}
                    >
                      <i className={`bi ${link.icon}`} /> {link.label}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* S4 — Coverage matrix editor */}
            <CoverageMatrixEditor onOpenOverlay={onOpenOverlay} />

            {/* S5 — Repayment defaults */}
            <RepaymentDefaultsPanel onOpenOverlay={onOpenOverlay} />

            {/* S6 — Eligibility rules */}
            <EligibilityRulesPanel onOpenOverlay={onOpenOverlay} />

            {/* S7 — Templates */}
            <TemplatesPanel onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />

            {/* S8 — Audit + publish */}
            <ContractAuditPanel onOpenOverlay={onOpenOverlay} onNavigate={onNavigate} />

            <p className="wm-fs-xs wm-text-tertiary mt-3 mb-0">
              <i className="bi bi-info-circle me-1" />
              S3 editor suite, S4 cell/bulk editors, S5–S6 focused config panels, S7 template editors/previews, and S8 publish &amp; audit overlays are all deep-linkable via search params — Back closes, reload restores.
              {canEditTemplates ? " Template vault controls are active under your scope." : ""}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
