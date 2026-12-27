"use client";

import Link from "@/compat/link";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  CadenceModal,
  CheckInDetailModal,
  CheckInModal,
  ContactCallModal,
  ContactFormModal,
  DispatchModal,
  IncidentDetailDrawer,
  TriggerSosWizard,
} from "@/job-dashboard/components/sos/sos-overlays";
import {
  CommsThreadModal,
  ExportIncidentModal,
  FundModal,
  IncidentFilterModal,
  NotifyModal,
  PickupModal,
  RepatriationModal,
  ResolveModal,
  SafetyPlanModal,
} from "@/job-dashboard/components/sos/sos-actions";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  activeRepatriation,
  checkInCadence,
  emergencyContacts,
  fundState,
  safetyTips,
  sosCategories,
  statusOrder,
  type CheckIn,
  type EmergencyContact,
  type FundEntry,
  type Repatriation,
  type SosIncident,
} from "@/job-dashboard/data/sos";

const severityTone = (severity: string) => (severity === "critical" ? "--brand-sos" : severity === "high" ? "--brand-warning" : "--brand-info");

const statusTone = (status: string) =>
  status === "resolved" || status === "repatriated"
    ? "--app-approved"
    : status === "in-extraction" || status === "agent-dispatched"
      ? "--brand-sos"
      : status === "acknowledged"
        ? "--brand-warning"
        : "--app-submitted";

function FundRing({ percent }: { percent: number }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={`SOS fund ${percent}% of target`}>
      <circle cx="48" cy="48" r={radius} fill="none" stroke="var(--surface-3)" strokeWidth="10" />
      <circle
        cx="48"
        cy="48"
        r={radius}
        fill="none"
        stroke="var(--brand-accent)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - percent / 100)}
        transform="rotate(-90 48 48)"
        style={{ transition: "stroke-dashoffset 600ms var(--ease-out)" }}
      />
      <text x="48" y="53" textAnchor="middle" style={{ fontFamily: "var(--font-numeric)", fontSize: "18px", fontWeight: 700, fill: "var(--text-primary)" }}>
        {percent}%
      </text>
    </svg>
  );
}

export function SosPage({
  initialActive,
  initialHistory,
  initialCheckIns,
  initialFundEntries,
  source,
  syncedAt,
}: {
  initialActive: SosIncident | null;
  initialHistory: SosIncident[];
  initialCheckIns: CheckIn[];
  initialFundEntries: FundEntry[];
  source: "database" | "mock";
  syncedAt: string;
}) {
  const toast = useToast();
  const [active, setActive] = useState<SosIncident | null>(initialActive);
  const [history, setHistory] = useState<SosIncident[]>(initialHistory);
  const [checkIns, setCheckIns] = useState<CheckIn[]>(initialCheckIns);
  const [fundEntries, setFundEntries] = useState<FundEntry[]>(initialFundEntries);
  const [fundBalance, setFundBalance] = useState(fundState.balance);
  const [cadence, setCadence] = useState(checkInCadence.whileAbroad);
  const [pickup, setPickup] = useState(activeRepatriation.pickup);
  const [tipOpen, setTipOpen] = useState<number | null>(0);

  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [severityFilter, setSeverityFilter] = useState("All severities");
  const [yearFilter, setYearFilter] = useState("All years");

  const [triggerOpen, setTriggerOpen] = useState(false);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [incident, setIncident] = useState<SosIncident | null>(null);
  const [threadOpen, setThreadOpen] = useState(false);
  const [repatriation, setRepatriation] = useState<Repatriation | null>(null);
  const [pickupOpen, setPickupOpen] = useState(false);
  const [fundOpen, setFundOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [cadenceOpen, setCadenceOpen] = useState(false);
  const [checkInDetail, setCheckInDetail] = useState<CheckIn | null>(null);
  const [contactForm, setContactForm] = useState<{ open: boolean; contact: EmergencyContact | null }>({ open: false, contact: null });
  const [contactCall, setContactCall] = useState<{ open: boolean; name: string; phone: string; simulated: boolean }>({
    open: false,
    name: "",
    phone: "",
    simulated: false,
  });

  /* Cross-tab sync of the active incident (spec §18) */
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("workmo-sos");
    channel.onmessage = (event) => {
      const data = event.data as { type: string; ref?: string; status?: string };
      if (data.type === "incident-triggered") {
        toast.push(`Incident ${data.ref} is live on another tab — console synced.`, "sos");
      }
      if (data.type === "incident-resolved") {
        setActive((current) => (current ? { ...current, status: "resolved", outcome: "Resolved (synced)" } : current));
      }
    };
    return () => channel.close();
  }, [toast]);

  const filteredHistory = useMemo(() => {
    return history.filter((incidentRow) => {
      const matchesCategory = categoryFilter === "All categories" || incidentRow.categoryLabel === categoryFilter;
      const matchesSeverity = severityFilter === "All severities" || incidentRow.severity === severityFilter;
      const matchesYear = yearFilter === "All years" || incidentRow.started.includes(yearFilter);
      return matchesCategory && matchesSeverity && matchesYear;
    });
  }, [history, categoryFilter, severityFilter, yearFilter]);

  const resolvedCount = history.filter((incidentRow) => incidentRow.status === "resolved").length;
  const fundPercent = Math.min(100, Math.round((fundBalance / fundState.target) * 100));
  const missedCount = checkIns.filter((item) => item.status === "missed").length;
  const confirmedCount = checkIns.filter((item) => item.status === "confirmed").length;

  const fundChart = fundEntries
    .filter((entry) => entry.type !== "claim")
    .slice(0, 6)
    .map((entry) => ({ label: entry.at.slice(3, 6), amount: Math.abs(entry.amount) }))
    .reverse();

  const openIncident = (row: SosIncident) => setIncident(row);

  const confirmSafety = () => {
    setCheckInOpen(true);
  };

  const resolvedActive = (outcome: string) => {
    if (!active) return;
    const resolvedRow: SosIncident = { ...active, status: "resolved", resolvedAt: "just now · EAT", outcome };
    setHistory((current) => [resolvedRow, ...current]);
    setActive(null);
    setIncident(null);
    try {
      if (typeof BroadcastChannel !== "undefined") new BroadcastChannel("workmo-sos").postMessage({ type: "incident-resolved" });
    } catch {
      // cross-tab sync is best effort
    }
  };

  return (
    <div className="page-app-sos">
      {/* S1 — HEADER -------------------------------------------------- */}
      <section className="wm-section wm-reveal wm-sos-hero" aria-labelledby="sos-heading">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div style={{ maxWidth: 620 }}>
            <div className="wm-label mb-1" style={{ color: "var(--brand-sos)" }}>
              J-10 · SOS / emergency
            </div>
            <h1 id="sos-heading" style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)", margin: 0 }}>
              If you&apos;re in danger, we move fast.
            </h1>
            <p className="mb-2 mt-2" style={{ color: "var(--text-secondary)", maxWidth: "58ch" }}>
              One trigger reaches WORKMO SOS ops, your assigned agent, your family and — abroad — your consulate.
            </p>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-sos")}>
                <i className={`bi ${active ? "bi-broadcast-pin wm-pulse" : "bi-shield-check"}`} aria-hidden="true" />
                {active ? `${active.ref} live` : "No active incident"}
              </span>
              <span className="wm-chip wm-chip--neutral">{source === "database" ? "Live register" : "Cached register"} · synced {syncedAt}</span>
              <span className="wm-chip wm-chip--neutral">{history.length} incidents on file</span>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--sos" onClick={() => setTriggerOpen(true)}>
              <i className="bi bi-shield-exclamation" aria-hidden="true" />
              Trigger SOS
            </button>
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => setContactCall({ open: true, name: "WORKMO 24/7 line", phone: "+254 800 720 000", simulated: true })}>
              <i className="bi bi-telephone-fill" aria-hidden="true" />
              24/7 line
            </button>
            <button type="button" className="wm-btn wm-btn--ghost" onClick={confirmSafety}>
              <i className="bi bi-check2-circle" aria-hidden="true" />
              Mark safe
            </button>
          </div>
        </div>

        <div className="wm-kpi-row mt-4">
          <div className="wm-kpi">
            <div className="wm-kpi-label">Active incident</div>
            <div className="wm-kpi-value" style={{ color: active ? "var(--brand-sos)" : undefined }}>
              <CountUp value={active ? 1 : 0} />
            </div>
            <div className="wm-kpi-note">{active ? `${active.status.replace("-", " ")} · ${active.eta ?? "—"} ETA` : "Console clear"}</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Incidents resolved</div>
            <div className="wm-kpi-value">
              <CountUp value={resolvedCount} />
            </div>
            <div className="wm-kpi-note">Every case closed with a report</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Check-in streak</div>
            <div className="wm-kpi-value">
              <CountUp value={checkInCadence.streak} />
            </div>
            <div className="wm-kpi-note">
              {confirmedCount} confirmed · {missedCount} missed
            </div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">SOS fund balance</div>
            <div className="wm-kpi-value">
              <CountUp value={fundBalance} prefix="KES " />
            </div>
            <div className="wm-kpi-note">{fundPercent}% of the {kes(fundState.target)} target</div>
          </div>
        </div>
      </section>

      {/* S2 — TRIGGER SOS --------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="trigger-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="trigger-heading">
              <i className="bi bi-shield-exclamation" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
              Trigger SOS
            </h2>
            <p className="wm-section-sub">Four steps: category, location, details, confirm. Severity decides who picks up first.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setDispatchOpen(true)}>
            <i className="bi bi-info-circle" aria-hidden="true" />
            How dispatch works
          </button>
        </div>

        <div className="row g-3 align-items-stretch">
          <div className="col-12 col-lg-4">
            <button type="button" className="wm-sos-trigger wm-hover-lift" onClick={() => setTriggerOpen(true)}>
              <i className="bi bi-shield-exclamation" aria-hidden="true" />
              <span>
                <strong>Trigger SOS</strong>
                <small>Opens the 4-step confirm · dispatches a real response</small>
              </span>
            </button>
          </div>
          <div className="col-12 col-lg-8">
            <div className="row g-2 h-100">
              {[
                { n: 1, title: "Pick the category", text: "War, violence, death, court order, illegal stay, employer abuse or medical." },
                { n: 2, title: "Confirm your location", text: "Street, building and live GPS so the agent can reach you." },
                { n: 3, title: "Say if it is safe to call", text: "If not, we message only — never a call that puts you at risk." },
                { n: 4, title: "Trigger and wait", text: "Ops acknowledge in seconds, the agent is paged and family is notified." },
              ].map((item) => (
                <div className="col-12 col-sm-6" key={item.n}>
                  <div className="wm-card p-3 h-100">
                    <span
                      className="wm-num d-grid"
                      style={{
                        width: 24,
                        height: 24,
                        placeItems: "center",
                        borderRadius: 999,
                        background: "var(--brand-sos)",
                        color: "var(--text-on-primary)",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                      }}
                    >
                      {item.n}
                    </span>
                    <div style={{ fontWeight: 600, fontSize: "0.875rem", marginTop: 6 }}>{item.title}</div>
                    <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
                      {item.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="wm-label mt-3 mb-1">Who is notified on every trigger</div>
        <div className="row g-2">
          {[
            { target: "WORKMO SOS operations", channel: "In-app + dashboard", icon: "bi-broadcast" },
            { target: "Assigned agent", channel: "WhatsApp + call", icon: "bi-person-badge" },
            { target: "Emergency contact", channel: "SMS", icon: "bi-people" },
            { target: "Consulate (abroad only)", channel: "Duty officer", icon: "bi-buildings" },
          ].map((item) => (
            <div className="col-12 col-sm-6 col-xl-3" key={item.target}>
              <div className="wm-card p-3 h-100">
                <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
                <div style={{ fontWeight: 600, fontSize: "0.8125rem", marginTop: 4 }}>{item.target}</div>
                <div className="d-flex flex-wrap align-items-center gap-1 mt-1">
                  <span className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                    {item.channel}
                  </span>
                  <span className="wm-sim-badge">SIMULATED</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S3 — ACTIVE INCIDENT ------------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="active-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="active-heading">
              <i className={`bi bi-activity ${active ? "wm-pulse" : ""}`} aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
              Active incident
            </h2>
            <p className="wm-section-sub">Live severity, status, agent and notifications. Opens a drawer with comms, repatriation and audit.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setNotifyOpen(true)}>
              <i className="bi bi-bell" aria-hidden="true" />
              Alert contacts
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPlanOpen(true)}>
              <i className="bi bi-backpack2" aria-hidden="true" />
              Safety plan
            </button>
          </div>
        </div>

        {active ? (
          <div className="wm-active-card">
            <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
              <div>
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-sos")}>
                    <i className="bi bi-broadcast-pin wm-pulse" aria-hidden="true" />
                    {active.status.replace("-", " ")}
                  </span>
                  <span className="wm-chip" style={chipStyle(severityTone(active.severity))}>
                    severity {active.severity}
                  </span>
                  <span className="wm-chip wm-chip--neutral">{active.categoryLabel}</span>
                  <span className="wm-num" style={{ fontWeight: 700 }}>
                    {active.ref}
                  </span>
                </div>
                <div className="mt-2" style={{ fontWeight: 600 }}>
                  {active.city}, {active.country}
                </div>
                <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>
                  {active.outcome} · started {active.started}
                </div>
              </div>
              <div className="text-end">
                <div className="wm-label">Agent ETA</div>
                <div className="wm-num" style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--brand-sos)" }}>
                  {active.eta ?? "—"}
                </div>
              </div>
            </div>

            <div className="wm-status-rail mt-3" aria-label={`Incident stage: ${active.status}`}>
              {statusOrder.map((status, index) => {
                const currentIndex = statusOrder.indexOf(active.status);
                const done = index <= currentIndex;
                return (
                  <div key={status} className={`wm-status-node${done ? " wm-status-node--done" : ""}`}>
                    <span className="wm-status-dot" />
                    <span className="wm-status-label">{status.replace("-", " ")}</span>
                  </div>
                );
              })}
            </div>

            <div className="row g-2 mt-3">
              <div className="col-12 col-md-6 col-xl-3">
                <div className="wm-card p-2 px-3 h-100">
                  <div className="wm-label">Assigned agent</div>
                  <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{active.agent}</div>
                  <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                    {active.agentDesk}
                  </div>
                </div>
              </div>
              <div className="col-12 col-md-6 col-xl-3">
                <div className="wm-card p-2 px-3 h-100">
                  <div className="wm-label">Family notified</div>
                  <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{active.familyNotified ? "Yes — Esther Otieno" : "Not yet"}</div>
                </div>
              </div>
              <div className="col-12 col-md-6 col-xl-3">
                <div className="wm-card p-2 px-3 h-100">
                  <div className="wm-label">Consulate notified</div>
                  <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{active.consulateNotified ? `Yes — ${active.country}` : "Not needed"}</div>
                </div>
              </div>
              <div className="col-12 col-md-6 col-xl-3">
                <div className="wm-card p-2 px-3 h-100">
                  <div className="wm-label">Fund claim</div>
                  <div className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>
                    {active.fundClaimKes ? kes(active.fundClaimKes) : "None opened"}
                  </div>
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3">
              <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" onClick={() => setThreadOpen(true)}>
                <i className="bi bi-chat-dots" aria-hidden="true" />
                Open live thread
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setRepatriation(activeRepatriation)}>
                <i className="bi bi-airplane" aria-hidden="true" />
                Repatriation status
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openIncident(active)}>
                Full incident
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setExportOpen(true)}>
                <i className="bi bi-file-earmark-arrow-down" aria-hidden="true" />
                Export
              </button>
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setResolveOpen(true)}>
                Mark resolved
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 text-center" style={{ border: "1px dashed var(--border-strong)", borderRadius: 12 }}>
            <i className="bi bi-shield-check" aria-hidden="true" style={{ fontSize: "1.5rem", color: "var(--brand-secondary)" }} />
            <p className="mb-2 mt-2">No active incident. Your console is clear.</p>
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" onClick={() => setTriggerOpen(true)}>
                Trigger SOS anyway
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={confirmSafety}>
                Confirm safety
              </button>
            </div>
          </div>
        )}
      </section>

      {/* S4 — INCIDENT HISTORY ----------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="history-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="history-heading">
              <i className="bi bi-clock-history" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Incident history
            </h2>
            <p className="wm-section-sub">Every past incident with category, country, outcome, agent and resolution.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setFilterOpen(true)}>
            <i className="bi bi-funnel" aria-hidden="true" />
            Filters
          </button>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <span className="wm-muted" style={{ fontSize: "0.8125rem" }}>
            <strong className="wm-num">{filteredHistory.length}</strong> incidents
          </span>
          {categoryFilter !== "All categories" ? (
            <button type="button" className="wm-chip" style={chipStyle("--brand-sos")} onClick={() => setCategoryFilter("All categories")}>
              {categoryFilter}
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
          {severityFilter !== "All severities" ? (
            <button type="button" className="wm-chip" style={chipStyle("--brand-warning")} onClick={() => setSeverityFilter("All severities")}>
              {severityFilter}
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
          {yearFilter !== "All years" ? (
            <button type="button" className="wm-chip wm-chip--neutral" onClick={() => setYearFilter("All years")}>
              {yearFilter}
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Resolved SOS incidents with category, country, outcome and agent</caption>
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Date (EAT)</th>
                <th scope="col">Category</th>
                <th scope="col">Country</th>
                <th scope="col">Outcome</th>
                <th scope="col">Agent</th>
                <th scope="col">Resolution</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.map((row) => (
                <tr key={row.id}>
                  <td data-label="Reference" className="wm-num" style={{ fontSize: "0.75rem", fontWeight: 600 }}>
                    {row.ref}
                  </td>
                  <td data-label="Date (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>
                    {row.started}
                  </td>
                  <td data-label="Category">
                    <span className="wm-chip" style={chipStyle(severityTone(row.severity))}>
                      {row.categoryLabel}
                    </span>
                  </td>
                  <td data-label="Country">{row.country}</td>
                  <td data-label="Outcome">{row.outcome}</td>
                  <td data-label="Agent">
                    <div style={{ fontSize: "0.8125rem" }}>{row.agent}</div>
                    <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {row.agentDesk}
                    </div>
                  </td>
                  <td data-label="Resolution">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(row.status))}>
                      {row.status}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex flex-wrap gap-1 justify-content-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openIncident(row)}>
                        View
                      </button>
                      <button
                        type="button"
                        className="wm-btn wm-btn--ghost wm-btn--sm"
                        onClick={() => {
                          setIncident(row);
                          setExportOpen(true);
                        }}
                      >
                        Export
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={8} data-label="">
                    <div className="text-center py-4">
                      <p className="mb-2">No incident matches these filters.</p>
                      <button
                        type="button"
                        className="wm-btn wm-btn--primary wm-btn--sm"
                        onClick={() => {
                          setCategoryFilter("All categories");
                          setSeverityFilter("All severities");
                          setYearFilter("All years");
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* S5 — EMERGENCY CONTACTS --------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="contacts-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="contacts-heading">
              <i className="bi bi-people" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Emergency contacts
            </h2>
            <p className="wm-section-sub">Your people, the WORKMO 24/7 line and the consulates for your countries. Numbers are labelled SIMULATED where they are test lines.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setNotifyOpen(true)}>
              <i className="bi bi-bell" aria-hidden="true" />
              Test alert
            </button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setContactForm({ open: true, contact: null })}>
              <i className="bi bi-person-plus" aria-hidden="true" />
              Add contact
            </button>
          </div>
        </div>

        <div className="row g-3">
          {[
            { key: "kin" as const, label: "My people", icon: "bi-house-heart" },
            { key: "workmo" as const, label: "WORKMO 24/7", icon: "bi-headset" },
            { key: "consulate" as const, label: "Consulates", icon: "bi-buildings" },
          ].map((group) => (
            <div className="col-12 col-xl-4" key={group.key}>
              <div className="wm-card p-3 h-100">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <i className={`bi ${group.icon}`} aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
                  <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{group.label}</span>
                  <span className="wm-num ms-auto wm-muted" style={{ fontSize: "0.75rem" }}>
                    {emergencyContacts.filter((contact) => contact.group === group.key).length}
                  </span>
                </div>
                <div className="d-flex flex-column gap-2">
                  {emergencyContacts
                    .filter((contact) => contact.group === group.key)
                    .map((contact) => (
                      <div key={contact.id} className="d-flex flex-wrap align-items-center gap-2 p-2" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
                        <div className="flex-grow-1" style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{contact.name}</div>
                          <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                            {contact.relation}
                          </div>
                          <div className="wm-num" style={{ fontSize: "0.75rem" }}>
                            {contact.phone}
                          </div>
                          {contact.simulated ? <span className="wm-sim-badge">SIMULATED LINE</span> : null}
                        </div>
                        <div className="d-flex gap-1">
                          <button
                            type="button"
                            className="wm-icon-btn"
                            style={{ width: 30, height: 30 }}
                            aria-label={`Call ${contact.name}`}
                            onClick={() => setContactCall({ open: true, name: contact.name, phone: contact.phone, simulated: contact.simulated })}
                          >
                            <i className="bi bi-telephone" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="wm-icon-btn"
                            style={{ width: 30, height: 30 }}
                            aria-label={`Edit ${contact.name}`}
                            onClick={() => setContactForm({ open: true, contact })}
                          >
                            <i className="bi bi-pencil" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S6 — SAFETY CHECK-IN ------------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="checkin-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="checkin-heading">
              <i className="bi bi-clock-history" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Safety check-in
            </h2>
            <p className="wm-section-sub">
              {cadence} while abroad. A missed check-in auto-alerts WORKMO and a handler calls you within {checkInCadence.missedAlertAfter}.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setCadenceOpen(true)}>
              <i className="bi bi-alarm" aria-hidden="true" />
              Change cadence
            </button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={confirmSafety}>
              <i className="bi bi-check2-circle" aria-hidden="true" />
              Confirm safety
            </button>
          </div>
        </div>

        <div className="row g-3 mb-3">
          <div className="col-12 col-md-4">
            <div className="wm-card p-3 h-100">
              <div className="wm-label">Next check-in due</div>
              <div className="wm-num" style={{ fontSize: "1.125rem", fontWeight: 700 }}>
                {checkInCadence.nextDue}
              </div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                Last confirmed {checkInCadence.lastConfirmed}
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="wm-card p-3 h-100">
              <div className="wm-label">Streak</div>
              <div className="wm-num" style={{ fontSize: "1.125rem", fontWeight: 700 }}>
                {checkInCadence.streak} check-ins
              </div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                {confirmedCount} confirmed · {missedCount} missed · {checkIns.length} total
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="wm-card p-3 h-100">
              <div className="wm-label">Channels</div>
              <div className="d-flex flex-wrap gap-1 mt-1">
                {checkInCadence.channels.map((channel) => (
                  <span key={channel} className="wm-chip wm-chip--neutral">
                    {channel}
                  </span>
                ))}
              </div>
              <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>
                Windows {checkInCadence.windows.join(" · ")}
              </div>
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Recent safety check-ins with status and notes</caption>
            <thead>
              <tr>
                <th scope="col">Check-in (EAT)</th>
                <th scope="col">Place</th>
                <th scope="col">Method</th>
                <th scope="col">Status</th>
                <th scope="col">Note</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {checkIns.map((item) => (
                <tr key={item.id}>
                  <td data-label="Check-in (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>
                    {item.at}
                  </td>
                  <td data-label="Place">{item.place}</td>
                  <td data-label="Method">
                    <span className="wm-chip wm-chip--neutral">{item.method}</span>
                  </td>
                  <td data-label="Status">
                    <span
                      className="wm-chip wm-chip--dot"
                      style={chipStyle(item.status === "confirmed" ? "--brand-success" : item.status === "late" ? "--brand-warning" : "--brand-sos")}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td data-label="Note" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                    {item.note}
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex flex-wrap gap-1 justify-content-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setCheckInDetail(item)}>
                        View
                      </button>
                      <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={confirmSafety}>
                        Confirm
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S7 — REPATRIATION STATUS -------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="repatriation-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="repatriation-heading">
              <i className="bi bi-airplane" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
              Repatriation status
            </h2>
            <p className="wm-section-sub">If extraction is in progress: transport arranged, pickup point, destination, ETA and agent.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPickupOpen(true)}>
              <i className="bi bi-geo-alt" aria-hidden="true" />
              Update pickup
            </button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setRepatriation(activeRepatriation)}>
              Full status
            </button>
          </div>
        </div>

        <div className="wm-repat-card">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
            <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-primary")}>
              {activeRepatriation.status}
            </span>
            <span className="wm-chip wm-chip--neutral">{activeRepatriation.transport}</span>
            <span className="wm-num ms-auto" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>
              {activeRepatriation.flight}
            </span>
          </div>
          <div className="row g-3">
            {[
              { label: "Pickup point", value: pickup, icon: "bi-geo-alt-fill" },
              { label: "Destination", value: activeRepatriation.destination, icon: "bi-flag-fill" },
              { label: "Estimated arrival", value: activeRepatriation.eta, icon: "bi-clock-history" },
              { label: "Agent", value: activeRepatriation.agent, icon: "bi-person-badge-fill" },
            ].map((item) => (
              <div className="col-12 col-md-6 col-xl-3" key={item.label}>
                <div className="wm-card p-3 h-100">
                  <div className="d-flex align-items-center gap-1">
                    <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
                    <span className="wm-label">{item.label}</span>
                  </div>
                  <div style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{item.value}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
            <p className="mb-0 flex-grow-1" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              {activeRepatriation.note}
            </p>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setThreadOpen(true)}>
              <i className="bi bi-chat-dots" aria-hidden="true" />
              Message agent
            </button>
          </div>
        </div>

        <div className="wm-label mt-3 mb-1">Past repatriations</div>
        <div className="row g-2">
          {[
            { id: "rp-01", destination: "Nairobi JKIA", eta: "12 May 2022 · 18:10 EAT", agent: "Kevin Omondi", flight: "ET 801 · Doha → Nairobi", transport: "Commercial flight", pickup: "Employer camp, Mesaieed", note: "Completed — air ambulance settled KES 180,000 from the fund.", status: "arrived" as const },
            { id: "rp-02", destination: "Nairobi JKIA", eta: "04 Oct 2023 · 18:00 EAT", agent: "Ali Mwangi", flight: "Charter 12A · Port Sudan → Nairobi", transport: "Evacuation convoy + flight", pickup: "Port Sudan harbour", note: "Completed — 3 WORKMO workers evacuated safely.", status: "arrived" as const },
          ].map((past) => (
            <div className="col-12 col-md-6" key={past.id}>
              <div className="wm-card p-3 h-100">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-success")}>
                    {past.status}
                  </span>
                  <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
                    {past.flight}
                  </span>
                </div>
                <div className="mt-2" style={{ fontWeight: 600, fontSize: "0.875rem" }}>
                  {past.destination}
                </div>
                <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  {past.eta} · agent {past.agent}
                </div>
                <button
                  type="button"
                  className="wm-btn wm-btn--ghost wm-btn--sm px-0 mt-1"
                  onClick={() =>
                    setRepatriation({
                      id: past.id,
                      status: past.status,
                      transport: past.transport,
                      pickup: past.pickup,
                      destination: past.destination,
                      eta: past.eta,
                      agent: past.agent,
                      flight: past.flight,
                      note: past.note,
                    })
                  }
                >
                  View record
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S8 — SOS FUND + SAFETY TIPS ----------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="fund-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="fund-heading">
              <i className="bi bi-heart-pulse" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              SOS fund &amp; safety tips
            </h2>
            <p className="wm-section-sub">Your emergency balance, how to add to it, and the habits that keep incidents from starting.</p>
          </div>
          <Link href="/finance/sos-fund" className="wm-btn wm-btn--outline wm-btn--sm">
            Manage contributions
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>

        <div className="row g-3 mb-3">
          <div className="col-12 col-lg-5">
            <div className="wm-card p-3 h-100" style={{ background: "rgba(255,176,32,0.08)", borderColor: "rgba(255,176,32,0.35)" }}>
              <div className="d-flex flex-wrap align-items-center gap-3">
                <FundRing percent={fundPercent} />
                <div className="flex-grow-1">
                  <div className="wm-label">Balance</div>
                  <div className="wm-num" style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                    {kes(fundBalance)}
                  </div>
                  <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                    of {kes(fundState.target)} target · {kes(fundState.monthly)} per month
                  </div>
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    <span className="wm-chip wm-chip--neutral">{fundState.paybill}</span>
                    <span className="wm-chip wm-chip--neutral">Account {fundState.account}</span>
                  </div>
                </div>
              </div>
              <div className="d-flex flex-wrap gap-2 mt-3">
                <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setFundOpen(true)}>
                  <i className="bi bi-plus-circle" aria-hidden="true" />
                  Contribute now
                </button>
                <Link href="/finance/sos-fund" className="wm-btn wm-btn--outline wm-btn--sm">
                  Open F-11
                </Link>
              </div>
              <div className="wm-muted mt-2" style={{ fontSize: "0.75rem" }}>
                Claims paid from the fund: {kes(fundState.claimsPaid)} across {history.filter((item) => item.fundClaimKes > 0).length} incidents.
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-7">
            <div className="wm-card p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="wm-label">Recent contributions</span>
                <span className="wm-sim-badge">SIMULATED LEDGER</span>
              </div>
              <div style={{ width: "100%", height: 150 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={fundChart} margin={{ top: 8, right: 4, bottom: 0, left: -18 }}>
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value: number) => [kes(value), "Contribution"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10, border: "1px solid var(--border-subtle)" }} />
                    <Bar dataKey="amount" fill="var(--brand-accent)" radius={[6, 6, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="d-flex flex-wrap gap-2 mt-2">
                {fundEntries.slice(0, 4).map((entry) => (
                  <span key={entry.id} className="wm-chip wm-chip--neutral">
                    {entry.at.slice(0, 6)} · {kes(Math.abs(entry.amount))}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="wm-label mb-1">Safety tips</div>
        {safetyTips.map((tip, index) => (
          <div key={tip.title} className="mb-2">
            <button
              type="button"
              className="d-flex w-100 align-items-center gap-2 p-3 text-start wm-card wm-hover-lift"
              style={{ borderRadius: 12, cursor: "pointer" }}
              aria-expanded={tipOpen === index}
              onClick={() => setTipOpen(tipOpen === index ? null : index)}
            >
              <i className={`bi ${tipOpen === index ? "bi-dash-circle" : "bi-plus-circle"}`} aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
              <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{tip.title}</span>
            </button>
            {tipOpen === index ? (
              <div className="p-3 px-4" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                {tip.body}
              </div>
            ) : null}
          </div>
        ))}
      </section>

      {/* ————— overlays ————— */}
      <TriggerSosWizard
        open={triggerOpen}
        onClose={() => setTriggerOpen(false)}
        onTriggered={(ref, category) => {
          const meta = sosCategories.find((item) => item.label === category);
          const newActive: SosIncident = {
            id: `sos-live-${ref}`,
            ref,
            category: meta?.key ?? "employer-abuse",
            categoryLabel: category,
            severity: meta?.severity ?? "high",
            status: "triggered",
            country: "Saudi Arabia",
            city: "Riyadh — Al Noor housing",
            worker: "Oscar Kipkania",
            agent: "Ali Mwangi",
            agentDesk: "Gulf ops",
            started: "just now · EAT",
            resolvedAt: null,
            outcome: "Live — awaiting acknowledgement",
            familyNotified: true,
            consulateNotified: true,
            eta: "60 min",
            fundClaimKes: 0,
            summary: "Triggered from the SOS console.",
          };
          setActive(newActive);
          try {
            if (typeof BroadcastChannel !== "undefined") new BroadcastChannel("workmo-sos").postMessage({ type: "incident-triggered", ref });
          } catch {
            // cross-tab sync is best effort
          }
        }}
      />

      <DispatchModal open={dispatchOpen} onClose={() => setDispatchOpen(false)} />

      <IncidentDetailDrawer
        incident={incident}
        open={Boolean(incident)}
        onClose={() => setIncident(null)}
        onThread={() => setThreadOpen(true)}
        onRepatriation={() => setRepatriation(activeRepatriation)}
        onResolve={() => setResolveOpen(true)}
        onExport={() => setExportOpen(true)}
      />

      <CommsThreadModal open={threadOpen} onClose={() => setThreadOpen(false)} incident={incident ?? active} />

      <RepatriationModal
        open={Boolean(repatriation)}
        onClose={() => setRepatriation(null)}
        record={repatriation}
        onPickup={() => {
          setRepatriation(null);
          setPickupOpen(true);
        }}
      />

      <PickupModal
        open={pickupOpen}
        onClose={() => setPickupOpen(false)}
        record={activeRepatriation}
        onSaved={(value) => setPickup(value)}
      />

      <FundModal
        open={fundOpen}
        onClose={() => setFundOpen(false)}
        balance={fundBalance}
        onContributed={(entry) => {
          setFundEntries((current) => [entry, ...current]);
          setFundBalance(entry.balanceAfter);
        }}
      />

      <ResolveModal open={resolveOpen} onClose={() => setResolveOpen(false)} incident={incident ?? active} onResolved={resolvedActive} />

      <ExportIncidentModal open={exportOpen} onClose={() => setExportOpen(false)} incident={incident ?? active} />

      <IncidentFilterModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        category={categoryFilter}
        severity={severityFilter}
        year={yearFilter}
        onChange={(values) => {
          setCategoryFilter(values.category);
          setSeverityFilter(values.severity);
          setYearFilter(values.year);
        }}
        onReset={() => {
          setCategoryFilter("All categories");
          setSeverityFilter("All severities");
          setYearFilter("All years");
          toast.push("History filters cleared.", "info");
        }}
        resultCount={filteredHistory.length}
      />

      <NotifyModal open={notifyOpen} onClose={() => setNotifyOpen(false)} title="Alert emergency contacts" onNotified={(targets) => undefined} />

      <SafetyPlanModal open={planOpen} onClose={() => setPlanOpen(false)} />

      <CheckInModal
        open={checkInOpen}
        onClose={() => setCheckInOpen(false)}
        onConfirmed={(place) => {
          setCheckIns((current) => [
            { id: `ci-${Date.now()}`, at: "just now · EAT", place, method: "App", status: "confirmed", note: "Confirmed safe from the console." },
            ...current,
          ]);
        }}
      />

      <CadenceModal open={cadenceOpen} onClose={() => setCadenceOpen(false)} cadence={cadence} onSaved={setCadence} />

      <CheckInDetailModal
        open={Boolean(checkInDetail)}
        onClose={() => setCheckInDetail(null)}
        checkIn={checkInDetail}
        onConfirmNow={() => {
          setCheckInDetail(null);
          setCheckInOpen(true);
        }}
      />

      <ContactFormModal
        open={contactForm.open}
        onClose={() => setContactForm({ open: false, contact: null })}
        contact={contactForm.contact}
        onSaved={(name) => {
          if (!contactForm.contact) {
            toast.push(`${name} added to your emergency contacts.`, "success");
          }
        }}
      />

      <ContactCallModal
        open={contactCall.open}
        onClose={() => setContactCall({ ...contactCall, open: false })}
        name={contactCall.name}
        phone={contactCall.phone}
        simulated={contactCall.simulated}
      />
    </div>
  );
}
