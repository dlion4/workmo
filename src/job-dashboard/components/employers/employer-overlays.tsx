"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import type { Employer, EmployerDoc, IssueReport } from "@/job-dashboard/types/employers";

const issueCategories = [
  "Wages or deductions",
  "Hours vs contract",
  "Accommodation condition",
  "Employer abuse / intimidation",
  "Document held by employer",
  "Passport or passport retention",
  "Other",
];

export function ReportIssueWizard({
  open,
  onClose,
  employers,
  preselected,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  employers: Employer[];
  preselected?: string;
  onCreated: (report: IssueReport) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [employerName, setEmployerName] = useState(preselected ?? "");
  const [category, setCategory] = useState("");
  const [urgency, setUrgency] = useState("Standard — respond in 24h");
  const [safeToContact, setSafeToContact] = useState(true);
  const [details, setDetails] = useState("");
  const [when, setWhen] = useState("2025-01-22");
  const [evidence, setEvidence] = useState<string[]>(["Documents from vault"]);
  const [consent, setConsent] = useState(false);
  const [result, setResult] = useState<IssueReport | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setEmployerName(preselected ?? "");
    setCategory("");
    setUrgency("Standard — respond in 24h");
    setSafeToContact(true);
    setDetails("");
    setWhen("2025-01-22");
    setEvidence(["Documents from vault"]);
    setConsent(false);
    setResult(null);
  }, [open, preselected]);

  const canNext = step === 1 ? Boolean(employerName && category) : step === 2 ? details.trim().length >= 30 : consent;

  const submit = async () => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/employers/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employerName, category }),
      });
      const payload = (await response.json()) as { ok: boolean; report?: IssueReport };
      const report: IssueReport =
        payload.report ??
        ({
          id: `iss-${Date.now()}`,
          ref: "WM-ISS-2025-0000",
          employerName,
          category,
          filed: "just now · EAT",
          status: "under-review",
        } satisfies IssueReport);
      setResult(report);
      onCreated(report);
      toast.push(`Case ${report.ref} opened. WORKMO compliance responds within 24h.`, "success");
    } catch {
      toast.push("Case could not be opened. Please use the 24/7 SOS line.", "warn");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleEvidence = (value: string) => {
    setEvidence((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={result ? "Case opened" : "Report an issue with an employer"}
      subtitle={result ? "SOS-adjacent case — handled by WORKMO compliance" : "Three steps. Your identity stays protected."}
      eyebrow="Employer dispute · J-10 linked"
      size="lg"
      footer={
        result ? (
          <>
            <Link href="/app/communications" className="wm-btn wm-btn--outline wm-btn--sm">
              Open case thread
            </Link>
            <Link href="/app/sos" className="wm-btn wm-btn--sos wm-btn--sm">
              Open SOS console
            </Link>
          </>
        ) : (
          <>
            <span className="me-auto wm-muted" style={{ fontSize: "0.75rem" }}>
              Step {step} of 3 · SIMULATED submission in this build
            </span>
            {step > 1 ? (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>
                Back
              </button>
            ) : null}
            {step < 3 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={!canNext} onClick={() => setStep(step + 1)}>
                Continue
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" disabled={!canNext || submitting} onClick={submit}>
                {submitting ? "Opening case…" : "Submit case"}
              </button>
            )}
          </>
        )
      }
    >
      {result ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.3)" }}>
            <div className="wm-label">Case reference</div>
            <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
              {result.ref}
            </div>
            <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>
              {result.employerName} · {result.category} · status {result.status.replace("-", " ")}
            </p>
          </div>
          <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            <li>Case is attached to your timeline (J-11) and communications thread (J-12).</li>
            <li>If you feel unsafe, trigger SOS (J-10) — it is never filed as a complaint.</li>
            <li className="mt-1">
              <span className="wm-sim-badge">SIMULATED</span> No email/SMS was actually sent in this build.
            </li>
          </ul>
        </div>
      ) : (
        <>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {[
              { n: 1, label: "Issue" },
              { n: 2, label: "Details" },
              { n: 3, label: "Consent" },
            ].map((item) => (
              <li key={item.n} className="flex-grow-1">
                <div
                  className="d-flex align-items-center gap-2 p-2 px-3 h-100"
                  style={{
                    borderRadius: 10,
                    border: `1px solid ${step >= item.n ? "var(--brand-primary)" : "var(--border-subtle)"}`,
                    background: step >= item.n ? "rgba(21,101,216,0.06)" : "var(--surface-1)",
                    fontSize: "0.8125rem",
                    fontWeight: 600,
                  }}
                >
                  <span
                    className="wm-num d-grid"
                    style={{
                      width: 20,
                      height: 20,
                      placeItems: "center",
                      borderRadius: 999,
                      fontSize: "0.6875rem",
                      background: step >= item.n ? "var(--brand-primary)" : "var(--surface-3)",
                      color: step >= item.n ? "var(--text-on-primary)" : "var(--text-secondary)",
                    }}
                  >
                    {step > item.n ? "✓" : item.n}
                  </span>
                  {item.label}
                </div>
              </li>
            ))}
          </ol>

          {step === 1 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <label className="wm-label" htmlFor="issue-employer">
                  Employer
                </label>
                <select
                  id="issue-employer"
                  className="form-select mt-1"
                  value={employerName}
                  onChange={(event) => setEmployerName(event.target.value)}
                >
                  <option value="">Select employer</option>
                  {employers.map((employer) => (
                    <option key={employer.id} value={employer.name}>
                      {employer.name} — {employer.country}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="wm-label" htmlFor="issue-category">
                  What is this about?
                </label>
                <select
                  id="issue-category"
                  className="form-select mt-1"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="">Select category</option>
                  {issueCategories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="wm-label">Urgency</span>
                <div className="d-flex flex-column gap-2 mt-1">
                  {["Standard — respond in 24h", "Urgent — I am at risk (SOS review)"].map((option) => (
                    <label key={option} className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
                      <input type="radio" name="urgency" checked={urgency === option} onChange={() => setUrgency(option)} />
                      {option}
                    </label>
                  ))}
                </div>
              </div>
              <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
                <input type="checkbox" checked={safeToContact} onChange={(event) => setSafeToContact(event.target.checked)} />
                It is safe for WORKMO to contact me while at work
              </label>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <label className="wm-label" htmlFor="issue-details">
                  What happened? (min 30 characters)
                </label>
                <textarea
                  id="issue-details"
                  className="form-control mt-1"
                  rows={4}
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  placeholder="Give dates, what was promised and what happened. Keep it factual."
                />
                <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>
                  {details.trim().length}/30 characters minimum
                </div>
              </div>
              <div className="row g-2">
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="issue-when">
                    When did it happen?
                  </label>
                  <input id="issue-when" type="date" className="form-control mt-1" value={when} onChange={(event) => setWhen(event.target.value)} />
                </div>
                <div className="col-12 col-sm-6">
                  <span className="wm-label">Evidence to attach</span>
                  <div className="d-flex flex-wrap gap-2 mt-1">
                    {["Documents from vault", "Photos", "WhatsApp messages", "Witness contact"].map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`wm-btn wm-btn--sm ${evidence.includes(item) ? "wm-btn--primary" : "wm-btn--outline"}`}
                        onClick={() => toggleEvidence(item)}
                        aria-pressed={evidence.includes(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <p className="mb-0 p-2 px-3" style={{ fontSize: "0.75rem", background: "var(--surface-2)", borderRadius: 8 }}>
                <i className="bi bi-info-circle me-1" aria-hidden="true" />
                For immediate danger use the SOS console — it dispatches your agent, family contact and consulate.
              </p>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Case summary</div>
                <div style={{ fontSize: "0.8125rem" }}>
                  <strong>{employerName}</strong> · {category}
                </div>
                <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                  {details}
                </p>
                <div className="d-flex flex-wrap gap-1 mt-2">
                  <span className="wm-chip wm-chip--neutral">{when}</span>
                  {evidence.map((item) => (
                    <span key={item} className="wm-chip" style={chipStyle("--brand-primary")}>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
                <input type="checkbox" className="mt-1" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
                <span>
                  I confirm this report is accurate. WORKMO may share it with the employer and, if needed, the labour authority. False
                  reports can affect my account standing.
                </span>
              </label>
              <p className="mb-0">
                <span className="wm-sim-badge">SIMULATED CASE OPENING</span>
              </p>
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}

export function DocumentViewer({
  open,
  onClose,
  doc,
  employer,
  onSign,
}: {
  open: boolean;
  onClose: () => void;
  doc: EmployerDoc | null;
  employer: Employer | null;
  onSign: () => void;
}) {
  const toast = useToast();
  if (!doc) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={doc.name}
      subtitle={`${employer?.name ?? "Employer"} · issued ${doc.issued}`}
      eyebrow="Document preview"
      size="lg"
      footer={
        <>
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={() => toast.push(`SIMULATED download: ${doc.name}.pdf — no file was created.`, "warn")}
          >
            <i className="bi bi-download" aria-hidden="true" />
            Download PDF
          </button>
          <Link href="/app/documents" className="wm-btn wm-btn--outline wm-btn--sm">
            Send to vault
          </Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onSign}>
            <i className="bi bi-vector-pen" aria-hidden="true" />
            E-sign
          </button>
        </>
      }
    >
      <div
        className="p-4 mx-auto"
        style={{
          maxWidth: 520,
          background: "var(--surface-1)",
          border: "1px solid var(--border-strong)",
          borderRadius: 4,
          boxShadow: "var(--shadow-2)",
          fontFamily: "var(--font-sans)",
        }}
      >
        <div className="d-flex justify-content-between align-items-start mb-3">
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, letterSpacing: "0.04em" }}>WORKMO</div>
            <div className="wm-label">Employer documents</div>
          </div>
          <span className="wm-chip" style={chipStyle("--brand-secondary")}>
            {doc.status}
          </span>
        </div>
        <h3 style={{ fontSize: "1rem" }}>{doc.name}</h3>
        <p className="wm-muted" style={{ fontSize: "0.75rem" }}>
          {employer?.legalEntity} · licence {employer?.license}
        </p>
        <div className="d-flex flex-column gap-2 my-3">
          {[92, 100, 84, 96, 72, 88, 60].map((width, index) => (
            <span key={index} style={{ display: "block", height: 6, width: `${width}%`, background: "var(--surface-3)", borderRadius: 3 }} />
          ))}
        </div>
        <div className="d-flex justify-content-between align-items-end pt-3" style={{ borderTop: "1px dashed var(--border-strong)" }}>
          <div>
            <div className="wm-label">Issued</div>
            <div className="wm-num" style={{ fontSize: "0.75rem" }}>
              {doc.issued}
            </div>
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontStyle: "italic", color: "var(--brand-primary)" }}>{employer?.contactName}</div>
        </div>
        <div className="text-center mt-3" style={{ fontSize: "0.625rem", letterSpacing: "0.16em", color: "var(--text-tertiary)" }}>
          PREVIEW · SIMULATED DOCUMENT · WORKMO VAULT
        </div>
      </div>
    </Overlay>
  );
}

export function EsignModal({
  open,
  onClose,
  title,
  signer = "Oscar Kipkania",
  onSigned,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  signer?: string;
  onSigned: (hash: string) => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(signer);
  const [agreed, setAgreed] = useState(false);
  const [signed, setSigned] = useState(false);

  useEffect(() => {
    if (open) {
      setName(signer);
      setAgreed(false);
      setSigned(false);
    }
  }, [open, signer]);

  const hash = `0x${Array.from({ length: 8 }, () => Math.floor(Math.random() * 16).toString(16)).join("")}`;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="E-sign acknowledgement"
      subtitle={title}
      eyebrow="SIMULATED e-sign"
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
                onSigned(hash);
                toast.push(`SIMULATED signature ${hash} applied. Audit entry added to your timeline.`, "success");
              }}
            >
              <i className="bi bi-vector-pen" aria-hidden="true" />
              Sign document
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
              Signer {name} · {new Date().toLocaleString("en-GB", { timeZone: "Africa/Nairobi" })} EAT
            </div>
          </div>
          <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            Stored in the WORKMO vault with an audit trail. Phase 2 connects a certified e-sign provider.
          </p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="esign-name">
              Full name (as on ID)
            </label>
            <input id="esign-name" className="form-control mt-1" value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div
            className="d-grid"
            style={{
              placeItems: "center",
              height: 120,
              border: "1px dashed var(--border-strong)",
              borderRadius: 10,
              background: "var(--surface-2)",
              fontFamily: "var(--font-display)",
              fontStyle: "italic",
              fontSize: "1.5rem",
              color: name.trim() ? "var(--brand-primary)" : "var(--text-tertiary)",
            }}
          >
            {name.trim() || "Signature preview"}
          </div>
          <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
            <input type="checkbox" className="mt-1" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
            I have read the terms and agree that this electronic acknowledgement has the same effect as a handwritten signature.
          </label>
          <span className="wm-sim-badge">SIMULATED SIGNATURE — NO LEGAL EFFECT</span>
        </div>
      )}
    </Overlay>
  );
}

export function ReviewModal({
  open,
  onClose,
  employer,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  employer: Employer | null;
  onSubmitted: (rating: number, text: string) => void;
}) {
  const toast = useToast();
  const [rating, setRating] = useState(4);
  const [role, setRole] = useState("");
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(true);

  useEffect(() => {
    if (open) {
      setRating(4);
      setRole("");
      setText("");
      setAnonymous(true);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Write a worker review"
      subtitle={employer ? `${employer.name} · ${employer.country}` : undefined}
      eyebrow="Reviews"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={text.trim().length < 20}
            onClick={() => {
              onSubmitted(rating, text.trim());
              toast.push("Review submitted for moderation. Anonymised before publishing.", "success");
              onClose();
            }}
          >
            Submit review
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Your rating</span>
          <div className="d-flex gap-1 mt-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                className="wm-icon-btn"
                aria-label={`Rate ${value} of 5`}
                aria-pressed={rating === value}
                onClick={() => setRating(value)}
                style={{ color: value <= rating ? "var(--brand-accent)" : "var(--text-tertiary)" }}
              >
                <i className={`bi ${value <= rating ? "bi-star-fill" : "bi-star"}`} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="review-role">
            Role you held / were offered
          </label>
          <input
            id="review-role"
            className="form-control mt-1"
            placeholder="e.g. Facilities Technician"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          />
        </div>
        <div>
          <label className="wm-label" htmlFor="review-text">
            Your experience (min 20 characters)
          </label>
          <textarea
            id="review-text"
            className="form-control mt-1"
            rows={4}
            placeholder="Salary timing, accommodation, supervisor support, overtime…"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />
          Publish anonymously (county + role only)
        </label>
      </div>
    </Overlay>
  );
}

export function BrowseJobsModal({
  open,
  onClose,
  employer,
}: {
  open: boolean;
  onClose: () => void;
  employer: Employer | null;
}) {
  if (!employer) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Open jobs from this employer"
      subtitle={`${employer.name} · ${employer.city}, ${employer.country}`}
      eyebrow="J-2 quick preview"
      size="md"
      footer={
        <Link href={`/app/jobs?employer=${employer.slug}`} className="wm-btn wm-btn--primary wm-btn--sm">
          Open in job listings
          <i className="bi bi-arrow-right" aria-hidden="true" />
        </Link>
      }
    >
      <div className="d-flex flex-column gap-2">
        {employer.placementsList.map((placement, index) => (
          <Link
            key={placement.id}
            href={`/app/jobs/job-${employer.slug}-${index + 1}?employer=${employer.slug}`}
            className="d-flex flex-wrap align-items-center gap-2 p-3"
            style={{ border: "1px solid var(--border-subtle)", borderRadius: 12, color: "inherit" }}
          >
            <div className="flex-grow-1">
              <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{placement.role}</div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                {employer.city} · {employer.terms.hoursPerWeek} hrs/week · {employer.terms.contractLength}
              </div>
            </div>
            <div className="text-end">
              <div className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>
                {kes(employer.terms.salaryMin)}
              </div>
              <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                per month from
              </div>
            </div>
            <i className="bi bi-chevron-right" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </Overlay>
  );
}
