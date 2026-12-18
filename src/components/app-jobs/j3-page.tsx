"use client";

/* J-3 Job detail & apply — 8 sections with an os-draw requirements ring and
   the 5-step apply wizard. Reuses J-2's report/share/alert/match/salary overlays. */

import { useMemo, useState } from "react";
import Link from "@/components/ui/wm-link";
import type { ContractType } from "@/types";
import type { AppJobRow, CoverageEstimate, ReqStatus, RequirementLine } from "@/types/app";
import { CountUp } from "@/components/ui/count-up";
import { RegionChip, SectorChip, ContractChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useJobActions, useJobDetail } from "@/services/hooks";
import { contractByType } from "@/data/contracts";
import { fmtDate, kes, relativeTime } from "@/data/format";
import {
  AskQuestionModal, ApplyWizardJ3, BenefitsModal, ConditionsModal, CoverageCompareModal, CoverageDetailSheet,
  DocUploadModal, DutiesModal, EmployerSheet, RepatriationModal, RequirementsSheet, ReviewsModal,
  SimilarJobSheet, STATUS_META, TermsModal, UnsaveDialogJ3, WithdrawDialogJ3,
} from "@/components/app-jobs/j3-overlays";
import { AlertWizard, MatchModal, ReportModal, SalaryModal, ShareModal } from "@/components/app-jobs/overlays";

type SheetKind = "requirements" | "coverage-detail" | "employer" | "similar" | null;
type ModalKind =
  | "apply" | "coverage" | "reviews" | "terms" | "ask" | "duties" | "conditions" | "benefits"
  | "repatriation" | "upload" | "unsave" | "withdraw" | "report" | "share" | "alert" | "match" | "salary" | null;

const REQ_GROUPS: { id: string; label: string }[] = [
  { id: "identity", label: "Identity" }, { id: "medical", label: "Medical" }, { id: "visa", label: "Visa & permit" },
  { id: "employer", label: "Employer" }, { id: "travel", label: "Travel" }, { id: "training", label: "Training" }, { id: "legal", label: "Legal" },
];

export function JobDetailPage({ jobId }: { jobId: string }) {
  const toast = useToast();
  const actions = useJobActions();
  const q = useJobDetail(jobId);
  const data = q.data;

  const [sheet, setSheet] = useState<SheetKind>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [uploadReq, setUploadReq] = useState<RequirementLine | null>(null);
  const [covDetail, setCovDetail] = useState<CoverageEstimate | null>(null);
  const [similarRow, setSimilarRow] = useState<AppJobRow | null>(null);
  const [reqFilter, setReqFilter] = useState<string>("all");

  const ready = useMemo(() => (data?.requirements ?? []).filter((r) => r.status === "have" || r.status === "na").length, [data]);
  const total = data?.requirements.length ?? 0;
  const pct = total ? Math.round((ready / total) * 100) : 0;
  const shown = (data?.requirements ?? []).filter((r) => reqFilter === "all" || r.group === reqFilter);

  if (q.isFetched && !data) {
    return (
      <div className="wm-card wm-j3-missing text-center">
        <span className="wm-avatar wm-avatar--primary mx-auto mb-3 d-flex" style={{ width: 56, height: 56, fontSize: "1.4rem" }} aria-hidden="true"><i className="bi bi-question-circle" /></span>
        <h1 className="h4 mb-2">We couldn&apos;t find that job</h1>
        <p className="text-secondary mb-4">It may have closed or the link is wrong. The board has every open role.</p>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          <Link href="/app/jobs" className="wm-btn wm-btn--primary"><i className="bi bi-briefcase" aria-hidden="true" /> Browse all jobs</Link>
          <Link href="/app" className="wm-btn wm-btn--outline">Command center</Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="wm-j3" aria-busy="true" aria-label="Loading job">
        <div className="wm-skeleton mb-3" style={{ height: 150 }} />
        <div className="row g-3"><div className="col-12 col-lg-8"><div className="wm-skeleton" style={{ height: 420 }} /></div><div className="col-12 col-lg-4"><div className="wm-skeleton" style={{ height: 420 }} /></div></div>
      </div>
    );
  }

  const { row, description, employer, coverage, similar } = data;
  const { job } = row;
  const scoreTone = row.match.score >= 80 ? "wm-chip--ok" : row.match.score >= 60 ? "wm-chip--info" : "wm-chip--warn";
  const missingCount = data.requirements.filter((r) => r.status === "missing").length;

  const onSave = () => {
    if (row.saved) { setModal("unsave"); return; }
    actions.save.mutate(job.id, { onSuccess: (r) => toast.push({ variant: "sim", title: `Saved to JobBag — SIMULATED (${r.ref})`, body: r.note }) });
  };
  const onApply = () => {
    if (row.appliedState) { setModal("withdraw"); return; }
    setModal("apply");
  };

  return (
    <div className="wm-j3">
      {/* S1 — job header */}
      <section className="wm-j3-head" aria-labelledby="j3-title">
        <div className="d-flex flex-wrap gap-1 mb-2">
          <RegionChip region={job.region} />
          <SectorChip sector={job.sector} />
          <span className="wm-chip wm-num">{job.id}</span>
          {row.newToday ? <span className="wm-chip wm-chip--ok"><i className="bi bi-lightning-charge-fill" aria-hidden="true" /> New today</span> : null}
          {row.appliedState ? <span className="wm-chip wm-chip--app-applied">Applied · {row.appliedState}</span> : null}
        </div>
        <h1 id="j3-title" className="wm-j3-head__title">{job.title}</h1>
        <div className="text-secondary mb-3">
          <button type="button" className="wm-linkbtn fw-semibold" onClick={() => setSheet("employer")}>{employer.name}</button>
          {employer.verified ? <i className="bi bi-patch-check-fill ms-1 text-success" aria-label="Verified employer" /> : null}
          <span className="mx-1">·</span>{job.city}, {job.country}
        </div>
        <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
          <div>
            <span className="wm-money fw-bold" style={{ fontSize: "var(--fs-kpi-sm)", color: "var(--brand-primary)" }}>{kes(job.salaryKes)}</span>
            <span className="text-secondary wm-num ms-2" style={{ fontSize: "var(--fs-sm)" }}>{job.salaryNative}</span>
          </div>
          <span className={`wm-chip ${scoreTone}`}><i className="bi bi-bullseye" aria-hidden="true" /> <CountUp value={row.match.score} suffix="% match" /></span>
          <span className="wm-chip"><i className="bi bi-calendar-event" aria-hidden="true" /> Closes {fmtDate(job.closingDate)} <span suppressHydrationWarning>· {relativeTime(job.closingDate)}</span></span>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="wm-btn wm-btn--accent wm-btn--lg" onClick={onApply}>
            {row.appliedState ? "Withdraw application" : "Apply now"} <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
          <button type="button" className={`wm-btn wm-btn--outline wm-btn--lg${row.saved ? " is-saved" : ""}`} onClick={onSave}>
            <i className={`bi ${row.saved ? "bi-bookmark-fill" : "bi-bookmark"}`} aria-hidden="true" /> {row.saved ? "Saved" : "Save job"}
          </button>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--lg" onClick={() => setModal("alert")}><i className="bi bi-bell" aria-hidden="true" /> Alert me</button>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--lg" onClick={() => setModal("share")}><i className="bi bi-share" aria-hidden="true" /> Share</button>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--lg" onClick={() => setModal("report")}><i className="bi bi-flag" aria-hidden="true" /> Report</button>
        </div>
      </section>

      <div className="wm-j3-grid">
        <div className="wm-j3-main">
          {/* S2 — description */}
          <section className="wm-j3-panel" aria-labelledby="j3-desc-h">
            <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-2">
              <h2 id="j3-desc-h" className="h5 mb-0">About the job</h2>
              <div className="d-flex gap-2">
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setModal("duties")}>Duties</button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setModal("conditions")}>Hours & leave</button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setModal("benefits")}>Benefits</button>
              </div>
            </div>
            <p className="text-secondary mb-3">{job.blurb}</p>
            <ul className="wm-j3-facts list-unstyled mb-0">
              <li><i className="bi bi-clock" aria-hidden="true" /><span><strong>Hours</strong> {description.hours}</span></li>
              <li><i className="bi bi-calendar-range" aria-hidden="true" /><span><strong>Contract</strong> {description.contractLength}</span></li>
              <li><i className="bi bi-house-heart" aria-hidden="true" /><span><strong>Accommodation</strong> {description.accommodation.detail}</span></li>
              <li><i className="bi bi-umbrella" aria-hidden="true" /><span><strong>Leave</strong> {description.leave}</span></li>
              <li><i className="bi bi-people" aria-hidden="true" /><span><strong>Vacancies</strong> <span className="wm-num">{job.vacancies}</span></span></li>
              <li>
                <i className="bi bi-airplane" aria-hidden="true" />
                <span><strong>Repatriation</strong> <button type="button" className="wm-linkbtn" onClick={() => setModal("repatriation")}>Read the terms</button></span>
              </li>
            </ul>
          </section>

          {/* S3 — requirements checklist */}
          <section className="wm-j3-panel" aria-labelledby="j3-req-h">
            <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
              <div>
                <span className="wm-label">Requirements checklist</span>
                <h2 id="j3-req-h" className="h5 mb-0 mt-1">{ready} of {total} ready</h2>
              </div>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSheet("requirements")}>
                <i className="bi bi-list-check" aria-hidden="true" /> Manage all
              </button>
            </div>
            <div className="wm-j3-ringrow">
              <svg className="wm-j3-ring" width="92" height="92" viewBox="0 0 92 92" role="img" aria-label={`${pct}% of requirements ready`}>
                <circle cx="46" cy="46" r="38" className="wm-j3-ring__track" />
                <circle cx="46" cy="46" r="38" className="wm-j3-ring__bar" strokeDasharray={`${(pct / 100) * 2 * Math.PI * 38} ${2 * Math.PI * 38}`} transform="rotate(-90 46 46)" />
                <text x="46" y="51" textAnchor="middle" className="wm-j3-ring__num">{pct}%</text>
              </svg>
              <div className="min-w-0">
                <div className="d-flex flex-wrap gap-1 mb-2">
                  {(["have", "uploading", "missing", "na"] as ReqStatus[]).map((s) => {
                    const n = data.requirements.filter((r) => r.status === s).length;
                    if (!n) return null;
                    return <span key={s} className={`wm-chip ${STATUS_META[s].chip}`}><i className={`bi ${STATUS_META[s].icon}`} aria-hidden="true" /> {n} {STATUS_META[s].label.toLowerCase()}</span>;
                  })}
                </div>
                <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>
                  {missingCount
                    ? `${missingCount} item${missingCount === 1 ? "" : "s"} still missing. You can apply now — missing items get due dates in Documents.`
                    : "Everything this job needs is in hand."}
                </p>
              </div>
            </div>
            <div className="wm-filter mb-2" role="group" aria-label="Filter requirements by group">
              <button type="button" className={`wm-filter__btn${reqFilter === "all" ? " is-active" : ""}`} aria-pressed={reqFilter === "all"} onClick={() => setReqFilter("all")}>All<span className="wm-filter__count wm-num">{total}</span></button>
              {REQ_GROUPS.map((g) => {
                const n = data.requirements.filter((r) => r.group === g.id).length;
                if (!n) return null;
                return <button key={g.id} type="button" className={`wm-filter__btn${reqFilter === g.id ? " is-active" : ""}`} aria-pressed={reqFilter === g.id} onClick={() => setReqFilter(g.id)}>{g.label}<span className="wm-filter__count wm-num">{n}</span></button>;
              })}
            </div>
            <ul className="wm-j3-reqlist list-unstyled mb-0">
              {shown.map((r) => {
                const m = STATUS_META[r.status];
                return (
                  <li key={r.id} className="wm-j3-reqlist__item">
                    <span className={`wm-j3-reqlist__dot is-${r.status}`} aria-hidden="true" />
                    <span className="flex-grow-1 min-w-0">
                      <span className="fw-semibold d-block">{r.label}</span>
                      <span className="text-secondary d-block" style={{ fontSize: "var(--fs-label)" }}>
                        {r.regionNote ? `${r.regionNote} · ` : ""}{r.leadTime}{r.costKes ? ` · ≈${kes(r.costKes)}` : ""}
                      </span>
                    </span>
                    <span className={`wm-chip ${m.chip} flex-shrink-0`}>{m.label}</span>
                    {r.status !== "na" ? (
                      <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm flex-shrink-0" onClick={() => { setUploadReq(r); setModal("upload"); }} aria-label={`Upload ${r.label}`}>
                        <i className="bi bi-upload" aria-hidden="true" />
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* S5 — contract eligibility */}
          <section className="wm-j3-panel" aria-labelledby="j3-cov-h">
            <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
              <div>
                <span className="wm-label">Contract eligibility</span>
                <h2 id="j3-cov-h" className="h5 mb-0 mt-1">What WORKMO would cover</h2>
              </div>
              <div className="d-flex gap-2">
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setModal("coverage")}>Compare all</button>
                <Link href={`/app/contracts?job=${job.id}`} className="wm-btn wm-btn--ghost wm-btn--sm">Open contracts <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
              </div>
            </div>
            <div className="row row-cols-1 row-cols-md-2 g-2">
              {coverage.filter((c) => c.eligible).map((c) => (
                <div className="col" key={c.contract}>
                  <button type="button" className="wm-j3-covcard" onClick={() => { setCovDetail(c); setSheet("coverage-detail"); }}>
                    <span className="d-flex justify-content-between gap-2 mb-1">
                      <ContractChip type={c.contract} label={c.label} />
                      {row.contract === c.contract ? <span className="wm-chip wm-chip--ok">Chosen</span> : null}
                    </span>
                    <span className="wm-j3-covbar d-block mb-2" aria-hidden="true">
                      <span className="wm-j3-covbar__w" style={{ width: `${(c.workmoKes / c.totalKes) * 100}%` }} />
                      <span className="wm-j3-covbar__s" style={{ width: `${(c.sponsorKes / c.totalKes) * 100}%` }} />
                      <span className="wm-j3-covbar__y" style={{ width: `${(c.workerKes / c.totalKes) * 100}%` }} />
                    </span>
                    <span className="d-flex justify-content-between" style={{ fontSize: "var(--fs-sm)" }}>
                      <span>WORKMO <strong className="wm-num">{kes(c.workmoKes)}</strong></span>
                      <span>You <strong className="wm-num">{c.workerKes ? kes(c.workerKes) : "—"}</strong></span>
                    </span>
                    <span className="text-secondary d-block mt-1" style={{ fontSize: "var(--fs-label)" }}>
                      {c.monthlyKes ? `≈ ${kes(c.monthlyKes)}/month over ${c.months} months` : c.feesKes ? `${kes(c.feesKes)} one-off fee` : "No instalments"}
                    </span>
                  </button>
                </div>
              ))}
            </div>
            {coverage.some((c) => !c.eligible) ? (
              <p className="text-secondary mt-2 mb-0" style={{ fontSize: "var(--fs-sm)" }}>
                Not offered for this job: {coverage.filter((c) => !c.eligible).map((c) => c.label).join(", ")}.
              </p>
            ) : null}
          </section>

          {/* S8 — ask a question */}
          <section className="wm-j3-panel" aria-labelledby="j3-ask-h">
            <div className="wm-j3-ask">
              <div className="min-w-0">
                <span className="wm-label">Ask a question</span>
                <h2 id="j3-ask-h" className="h6 mb-1 mt-1">Not sure about something on this job?</h2>
                <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>A WORKMO adviser who has placed workers here answers in Messages — usually within a business day.</p>
              </div>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="wm-btn wm-btn--primary" onClick={() => setModal("ask")}><i className="bi bi-chat-dots" aria-hidden="true" /> Ask about this job</button>
                <Link href="/app/communications" className="wm-btn wm-btn--outline">Messages</Link>
              </div>
            </div>
          </section>
        </div>

        {/* right column: employer + sidebar actions */}
        <aside className="wm-j3-aside">
          {/* S4 — employer panel */}
          <section className="wm-card wm-j3-emp" aria-labelledby="j3-emp-h">
            <div className="d-flex align-items-start gap-3 mb-2">
              <span className="wm-avatar wm-avatar--primary" style={{ width: 46, height: 46 }} aria-hidden="true">{employer.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
              <div className="min-w-0">
                <h2 id="j3-emp-h" className="h6 mb-0">{employer.name}</h2>
                <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{employer.city}, {employer.country}</div>
              </div>
            </div>
            <div className="d-flex flex-wrap gap-1 mb-2">
              {employer.verified ? <span className="wm-chip wm-chip--ok"><i className="bi bi-patch-check-fill" aria-hidden="true" /> Vetted</span> : null}
              <span className="wm-chip wm-num">{employer.placements.toLocaleString("en-KE")} placed</span>
              <span className="wm-chip wm-num">{employer.rating.toFixed(1)} / 5</span>
            </div>
            <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{employer.about}</p>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSheet("employer")}>Employer profile</button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setModal("terms")}>Terms of work</button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setModal("reviews")}>Reviews</button>
            </div>
          </section>

          {/* sticky apply card */}
          <section className="wm-card wm-j3-apply" aria-labelledby="j3-apply-h">
            <span className="wm-label">Your match</span>
            <div className="d-flex align-items-center gap-2 mb-2">
              <span className="wm-num" style={{ fontFamily: "var(--font-display)", fontSize: "var(--fs-kpi)", fontWeight: 800, color: "var(--brand-primary)" }}>{row.match.score}%</span>
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setModal("match")}>Why?</button>
            </div>
            <h2 id="j3-apply-h" className="h6 mb-2">{row.appliedState ? `Application ${row.appliedState}` : "Ready to apply?"}</h2>
            <button type="button" className="wm-btn wm-btn--accent w-100 mb-2" onClick={onApply}>
              {row.appliedState ? "Withdraw application" : "Apply now"} <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
            <button type="button" className="wm-btn wm-btn--outline w-100 mb-2" onClick={() => setModal("apply")}>Open apply wizard</button>
            <button type="button" className="wm-btn wm-btn--ghost w-100" onClick={() => setModal("salary")}>Salary in context</button>
          </section>
        </aside>
      </div>

      {/* S7 — similar jobs */}
      <section className="wm-j3-panel" aria-labelledby="j3-sim-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div>
            <span className="wm-label">Similar jobs</span>
            <h2 id="j3-sim-h" className="h5 mb-0 mt-1">You may also match these</h2>
          </div>
          <Link href="/app/jobs" className="wm-btn wm-btn--ghost wm-btn--sm">All jobs <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        </div>
        <div className="row row-cols-1 row-cols-md-3 g-3">
          {similar.map((s) => (
            <div className="col" key={s.job.id}>
              <article className="wm-card wm-j3-simcard wm-hover-lift h-100 d-flex flex-column">
                <div className="d-flex justify-content-between gap-2 mb-1">
                  <div className="d-flex flex-wrap gap-1"><RegionChip region={s.job.region} /><SectorChip sector={s.job.sector} /></div>
                  <span className="wm-chip wm-num">{s.match.score}%</span>
                </div>
                <h3 className="h6 mb-1">{s.job.title}</h3>
                <div className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{s.employerName} · {s.job.city}, {s.job.country}</div>
                <div className="wm-money fw-bold mb-3" style={{ color: "var(--brand-primary)" }}>{kes(s.job.salaryKes)}</div>
                <div className="d-flex gap-2 mt-auto">
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm flex-fill" onClick={() => { setSimilarRow(s); setSheet("similar"); }}>Preview</button>
                  <Link href={`/app/jobs/${s.job.id}`} className="wm-btn wm-btn--primary wm-btn--sm flex-fill">Full page</Link>
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------ overlays ------------------------------ */}
      <ApplyWizardJ3 data={data} open={modal === "apply"} onClose={() => setModal(null)} actions={actions} />
      <RequirementsSheet data={data} open={sheet === "requirements"} onClose={() => setSheet(null)} onUpload={(r) => { setUploadReq(r); setModal("upload"); }} />
      <DocUploadModal req={uploadReq} jobId={job.id} open={modal === "upload"} onClose={() => setModal(null)} />
      <CoverageCompareModal data={data} open={modal === "coverage"} onClose={() => setModal(null)} onPick={(c: ContractType) => { setModal(null); setCovDetail(coverage.find((x) => x.contract === c) ?? null); setSheet("coverage-detail"); }} />
      <CoverageDetailSheet cov={covDetail} open={sheet === "coverage-detail"} onClose={() => setSheet(null)} />
      <EmployerSheet data={data} open={sheet === "employer"} onClose={() => setSheet(null)} onReviews={() => { setSheet(null); setModal("reviews"); }} onTerms={() => { setSheet(null); setModal("terms"); }} />
      <ReviewsModal data={data} open={modal === "reviews"} onClose={() => setModal(null)} />
      <TermsModal data={data} open={modal === "terms"} onClose={() => setModal(null)} />
      <SimilarJobSheet row={similarRow} open={sheet === "similar"} onClose={() => setSheet(null)} onOpenFull={(id) => { setSheet(null); window.location.assign(`/app/jobs/${id}`); }} />
      <AskQuestionModal data={data} open={modal === "ask"} onClose={() => setModal(null)} />
      <DutiesModal data={data} open={modal === "duties"} onClose={() => setModal(null)} />
      <ConditionsModal data={data} open={modal === "conditions"} onClose={() => setModal(null)} />
      <BenefitsModal data={data} open={modal === "benefits"} onClose={() => setModal(null)} />
      <RepatriationModal data={data} open={modal === "repatriation"} onClose={() => setModal(null)} />
      <UnsaveDialogJ3 data={data} open={modal === "unsave"} onClose={() => setModal(null)} actions={actions} />
      <WithdrawDialogJ3 data={data} open={modal === "withdraw"} onClose={() => setModal(null)} actions={actions} />
      <ReportModal row={row} open={modal === "report"} onClose={() => setModal(null)} actions={actions} />
      <ShareModal row={row} open={modal === "share"} onClose={() => setModal(null)} />
      <AlertWizard row={row} open={modal === "alert"} onClose={() => setModal(null)} actions={actions} />
      <MatchModal row={row} open={modal === "match"} onClose={() => setModal(null)} />
      <SalaryModal row={row} open={modal === "salary"} onClose={() => setModal(null)} />
    </div>
  );
}

/* keep the tree-shaker honest about this helper used by the coverage bar legend */
export const J3_CONTRACT_LABEL = (t: ContractType) => contractByType(t)?.label ?? t;
