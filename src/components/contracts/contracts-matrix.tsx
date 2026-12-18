"use client";

/* H-6 S4 — COVERAGE MATRIX: contract × 8 items = ✓ / ✗ / partial, sticky header
   on md+ (shared DataTable; stacked cards < md). */

import { useMemo } from "react";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import type { ContractInfo, CoverageSide } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { DataTable } from "@/components/ui/data-table";
import { ContractChip } from "@/components/ui/badges";
import { useDownloadText } from "@/components/ui/use-actions";
import { MATRIX_ITEMS, comparisonText } from "@/data/contracts-page";

const CELL: Record<CoverageSide, { icon: string; label: string; cls: string }> = {
  workmo: { icon: "bi-check-circle-fill", label: "WORKMO", cls: "is-yes" },
  sponsor: { icon: "bi-check-circle-fill", label: "Sponsor", cls: "is-sponsor" },
  split: { icon: "bi-circle-half", label: "Partial", cls: "is-partial" },
  worker: { icon: "bi-x-circle", label: "You", cls: "is-no" },
  none: { icon: "bi-dash", label: "n/a", cls: "is-na" },
};

function Cell({ side, custom }: { side: CoverageSide; custom: boolean }) {
  if (custom) {
    return (
      <span className="wm-mcell is-partial">
        <i className="bi bi-sliders" aria-hidden="true" /> You choose
      </span>
    );
  }
  const c = CELL[side];
  return (
    <span className={`wm-mcell ${c.cls}`}>
      <i className={`bi ${c.icon}`} aria-hidden="true" /> {c.label}
    </span>
  );
}

const col = createColumnHelper<ContractInfo>();

export function ContractsMatrix({ contracts }: { contracts: ContractInfo[] }) {
  const download = useDownloadText();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<ContractInfo, any>[]>(
    () => [
      col.accessor("label", {
        header: "Contract",
        enableSorting: false,
        cell: (c) => <ContractChip type={c.row.original.type} label={c.getValue()} />,
      }),
      ...MATRIX_ITEMS.map(({ item, label }) =>
        col.accessor((r) => r.coverage[item], {
          id: item,
          header: label,
          enableSorting: false,
          cell: (c) => <Cell side={c.getValue()} custom={c.row.original.type === "customizable"} />,
        }),
      ),
    ],
    [],
  );

  return (
    <section id="matrix" className="wm-section wm-matrix" aria-labelledby="matrix-heading">
      <div className="container">
        <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-3">
          <div>
            <span className="wm-label">Coverage matrix</span>
            <h2 id="matrix-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
              Who pays for what — before the job is secured
            </h2>
            <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>The same matrix the contracts engine applies to your application.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => download("WORKMO-contract-comparison.txt", comparisonText(contracts), "Contract comparison")}>
            <i className="bi bi-download" aria-hidden="true" /> Comparison (.txt)
          </button>
        </Reveal>
        <div className="d-flex flex-wrap gap-2 mb-3" aria-label="Legend">
          {(["workmo", "sponsor", "split", "worker", "none"] as CoverageSide[]).map((s) => (
            <span key={s} className={`wm-mcell ${CELL[s].cls}`}>
              <i className={`bi ${CELL[s].icon}`} aria-hidden="true" /> {s === "workmo" ? "WORKMO pays" : s === "worker" ? "You pay" : s === "split" ? "Shared 50/50" : s === "sponsor" ? "Sponsor pays" : "Not applicable"}
            </span>
          ))}
        </div>
        <DataTable data={contracts} columns={columns} caption="Coverage by contract and line item" getRowId={(r) => r.type} />
      </div>
    </section>
  );
}
