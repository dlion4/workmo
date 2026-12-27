"use client";

import { useEffect, useState } from "react";
import Link from "@/compat/link";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import { coverLines, LOCAL_REPAY_MONTHS, type LocalLoan } from "@/job-dashboard/data/local-jobs";

/* Filters drawer ---------------------------------------------------- */
export function FilterModal({
  open,
  onClose,
  county,
  sector,
  coverOnly,
  onChange,
  onReset,
  resultCount,
}: {
  open: boolean;
  onClose: () => void;
  county: string;
  sector: string;
  coverOnly: boolean;
  onChange: (values: { county: string; sector: string; coverOnly: boolean }) => void;
  onReset: () => void;
  resultCount: number;
}) {
  const [draftCounty, setDraftCounty] = useState(county);
  const [draftSector, setDraftSector] = useState(sector);
  const [draftCover, setDraftCover] = useState(coverOnly);

  useEffect(() => {
    if (open) {
      setDraftCounty(county);
      setDraftSector(sector);
      setDraftCover(coverOnly);
    }
  }, [open, county, sector, coverOnly]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Filter local roles"
      subtitle="Counties, sectors and first-month cover eligibility."
      eyebrow="Filters"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onReset}>
            Reset
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onChange({ county: draftCounty, sector: draftSector, coverOnly: draftCover });
              onClose();
            }}
          >
            Show {resultCount} roles
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="lj-county">
            County
          </label>
          <select id="lj-county" className="form-select mt-1" value={draftCounty} onChange={(event) => setDraftCounty(event.target.value)}>
            {["All counties", "Bungoma", "Kakamega", "Kiambu", "Kisumu", "Machakos", "Mombasa", "Nairobi", "Nakuru", "Trans-Nzoia", "Uasin Gishu"].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="lj-sector">
            Sector
          </label>
          <select id="lj-sector" className="form-select mt-1" value={draftSector} onChange={(event) => setDraftSector(event.target.value)}>
            {["All sectors", "Driver", "Logistics", "Security", "Domestic", "Agriculture", "Hospitality", "Sales", "Construction", "Healthcare", "Manufacturing", "Administration", "Customer support"].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.875rem" }}>
          <input type="checkbox" checked={draftCover} onChange={(event) => setDraftCover(event.target.checked)} />
          First-month-cover eligible only
        </label>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label mb-1">Who qualifies</div>
          <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            Kenyan workers with complete KYC, no missed WORKMO instalment, and a confirmed employer. We check all five factors before
            approving cover.
          </p>
        </div>
      </div>
    </Overlay>
  );
}

/* Sort + display ---------------------------------------------------- */
export function SortModal({
  open,
  onClose,
  sort,
  onSort,
  perPage,
  onPerPage,
}: {
  open: boolean;
  onClose: () => void;
  sort: string;
  onSort: (value: string) => void;
  perPage: number;
  onPerPage: (value: number) => void;
}) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Sort &amp; display"
      subtitle="Ordering and density for the local roles grid."
      eyebrow="Display"
      size="sm"
      footer={
        <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>
          Done
        </button>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Sort by</span>
          <div className="d-flex flex-column gap-1 mt-1">
            {[
              { value: "newest", label: "Newest first" },
              { value: "salary", label: "Highest salary" },
              { value: "cover", label: "Highest cover cap" },
              { value: "county", label: "County A–Z" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                className={`wm-btn wm-btn--sm ${sort === option.value ? "wm-btn--primary" : "wm-btn--outline"} justify-content-start`}
                onClick={() => onSort(option.value)}
                aria-pressed={sort === option.value}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label">Cards per row</span>
          <div className="d-flex gap-2 mt-1">
            {[6, 9, 12].map((size) => (
              <button
                key={size}
                type="button"
                className={`wm-btn wm-btn--sm ${perPage === size ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => onPerPage(size)}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Overlay>
  );
}

/* Save search ------------------------------------------------------- */
export function SaveSearchModal({
  open,
  onClose,
  county,
  sector,
}: {
  open: boolean;
  onClose: () => void;
  county: string;
  sector: string;
}) {
  const toast = useToast();
  const [name, setName] = useState("Local roles — cover eligible");
  const [channels, setChannels] = useState<string[]>(["In-app", "WhatsApp"]);

  useEffect(() => {
    if (open) {
      setName(`Local roles — ${county === "All counties" ? "all counties" : county}`);
      setChannels(["In-app", "WhatsApp"]);
    }
  }, [open, county]);

  const toggle = (channel: string) =>
    setChannels((current) => (current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Save this search"
      subtitle="We alert you when a matching local role opens."
      eyebrow="Saved searches"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={name.trim().length < 3}
            onClick={() => {
              toast.push("Search saved. Alerts are SIMULATED in this build.", "success");
              onClose();
            }}
          >
            Save search
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="lj-search-name">
            Name
          </label>
          <input id="lj-search-name" className="form-control mt-1" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip" style={chipStyle("--region-local")}>
            {county}
          </span>
          <span className="wm-chip" style={chipStyle("--contract-local-first")}>
            {sector}
          </span>
        </div>
        <div>
          <span className="wm-label">Alert channels</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["In-app", "WhatsApp", "SMS", "Email"].map((channel) => (
              <button
                key={channel}
                type="button"
                className={`wm-btn wm-btn--sm ${channels.includes(channel) ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => toggle(channel)}
                aria-pressed={channels.includes(channel)}
              >
                {channel}
              </button>
            ))}
          </div>
        </div>
        <span className="wm-sim-badge">SIMULATED ALERTS</span>
      </div>
    </Overlay>
  );
}

/* Coverage preview -------------------------------------------------- */
export function CoveragePreviewModal({
  open,
  onClose,
  amount,
  cap,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  amount: number;
  cap: number;
  onApply: () => void;
}) {
  const monthly = Math.round(amount / LOCAL_REPAY_MONTHS);
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="What first-month cover includes"
      subtitle="Line items, caps and how the 3-month repayment is calculated."
      eyebrow="Contract · Local First-Month"
      size="lg"
      footer={
        <>
          <Link href="/app/contracts" className="wm-btn wm-btn--outline wm-btn--sm">
            Compare contracts
          </Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onApply}>
            Apply with {kes(amount)}
          </button>
        </>
      }
    >
      <div className="row g-3 mb-3">
        <div className="col-4">
          <div className="wm-card p-2 px-3">
            <div className="wm-label">Cover cap</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>
              {kes(cap)}
            </div>
          </div>
        </div>
        <div className="col-4">
          <div className="wm-card p-2 px-3">
            <div className="wm-label">Monthly</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>
              {kes(monthly)}
            </div>
          </div>
        </div>
        <div className="col-4">
          <div className="wm-card p-2 px-3">
            <div className="wm-label">Interest</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>
              0%
            </div>
          </div>
        </div>
      </div>
      <div className="d-flex flex-column gap-2 mb-3">
        {coverLines.map((line) => (
          <div key={line.key} className="d-flex flex-wrap align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <i className={`bi ${line.icon}`} aria-hidden="true" style={{ color: "var(--contract-local-first)" }} />
            <span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{line.label}</span>
            <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
              {line.detail}
            </span>
            <span className="wm-chip wm-chip--neutral ms-auto">{line.note}</span>
          </div>
        ))}
      </div>
      <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
        <div className="wm-label mb-1">Eligibility</div>
        <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
          Standard KYC plus the five local-cover factors: identity, references, expense legitimacy, prior defaults and employer
          confirmation. Cover is released only after approval.
        </p>
      </div>
    </Overlay>
  );
}

/* Terms + consent ---------------------------------------------------- */
export function TermsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="First-month cover terms"
      subtitle="The agreement you accept when you apply."
      eyebrow="Terms"
      size="md"
      footer={
        <Link href="/policies" className="wm-btn wm-btn--primary wm-btn--sm">
          Read full policies
        </Link>
      }
    >
      <ol className="mb-0 ps-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", lineHeight: 1.7 }}>
        <li>WORKMO advances the approved first-month cover once verification is complete and the employer confirms the role.</li>
        <li>Repayment starts in month 2 as 3 equal monthly instalments, collected from your linked account or salary.</li>
        <li>No interest and no arrangement fee is charged on the local first-month cover.</li>
        <li>If you leave the role in month 1, nothing is owed. After month 1 begins, a hardship review can reschedule your instalments.</li>
        <li>One extension of up to 3 months is available if you have no missed instalment on any WORKMO loan.</li>
        <li>False details in the application pause the application and may affect future eligibility.</li>
      </ol>
    </Overlay>
  );
}

/* Pay instalment ---------------------------------------------------- */
export function PayInstalmentModal({
  open,
  onClose,
  loan,
}: {
  open: boolean;
  onClose: () => void;
  loan: LocalLoan | null;
}) {
  const toast = useToast();
  const [method, setMethod] = useState("M-Pesa (STK)");
  const [phone, setPhone] = useState("+254 712 345 678");
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (open) {
      setMethod("M-Pesa (STK)");
      setPhone("+254 712 345 678");
      setConfirm(false);
    }
  }, [open]);

  if (!loan) return null;
  const due = Math.max(0, loan.monthly * (loan.termMonths - loan.instalmentsPaid));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Pay your instalment"
      subtitle={`${loan.jobTitle} · ${loan.employer}`}
      eyebrow="Repayment"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={!confirm}
            onClick={() => {
              toast.push(`SIMULATED STK push of ${kes(due)} to ${phone}. No money was deducted.`, "warn");
              onClose();
            }}
          >
            Pay {kes(due)}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card p-3" style={{ background: "rgba(14,165,233,0.07)", borderColor: "rgba(14,165,233,0.3)" }}>
          <div className="wm-label">Amount due now</div>
          <div className="wm-num" style={{ fontSize: "1.5rem", fontWeight: 700 }}>
            {kes(due)}
          </div>
          <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
            {loan.instalmentsPaid} of {loan.termMonths} instalments paid · next due {loan.nextDue}
          </div>
        </div>
        <div>
          <span className="wm-label">Pay with</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["M-Pesa (STK)", "Bank transfer", "Wallet", "Virtual account"].map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${method === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setMethod(option)}
                aria-pressed={method === option}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="pay-phone">
            {method === "M-Pesa (STK)" ? "M-Pesa number" : "Account number"}
          </label>
          <input id="pay-phone" className="form-control mt-1" value={phone} onChange={(event) => setPhone(event.target.value)} />
        </div>
        <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" className="mt-1" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
          I authorise WORKMO to collect {kes(due)} from my linked account.
        </label>
        <span className="wm-sim-badge">SIMULATED PAYMENT</span>
      </div>
    </Overlay>
  );
}

/* Repayment options -------------------------------------------------- */
export function RepaymentOptionsModal({
  open,
  onClose,
  loan,
}: {
  open: boolean;
  onClose: () => void;
  loan: LocalLoan | null;
}) {
  const toast = useToast();
  const [option, setOption] = useState("fixed");

  useEffect(() => {
    if (open) setOption("fixed");
  }, [open]);

  if (!loan) return null;
  const remaining = loan.monthly * (loan.termMonths - loan.instalmentsPaid);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Repayment options"
      subtitle={`${loan.jobTitle} · ${kes(remaining)} remaining`}
      eyebrow="Finance"
      size="md"
      footer={
        <button
          type="button"
          className="wm-btn wm-btn--primary wm-btn--sm"
          onClick={() => {
            toast.push(
              option === "lump"
                ? `SIMULATED lump-sum of ${kes(remaining)} scheduled. No debit was made.`
                : "SIMULATED switch to pay-as-you-go. No change was made to your schedule.",
              "warn",
            );
            onClose();
          }}
        >
          Apply option
        </button>
      }
    >
      <div className="d-flex flex-column gap-2">
        {[
          { key: "fixed", label: "Fixed — 3 equal instalments", detail: `${kes(loan.monthly)} per month until cleared.` },
          { key: "payg", label: "Pay-as-you-go", detail: "Pay what you can each month; the schedule stretches to 6 months." },
          { key: "lump", label: "Lump sum now", detail: `Clear the remaining ${kes(remaining)} in one payment.` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            className={`wm-btn wm-btn--sm justify-content-start ${option === item.key ? "wm-btn--primary" : "wm-btn--outline"}`}
            style={{ height: "auto", padding: "10px 12px", textAlign: "left", flexDirection: "column", alignItems: "flex-start" }}
            onClick={() => setOption(item.key)}
            aria-pressed={option === item.key}
          >
            <span style={{ fontWeight: 600 }}>{item.label}</span>
            <span style={{ fontSize: "0.75rem", opacity: 0.85 }}>{item.detail}</span>
          </button>
        ))}
        <Link href="/finance/repayment" className="wm-btn wm-btn--ghost wm-btn--sm mt-1 px-0">
          Open full repayment plan
          <i className="bi bi-arrow-right" aria-hidden="true" />
        </Link>
      </div>
    </Overlay>
  );
}

/* Extend term -------------------------------------------------------- */
export function ExtendModal({
  open,
  onClose,
  loan,
}: {
  open: boolean;
  onClose: () => void;
  loan: LocalLoan | null;
}) {
  const toast = useToast();
  const [months, setMonths] = useState(3);
  const [reason, setReason] = useState("My employer reduced shift days this month, so my income is lower than usual.");
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (open) {
      setMonths(3);
      setReason("My employer reduced shift days this month, so my income is lower than usual.");
      setConfirmed(false);
    }
  }, [open]);

  if (!loan) return null;
  const remaining = loan.monthly * (loan.termMonths - loan.instalmentsPaid);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Request an extension"
      subtitle={`${loan.jobTitle} · ${kes(remaining)} remaining`}
      eyebrow="Hardship review"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={!confirmed || reason.trim().length < 20}
            onClick={() => {
              toast.push(`Extension request for ${months} month(s) logged (SIMULATED). A case handler replies within one working day.`, "success");
              onClose();
            }}
          >
            Send request
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Eligibility</div>
          <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            One extension of up to 3 extra months is available when there is no missed instalment on any WORKMO loan. Your record stays
            clean during the extension.
          </p>
        </div>
        <div>
          <span className="wm-label">Extra months</span>
          <div className="d-flex gap-2 mt-1">
            {[1, 2, 3].map((value) => (
              <button
                key={value}
                type="button"
                className={`wm-btn wm-btn--sm ${months === value ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setMonths(value)}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="extend-reason">
            Reason (min 20 characters)
          </label>
          <textarea id="extend-reason" className="form-control mt-1" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" className="mt-1" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          I will keep paying my instalment while the extension is reviewed.
        </label>
      </div>
    </Overlay>
  );
}

/* Early exit --------------------------------------------------------- */
export function EarlyExitModal({
  open,
  onClose,
  loan,
}: {
  open: boolean;
  onClose: () => void;
  loan: LocalLoan | null;
}) {
  const toast = useToast();
  const [option, setOption] = useState("leave-month-1");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setOption("leave-month-1");
      setNote("");
    }
  }, [open]);

  if (!loan) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Leaving the job early"
      subtitle="What happens to the cover if you stop before the contract ends."
      eyebrow="Exit plan"
      size="md"
      footer={
        <button
          type="button"
          className="wm-btn wm-btn--primary wm-btn--sm"
          onClick={() => {
            toast.push(
              option === "leave-month-1"
                ? "SIMULATED exit logged — month 1 covered, nothing owed. No repayment was cancelled."
                : "SIMULATED hardship review opened. Remaining instalments stay pending until a handler replies.",
              "warn",
            );
            onClose();
          }}
        >
          {option === "leave-month-1" ? "Confirm exit" : "Open hardship review"}
        </button>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-column gap-2">
          {[
            { key: "leave-month-1", label: "I leave during month 1", detail: "Repayment starts in month 2 — you owe nothing." },
            { key: "leave-month-2", label: "I leave after month 1", detail: "Remaining instalments apply; a hardship review can reschedule them." },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              className={`wm-btn wm-btn--sm justify-content-start ${option === item.key ? "wm-btn--primary" : "wm-btn--outline"}`}
              style={{ height: "auto", padding: "10px 12px", textAlign: "left", flexDirection: "column", alignItems: "flex-start" }}
              onClick={() => setOption(item.key)}
              aria-pressed={option === item.key}
            >
              <span style={{ fontWeight: 600 }}>{item.label}</span>
              <span style={{ fontSize: "0.75rem", opacity: 0.85 }}>{item.detail}</span>
            </button>
          ))}
        </div>
        <div>
          <label className="wm-label" htmlFor="exit-note">
            Note for your case handler (optional)
          </label>
          <textarea
            id="exit-note"
            className="form-control mt-1"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="e.g. Employer reduced shifts and closed one line."
          />
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          Leaving a role is not a default. Exits are recorded on your timeline and reviewed with your case handler.
        </p>
      </div>
    </Overlay>
  );
}

/* Upload evidence ---------------------------------------------------- */
export function EvidenceModal({
  open,
  onClose,
  applicationRef,
}: {
  open: boolean;
  onClose: () => void;
  applicationRef: string;
}) {
  const toast = useToast();
  const [files, setFiles] = useState<string[]>([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setFiles([]);
      setNote("");
    }
  }, [open]);

  const options = ["Rental agreement", "Transport receipt", "Payslip", "Bank statement", "Utility bill", "Photo of work gear"];

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Add supporting evidence"
      subtitle={`${applicationRef} · verifier sees these instantly`}
      eyebrow="Documents"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={files.length === 0}
            onClick={() => {
              toast.push(`${files.length} document(s) attached to ${applicationRef} (SIMULATED upload).`, "success");
              onClose();
            }}
          >
            Attach {files.length || ""}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              className={`wm-btn wm-btn--sm ${files.includes(option) ? "wm-btn--primary" : "wm-btn--outline"}`}
              onClick={() =>
                setFiles((current) => (current.includes(option) ? current.filter((item) => item !== option) : [...current, option]))
              }
              aria-pressed={files.includes(option)}
            >
              <i className="bi bi-paperclip" aria-hidden="true" />
              {option}
            </button>
          ))}
        </div>
        <div>
          <label className="wm-label" htmlFor="evidence-note">
            Note to the verifier
          </label>
          <textarea id="evidence-note" className="form-control mt-1" rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          Files go to the WORKMO vault (J-7). Employers never see your identity documents.
        </p>
      </div>
    </Overlay>
  );
}

/* Ask WORKMO --------------------------------------------------------- */
export function AskWorkmoModal({
  open,
  onClose,
  context,
}: {
  open: boolean;
  onClose: () => void;
  context: string;
}) {
  const toast = useToast();
  const [message, setMessage] = useState("");
  const [channel, setChannel] = useState("WhatsApp");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (open) {
      setMessage("");
      setSent(false);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Ask a WORKMO case handler"
      subtitle={context}
      eyebrow="Support"
      size="md"
      footer={
        sent ? (
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>
            Done
          </button>
        ) : (
          <>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              disabled={message.trim().length < 10}
              onClick={() => {
                setSent(true);
                toast.push(`Message queued via ${channel} (SIMULATED — nothing was sent).`, "warn");
              }}
            >
              Send message
            </button>
          </>
        )
      }
    >
      {sent ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.3)" }}>
            <div className="wm-label">Case opened</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>
              WM-CS-2025-{Math.floor(1000 + Math.random() * 8999)}
            </div>
            <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>
              A case handler replies within 24h (SIMULATED). For urgent danger, use the SOS console.
            </p>
          </div>
          <Link href="/app/communications" className="wm-btn wm-btn--outline wm-btn--sm align-self-start">
            Open communications
          </Link>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          <div>
            <span className="wm-label">Reply via</span>
            <div className="d-flex flex-wrap gap-2 mt-1">
              {["WhatsApp", "SMS", "Email", "In-app chat"].map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`wm-btn wm-btn--sm ${channel === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                  onClick={() => setChannel(option)}
                  aria-pressed={channel === option}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="wm-label" htmlFor="ask-message">
              Your question (min 10 characters)
            </label>
            <textarea
              id="ask-message"
              className="form-control mt-1"
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="e.g. Can my transport line be raised if I move from Bungoma to Nairobi?"
            />
          </div>
          <span className="wm-sim-badge">SIMULATED MESSAGE</span>
        </div>
      )}
    </Overlay>
  );
}

/* Share -------------------------------------------------------------- */
export function ShareModal({ open, onClose, title }: { open: boolean; onClose: () => void; title: string }) {
  const toast = useToast();
  const [channel, setChannel] = useState("WhatsApp");
  const link = `https://workmo.co.ke/app/local-jobs?role=${title.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Share this role"
      subtitle={title}
      eyebrow="Share"
      size="sm"
      footer={
        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {["WhatsApp", "SMS", "Email", "Copy link"].map((option) => (
            <button
              key={option}
              type="button"
              className={`wm-btn wm-btn--sm ${channel === option ? "wm-btn--primary" : "wm-btn--outline"}`}
              onClick={() => setChannel(option)}
            >
              {option}
            </button>
          ))}
        </div>
        <div className="wm-num p-2 px-3" style={{ background: "var(--surface-2)", borderRadius: 8, fontSize: "0.75rem", wordBreak: "break-all" }}>
          {link}
        </div>
        <button
          type="button"
          className="wm-btn wm-btn--primary wm-btn--sm"
          onClick={async () => {
            if (channel === "Copy link" && typeof navigator !== "undefined" && navigator.clipboard) {
              try {
                await navigator.clipboard.writeText(link);
                toast.push("Link copied to clipboard.", "success");
              } catch {
                toast.push("Copy blocked by the browser — select the link above.", "warn");
              }
              return;
            }
            toast.push(`SIMULATED share via ${channel}. Nothing was sent.`, "warn");
          }}
        >
          <i className="bi bi-send" aria-hidden="true" />
          {channel === "Copy link" ? "Copy link" : `Share via ${channel}`}
        </button>
      </div>
    </Overlay>
  );
}

/* Employer confirmation request -------------------------------------- */
export function EmployerConfirmModal({
  open,
  onClose,
  jobTitle,
  employer,
}: {
  open: boolean;
  onClose: () => void;
  jobTitle: string;
  employer: string;
}) {
  const toast = useToast();
  const [channel, setChannel] = useState("Email + call");
  const [note, setNote] = useState("Please confirm the role, start date and monthly salary in writing.");

  useEffect(() => {
    if (open) {
      setChannel("Email + call");
      setNote("Please confirm the role, start date and monthly salary in writing.");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Request employer confirmation"
      subtitle={`${jobTitle} · ${employer}`}
      eyebrow="Verification factor"
      size="sm"
      footer={
        <button
          type="button"
          className="wm-btn wm-btn--primary wm-btn--sm"
          onClick={() => {
            toast.push(`Confirmation request sent to ${employer} via ${channel} (SIMULATED).`, "success");
            onClose();
          }}
        >
          Send request
        </button>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Channel</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["Email + call", "Email", "WhatsApp", "Portal"].map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${channel === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setChannel(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="confirm-note">
            Message
          </label>
          <textarea id="confirm-note" className="form-control mt-1" rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          We call the employer on a number held on file — never a number supplied by an applicant.
        </p>
      </div>
    </Overlay>
  );
}

/* E-sign the local cover agreement ----------------------------------- */
export function LocalAgreementModal({
  open,
  onClose,
  jobTitle,
  amount,
}: {
  open: boolean;
  onClose: () => void;
  jobTitle: string;
  amount: number;
}) {
  const toast = useToast();
  const [name, setName] = useState("Oscar Kipkania");
  const [agreed, setAgreed] = useState(false);
  const [signed, setSigned] = useState(false);
  const hash = `0x${Array.from({ length: 8 }, () => Math.floor(Math.random() * 16).toString(16)).join("")}`;

  useEffect(() => {
    if (open) {
      setName("Oscar Kipkania");
      setAgreed(false);
      setSigned(false);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="First-month cover agreement"
      subtitle={`${jobTitle} · ${kes(amount)}`}
      eyebrow="E-sign · SIMULATED"
      size="md"
      footer={
        signed ? (
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>
            Done
          </button>
        ) : (
          <>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              disabled={!agreed || name.trim().length < 3}
              onClick={() => {
                setSigned(true);
                toast.push(`SIMULATED signature ${hash} applied. Audit entry added to your timeline.`, "success");
              }}
            >
              <i className="bi bi-vector-pen" aria-hidden="true" />
              Sign agreement
            </button>
          </>
        )
      }
    >
      {signed ? (
        <div className="d-flex flex-column gap-2">
          <div className="wm-card p-3" style={{ background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.3)" }}>
            <div className="wm-label">Signature hash</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>
              {hash}
            </div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
              Signer {name} · EAT timestamp recorded
            </div>
          </div>
          <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            Stored in the WORKMO vault with an audit trail. Phase 2 connects a certified e-sign provider.
          </p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Agreement summary</div>
            <ul className="mb-0 ps-3 mt-1" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              <li>Cover of {kes(amount)} disbursed once verification clears.</li>
              <li>3 equal instalments from month 2, 0% interest.</li>
              <li>Repayment collected from your linked account or salary.</li>
            </ul>
          </div>
          <div>
            <label className="wm-label" htmlFor="agree-name">
              Full name (as on ID)
            </label>
            <input id="agree-name" className="form-control mt-1" value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div
            className="d-grid"
            style={{
              placeItems: "center",
              height: 110,
              border: "1px dashed var(--border-strong)",
              borderRadius: 10,
              background: "var(--surface-2)",
              fontFamily: "var(--font-display)",
              fontStyle: "italic",
              fontSize: "1.4rem",
              color: name.trim() ? "var(--brand-primary)" : "var(--text-tertiary)",
            }}
          >
            {name.trim() || "Signature preview"}
          </div>
          <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
            <input type="checkbox" className="mt-1" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
            I accept the first-month cover terms and the repayment schedule.
          </label>
          <span className="wm-sim-badge">SIMULATED SIGNATURE — NO LEGAL EFFECT</span>
        </div>
      )}
    </Overlay>
  );
}
