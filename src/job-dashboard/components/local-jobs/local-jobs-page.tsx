"use client";

import Link from "@/compat/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { ApplyWizard, JobDetailModal, JobPreviewModal, LoanScheduleModal, VerificationModal } from "@/job-dashboard/components/local-jobs/local-jobs-overlays";
import {
  AskWorkmoModal,
  CoveragePreviewModal,
  EarlyExitModal,
  EmployerConfirmModal,
  EvidenceModal,
  ExtendModal,
  FilterModal,
  LocalAgreementModal,
  PayInstalmentModal,
  RepaymentOptionsModal,
  SaveSearchModal,
  ShareModal,
  SortModal,
  TermsModal,
} from "@/job-dashboard/components/local-jobs/local-jobs-actions";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  coverLines,
  localFaq,
  LOCAL_REPAY_MONTHS,
  type LocalApplication,
  type LocalJob,
  type LocalLoan,
} from "@/job-dashboard/data/local-jobs";

const statusTone = (status: LocalApplication["status"]) =>
  status === "approved" || status === "disbursed"
    ? "--app-approved"
    : status === "rejected"
      ? "--app-rejected"
      : status === "verifying"
        ? "--app-verifying"
        : "--app-submitted";

const loanTone = (status: LocalLoan["status"]) =>
  status === "active"
    ? "--contract-local-first"
    : status === "completed"
      ? "--app-completed"
      : status === "settled-early"
        ? "--app-approved"
        : "--app-frozen";

function Ring({ value, label }: { value: number; label: string }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - value / 100);
  return (
    <div className="d-flex flex-column align-items-center gap-1">
      <svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label={`${label}: ${value}%`}>
        <circle cx="44" cy="44" r={radius} fill="none" stroke="var(--surface-3)" strokeWidth="9" />
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke="var(--contract-local-first)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 44 44)"
          style={{ transition: "stroke-dashoffset 600ms var(--ease-out)" }}
        />
        <text x="44" y="49" textAnchor="middle" style={{ fontFamily: "var(--font-numeric)", fontSize: "17px", fontWeight: 700, fill: "var(--text-primary)" }}>
          {value}%
        </text>
      </svg>
      <span className="wm-label">{label}</span>
    </div>
  );
}

function OsDrawStrip() {
  const ref = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setDrawn(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const nodes = [
    { label: "Month 1", sub: "Covered by WORKMO", tone: "var(--brand-accent)" },
    { label: "Month 2", sub: "Instalment 1", tone: "var(--contract-local-first)" },
    { label: "Month 3", sub: "Instalment 2", tone: "var(--contract-local-first)" },
    { label: "Month 4", sub: "Instalment 3 · clear", tone: "var(--brand-secondary)" },
  ];

  return (
    <div ref={ref} className="wm-os-strip">
      <svg viewBox="0 0 600 92" className="w-100" role="img" aria-label="Month 1 covered, then three monthly repayments">
        <path
          d="M60 46 H540"
          fill="none"
          stroke="var(--surface-3)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M60 46 H540"
          fill="none"
          stroke="var(--contract-local-first)"
          strokeWidth="6"
          strokeLinecap="round"
          className={drawn ? "wm-os-draw" : undefined}
          style={{ strokeDasharray: 480, strokeDashoffset: drawn ? 0 : 480 }}
        />
        {nodes.map((node, index) => {
          const x = 60 + index * 160;
          return (
            <g key={node.label} className={drawn ? "wm-os-node" : undefined} style={{ animationDelay: `${index * 140}ms` }}>
              <circle cx={x} cy="46" r="11" fill={node.tone} />
              <text x={x} y="22" textAnchor="middle" style={{ fontFamily: "var(--font-display)", fontSize: "13px", fontWeight: 600, fill: "var(--text-primary)" }}>
                {node.label}
              </text>
              <text x={x} y="74" textAnchor="middle" style={{ fontFamily: "var(--font-inter)", fontSize: "11px", fill: "var(--text-secondary)" }}>
                {node.sub}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function LocalJobsPage({
  initialJobs,
  jobsSource,
  syncedAt,
  initialApplications,
  initialLoans,
}: {
  initialJobs: LocalJob[];
  jobsSource: "database" | "mock";
  syncedAt: string;
  initialApplications: LocalApplication[];
  initialLoans: LocalLoan[];
}) {
  const toast = useToast();
  const [jobs] = useState<LocalJob[]>(initialJobs);
  const [applications, setApplications] = useState<LocalApplication[]>(initialApplications);
  const [loans, setLoans] = useState<LocalLoan[]>(initialLoans);

  const [query, setQuery] = useState("");
  const [county, setCounty] = useState("All counties");
  const [sector, setSector] = useState("All sectors");
  const [coverOnly, setCoverOnly] = useState(false);
  const [sort, setSort] = useState("newest");
  const [perPage, setPerPage] = useState(9);

  const [previewJob, setPreviewJob] = useState<LocalJob | null>(null);
  const [detailJob, setDetailJob] = useState<LocalJob | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardJobId, setWizardJobId] = useState(initialJobs[0]?.id ?? "");
  const [verification, setVerification] = useState<LocalApplication | null>(null);
  const [scheduleLoan, setScheduleLoan] = useState<LocalLoan | null>(null);
  const [selectedLoanId, setSelectedLoanId] = useState(initialLoans.find((loan) => loan.status === "active")?.id ?? initialLoans[0]?.id ?? "");
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [coverageOpen, setCoverageOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareJob, setShareJob] = useState<LocalJob | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);

  const [calcAmount, setCalcAmount] = useState(30000);
  const [calcTerm, setCalcTerm] = useState(LOCAL_REPAY_MONTHS);
  const [calcCap, setCalcCap] = useState(45000);

  const activeLoan = loans.find((loan) => loan.id === selectedLoanId) ?? loans.find((loan) => loan.status === "active") ?? loans[0];
  const pendingApplications = applications.filter((application) => application.status === "verifying" || application.status === "submitted");
  const activeLoans = loans.filter((loan) => loan.status === "active");

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    const rows = jobs.filter((job) => {
      const matchesQuery =
        !value ||
        job.title.toLowerCase().includes(value) ||
        job.employer.toLowerCase().includes(value) ||
        job.town.toLowerCase().includes(value);
      const matchesCounty = county === "All counties" || job.county === county;
      const matchesSector = sector === "All sectors" || job.sectorLabel === sector;
      const matchesCover = !coverOnly || job.coverEligible;
      return matchesQuery && matchesCounty && matchesSector && matchesCover;
    });

    return rows.sort((a, b) => {
      if (sort === "salary") return b.salaryMax - a.salaryMax;
      if (sort === "cover") return b.coverCap - a.coverCap;
      if (sort === "county") return a.county.localeCompare(b.county);
      return a.id < b.id ? -1 : 1;
    });
  }, [jobs, query, county, sector, coverOnly, sort]);

  const visible = filtered.slice(0, perPage);

  const openApply = (job?: LocalJob) => {
    setWizardJobId(job?.id ?? jobs[0]?.id ?? "");
    setWizardOpen(true);
  };

  const monthly = Math.round(calcAmount / calcTerm);
  const paidShare = activeLoan ? Math.round((activeLoan.instalmentsPaid / activeLoan.termMonths) * 100) : 0;

  const scheduleData = activeLoan
    ? [0, 1, 2].map((index) => ({
        month: `M${index + 1}`,
        amount: index === 0 ? activeLoan.amountDisbursed : activeLoan.monthly,
        state: index === 0 ? "Covered" : index <= activeLoan.instalmentsPaid ? "Paid" : "Due",
      }))
    : [];

  const compositionData = activeLoan
    ? Object.entries(activeLoan.composition)
        .filter(([, value]) => value > 0)
        .map(([key, value]) => ({ name: key.charAt(0).toUpperCase() + key.slice(1), value }))
    : [];

  return (
    <div className="page-app-local-jobs">
      {/* S1 — HEADER -------------------------------------------------- */}
      <section className="wm-section wm-reveal wm-local-hero" aria-labelledby="local-heading">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div style={{ maxWidth: 620 }}>
            <div className="wm-label mb-1">J-9 · Local jobs &amp; first-month cover</div>
            <h1 id="local-heading" style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)", margin: 0 }}>
              Local jobs. First month covered. Repay over 3 months.
            </h1>
            <p className="mb-2 mt-2" style={{ color: "var(--text-secondary)", maxWidth: "58ch" }}>
              Roles inside Kenya. WORKMO covers your first-month expenses, you repay in 3 equal instalments.
            </p>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-chip wm-chip--dot" style={chipStyle("--contract-local-first")}>
                <i className="bi bi-shield-check" aria-hidden="true" />
                {jobsSource === "database" ? "Live roles" : "Cached roles"} · synced {syncedAt}
              </span>
              <span className="wm-chip wm-chip--neutral">{jobs.length} open roles</span>
              <span className="wm-chip wm-chip--neutral">{applications.length} applications on file</span>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--primary" onClick={() => openApply()}>
              <i className="bi bi-pencil-square" aria-hidden="true" />
              Apply for cover
            </button>
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => setCoverageOpen(true)}>
              <i className="bi bi-info-circle" aria-hidden="true" />
              What&rsquo;s covered
            </button>
            <button type="button" className="wm-btn wm-btn--ghost" onClick={() => setAskOpen(true)}>
              <i className="bi bi-chat-left-text" aria-hidden="true" />
              Ask WORKMO
            </button>
          </div>
        </div>

        <div className="wm-kpi-row mt-4">
          <div className="wm-kpi">
            <div className="wm-kpi-label">Open local roles</div>
            <div className="wm-kpi-value">
              <CountUp value={jobs.length} />
            </div>
            <div className="wm-kpi-note">Cover eligible across {new Set(jobs.map((job) => job.county)).size} counties</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Highest cover cap</div>
            <div className="wm-kpi-value">
              <CountUp value={Math.max(...jobs.map((job) => job.coverCap))} prefix="KES " />
            </div>
            <div className="wm-kpi-note">0% interest · 3 equal instalments</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">In verification</div>
            <div className="wm-kpi-value">
              <CountUp value={pendingApplications.length} />
            </div>
            <div className="wm-kpi-note">Same-day review on complete files</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Active local loans</div>
            <div className="wm-kpi-value">
              <CountUp value={activeLoans.length} />
            </div>
            <div className="wm-kpi-note">{kes(activeLoans.reduce((total, loan) => total + loan.amountDisbursed, 0))} disbursed</div>
          </div>
        </div>
      </section>

      {/* S2 — LOCAL JOB LISTINGS -------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="listings-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="listings-heading">
              <i className="bi bi-geo-alt" aria-hidden="true" style={{ color: "var(--contract-local-first)" }} />
              Local job listings
            </h2>
            <p className="wm-section-sub">Every role below is first-month-cover eligible. Salary, shift and cap are employer-confirmed.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setFilterOpen(true)}>
              <i className="bi bi-funnel" aria-hidden="true" />
              Filters
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSortOpen(true)}>
              <i className="bi bi-sliders2" aria-hidden="true" />
              Sort
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setSaveOpen(true)}>
              <i className="bi bi-bookmark-plus" aria-hidden="true" />
              Save search
            </button>
          </div>
        </div>

        <div className="wm-filter-bar d-flex flex-wrap gap-2 mb-3">
          <div className="flex-grow-1" style={{ minWidth: 210 }}>
            <label className="visually-hidden" htmlFor="local-search">
              Search local roles
            </label>
            <div className="position-relative">
              <i className="bi bi-search position-absolute" aria-hidden="true" style={{ left: 12, top: 11, color: "var(--text-tertiary)", fontSize: "0.8125rem" }} />
              <input
                id="local-search"
                className="form-control"
                style={{ paddingLeft: 34 }}
                placeholder="Search role, employer or town"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="visually-hidden" htmlFor="local-county">
              County
            </label>
            <select id="local-county" className="form-select" value={county} onChange={(event) => setCounty(event.target.value)}>
              {["All counties", "Bungoma", "Kakamega", "Kiambu", "Kisumu", "Machakos", "Mombasa", "Nairobi", "Nakuru", "Trans-Nzoia", "Uasin Gishu"].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="visually-hidden" htmlFor="local-sector">
              Sector
            </label>
            <select id="local-sector" className="form-select" value={sector} onChange={(event) => setSector(event.target.value)}>
              {["All sectors", "Driver", "Logistics", "Security", "Domestic", "Agriculture", "Hospitality", "Sales", "Construction", "Healthcare", "Manufacturing", "Administration", "Customer support"].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
          <label className="wm-btn wm-btn--outline wm-btn--sm align-self-center" style={{ cursor: "pointer" }}>
            <input type="checkbox" className="me-1" checked={coverOnly} onChange={(event) => setCoverOnly(event.target.checked)} />
            Cover eligible only
          </label>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <span className="wm-muted" style={{ fontSize: "0.8125rem" }}>
            <strong className="wm-num">{filtered.length}</strong> roles
          </span>
          {county !== "All counties" ? (
            <button type="button" className="wm-chip" style={chipStyle("--region-local")} onClick={() => setCounty("All counties")}>
              {county}
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
          {sector !== "All sectors" ? (
            <button type="button" className="wm-chip" style={chipStyle("--sector-domestic")} onClick={() => setSector("All sectors")}>
              {sector}
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
          {query ? (
            <button type="button" className="wm-chip wm-chip--neutral" onClick={() => setQuery("")}>
              &ldquo;{query}&rdquo;
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="row g-3 wm-stagger">
          {visible.map((job) => (
            <div className="col-12 col-md-6 col-xl-4" key={job.id}>
              <article className="wm-card h-100 p-3 wm-hover-lift wm-local-card">
                <div className="d-flex flex-wrap gap-1 mb-2">
                  <span className="wm-chip" style={chipStyle("--sector-" + job.sector)}>
                    {job.sectorLabel}
                  </span>
                  <span className="wm-chip" style={chipStyle("--region-local")}>
                    <i className="bi bi-geo-alt" aria-hidden="true" />
                    {job.county}
                  </span>
                  {job.coverEligible ? (
                    <span className="wm-chip" style={chipStyle("--contract-local-first")}>
                      <i className="bi bi-shield-check" aria-hidden="true" />
                      Cover up to {kes(job.coverCap)}
                    </span>
                  ) : null}
                </div>
                <h3 style={{ fontSize: "1rem", margin: 0 }}>{job.title}</h3>
                <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  {job.employer} · {job.town}
                </div>
                <div className="d-flex flex-wrap align-items-baseline gap-2 mt-2">
                  <span className="wm-num" style={{ fontSize: "1.0625rem", fontWeight: 700 }}>
                    {kes(job.salary)}
                  </span>
                  <span className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>
                    – {kes(job.salaryMax)} / month
                  </span>
                </div>
                <div className="d-flex flex-wrap gap-1 mt-2" style={{ fontSize: "0.6875rem", color: "var(--text-secondary)" }}>
                  <span className="wm-chip wm-chip--neutral">{job.workDays}</span>
                  <span className="wm-chip wm-chip--neutral">{job.openings} openings</span>
                  <span className="wm-chip wm-chip--neutral">Closes {job.closes}</span>
                </div>
                <div className="d-flex flex-wrap gap-1 mt-3 pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                  <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => openApply(job)}>
                    Apply
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </button>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPreviewJob(job)}>
                    Preview
                  </button>
                  <button
                    type="button"
                    className="wm-btn wm-btn--ghost wm-btn--sm"
                    onClick={() => {
                      setShareJob(job);
                      setShareOpen(true);
                    }}
                    aria-label={`Share ${job.title}`}
                  >
                    <i className="bi bi-share" aria-hidden="true" />
                  </button>
                </div>
              </article>
            </div>
          ))}
          {visible.length === 0 ? (
            <div className="col-12">
              <div className="p-4 text-center" style={{ border: "1px dashed var(--border-strong)", borderRadius: 12 }}>
                <p className="mb-2">No local role matches these filters.</p>
                <button
                  type="button"
                  className="wm-btn wm-btn--primary wm-btn--sm"
                  onClick={() => {
                    setQuery("");
                    setCounty("All counties");
                    setSector("All sectors");
                    setCoverOnly(false);
                  }}
                >
                  Clear filters
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {filtered.length > perPage ? (
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3">
            <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
              Showing {perPage} of {filtered.length} roles
            </span>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPerPage(perPage === 9 ? 14 : 9)}>
              {perPage === 9 ? "Show all roles" : "Show fewer"}
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </section>

      {/* S3 — FIRST-MONTH-COVER EXPLAINER ----------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="cover-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="cover-heading">
              <i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--contract-local-first)" }} />
              What the first month covers
            </h2>
            <p className="wm-section-sub">
              Four line items, one cap, three equal instalments from month 2. Nothing is charged as interest.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setTermsOpen(true)}>
              <i className="bi bi-file-earmark-text" aria-hidden="true" />
              Cover terms
            </button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => openApply()}>
              Start an application
            </button>
          </div>
        </div>

        <div className="row g-3 mb-4">
          {coverLines.map((line) => (
            <div className="col-12 col-sm-6 col-xl-3" key={line.key}>
              <div className="wm-card p-3 h-100 wm-hover-lift">
                <i className={`bi ${line.icon}`} aria-hidden="true" style={{ color: "var(--contract-local-first)", fontSize: "1.25rem" }} />
                <div style={{ fontWeight: 600, fontSize: "0.9375rem", marginTop: 6 }}>{line.label}</div>
                <p className="mb-2 wm-muted" style={{ fontSize: "0.75rem" }}>
                  {line.detail}
                </p>
                <span className="wm-chip" style={chipStyle("--contract-local-first")}>
                  {line.note}
                </span>
              </div>
            </div>
          ))}
        </div>

        <OsDrawStrip />

        <div className="row g-3 mt-1">
          <div className="col-12 col-md-4">
            <div className="wm-card p-3 h-100" style={{ background: "rgba(255,176,32,0.1)", borderColor: "rgba(255,176,32,0.35)" }}>
              <div className="wm-label">Month 1</div>
              <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                Covered
              </div>
              <p className="mb-0" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                Transport, accommodation (if you relocate), tools and food — released once the five checks pass.
              </p>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="wm-card p-3 h-100" style={{ background: "rgba(14,165,233,0.08)", borderColor: "rgba(14,165,233,0.3)" }}>
              <div className="wm-label">Months 2 – 4</div>
              <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                3 instalments
              </div>
              <p className="mb-0" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                Equal monthly amounts collected from your linked account or salary — same amount every month.
              </p>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="wm-card p-3 h-100" style={{ background: "rgba(14,166,98,0.08)", borderColor: "rgba(14,166,98,0.3)" }}>
              <div className="wm-label">Month 4</div>
              <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                Clear
              </div>
              <p className="mb-0" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                Loan-free status on your record and priority on repeat local roles.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* S5 — VERIFICATION STATUS -------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="verification-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="verification-heading">
              <i className="bi bi-clipboard-check" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Verification status
            </h2>
            <p className="wm-section-sub">
              Submitted → verifying (5 factors) → approved or rejected. Every case keeps a written timeline.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setEvidenceOpen(true)}>
              <i className="bi bi-upload" aria-hidden="true" />
              Add evidence
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setConfirmOpen(true)}>
              <i className="bi bi-building-check" aria-hidden="true" />
              Chase employer
            </button>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          {(["all", "submitted", "verifying", "approved", "rejected", "disbursed"] as const).map((state) => {
            const count = state === "all" ? applications.length : applications.filter((application) => application.status === state).length;
            return (
              <span key={state} className="wm-chip" style={chipStyle(state === "all" ? "--brand-primary" : statusTone(state))}>
                {state === "all" ? "All cases" : state}
                <span className="wm-num">{count}</span>
              </span>
            );
          })}
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Local first-month-cover applications with verification status</caption>
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Role</th>
                <th scope="col">Employer</th>
                <th scope="col">County</th>
                <th scope="col">Submitted (EAT)</th>
                <th scope="col">Cover</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.id}>
                  <td data-label="Reference" className="wm-num" style={{ fontSize: "0.75rem", fontWeight: 600 }}>
                    {application.ref}
                  </td>
                  <td data-label="Role">{application.jobTitle}</td>
                  <td data-label="Employer">{application.employer}</td>
                  <td data-label="County">{application.county}</td>
                  <td data-label="Submitted (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>
                    {application.submitted}
                  </td>
                  <td data-label="Cover" className="wm-num" style={{ fontWeight: 600 }}>
                    {kes(application.amountCovered)}
                    <div className="wm-muted" style={{ fontSize: "0.6875rem", fontWeight: 400 }}>
                      {kes(application.monthlyInstalment)} × 3
                    </div>
                  </td>
                  <td data-label="Status">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(application.status))}>
                      {application.status}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex flex-wrap gap-1 justify-content-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setVerification(application)}>
                        View
                      </button>
                      {application.status === "approved" ? (
                        <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setAgreementOpen(true)}>
                          E-sign
                        </button>
                      ) : (
                        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setEvidenceOpen(true)}>
                          Evidence
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S6 — ACTIVE LOCAL LOANS ---------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="loans-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="loans-heading">
              <i className="bi bi-cash-coin" aria-hidden="true" style={{ color: "var(--contract-local-first)" }} />
              Active local loans
            </h2>
            <p className="wm-section-sub">Your first-month cover disbursed, the 3-month schedule and what happens next.</p>
          </div>
          <Link href="/finance/repayment" className="wm-btn wm-btn--outline wm-btn--sm">
            Manage in Finance
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>

        {activeLoan ? (
          <div className="row g-3 mb-4">
            <div className="col-12 col-lg-5">
              <div className="wm-card p-3 h-100" style={{ background: "rgba(14,165,233,0.06)", borderColor: "rgba(14,165,233,0.3)" }}>
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div>
                    <div className="wm-label">Active cover loan</div>
                    <h3 style={{ fontSize: "1rem", margin: "4px 0 0" }}>{activeLoan.jobTitle}</h3>
                    <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                      {activeLoan.employer} · {activeLoan.county}
                    </div>
                  </div>
                  <span className="wm-chip wm-chip--dot" style={chipStyle("--contract-local-first")}>
                    {activeLoan.status}
                  </span>
                </div>
                <div className="d-flex flex-wrap align-items-center gap-3 mt-3">
                  <Ring value={paidShare} label="Repaid" />
                  <div className="flex-grow-1">
                    <div className="wm-label">Disbursed</div>
                    <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                      {kes(activeLoan.amountDisbursed)}
                    </div>
                    <div className="wm-label mt-2">Next instalment</div>
                    <div className="wm-num" style={{ fontSize: "0.9375rem", fontWeight: 600 }}>
                      {kes(activeLoan.monthly)} · {activeLoan.nextDue}
                    </div>
                  </div>
                </div>
                <div className="d-flex flex-wrap gap-1 mt-3">
                  <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setPayOpen(true)}>
                    <i className="bi bi-phone" aria-hidden="true" />
                    Pay instalment
                  </button>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setScheduleLoan(activeLoan)}>
                    Schedule
                  </button>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setOptionsOpen(true)}>
                    Options
                  </button>
                  <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setExtendOpen(true)}>
                    Extend
                  </button>
                  <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setExitOpen(true)}>
                    Leaving early
                  </button>
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-4">
              <div className="wm-card p-3 h-100">
                <div className="wm-label mb-1">Repayment schedule</div>
                <div style={{ width: "100%", height: 168 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={scheduleData} margin={{ top: 8, right: 4, bottom: 0, left: -18 }}>
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        formatter={(value: number) => [kes(value), "Amount"]}
                        contentStyle={{ fontSize: "0.75rem", borderRadius: 10, border: "1px solid var(--border-subtle)" }}
                      />
                      <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={46}>
                        {scheduleData.map((entry) => (
                          <Cell
                            key={entry.month}
                            fill={
                              entry.state === "Covered"
                                ? "var(--brand-accent)"
                                : entry.state === "Paid"
                                  ? "var(--brand-success)"
                                  : "var(--contract-local-first)"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="d-flex flex-wrap gap-2">
                  <span className="wm-chip" style={chipStyle("--brand-accent")}>
                    Month 1 covered
                  </span>
                  <span className="wm-chip" style={chipStyle("--brand-success")}>
                    Paid
                  </span>
                  <span className="wm-chip" style={chipStyle("--contract-local-first")}>
                    Due
                  </span>
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-3">
              <div className="wm-card p-3 h-100">
                <div className="wm-label mb-1">How the cover was used</div>
                <div style={{ width: "100%", height: 168 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={compositionData} dataKey="value" nameKey="name" innerRadius={42} outerRadius={70} paddingAngle={2}>
                        {compositionData.map((entry, index) => (
                          <Cell key={entry.name} fill={["var(--contract-local-first)", "var(--brand-accent)", "var(--brand-secondary)", "var(--brand-purple)"][index % 4]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [kes(value), "Amount"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="d-flex flex-column gap-1">
                  {compositionData.map((entry, index) => (
                    <div key={entry.name} className="d-flex align-items-center gap-2" style={{ fontSize: "0.75rem" }}>
                      <span
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: 999,
                          background: ["var(--contract-local-first)", "var(--brand-accent)", "var(--brand-secondary)", "var(--brand-purple)"][index % 4],
                        }}
                      />
                      <span>{entry.name}</span>
                      <span className="wm-num ms-auto">{kes(entry.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div className="wm-label">Cover loan register</div>
          <div>
            <label className="visually-hidden" htmlFor="loan-select">
              Select loan
            </label>
            <select id="loan-select" className="form-select form-select-sm" value={selectedLoanId} onChange={(event) => setSelectedLoanId(event.target.value)}>
              {loans.map((loan) => (
                <option key={loan.id} value={loan.id}>
                  {loan.jobTitle} · {loan.employer} · {kes(loan.amountDisbursed)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Local first-month-cover loans and their repayment state</caption>
            <thead>
              <tr>
                <th scope="col">Application</th>
                <th scope="col">Role &amp; employer</th>
                <th scope="col">County</th>
                <th scope="col">Disbursed</th>
                <th scope="col">Monthly</th>
                <th scope="col">Paid</th>
                <th scope="col">Next due</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.id}>
                  <td data-label="Application" className="wm-num" style={{ fontSize: "0.75rem", fontWeight: 600 }}>
                    {loan.applicationRef}
                  </td>
                  <td data-label="Role &amp; employer">
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{loan.jobTitle}</div>
                    <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {loan.employer}
                    </div>
                  </td>
                  <td data-label="County">{loan.county}</td>
                  <td data-label="Disbursed" className="wm-num" style={{ fontWeight: 600 }}>
                    {kes(loan.amountDisbursed)}
                  </td>
                  <td data-label="Monthly" className="wm-num">
                    {kes(loan.monthly)}
                  </td>
                  <td data-label="Paid" className="wm-num">
                    {loan.instalmentsPaid}/{loan.termMonths}
                  </td>
                  <td data-label="Next due" className="wm-num" style={{ fontSize: "0.75rem" }}>
                    {loan.nextDue}
                  </td>
                  <td data-label="Status">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(loanTone(loan.status))}>
                      {loan.status.replace("-", " ")}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex flex-wrap gap-1 justify-content-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setScheduleLoan(loan)}>
                        Schedule
                      </button>
                      {loan.status === "active" ? (
                        <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setPayOpen(true)}>
                          Pay
                        </button>
                      ) : (
                        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setSelectedLoanId(loan.id)}>
                          Select
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S7 — REPAYMENT CALCULATOR ------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="calc-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="calc-heading">
              <i className="bi bi-calculator" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Repayment calculator
            </h2>
            <p className="wm-section-sub">Amount covered ÷ term = your monthly instalment. No interest, no hidden fees.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => openApply()}>
            Apply with this amount
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </div>

        <div className="row g-3 align-items-start">
          <div className="col-12 col-lg-7">
            <div className="wm-card p-3">
              <label className="wm-label" htmlFor="calc-amount">
                Amount you want covered
              </label>
              <input
                id="calc-amount"
                type="range"
                className="form-range"
                min={5000}
                max={calcCap}
                step={1000}
                value={calcAmount}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  setCalcAmount(next);
                }}
              />
              <div className="d-flex flex-wrap align-items-center gap-2">
                <input
                  type="number"
                  className="form-control wm-num"
                  style={{ maxWidth: 150 }}
                  value={calcAmount}
                  min={5000}
                  max={calcCap}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (Number.isFinite(next)) setCalcAmount(Math.min(Math.max(next, 0), calcCap));
                  }}
                  aria-label="Cover amount in KES"
                />
                <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  Max cap for this role: {kes(calcCap)}
                </span>
              </div>
              <div className="d-flex flex-wrap gap-2 mt-3">
                <span className="wm-label w-100">Repayment term</span>
                {[
                  { months: 3, label: "3 months (standard)" },
                  { months: 4, label: "4 months (extended)" },
                  { months: 6, label: "6 months (hardship)" },
                ].map((option) => (
                  <button
                    key={option.months}
                    type="button"
                    className={`wm-btn wm-btn--sm ${calcTerm === option.months ? "wm-btn--primary" : "wm-btn--outline"}`}
                    onClick={() => setCalcTerm(option.months)}
                    aria-pressed={calcTerm === option.months}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="d-flex flex-wrap gap-2 mt-3">
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setCalcCap(45000)}>
                  Driver cap 45,000
                </button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setCalcCap(32000)}>
                  Welder cap 32,000
                </button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setCalcCap(18000)}>
                  Support cap 18,000
                </button>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="wm-card p-3 h-100" style={{ background: "rgba(14,165,233,0.07)", borderColor: "rgba(14,165,233,0.3)" }}>
              <div className="wm-label">Your repayment</div>
              <div className="wm-num" style={{ fontSize: "2rem", fontWeight: 700, lineHeight: 1.1 }}>
                {kes(monthly)}
              </div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                per month for {calcTerm} months, starting month 2
              </div>
              <div className="d-flex flex-column gap-2 mt-3">
                {[
                  { label: "Covered by WORKMO", value: calcAmount },
                  { label: `Monthly instalment × ${calcTerm}`, value: monthly * calcTerm },
                  { label: "Interest", value: 0 },
                ].map((row) => (
                  <div key={row.label} className="d-flex justify-content-between align-items-center" style={{ fontSize: "0.8125rem" }}>
                    <span className="wm-muted">{row.label}</span>
                    <span className="wm-num" style={{ fontWeight: 600 }}>
                      {kes(row.value)}
                    </span>
                  </div>
                ))}
                <div className="d-flex justify-content-between align-items-center pt-2" style={{ borderTop: "1px solid var(--border-subtle)", fontSize: "0.875rem" }}>
                  <strong>Total repayable</strong>
                  <span className="wm-num" style={{ fontWeight: 700 }}>
                    {kes(calcAmount)}
                  </span>
                </div>
              </div>
              <p className="mb-0 mt-3 wm-muted" style={{ fontSize: "0.75rem" }}>
                <i className="bi bi-info-circle me-1" aria-hidden="true" />
                Extended terms need a hardship review. Standard 3-month cover is approved automatically once the five checks pass.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* S8 — FAQ + CTA ------------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="faq-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="faq-heading">
              <i className="bi bi-question-circle" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              First-month cover FAQ
            </h2>
            <p className="wm-section-sub">The questions workers ask before they apply — answered plainly.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAskOpen(true)}>
            <i className="bi bi-chat-left-text" aria-hidden="true" />
            Ask a handler
          </button>
        </div>

        <div className="row g-3">
          <div className="col-12 col-lg-8">
            {localFaq.map((item, index) => (
              <div key={item.q} className="mb-2">
                <button
                  type="button"
                  className="d-flex w-100 align-items-center gap-2 p-3 text-start wm-card wm-hover-lift"
                  style={{ borderRadius: 12, cursor: "pointer" }}
                  aria-expanded={faqOpen === index}
                  onClick={() => setFaqOpen(faqOpen === index ? null : index)}
                >
                  <i className={`bi ${faqOpen === index ? "bi-dash-circle" : "bi-plus-circle"}`} aria-hidden="true" style={{ color: "var(--contract-local-first)" }} />
                  <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{item.q}</span>
                </button>
                {faqOpen === index ? (
                  <div className="p-3 px-4" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                    {item.a}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100 wm-cta-card">
              <div className="wm-label mb-1">Ready when you are</div>
              <h3 style={{ fontSize: "1.0625rem" }}>Apply in about 6 minutes.</h3>
              <p className="mb-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                Pick a role, tell us about your expenses, confirm two references. We verify and disburse the cover — you repay in 3
                months.
              </p>
              <div className="d-flex flex-column gap-2">
                <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => openApply()}>
                  Apply for cover
                </button>
                <Link href="/app/contracts" className="wm-btn wm-btn--outline wm-btn--sm">
                  Compare all contracts
                </Link>
                <Link href="/app/employers" className="wm-btn wm-btn--ghost wm-btn--sm">
                  Employer terms &amp; directory
                </Link>
                <Link href="/app/sos" className="wm-btn wm-btn--ghost wm-btn--sm">
                  SOS console
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ————— overlays ————— */}
      <ApplyWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        jobs={jobs}
        initialJobId={wizardJobId}
        amount={jobs.find((job) => job.id === wizardJobId)?.coverCap ?? 30000}
        onSubmitted={(ref, jobTitle) => {
          setApplications((current) => [
            {
              id: `la-${ref}`,
              ref,
              jobId: wizardJobId,
              jobTitle,
              employer: jobs.find((job) => job.id === wizardJobId)?.employer ?? "Local employer",
              county: jobs.find((job) => job.id === wizardJobId)?.county ?? "—",
              town: "—",
              submitted: "just now · EAT",
              status: "submitted",
              amountCovered: calcAmount,
              monthlyInstalment: Math.round(calcAmount / LOCAL_REPAY_MONTHS),
              factors: { identity: "pending", references: "pending", "expense-legitimacy": "pending", "prior-defaults": "pending", "employer-confirmation": "pending" },
              adminNotes: [],
              timeline: [{ at: "just now · EAT", label: "Submitted", detail: "Comprehensive details received in full.", done: true }],
            },
            ...current,
          ]);
        }}
      />

      <JobPreviewModal
        open={Boolean(previewJob)}
        onClose={() => setPreviewJob(null)}
        job={previewJob}
        onApply={(job) => {
          setPreviewJob(null);
          openApply(job);
        }}
        onFull={(job) => {
          setPreviewJob(null);
          setDetailJob(job);
        }}
      />

      <JobDetailModal
        open={Boolean(detailJob)}
        onClose={() => setDetailJob(null)}
        job={detailJob}
        onApply={(job) => {
          setDetailJob(null);
          openApply(job);
        }}
      />

      <VerificationModal
        open={Boolean(verification)}
        onClose={() => setVerification(null)}
        application={verification}
        onUpload={() => {
          setVerification(null);
          setEvidenceOpen(true);
        }}
        onAsk={() => {
          setVerification(null);
          setAskOpen(true);
        }}
      />

      <LoanScheduleModal
        open={Boolean(scheduleLoan)}
        onClose={() => setScheduleLoan(null)}
        loan={scheduleLoan}
        onPay={() => {
          setScheduleLoan(null);
          setPayOpen(true);
        }}
        onExtend={() => {
          setScheduleLoan(null);
          setExtendOpen(true);
        }}
      />

      <FilterModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        county={county}
        sector={sector}
        coverOnly={coverOnly}
        resultCount={filtered.length}
        onChange={(values) => {
          setCounty(values.county);
          setSector(values.sector);
          setCoverOnly(values.coverOnly);
        }}
        onReset={() => {
          setCounty("All counties");
          setSector("All sectors");
          setCoverOnly(false);
          toast.push("Filters cleared.", "info");
        }}
      />

      <SortModal open={sortOpen} onClose={() => setSortOpen(false)} sort={sort} onSort={setSort} perPage={perPage} onPerPage={setPerPage} />

      <SaveSearchModal open={saveOpen} onClose={() => setSaveOpen(false)} county={county} sector={sector} />

      <CoveragePreviewModal
        open={coverageOpen}
        onClose={() => setCoverageOpen(false)}
        amount={calcAmount}
        cap={calcCap}
        onApply={() => {
          setCoverageOpen(false);
          openApply();
        }}
      />

      <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />

      <PayInstalmentModal open={payOpen} onClose={() => setPayOpen(false)} loan={activeLoan ?? null} />

      <RepaymentOptionsModal open={optionsOpen} onClose={() => setOptionsOpen(false)} loan={activeLoan ?? null} />

      <ExtendModal open={extendOpen} onClose={() => setExtendOpen(false)} loan={activeLoan ?? null} />

      <EarlyExitModal open={exitOpen} onClose={() => setExitOpen(false)} loan={activeLoan ?? null} />

      <EvidenceModal
        open={evidenceOpen}
        onClose={() => setEvidenceOpen(false)}
        applicationRef={verification?.ref ?? applications[0]?.ref ?? "WM-APP-LOCAL"}
      />

      <AskWorkmoModal open={askOpen} onClose={() => setAskOpen(false)} context="Local first-month cover · case handler support" />

      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} title={shareJob?.title ?? "Local role"} />

      <EmployerConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        jobTitle={verification?.jobTitle ?? activeLoan?.jobTitle ?? "Local role"}
        employer={verification?.employer ?? activeLoan?.employer ?? "Employer"}
      />

      <LocalAgreementModal
        open={agreementOpen}
        onClose={() => setAgreementOpen(false)}
        jobTitle={verification?.jobTitle ?? activeLoan?.jobTitle ?? "Local role"}
        amount={verification?.amountCovered ?? activeLoan?.amountDisbursed ?? calcAmount}
      />
    </div>
  );
}
