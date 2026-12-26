"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  channelTones,
  typeLabels,
  typeTones,
  type FinanceRecord,
  type JournalNote,
  type ReconciliationChannel,
  type ReconciliationException,
  type RecordChannel,
  type RecordType,
} from "@/job-dashboard/data/finance-records";

const reconTone: Record<string, string> = { SYNCED: "--brand-secondary", DRIFT: "--brand-warning", STALE: "--brand-info" };

const statusTone = (status: string) =>
  status === "confirmed" ? "--brand-secondary" : status === "pending" || status === "initiated" ? "--brand-warning" : "--brand-danger";

/* 1 — Filters */
export function RecordFiltersModal({
  open,
  onClose,
  types,
  statuses,
  channels,
  onChange,
  onReset,
  resultCount,
}: {
  open: boolean;
  onClose: () => void;
  types: RecordType[];
  statuses: string[];
  channels: RecordChannel[];
  onChange: (values: { types: RecordType[]; statuses: string[]; channels: RecordChannel[] }) => void;
  onReset: () => void;
  resultCount: number;
}) {
  const [draftTypes, setDraftTypes] = useState<RecordType[]>(types);
  const [draftStatuses, setDraftStatuses] = useState<string[]>(statuses);
  const [draftChannels, setDraftChannels] = useState<RecordChannel[]>(channels);

  useEffect(() => {
    if (open) {
      setDraftTypes(types);
      setDraftStatuses(statuses);
      setDraftChannels(channels);
    }
  }, [open, types, statuses, channels]);

  const toggle = <T,>(list: T[], value: T, setter: (items: T[]) => void) =>
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Filter transactions"
      subtitle="Type, status and channel — applied live to the table."
      eyebrow="Filters"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onReset}>Reset</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onChange({ types: draftTypes, statuses: draftStatuses, channels: draftChannels });
              onClose();
            }}
          >
            Show {resultCount} records
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Type</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {(Object.keys(typeLabels) as RecordType[]).map((type) => (
              <button
                key={type}
                type="button"
                className="wm-btn wm-btn--sm"
                style={draftTypes.includes(type) ? { background: `var(${typeTones[type]})`, color: "var(--text-on-primary)", borderColor: "transparent" } : undefined}
                onClick={() => toggle(draftTypes, type, setDraftTypes)}
                aria-pressed={draftTypes.includes(type)}
              >
                {typeLabels[type]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label">Status</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["initiated", "pending", "confirmed", "failed"].map((status) => (
              <button key={status} type="button" className={`wm-btn wm-btn--sm ${draftStatuses.includes(status) ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => toggle(draftStatuses, status, setDraftStatuses)} aria-pressed={draftStatuses.includes(status)}>
                {status}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label">Channel</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {(["M-Pesa", "bank", "virtual", "internal"] as RecordChannel[]).map((channel) => (
              <button key={channel} type="button" className={`wm-btn wm-btn--sm ${draftChannels.includes(channel) ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => toggle(draftChannels, channel, setDraftChannels)} aria-pressed={draftChannels.includes(channel)}>
                {channel}
              </button>
            ))}
          </div>
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Rows update instantly. Filters stay active until you reset them.</p>
      </div>
    </Overlay>
  );
}

/* 2 — Date range */
export function DateRangeModal({ open, onClose, range, onApply }: { open: boolean; onClose: () => void; range: string; onApply: (value: string) => void }) {
  const [selected, setSelected] = useState(range);
  const [from, setFrom] = useState("2024-01-01");
  const [to, setTo] = useState("2025-02-02");

  useEffect(() => {
    if (open) setSelected(range);
  }, [open, range]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Date range"
      subtitle="Filter the system of record to a period."
      eyebrow="Date filter"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onApply(selected === "Custom" ? `${from} → ${to}` : selected); onClose(); }}>Apply</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {["Last 30 days", "This month", "This year", "All time", "Custom"].map((option) => (
            <button key={option} type="button" className={`wm-btn wm-btn--sm ${selected === option ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setSelected(option)} aria-pressed={selected === option}>
              {option}
            </button>
          ))}
        </div>
        {selected === "Custom" ? (
          <div className="row g-2">
            <div className="col-6">
              <label className="wm-label" htmlFor="rec-from">From</label>
              <input id="rec-from" type="date" className="form-control mt-1" value={from} onChange={(event) => setFrom(event.target.value)} />
            </div>
            <div className="col-6">
              <label className="wm-label" htmlFor="rec-to">To</label>
              <input id="rec-to" type="date" className="form-control mt-1" value={to} onChange={(event) => setTo(event.target.value)} />
            </div>
          </div>
        ) : null}
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>All timestamps shown in East Africa Time (UTC+3).</p>
      </div>
    </Overlay>
  );
}

/* 3 — Search */
export function SearchRecordsModal({ open, onClose, onApply }: { open: boolean; onClose: () => void; onApply: (query: string) => void }) {
  const [query, setQuery] = useState("");
  useEffect(() => { if (open) setQuery(""); }, [open]);
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Search transactions"
      subtitle="References, counterparties and notes."
      eyebrow="Search"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={query.trim().length < 2} onClick={() => { onApply(query.trim()); onClose(); }}>Search</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="rec-search">Keywords or reference</label>
          <input id="rec-search" className="form-control mt-1" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. WM-TXN-2025-1204, M-Pesa, instalment" />
        </div>
        <div className="d-flex flex-wrap gap-2">
          {["M-Pesa", "instalment", "SOS fund", "salary", "advance"].map((chip) => (
            <button key={chip} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setQuery(chip)}>+ {chip}</button>
          ))}
        </div>
      </div>
    </Overlay>
  );
}

/* 4 — Export center */
export function ExportCenterModal({ open, onClose, onExported }: { open: boolean; onClose: () => void; onExported: (ref: string) => void }) {
  const toast = useToast();
  const [format, setFormat] = useState("CSV");
  const [scope, setScope] = useState("Current view");
  const [sections, setSections] = useState<string[]>(["Transactions", "Ledger entries"]);
  const options = ["Transactions", "Ledger entries", "Attribution", "Reconciliation", "Journal notes"];

  useEffect(() => {
    if (open) {
      setFormat("CSV");
      setScope("Current view");
      setSections(["Transactions", "Ledger entries"]);
    }
  }, [open]);

  const toggle = (option: string) => setSections((current) => (current.includes(option) ? current.filter((item) => item !== option) : [...current, option]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Export center"
      subtitle="CSV, XLSX or PDF of your system of record."
      eyebrow="Export · S7"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={sections.length === 0}
            onClick={async () => {
              try {
                const response = await fetch("/api/finance/records", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ format, scope, filters: sections }),
                });
                const payload = (await response.json()) as { ok: boolean; ref?: string };
                const ref = payload.ref ?? `WM-EXP-${new Date().getFullYear()}-000`;
                onExported(ref);
                toast.push(`SIMULATED export ${ref} · ${format} · ${scope} · ${sections.length} section(s). No file was created.`, "warn");
                onClose();
              } catch {
                toast.push("Export service unavailable.", "warn");
              }
            }}
          >
            Generate export
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="row g-2">
          <div className="col-6">
            <label className="wm-label" htmlFor="exp-format">Format</label>
            <select id="exp-format" className="form-select mt-1" value={format} onChange={(event) => setFormat(event.target.value)}>
              {["CSV", "XLSX", "PDF"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </div>
          <div className="col-6">
            <label className="wm-label" htmlFor="exp-scope">Scope</label>
            <select id="exp-scope" className="form-select mt-1" value={scope} onChange={(event) => setScope(event.target.value)}>
              {["Current view", "All records", "Selected rows"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </div>
        </div>
        <div>
          <span className="wm-label">Include</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {options.map((option) => (
              <button key={option} type="button" className={`wm-btn wm-btn--sm ${sections.includes(option) ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => toggle(option)} aria-pressed={sections.includes(option)}>
                {option}
              </button>
            ))}
          </div>
        </div>
        <span className="wm-sim-badge">SIMULATED EXPORT · NO FILE CREATED</span>
      </div>
    </Overlay>
  );
}

/* 5 — KRA tax export */
export function KraExportModal({ open, onClose, onExported }: { open: boolean; onClose: () => void; onExported: (ref: string) => void }) {
  const toast = useToast();
  const [year, setYear] = useState("2024");
  const [kind, setKind] = useState("Interest & fees");
  const [format, setFormat] = useState("CSV (KRA format)");

  useEffect(() => {
    if (open) {
      setYear("2024");
      setKind("Interest & fees");
      setFormat("CSV (KRA format)");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="KRA-ready tax export"
      subtitle="Realised income, interest and fees per financial year."
      eyebrow="Tax export"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              const ref = `WM-KRA-${year}-${Math.floor(100 + Math.random() * 899)}`;
              onExported(ref);
              toast.push(`SIMULATED KRA export ${ref} · ${year} · ${kind}. No file was created.`, "warn");
              onClose();
            }}
          >
            Generate tax export
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="kra-year">Financial year</label>
          <select id="kra-year" className="form-select mt-1" value={year} onChange={(event) => setYear(event.target.value)}>
            {["2025", "2024", "2023", "2022"].map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="kra-kind">Include</label>
          <select id="kra-kind" className="form-select mt-1" value={kind} onChange={(event) => setKind(event.target.value)}>
            {["Interest & fees", "Realised gains", "Income summary", "All categories"].map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Estimated rows</div>
          <div className="wm-num" style={{ fontWeight: 600 }}>24 records · 3 loan periods · 7 contributions</div>
          <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Prepared from the same ledger you see on screen.</div>
        </div>
        <span className="wm-sim-badge">SIMULATED TAX EXPORT</span>
      </div>
    </Overlay>
  );
}

/* 6 — Reconciliation import wizard (3 steps) */
export function ReconciliationImportModal({ open, onClose, onImported }: { open: boolean; onClose: () => void; onImported: (channel: string) => void }) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [channel, setChannel] = useState("M-Pesa Daraja");
  const [mapping, setMapping] = useState("Auto-map by reference");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ channel: string; imported: number; at: string } | null>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setChannel("M-Pesa Daraja");
      setMapping("Auto-map by reference");
      setConfirm(false);
      setResult(null);
    }
  }, [open]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/reconciliation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import", channel }),
      });
      const payload = (await response.json()) as { ok: boolean; channel?: string; imported?: number; at?: string };
      if (!payload.ok) {
        toast.push("Import could not run. Try again.", "warn");
        return;
      }
      setResult({ channel: payload.channel ?? channel, imported: payload.imported ?? 0, at: payload.at ?? "" });
      onImported(channel);
      toast.push(`SIMULATED import: ${payload.imported ?? 0} statement lines from ${channel}.`, "warn");
      setStep(4);
    } catch {
      toast.push("Reconciliation service unavailable.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={step === 4 ? "Statement import complete" : "Import a statement"}
      subtitle={step === 4 ? `${result?.imported ?? 0} lines matched · SIMULATED` : "Three steps · SIMULATED importer, no real file is read"}
      eyebrow="Reconciliation"
      size="md"
      footer={
        step === 4 ? (
          <>
            <Link href="/finance/statements" className="wm-btn wm-btn--outline wm-btn--sm">Open statements</Link>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}
            {step < 3 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
            ) : (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || !confirm} onClick={submit}>{busy ? "Importing…" : "Run import"}</button>
            )}
          </>
        )
      }
    >
      {step === 4 ? (
        <div className="wm-card p-3" style={{ background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.3)" }}>
          <div className="wm-label">Import result</div>
          <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{result?.imported ?? 0} lines matched</div>
          <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>{result?.channel} · {result?.at}</div>
          <span className="wm-sim-badge mt-2">SIMULATED IMPORT</span>
        </div>
      ) : (
        <>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {["Source", "Mapping", "Confirm"].map((label, index) => (
              <li key={label} className="flex-grow-1">
                <div className="d-flex align-items-center gap-2 p-2 px-3 h-100" style={{ borderRadius: 10, border: `1px solid ${step >= index + 1 ? "var(--brand-primary)" : "var(--border-subtle)"}`, background: step >= index + 1 ? "rgba(21,101,216,0.06)" : "var(--surface-1)", fontSize: "0.75rem", fontWeight: 600 }}>
                  <span className="wm-num d-grid" style={{ width: 20, height: 20, placeItems: "center", borderRadius: 999, fontSize: "0.6875rem", background: step >= index + 1 ? "var(--brand-primary)" : "var(--surface-3)", color: step >= index + 1 ? "var(--text-on-primary)" : "var(--text-secondary)" }}>
                    {step > index + 1 ? "✓" : index + 1}
                  </span>
                  {label}
                </div>
              </li>
            ))}
          </ol>
          {step === 1 ? (
            <div className="d-flex flex-column gap-3">
              <label className="wm-label" htmlFor="import-channel">Statement source</label>
              <select id="import-channel" className="form-select mt-1" value={channel} onChange={(event) => setChannel(event.target.value)}>
                {["M-Pesa Daraja", "Equity Bank EFT", "KCB Bank EFT", "WORKMO virtual account", "SOS fund ledger", "Merchant wallet"].map((option) => <option key={option}>{option}</option>)}
              </select>
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Importer</div>
                <div style={{ fontSize: "0.8125rem" }}>Scheduled nightly at 23:10 EAT · you can run it on demand.</div>
              </div>
            </div>
          ) : null}
          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              <label className="wm-label" htmlFor="import-mapping">Row matching</label>
              <select id="import-mapping" className="form-select mt-1" value={mapping} onChange={(event) => setMapping(event.target.value)}>
                {["Auto-map by reference", "Match by amount + date", "Manual review only"].map((option) => <option key={option}>{option}</option>)}
              </select>
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">What gets compared</div>
                <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem" }}>
                  <li>Statement amount vs ledger amount</li>
                  <li>Statement date vs value date</li>
                  <li>Channel reference vs internal reference</li>
                </ul>
              </div>
            </div>
          ) : null}
          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Review</div>
                <div style={{ fontWeight: 600 }}>{channel}</div>
                <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>{mapping}</div>
              </div>
              <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
                <input type="checkbox" className="mt-1" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
                I understand this build simulates the import — no real statement file is read and no money moves.
              </label>
              <span className="wm-sim-badge">SIMULATED IMPORT</span>
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}

/* 7 — Resolve exception */
export function ResolveExceptionModal({
  open,
  onClose,
  exception,
  onResolved,
}: {
  open: boolean;
  onClose: () => void;
  exception: ReconciliationException | null;
  onResolved: (item: ReconciliationException) => void;
}) {
  const toast = useToast();
  const [resolution, setResolution] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setResolution("");
  }, [open]);

  if (!exception) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Resolve reconciliation exception"
      subtitle={`${exception.txRef} · ${exception.kind.replace("-", " ")}`}
      eyebrow="Reconciliation"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={busy || resolution.trim().length < 10}
            onClick={async () => {
              setBusy(true);
              try {
                const response = await fetch("/api/finance/reconciliation", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "resolve", id: exception.id, resolution }),
                });
                const payload = (await response.json()) as { ok: boolean; exception?: ReconciliationException };
                if (!payload.ok || !payload.exception) {
                  toast.push("Could not resolve this exception.", "warn");
                  return;
                }
                onResolved(payload.exception);
                toast.push(`${exception.id} resolved and audit-logged.`, "success");
                onClose();
              } catch {
                toast.push("Reconciliation service unavailable.", "warn");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Resolving…" : "Resolve exception"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Exception</div>
          <div style={{ fontSize: "0.8125rem" }}>{exception.description}</div>
          <div className="wm-num mt-1" style={{ fontWeight: 600 }}>{exception.amountKes ? kes(exception.amountKes) : "No amount difference"}</div>
          <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>Detected {exception.detected}</div>
        </div>
        <div>
          <label className="wm-label" htmlFor="resolve-note">Resolution note (min 10 characters)</label>
          <textarea id="resolve-note" className="form-control mt-1" rows={3} value={resolution} onChange={(event) => setResolution(event.target.value)} placeholder="e.g. Matched against statement line 4471 — fee excluded." />
          <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>{resolution.trim().length}/10 characters</div>
        </div>
        <span className="wm-sim-badge">RESOLUTION IS AUDIT-LOGGED</span>
      </div>
    </Overlay>
  );
}

/* 8 — Journal note */
export function JournalNoteModal({
  open,
  onClose,
  txRef,
  existing,
  tags,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  txRef: string;
  existing: JournalNote | null;
  tags: string[];
  onSaved: (note: JournalNote) => void;
}) {
  const toast = useToast();
  const [body, setBody] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setBody(existing?.body ?? "");
      setSelected(existing?.tags ?? []);
    }
  }, [open, existing]);

  const toggle = (tag: string) => setSelected((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={existing ? "Edit journal note" : "Add journal note"}
      subtitle={`Transaction ${txRef}`}
      eyebrow="Journal · S8"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={busy || body.trim().length < 8}
            onClick={async () => {
              setBusy(true);
              try {
                const response = await fetch("/api/finance/journal", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ txRef, body: body.trim(), tags: selected }),
                });
                const payload = (await response.json()) as { ok: boolean; note?: JournalNote };
                if (!payload.ok || !payload.note) {
                  toast.push("Note could not be saved.", "warn");
                  return;
                }
                onSaved(payload.note);
                toast.push("Journal note saved with tags.", "success");
                onClose();
              } catch {
                toast.push("Journal service unavailable.", "warn");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Saving…" : "Save note"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="journal-body">Note (min 8 characters)</label>
          <textarea id="journal-body" className="form-control mt-1" rows={4} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Why does this transaction matter?" />
          <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>{body.trim().length}/8 characters</div>
        </div>
        <div>
          <span className="wm-label">Tags</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {tags.slice(0, 14).map((tag) => (
              <button key={tag} type="button" className={`wm-btn wm-btn--sm ${selected.includes(tag) ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => toggle(tag)} aria-pressed={selected.includes(tag)}>
                #{tag}
              </button>
            ))}
          </div>
        </div>
        <span className="wm-sim-badge">NOTES ARE STORED IN THIS BUILD</span>
      </div>
    </Overlay>
  );
}

/* 9 — Tag manager */
export function TagManagerModal({ open, onClose, tags, onTagsChanged }: { open: boolean; onClose: () => void; tags: string[]; onTagsChanged: (count: number) => void }) {
  const toast = useToast();
  const [list, setList] = useState<string[]>(tags);
  const [newTag, setNewTag] = useState("");

  useEffect(() => {
    if (open) setList(tags);
  }, [open, tags]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Manage tags"
      subtitle="Tags used across journal notes."
      eyebrow="Journal · tags"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Done</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onTagsChanged(list.length); toast.push(`${list.length} tags available.`, "success"); onClose(); }}>Save tags</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {list.map((tag) => (
            <span key={tag} className="wm-chip">
              #{tag}
              <button type="button" className="border-0 bg-transparent p-0 ms-1" aria-label={`Remove tag ${tag}`} onClick={() => setList((current) => current.filter((item) => item !== tag))}>
                <i className="bi bi-x" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
        <div className="d-flex gap-2">
          <input className="form-control" value={newTag} onChange={(event) => setNewTag(event.target.value)} placeholder="new-tag" aria-label="New tag name" />
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            disabled={newTag.trim().length < 2 || list.includes(newTag.trim())}
            onClick={() => {
              setList((current) => [...current, newTag.trim().toLowerCase().replace(/\s+/g, "-")]);
              setNewTag("");
            }}
          >
            Add
          </button>
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Removing a tag does not delete notes that use it.</p>
      </div>
    </Overlay>
  );
}

/* 10 — Saved view */
export function SavedViewModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (name: string) => void }) {
  const toast = useToast();
  const [name, setName] = useState("Confirmed repayments · M-Pesa");
  const [pin, setPin] = useState(true);

  useEffect(() => {
    if (open) {
      setName("Confirmed repayments · M-Pesa");
      setPin(true);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Save this view"
      subtitle="Keep the current filters as a one-click view."
      eyebrow="Views"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={name.trim().length < 3} onClick={() => { onSaved(name); toast.push(`View “${name}” saved.`, "success"); onClose(); }}>Save view</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="view-name">View name</label>
          <input id="view-name" className="form-control mt-1" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" checked={pin} onChange={(event) => setPin(event.target.checked)} />
          Pin this view to the top of the table
        </label>
        <div className="d-flex flex-wrap gap-2">
          {["Confirmed · M-Pesa", "Pending reconciliation", "This month", "All loans"].map((preset) => (
            <button key={preset} type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setName(preset)}>
              {preset}
            </button>
          ))}
        </div>
      </div>
    </Overlay>
  );
}

/* 11 — Column settings */
export function ColumnSettingsModal({
  open,
  onClose,
  columns,
  visible,
  onToggle,
}: {
  open: boolean;
  onClose: () => void;
  columns: { key: string; label: string }[];
  visible: string[];
  onToggle: (key: string) => void;
}) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Table columns"
      subtitle="Show or hide columns in the unified table."
      eyebrow="Display"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Apply</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        {columns.map((column) => (
          <label key={column.key} className="d-flex align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, fontSize: "0.8125rem" }}>
            <input type="checkbox" checked={visible.includes(column.key)} onChange={() => onToggle(column.key)} />
            {column.label}
          </label>
        ))}
      </div>
    </Overlay>
  );
}

/* 12 — Channel statement */
export function ChannelStatementModal({
  open,
  onClose,
  channel,
  stats,
}: {
  open: boolean;
  onClose: () => void;
  channel: ReconciliationChannel | null;
  stats: { count: number; volumeKes: number; synced: number; total: number } | null;
}) {
  if (!channel) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`${channel.name} · channel statement`}
      subtitle={`${channel.kind} · last import ${channel.lastImport}`}
      eyebrow="Channel view"
      size="sm"
      footer={
        <>
          <Link href="/finance/statements" className="wm-btn wm-btn--outline wm-btn--sm">Full statement</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip wm-chip--dot" style={chipStyle(reconTone[channel.state])}>{channel.state}</span>
          <span className="wm-chip wm-chip--neutral">{channel.importer}</span>
        </div>
        <div className="row g-2">
          <div className="col-6"><div className="wm-label">Statement balance</div><div className="wm-num" style={{ fontWeight: 600 }}>{kes(channel.statementBalanceKes)}</div></div>
          <div className="col-6"><div className="wm-label">Ledger balance</div><div className="wm-num" style={{ fontWeight: 600 }}>{kes(channel.ledgerBalanceKes)}</div></div>
          <div className="col-6"><div className="wm-label">Difference</div><div className="wm-num" style={{ fontWeight: 600, color: channel.differenceKes ? "var(--brand-warning)" : "var(--brand-secondary)" }}>{kes(channel.differenceKes)}</div></div>
          <div className="col-6"><div className="wm-label">Matched lines</div><div className="wm-num" style={{ fontWeight: 600 }}>{stats ? `${stats.synced} / ${stats.total}` : "—"}</div></div>
        </div>
        <Link href="/finance/transactions" className="wm-btn wm-btn--outline wm-btn--sm">See transactions on this channel</Link>
      </div>
    </Overlay>
  );
}

/* 13 — Attribution detail */
export function AttributionModal({ open, onClose, record }: { open: boolean; onClose: () => void; record: FinanceRecord | null }) {
  if (!record) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Transaction attribution"
      subtitle={`${record.ref} · ${record.at}`}
      eyebrow="Attribution · S5"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button>
          <Link href={record.sourceHref} className="wm-btn wm-btn--primary wm-btn--sm">{record.sourceLabel}<i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Caused by</div>
          <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{record.attributionKind}</div>
          <div className="wm-num" style={{ fontSize: "0.8125rem" }}>{record.attributionRef}</div>
        </div>
        <div className="row g-2">
          <div className="col-6"><div className="wm-label">Source page</div><div style={{ fontSize: "0.8125rem" }}>{record.sourceLabel}</div></div>
          <div className="col-6"><div className="wm-label">Channel ref</div><div className="wm-num" style={{ fontSize: "0.75rem" }}>{record.channelRef}</div></div>
          <div className="col-6"><div className="wm-label">Reconciled</div><span className="wm-chip wm-chip--dot" style={chipStyle(reconTone[record.reconciled])}>{record.reconciled}</span></div>
          <div className="col-6"><div className="wm-label">Attachments</div><div className="wm-num" style={{ fontSize: "0.8125rem" }}>{record.attachedDocs}</div></div>
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Attribution links every credit and debit to the loan, advance, application or SOS incident that caused it.</p>
      </div>
    </Overlay>
  );
}

/* 14 — Bulk actions */
export function BulkActionsModal({
  open,
  onClose,
  selectedCount,
  onExport,
  onNote,
  onReconcile,
}: {
  open: boolean;
  onClose: () => void;
  selectedCount: number;
  onExport: () => void;
  onNote: () => void;
  onReconcile: () => void;
}) {
  const toast = useToast();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Bulk actions"
      subtitle={`${selectedCount} transaction(s) selected`}
      eyebrow="Selection"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { toast.push(`SIMULATED bulk export of ${selectedCount} rows.`, "warn"); onClose(); }}>Export selection</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm justify-content-start" onClick={onExport}>
          <i className="bi bi-download" aria-hidden="true" /> Export selected rows
        </button>
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm justify-content-start" onClick={onNote}>
          <i className="bi bi-journal-plus" aria-hidden="true" /> Add a shared journal note
        </button>
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm justify-content-start" onClick={onReconcile}>
          <i className="bi bi-arrow-repeat" aria-hidden="true" /> Mark as reconciled (SIMULATED)
        </button>
        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm justify-content-start" onClick={() => { toast.push("Selection cleared.", "info"); onClose(); }}>
          Clear selection
        </button>
      </div>
    </Overlay>
  );
}

/* 15 — Period compare */
export function PeriodCompareModal({ open, onClose, flow }: { open: boolean; onClose: () => void; flow: { month: string; inKes: number; outKes: number; netKes: number }[] }) {
  const [left, setLeft] = useState("Jan");
  const [right, setRight] = useState("Dec");
  useEffect(() => {
    if (open) {
      setLeft("Jan");
      setRight("Dec");
    }
  }, [open]);

  const leftRow = flow.find((row) => row.month === left) ?? flow[0];
  const rightRow = flow.find((row) => row.month === right) ?? flow[1];

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Compare periods"
      subtitle="Side-by-side monthly cashflow."
      eyebrow="Analytics"
      size="sm"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}
    >
      <div className="d-flex flex-column gap-3">
        <div className="row g-2">
          <div className="col-6">
            <label className="wm-label" htmlFor="cmp-left">Period A</label>
            <select id="cmp-left" className="form-select mt-1" value={left} onChange={(event) => setLeft(event.target.value)}>
              {flow.map((row) => <option key={row.month}>{row.month}</option>)}
            </select>
          </div>
          <div className="col-6">
            <label className="wm-label" htmlFor="cmp-right">Period B</label>
            <select id="cmp-right" className="form-select mt-1" value={right} onChange={(event) => setRight(event.target.value)}>
              {flow.map((row) => <option key={row.month}>{row.month}</option>)}
            </select>
          </div>
        </div>
        <div className="table-responsive">
          <table className="wm-table">
            <thead>
              <tr><th scope="col">Metric</th><th scope="col">{leftRow.month}</th><th scope="col">{rightRow.month}</th></tr>
            </thead>
            <tbody>
              <tr><td data-label="Metric">Total in</td><td data-label={leftRow.month} className="wm-num">{kes(leftRow.inKes)}</td><td data-label={rightRow.month} className="wm-num">{kes(rightRow.inKes)}</td></tr>
              <tr><td data-label="Metric">Total out</td><td data-label={leftRow.month} className="wm-num">{kes(leftRow.outKes)}</td><td data-label={rightRow.month} className="wm-num">{kes(rightRow.outKes)}</td></tr>
              <tr><td data-label="Metric">Net</td><td data-label={leftRow.month} className="wm-num" style={{ fontWeight: 700, color: leftRow.netKes >= 0 ? "var(--brand-secondary)" : "var(--brand-danger)" }}>{kes(leftRow.netKes)}</td><td data-label={rightRow.month} className="wm-num" style={{ fontWeight: 700, color: rightRow.netKes >= 0 ? "var(--brand-secondary)" : "var(--brand-danger)" }}>{kes(rightRow.netKes)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </Overlay>
  );
}

/* 16 — Reconcile-all confirm */
export function ReconcileAllModal({ open, onClose, onConfirmed }: { open: boolean; onClose: () => void; onConfirmed: () => void }) {
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (open) setConfirm(false); }, [open]);
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Mark all open exceptions resolved?"
      subtitle="Every open reconciliation exception gets a system resolution."
      eyebrow="Reconciliation"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Keep open</button>
          <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" disabled={!confirm} onClick={() => { onConfirmed(); toast.push("All exceptions marked resolved (SIMULATED). Audit-logged.", "warn"); onClose(); }}>Resolve all</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card p-3" style={{ background: "rgba(220,38,38,0.06)" }}>
          <div className="wm-label">What happens</div>
          <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem" }}>
            <li>Open exceptions move to resolved with a system note.</li>
            <li>Statement mismatches stay visible in the audit trail.</li>
            <li>Use this only after you have checked the statements yourself.</li>
          </ul>
        </div>
        <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" className="mt-1" checked={confirm} onChange={(event) => setConfirm(event.target.checked)} />
          I have reviewed the statement mismatches and want to close them.
        </label>
        <span className="wm-sim-badge">SIMULATED BULK ACTION</span>
      </div>
    </Overlay>
  );
}

export const recordExportHelpers = { typeLabels, typeTones, channelTones, reconTone, statusTone };
