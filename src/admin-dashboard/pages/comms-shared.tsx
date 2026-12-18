import { useState } from "react";
import type { ReactNode } from "react";
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { Avatar, Empty, StatusBadge } from "@/admin-dashboard/components/ui";
import { CHANNELS, receiptMeta, statusMeta } from "@/admin-dashboard/data/comms";
import type { Broadcast, CommChannel, ReceiptStatus } from "@/admin-dashboard/data/comms";

export const CHANNEL_ICON: Record<CommChannel, string> = { inapp: "bi-app-indicator", sms: "bi-chat-dots", whatsapp: "bi-whatsapp", email: "bi-envelope" };
export const CHANNEL_LABEL: Record<CommChannel, string> = { inapp: "In-app", sms: "SMS", whatsapp: "WhatsApp", email: "Email" };
export function ChannelPill({ channel, small = false }: { channel: CommChannel; small?: boolean }) {
  return <span className={`wm-channel-pill wm-channel-pill--${channel} ${small ? "wm-channel-pill--sm" : ""}`}><i className={`bi ${CHANNEL_ICON[channel]}`} />{CHANNEL_LABEL[channel]}</span>;
}
export function BroadcastBadge({ status }: { status: Broadcast["status"] }) { return <StatusBadge meta={statusMeta(status)} />; }
export function ReceiptBadge({ status }: { status: ReceiptStatus }) { return <StatusBadge meta={receiptMeta(status)} />; }
export function CommsTable<T extends { id: string }>({ data, columns, onRow, mobile, label, flash = {}, pageSize = 8 }: {
  data: T[]; columns: ColumnDef<T>[]; onRow: (row: T) => void; mobile: (row: T) => ReactNode;
  label: string; flash?: Record<string, string>; pageSize?: number;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const table = useReactTable({ data, columns, state: { sorting }, onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
    getRowId: (row) => row.id, initialState: { pagination: { pageSize } } });
  const rows = table.getRowModel().rows;
  return <>
    <div className="wm-comms-table-wrap wm-scroll d-none d-md-block">
      <table className="wm-table wm-comms-table" aria-label={label}><thead>{table.getHeaderGroups().map((g) => <tr key={g.id}>
        {g.headers.map((h) => <th key={h.id} className={h.column.getCanSort() ? "is-sortable" : ""} onClick={h.column.getToggleSortingHandler()}
          aria-sort={h.column.getIsSorted() ? h.column.getIsSorted() === "asc" ? "ascending" : "descending" : undefined}>
          {flexRender(h.column.columnDef.header, h.getContext())}{h.column.getIsSorted() === "asc" ? <i className="bi bi-arrow-up-short ms-1" /> : h.column.getIsSorted() === "desc" ? <i className="bi bi-arrow-down-short ms-1" /> : null}
        </th>)}
      </tr>)}</thead><tbody>{rows.map((row) => <tr key={row.id} className={`wm-click-row ${flash[row.original.id] ?? ""}`} onClick={() => onRow(row.original)}>
        {row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
      </tr>)}{!rows.length && <tr><td colSpan={columns.length}><Empty icon="bi-search" title="No matching records" sub="Try another search or clear the filter." /></td></tr>}</tbody></table>
    </div>
    <div className="wm-comms-mobile d-md-none">{rows.map((row) => <div key={row.id} className={`wm-comms-mobile-row ${flash[row.original.id] ?? ""}`}>{mobile(row.original)}</div>)}
      {!rows.length && <Empty icon="bi-search" title="No matching records" sub="Try another search or clear the filter." />}</div>
    <div className="wm-card-foot wm-comms-pagination"><span>{data.length} records · page {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}</span>
      <div><button className="btn wm-btn-ghost btn-sm" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()} aria-label="Previous page"><i className="bi bi-chevron-left" /></button>
        <button className="btn wm-btn-ghost btn-sm" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()} aria-label="Next page"><i className="bi bi-chevron-right" /></button></div></div>
  </>;
}
export function ChannelToggle({ value, onChange, disabled }: { value: CommChannel[]; onChange: (channels: CommChannel[]) => void; disabled?: boolean }) {
  return <div className="wm-channel-toggles" role="group" aria-label="Delivery channels">{CHANNELS.map((ch) => {
    const on = value.includes(ch.id);
    return <button type="button" key={ch.id} className={`wm-channel-toggle wm-channel-toggle--${ch.id} ${on ? "is-on" : ""}`} disabled={disabled}
      aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== ch.id) : [...value, ch.id])}>
      <i className={`bi ${ch.icon}`} /><span><strong>{ch.label}</strong><small>{ch.note}</small></span><span className="wm-toggle-tick"><i className={`bi ${on ? "bi-check-lg" : "bi-plus"}`} /></span>
    </button>;
  })}</div>;
}
export function RecipientCell({ name, sub }: { name: string; sub: string }) {
  return <span className="wm-person-cell"><Avatar name={name} size="sm" /><span><strong>{name}</strong><small>{sub}</small></span></span>;
}
