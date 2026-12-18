"use client";

/* H-4 S5 — PRICING & COVERAGE: services × 7 contracts. Shared TanStack DataTable
   (sortable on md+, stacked cards < md with contract names as labels). */

import { useMemo } from "react";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import type { ContractInfo, ContractType, CoverageRow, CoverageSide } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { DataTable } from "@/components/ui/data-table";
import { CONTRACT_TYPES } from "@/data/services-page";

const SIDE: Record<CoverageSide, { label: string; cls: string }> = {
  workmo: { label: "WORKMO", cls: "wm-chip--ok" },
  split: { label: "50/50", cls: "wm-chip--info" },
  sponsor: { label: "Sponsor", cls: "wm-chip--info" },
  worker: { label: "You", cls: "wm-chip--warn" },
  none: { label: "n/a", cls: "" },
};

const col = createColumnHelper<CoverageRow>();

function SideCell({ side }: { side: CoverageSide }) {
  const s = SIDE[side];
  return side === "none" ? (
    <span className="text-tertiary wm-num">— not offered</span>
  ) : (
    <span className={`wm-chip ${s.cls}`}>{s.label}</span>
  );
}

interface ServicesCoverageProps {
  rows: CoverageRow[];
  contracts: ContractInfo[];
}

export function ServicesCoverage({ rows, contracts }: ServicesCoverageProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<CoverageRow, any>[]>(() => {
    const labelOf = (t: ContractType) => contracts.find((c) => c.type === t)?.label ?? t;
    return [
      col.accessor("name", {
        header: "Service",
        cell: (c) => (
          <span className="fw-semibold">
            <i className={`bi ${c.row.original.icon} me-2 text-primary`} aria-hidden="true" />
            {c.getValue()}
          </span>
        ),
      }),
      col.accessor("priceLabel", {
        id: "price",
        header: "Price",
        enableSorting: false,
        cell: (c) => <span className="wm-num">{c.getValue()}</span>,
      }),
      ...CONTRACT_TYPES.map((t) =>
        col.accessor((r) => r.cells[t], {
          id: t,
          header: labelOf(t),
          enableSorting: false,
          cell: (c) => <SideCell side={c.getValue()} />,
        }),
      ),
    ];
  }, [contracts]);

  return (
    <section id="coverage" className="wm-section" aria-labelledby="coverage-heading">
      <div className="container">
        <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="wm-label">Pricing & coverage</span>
            <h2 id="coverage-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
              Who pays for what, under each contract
            </h2>
            <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
              The same matrix the contracts engine uses at application time. Prices are shown before you apply.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-1" aria-label="Legend">
            <span className="wm-chip wm-chip--ok">WORKMO pays</span>
            <span className="wm-chip wm-chip--info">Shared / sponsor</span>
            <span className="wm-chip wm-chip--warn">You pay</span>
          </div>
        </Reveal>
        <DataTable data={rows} columns={columns} caption="Services and which contracts cover them" getRowId={(r) => r.slug} />
      </div>
    </section>
  );
}
