// src/components/shared/DataTable.tsx — TanStack Table v8 + responsive stacked cards < md + portal ActionsMenu + CommissionBreakdown
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { kes } from "../../data/format";
import { MoneyBadge } from "./ChipsAndBadges";

export interface ActionMenuItem {
  label: string;
  icon: string;
  onClick: () => void;
  tone?: "default" | "danger" | "primary";
  note?: string;
}

export function ActionsMenu({
  items,
  ariaLabel = "Row actions",
}: {
  items: ActionMenuItem[];
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const computePosition = () => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = 256;
    const estHeight = Math.min(360, items.length * 46 + 16);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estHeight && rect.top > spaceBelow;
    const left = Math.max(12, Math.min(window.innerWidth - menuWidth - 12, rect.right - menuWidth));
    const top = openUp ? Math.max(12, rect.top - 6) : Math.min(window.innerHeight - 12, rect.bottom + 6);
    setCoords({ top, left, openUp });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onScrollOrResize = () => setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open]);

  return (
    <div className="position-relative d-inline-block">
      <button
        ref={btnRef}
        type="button"
        className="wm-btn wm-btn-ghost wm-btn-sm px-2"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={(e) => {
          e.stopPropagation();
          if (!open) computePosition();
          setOpen((v) => !v);
        }}
      >
        <i className="bi bi-three-dots-vertical" />
      </button>
      {open &&
        createPortal(
          <>
            <div
              className="position-fixed top-0 start-0 w-100 h-100"
              style={{ zIndex: 1068 }}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
              }}
            />
            <div
              className="wm-dropdown-panel"
              role="menu"
              style={{
                position: "fixed",
                top: coords.top,
                left: coords.left,
                right: "auto",
                width: 256,
                zIndex: 1069,
                transform: coords.openUp ? "translateY(-100%)" : undefined,
                maxHeight: "70vh",
                overflowY: "auto",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  className="wm-dropdown-item"
                  style={
                    item.tone === "danger"
                      ? { color: "var(--brand-danger)" }
                      : item.tone === "primary"
                      ? { color: "var(--brand-primary)" }
                      : undefined
                  }
                  onClick={() => {
                    setOpen(false);
                    item.onClick();
                  }}
                >
                  <i className={`bi ${item.icon} flex-shrink-0`} />
                  <div className="min-w-0">
                    <div>{item.label}</div>
                    {item.note && (
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                        {item.note}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </>,
          document.body
        )}
    </div>
  );
}

export function DataTable<T extends object>({
  data,
  columns,
  searchPlaceholder = "Filter records…",
  filterKeys,
  emptyText = "No records match your filter.",
  emptyNode,
  hideSearch = false,
  headerRight,
  getRowClassName,
  tableAriaLabel,
}: {
  data: T[];
  columns: (ColumnDef<T, unknown> & { meta?: { label?: string; numeric?: boolean } })[];
  searchPlaceholder?: string;
  filterKeys?: (keyof T)[];
  emptyText?: string;
  emptyNode?: React.ReactNode;
  hideSearch?: boolean;
  headerRight?: React.ReactNode;
  getRowClassName?: (row: T) => string;
  tableAriaLabel?: string;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (hideSearch) return data;
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) => {
      const keys = filterKeys ?? (Object.keys(row) as (keyof T)[]);
      return keys.some((k) => String(row[k] ?? "").toLowerCase().includes(q));
    });
  }, [data, query, filterKeys, hideSearch]);

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div>
      {!hideSearch && (
        <div className="mb-3 d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <div className="position-relative flex-grow-1" style={{ maxWidth: 320 }}>
            <i
              className="bi bi-search position-absolute text-secondary"
              style={{ left: 11, top: "50%", transform: "translateY(-50%)", fontSize: "0.85rem" }}
            />
            <input
              type="search"
              className="wm-input"
              style={{ paddingLeft: 34 }}
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            {headerRight}
            <div className="text-secondary small wm-tabular">
              Showing <strong>{filtered.length}</strong> of {data.length}
            </div>
          </div>
        </div>
      )}

      {table.getRowModel().rows.length === 0 && emptyNode ? (
        <div className="py-2">{emptyNode}</div>
      ) : (
        <div className="wm-datatable-wrap">
          <table className="wm-datatable" aria-label={tableAriaLabel}>
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const dir = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                        style={{ cursor: canSort ? "pointer" : "default", userSelect: "none" }}
                        aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none"}
                      >
                        <span className="d-inline-flex align-items-center gap-1">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {canSort && dir === "asc" && <i className="bi bi-caret-up-fill text-primary" />}
                          {canSort && dir === "desc" && <i className="bi bi-caret-down-fill text-primary" />}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="text-center text-secondary py-4">
                    {emptyText}
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={getRowClassName ? getRowClassName(row.original) : undefined}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta as { label?: string; numeric?: boolean } | undefined;
                      return (
                        <td
                          key={cell.id}
                          data-label={meta?.label ?? String(cell.column.columnDef.header ?? "")}
                          data-numeric={meta?.numeric ? "true" : undefined}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function CommissionBreakdown({
  solidCount = 3,
  abroadActiveCount = 3,
  referralActiveClients = 13,
  selectedModel = "per-head",
}: {
  solidCount?: number;
  abroadActiveCount?: number;
  referralActiveClients?: number;
  selectedModel?: "per-head" | "recurring";
}) {
  const perHeadTotal = solidCount * 500;
  const recurringMonthly = abroadActiveCount * 350;
  const referralTotal = referralActiveClients * 50;

  return (
    <div className="wm-card-muted p-3">
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="small fw-bold text-uppercase" style={{ letterSpacing: "0.05em", color: "var(--text-secondary)" }}>
          Commission Breakdown Preview
        </span>
        <span className="badge rounded-pill" style={{ background: "var(--brand-accent-soft)", color: "#8A5300" }}>
          {selectedModel === "per-head" ? "Per-Head Elected" : "Recurring Elected"}
        </span>
      </div>
      <div className="d-flex flex-column gap-2 small">
        <div className="d-flex justify-content-between align-items-center">
          <span className="text-secondary">
            Per-Head ({solidCount} solid × {kes(500)})
          </span>
          <MoneyBadge amount={perHeadTotal} tone={selectedModel === "per-head" ? "positive" : "neutral"} />
        </div>
        <div className="d-flex justify-content-between align-items-center">
          <span className="text-secondary">
            Recurring ({abroadActiveCount} abroad × {kes(350)}/mo)
          </span>
          <MoneyBadge amount={recurringMonthly} tone={selectedModel === "recurring" ? "accent" : "neutral"} suffix="/mo" />
        </div>
        <div className="d-flex justify-content-between align-items-center">
          <span className="text-secondary">
            Referrals ({referralActiveClients} active × {kes(50)})
          </span>
          <MoneyBadge amount={referralTotal} tone="projected" />
        </div>
        <hr className="my-1 opacity-25" />
        <div className="d-flex justify-content-between align-items-center fw-bold">
          <span>Projected Monthly Total</span>
          <MoneyBadge
            amount={(selectedModel === "per-head" ? perHeadTotal : recurringMonthly) + referralTotal}
            tone="positive"
          />
        </div>
      </div>
    </div>
  );
}
