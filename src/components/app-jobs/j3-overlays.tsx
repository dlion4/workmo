"use client";

/* J-3 overlays — the apply wizard, requirements manager, coverage comparison,
   employer panel, similar-job preview and ask-a-question. J-2's report, share,
   alert, match, salary, unsave and withdraw overlays are reused as-is. */

import { useState } from "react";
import Link from "@/components/ui/wm-link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ContractType } from "@/types";
import type { AppJobRow, CoverageEstimate, JobDetailData, ReqStatus, RequirementLine } from "@/types/app";
import { Modal } from "@/components/ui/modal";
import { Sheet } from "@/components/ui/sheet";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Wizard, type WizardStep } from "@/components/ui/wizard";
import { RegionChip, SectorChip, ContractChip, SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useAskAboutJob, useRequirementStatus } from "@/services/hooks";
import type { useJobActions } from "@/services/hooks";
import { CONTRACTS, contractByType } from "@/data/contracts";
import { fmtDate, kes } from "@/data/format";

type Actions = ReturnType<typeof useJobActions>;

const STATUS_META: Record<ReqStatus, { label: string; chip: string; icon: string }> = {
  have: { label: "In hand", chip: "wm-chip--ok", icon: "bi-check-circle" },
  uploading: { label: "Uploading", chip: "wm-chip--info", icon: "bi-arrow-up-circle" },
  missing: { label: "Missing", chip: "wm-chip--bad", icon: "bi-exclamation-circle" },
  na: { label: "Not needed", chip: "", icon: "bi-dash-circle" },
};

/* ------------------------- 1 · apply wizard (5 steps) ---------------------- */

export function ApplyWizardJ3({ data, open, onClose, actions }: { data: JobDetailData | undefined; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  const [profileOk, setProfileOk] = useState(false);
  const [contract, setContract] = useState<ContractType | "">(data?.row.contract ?? "");
  const [statuses, setStatuses] = useState<Record<string, ReqStatus>>({});
  if (!data) return null;

  const reqs = data.requirements;
  const status = (r: RequirementLine) => statuses[r.id] ?? r.status;
  const missing = reqs.filter((r) => status(r) === "missing").length;
  const chosen = contract ? contractByType(contract) : undefined;
  const cov = data.coverage.find((c) => c.contract === contract);

  const steps: WizardStep[] = [
    {
      id: "profile", label: "Confirm profile", icon: "bi-person-check",
      validate: () => profileOk,
      body: (
        <div>
          <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>We submit this with your application. Fix anything wrong in Settings first.</p>
          <dl className="wm-j3-dl mb-3">
            <div><dt>Name</dt><dd>Oscar Kipkania</dd></div>
            <div><dt>Member ID</dt><dd className="wm-num">WM-MBR-00123</dd></div>
            <div><dt>Home county</dt><dd>Bungoma</dd></div>
            <div><dt>Phone</dt><dd className="wm-num">+254 722 118 402</dd></div>
            <div><dt>Sectors</dt><dd>Security, hospitality, driving</dd></div>
            <div><dt>Regions</dt><dd>Gulf, Europe</dd></div>
          </dl>
          <label className="wm-j3-check">
            <input type="checkbox" className="form-check-input" checked={profileOk} onChange={(e) => setProfileOk(e.target.checked)} />
            <span>These details are correct and I am 18 or older.</span>
          </label>
        </div>
      ),
      hint: "You must confirm your details before continuing.",
    },
    {
      id: "contract", label: "Contract", icon: "bi-ui-checks-grid",
      validate: () => contract !== "",
      body: (
        <div>
          <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>Only contracts this job accepts are selectable.</p>
          <div className="row row-cols-1 row-cols-md-2 g-2" role="radiogroup" aria-label="Contract">
            {CONTRACTS.map((c) => {
              const ok = data.row.job.contractEligible.includes(c.type);
              const est = data.coverage.find((x) => x.contract === c.type);
              return (
                <div className="col" key={c.type}>
                  <label className={`wm-j3-opt h-100${contract === c.type ? " is-on" : ""}${ok ? "" : " is-dim"}`}>
                    <input type="radio" className="visually-hidden" name="j3-contract" value={c.type} checked={contract === c.type} disabled={!ok} onChange={() => setContract(c.type)} />
                    <span className="wm-j3-opt__icon" aria-hidden="true"><i className={`bi ${c.icon}`} /></span>
                    <span className="min-w-0">
                      <span className="fw-semibold d-block">{c.label}</span>
                      <span className="text-secondary d-block wm-num" style={{ fontSize: "var(--fs-label)" }}>
                        {ok && est ? `WORKMO ${kes(est.workmoKes)} · you ${kes(est.workerKes)}${est.monthlyKes ? ` · ≈${kes(est.monthlyKes)}/mo` : ""}` : "Not available for this job"}
                      </span>
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      ),
    },
    {
      id: "docs", label: "Documents", icon: "bi-folder2-open",
      body: (
        <div>
          <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
            {missing ? `${missing} item${missing === 1 ? "" : "s"} still missing — you can apply now and upload later. Deadlines are tracked in Documents.` : "Everything this job needs is in hand or on its way."}
          </p>
          <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
            {reqs.map((r) => {
              const s = status(r);
              const m = STATUS_META[s];
              return (
                <li key={r.id} className="wm-j3-reqrow">
                  <span className="flex-grow-1 min-w-0">
                    <span className="fw-semibold d-block">{r.label}</span>
                    {r.regionNote ? <span className="text-secondary d-block" style={{ fontSize: "var(--fs-label)" }}>{r.regionNote}</span> : null}
                  </span>
                  <div className="btn-group btn-group-sm flex-wrap" role="group" aria-label={`Status for ${r.label}`}>
                    {(["have", "uploading", "missing", "na"] as ReqStatus[]).map((v) => (
                      <button key={v} type="button" className={`btn ${s === v ? "btn-primary" : "btn-outline-secondary"}`} aria-pressed={s === v} onClick={() => setStatuses((p) => ({ ...p, [r.id]: v }))}>{m.label && v === "have" ? "In hand" : v === "uploading" ? "Uploading" : v === "missing" ? "Missing" : "N/A"}</button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ),
      hint: "Nothing here blocks the application — missing items get due dates.",
    },
    {
      id: "coverage", label: "Coverage", icon: "bi-shield-check",
      validate: () => contract !== "",
      body: cov ? (
        <div>
          <div className="wm-j3-covbar" aria-hidden="true">
            <span className="wm-j3-covbar__w" style={{ width: `${(cov.workmoKes / cov.totalKes) * 100}%` }} />
            <span className="wm-j3-covbar__s" style={{ width: `${(cov.sponsorKes / cov.totalKes) * 100}%` }} />
            <span className="wm-j3-covbar__y" style={{ width: `${(cov.workerKes / cov.totalKes) * 100}%` }} />
          </div>
          <div className="d-flex flex-wrap gap-3 mt-2 mb-3" style={{ fontSize: "var(--fs-sm)" }}>
            <span><i className="wm-j3-dot wm-j3-dot--w me-1" aria-hidden="true" />WORKMO <strong className="wm-num">{kes(cov.workmoKes)}</strong></span>
            {cov.sponsorKes ? <span><i className="wm-j3-dot wm-j3-dot--s me-1" aria-hidden="true" />Sponsor <strong className="wm-num">{kes(cov.sponsorKes)}</strong></span> : null}
            <span><i className="wm-j3-dot wm-j3-dot--y me-1" aria-hidden="true" />You pay now <strong className="wm-num">{kes(cov.workerKes)}</strong></span>
          </div>
          <dl className="wm-j3-dl mb-0">
            <div><dt>Total upfront costs</dt><dd className="wm-num">{kes(cov.totalKes)}</dd></div>
            {cov.ratePct ? <div><dt>Interest</dt><dd className="wm-num">{cov.ratePct}% reducing balance</dd></div> : null}
            {cov.feesKes ? <div><dt>Fee</dt><dd className="wm-num">{kes(cov.feesKes)} one-off</dd></div> : null}
            <div><dt>Repayment</dt><dd>{chosen?.repaymentDefault}</dd></div>
            <div><dt>Est. monthly</dt><dd className="wm-num">{cov.monthlyKes ? `${kes(cov.monthlyKes)} over ${cov.months} months` : "No instalments"}</dd></div>
          </dl>
        </div>
      ) : <p className="text-secondary mb-0">Choose a contract in step 2 to see your coverage.</p>,
      hint: "The same numbers the Contracts page shows, before you sign anything.",
    },
    {
      id: "review", label: "Review & submit", icon: "bi-check2-square",
      body: (
        <dl className="wm-j3-dl mb-0">
          <div><dt>Job</dt><dd>{data.row.job.title} · <span className="wm-num">{data.row.job.id}</span></dd></div>
          <div><dt>Employer</dt><dd>{data.row.employerName}{data.row.employerVerified ? " (verified)" : ""}</dd></div>
          <div><dt>Destination</dt><dd>{data.row.job.city}, {data.row.job.country}</dd></div>
          <div><dt>Salary</dt><dd className="wm-num">{kes(data.row.job.salaryKes)} · {data.row.job.salaryNative}</dd></div>
          <div><dt>Contract</dt><dd>{chosen?.label ?? "—"}</dd></div>
          <div><dt>WORKMO finances</dt><dd className="wm-num">{cov ? kes(cov.workmoKes) : "—"}</dd></div>
          <div><dt>You pay now</dt><dd className="wm-num">{cov ? kes(cov.workerKes) : "—"}</dd></div>
          <div><dt>Documents</dt><dd>{reqs.length - missing} of {reqs.length} ready</dd></div>
          <div><dt>Closes</dt><dd className="wm-num">{fmtDate(data.row.job.closingDate)}</dd></div>
        </dl>
      ),
      hint: "Submitting creates an application reference. You still sign the contract after verification.",
    },
  ];

  const submit = () => actions.apply.mutate(
    { jobId: data.row.job.id, contract: contract || undefined, jobTitle: data.row.job.title },
    { onSuccess: (r) => { toast.push({ variant: "sim", title: `Application drafted — SIMULATED (${r.ref})`, body: r.note }); onClose(); } },
  );

  return <Wizard open={open} onClose={onClose} title="Apply for this job" subtitle={data.row.job.title} steps={steps} submitLabel="Submit application" onSubmit={submit} pending={actions.apply.isPending} />;
}

/* ---------------------- 2 · requirements manager (drawer) ------------------ */

export function RequirementsSheet({ data, open, onClose, onUpload }: { data: JobDetailData | undefined; open: boolean; onClose: () => void; onUpload: (r: RequirementLine) => void }) {
  const mutation = useRequirementStatus();
  const toast = useToast();
  if (!data) return null;
  const done = data.requirements.filter((r) => r.status === "have" || r.status === "na").length;
  const pct = Math.round((done / data.requirements.length) * 100);
  return (
    <Sheet open={open} onClose={onClose} title="Requirements checklist" subtitle={`${done} of ${data.requirements.length} ready · ${pct}%`} width="lg"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/documents" className="wm-btn wm-btn--primary" onClick={onClose}>Open document vault</Link></>}>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {data.requirements.map((r) => {
          const m = STATUS_META[r.status];
          return (
            <li key={r.id} className="wm-j3-reqcard">
              <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
                <div className="min-w-0">
                  <div className="fw-semibold">{r.label}</div>
                  <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
                    {r.regionNote ? `${r.regionNote} · ` : ""}{r.leadTime}{r.costKes ? ` · ≈${kes(r.costKes)}` : ""} · owner: {r.owner === "workmo" ? "WORKMO" : r.owner}
                  </div>
                </div>
                <span className={`wm-chip ${m.chip}`}><i className={`bi ${m.icon}`} aria-hidden="true" /> {m.label}</span>
              </div>
              <div className="d-flex flex-wrap gap-1 mt-2" role="group" aria-label={`Set status for ${r.label}`}>
                {(["have", "uploading", "missing", "na"] as ReqStatus[]).map((v) => (
                  <button key={v} type="button" className={`wm-btn wm-btn--sm ${r.status === v ? "wm-btn--primary" : "wm-btn--outline"}`} aria-pressed={r.status === v}
                    disabled={mutation.isPending}
                    onClick={() => mutation.mutate({ jobId: data.row.job.id, reqId: r.id, status: v }, { onSuccess: (res) => toast.push({ variant: "sim", title: `Requirement updated — SIMULATED (${res.ref})`, body: res.note }) })}>
                    {v === "have" ? "In hand" : v === "uploading" ? "Uploading" : v === "missing" ? "Missing" : "N/A"}
                  </button>
                ))}
                {r.status !== "na" ? <button type="button" className="wm-btn wm-btn--accent wm-btn--sm" onClick={() => onUpload(r)}><i className="bi bi-upload" aria-hidden="true" /> Upload</button> : null}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-3"><SimulatedChip>Status changes are saved on this device — Phase 2 syncs to your vault</SimulatedChip></div>
    </Sheet>
  );
}

/* ------------------------- 3 · doc upload modal ---------------------------- */

export function DocUploadModal({ req, jobId, open, onClose }: { req: RequirementLine | null; jobId: string; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const mutation = useRequirementStatus();
  const [fileName, setFileName] = useState<string | null>(null);
  if (!req) return null;
  const close = () => { setFileName(null); onClose(); };
  const submit = () => {
    mutation.mutate({ jobId, reqId: req.id, status: "uploading" }, {
      onSuccess: (r) => { toast.push({ variant: "sim", title: `Uploaded — SIMULATED (${r.ref})`, body: `${fileName ?? "Your file"} queued for ${req.label}. ${r.note}` }); close(); },
    });
  };
  return (
    <Modal open={open} onClose={close} title={`Upload · ${req.label}`} subtitle={`${req.leadTime}${req.costKes ? ` · about ${kes(req.costKes)}` : ""}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={close}>Cancel</button><button type="button" className="wm-btn wm-btn--primary" onClick={submit} disabled={mutation.isPending}>{mutation.isPending ? "Uploading…" : "Mark as uploading"}</button></>}>
      <label className="wm-j3-dropzone" htmlFor={`up-${req.id}`}>
        <input id={`up-${req.id}`} type="file" className="visually-hidden" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)} />
        <i className="bi bi-cloud-arrow-up" aria-hidden="true" />
        <span className="fw-semibold d-block">{fileName ?? "Choose a file (PDF or JPG)"}</span>
        <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>Phase 1 reads nothing — the file stays on your device.</span>
      </label>
      <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Tip: photograph documents flat on a dark surface with all four corners visible.</p>
    </Modal>
  );
}

/* --------------------- 4 · coverage compare (all contracts) ---------------- */

export function CoverageCompareModal({ data, open, onClose, onPick }: { data: JobDetailData | undefined; open: boolean; onClose: () => void; onPick: (c: ContractType) => void }) {
  if (!data) return null;
  return (
    <Modal open={open} onClose={onClose} title="Coverage by contract" subtitle={`${data.row.job.title} · estimated upfront costs`} wide
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href={`/app/contracts?job=${data.row.job.id}`} className="wm-btn wm-btn--primary" onClick={onClose}>Open contracts</Link></>}>
      <div className="table-responsive">
        <table className="table wm-j3-covtable align-middle mb-0">
          <caption className="visually-hidden">Coverage and repayment estimate per contract</caption>
          <thead>
            <tr><th scope="col">Contract</th><th scope="col" className="text-end">WORKMO</th><th scope="col" className="text-end">You pay now</th><th scope="col" className="text-end">≈ Monthly</th><th scope="col">Term</th><th scope="col"><span className="visually-hidden">Choose</span></th></tr>
          </thead>
          <tbody>
            {data.coverage.map((c) => (
              <tr key={c.contract} className={c.eligible ? "" : "wm-j3-covtable__dim"}>
                <td>
                  <ContractChip type={c.contract} label={c.label} />
                  {!c.eligible ? <span className="wm-chip ms-1">Not offered</span> : null}
                </td>
                <td className="text-end wm-money">{kes(c.workmoKes)}</td>
                <td className="text-end wm-money">{c.workerKes ? kes(c.workerKes) : "—"}</td>
                <td className="text-end wm-money">{c.monthlyKes ? kes(c.monthlyKes) : "—"}</td>
                <td className="wm-num">{c.months} mo</td>
                <td className="text-end">
                  {c.eligible ? <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onPick(c.contract)}>Choose</button> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Estimates use sample line-item costs for this destination. Your exact coverage is computed when you apply.</p>
    </Modal>
  );
}

/* -------------------- 5 · coverage detail (per contract) ------------------- */

export function CoverageDetailSheet({ cov, open, onClose }: { cov: CoverageEstimate | null; open: boolean; onClose: () => void }) {
  if (!cov) return null;
  const c = contractByType(cov.contract);
  const lines = c
    ? Object.entries(c.coverage).map(([item, side]) => {
        const cost = cov.totalKes / 9;
        const who = side === "workmo" ? "WORKMO" : side === "worker" ? "You" : side === "sponsor" ? "Sponsor" : side === "split" ? "50/50" : "—";
        return { item, side, cost, who };
      })
    : [];
  return (
    <Sheet open={open} onClose={onClose} title={`${cov.label} · coverage`} subtitle={`Total upfront ${kes(cov.totalKes)}`} width="md"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href={`/app/contracts?contract=${cov.contract}`} className="wm-btn wm-btn--primary" onClick={onClose}>See full terms</Link></>}>
      <div className="wm-j3-covbar mb-3" aria-hidden="true">
        <span className="wm-j3-covbar__w" style={{ width: `${(cov.workmoKes / cov.totalKes) * 100}%` }} />
        <span className="wm-j3-covbar__s" style={{ width: `${(cov.sponsorKes / cov.totalKes) * 100}%` }} />
        <span className="wm-j3-covbar__y" style={{ width: `${(cov.workerKes / cov.totalKes) * 100}%` }} />
      </div>
      <ul className="list-unstyled d-flex flex-column gap-1 mb-3">
        {lines.map((l) => (
          <li key={l.item} className="d-flex justify-content-between gap-2" style={{ fontSize: "var(--fs-sm)" }}>
            <span className="text-capitalize">{l.item.replace(/-/g, " ")}</span>
            <span className={l.who === "You" || l.who === "50/50" ? "wm-chip wm-chip--warn" : l.who === "WORKMO" ? "wm-chip wm-chip--ok" : "wm-chip"}>{l.who}</span>
          </li>
        ))}
      </ul>
      <dl className="wm-j3-dl mb-0">
        <div><dt>WORKMO finances</dt><dd className="wm-num">{kes(cov.workmoKes)}</dd></div>
        {cov.sponsorKes ? <div><dt>Sponsor covers</dt><dd className="wm-num">{kes(cov.sponsorKes)}</dd></div> : null}
        <div><dt>You pay upfront</dt><dd className="wm-num">{kes(cov.workerKes)}</dd></div>
        {cov.ratePct ? <div><dt>Interest</dt><dd className="wm-num">{cov.ratePct}% reducing balance</dd></div> : null}
        <div><dt>Est. monthly</dt><dd className="wm-num">{cov.monthlyKes ? `${kes(cov.monthlyKes)} × ${cov.months}` : "No instalments"}</dd></div>
        <div><dt>Repayment</dt><dd>{c?.repaymentDefault}</dd></div>
      </dl>
    </Sheet>
  );
}

/* ----------------------- 6 · employer panel (drawer) ----------------------- */

export function EmployerSheet({ data, open, onClose, onReviews, onTerms }: { data: JobDetailData | undefined; open: boolean; onClose: () => void; onReviews: () => void; onTerms: () => void }) {
  const [tab, setTab] = useState<"about" | "terms" | "reviews">("about");
  if (!data) return null;
  const e = data.employer;
  return (
    <Sheet open={open} onClose={onClose} title={e.name} subtitle={`${e.city}, ${e.country} · partner since ${e.since}`} width="lg"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href={`/app/employers?employer=${e.id}`} className="wm-btn wm-btn--primary" onClick={onClose}>Full employer page</Link></>}>
      <div className="d-flex flex-wrap gap-1 mb-3">
        <RegionChip region={data.row.job.region} />
        <SectorChip sector={e.sector as never} />
        {e.verified ? <span className="wm-chip wm-chip--ok"><i className="bi bi-patch-check-fill" aria-hidden="true" /> Vetted</span> : null}
        <span className="wm-chip wm-num">Licence {e.licenseNo}</span>
      </div>
      <div className="wm-seg mb-3" role="tablist" aria-label="Employer information">
        {([["about", "About"], ["terms", "Terms of work"], ["reviews", "Worker reviews"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "is-active" : undefined} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {tab === "about" ? (
        <>
          <p className="text-secondary">{e.about}</p>
          <div className="row row-cols-2 g-3">
            <div className="col"><div className="wm-j3-stat"><span className="wm-num">{e.placements.toLocaleString("en-KE")}</span><span>workers placed</span></div></div>
            <div className="col"><div className="wm-j3-stat"><span className="wm-num">{e.rating.toFixed(1)} / 5</span><span>worker rating</span></div></div>
          </div>
        </>
      ) : null}
      {tab === "terms" ? (
        <dl className="wm-j3-dl mb-0">
          {e.terms.map((t) => <div key={t.label}><dt>{t.label}</dt><dd>{t.value}</dd></div>)}
        </dl>
      ) : null}
      {tab === "reviews" ? (
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {e.reviews.map((r) => (
            <li key={r.id} className="wm-j3-review">
              <div className="d-flex align-items-center gap-2">
                <span className="wm-avatar wm-avatar--accent" aria-hidden="true">{r.initials}</span>
                <div className="min-w-0">
                  <div className="fw-semibold" style={{ fontSize: "var(--fs-sm)" }}>{r.role} · {r.county}</div>
                  <div className="text-secondary" style={{ fontSize: "var(--fs-label)" }}>placed {r.placedMonthsAgo} months ago · {r.rating}/5</div>
                </div>
              </div>
              <p className="mb-0 mt-2" style={{ fontSize: "var(--fs-sm)" }}>“{r.quote}”</p>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-3 d-flex flex-wrap gap-2">
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onReviews}>All reviews</button>
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onTerms}>Terms of work</button>
      </div>
    </Sheet>
  );
}

/* --------------------------- 7 · all reviews modal ------------------------- */

export function ReviewsModal({ data, open, onClose }: { data: JobDetailData | undefined; open: boolean; onClose: () => void }) {
  if (!data) return null;
  const avg = (data.employer.reviews.reduce((n, r) => n + r.rating, 0) / Math.max(1, data.employer.reviews.length)).toFixed(1);
  return (
    <Modal open={open} onClose={onClose} title="Worker reviews" subtitle={`${data.employer.name} · average ${avg} / 5 from placed workers`} wide
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href={`/app/employers?employer=${data.employer.id}`} className="wm-btn wm-btn--primary" onClick={onClose}>Employer page</Link></>}>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {data.employer.reviews.map((r) => (
          <li key={r.id} className="wm-j3-review">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="wm-avatar wm-avatar--accent" aria-hidden="true">{r.initials}</span>
              <div className="min-w-0">
                <div className="fw-semibold" style={{ fontSize: "var(--fs-sm)" }}>{r.role} · {r.county}</div>
                <div className="text-secondary" style={{ fontSize: "var(--fs-label)" }}>placed {r.placedMonthsAgo} months ago · verified placement</div>
              </div>
              <span className="wm-stars ms-auto" aria-label={`${r.rating} out of 5`}>
                {Array.from({ length: 5 }).map((_, i) => <i key={i} className={`bi ${i < r.rating ? "bi-star-fill" : "bi-star"}`} aria-hidden="true" />)}
              </span>
            </div>
            <p className="mb-0 mt-2" style={{ fontSize: "var(--fs-sm)" }}>“{r.quote}”</p>
          </li>
        ))}
      </ul>
      <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Reviews come from workers WORKMO placed. Names are shortened to protect privacy.</p>
    </Modal>
  );
}

/* --------------------------- 8 · terms of work ----------------------------- */

export function TermsModal({ data, open, onClose }: { data: JobDetailData | undefined; open: boolean; onClose: () => void }) {
  if (!data) return null;
  return (
    <Modal open={open} onClose={onClose} title="Terms of work" subtitle={`${data.employer.name} · ${data.row.job.title}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/employers" className="wm-btn wm-btn--primary" onClick={onClose}>All employers</Link></>}>
      <dl className="wm-j3-dl mb-3">
        {data.employer.terms.map((t) => <div key={t.label}><dt>{t.label}</dt><dd>{t.value}</dd></div>)}
      </dl>
      <div className="wm-j3-note">
        <i className="bi bi-shield-check me-2" aria-hidden="true" />
        Your passport stays with you. WORKMO contracts forbid employers from holding worker passports, and an SOS incident is opened the same day if it happens.
      </div>
    </Modal>
  );
}

/* ------------------------- 9 · similar job preview ------------------------- */

export function SimilarJobSheet({ row, open, onClose, onOpenFull }: { row: AppJobRow | null; open: boolean; onClose: () => void; onOpenFull: (id: string) => void }) {
  if (!row) return null;
  return (
    <Sheet open={open} onClose={onClose} title={row.job.title} subtitle={`${row.employerName} · ${row.job.city}, ${row.job.country}`} width="sm"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><button type="button" className="wm-btn wm-btn--primary" onClick={() => onOpenFull(row.job.id)}>Open full page</button></>}>
      <div className="d-flex flex-wrap gap-1 mb-2">
        <RegionChip region={row.job.region} />
        <SectorChip sector={row.job.sector} />
        <span className="wm-chip wm-num">{row.match.score}% match</span>
      </div>
      <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{row.job.blurb}</p>
      <dl className="wm-j3-dl mb-0">
        <div><dt>Salary</dt><dd className="wm-num">{kes(row.job.salaryKes)}</dd></div>
        <div><dt>Vacancies</dt><dd className="wm-num">{row.job.vacancies}</dd></div>
        <div><dt>Closes</dt><dd className="wm-num">{fmtDate(row.job.closingDate)}</dd></div>
        <div><dt>Contracts</dt><dd>{row.job.contractEligible.map((c) => contractByType(c)?.label).filter(Boolean).join(", ")}</dd></div>
      </dl>
    </Sheet>
  );
}

/* ------------------------ 10 · ask a question ------------------------------ */

const askSchema = z.object({
  name: z.string().min(3, "Enter your name"),
  phone: z.string().regex(/^(\+254|0)(7\d|1\d)\d{7}$/, "Enter a valid Kenyan number"),
  topic: z.string().min(1, "Choose a topic"),
  question: z.string().min(20, "Ask at least 20 characters so support can help first time"),
});
type AskValues = z.infer<typeof askSchema>;
const ASK_TOPICS = ["Salary or deductions", "Accommodation", "Contract length", "Requirements for this job", "Repatriation", "Other"];

export function AskQuestionModal({ data, open, onClose }: { data: JobDetailData | undefined; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const ask = useAskAboutJob();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<AskValues>({ resolver: zodResolver(askSchema), defaultValues: { name: "Oscar Kipkania", phone: "+254722118402", topic: "", question: "" } });
  if (!data) return null;
  const close = () => { reset(); onClose(); };
  const onSubmit = handleSubmit((v) => ask.mutate({ jobId: data.row.job.id, question: `${v.topic}: ${v.question}` }, {
    onSuccess: (r) => {
      toast.push({ variant: "sim", title: `Question queued — SIMULATED (${r.ref})`, body: r.note });
      close();
    },
  }));
  return (
    <Modal open={open} onClose={close} title="Ask about this job" subtitle={`${data.row.job.title} · a WORKMO adviser replies in Messages`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={close}>Cancel</button><button type="submit" form="ask-form" className="wm-btn wm-btn--primary" disabled={ask.isPending}>{ask.isPending ? "Sending…" : "Send question"}</button></>}>
      <form id="ask-form" onSubmit={onSubmit} noValidate className="d-flex flex-column gap-3">
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label htmlFor="ask-name" className="form-label fw-semibold">Your name</label>
            <input id="ask-name" className={`form-control${errors.name ? " is-invalid" : ""}`} {...register("name")} />
            {errors.name ? <div className="invalid-feedback">{errors.name.message}</div> : null}
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="ask-phone" className="form-label fw-semibold">Phone</label>
            <input id="ask-phone" className={`form-control wm-num${errors.phone ? " is-invalid" : ""}`} {...register("phone")} />
            {errors.phone ? <div className="invalid-feedback">{errors.phone.message}</div> : null}
          </div>
        </div>
        <div>
          <label htmlFor="ask-topic" className="form-label fw-semibold">What is it about?</label>
          <select id="ask-topic" className={`form-select${errors.topic ? " is-invalid" : ""}`} {...register("topic")}>
            <option value="">Choose a topic…</option>
            {ASK_TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          {errors.topic ? <div className="invalid-feedback">{errors.topic.message}</div> : null}
        </div>
        <div>
          <label htmlFor="ask-q" className="form-label fw-semibold">Your question</label>
          <textarea id="ask-q" rows={4} className={`form-control${errors.question ? " is-invalid" : ""}`} placeholder={`e.g. Is accommodation really included for ${data.row.job.title}?`} {...register("question")} />
          {errors.question ? <div className="invalid-feedback">{errors.question.message}</div> : null}
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <SimulatedChip />
          <Link href="/app/communications" className="fw-semibold" style={{ fontSize: "var(--fs-sm)", color: "var(--brand-primary)" }}>Open Messages <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        </div>
      </form>
    </Modal>
  );
}

/* --------------------- 11 · description detail modals ---------------------- */

export function DutiesModal({ data, open, onClose }: { data: JobDetailData | undefined; open: boolean; onClose: () => void }) {
  if (!data) return null;
  return (
    <Modal open={open} onClose={onClose} title="What you'll do" subtitle={data.row.job.title}
      footer={<button type="button" className="wm-btn wm-btn--primary" onClick={onClose}>Close</button>}>
      <ul className="wm-checklist">{data.description.duties.map((d) => <li key={d}><i className="bi bi-check2" aria-hidden="true" />{d}</li>)}</ul>
    </Modal>
  );
}

export function ConditionsModal({ data, open, onClose }: { data: JobDetailData | undefined; open: boolean; onClose: () => void }) {
  if (!data) return null;
  const d = data.description;
  return (
    <Modal open={open} onClose={onClose} title="Hours, leave & contract" subtitle={data.row.job.title}
      footer={<button type="button" className="wm-btn wm-btn--primary" onClick={onClose}>Close</button>}>
      <dl className="wm-j3-dl mb-0">
        <div><dt>Hours</dt><dd>{d.hours}</dd></div>
        <div><dt>Contract</dt><dd>{d.contractLength}</dd></div>
        <div><dt>Probation</dt><dd>{d.probation}</dd></div>
        <div><dt>Leave</dt><dd>{d.leave}</dd></div>
        <div><dt>Overtime</dt><dd>{d.overtime}</dd></div>
      </dl>
    </Modal>
  );
}

export function BenefitsModal({ data, open, onClose }: { data: JobDetailData | undefined; open: boolean; onClose: () => void }) {
  if (!data) return null;
  const d = data.description;
  return (
    <Modal open={open} onClose={onClose} title="Benefits & accommodation" subtitle={data.row.job.title}
      footer={<button type="button" className="wm-btn wm-btn--primary" onClick={onClose}>Close</button>}>
      <ul className="wm-checklist mb-3">{d.benefits.map((b) => <li key={b}><i className="bi bi-gift" aria-hidden="true" />{b}</li>)}</ul>
      <div className="wm-j3-note"><i className="bi bi-house-heart me-2" aria-hidden="true" />{d.accommodation.detail}</div>
    </Modal>
  );
}

export function RepatriationModal({ data, open, onClose }: { data: JobDetailData | undefined; open: boolean; onClose: () => void }) {
  if (!data) return null;
  return (
    <Modal open={open} onClose={onClose} title="Repatriation terms" subtitle={data.row.job.title}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/sos" className="wm-btn wm-btn--sos" onClick={onClose}>SOS & emergency</Link></>}>
      <p className="mb-3">{data.description.repatriation}.</p>
      <ul className="wm-checklist mb-0">
        <li><i className="bi bi-check2" aria-hidden="true" />WORKMO books the flight, escort and exit paperwork</li>
        <li><i className="bi bi-check2" aria-hidden="true" />Costs come from the SOS fund, never billed to you upfront</li>
        <li><i className="bi bi-check2" aria-hidden="true" />The 24/7 line is 0700 112 911 — answered by a named agent</li>
      </ul>
    </Modal>
  );
}

/* --------------------- 12 · withdraw / unsave confirms --------------------- */

export function UnsaveDialogJ3({ data, open, onClose, actions }: { data: JobDetailData | undefined; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  if (!data) return null;
  return (
    <ConfirmDialog open={open} onClose={onClose} title="Remove from JobBag?" body={`“${data.row.job.title}” is removed from your saved jobs, and any contract you picked for it is cleared.`} confirmLabel="Remove" tone="danger" icon="bi-bookmark-dash"
      pending={actions.unsave.isPending}
      onConfirm={() => actions.unsave.mutate(data.row.job.id, { onSuccess: (r) => { toast.push({ variant: "ok", title: "Removed from JobBag", body: r.note }); onClose(); } })} />
  );
}

export function WithdrawDialogJ3({ data, open, onClose, actions }: { data: JobDetailData | undefined; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  if (!data) return null;
  return (
    <ConfirmDialog open={open} onClose={onClose} title="Withdraw this application?" body={`Your application for “${data.row.job.title}” will be withdrawn. Your recruiter is told why so they can help.`} confirmLabel="Withdraw application" tone="danger" icon="bi-x-octagon"
      reason={{ label: "Why are you withdrawing? (required)", placeholder: "e.g. I accepted a local job", required: true, min: 10 }}
      pending={actions.withdraw.isPending}
      onConfirm={() => actions.withdraw.mutate({ jobId: data.row.job.id, jobTitle: data.row.job.title }, { onSuccess: (r) => { toast.push({ variant: "ok", title: "Application withdrawn", body: r.note }); onClose(); } })} />
  );
}

/* helper so the page can import one status map */
export { STATUS_META };
