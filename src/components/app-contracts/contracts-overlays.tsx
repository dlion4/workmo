"use client";

/* J-5 Contracts overlays — drawers, wizards, modals for comparing contracts,
   configuring customizable line items, applying for sponsorship/endowment,
   calculating repayment, and confirming application proceed. */

import { useState } from "react";
import Link from "@/components/ui/wm-link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ContractType, Job, LineItem } from "@/types";
import type { EndowmentApplicationData, LineCostItem, SponsorApplicationData } from "@/types/app-contracts";
import { Modal } from "@/components/ui/modal";
import { Sheet } from "@/components/ui/sheet";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Wizard, type WizardStep } from "@/components/ui/wizard";
import { ContractChip, RegionChip, SectorChip, SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { CONTRACTS, contractByType } from "@/data/contracts";
import { COUNTIES, PHONE_PATTERN } from "@/data/counties";
import { kes } from "@/data/format";
import type { useContractDashboardActions } from "@/services/hooks";

type ContractActions = ReturnType<typeof useContractDashboardActions>;

/* ---------------- 1 · Contract Comparison Drawer ---------------- */
export function ContractComparisonSheet({
  open,
  onClose,
  onSelectContract,
}: {
  open: boolean;
  onClose: () => void;
  onSelectContract: (type: ContractType) => void;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="All Financing Contracts"
      subtitle="Compare WORKMO's 6 Work-Now-Pay-Later products"
      width="lg"
      footer={
        <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="d-flex flex-column gap-3">
        {CONTRACTS.map((c) => (
          <div
            key={c.type}
            className="p-3 rounded border"
            style={{ borderLeft: `4px solid var(${c.colorVar})` }}
          >
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="fw-bold">{c.label}</span>
              <ContractChip type={c.type} label={c.label} />
            </div>
            <p className="text-secondary small mb-2">{c.tagline}</p>
            <div className="d-flex flex-wrap gap-2 text-secondary small mb-2">
              <span>
                <strong>Rate/Fee:</strong>{" "}
                {c.ratePct !== undefined ? `${c.ratePct}% reducing` : c.feesKes ? kes(c.feesKes) : "None"}
              </span>
              <span>•</span>
              <span>
                <strong>Repayment:</strong> {c.repaymentDefault}
              </span>
            </div>
            <div className="d-flex justify-content-between align-items-center mt-2">
              <span className="text-muted small">Best for: {c.bestFor}</span>
              <button
                type="button"
                className="wm-btn wm-btn--outline wm-btn--sm"
                onClick={() => {
                  onSelectContract(c.type);
                  onClose();
                }}
              >
                Select this <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

/* ---------------- 2 · Line Item Cost Breakdown Drawer ---------------- */
export function LineItemCostsSheet({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: LineCostItem[];
}) {
  const total = items.reduce((acc, i) => acc + i.costKes, 0);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Line Item Cost Breakdown"
      subtitle={`Standard upfront cost schedule (Total: ${kes(total)})`}
      width="md"
      footer={
        <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
          Close
        </button>
      }
    >
      <ul className="list-unstyled d-flex flex-column gap-3 mb-0">
        {items.map((i) => (
          <li key={i.item} className="p-3 rounded border bg-light">
            <div className="d-flex justify-content-between align-items-start mb-1">
              <span className="fw-semibold">
                <i className={`bi ${i.icon} text-primary me-2`} aria-hidden="true" />
                {i.label}
              </span>
              <span className="wm-money fw-bold text-primary">{kes(i.costKes)}</span>
            </div>
            <p className="text-secondary small mb-0">{i.explanation}</p>
          </li>
        ))}
      </ul>
      <div className="mt-3 p-2 bg-white rounded border text-muted small">
        <i className="bi bi-info-circle text-primary me-1" aria-hidden="true" />
        Line items apply before deployment. Depending on your contract choice, WORKMO covers 50% to 100% of these.
      </div>
    </Sheet>
  );
}

/* ---------------- 3 · Sponsor Application Wizard ---------------- */
const sponsorSchema = z.object({
  sponsorName: z.string().min(3, "Enter sponsor full name"),
  sponsorPhone: z.string().regex(PHONE_PATTERN, "Enter valid Kenyan phone number (e.g. 0712345678)"),
  sponsorEmail: z.string().email("Enter valid sponsor email"),
  relationship: z.string().min(2, "Specify relationship to worker"),
  organization: z.string().optional(),
  commitmentAmountKes: z.number().min(10000, "Minimum sponsor pledge is KES 10,000"),
  notes: z.string().optional(),
});

type SponsorFormValues = z.infer<typeof sponsorSchema>;

export function SponsorWizard({
  open,
  onClose,
  job,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  job: Job;
  actions: ContractActions;
}) {
  const toast = useToast();
  const [step, setStep] = useState(0);

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    reset,
    formState: { errors },
  } = useForm<SponsorFormValues>({
    resolver: zodResolver(sponsorSchema),
    defaultValues: {
      sponsorName: "",
      sponsorPhone: "",
      sponsorEmail: "",
      relationship: "Family Member",
      organization: "Personal / Family Sponsor",
      commitmentAmountKes: 246000,
      notes: "",
    },
  });

  const steps: WizardStep[] = [
    {
      id: "sponsor-info",
      label: "Sponsor Info",
      icon: "bi-person-heart",
      validate: () => {
        trigger(["sponsorName", "sponsorPhone", "sponsorEmail", "relationship"]);
        const v = getValues();
        return Boolean(v.sponsorName && v.sponsorPhone && v.sponsorEmail && v.relationship);
      },
      body: (
        <div className="d-flex flex-column gap-3">
          <p className="text-secondary small">
            Enter the details of the individual, company, or NGO financing your placement.
          </p>
          <div>
            <label className="form-label small fw-semibold">Sponsor Full Name / Organization</label>
            <input className="form-control form-control-sm" {...register("sponsorName")} placeholder="e.g. Grace Wambui or St. Luke Church" />
            {errors.sponsorName && <span className="text-danger small">{errors.sponsorName.message}</span>}
          </div>
          <div className="row g-2">
            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold">Sponsor Phone (+254)</label>
              <input className="form-control form-control-sm" {...register("sponsorPhone")} placeholder="0712345678" />
              {errors.sponsorPhone && <span className="text-danger small">{errors.sponsorPhone.message}</span>}
            </div>
            <div className="col-12 col-md-6">
              <label className="form-label small fw-semibold">Sponsor Email</label>
              <input type="email" className="form-control form-control-sm" {...register("sponsorEmail")} placeholder="sponsor@example.com" />
              {errors.sponsorEmail && <span className="text-danger small">{errors.sponsorEmail.message}</span>}
            </div>
          </div>
          <div>
            <label className="form-label small fw-semibold">Relationship to You</label>
            <input className="form-control form-control-sm" {...register("relationship")} placeholder="e.g. Uncle, Church Sponsor, Community Foundation" />
          </div>
        </div>
      ),
    },
    {
      id: "commitment",
      label: "Funding Pledge",
      icon: "bi-cash-coin",
      validate: () => {
        trigger("commitmentAmountKes");
        return (getValues("commitmentAmountKes") || 0) >= 10000;
      },
      body: (
        <div className="d-flex flex-column gap-3">
          <p className="text-secondary small">
            Specify the amount the sponsor commits to settle directly with WORKMO on your behalf.
          </p>
          <div>
            <label className="form-label small fw-semibold">Commitment Amount (KES)</label>
            <input
              type="number"
              className="form-control"
              {...register("commitmentAmountKes", { valueAsNumber: true })}
            />
            {errors.commitmentAmountKes && <span className="text-danger small">{errors.commitmentAmountKes.message}</span>}
          </div>
          <div className="p-3 bg-light rounded border text-secondary small">
            <strong>Standard Placement Cost:</strong> {kes(246000)} for {job.title} in {job.country}.
            If sponsor covers partial, you will have the choice to finance the remainder with WORKMO.
          </div>
          <div>
            <label className="form-label small fw-semibold">Special Notes / Directives (Optional)</label>
            <textarea className="form-control form-control-sm" rows={2} {...register("notes")} placeholder="Any specific requirements or conditions..." />
          </div>
        </div>
      ),
    },
    {
      id: "confirm",
      label: "Review & Submit",
      icon: "bi-check2-circle",
      body: (
        <div className="d-flex flex-column gap-2">
          <div className="alert alert-info py-2 small mb-2">
            <i className="bi bi-shield-check me-1" aria-hidden="true" />
            WORKMO verification team will contact your sponsor to verify fund legitimacy and provide official invoice.
          </div>
          <dl className="row small mb-0">
            <dt className="col-4 text-secondary">Target Job:</dt>
            <dd className="col-8 fw-semibold">{job.title} ({job.country})</dd>
            <dt className="col-4 text-secondary">Sponsor:</dt>
            <dd className="col-8">{getValues("sponsorName")}</dd>
            <dt className="col-4 text-secondary">Contact:</dt>
            <dd className="col-8">{getValues("sponsorPhone")} / {getValues("sponsorEmail")}</dd>
            <dt className="col-4 text-secondary">Pledge:</dt>
            <dd className="col-8 fw-bold text-success">{kes(getValues("commitmentAmountKes") || 0)}</dd>
          </dl>
          <div className="mt-2 text-center text-muted small">
            <SimulatedChip>Phase 1 Simulation · Application filed to mock queue</SimulatedChip>
          </div>
        </div>
      ),
    },
  ];

  const onSubmit = () => {
    const vals = getValues();
    actions.sponsor.mutate(
      {
        jobId: job.id,
        data: {
          ...vals,
          organization: vals.organization || "",
          notes: vals.notes || "",
        },
      },
      {
        onSuccess: (res) => {
          toast.push({
            variant: "sim",
            title: "Sponsor Application Logged",
            body: res.note,
          });
          reset();
          onClose();
        },
      }
    );
  };

  return (
    <Wizard
      open={open}
      onClose={onClose}
      title="Sponsored Contract Application"
      subtitle={`Job: ${job.title}`}
      steps={steps}
      submitLabel="Submit Sponsor Details"
      onSubmit={onSubmit}
      pending={actions.sponsor.isPending}
    />
  );
}

/* ---------------- 4 · Endowment Qualification Wizard ---------------- */
const endowmentSchema = z.object({
  county: z.string().min(2, "Select your home county"),
  motivationStatement: z.string().min(40, "Statement must be at least 40 characters explaining your need and ambitions"),
  annualHouseholdIncomeKes: z.number().min(0),
  academicLevel: z.string().min(2, "Select highest qualification"),
  refereeName: z.string().min(3, "Enter community referee name"),
  refereePhone: z.string().regex(PHONE_PATTERN, "Enter valid Kenyan phone number"),
});

type EndowmentFormValues = z.infer<typeof endowmentSchema>;

export function EndowmentWizard({
  open,
  onClose,
  job,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  job: Job;
  actions: ContractActions;
}) {
  const toast = useToast();

  const {
    register,
    getValues,
    trigger,
    reset,
    formState: { errors },
  } = useForm<EndowmentFormValues>({
    resolver: zodResolver(endowmentSchema),
    defaultValues: {
      county: "Bungoma",
      motivationStatement: "I have trained diligently in vocational skills but lack family resources for international airfare and visa fees. Receiving endowment cover will allow me to provide for 5 siblings.",
      annualHouseholdIncomeKes: 96000,
      academicLevel: "KCSE Certificate",
      refereeName: "Elder Samuel Wanyonyi",
      refereePhone: "0722112233",
    },
  });

  const steps: WizardStep[] = [
    {
      id: "merit",
      label: "Eligibility & County",
      icon: "bi-mortarboard",
      validate: () => {
        trigger(["county", "academicLevel", "annualHouseholdIncomeKes"]);
        const v = getValues();
        return Boolean(v.county && v.academicLevel);
      },
      body: (
        <div className="d-flex flex-column gap-3">
          <p className="text-secondary small">
            The Workmo Endowment gives 100% free placement and travel financing to high-potential youth from underserved regions.
          </p>
          <div>
            <label className="form-label small fw-semibold">Home County</label>
            <select className="form-select form-select-sm" {...register("county")}>
              {COUNTIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label small fw-semibold">Highest Education Level Completed</label>
            <select className="form-select form-select-sm" {...register("academicLevel")}>
              <option value="KCPE Certificate">KCPE Certificate</option>
              <option value="KCSE Certificate">KCSE Certificate</option>
              <option value="Technical / Vocational Diploma">Technical / Vocational Diploma</option>
              <option value="Undergraduate Degree">Undergraduate Degree</option>
            </select>
          </div>
          <div>
            <label className="form-label small fw-semibold">Approximate Annual Household Income (KES)</label>
            <input
              type="number"
              className="form-control form-control-sm"
              {...register("annualHouseholdIncomeKes", { valueAsNumber: true })}
            />
          </div>
        </div>
      ),
    },
    {
      id: "statement",
      label: "Motivation",
      icon: "bi-pen",
      validate: () => {
        trigger("motivationStatement");
        return (getValues("motivationStatement") || "").length >= 40;
      },
      body: (
        <div className="d-flex flex-column gap-2">
          <label className="form-label small fw-semibold">
            Motivation Statement (Min. 40 characters)
          </label>
          <textarea
            className="form-control"
            rows={4}
            {...register("motivationStatement")}
            placeholder="Explain why you qualify for merit endowment assistance and how you plan to pay it forward..."
          />
          {errors.motivationStatement && (
            <span className="text-danger small">{errors.motivationStatement.message}</span>
          )}
          <span className="text-muted small">
            Reviewed by the Independent Endowment Committee in Nairobi.
          </span>
        </div>
      ),
    },
    {
      id: "referee",
      label: "Referee & Verify",
      icon: "bi-shield-check",
      validate: () => {
        trigger(["refereeName", "refereePhone"]);
        const v = getValues();
        return Boolean(v.refereeName && v.refereePhone);
      },
      body: (
        <div className="d-flex flex-column gap-3">
          <p className="text-secondary small">
            Provide a local community leader, chief, pastor, or former teacher who can verify your character.
          </p>
          <div>
            <label className="form-label small fw-semibold">Community Referee Name</label>
            <input className="form-control form-control-sm" {...register("refereeName")} placeholder="e.g. Chief John Makau" />
            {errors.refereeName && <span className="text-danger small">{errors.refereeName.message}</span>}
          </div>
          <div>
            <label className="form-label small fw-semibold">Referee Phone Number</label>
            <input className="form-control form-control-sm" {...register("refereePhone")} placeholder="0722000111" />
            {errors.refereePhone && <span className="text-danger small">{errors.refereePhone.message}</span>}
          </div>
          <div className="text-center pt-2">
            <SimulatedChip>Phase 1 · Instant Qualification Assessment</SimulatedChip>
          </div>
        </div>
      ),
    },
  ];

  const onSubmit = () => {
    const vals = getValues();
    actions.endowment.mutate(
      {
        jobId: job.id,
        data: vals,
      },
      {
        onSuccess: (res) => {
          toast.push({
            variant: "sim",
            title: "Endowment Application Submitted",
            body: res.note,
          });
          reset();
          onClose();
        },
      }
    );
  };

  return (
    <Wizard
      open={open}
      onClose={onClose}
      title="Workmo Endowment Application"
      subtitle={`Merit candidate for: ${job.title}`}
      steps={steps}
      submitLabel="Submit Endowment Application"
      onSubmit={onSubmit}
      pending={actions.endowment.isPending}
    />
  );
}

/* ---------------- 5 · Job Selector Modal ---------------- */
export function JobSelectorModal({
  open,
  onClose,
  savedJobs,
  currentJobId,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  savedJobs: { job: Job; contractType?: ContractType }[];
  currentJobId: string;
  onSelect: (job: Job) => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Select Saved Job from JobBag"
      subtitle="Configure financing contract for any saved position"
      wide
      footer={
        <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="d-flex flex-column gap-2">
        {savedJobs.map(({ job, contractType }) => {
          const isSelected = job.id === currentJobId;
          return (
            <div
              key={job.id}
              className={`p-3 rounded border d-flex justify-content-between align-items-center ${
                isSelected ? "bg-light border-primary" : "bg-white"
              }`}
            >
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <span className="fw-semibold">{job.title}</span>
                  <RegionChip region={job.region} />
                  <SectorChip sector={job.sector} />
                  {contractType && (
                    <span className="badge bg-success-subtle text-success border border-success-subtle small">
                      {contractType}
                    </span>
                  )}
                </div>
                <div className="text-secondary small">
                  {job.city}, {job.country} • Salary: {kes(job.salaryKes)} ({job.salaryNative})
                </div>
              </div>
              <div>
                {isSelected ? (
                  <span className="badge bg-primary px-3 py-2">Active Target</span>
                ) : (
                  <button
                    type="button"
                    className="wm-btn wm-btn--outline wm-btn--sm"
                    onClick={() => {
                      onSelect(job);
                      onClose();
                    }}
                  >
                    Select this job
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/* ---------------- 6 · Repayment Calculator Modal ---------------- */
export function RepaymentCalculatorModal({
  open,
  onClose,
  workmoCoveredKes,
}: {
  open: boolean;
  onClose: () => void;
  workmoCoveredKes: number;
}) {
  const [termMonths, setTermMonths] = useState<number>(18);
  const [interestPct] = useState<number>(10);
  const [monthlySalaryKes, setMonthlySalaryKes] = useState<number>(85000);
  const [paygPct, setPaygPct] = useState<number>(10);

  // Reducing balance fixed instalment
  const monthlyRate = interestPct / 100 / 12;
  const fixedInstalment =
    workmoCoveredKes > 0
      ? Math.round(
          (workmoCoveredKes * monthlyRate * Math.pow(1 + monthlyRate, termMonths)) /
            (Math.pow(1 + monthlyRate, termMonths) - 1)
        )
      : 0;
  const totalRepayableFixed = fixedInstalment * termMonths;

  // PAYG compute
  const paygInstalment = Math.round((monthlySalaryKes * paygPct) / 100);
  const paygEstimatedMonths = paygInstalment > 0 ? Math.ceil(workmoCoveredKes / paygInstalment) : 0;

  // Lump sum 2% bonus
  const lumpSumPayoff = Math.round(workmoCoveredKes * 0.98);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Interactive Repayment Calculator"
      subtitle={`Simulate repayment models for WORKMO Financed: ${kes(workmoCoveredKes)}`}
      wide
      footer={
        <button type="button" className="wm-btn wm-btn--primary" onClick={onClose}>
          Done
        </button>
      }
    >
      <div className="row g-4">
        {/* Model 1: Fixed Term */}
        <div className="col-12 col-md-4">
          <div className="p-3 border rounded h-100 bg-light d-flex flex-column">
            <span className="badge bg-primary-subtle text-primary mb-2 align-self-start">Model A</span>
            <h6 className="fw-bold mb-1">Fixed Term Reducing</h6>
            <p className="text-secondary small mb-3">Equal monthly instalments over set duration.</p>
            <div className="mb-2">
              <label className="form-label small fw-semibold">Term: {termMonths} Months</label>
              <select
                className="form-select form-select-sm"
                value={termMonths}
                onChange={(e) => setTermMonths(Number(e.target.value))}
              >
                <option value={12}>12 Months (1 Year)</option>
                <option value={18}>18 Months (1.5 Years)</option>
                <option value={24}>24 Months (2 Years)</option>
                <option value={36}>36 Months (3 Years)</option>
              </select>
            </div>
            <div className="mt-auto pt-2 border-top">
              <div className="text-muted small">Monthly Instalment:</div>
              <div className="h5 fw-bold text-primary mb-0">{kes(fixedInstalment)}</div>
              <div className="text-muted small">Total: {kes(totalRepayableFixed)}</div>
            </div>
          </div>
        </div>

        {/* Model 2: PAYG */}
        <div className="col-12 col-md-4">
          <div className="p-3 border rounded h-100 bg-light d-flex flex-column">
            <span className="badge bg-warning-subtle text-warning-emphasis mb-2 align-self-start">Model B</span>
            <h6 className="fw-bold mb-1">Pay-As-You-Go (%)</h6>
            <p className="text-secondary small mb-3">Flexible deduction linked to monthly salary.</p>
            <div className="mb-2">
              <label className="form-label small fw-semibold">Deduction: {paygPct}% of Salary</label>
              <input
                type="range"
                className="form-range"
                min={5}
                max={25}
                step={1}
                value={paygPct}
                onChange={(e) => setPaygPct(Number(e.target.value))}
              />
            </div>
            <div className="mb-2">
              <label className="form-label small fw-semibold">Estimated Salary (KES)</label>
              <input
                type="number"
                className="form-control form-control-sm"
                value={monthlySalaryKes}
                onChange={(e) => setMonthlySalaryKes(Number(e.target.value))}
              />
            </div>
            <div className="mt-auto pt-2 border-top">
              <div className="text-muted small">Deducted per Month:</div>
              <div className="h5 fw-bold text-success mb-0">{kes(paygInstalment)}</div>
              <div className="text-muted small">Est. ~{paygEstimatedMonths} months to clear</div>
            </div>
          </div>
        </div>

        {/* Model 3: Lump Sum Bonus */}
        <div className="col-12 col-md-4">
          <div className="p-3 border rounded h-100 bg-light d-flex flex-column">
            <span className="badge bg-success-subtle text-success mb-2 align-self-start">Model C</span>
            <h6 className="fw-bold mb-1">Lump Sum Early Clear</h6>
            <p className="text-secondary small mb-3">Pay early and receive 2% cash bonus back.</p>
            <div className="p-2 bg-white rounded border mb-3 small">
              Early payoff bonus applied: <strong>-2%</strong> instant discount.
            </div>
            <div className="mt-auto pt-2 border-top">
              <div className="text-muted small">Discounted Payoff:</div>
              <div className="h5 fw-bold text-primary mb-0">{kes(lumpSumPayoff)}</div>
              <div className="text-success small fw-semibold">Save {kes(workmoCoveredKes - lumpSumPayoff)} instantly</div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------------- 7 · Terms of Contract Modal (H-8 Summary) ---------------- */
export function ContractTermsSummaryModal({
  open,
  onClose,
  contractType,
}: {
  open: boolean;
  onClose: () => void;
  contractType: ContractType;
}) {
  const contract = CONTRACTS.find((c) => c.type === contractType) || CONTRACTS[0];
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${contract.label} · Terms & Clauses`}
      subtitle="Standard legal covenants per workmoMO.md §15"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
            Close
          </button>
          <Link href="/terms" className="wm-btn wm-btn--outline">
            Full Terms (H-8)
          </Link>
        </>
      }
    >
      <div className="d-flex flex-column gap-3 small">
        <div className="p-3 bg-light rounded border">
          <h6 className="fw-bold mb-1">Repayment Trigger (EAT):</h6>
          <p className="text-secondary mb-0">
            Repayment schedule is initiated solely upon verification of first monthly wage remittance in the destination country. No deductions occur while awaiting embassy permits or air transit.
          </p>
        </div>
        <div className="p-3 bg-light rounded border">
          <h6 className="fw-bold mb-1">Passports & Document Rights:</h6>
          <p className="text-secondary mb-0">
            Workers retain physical possession of international passports and national ID at all times. Neither WORKMO nor foreign employers are authorized to retain original credentials.
          </p>
        </div>
        <div className="p-3 bg-light rounded border">
          <h6 className="fw-bold mb-1">Default & Restructuring Protections:</h6>
          <p className="text-secondary mb-0">
            In the event of verified medical incapacity, host nation repatriation, or geopolitical disruption, repayment pauses under the SOS Fund protocol without predatory compound penalty interest.
          </p>
        </div>
      </div>
    </Modal>
  );
}
