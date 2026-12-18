"use client";

/* DataTable — shared TanStack Table v8 + Bootstrap 5.3 (workmoMO.md §10).
   • Sortable column headers on md+ (aria-sort), a sort <select> on < md
   • Rows collapse to stacked cards < md via data-label (data-table.css)
   • Column meta: { align: "end", label: "Mobile label" } */

import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { useId, useState } from "react";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: "start" | "end";
    label?: string;
  }
}

export interface DataTableProps<T> {
  data: T[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  caption: string;
  initialSorting?: SortingState;
  getRowId?: (row: T) => string;
  emptyText?: string;
}

export function DataTable<T>({
  data,
  columns,
  caption,
  initialSorting = [],
  getRowId,
  emptyText = "No records match these filters.",
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const sortSelectId = useId();
  const table = useReactTable<T>({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId: getRowId ? (row) => getRowId(row) : undefined,
  });

  const labelFor = (id: string): string => {
    const def = table.getColumn(id)?.columnDef;
    if (def?.meta?.label) return def.meta.label;
    return typeof def?.header === "string" ? def.header : id;
  };
  const sortable = table.getAllLeafColumns().filter((c) => c.getCanSort());
  const current = sorting[0] ? `${sorting[0].id}:${sorting[0].desc ? "desc" : "asc"}` : "";
  const rows = table.getRowModel().rows;

  return (
    <div className="wm-table-wrap">
      {sortable.length > 0 ? (
        <div className="wm-table__mobile-sort d-md-none">
          <label htmlFor={sortSelectId} className="wm-label mb-0">
            Sort
          </label>
          <select
            id={sortSelectId}
            className="form-select form-select-sm"
            value={current}
            onChange={(e) => {
              const [id, dir] = e.target.value.split(":");
              setSorting(id ? [{ id, desc: dir === "desc" }] : []);
            }}
          >
            <option value="">Default order</option>
            {sortable.map((c) => (
              <optgroup key={c.id} label={labelFor(c.id)}>
                <option value={`${c.id}:desc`}>{labelFor(c.id)} · descending</option>
                <option value={`${c.id}:asc`}>{labelFor(c.id)} · ascending</option>
              </optgroup>
            ))}
          </select>
        </div>
      ) : null}

      <table className="table wm-table align-middle mb-0">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => {
                const canSort = h.column.getCanSort();
                const dir = h.column.getIsSorted();
                const alignEnd = h.column.columnDef.meta?.align === "end";
                return (
                  <th
                    key={h.id}
                    scope="col"
                    className={alignEnd ? "text-end" : undefined}
                    aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : canSort ? "none" : undefined}
                  >
                    {h.isPlaceholder ? null : canSort ? (
                      <button type="button" className="wm-table__sort" onClick={h.column.getToggleSortingHandler()}>
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        <i
                          className={`bi ${dir === "asc" ? "bi-sort-up" : dir === "desc" ? "bi-sort-down" : "bi-arrow-down-up"}`}
                          aria-hidden="true"
                        />
                      </button>
                    ) : (
                      flexRender(h.column.columnDef.header, h.getContext())
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="wm-table__empty">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    data-label={labelFor(cell.column.id)}
                    className={cell.column.columnDef.meta?.align === "end" ? "text-md-end" : undefined}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
