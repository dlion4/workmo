"use client";

import { useEffect, useState } from "react";
import Link from "@/compat/link";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import { fundState, pastRepatriations, type Repatriation, type SosCategory, type SosIncident } from "@/job-dashboard/data/sos";

/* Live comms thread --------------------------------------------------- */
export function CommsThreadModal({
  open,
  onClose,
  incident,
}: {
  open: boolean;
  onClose: () => void;
  incident: SosIncident | null;
}) {
  const toast = useToast();
  const [channel, setChannel] = useState("WhatsApp");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setMessage("");
      setSent([]);
      setChannel("WhatsApp");
    }
  }, [open]);

  if (!incident) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Live incident thread"
      subtitle={`${incident.ref} · ${incident.agent} · ${incident.agentDesk}`}
      eyebrow="Comms · J-12 linked"
      kind="drawer"
      footer={
        <>
          <Link href="/app/communications" className="wm-btn wm-btn--ghost wm-btn--sm">
            Full comms
          </Link>
          <button
            type="button"
            className="wm-btn wm-btn--sos wm-btn--sm"
            disabled={message.trim().length < 3}
            onClick={() => {
              setSent((current) => [...current, message.trim()]);
              setMessage("");
              toast.push(`Message queued via ${channel} (SIMULATED — nothing was sent).`, "warn");
            }}
          >
            <i className="bi bi-send" aria-hidden="true" />
            Send
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {["WhatsApp", "SMS", "In-app"].map((option) => (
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
          <span className="wm-sim-badge ms-auto">SIMULATED</span>
        </div>

        <div className="d-flex flex-column gap-2">
          {[
            { who: "WORKMO SOS ops", text: "Incident received. Stay where you are unless it is unsafe.", at: incident.started },
            { who: incident.agent, text: "I am en route. Keep your phone silent.", at: incident.started },
            { who: "You", text: "Understood. I am hidden in the back room.", at: incident.started },
            ...sent.map((text) => ({ who: "You", text, at: "just now · EAT" })),
          ].map((item, index) => (
            <div
              key={index}
              className="p-2 px-3"
              style={{
                border: "1px solid var(--border-subtle)",
                borderRadius: 10,
                background: item.who === "You" ? "rgba(21,101,216,0.05)" : "var(--surface-2)",
                marginLeft: item.who === "You" ? 24 : 0,
              }}
            >
              <div className="d-flex justify-content-between gap-2">
                <strong style={{ fontSize: "0.75rem" }}>{item.who}</strong>
                <span className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                  {item.at}
                </span>
              </div>
              <div style={{ fontSize: "0.8125rem" }}>{item.text}</div>
            </div>
          ))}
        </div>

        <div>
          <label className="wm-label" htmlFor="thread-message">
            Your message
          </label>
          <textarea
            id="thread-message"
            className="form-control mt-1"
            rows={3}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="e.g. The gate is locked from outside. Send someone to Exit 10."
          />
        </div>
        <div className="d-flex flex-wrap gap-2">
          {["I am safe", "Send help now", "Do not call — message only", "Send transport"].map((chip) => (
            <button key={chip} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setMessage(chip)}>
              + {chip}
            </button>
          ))}
        </div>
      </div>
    </Overlay>
  );
}

/* Repatriation status -------------------------------------------------- */
export function RepatriationModal({
  open,
  onClose,
  record,
  onPickup,
}: {
  open: boolean;
  onClose: () => void;
  record: Repatriation | null;
  onPickup: () => void;
}) {
  if (!record) return null;
  const tone = record.status === "arrived" ? "--brand-success" : record.status === "in-transit" ? "--brand-accent" : "--brand-primary";

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Repatriation status"
      subtitle={`${record.flight} · ${record.agent}`}
      eyebrow="Extraction & return"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onPickup}>
            Update pickup point
          </button>
          <Link href="/app/documents" className="wm-btn wm-btn--primary wm-btn--sm">
            Travel documents
          </Link>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip wm-chip--dot" style={chipStyle(tone)}>
            {record.status}
          </span>
          <span className="wm-chip wm-chip--neutral">{record.transport}</span>
        </div>
        <div className="row g-2">
          {[
            { label: "Pickup point", value: record.pickup, icon: "bi-geo-alt" },
            { label: "Destination", value: record.destination, icon: "bi-flag" },
            { label: "Estimated arrival", value: record.eta, icon: "bi-clock-history" },
            { label: "Agent", value: record.agent, icon: "bi-person-badge" },
          ].map((item) => (
            <div className="col-12 col-sm-6" key={item.label}>
              <div className="wm-card p-2 px-3 h-100">
                <div className="d-flex align-items-center gap-1">
                  <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
                  <span className="wm-label">{item.label}</span>
                </div>
                <div style={{ fontSize: "0.8125rem" }}>{item.value}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label mb-1">Flight</div>
          <div className="wm-num" style={{ fontWeight: 600, fontSize: "0.875rem" }}>
            {record.flight}
          </div>
          <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            {record.note}
          </p>
        </div>
        {pastRepatriations.length > 0 && record.id === "rp-active" ? (
          <div>
            <div className="wm-label mb-1">Past repatriations</div>
            <div className="d-flex flex-column gap-1">
              {pastRepatriations.map((past) => (
                <div key={past.id} className="d-flex flex-wrap align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
                  <i className="bi bi-check2-circle" aria-hidden="true" style={{ color: "var(--brand-success)" }} />
                  {past.destination} · {past.eta}
                  <span className="wm-muted ms-auto" style={{ fontSize: "0.6875rem" }}>
                    {past.agent}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Overlay>
  );
}

/* Update pickup point -------------------------------------------------- */
export function PickupModal({
  open,
  onClose,
  record,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  record: Repatriation | null;
  onSaved: (value: string) => void;
}) {
  const toast = useToast();
  const [pickup, setPickup] = useState(record?.pickup ?? "");

  useEffect(() => {
    if (open) setPickup(record?.pickup ?? "");
  }, [open, record]);

  if (!record) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Update pickup point"
      subtitle={`${record.flight} · agent ${record.agent}`}
      eyebrow="Repatriation"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={pickup.trim().length < 8}
            onClick={() => {
              onSaved(pickup.trim());
              toast.push("Pickup point updated for the agent (SIMULATED alert).", "success");
              onClose();
            }}
          >
            Update pickup
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="pickup-place">
            New pickup point
          </label>
          <input id="pickup-place" className="form-control mt-1" value={pickup} onChange={(event) => setPickup(event.target.value)} />
        </div>
        <div className="d-flex flex-wrap gap-2">
          {["Employer housing gate", "Nearest mall entrance", "Hospital main gate", "Police station"].map((option) => (
            <button key={option} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setPickup(option)}>
              + {option}
            </button>
          ))}
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          The agent sees the change immediately in their dispatch app.
        </p>
      </div>
    </Overlay>
  );
}

/* SOS fund contribution ------------------------------------------------ */
export function FundModal({
  open,
  onClose,
  balance,
  onContributed,
}: {
  open: boolean;
  onClose: () => void;
  balance: number;
  onContributed: (entry: { id: string; at: string; amount: number; method: string; type: "contribution"; balanceAfter: number }) => void;
}) {
  const toast = useToast();
  const [amount, setAmount] = useState(fundState.monthly);
  const [method, setMethod] = useState("M-Pesa Paybill 400200");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setAmount(fundState.monthly);
      setMethod("M-Pesa Paybill 400200");
      setConfirm(false);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Add to your SOS fund"
      subtitle={`Balance ${kes(balance)} · target ${kes(fundState.target)}`}
      eyebrow="SOS fund · F-11 linked"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={!confirm || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const response = await fetch("/api/sos/fund", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ amount, method }),
                });
                const payload = (await response.json()) as {
                  ok: boolean;
                  entry?: { id: string; at: string; amount: number; method: string; type: "contribution"; balanceAfter: number };
                };
                if (payload.ok && payload.entry) {
                  onContributed(payload.entry);
                  toast.push(`SIMULATED ${kes(amount)} added via ${method}. No money moved in this build.`, "warn");
                  onClose();
                } else {
                  toast.push("Contribution could not be recorded. Try again.", "warn");
                }
              } catch {
                toast.push("Fund service unavailable. Try M-Pesa directly.", "warn");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Recording…" : `Contribute ${kes(amount)}`}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {[500, 1000, 1500, 3000, 10000].map((value) => (
            <button
              key={value}
              type="button"
              className={`wm-btn wm-btn--sm ${amount === value ? "wm-btn--primary" : "wm-btn--outline"}`}
              onClick={() => setAmount(value)}
              aria-pressed={amount === value}
            >
              {kes(value)}
            </button>
          ))}
        </div>
        <div>
          <label className="wm-label" htmlFor="fund-amount">
            Custom amount (KES 100 – 50,000)
          </label>
          <input
            id="fund-amount"
            type="number"
            className="form-control mt-1 wm-num"
            value={amount}
            min={100}
            max={50000}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (Number.isFinite(next)) setAmount(Math.min(Math.max(next, 0), 50000));
            }}
          />
        </div>
        <div>
          <span className="wm-label">Pay with</span>
          <div className="d-flex flex-column gap-1 mt-1">
            {["M-Pesa Paybill 400200", "Equity Paybill 247247", "Wallet balance"].map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm justify-content-start ${method === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setMethod(option)}
                aria-pressed={method === option}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" className="mt-1" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
          I understand this is a SIMULATED contribution in this build.
        </label>
      </div>
    </Overlay>
  );
}

/* Mark resolved / post-incident report --------------------------------- */
export function ResolveModal({
  open,
  onClose,
  incident,
  onResolved,
}: {
  open: boolean;
  onClose: () => void;
  incident: SosIncident | null;
  onResolved: (outcome: string) => void;
}) {
  const toast = useToast();
  const [outcome, setOutcome] = useState("resolved");
  const [notes, setNotes] = useState("Agent reached the worker. Employer agreed to release the passport and pay arrears in 7 days.");
  const [report, setReport] = useState(true);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (open) {
      setOutcome("resolved");
      setNotes("Agent reached the worker. Employer agreed to release the passport and pay arrears in 7 days.");
      setReport(true);
      setConfirm(false);
    }
  }, [open]);

  if (!incident) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Close incident"
      subtitle={`${incident.ref} · ${incident.categoryLabel}`}
      eyebrow="Post-incident"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--sos wm-btn--sm"
            disabled={!confirm || notes.trim().length < 20}
            onClick={() => {
              onResolved(outcome);
              toast.push(`${incident.ref} marked ${outcome}. Audit entry and post-incident report recorded.`, "success");
              onClose();
            }}
          >
            Close incident
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Outcome</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["resolved", "repatriated", "transferred to police", "medical cover settled"].map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${outcome === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setOutcome(option)}
                aria-pressed={outcome === option}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="resolve-notes">
            What happened (min 20 characters)
          </label>
          <textarea id="resolve-notes" className="form-control mt-1" rows={4} value={notes} onChange={(event) => setNotes(event.target.value)} />
        </div>
        <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" checked={report} onChange={(event) => setReport(event.target.checked)} />
          Generate a post-incident report for my file
        </label>
        <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" className="mt-1" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
          I confirm I am safe and no further response is needed right now.
        </label>
      </div>
    </Overlay>
  );
}

/* Export incident report ------------------------------------------------ */
export function ExportIncidentModal({
  open,
  onClose,
  incident,
}: {
  open: boolean;
  onClose: () => void;
  incident: SosIncident | null;
}) {
  const toast = useToast();
  const [format, setFormat] = useState("PDF incident report");
  const [sections, setSections] = useState<string[]>(["Timeline", "Comms log", "Audit trail"]);

  if (!incident) return null;
  const toggle = (section: string) =>
    setSections((current) => (current.includes(section) ? current.filter((item) => item !== section) : [...current, section]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Export incident report"
      subtitle={`${incident.ref} · ${incident.categoryLabel}`}
      eyebrow="Records"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={sections.length === 0}
            onClick={() => {
              toast.push(`SIMULATED export: ${format} with ${sections.length} sections. No file was created.`, "warn");
              onClose();
            }}
          >
            Generate export
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="export-format">
            Format
          </label>
          <select id="export-format" className="form-select mt-1" value={format} onChange={(event) => setFormat(event.target.value)}>
            <option>PDF incident report</option>
            <option>Plain text for WhatsApp</option>
            <option>Spreadsheet (XLSX)</option>
          </select>
        </div>
        <div>
          <span className="wm-label">Include</span>
          <div className="d-flex flex-column gap-1 mt-1">
            {["Timeline", "Comms log", "Audit trail", "Repatriation details", "Fund claim"].map((section) => (
              <label key={section} className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
                <input type="checkbox" checked={sections.includes(section)} onChange={() => toggle(section)} />
                {section}
              </label>
            ))}
          </div>
        </div>
        <span className="wm-sim-badge">SIMULATED EXPORT</span>
      </div>
    </Overlay>
  );
}

/* History filters ------------------------------------------------------- */
export function IncidentFilterModal({
  open,
  onClose,
  category,
  severity,
  year,
  onChange,
  onReset,
  resultCount,
}: {
  open: boolean;
  onClose: () => void;
  category: string;
  severity: string;
  year: string;
  onChange: (values: { category: string; severity: string; year: string }) => void;
  onReset: () => void;
  resultCount: number;
}) {
  const [draftCategory, setDraftCategory] = useState(category);
  const [draftSeverity, setDraftSeverity] = useState(severity);
  const [draftYear, setDraftYear] = useState(year);

  useEffect(() => {
    if (open) {
      setDraftCategory(category);
      setDraftSeverity(severity);
      setDraftYear(year);
    }
  }, [open, category, severity, year]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Filter incident history"
      subtitle="Category, severity and year."
      eyebrow="History filters"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onReset}>
            Reset
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onChange({ category: draftCategory, severity: draftSeverity, year: draftYear });
              onClose();
            }}
          >
            Show {resultCount} incidents
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="filter-category">
            Category
          </label>
          <select id="filter-category" className="form-select mt-1" value={draftCategory} onChange={(event) => setDraftCategory(event.target.value)}>
            {["All categories", "War / conflict zone", "Violence / threat", "Death / serious injury", "Court order / arrest", "Illegal stay / papers", "Employer abuse", "Medical emergency"].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="filter-severity">
            Severity
          </label>
          <select id="filter-severity" className="form-select mt-1" value={draftSeverity} onChange={(event) => setDraftSeverity(event.target.value)}>
            {["All severities", "critical", "high", "medium"].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="filter-year">
            Year
          </label>
          <select id="filter-year" className="form-select mt-1" value={draftYear} onChange={(event) => setDraftYear(event.target.value)}>
            {["All years", "2025", "2024", "2023", "2022", "2021"].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>
    </Overlay>
  );
}

/* Notify contacts ------------------------------------------------------- */
export function NotifyModal({
  open,
  onClose,
  title,
  onNotified,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  onNotified: (targets: string[]) => void;
}) {
  const toast = useToast();
  const [targets, setTargets] = useState<string[]>(["Emergency contact", "WORKMO SOS ops"]);

  useEffect(() => {
    if (open) setTargets(["Emergency contact", "WORKMO SOS ops"]);
  }, [open]);

  const options = ["Emergency contact", "WORKMO SOS ops", "Assigned agent", "Consulate", "Employer HR"];

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Choose who gets an update right now."
      eyebrow="Notifications"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--sos wm-btn--sm"
            disabled={targets.length === 0}
            onClick={() => {
              onNotified(targets);
              toast.push(`${targets.length} target(s) alerted (SIMULATED — no message was sent).`, "warn");
              onClose();
            }}
          >
            Alert {targets.length} target(s)
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        {options.map((option) => (
          <label key={option} className="d-flex align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, fontSize: "0.8125rem" }}>
            <input
              type="checkbox"
              checked={targets.includes(option)}
              onChange={(event) =>
                setTargets((current) => (event.target.checked ? [...current, option] : current.filter((item) => item !== option)))
              }
            />
            {option}
          </label>
        ))}
        <span className="wm-sim-badge">SIMULATED DISPATCH</span>
      </div>
    </Overlay>
  );
}

/* Safety plan ----------------------------------------------------------- */
export function SafetyPlanModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [kit, setKit] = useState<string[]>(["Passport copy", "Cash for 3 days", "Charged phone"]);
  const options = ["Passport copy", "Cash for 3 days", "Charged phone", "Medicine", "Agent number saved", "Nearest hospital known"];

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="My safety plan"
      subtitle="Riyadh · Al Noor housing · case handler Ali Mwangi"
      eyebrow="Preparedness"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              toast.push(`Safety plan saved with ${kit.length} items. A copy is in your document vault.`, "success");
              onClose();
            }}
          >
            Save plan
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="row g-2">
          {[
            { label: "Nearest hospital", value: "King Fahad Medical City · 4.2 km" },
            { label: "Agent", value: "Ali Mwangi · +966 55 100 4477" },
            { label: "Safe address", value: "WORKMO staff flat, Exit 12" },
            { label: "Cash on hand", value: "SAR 300 (~ KES 10,400)" },
          ].map((item) => (
            <div className="col-12 col-sm-6" key={item.label}>
              <div className="wm-card p-2 px-3 h-100">
                <div className="wm-label">{item.label}</div>
                <div style={{ fontSize: "0.8125rem" }}>{item.value}</div>
              </div>
            </div>
          ))}
        </div>
        <div>
          <span className="wm-label">Go-bag checklist</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${kit.includes(option) ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() =>
                  setKit((current) => (current.includes(option) ? current.filter((item) => item !== option) : [...current, option]))
                }
                aria-pressed={kit.includes(option)}
              >
                {kit.includes(option) ? "✓ " : ""}
                {option}
              </button>
            ))}
          </div>
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          Your plan is visible to your agent during an incident so they know what you already have.
        </p>
      </div>
    </Overlay>
  );
}

export type { SosCategory };
