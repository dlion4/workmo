/** Shared display helpers and TanStack Table v8 wrapper for AD-15. */
import { useState } from "react";
import type { ReactNode } from "react";
import {
  flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable,
} from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { Empty, StatusBadge } from "@/admin-dashboard/components/ui";
import type { IntegrationStatus, OutboundWebhook, PlatformCap, QueueItem } from "@/admin-dashboard/data/settings";
import { kes } from "@/admin-dashboard/lib/format";

export function IntegrationStatusBadge({ status }: { status: IntegrationStatus }) {
  const map: Record<IntegrationStatus, { label: string; cls: string; icon: string; pulse?: boolean }> = {
    "ready-ui": { label: "Ready (UI)", cls: "wm-badge--blue", icon: "bi-plug" },
    configured: { label: "Configured", cls: "wm-badge--green", icon: "bi-check-circle-fill" },
    connected: { label: "Connected", cls: "wm-badge--green", icon: "bi-broadcast" },
    error: { label: "Error", cls: "wm-badge--red", icon: "bi-exclamation-triangle-fill", pulse: true },
    revoked: { label: "Revoked", cls: "wm-badge--red", icon: "bi-slash-circle" },
  };
  return <StatusBadge meta={map[status]} />;
}

export function WebhookStatusBadge({ status }: { status: OutboundWebhook["status"] }) {
  const map = {
    active: { label: "Active", cls: "wm-badge--green", icon: "bi-check-circle-fill" },
    paused: { label: "Paused", cls: "wm-badge--slate", icon: "bi-pause-circle" },
    failing: { label: "Failing", cls: "wm-badge--red", icon: "bi-exclamation-triangle-fill", pulse: true },
  };
  return <StatusBadge meta={map[status]} />;
}

export function QueueStateBadge({ state }: { state: QueueItem["state"] }) {
  const map = {
    waiting: { label: "Waiting", cls: "wm-badge--gold", icon: "bi-hourglass-split" },
    active: { label: "Active", cls: "wm-badge--blue", icon: "bi-arrow-repeat", pulse: true },
    completed: { label: "Completed", cls: "wm-badge--green", icon: "bi-check-circle-fill" },
    failed: { label: "Failed", cls: "wm-badge--red", icon: "bi-x-circle-fill" },
  };
  return <StatusBadge meta={map[state]} />;
}

export function formatCapValue(cap: PlatformCap): string {
  if (cap.unit === "KES") return kes(cap.value);
  return `${cap.value.toLocaleString("en-KE")} ${cap.unit}`;
}

export function SettingsTable<T extends { id: string }>({
  data,
  columns,
  onRow,
  mobile,
  label,
  flash = {},
  pageSize = 6,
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
      <div className="wm-set-table-wrap wm-scroll d-none d-md-block">
        <table className="wm-table wm-set-table" aria-label={label}>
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
      <div className="wm-set-mobile d-md-none">
        {rows.map((row) => (
          <div key={row.id} className={`wm-set-mobile-row ${flash[row.original.id] ?? ""}`}>
            {mobile(row.original)}
          </div>
        ))}
        {!rows.length && <Empty icon="bi-search" title="No matching records" sub="Adjust your search or filters above." />}
      </div>
      <div className="wm-card-foot wm-set-pagination">
        <span>
          {data.length} record{data.length === 1 ? "" : "s"} · page {table.getState().pagination.pageIndex + 1} /{" "}
          {Math.max(1, table.getPageCount())}
        </span>
        <div className="d-flex align-items-center gap-2">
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
