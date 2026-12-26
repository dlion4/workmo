"use client";

/* J-5 Contracts — The synchronized save→contract flow's core (workmoMO.md §6 J-5, §15).
   Worker has saved a job in JobBag; here they choose one of 5+ contracts and
   see exactly what WORKMO covers before the job is secured. */

import { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "@/compat/navigation";
import Link from "@/components/ui/wm-link";
import type { ContractType, Job, LineItem } from "@/types";
import { CountUp } from "@/components/ui/count-up";
import { ContractChip, RegionChip, SectorChip, SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useContractDashboardActions, useContractsDashboard } from "@/services/hooks";
import { CONTRACTS, contractByType } from "@/data/contracts";
import { fmtDate, fmtDateTime, kes } from "@/data/format";
import {
  ContractComparisonSheet,
  ContractTermsSummaryModal,
  EndowmentWizard,
  JobSelectorModal,
  LineItemCostsSheet,
  RepaymentCalculatorModal,
  SponsorWizard,
} from "@/components/app-contracts/contracts-overlays";
import { ConfirmDialog } from "@/components/ui/confirm";

export function ContractsDashboardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const actions = useContractDashboardActions();

  // Selected job from URL or fallback
  const urlJobId = searchParams.get("job") || undefined;
  const urlContract = (searchParams.get("contract") as ContractType) || undefined;

  // Customizable items state
  const [customWorkerItems, setCustomWorkerItems] = useState<LineItem[]>([
    "passport",
    "transport",
  ]);

  const [activeContractType, setActiveContractType] = useState<ContractType>(
    urlContract || "total-cover"
  );

  const { data, isLoading } = useContractsDashboard(
    urlJobId,
    activeContractType,
    activeContractType === "customizable" ? customWorkerItems : undefined
  );

  // Overlay state
  const [showComparison, setShowComparison] = useState(false);
  const [showLineCosts, setShowLineCosts] = useState(false);
  const [showJobSelector, setShowJobSelector] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showSponsorWizard, setShowSponsorWizard] = useState(false);
  const [showEndowmentWizard, setShowEndowmentWizard] = useState(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [showProceedConfirm, setShowProceedConfirm] = useState(false);

  // Line item toggle for customizable
  const toggleCustomItem = (item: LineItem) => {
    setCustomWorkerItems((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  if (isLoading || !data) {
    return (
      <div className="p-4" aria-busy="true">
        <div className="wm-skeleton mb-3" style={{ height: 60 }} />
        <div className="wm-skeleton mb-4" style={{ height: 200 }} />
        <div className="wm-skeleton" style={{ height: 400 }} />
      </div>
    );
  }

  const { selectedJob, coverage, history, detailedLineCosts, savedJobs } = data;

  const handleContractSelect = (type: ContractType) => {
    setActiveContractType(type);
    toast.push({
      variant: "ok",
      title: `Selected ${type.toUpperCase()}`,
      body: `Coverage recomputed live for ${selectedJob.title}.`,
    });
  };

  const handleSaveDecideLater = () => {
    actions.saveChoice.mutate(
      {
        jobId: selectedJob.id,
        contractType: activeContractType,
        customItems: activeContractType === "customizable" ? customWorkerItems : undefined,
      },
      {
        onSuccess: (res) => {
          toast.push({
            variant: "sim",
            title: "Decision Saved to JobBag",
            body: res.note,
          });
          setShowSaveConfirm(false);
        },
      }
    );
  };

  const handleProceedApply = () => {
    actions.saveChoice.mutate(
      {
        jobId: selectedJob.id,
        contractType: activeContractType,
        customItems: activeContractType === "customizable" ? customWorkerItems : undefined,
      },
      {
        onSuccess: () => {
          setShowProceedConfirm(false);
          router.push(
            `/app/jobs/${selectedJob.id}?contract=${activeContractType}`
          );
        },
      }
    );
  };

  return (
    <div className="wm-contracts-dash d-flex flex-column gap-4">
      {/* S1 — HEADER & ACTIVE JOB TARGET */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <span className="wm-label text-primary">Synchronized Save → Contract Pipeline</span>
            <h1 className="h4 fw-bold mb-1">Choose your Work-Now-Pay-Later contract.</h1>
            <p className="text-secondary small mb-0">
              Select what WORKMO covers before deployment. We finance upfront job costs, you repay comfortably from foreign wages.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm"
              onClick={() => setShowComparison(true)}
            >
              <i className="bi bi-layout-split me-1" aria-hidden="true" /> Compare Contracts
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm"
              onClick={() => setShowLineCosts(true)}
            >
              <i className="bi bi-info-circle me-1" aria-hidden="true" /> Item Cost Guide
            </button>
          </div>
        </div>

        {/* Selected Saved Job Banner */}
        <div className="p-3 rounded-2 bg-light border d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="bg-primary text-white rounded p-2 text-center" style={{ width: 44, height: 44 }}>
              <i className="bi bi-briefcase fs-5" aria-hidden="true" />
            </div>
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <span className="fw-bold">{selectedJob.title}</span>
                <RegionChip region={selectedJob.region} />
                <SectorChip sector={selectedJob.sector} />
              </div>
              <div className="text-secondary small">
                {selectedJob.city}, {selectedJob.country} • Monthly Wage:{" "}
                <span className="fw-bold text-dark">{kes(selectedJob.salaryKes)}</span> ({selectedJob.salaryNative})
              </div>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm"
              onClick={() => setShowJobSelector(true)}
            >
              <i className="bi bi-arrow-repeat me-1" aria-hidden="true" /> Change Saved Job ({savedJobs.length})
            </button>
          </div>
        </div>
      </section>

      {/* S2 — CONTRACT PICKER (6 CARDS) */}
      <section>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h5 fw-bold mb-0">Select Financing Product</h2>
          <span className="text-muted small">Tap a contract to simulate coverage & loan terms</span>
        </div>

        <div className="row g-3">
          {CONTRACTS.filter((c) => c.type !== "local-first" || selectedJob.region === "local").map((c) => {
            const isSelected = activeContractType === c.type;
            const isAllowed = selectedJob.contractEligible.includes(c.type);
            return (
              <div key={c.type} className="col-12 col-md-4">
                <div
                  className={`card h-100 p-3 rounded-3 border transition cursor-pointer ${
                    isSelected ? "shadow border-primary" : "shadow-sm"
                  } ${!isAllowed ? "opacity-50" : ""}`}
                  style={{
                    borderTop: `4px solid var(${c.colorVar})`,
                    backgroundColor: isSelected ? "var(--surface-0)" : "white",
                  }}
                  onClick={() => handleContractSelect(c.type)}
                  role="button"
                  tabIndex={0}
                >
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold fs-6">{c.label}</span>
                    <ContractChip type={c.type} label={c.label} />
                  </div>
                  <p className="text-secondary small mb-3 flex-grow-1">{c.tagline}</p>
                  <div className="p-2 rounded bg-light border small mb-3">
                    <div className="d-flex justify-content-between">
                      <span className="text-muted">Interest/Fee:</span>
                      <span className="fw-semibold">
                        {c.ratePct !== undefined ? `${c.ratePct}% reducing` : c.feesKes ? kes(c.feesKes) : "None (Merit)"}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted">Tenor:</span>
                      <span className="fw-semibold">{c.repaymentDefault}</span>
                    </div>
                  </div>
                  <div className="d-flex justify-content-between align-items-center">
                    {isSelected ? (
                      <span className="badge bg-primary px-3 py-2">
                        <i className="bi bi-check-circle me-1" aria-hidden="true" /> Active Choice
                      </span>
                    ) : (
                      <span className="text-primary small fw-semibold">
                        Select Contract →
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* S5 — CUSTOMIZE PANEL (ACTIVE FOR CUSTOMIZABLE ONLY) */}
      {activeContractType === "customizable" && (
        <section className="bg-white p-4 rounded-3 border shadow-sm wm-custom-panel">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h3 id="custom-panel-heading" className="h6 fw-bold mb-0 text-primary">
              <i className="bi bi-sliders me-2" aria-hidden="true" />
              Customize Your Line Items
            </h3>
            <span className="badge bg-primary-subtle text-primary">Worker Self-Proration</span>
          </div>
          <p className="text-secondary small mb-3">
            Tick items you will cover out-of-pocket (e.g. passport or regional transport). WORKMO will automatically finance all unticked items.
          </p>
          <div className="row g-2">
            {coverage.rows.map((row) => {
              const isChecked = customWorkerItems.includes(row.item);
              return (
                <div key={row.item} className="col-12 col-md-4">
                  <div
                    className={`p-2 rounded border d-flex justify-content-between align-items-center cursor-pointer ${
                      isChecked ? "bg-warning-subtle border-warning" : "bg-light"
                    }`}
                    onClick={() => toggleCustomItem(row.item)}
                  >
                    <div>
                      <div className="form-check form-check-inline m-0">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={isChecked}
                          onChange={() => {}}
                        />
                        <label className="form-check-label small fw-semibold ms-1">
                          {row.label}
                        </label>
                      </div>
                    </div>
                    <span className="small wm-money fw-bold text-muted">{kes(row.costKes)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* S3 — LIVE COVERAGE BREAKDOWN TABLE */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h3 className="h5 fw-bold mb-1">
              Live Coverage Breakdown: {activeContractType.toUpperCase()}
            </h3>
            <span className="text-muted small">
              Job: {selectedJob.title} in {selectedJob.country}
            </span>
          </div>
          <div className="d-flex gap-3 text-end">
            <div>
              <div className="text-muted small">Total Placement Cost:</div>
              <div className="h6 fw-bold mb-0">{kes(coverage.totalCostKes)}</div>
            </div>
            <div>
              <div className="text-muted small">WORKMO Covers:</div>
              <div className="h6 fw-bold text-primary mb-0">{kes(coverage.workmoCoveredKes)}</div>
            </div>
            <div>
              <div className="text-muted small">You Pay Upfront:</div>
              <div className="h6 fw-bold text-warning-emphasis mb-0">{kes(coverage.workerPaidKes)}</div>
            </div>
          </div>
        </div>

        {/* Coverage Table */}
        <div className="table-responsive">
          <table className="table table-sm align-middle table-hover mb-0">
            <thead className="table-light">
              <tr>
                <th>Expense Item</th>
                <th className="text-end">Full Cost</th>
                <th>Paid By</th>
                <th className="text-end">WORKMO Covers</th>
                <th className="text-end">You Owe Upfront</th>
                <th className="text-end">Sponsor Covers</th>
              </tr>
            </thead>
            <tbody>
              {coverage.rows.map((row) => (
                <tr key={row.item}>
                  <td className="fw-semibold">
                    <i className="bi bi-check2 text-primary me-1" aria-hidden="true" />
                    {row.label}
                  </td>
                  <td className="text-end wm-money text-muted">{kes(row.costKes)}</td>
                  <td>
                    <span
                      className={`badge ${
                        row.coveredBy === "workmo"
                          ? "bg-primary-subtle text-primary"
                          : row.coveredBy === "split"
                          ? "bg-info-subtle text-info-emphasis"
                          : row.coveredBy === "sponsor"
                          ? "bg-success-subtle text-success"
                          : "bg-warning-subtle text-warning-emphasis"
                      }`}
                    >
                      {row.coveredBy.toUpperCase()}
                    </span>
                  </td>
                  <td className="text-end wm-money fw-bold text-primary">
                    {row.workmoPaysKes > 0 ? kes(row.workmoPaysKes) : "—"}
                  </td>
                  <td className="text-end wm-money fw-bold text-warning-emphasis">
                    {row.workerOwesNowKes > 0 ? kes(row.workerOwesNowKes) : "KES 0"}
                  </td>
                  <td className="text-end wm-money text-muted">
                    {row.sponsorPaysKes > 0 ? kes(row.sponsorPaysKes) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="table-light fw-bold">
              <tr>
                <td>Summary Totals</td>
                <td className="text-end wm-money">{kes(coverage.totalCostKes)}</td>
                <td>—</td>
                <td className="text-end text-primary wm-money">{kes(coverage.workmoCoveredKes)}</td>
                <td className="text-end text-warning-emphasis wm-money">{kes(coverage.workerPaidKes)}</td>
                <td className="text-end text-muted wm-money">{kes(coverage.sponsorCoveredKes)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* S4 — REPAYMENT PREVIEW */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h3 className="h5 fw-bold mb-1">Repayment Schedule Preview</h3>
            <span className="text-muted small">
              Estimated repayment models if financed amount is {kes(coverage.workmoCoveredKes)}
            </span>
          </div>
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={() => setShowCalculator(true)}
          >
            <i className="bi bi-calculator me-1" aria-hidden="true" /> Open Repayment Calculator
          </button>
        </div>

        <div className="row g-3">
          <div className="col-12 col-md-4">
            <div className="p-3 border rounded bg-light h-100">
              <span className="badge bg-primary-subtle text-primary mb-2">Model 1: Fixed Instalment</span>
              <div className="h4 fw-bold text-primary mb-1">
                {coverage.workmoCoveredKes > 0
                  ? kes(Math.round((coverage.workmoCoveredKes * 1.08) / 18))
                  : "KES 0"}
                <span className="small text-muted fw-normal">/mo</span>
              </div>
              <div className="text-secondary small mb-2">18 Months reducing balance at {coverage.ratePct}% p.a.</div>
              <div className="text-muted small">Deductions commence solely after first monthly salary.</div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="p-3 border rounded bg-light h-100">
              <span className="badge bg-warning-subtle text-warning-emphasis mb-2">Model 2: Pay-As-You-Go</span>
              <div className="h4 fw-bold text-success mb-1">
                10% <span className="small text-muted fw-normal">of monthly wages</span>
              </div>
              <div className="text-secondary small mb-2">
                Estimated ~{kes(Math.round(selectedJob.salaryKes * 0.1))} per monthly salary.
              </div>
              <div className="text-muted small">Ideal for variable overtime / tip environments.</div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="p-3 border rounded bg-light h-100">
              <span className="badge bg-success-subtle text-success mb-2">Model 3: Lump Sum Bonus</span>
              <div className="h4 fw-bold text-primary mb-1">
                -2% <span className="small text-muted fw-normal">Cashback</span>
              </div>
              <div className="text-secondary small mb-2">
                Pay off balance early anytime and save 2% instant capital bonus.
              </div>
              <div className="text-muted small">Zero early termination or liquidation penalties.</div>
            </div>
          </div>
        </div>
      </section>

      {/* S6 — SPONSOR / ENDOWMENT ACTION LAUNCHERS */}
      {(activeContractType === "sponsored" || activeContractType === "endowment") && (
        <section className="p-4 rounded-3 border bg-light shadow-sm">
          {activeContractType === "sponsored" && (
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <h4 className="h6 fw-bold mb-1 text-success">
                  <i className="bi bi-people-fill me-2" aria-hidden="true" />
                  Sponsored Contract Active
                </h4>
                <p className="text-secondary small mb-0">
                  Please enter your verified third-party sponsor details (family member, diaspora relative, or NGO).
                </p>
              </div>
              <button
                type="button"
                className="wm-btn wm-btn--primary"
                onClick={() => setShowSponsorWizard(true)}
              >
                Fill Sponsor Details Form <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            </div>
          )}
          {activeContractType === "endowment" && (
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <h4 className="h6 fw-bold mb-1 text-primary">
                  <i className="bi bi-mortarboard-fill me-2" aria-hidden="true" />
                  Workmo Merit Endowment
                </h4>
                <p className="text-secondary small mb-0">
                  Apply for 100% free flight, visa, and placement financing through the Kenya Youth Endowment fund.
                </p>
              </div>
              <button
                type="button"
                className="wm-btn wm-btn--accent"
                onClick={() => setShowEndowmentWizard(true)}
              >
                Submit Endowment Application <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* S7 — CONFIRM & PROCEED */}
      <section className="bg-white p-4 rounded-3 border shadow-sm d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <span className="wm-label text-primary">Action Ready</span>
          <h4 className="h5 fw-bold mb-1">Lock Contract & Proceed to Apply</h4>
          <p className="text-secondary small mb-0">
            Selected: <strong className="text-dark">{activeContractType.toUpperCase()}</strong> for {selectedJob.title}.
            You will review required travel documents on the next step.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="wm-btn wm-btn--outline"
            onClick={() => setShowSaveConfirm(true)}
            disabled={actions.saveChoice.isPending}
          >
            <i className="bi bi-bookmark me-1" aria-hidden="true" /> Save &amp; Decide Later
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary"
            onClick={() => setShowProceedConfirm(true)}
            disabled={actions.saveChoice.isPending}
          >
            Proceed to Apply <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* S8 — CONTRACT HISTORY */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <span className="wm-label">Audit Trail</span>
            <h3 className="h5 fw-bold mb-0">Previously Chosen Contracts</h3>
          </div>
          <button
            type="button"
            className="wm-btn wm-btn--ghost wm-btn--sm"
            onClick={() => setShowTerms(true)}
          >
            <i className="bi bi-file-text me-1" aria-hidden="true" /> Contract Terms (H-8)
          </button>
        </div>

        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Contract Ref</th>
                <th>Target Job</th>
                <th>Employer</th>
                <th>Contract Type</th>
                <th className="text-end">WORKMO Paid</th>
                <th className="text-end">Worker Paid</th>
                <th>Selected Date (EAT)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id}>
                  <td className="fw-bold wm-num">{h.id}</td>
                  <td>{h.jobTitle}</td>
                  <td className="text-muted small">{h.employerName}</td>
                  <td>
                    <ContractChip type={h.contractType} label={h.contractType} />
                  </td>
                  <td className="text-end wm-money text-primary">{kes(h.workmoCoveredKes)}</td>
                  <td className="text-end wm-money text-warning-emphasis">{kes(h.workerPaidKes)}</td>
                  <td className="wm-num small text-muted">{fmtDateTime(h.chosenAt)}</td>
                  <td>
                    <span className="badge bg-secondary-subtle text-secondary small">
                      {h.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* OVERLAYS & MODALS */}
      <ContractComparisonSheet
        open={showComparison}
        onClose={() => setShowComparison(false)}
        onSelectContract={handleContractSelect}
      />

      <LineItemCostsSheet
        open={showLineCosts}
        onClose={() => setShowLineCosts(false)}
        items={detailedLineCosts}
      />

      <JobSelectorModal
        open={showJobSelector}
        onClose={() => setShowJobSelector(false)}
        savedJobs={savedJobs}
        currentJobId={selectedJob.id}
        onSelect={(job) => {
          router.push(`/app/contracts?job=${job.id}&contract=${activeContractType}`);
        }}
      />

      <RepaymentCalculatorModal
        open={showCalculator}
        onClose={() => setShowCalculator(false)}
        workmoCoveredKes={coverage.workmoCoveredKes}
      />

      <ContractTermsSummaryModal
        open={showTerms}
        onClose={() => setShowTerms(false)}
        contractType={activeContractType}
      />

      <SponsorWizard
        open={showSponsorWizard}
        onClose={() => setShowSponsorWizard(false)}
        job={selectedJob}
        actions={actions}
      />

      <EndowmentWizard
        open={showEndowmentWizard}
        onClose={() => setShowEndowmentWizard(false)}
        job={selectedJob}
        actions={actions}
      />

      <ConfirmDialog
        open={showSaveConfirm}
        onClose={() => setShowSaveConfirm(false)}
        onConfirm={handleSaveDecideLater}
        title="Save Contract to JobBag?"
        body={`Lock ${activeContractType.toUpperCase()} for ${selectedJob.title}. You can resume your application anytime.`}
        confirmLabel="Save Decision"
        pending={actions.saveChoice.isPending}
      />

      <ConfirmDialog
        open={showProceedConfirm}
        onClose={() => setShowProceedConfirm(false)}
        onConfirm={handleProceedApply}
        title="Confirm & Proceed to Application?"
        body={`You are locking ${activeContractType.toUpperCase()} (WORKMO covers ${kes(coverage.workmoCoveredKes)}, you pay ${kes(coverage.workerPaidKes)}). You will proceed to document checklist.`}
        confirmLabel="Confirm & Proceed"
        pending={actions.saveChoice.isPending}
      />
    </div>
  );
}
