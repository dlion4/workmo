"use client";

/* H-3 S5 — COMPLIANCE: KYC/AML · DPA 2019 · foreign-worker rights · recruiter
   commission disclosure (shared TanStack DataTable) + "Report a concern"
   (contact modal) and the SIMULATED SOS line for urgent cases. */

import Link from "@/components/ui/wm-link";
import { useMemo } from "react";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import type { CommissionRow, CompliancePillar } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { DataTable } from "@/components/ui/data-table";
import { useToast } from "@/components/providers";
import { useSosLine } from "@/services/hooks";
import { fmtDate, kes } from "@/data/format";

const col = createColumnHelper<CommissionRow>();

interface CompanyComplianceProps {
  pillars: CompliancePillar[];
  commissions: CommissionRow[];
  onReport: () => void;
}

export function CompanyCompliance({ pillars, commissions, onReport }: CompanyComplianceProps) {
  const toast = useToast();
  const sos = useSosLine();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<CommissionRow, any>[]>(
    () => [
      col.accessor("type", { header: "Commission", cell: (c) => <span className="fw-semibold">{c.getValue()}</span> }),
      col.accessor("amountKes", {
        header: "Amount",
        meta: { align: "end" },
        cell: (c) => <span className="wm-money fw-bold">{kes(c.getValue())}</span>,
      }),
      col.accessor("cadence", { header: "Cadence" }),
      col.accessor("trigger", {
        header: "Trigger",
        enableSorting: false,
        cell: (c) => <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{c.getValue()}</span>,
      }),
      col.accessor("paidBy", {
        header: "Paid by",
        enableSorting: false,
        cell: (c) => <span className="wm-chip wm-chip--info">{c.getValue()}</span>,
      }),
      col.accessor("workerCostKes", {
        header: "Cost to worker",
        enableSorting: false,
        meta: { align: "end" },
        cell: (c) => <span className="wm-chip wm-chip--ok wm-num">{kes(c.getValue())}</span>,
      }),
    ],
    [],
  );

  return (
    <section id="compliance" className="wm-section wm-band" aria-labelledby="compliance-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Regulatory &amp; compliance stance</span>
          <h2 id="compliance-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            The rules we follow — and publish
          </h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
            Four commitments, reviewed every quarter and written into every worker, recruiter and employer contract.
          </p>
        </Reveal>

        <div className="row row-cols-1 row-cols-md-2 g-3 mb-4">
          {pillars.map((p, i) => (
            <div className="col" key={p.id}>
              <Reveal index={i} className="h-100">
                <article className="wm-card wm-pillar wm-hover-lift d-flex flex-column">
                  <div className="d-flex align-items-start gap-3 mb-3">
                    <span className="wm-pillar__icon" aria-hidden="true">
                      <i className={`bi ${p.icon}`} />
                    </span>
                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex flex-wrap align-items-center gap-2">
                        <h3 className="h6 mb-0">{p.title}</h3>
                        <span className="wm-chip wm-chip--ok">
                          <i className="bi bi-check2-circle" aria-hidden="true" /> {p.status}
                        </span>
                      </div>
                      <p className="text-secondary mb-0 mt-1" style={{ fontSize: "var(--fs-sm)" }}>{p.body}</p>
                    </div>
                  </div>
                  <ul className="wm-pillar__list mb-3">
                    {p.points.map((pt) => (
                      <li key={pt}>
                        <i className="bi bi-check2 me-2" style={{ color: "var(--brand-success)" }} aria-hidden="true" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                  <div className="wm-pillar__foot d-flex flex-wrap align-items-center justify-content-between gap-2 mt-auto">
                    <span className="text-secondary wm-num">Reviewed {fmtDate(p.reviewedAt)} · EAT</span>
                    <Link href={p.href} className="fw-semibold text-decoration-none">
                      {p.hrefLabel} <i className="bi bi-arrow-right" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </Reveal>
            </div>
          ))}
        </div>

        <div className="row g-3">
          <div className="col-12 col-lg-8">
            <Reveal>
              <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-2">
                <div>
                  <span className="wm-label">Recruiter commission disclosure</span>
                  <h3 className="h5 mb-0 mt-1">What recruiters earn — and who pays</h3>
                </div>
                <span className="wm-chip wm-chip--ok">
                  <i className="bi bi-shield-check" aria-hidden="true" /> Workers pay {kes(0)}
                </span>
              </div>
              <DataTable data={commissions} columns={columns} caption="Recruiter commission disclosure" getRowId={(r) => r.id} />
              <p className="text-secondary mt-2 mb-0" style={{ fontSize: "var(--fs-sm)" }}>
                Recruiters elect per-head or recurring at onboarding (locked); referral earnings apply to both. Any
                fraudulent placement triggers a clawback and a report to the NEA.
              </p>
            </Reveal>
          </div>
          <div className="col-12 col-lg-4">
            <Reveal index={1} className="h-100">
              <div className="wm-card wm-report d-flex flex-column">
                <span className="wm-label wm-report__muted">Speak up</span>
                <h3 className="h5 mt-1 mb-2">Report a concern</h3>
                <p className="wm-report__muted mb-3">
                  Asked to pay a recruiter? Passport withheld? Contract changed after you signed? Reports go straight to
                  the Head of Verification — never to the recruiter involved.
                </p>
                <div className="d-flex flex-column gap-2 mt-auto">
                  <button type="button" className="wm-btn wm-btn--accent" onClick={onReport}>
                    <i className="bi bi-flag" aria-hidden="true" /> Report a concern
                  </button>
                  <button
                    type="button"
                    className="wm-btn wm-btn--sos"
                    disabled={sos.isPending}
                    onClick={() =>
                      sos.mutate(undefined, {
                        onSuccess: (r) => toast.push({ variant: "sos", title: `SOS line — SIMULATED (${r.ref})`, body: r.note }),
                      })
                    }
                  >
                    <i className="bi bi-telephone-inbound-fill" aria-hidden="true" />
                    {sos.isPending ? "Opening…" : "Urgent? SOS 0700 112 911"}
                  </button>
                  <Link href="/policies" className="wm-report__link mt-1">
                    Read our policies <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
