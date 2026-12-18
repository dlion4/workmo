"use client";

/* H-5 public job detail — a modal over the board (the spec's "View → /jobs/:id
   public detail or signup-gate" resolved as an in-page detail so the board stays
   one route). Shows salary, vacancies, requirements checklist, contract chips,
   deadline alert (SIMULATED), Save and Apply (signup-gate when logged out). */

import { useEffect, useState } from "react";
import type { JobWithEmployer } from "@/types";
import { Modal } from "@/components/ui/modal";
import { RegionChip, SectorChip, ContractChip, SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useSaveJobAlert } from "@/services/hooks";
import { REQUIREMENT_LABEL, fmtDate, kes, relativeTime, simRef } from "@/data/format";
import { contractByType } from "@/data/contracts";
import { isNewToday } from "@/services/jobs.service";

interface JobDetailModalProps {
  open: boolean;
  job: JobWithEmployer | null;
  onClose: () => void;
  onApply: (job: JobWithEmployer) => void;
}

export function JobDetailModal({ open, job, onClose, onApply }: JobDetailModalProps) {
  const toast = useToast();
  const alert = useSaveJobAlert();
  const [saved, setSaved] = useState(false);
  const [alerted, setAlerted] = useState(false);

  // reset transient state each time a different job is opened
  useEffect(() => {
    if (open) {
      setSaved(false);
      setAlerted(false);
    }
  }, [open, job?.id]);

  if (!job) return null;

  const save = () => {
    setSaved(true);
    toast.push({
      variant: "sim",
      title: `Saved to JobBag — SIMULATED (${simRef("BAG")})`,
      body: `${job.id} added locally. Sign in to sync your JobBag and pick a contract — nothing was sent.`,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={job.title}
      subtitle={`${job.employerName}${job.employerVerified ? " · verified" : ""} · ${job.city}, ${job.country}`}
      wide
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--outline"
            disabled={alert.isPending || alerted}
            onClick={() =>
              alert.mutate(job.id, {
                onSuccess: (r) => {
                  setAlerted(true);
                  toast.push({ variant: "sim", title: `Deadline alert — SIMULATED (${r.ref})`, body: r.note });
                },
              })
            }
          >
            {alert.isPending ? (
              <>
                <span className="spinner-border spinner-border-sm" aria-hidden="true" /> Setting…
              </>
            ) : alerted ? (
              <>
                <i className="bi bi-bell-fill" aria-hidden="true" /> Alert set
              </>
            ) : (
              <>
                <i className="bi bi-bell" aria-hidden="true" /> Alert me before closing
              </>
            )}
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--outline"
            onClick={save}
            disabled={saved}
            aria-pressed={saved}
          >
            <i className={`bi ${saved ? "bi-bookmark-fill" : "bi-bookmark"}`} aria-hidden="true" /> {saved ? "Saved" : "Save job"}
          </button>
          <button type="button" className="wm-btn wm-btn--accent" onClick={() => onApply(job)}>
            Apply now <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </>
      }
    >
      <div className="d-flex flex-wrap gap-1 mb-3">
        <RegionChip region={job.region} />
        <SectorChip sector={job.sector} />
        <span className="wm-chip wm-num">{job.id}</span>
        {isNewToday(job) ? (
          <span className="wm-chip wm-chip--ok">
            <i className="bi bi-lightning-charge-fill" aria-hidden="true" /> New today
          </span>
        ) : null}
      </div>
      <p className="text-secondary">{job.blurb}</p>
      <div className="row g-3 mb-3">
        <div className="col-6 col-md-3">
          <div className="wm-label">Salary</div>
          <div className="wm-money fw-bold">{kes(job.salaryKes)}</div>
          <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>{job.salaryNative}</div>
        </div>
        <div className="col-6 col-md-3">
          <div className="wm-label">Vacancies</div>
          <div className="wm-num fw-bold">{job.vacancies}</div>
        </div>
        <div className="col-6 col-md-3">
          <div className="wm-label">Accommodation</div>
          <div className="fw-semibold text-capitalize">{job.accommodation}</div>
        </div>
        <div className="col-6 col-md-3">
          <div className="wm-label">Closes (EAT)</div>
          <div className="fw-semibold">{fmtDate(job.closingDate)}</div>
          <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }} suppressHydrationWarning>{relativeTime(job.closingDate)}</div>
        </div>
      </div>

      <div className="mb-3">
        <div className="wm-label mb-1">Contracts that can cover this job</div>
        <div className="d-flex flex-wrap gap-1">
          {job.contractEligible.map((ct) => {
            const c = contractByType(ct);
            return c ? <ContractChip key={ct} type={ct} label={c.label} /> : null;
          })}
        </div>
      </div>

      <div>
        <div className="wm-label mb-1">Requirements checklist ({job.requirements.length})</div>
        <ul className="list-unstyled d-flex flex-wrap gap-1 mb-0">
          {job.requirements.map((r) => (
            <li key={r} className="wm-chip">
              <i className="bi bi-circle" aria-hidden="true" /> {REQUIREMENT_LABEL[r]}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3">
        <SimulatedChip>Alerts are SIMULATED in Phase 1</SimulatedChip>
      </div>
    </Modal>
  );
}
