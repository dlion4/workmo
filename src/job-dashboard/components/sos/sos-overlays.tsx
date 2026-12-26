"use client";

import { useEffect, useState } from "react";
import Link from "@/compat/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  checkInCadence,
  fundState,
  sosCategories,
  statusOrder,
  type CheckIn,
  type EmergencyContact,
  type SosCategory,
  type SosIncident,
} from "@/job-dashboard/data/sos";

const severityTone = (severity: string) =>
  severity === "critical" ? "--brand-sos" : severity === "high" ? "--brand-warning" : "--brand-info";

const statusTone = (status: string) =>
  status === "resolved" || status === "repatriated"
    ? "--app-approved"
    : status === "in-extraction" || status === "agent-dispatched"
      ? "--brand-sos"
      : status === "acknowledged"
        ? "--brand-warning"
        : "--app-submitted";

/* ------------------------------------------------------------------ */
/* Trigger SOS — 4-step wizard                                          */
/* ------------------------------------------------------------------ */

const triggerSchema = z.object({
  place: z.string().min(3, "Tell us where you are"),
  country: z.string().min(2, "Country is required"),
  safeToCall: z.boolean(),
  details: z.string().min(20, "Give at least 20 characters so the agent can act"),
});

type TriggerValues = z.infer<typeof triggerSchema>;

export function TriggerSosWizard({
  open,
  onClose,
  onTriggered,
}: {
  open: boolean;
  onClose: () => void;
  onTriggered: (ref: string, category: string) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<SosCategory>("employer-abuse");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ref: string; agent: string; desk: string; fanout: { target: string; channel: string }[] } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
    reset,
  } = useForm<TriggerValues>({
    resolver: zodResolver(triggerSchema),
    mode: "onTouched",
    defaultValues: {
      place: "Al Noor housing, Exit 10, Riyadh",
      country: "Saudi Arabia",
      safeToCall: true,
      details: "Employer has withheld three months of wages and is holding my passport. I cannot leave the housing safely.",
    },
  });

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setResult(null);
    reset({
      place: "Al Noor housing, Exit 10, Riyadh",
      country: "Saudi Arabia",
      safeToCall: true,
      details: "Employer has withheld three months of wages and is holding my passport. I cannot leave the housing safely.",
    });
  }, [open, reset]);

  const safeToCall = watch("safeToCall");
  const country = watch("country");
  const meta = sosCategories.find((item) => item.key === category);

  const next = async () => {
    if (step === 2) {
      const valid = await trigger(["place", "country"], { shouldFocus: true });
      if (!valid) return;
    }
    setStep((current) => Math.min(4, current + 1));
  };

  const submit = handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/sos/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          categoryLabel: meta?.label ?? category,
          place: values.place,
          country: values.country,
          safeToCall: values.safeToCall,
          details: values.details,
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        ref?: string;
        agent?: string;
        agentDesk?: string;
        fanout?: { target: string; channel: string; simulated: boolean }[];
      };
      const ref = payload.ref ?? `WM-SOS-${new Date().getFullYear()}-000`;
      setResult({
        ref,
        agent: payload.agent ?? "Grace Wambui",
        desk: payload.agentDesk ?? "Nairobi desk",
        fanout: payload.fanout?.map((item) => ({ target: item.target, channel: item.channel })) ?? [],
      });
      onTriggered(ref, meta?.label ?? category);
      toast.push(`Incident ${ref} triggered. WORKMO SOS ops acknowledged (SIMULATED fanout).`, "sos");
    } catch {
      toast.push("Trigger failed. Call the 24/7 line: +254 800 720 000.", "sos");
    } finally {
      setSubmitting(false);
    }
  });

  const steps = ["Category", "Location", "Details", "Trigger"];

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={result ? `Incident ${result.ref}` : "Trigger SOS"}
      subtitle={result ? "Live — WORKMO SOS ops acknowledged" : "Four steps · this dispatches a real response"}
      eyebrow="SOS trigger"
      size="lg"
      footer={
        result ? (
          <>
            <Link href="/app/communications" className="wm-btn wm-btn--outline wm-btn--sm">
              Open live thread
            </Link>
            <Link href="/app/timeline" className="wm-btn wm-btn--primary wm-btn--sm">
              View on timeline
            </Link>
          </>
        ) : (
          <>
            <span className="me-auto wm-muted" style={{ fontSize: "0.75rem" }}>
              Step {step} of 4 · {meta?.label}
            </span>
            {step > 1 ? (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>
                Back
              </button>
            ) : null}
            {step < 4 ? (
              <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" onClick={next}>
                Continue
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            ) : (
              <button type="submit" form="wm-sos-form" className="wm-btn wm-btn--sos wm-btn--sm" disabled={submitting}>
                {submitting ? "Dispatching…" : "Trigger SOS"}
              </button>
            )}
          </>
        )
      }
    >
      {result ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(225,29,72,0.08)", borderColor: "rgba(225,29,72,0.3)" }}>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-sos")}>
                triggered
              </span>
              <span className="wm-chip wm-chip--neutral">{result.agent} · {result.desk}</span>
              <span className="wm-num ms-auto" style={{ fontWeight: 700 }}>
                {result.ref}
              </span>
            </div>
            <p className="mb-0 mt-2" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              Acknowledged by WORKMO SOS operations. Your assigned agent is being paged and will call within 60 seconds if it is safe
              to speak.
            </p>
          </div>
          <div className="wm-label">Dispatch fanout</div>
          <div className="d-flex flex-column gap-2">
            {result.fanout.map((item) => (
              <div key={item.target} className="d-flex flex-wrap align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
                <i className="bi bi-send-check" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
                <span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{item.target}</span>
                <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  {item.channel}
                </span>
                <span className="wm-sim-badge ms-auto">SIMULATED</span>
              </div>
            ))}
          </div>
          <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
            Keep this reference. It is visible in your incident console, timeline and communications thread.
          </p>
        </div>
      ) : (
        <form id="wm-sos-form" onSubmit={submit} noValidate>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {steps.map((label, index) => (
              <li key={label} className="flex-grow-1">
                <div
                  className="d-flex align-items-center gap-2 p-2 px-3 h-100"
                  style={{
                    borderRadius: 10,
                    border: `1px solid ${step >= index + 1 ? "var(--brand-sos)" : "var(--border-subtle)"}`,
                    background: step >= index + 1 ? "rgba(225,29,72,0.07)" : "var(--surface-1)",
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
                      background: step >= index + 1 ? "var(--brand-sos)" : "var(--surface-3)",
                      color: step >= index + 1 ? "var(--text-on-primary)" : "var(--text-secondary)",
                    }}
                  >
                    {step > index + 1 ? "✓" : index + 1}
                  </span>
                  <span className="text-truncate">{label}</span>
                </div>
              </li>
            ))}
          </ol>

          {step === 1 ? (
            <div className="d-flex flex-column gap-3">
              <div className="row g-2">
                {sosCategories.map((item) => (
                  <div className="col-12 col-sm-6 col-xl-4" key={item.key}>
                    <button
                      type="button"
                      className={`wm-btn w-100 ${category === item.key ? "wm-btn--sos" : "wm-btn--outline"}`}
                      style={{ height: "auto", padding: "10px 12px", textAlign: "left", flexDirection: "column", alignItems: "flex-start" }}
                      onClick={() => setCategory(item.key)}
                      aria-pressed={category === item.key}
                    >
                      <span className="d-flex align-items-center gap-2">
                        <i className={`bi ${item.icon}`} aria-hidden="true" />
                        <span style={{ fontWeight: 600 }}>{item.label}</span>
                      </span>
                      <span style={{ fontSize: "0.6875rem", opacity: 0.85, whiteSpace: "normal" }}>{item.detail}</span>
                    </button>
                  </div>
                ))}
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
                <span className="wm-label">Severity</span>
                <span className="wm-chip" style={chipStyle(severityTone(meta?.severity ?? "high"))}>
                  {meta?.severity}
                </span>
                <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  Severity decides whether the duty officer or the SOS command centre picks up first.
                </span>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <label className="wm-label" htmlFor="sos-country">
                  Country
                </label>
                <select id="sos-country" className="form-select mt-1" {...register("country")}>
                  {["Saudi Arabia", "UAE", "Qatar", "Japan", "Germany", "Netherlands", "USA", "Canada", "Kenya", "Uganda", "Tanzania"].map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
                {errors.country ? <div className="wm-field-error">{errors.country.message}</div> : null}
              </div>
              <div>
                <label className="wm-label" htmlFor="sos-place">
                  Where are you right now? (street, building, landmark)
                </label>
                <input id="sos-place" className="form-control mt-1" {...register("place")} />
                {errors.place ? <div className="wm-field-error">{errors.place.message}</div> : null}
              </div>
              <div className="d-flex flex-wrap align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
                <i className="bi bi-geo-alt-fill" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
                <span style={{ fontSize: "0.8125rem" }}>
                  Live location: <strong className="wm-num">24.7136° N, 46.6753° E</strong>
                </span>
                <span className="wm-sim-badge ms-auto">SIMULATED GPS</span>
              </div>
              {country === "Kenya" ? (
                <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
                  In Kenya, the Nairobi desk responds directly — no consular notification is needed.
                </p>
              ) : (
                <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
                  Your consulate for {country} is notified automatically with your reference and location.
                </p>
              )}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <span className="wm-label">Is it safe for WORKMO to call you?</span>
                <div className="d-flex flex-wrap gap-2 mt-1">
                  <button
                    type="button"
                    className={`wm-btn wm-btn--sm ${safeToCall ? "wm-btn--sos" : "wm-btn--outline"}`}
                    onClick={() => setValue("safeToCall", true, { shouldValidate: true })}
                    aria-pressed={safeToCall}
                  >
                    <i className="bi bi-telephone-fill" aria-hidden="true" />
                    Yes — call me
                  </button>
                  <button
                    type="button"
                    className={`wm-btn wm-btn--sm ${!safeToCall ? "wm-btn--navy" : "wm-btn--outline"}`}
                    onClick={() => setValue("safeToCall", false, { shouldValidate: true })}
                    aria-pressed={!safeToCall}
                  >
                    <i className="bi bi-phone-vibrate" aria-hidden="true" />
                    No — message only
                  </button>
                </div>
              </div>
              <div>
                <label className="wm-label" htmlFor="sos-details">
                  What is happening? (min 20 characters)
                </label>
                <textarea id="sos-details" className="form-control mt-1" rows={4} {...register("details")} />
                {errors.details ? <div className="wm-field-error">{errors.details.message}</div> : null}
              </div>
              <div className="d-flex flex-wrap gap-2">
                {["I am hidden and cannot speak", "Documents withheld", "Wages unpaid", "Threats at work", "I need medical help"].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="wm-btn wm-btn--ghost wm-btn--sm"
                    onClick={() => {
                      const current = watch("details");
                      setValue("details", `${current} ${chip}.`.trim(), { shouldValidate: true });
                    }}
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-3" style={{ background: "rgba(225,29,72,0.06)", borderColor: "rgba(225,29,72,0.28)" }}>
                <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                  <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-sos")}>
                    {meta?.label}
                  </span>
                  <span className="wm-chip" style={chipStyle(severityTone(meta?.severity ?? "high"))}>
                    severity {meta?.severity}
                  </span>
                  <span className="wm-chip wm-chip--neutral">{safeToCall ? "Safe to call" : "Message only"}</span>
                </div>
                <div style={{ fontSize: "0.8125rem" }}>
                  <strong>{watch("place")}</strong>, {watch("country")}
                </div>
                <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                  {watch("details")}
                </p>
              </div>
              <div>
                <span className="wm-label">Who is notified</span>
                <div className="d-flex flex-column gap-1 mt-1">
                  {["WORKMO SOS operations — in-app + dashboard", `Assigned agent — ${country === "Kenya" ? "Grace Wambui, Nairobi desk" : "Ali Mwangi, Gulf ops"}`, "Emergency contact — Esther Otieno (+254 733 240 176)", ...(country !== "Kenya" ? [`Consulate — ${country} duty officer`] : [])].map((item) => (
                    <div key={item} className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
                      <i className="bi bi-check2-circle" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
                      {item}
                    </div>
                  ))}
                </div>
              </div>
              <p className="mb-0">
                <span className="wm-sim-badge">SIMULATED FANOUT</span>{" "}
                <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  In production this page dispatches SMS, WhatsApp and a duty-officer call.
                </span>
              </p>
            </div>
          ) : null}
        </form>
      )}
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Incident detail drawer — 4 tabs                                      */
/* ------------------------------------------------------------------ */

export function IncidentDetailDrawer({
  incident,
  open,
  onClose,
  onThread,
  onRepatriation,
  onResolve,
  onExport,
}: {
  incident: SosIncident | null;
  open: boolean;
  onClose: () => void;
  onThread: () => void;
  onRepatriation: () => void;
  onResolve: () => void;
  onExport: () => void;
}) {
  const [tab, setTab] = useState<"overview" | "comms" | "repatriation" | "audit">("overview");

  useEffect(() => {
    if (open) setTab("overview");
  }, [open, incident?.id]);

  if (!incident) return null;
  const currentIndex = statusOrder.indexOf(incident.status);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={incident.ref}
      subtitle={`${incident.categoryLabel} · ${incident.city}, ${incident.country}`}
      eyebrow={incident.status === "resolved" ? "Incident record" : "Live incident"}
      kind="drawer"
      size="drawer-wide"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onExport}>
            <i className="bi bi-file-earmark-arrow-down" aria-hidden="true" />
            Export
          </button>
          {incident.status !== "resolved" ? (
            <>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onThread}>
                <i className="bi bi-chat-dots" aria-hidden="true" />
                Thread
              </button>
              <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" onClick={onResolve}>
                Resolve
              </button>
            </>
          ) : (
            <Link href="/app/timeline" className="wm-btn wm-btn--primary wm-btn--sm">
              Open timeline
            </Link>
          )}
        </>
      }
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="wm-chip wm-chip--dot" style={chipStyle(severityTone(incident.severity))}>
          {incident.severity}
        </span>
        <span className="wm-chip" style={chipStyle(statusTone(incident.status))}>
          {incident.status}
        </span>
        <span className="wm-chip wm-chip--neutral">{incident.agent} · {incident.agentDesk}</span>
        <span className="wm-muted ms-auto wm-num" style={{ fontSize: "0.75rem" }}>
          {incident.started}
        </span>
      </div>

      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Incident tabs">
        {[
          { key: "overview" as const, label: "Overview", icon: "bi-activity" },
          { key: "comms" as const, label: "Comms", icon: "bi-chat-dots" },
          { key: "repatriation" as const, label: "Repatriation", icon: "bi-airplane" },
          { key: "audit" as const, label: "Audit", icon: "bi-clock-history" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--sos" : "wm-btn--ghost"}`}
            onClick={() => setTab(item.key)}
          >
            <i className={`bi ${item.icon}`} aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <div className="wm-label mb-1">Progress</div>
            <div className="d-flex flex-column gap-2">
              {statusOrder.map((status, index) => (
                <div key={status} className="d-flex align-items-start gap-2">
                  <span
                    className="d-grid"
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 999,
                      placeItems: "center",
                      background: index <= currentIndex ? "var(--brand-sos)" : "var(--surface-3)",
                      color: index <= currentIndex ? "var(--text-on-primary)" : "var(--text-tertiary)",
                      fontSize: "0.625rem",
                      flex: "0 0 auto",
                    }}
                  >
                    <i className={`bi ${index <= currentIndex ? "bi-check-lg" : "bi-circle"}`} aria-hidden="true" />
                  </span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem", textTransform: "capitalize" }}>{status.replace("-", " ")}</div>
                    {index === currentIndex ? (
                      <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                        Current stage · {incident.outcome}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label mb-1">What happened</div>
            <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              {incident.summary}
            </p>
          </div>
          <div className="row g-2">
            {[
              { label: "Family notified", value: incident.familyNotified ? "Yes" : "Not yet", icon: "bi-people" },
              { label: "Consulate notified", value: incident.consulateNotified ? "Yes" : "Not needed", icon: "bi-buildings" },
              { label: "Agent ETA", value: incident.eta ?? "—", icon: "bi-stopwatch" },
              { label: "Fund claim", value: incident.fundClaimKes ? kes(incident.fundClaimKes) : "None", icon: "bi-cash-stack" },
            ].map((item) => (
              <div className="col-6" key={item.label}>
                <div className="wm-card p-2 px-3 h-100">
                  <div className="d-flex align-items-center gap-1">
                    <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
                    <span className="wm-label">{item.label}</span>
                  </div>
                  <div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                    {item.value}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onRepatriation}>
              Repatriation status
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onThread}>
              Message agent
            </button>
          </div>
        </div>
      ) : null}

      {tab === "comms" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label mb-1">Assigned agent</div>
            <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>
              {incident.agent} · {incident.agentDesk}
            </div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
              Response SLA: 60 seconds for critical, 10 minutes for high.
            </div>
          </div>
          <div className="d-flex flex-column gap-2">
            {[
              { who: "WORKMO SOS ops", at: incident.started, text: "Incident received. Agent paged. Stay where you are unless it is unsafe." },
              { who: incident.agent, at: incident.started, text: "I am en route. Keep your phone silent and answer only if it is safe." },
              { who: "You", at: incident.started, text: "Understood. I am hidden in the back room." },
            ].map((message, index) => (
              <div key={index} className="p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
                <div className="d-flex justify-content-between gap-2">
                  <strong style={{ fontSize: "0.75rem" }}>{message.who}</strong>
                  <span className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                    {message.at}
                  </span>
                </div>
                <div style={{ fontSize: "0.8125rem" }}>{message.text}</div>
              </div>
            ))}
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onThread}>
              Reply in thread
            </button>
            <Link href="/app/communications" className="wm-btn wm-btn--ghost wm-btn--sm">
              Full communications
            </Link>
          </div>
          <span className="wm-sim-badge">SIMULATED THREAD</span>
        </div>
      ) : null}

      {tab === "repatriation" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(14,165,98,0.07)", borderColor: "rgba(14,165,98,0.3)" }}>
            <div className="wm-label">Current arrangement</div>
            <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>Commercial flight + airport transfer</div>
            <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              KQ 533 · Riyadh → Nairobi · 04 Feb 07:40 local. Agent meets you at the housing gate.
            </p>
          </div>
          <div className="row g-2">
            {[
              { label: "Pickup point", value: "Al Noor housing, Exit 10" },
              { label: "Destination", value: "Nairobi JKIA, Terminal 1A" },
              { label: "Estimated arrival", value: "04 Feb 2025 · 21:35 EAT" },
              { label: "Agent", value: incident.agent },
            ].map((item) => (
              <div className="col-12 col-sm-6" key={item.label}>
                <div className="wm-label">{item.label}</div>
                <div style={{ fontSize: "0.8125rem" }}>{item.value}</div>
              </div>
            ))}
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onRepatriation}>
              Full repatriation status
            </button>
            <Link href="/app/documents" className="wm-btn wm-btn--ghost wm-btn--sm">
              Travel documents
            </Link>
          </div>
        </div>
      ) : null}

      {tab === "audit" ? (
        <div className="d-flex flex-column gap-2">
          {[
            { at: incident.started, who: "Worker app", what: "SOS triggered from the console" },
            { at: incident.started, who: "SOS ops", what: "Incident acknowledged — duty officer assigned" },
            { at: incident.started, who: "System", what: "Agent paged: " + incident.agent },
            { at: incident.started, who: "System", what: "Emergency contact notified via SMS" },
            ...(incident.consulateNotified ? [{ at: incident.started, who: "System", what: `Consulate notified — ${incident.country}` }] : []),
            ...(incident.resolvedAt ? [{ at: incident.resolvedAt, who: incident.agent, what: "Incident resolved — post-incident report filed" }] : []),
          ].map((entry, index) => (
            <div key={index} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
              <i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{entry.what}</div>
                <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                  {entry.who} · {entry.at}
                </div>
              </div>
            </div>
          ))}
          <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
            Audit entries are append-only and retained for 7 years under the Data Protection Act 2019.
          </p>
        </div>
      ) : null}
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Check-in confirm                                                     */
/* ------------------------------------------------------------------ */

export function CheckInModal({
  open,
  onClose,
  onConfirmed,
}: {
  open: boolean;
  onClose: () => void;
  onConfirmed: (place: string) => void;
}) {
  const toast = useToast();
  const [place, setPlace] = useState("Riyadh — Al Noor housing");
  const [method, setMethod] = useState("App");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (open) {
      setPlace("Riyadh — Al Noor housing");
      setMethod("App");
      setNote("");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Confirm you are safe"
      subtitle={`Cadence: ${checkInCadence.whileAbroad} · next due ${checkInCadence.nextDue}`}
      eyebrow="Safety check-in"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={place.trim().length < 3 || sending}
            onClick={async () => {
              setSending(true);
              try {
                const response = await fetch("/api/sos/checkin", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ place, method, note }),
                });
                const payload = (await response.json()) as { ok: boolean };
                if (payload.ok) {
                  onConfirmed(place);
                  toast.push(`Check-in recorded from ${place}. WORKMO SOS ops can see it (SIMULATED).`, "success");
                  onClose();
                } else {
                  toast.push("Check-in could not be recorded. Try again.", "warn");
                }
              } catch {
                toast.push("Check-in service unavailable. Use WhatsApp instead.", "warn");
              } finally {
                setSending(false);
              }
            }}
          >
            {sending ? "Recording…" : "Confirm safety"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="checkin-place">
            Where are you?
          </label>
          <input id="checkin-place" className="form-control mt-1" value={place} onChange={(event) => setPlace(event.target.value)} />
        </div>
        <div>
          <span className="wm-label">Send via</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["App", "WhatsApp", "SMS"].map((option) => (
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
          <label className="wm-label" htmlFor="checkin-note">
            Note (optional)
          </label>
          <textarea id="checkin-note" className="form-control mt-1" rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
        </div>
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip" style={chipStyle("--brand-secondary")}>
            Streak {checkInCadence.streak} check-ins
          </span>
          <span className="wm-chip wm-chip--neutral">Missed alert after {checkInCadence.missedAlertAfter}</span>
        </div>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Cadence settings                                                     */
/* ------------------------------------------------------------------ */

export function CadenceModal({
  open,
  onClose,
  cadence,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  cadence: string;
  onSaved: (value: string) => void;
}) {
  const toast = useToast();
  const [selected, setSelected] = useState(cadence);
  const [channels, setChannels] = useState<string[]>(["App", "WhatsApp"]);
  const [alertAfter, setAlertAfter] = useState(checkInCadence.missedAlertAfter);

  useEffect(() => {
    if (open) {
      setSelected(cadence);
      setChannels(["App", "WhatsApp"]);
      setAlertAfter(checkInCadence.missedAlertAfter);
    }
  }, [open, cadence]);

  const toggle = (channel: string) =>
    setChannels((current) => (current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Check-in cadence"
      subtitle="While abroad, missed check-ins alert WORKMO automatically."
      eyebrow="Safety schedule"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onSaved(selected);
              toast.push(`Cadence set to ${selected}. Missed check-ins alert after ${alertAfter}.`, "success");
              onClose();
            }}
          >
            Save cadence
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Check-in every</span>
          <div className="d-flex flex-column gap-1 mt-1">
            {["Every 6 hours", "Every 12 hours", "Every 24 hours", "Twice daily (07:00 & 19:00 EAT)"].map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm justify-content-start ${selected === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setSelected(option)}
                aria-pressed={selected === option}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label">Channels</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["App", "WhatsApp", "SMS"].map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${channels.includes(option) ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => toggle(option)}
                aria-pressed={channels.includes(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label">Alert WORKMO after</span>
          <div className="d-flex gap-2 mt-1">
            {["15 minutes", "30 minutes", "1 hour"].map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${alertAfter === option ? "wm-btn--sos" : "wm-btn--outline"}`}
                onClick={() => setAlertAfter(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Check-in detail                                                       */
/* ------------------------------------------------------------------ */

export function CheckInDetailModal({
  open,
  onClose,
  checkIn,
  onConfirmNow,
}: {
  open: boolean;
  onClose: () => void;
  checkIn: CheckIn | null;
  onConfirmNow: () => void;
}) {
  if (!checkIn) return null;
  const tone = checkIn.status === "confirmed" ? "--brand-success" : checkIn.status === "late" ? "--brand-warning" : "--brand-sos";

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Check-in · ${checkIn.status}`}
      subtitle={`${checkIn.at} · ${checkIn.place}`}
      eyebrow="Safety record"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Close
          </button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onConfirmNow}>
            Confirm safety now
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip wm-chip--dot" style={chipStyle(tone)}>
            {checkIn.status}
          </span>
          <span className="wm-chip wm-chip--neutral">{checkIn.method}</span>
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label mb-1">Note</div>
          <p className="mb-0" style={{ fontSize: "0.8125rem" }}>
            {checkIn.note}
          </p>
        </div>
        {checkIn.status !== "confirmed" ? (
          <div>
            <div className="wm-label mb-1">Auto-alert trail</div>
            <div className="d-flex flex-column gap-1">
              {[
                { at: checkIn.at, text: "Check-in window closed without confirmation" },
                { at: checkIn.at, text: "WORKMO SOS ops alerted — duty officer paged" },
                { at: checkIn.at, text: "Case handler called the worker and the emergency contact" },
                { at: checkIn.at, text: "Worker confirmed safe — incident closed without dispatch" },
              ].map((entry, index) => (
                <div key={index} className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
                  <i className="bi bi-arrow-right-short" aria-hidden="true" style={{ color: "var(--brand-sos)" }} />
                  <span>{entry.text}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Emergency contact form                                               */
/* ------------------------------------------------------------------ */

const contactSchema = z.object({
  name: z.string().min(2, "Name is required"),
  relation: z.string().min(2, "Tell us the relation"),
  phone: z.string().min(9, "Phone must be at least 9 digits"),
  channel: z.string().min(3, "Choose a channel"),
});

type ContactValues = z.infer<typeof contactSchema>;

export function ContactFormModal({
  open,
  onClose,
  contact,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  contact: EmergencyContact | null;
  onSaved: (name: string) => void;
}) {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: { name: "", relation: "", phone: "", channel: "Call" },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      name: contact?.name ?? "",
      relation: contact?.relation ?? "",
      phone: contact?.phone ?? "",
      channel: contact?.channel ?? "Call",
    });
  }, [open, contact, reset]);

  const submit = handleSubmit((values) => {
    onSaved(values.name);
    toast.push(`${values.name} ${contact ? "updated" : "added"} — test alert is SIMULATED.`, "success");
    onClose();
  });

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={contact ? "Edit emergency contact" : "Add emergency contact"}
      subtitle="Notified automatically when you trigger an incident."
      eyebrow="Emergency contacts"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="wm-contact-form" className="wm-btn wm-btn--primary wm-btn--sm">
            {contact ? "Save contact" : "Add contact"}
          </button>
        </>
      }
    >
      <form id="wm-contact-form" onSubmit={submit} noValidate className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="contact-name">
            Name
          </label>
          <input id="contact-name" className="form-control mt-1" {...register("name")} />
          {errors.name ? <div className="wm-field-error">{errors.name.message}</div> : null}
        </div>
        <div>
          <label className="wm-label" htmlFor="contact-relation">
            Relation
          </label>
          <input id="contact-relation" className="form-control mt-1" {...register("relation")} placeholder="e.g. Sister, employer HR" />
          {errors.relation ? <div className="wm-field-error">{errors.relation.message}</div> : null}
        </div>
        <div>
          <label className="wm-label" htmlFor="contact-phone">
            Phone (+254 or country code)
          </label>
          <input id="contact-phone" className="form-control mt-1" {...register("phone")} />
          {errors.phone ? <div className="wm-field-error">{errors.phone.message}</div> : null}
        </div>
        <div>
          <label className="wm-label" htmlFor="contact-channel">
            Preferred channel
          </label>
          <select id="contact-channel" className="form-select mt-1" {...register("channel")}>
            <option>Call</option>
            <option>WhatsApp</option>
            <option>SMS</option>
          </select>
        </div>
        <span className="wm-sim-badge">SIMULATED NOTIFICATIONS</span>
      </form>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Call a number (SIMULATED)                                            */
/* ------------------------------------------------------------------ */

export function ContactCallModal({
  open,
  onClose,
  name,
  phone,
  simulated,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  phone: string;
  simulated: boolean;
}) {
  const toast = useToast();
  const [dialled, setDialled] = useState(false);

  useEffect(() => {
    if (open) setDialled(false);
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Call ${name}`}
      subtitle={phone}
      eyebrow="Contact"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--sos wm-btn--sm"
            onClick={() => {
              setDialled(true);
              toast.push(
                simulated
                  ? `SIMULATED call to ${name} (${phone}). In production this opens your dialer.`
                  : `Dialler opened for ${name} (${phone}).`,
                simulated ? "warn" : "info",
              );
            }}
          >
            <i className="bi bi-telephone-fill" aria-hidden="true" />
            {dialled ? "Call placed (simulated)" : "Place call"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Number</div>
          <div className="wm-num" style={{ fontSize: "1.125rem", fontWeight: 700 }}>
            {phone}
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip wm-chip--neutral">{name}</span>
          {simulated ? <span className="wm-sim-badge">SIMULATED LINE</span> : <span className="wm-chip" style={chipStyle("--brand-secondary")}>On file</span>}
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          {simulated
            ? "Consulate and WORKMO lines are test numbers in this build — never dial them expecting a real answer."
            : "This contact is stored on your profile and used for every incident."}
        </p>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* How dispatch works                                                    */
/* ------------------------------------------------------------------ */

export function DispatchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="How SOS dispatch works"
      subtitle="From your trigger to a person on the ground."
      eyebrow="Playbook"
      size="md"
      footer={
        <Link href="/app/sos" className="wm-btn wm-btn--primary wm-btn--sm">
          Back to console
        </Link>
      }
    >
      <div className="d-flex flex-column gap-3">
        {[
          { step: "0:00", title: "Trigger received", text: "The incident is created and the duty officer sees it on the SOS board." },
          { step: "0:60", title: "Acknowledged", text: "A human acknowledges the incident. If it is safe to call, we call you." },
          { step: "0:05", title: "Agent dispatched", text: "The closest WORKMO agent is paged with your location and category." },
          { step: "0:15", title: "Family & consulate", text: "Your next of kin gets an SMS; consular notification follows for incidents abroad." },
          { step: "0:40", title: "Extraction planned", text: "Transport, pickup point and destination are confirmed with you." },
          { step: "1:30", title: "Repatriated & resolved", text: "You arrive home, the fund claim is settled and a post-incident report is filed." },
        ].map((item) => (
          <div key={item.step} className="d-flex align-items-start gap-3">
            <span
              className="wm-num d-grid"
              style={{
                width: 56,
                height: 30,
                placeItems: "center",
                borderRadius: 8,
                background: "rgba(225,29,72,0.1)",
                border: "1px solid rgba(225,29,72,0.3)",
                color: "var(--brand-sos)",
                fontWeight: 700,
                fontSize: "0.75rem",
                flex: "0 0 auto",
              }}
            >
              {item.step}
            </span>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{item.title}</div>
              <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>
                {item.text}
              </div>
            </div>
          </div>
        ))}
        <p className="mb-0" style={{ fontSize: "0.75rem" }}>
          <span className="wm-sim-badge me-1">TIMINGS ARE TARGETS</span> This build simulates dispatch — no person was actually paged.
        </p>
      </div>
    </Overlay>
  );
}

export const fundStateExport = fundState;
