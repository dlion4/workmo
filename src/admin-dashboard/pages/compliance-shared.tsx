import { useState } from "react";
import type { ReactNode } from "react";
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { Avatar, Empty, StatusBadge } from "@/admin-dashboard/components/ui";
import { fillTemplate } from "@/admin-dashboard/lib/compliance-utils";
import type { CheckStatus, DocumentTemplate, SignStatus } from "@/admin-dashboard/data/compliance";
import { TEMPLATE_KIND_LABELS } from "@/admin-dashboard/data/compliance";

export const SIGN_META: Record<SignStatus, { label: string; cls: string; icon?: string }> = {
  draft: { label: "Draft", cls: "wm-badge--slate", icon: "bi-file-earmark" },
  sent: { label: "Awaiting signature", cls: "wm-badge--gold", icon: "bi-send" },
  viewed: { label: "Viewed", cls: "wm-badge--blue", icon: "bi-eye" },
  signed: { label: "Signed", cls: "wm-badge--green", icon: "bi-patch-check-fill" },
  declined: { label: "Declined", cls: "wm-badge--red", icon: "bi-x-circle" },
  expired: { label: "Expired", cls: "wm-badge--slate", icon: "bi-clock-history" },
};
export function SignBadge({ status }: { status: SignStatus }) { return <StatusBadge meta={SIGN_META[status]} />; }
export function CheckBadge({ status }: { status: CheckStatus }) {
  return <StatusBadge meta={status === "passed" ? { label: "Passed", cls: "wm-badge--green", icon: "bi-check-circle-fill" } : status === "failed" ? { label: "Failed", cls: "wm-badge--red", icon: "bi-x-circle-fill" } : { label: "Pending", cls: "wm-badge--gold", icon: "bi-hourglass-split" }} />;
}
export function SimpleBadge({ status }: { status: string }) {
  const good = ["active", "verified", "vetted", "compliant", "granted", "published"].includes(status);
  const bad = ["rejected", "suspended", "withdrawn", "gap", "archived"].includes(status);
  return <StatusBadge meta={{ label: status.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()), cls: good ? "wm-badge--green" : bad ? "wm-badge--red" : "wm-badge--gold", icon: good ? "bi-check-circle-fill" : bad ? "bi-exclamation-circle" : "bi-hourglass-split" }} />;
}
const KIND_ICON: Record<DocumentTemplate["kind"], string> = {
  employment: "bi-briefcase", repayment: "bi-cash-stack", endowment: "bi-gift", sponsor: "bi-people",
  recruiter: "bi-person-badge", "local-cover": "bi-house-check", consent: "bi-shield-check", addendum: "bi-file-earmark-plus",
};
export function TemplateIcon({ kind, large = false }: { kind: DocumentTemplate["kind"]; large?: boolean }) {
  return <span className={`wm-doc-icon wm-doc-icon--${kind} ${large ? "wm-doc-icon--lg" : ""}`}><i className={`bi ${KIND_ICON[kind]}`} /><small>{TEMPLATE_KIND_LABELS[kind]}</small></span>;
}
export function PersonCell({ name, sub }: { name: string; sub: string }) {
  return <span className="wm-person-cell"><Avatar name={name} size="sm" /><span><strong>{name}</strong><small>{sub}</small></span></span>;
}
export function EvidenceTable<T extends { id: string }>({ data, columns, onRow, mobile, pageSize = 6, label, flash = {} }: {
  data: T[]; columns: ColumnDef<T>[]; onRow: (row: T) => void; mobile: (row: T) => ReactNode;
  pageSize?: number; label: string; flash?: Record<string, string>;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const table = useReactTable({ data, columns, state: { sorting }, onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
    getRowId: (r) => r.id, initialState: { pagination: { pageSize } } });
  const rows = table.getRowModel().rows;
  return <>
    <div className="wm-evidence-table-wrap wm-scroll d-none d-md-block">
      <table className="wm-table wm-evidence-table" aria-label={label}>
        <thead>{table.getHeaderGroups().map((g) => <tr key={g.id}>{g.headers.map((h) => <th key={h.id}
          className={h.column.getCanSort() ? "is-sortable" : ""} onClick={h.column.getToggleSortingHandler()}
          aria-sort={h.column.getIsSorted() ? h.column.getIsSorted() === "asc" ? "ascending" : "descending" : undefined}>
          {flexRender(h.column.columnDef.header, h.getContext())}{h.column.getIsSorted() === "asc" ? <i className="bi bi-arrow-up-short ms-1" /> : h.column.getIsSorted() === "desc" ? <i className="bi bi-arrow-down-short ms-1" /> : null}
        </th>)}</tr>)}</thead>
        <tbody>{rows.map((row) => <tr key={row.id} className={`wm-click-row ${flash[row.original.id] ?? ""}`} onClick={() => onRow(row.original)}>
          {row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
        </tr>)}{!rows.length && <tr><td colSpan={columns.length}><Empty icon="bi-search" title="No matching records" sub="Adjust the search or filters above." /></td></tr>}</tbody>
      </table>
    </div>
    <div className="wm-evidence-mobile d-md-none">{rows.map((row) => <div key={row.id} className={`wm-evidence-mobile-row ${flash[row.original.id] ?? ""}`}>{mobile(row.original)}</div>)}
      {!rows.length && <Empty icon="bi-search" title="No matching records" sub="Adjust the search or filters above." />}</div>
    <div className="wm-card-foot wm-evidence-pagination"><span>{data.length} records · page {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}</span>
      <div><button className="btn wm-btn-ghost btn-sm" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()} aria-label="Previous page"><i className="bi bi-chevron-left" /></button>
        <button className="btn wm-btn-ghost btn-sm" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()} aria-label="Next page"><i className="bi bi-chevron-right" /></button></div></div>
  </>;
}

export function PaperPreview({ template, filled = true }: { template: DocumentTemplate; filled?: boolean }) {
  const body = filled ? fillTemplate(template.body) : template.body;
  return <article className="wm-paper" aria-label={`${template.name} preview`}>
    <header><span className="wm-paper-brand">WORKMO<span>.</span></span><span className="wm-paper-version">{template.version} · {template.language}</span></header>
    <h3>{template.name}</h3><p className="wm-paper-jurisdiction">{template.jurisdiction} · {template.id}</p>
    <div className="wm-paper-body">{body.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}</div>
    <div className="wm-paper-signatures">{template.signers.map((s, i) => <div key={s}><span className="wm-paper-sign-line" /><strong>{s}</strong><small>Signature / date · field {i + 1}</small></div>)}</div>
    <footer>Controlled template · signed versions are retained · Phase 1 simulation</footer>
  </article>;
}
