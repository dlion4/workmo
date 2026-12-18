/** Shared display pieces and sortable TanStack Table wrapper for AD-14. */
import { useState } from "react";
import type { ReactNode } from "react";
import {
  flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable,
} from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { Empty, StatusBadge } from "@/admin-dashboard/components/ui";
import type { JobStatus, ReportCategory } from "@/admin-dashboard/data/reports";

export const CATEGORY_META: Record<ReportCategory, { label: string; cls: string; icon: string }> = {
  financial: { label: "Financial", cls: "wm-badge--navy", icon: "bi-cash-stack" },
  operational: { label: "Operational", cls: "wm-badge--blue", icon: "bi-speedometer2" },
  compliance: { label: "Compliance", cls: "wm-badge--green", icon: "bi-shield-check" },
  payout: { label: "Payouts", cls: "wm-badge--gold", icon: "bi-coin" },
  custom: { label: "Custom", cls: "wm-badge--purple", icon: "bi-sliders" },
};

export const MODULE_META: Record<string, { label: string; cls: string; icon: string }> = {
  finance: { label: "Finance", cls: "wm-badge--gold", icon: "bi-cash-stack" },
  recruiters: { label: "Recruiters", cls: "wm-badge--blue", icon: "bi-person-badge" },
  teams: { label: "Teams & RBAC", cls: "wm-badge--purple", icon: "bi-diagram-3" },
  compliance: { label: "Compliance", cls: "wm-badge--green", icon: "bi-shield-check" },
  comms: { label: "Comms", cls: "wm-badge--slate", icon: "bi-megaphone" },
  reports: { label: "Reports", cls: "wm-badge--navy", icon: "bi-graph-up-arrow" },
  system: { label: "System", cls: "wm-badge--slate", icon: "bi-gear" },
};

export function JobBadge({ status }: { status: JobStatus }) {
  const meta = status === "completed"
    ? { label: "Completed", cls: "wm-badge--green", icon: "bi-check-circle-fill" }
    : status === "running"
      ? { label: "Running", cls: "wm-badge--blue", icon: "bi-arrow-repeat", pulse: true }
      : status === "failed"
        ? { label: "Failed", cls: "wm-badge--red", icon: "bi-exclamation-triangle-fill" }
        : { label: "Queued", cls: "wm-badge--slate", icon: "bi-hourglass-split" };
  return <StatusBadge meta={meta} />;
}

export function ReportTable<T extends { id: string }>({
  data,
  columns,
  onRow,
  mobile,
  label,
  flash = {},
  pageSize = 8,
}: {
  data: T[];
  columns: ColumnDef<T>[];
  onRow: (row: T) => void;
  mobile: (row: T) => ReactNode;
  label: string;
  flash?: Record<string, string>;
  pageSize?: number;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId: (r) => r.id,
    initialState: { pagination: { pageSize } },
  });
  const rows = table.getRowModel().rows;

  return (
    <>
      <div className="wm-rpt-table-wrap wm-scroll d-none d-md-block">
        <table className="wm-table wm-rpt-table" aria-label={label}>
          <thead>
            {table.getHeaderGroups().map((g) => (
              <tr key={g.id}>
                {g.headers.map((h) => (
                  <th
                    key={h.id}
                    className={h.column.getCanSort() ? "is-sortable" : ""}
                    onClick={h.column.getToggleSortingHandler()}
                    aria-sort={
                      h.column.getIsSorted()
                        ? h.column.getIsSorted() === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    {flexRender(h.column.columnDef.header, h.getContext())}
                    {h.column.getIsSorted() === "asc" && <i className="bi bi-arrow-up-short ms-1" />}
                    {h.column.getIsSorted() === "desc" && <i className="bi bi-arrow-down-short ms-1" />}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className={`wm-click-row ${flash[row.original.id] ?? ""}`}
                onClick={() => onRow(row.original)}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                ))}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={columns.length}>
                  <Empty icon="bi-search" title="No matching records" sub="Adjust your search or filters above." />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="wm-rpt-mobile d-md-none">
        {rows.map((row) => (
          <div key={row.id} className={`wm-rpt-mobile-row ${flash[row.original.id] ?? ""}`}>
            {mobile(row.original)}
          </div>
        ))}
        {!rows.length && <Empty icon="bi-search" title="No matching records" sub="Adjust your search or filters above." />}
      </div>
      <div className="wm-card-foot wm-rpt-pagination">
        <span>
          {data.length} record{data.length === 1 ? "" : "s"} · page {table.getState().pagination.pageIndex + 1} /{" "}
          {Math.max(1, table.getPageCount())}
        </span>
        <div className="d-flex align-items-center gap-2">
          <select
            className="form-select form-select-sm wm-rpt-pagesize"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            aria-label="Rows per page"
          >
            {[8, 15, 25].map((n) => (
              <option key={n} value={n}>{n} / page</option>
            ))}
          </select>
          <button
            className="btn wm-btn-ghost btn-sm"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            aria-label="Previous page"
          >
            <i className="bi bi-chevron-left" />
          </button>
          <button
            className="btn wm-btn-ghost btn-sm"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            aria-label="Next page"
          >
            <i className="bi bi-chevron-right" />
          </button>
        </div>
      </div>
    </>
  );
}
