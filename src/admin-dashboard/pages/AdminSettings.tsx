/**
 * WORKMO · PAGE AD-15 — Settings (/admin/settings)
 * Org config: profile, 10 integrations & vault, automation & scheduling,
 * feature flags & platform caps, RBAC/approval policy, appearance & locale,
 * data & privacy, and webhooks + config audit.
 * RBAC: unauthorized sections and buttons are hidden, never disabled.
 */
import { useMemo, useState } from "react";
import { Link } from "@/admin-dashboard/router";
import type { ColumnDef } from "@tanstack/react-table";

import { ActionsMenu, Avatar, Empty, KpiCard, SectionCard, useToast } from "@/admin-dashboard/components/ui";
import { FlashProvider, useFlash } from "@/admin-dashboard/components/FlashProvider";
import { EXTERNAL_DASHBOARDS } from "@/admin-dashboard/components/AdminShell";
import { usePageStyle } from "@/admin-dashboard/lib/hooks";
import { fmtDate, fmtDateTime, kes, relativeTime } from "@/admin-dashboard/lib/format";
import { ACCOUNTS } from "@/admin-dashboard/data/mock";
import { FX_RATES, INBOUND_WEBHOOK_DOCS } from "@/admin-dashboard/data/settings";
import type { AutomationJob, IntegrationCategory, OutboundWebhook } from "@/admin-dashboard/data/settings";
import { SettingsProvider, useSettings, useSettingsNav, visibleIntegrations } from "@/admin-dashboard/state/settings";
import { useData, useRole } from "@/admin-dashboard/state/store";
import {
  IntegrationStatusBadge, SettingsTable, WebhookStatusBadge, formatCapValue,
} from "./settings-shared";
import SettingsDrawers from "./settings-drawers";
import SettingsModals from "./settings-modals";
import css from "@/admin-dashboard/styles/pages/admin-settings.css-text";

export default function AdminSettings() {
  usePageStyle("admin-settings", css);
  return (
    <SettingsProvider>
      <FlashProvider>
        <div className="page-admin-settings">
          <PageHead />
          <PausedBanner />
          <KpiRow />
          <JumpNav />
          <div className="wm-set-stack">
            <OrgProfileSection />
            <IntegrationsSection />
            <AutomationSection />
            <FeatureFlagsSection />
            <RbacPolicySection />
            <AppearanceSection />
            <DataPrivacySection />
            <WebhooksAuditSection />
          </div>
          <footer className="wm-set-footer">
            <span>
              <i className="bi bi-shield-lock me-1" /> 2FA on every money-touching config · 4-eyes co-sign on caps, rails, PIN &amp; RBAC · Kenya DPA 2019
            </span>
            <span className="wm-code">AD-15 · Settings · EAT (UTC+3)</span>
          </footer>
          <SettingsDrawers />
          <SettingsModals />
        </div>
      </FlashProvider>
    </SettingsProvider>
  );
}

/* ================= Header & Status ================= */

function PageHead() {
  const { sd, perms, actions } = useSettings();
  const { role } = useRole();
  const nav = useSettingsNav();
  const toast = useToast();
  const [testingAll, setTestingAll] = useState(false);

  const testAll = async () => {
    setTestingAll(true);
    const list = visibleIntegrations(role, sd.integrations);
    await Promise.all(list.map((i) => actions.testIntegration(i.id)));
    setTestingAll(false);
    toast.push({
      tone: "success",
      title: `Tested ${list.length} integration adapter${list.length === 1 ? "" : "s"}`,
      msg: "SIMULATED health checks completed — latencies & audit updated.",
    });
  };

  return (
    <header className="wm-set-head wm-reveal">
      <div>
        <nav className="wm-set-crumb" aria-label="Breadcrumb">
          <Link to="/admin">Admin</Link>
          <i className="bi bi-chevron-right" />
          <span>Settings</span>
        </nav>
        <div className="wm-set-title-row">
          <h1>Organisation settings</h1>
          <span className="wm-set-live">
            <span className={`wm-dot ${sd.allPaused ? "wm-dot--red wm-pulse" : "wm-dot--green"}`} />
            {sd.allPaused ? "Automation paused" : "Vault & rails ready"}
            <span className="wm-sim">PHASE 1 · SIMULATED</span>
          </span>
        </div>
        <p>Legal entity, integration adapters, BullMQ scheduling, feature flags, caps, guardrails, locale, privacy, and webhooks.</p>
      </div>
      <div className="wm-set-head-actions">
        {perms.integrations && (
          <button className="btn wm-btn-ghost btn-sm" disabled={testingAll} onClick={() => void testAll()}>
            <i className={`bi ${testingAll ? "bi-arrow-repeat wm-spin" : "bi-activity"} me-1`} />
            {testingAll ? "Checking…" : "Test all adapters"}
          </button>
        )}
        {perms.manageAutomation && (
          <button
            className={`btn ${sd.allPaused ? "wm-btn-accent" : "wm-btn-danger"} btn-sm`}
            onClick={() => nav.open({ confirm: `${sd.allPaused ? "resume-all" : "pause-all"}:sched` })}
          >
            <i className={`bi ${sd.allPaused ? "bi-play-circle" : "bi-pause-circle"} me-1`} />
            {sd.allPaused ? "Resume all jobs" : "Pause all jobs"}
          </button>
        )}
        {perms.export && (
          <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "export" })}>
            <i className="bi bi-file-earmark-lock me-1" /> Config snapshot
          </button>
        )}
      </div>
    </header>
  );
}

function PausedBanner() {
  const { sd, perms } = useSettings();
  const nav = useSettingsNav();
  if (!sd.allPaused) return null;
  return (
    <div className="wm-set-alert wm-reveal" role="alert">
      <i className="bi bi-exclamation-octagon-fill" />
      <span><strong>Emergency pause active:</strong> All BullMQ recurring automation jobs are paused (auto-collection, reminders, payouts, digests).</span>
      {perms.manageAutomation && (
        <button className="btn wm-btn-accent btn-sm ms-auto" onClick={() => nav.open({ confirm: "resume-all:sched" })}>
          Resume all
        </button>
      )}
    </div>
  );
}

function KpiRow() {
  const { sd, perms } = useSettings();
  const { role } = useRole();
  const scopedInts = visibleIntegrations(role, sd.integrations);
  const activeInts = scopedInts.filter((i) => i.status === "configured" || i.status === "connected").length;
  const activeJobs = sd.automations.filter((a) => a.status === "active").length;
  const failedQueue = sd.queue.filter((q) => q.state === "failed").length;
  const enabledFlags = sd.flags.filter((f) => f.enabled).length;
  const activeHooks = sd.webhooks.filter((w) => w.status === "active").length;
  const failingHooks = sd.webhooks.filter((w) => w.status === "failing").length;

  const cards = [
    {
      label: "Adapters in scope",
      value: activeInts,
      icon: "bi-plug-fill",
      tone: "navy" as const,
      delta: { dir: "flat" as const, text: `of ${scopedInts.length} adapters` },
      note: "SIMULATED",
    },
    ...(perms.automation
      ? [{
        label: "Active automations",
        value: activeJobs,
        icon: "bi-clock-history",
        tone: "blue" as const,
        delta: failedQueue > 0 ? { dir: "down" as const, text: `${failedQueue} failed` } : { dir: "up" as const, text: "queue healthy" },
        note: "BullMQ · EAT",
      }]
      : []),
    ...(perms.flags
      ? [{
        label: "Feature flags on",
        value: enabledFlags,
        icon: "bi-toggles",
        tone: "green" as const,
        delta: { dir: "up" as const, text: `${sd.caps.length} caps set` },
        note: `of ${sd.flags.length} flags`,
      }]
      : []),
    ...(perms.webhooks
      ? [{
        label: "Outbound webhooks",
        value: activeHooks,
        icon: "bi-broadcast-pin",
        tone: "gold" as const,
        delta: failingHooks > 0 ? { dir: "down" as const, text: `${failingHooks} failing` } : { dir: "up" as const, text: "HMAC signed" },
        note: `of ${sd.webhooks.length} hooks`,
      }]
      : [{
        label: "Kenyan offices",
        value: sd.offices.length,
        icon: "bi-geo-alt-fill",
        tone: "gold" as const,
        delta: { dir: "up" as const, text: "EAT · UTC+3" },
        note: "Nairobi HQ + hubs",
      }]),
  ];

  return (
    <section className="row row-cols-2 row-cols-xl-4 g-3 wm-set-kpis wm-reveal" aria-label="Settings overview indicators">
      {cards.map((c) => (
        <div className="col" key={c.label}>
          <KpiCard {...c} />
        </div>
      ))}
    </section>
  );
}

function JumpNav() {
  const { perms } = useSettings();
  const links = [
    { id: "wm-org-profile", label: "S1 · Org profile", show: true },
    { id: "wm-integrations", label: "S2 · Integrations", show: perms.integrations },
    { id: "wm-automation", label: "S3 · Automation", show: perms.automation },
    { id: "wm-flags", label: "S4 · Flags & caps", show: perms.flags },
    { id: "wm-rbac-policy", label: "S5 · RBAC policy", show: perms.rbacPolicy },
    { id: "wm-appearance", label: "S6 · Appearance", show: true },
    { id: "wm-privacy", label: "S7 · Data & privacy", show: perms.privacy },
    { id: "wm-webhooks", label: "S8 · Webhooks & audit", show: perms.webhooks },
  ].filter((l) => l.show);

  return (
    <nav className="wm-set-jump wm-scroll wm-reveal" aria-label="Settings sections">
      {links.map((l) => (
        <button
          key={l.id}
          type="button"
          className="wm-chip"
          onClick={() => document.getElementById(l.id)?.scrollIntoView({ behavior: "smooth", block: "start" })}
        >
          {l.label}
        </button>
      ))}
    </nav>
  );
}

/* ================= S1 · Org Profile ================= */

function OrgProfileSection() {
  const { sd, perms } = useSettings();
  const nav = useSettingsNav();
  const { org } = sd;

  return (
    <SectionCard
      id="wm-org-profile"
      icon="bi-building"
      title="Organisation profile"
      sub="Legal entity, Kenyan registration & NEA licence, regional offices, branding tokens, default timezone & currency."
      actions={
        perms.editOrg ? (
          <>
            <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "office", subject: "new" })}>
              <i className="bi bi-plus-circle me-1" /> Add office
            </button>
            <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "org" })}>
              <i className="bi bi-pencil-square me-1" /> Edit profile
            </button>
          </>
        ) : (
          <span className="wm-badge wm-badge--slate">Read only</span>
        )
      }
    >
      <div className="row g-3">
        <div className="col-12 col-xl-7">
          <div className="wm-set-panel h-100">
            <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
              <div className="wm-set-brandmark"><span>W</span></div>
              <div>
                <h3 className="h6 fw-bold mb-0">{org.legalName}</h3>
                <div className="wm-muted">{org.tagline}</div>
              </div>
              <span className="wm-badge wm-badge--green ms-sm-auto"><i className="bi bi-patch-check-fill" /> NEA Licensed</span>
            </div>
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <dl className="wm-def">
                  <dt>Reg. no.</dt><dd className="wm-code">{org.registrationNo}</dd>
                  <dt>NEA licence</dt><dd className="wm-code">{org.neaLicense}</dd>
                  <dt>Licence expiry</dt><dd>{fmtDate(`${org.neaExpiry}T00:00:00+03:00`)}</dd>
                  <dt>KRA PIN</dt><dd className="wm-code">{org.kraPin}</dd>
                  <dt>ODPC reg.</dt><dd className="wm-code">{org.odpcReg}</dd>
                </dl>
              </div>
              <div className="col-12 col-md-6">
                <dl className="wm-def">
                  <dt>Timezone</dt><dd>{org.timezone}</dd>
                  <dt>Currency</dt><dd><strong>{org.currency}</strong> (Kenyan Shilling)</dd>
                  <dt>Support line</dt><dd className="wm-num">{org.supportPhone}</dd>
                  <dt>SOS hotline</dt><dd className="wm-num fw-semibold">{org.sosHotline} (24/7)</dd>
                  <dt>Email</dt><dd>{org.email}</dd>
                </dl>
              </div>
            </div>
            <div className="wm-set-swatches mt-3 pt-3">
              <span className="wm-muted me-2">Brand tokens:</span>
              <span className="wm-set-swatch"><i className="wm-sw wm-sw--primary" /> Trust Blue</span>
              <span className="wm-set-swatch"><i className="wm-sw wm-sw--accent" /> Opportunity Gold</span>
              <span className="wm-set-swatch"><i className="wm-sw wm-sw--navy" /> Command Navy</span>
              <span className="wm-set-swatch"><i className="wm-sw wm-sw--secondary" /> Growth Green</span>
              <span className="wm-set-swatch"><i className="wm-sw wm-sw--sos" /> SOS Crimson</span>
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-5">
          <div className="wm-set-panel h-100">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <strong style={{ fontSize: "0.86rem" }}>Kenyan offices ({sd.offices.length})</strong>
              <span className="wm-muted">EAT operating hours</span>
            </div>
            <div className="wm-set-list">
              {sd.offices.map((o) => (
                <div key={o.id} className="wm-set-office-row">
                  <span className="flex-grow-1 min-w-0">
                    <span className="d-flex align-items-center gap-2 flex-wrap">
                      <strong>{o.city} · {o.label}</strong>
                      {o.isHq && <span className="wm-badge wm-badge--navy">HQ</span>}
                    </span>
                    <small>{o.address} · {o.county} County</small>
                    <small>{o.phone} · Lead: {o.lead}</small>
                  </span>
                  {perms.editOrg && (
                    <ActionsMenu
                      label={`Office actions for ${o.city}`}
                      items={[
                        { icon: "bi-pencil-square", label: "Edit office", onClick: () => nav.open({ dialog: "office", subject: o.id }) },
                        { icon: "bi-trash3", label: "Remove office", danger: true, show: !o.isHq, onClick: () => nav.open({ confirm: `delete-office:${o.id}` }) },
                      ]}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

/* ================= S2 · Integrations & Credentials ================= */

function IntegrationsSection() {
  const { sd, perms, actions } = useSettings();
  const { role } = useRole();
  const nav = useSettingsNav();
  const toast = useToast();
  const { flash, emit } = useFlash();
  const [cat, setCat] = useState<"all" | IntegrationCategory>("all");
  const [q, setQ] = useState("");
  const [testingId, setTestingId] = useState<string | null>(null);

  if (!perms.integrations) return null;
  const scoped = visibleIntegrations(role, sd.integrations);
  const filtered = scoped.filter((i) => {
    if (cat !== "all" && i.category !== cat) return false;
    const needle = q.trim().toLowerCase();
    return !needle || `${i.label} ${i.vendor} ${i.description} ${i.capabilities.join(" ")}`.toLowerCase().includes(needle);
  });

  const testOne = async (id: string, label: string) => {
    setTestingId(id);
    const res = await actions.testIntegration(id);
    setTestingId(null);
    emit(id, res.ok ? "wm-flash-approved" : "wm-flash-overdue");
    toast.push({ tone: res.ok ? "success" : "danger", title: `${label} · ${res.ok ? `${res.latencyMs}ms OK` : "Revoked"}`, msg: res.note });
  };

  return (
    <SectionCard
      id="wm-integrations"
      icon="bi-plug-fill"
      title="Integrations & credentials vault"
      sub="All Phase-1 adapters render in a designed SIMULATED state. Money rails enforce 2FA + 4-eyes co-sign on configure, rotate & revoke."
      actions={
        <div className="wm-set-filters">
          <label className="wm-set-search">
            <i className="bi bi-search" />
            <input className="form-control form-control-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search adapters…" aria-label="Search integrations" />
          </label>
          <div className="wm-set-pills" role="tablist" aria-label="Integration category">
            {(["all", "money", "messaging", "docs"] as const).map((c) => (
              <button key={c} role="tab" aria-selected={cat === c} className={cat === c ? "is-active" : ""} onClick={() => setCat(c)}>
                {c === "all" ? "All" : c === "docs" ? "Docs & feeds" : c.charAt(0).toUpperCase() + c.slice(1)}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <div className="row g-3">
        {filtered.map((item) => {
          const canEditThis = perms.editVault && (role === "super" || (role === "finance" && item.category === "money"));
          return (
            <div key={item.id} className="col-12 col-md-6 col-xl-4">
              <article className={`wm-set-card ${flash[item.id] ?? ""}`}>
                <div className="d-flex align-items-start gap-2">
                  <span className={`wm-set-icon wm-set-icon--${item.tone}`}><i className={`bi ${item.icon}`} /></span>
                  <div className="flex-grow-1 min-w-0">
                    <h3 className="wm-set-card-title">{item.label}</h3>
                    <div className="wm-muted">{item.vendor}</div>
                  </div>
                  <ActionsMenu
                    label={`Actions for ${item.label}`}
                    items={[
                      { icon: "bi-eye", label: "Open drawer", onClick: () => nav.open({ integration: item.id }) },
                      { icon: "bi-activity", label: "Test (SIMULATED)", onClick: () => void testOne(item.id, item.label) },
                      { icon: "bi-key", label: "Edit vault", show: canEditThis, onClick: () => nav.open({ dialog: "vault", subject: item.id }) },
                      { icon: "bi-arrow-repeat", label: "Rotate secret", show: canEditThis, onClick: () => nav.open({ confirm: `rotate-int:${item.id}` }) },
                      { icon: "bi-slash-circle", label: "Revoke adapter", danger: true, show: perms.danger && item.status !== "revoked", onClick: () => nav.open({ confirm: `revoke-int:${item.id}` }) },
                    ]}
                  />
                </div>
                <p className="wm-set-card-desc mt-2">{item.description}</p>
                <div className="d-flex flex-wrap gap-1">
                  {item.capabilities.map((cap) => <span key={cap} className="wm-set-cap-tag">{cap}</span>)}
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap mt-2">
                  <IntegrationStatusBadge status={item.status} />
                  <span className="wm-sim">SIMULATED</span>
                  <span className="wm-muted ms-auto wm-num">{item.latencyMs} ms</span>
                </div>
                <div className="wm-set-card-foot">
                  <span className="wm-code">{item.credentials[0]?.masked ?? "vault"}</span>
                  <div className="d-flex gap-1">
                    <button className="btn wm-btn-ghost btn-sm wm-set-btn-xs" disabled={testingId === item.id} onClick={() => void testOne(item.id, item.label)}>
                      <i className={`bi ${testingId === item.id ? "bi-arrow-repeat wm-spin" : "bi-activity"} me-1`} /> Test
                    </button>
                    <button className="btn wm-btn-ghost btn-sm wm-set-btn-xs" onClick={() => nav.open({ integration: item.id, tab: "vault" })}>
                      Vault
                    </button>
                  </div>
                </div>
              </article>
            </div>
          );
        })}
        {!filtered.length && <Empty icon="bi-plug" title="No adapters match" sub="Adjust your filter or search term." />}
      </div>

      {/* Capability Matrix Accordion (§3.3) */}
      {role === "super" && (
        <div className="accordion wm-set-accordion mt-3" id="wm-cap-matrix-acc">
          <div className="accordion-item">
            <h3 className="accordion-header">
              <button className="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#wm-cap-matrix-body" aria-expanded="false" aria-controls="wm-cap-matrix-body">
                <i className="bi bi-grid-3x3-gap me-2" /> Integration capability matrix (§3.3)
              </button>
            </h3>
            <div id="wm-cap-matrix-body" className="accordion-collapse collapse" data-bs-parent="#wm-cap-matrix-acc">
              <div className="accordion-body p-0">
                <div className="wm-set-table-wrap wm-scroll">
                  <table className="wm-table wm-set-matrix-tbl">
                    <thead>
                      <tr>
                        <th>Integration</th><th>Money-In</th><th>Money-Out</th><th>Transfer</th><th>Messaging</th><th>Docs / Ops</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sd.integrations.map((i) => (
                        <tr key={i.id}>
                          <td className="fw-semibold">{i.label}</td>
                          <td>{i.matrix.moneyIn}</td>
                          <td>{i.matrix.moneyOut}</td>
                          <td>{i.matrix.transfer}</td>
                          <td>{i.matrix.messaging}</td>
                          <td>{i.matrix.docs}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </SectionCard>
  );
}

/* ================= S3 · Automation & Scheduling ================= */

function AutomationSection() {
  const { sd, perms } = useSettings();
  const nav = useSettingsNav();
  const { flash } = useFlash();
  if (!perms.automation) return null;

  const waiting = sd.queue.filter((q) => q.state === "waiting").length;
  const active = sd.queue.filter((q) => q.state === "active").length;
  const failed = sd.queue.filter((q) => q.state === "failed").length;

  const columns: ColumnDef<AutomationJob>[] = [
    {
      id: "name",
      accessorKey: "name",
      header: "Automation job",
      cell: ({ row }) => (
        <div>
          <div className="fw-semibold" style={{ fontSize: "0.82rem" }}>{row.original.name}</div>
          <div className="wm-muted"><span className="wm-code">{row.original.queue}</span> · {row.original.id}</div>
        </div>
      ),
    },
    {
      id: "schedule",
      accessorKey: "scheduleLabel",
      header: "Schedule (EAT)",
      cell: ({ row }) => (
        <div>
          <div style={{ fontSize: "0.8rem" }}>{row.original.scheduleLabel}</div>
          <div className="wm-code">{row.original.cron}</div>
        </div>
      ),
    },
    {
      id: "lastRunAt",
      accessorKey: "lastRunAt",
      header: "Last run",
      cell: ({ row }) => (
        <div>
          <div className="wm-num" style={{ fontSize: "0.78rem" }}>{fmtDateTime(row.original.lastRunAt)}</div>
          <span className={`wm-badge mt-1 ${row.original.lastOutcome === "ok" ? "wm-badge--green" : row.original.lastOutcome === "warning" ? "wm-badge--gold" : "wm-badge--red"}`}>
            {row.original.lastOutcome}
          </span>
        </div>
      ),
    },
    {
      id: "nextRunAt",
      accessorKey: "nextRunAt",
      header: "Next run",
      cell: ({ row }) => <span className="wm-num wm-muted">{fmtDateTime(row.original.nextRunAt)}</span>,
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span className={`wm-badge ${row.original.status === "active" ? "wm-badge--green" : "wm-badge--slate"}`}>
          {row.original.status === "active" ? "Active" : "Paused"}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="visually-hidden">Actions</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <ActionsMenu
          label={`Actions for ${row.original.name}`}
          items={[
            { icon: "bi-eye", label: "Inspect job", onClick: () => nav.open({ job: row.original.id }) },
            { icon: "bi-play-fill", label: "Run now", onClick: () => nav.open({ confirm: `run-job:${row.original.id}` }) },
            { icon: "bi-pencil-square", label: "Edit cron", show: perms.manageAutomation, onClick: () => nav.open({ dialog: "automation", subject: row.original.id }) },
            { icon: row.original.status === "active" ? "bi-pause-circle" : "bi-play-circle", label: row.original.status === "active" ? "Pause" : "Resume", show: perms.manageAutomation, onClick: () => nav.open({ confirm: `toggle-job:${row.original.id}` }) },
          ]}
        />
      ),
    },
  ];

  return (
    <SectionCard
      id="wm-automation"
      icon="bi-clock-history"
      title="Automation & scheduling"
      sub="BullMQ recurring workers: STK auto-collection, verification reminders, statements, recruiter payouts, and digests (EAT)."
      actions={
        <div className="d-flex gap-2 flex-wrap">
          <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "queue" })}>
            <i className="bi bi-layers me-1" /> Queue ({waiting}w · {active}a{failed > 0 ? ` · ${failed}f` : ""})
          </button>
          {perms.manageAutomation && (
            <button
              className={`btn ${sd.allPaused ? "wm-btn-accent" : "wm-btn-danger"} btn-sm`}
              onClick={() => nav.open({ confirm: `${sd.allPaused ? "resume-all" : "pause-all"}:sched` })}
            >
              <i className={`bi ${sd.allPaused ? "bi-play-circle" : "bi-pause-circle"} me-1`} />
              {sd.allPaused ? "Resume all" : "Pause all"}
            </button>
          )}
        </div>
      }
      bodyClass="p-0"
    >
      <SettingsTable
        data={sd.automations}
        columns={columns}
        onRow={(j) => nav.open({ job: j.id })}
        label="BullMQ automation jobs"
        flash={flash}
        pageSize={6}
        mobile={(j) => (
          <button className="wm-set-m-card" onClick={() => nav.open({ job: j.id })}>
            <div className="d-flex justify-content-between align-items-center gap-2 w-100">
              <strong className="text-start">{j.name}</strong>
              <span className={`wm-badge ${j.status === "active" ? "wm-badge--green" : "wm-badge--slate"}`}>{j.status}</span>
            </div>
            <small className="wm-muted d-block mt-1">{j.scheduleLabel} · <span className="wm-code">{j.cron}</span></small>
            <small className="wm-muted d-block">Last: {j.lastOutcome} · Next: {fmtDateTime(j.nextRunAt)}</small>
          </button>
        )}
      />
    </SectionCard>
  );
}

/* ================= S4 · Feature Flags & Platform Caps ================= */

function FeatureFlagsSection() {
  const { sd, perms } = useSettings();
  const nav = useSettingsNav();
  const { flash } = useFlash();
  if (!perms.flags) return null;

  return (
    <SectionCard
      id="wm-flags"
      icon="bi-toggles"
      title="Feature flags, caps & SOS tiers"
      sub="Runtime toggles and numeric guardrails. Money-touching caps & sensitive flags require 2FA + 4-eyes co-sign."
      actions={<span className="wm-badge wm-badge--navy"><i className="bi bi-shield-lock" /> 4-eyes guarded</span>}
    >
      <div className="row g-3">
        <div className="col-12 col-xl-6">
          <h3 className="wm-set-subtitle">Feature flags ({sd.flags.filter((f) => f.enabled).length}/{sd.flags.length} enabled)</h3>
          <div className="wm-set-flag-list">
            {sd.flags.map((f) => (
              <div key={f.key} className={`wm-set-flag-row ${flash[f.key] ?? ""}`}>
                <div className="flex-grow-1 min-w-0">
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <code className="wm-set-flag-key">{f.key}</code>
                    {f.sensitive && <span className="wm-badge wm-badge--gold">4-eyes</span>}
                  </div>
                  <div className="fw-semibold" style={{ fontSize: "0.82rem" }}>{f.label}</div>
                  <small className="wm-muted">{f.description}</small>
                </div>
                {perms.editFlags ? (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={f.enabled}
                    aria-label={`Toggle ${f.key}`}
                    className={`wm-set-switch ${f.enabled ? "is-on" : ""}`}
                    onClick={() => nav.open({ confirm: `toggle-flag:${f.key}` })}
                  >
                    <span />
                  </button>
                ) : (
                  <span className={`wm-badge ${f.enabled ? "wm-badge--green" : "wm-badge--slate"}`}>
                    {f.enabled ? "On" : "Off"}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="col-12 col-xl-6 d-flex flex-column gap-3">
          <div>
            <h3 className="wm-set-subtitle">Platform caps &amp; commission parameters</h3>
            <div className="wm-set-list">
              {sd.caps.map((c) => (
                <div key={c.key} className={`wm-set-cap-row ${flash[c.key] ?? ""}`}>
                  <div className="flex-grow-1 min-w-0">
                    <code className="wm-set-flag-key">{c.key}</code>
                    <div className="fw-semibold" style={{ fontSize: "0.82rem" }}>{c.label}</div>
                    <small className="wm-muted">{c.description}</small>
                  </div>
                  <div className="text-end flex-shrink-0">
                    <div className="wm-set-cap-val wm-num">{formatCapValue(c)}</div>
                    {perms.editCaps && (
                      <button
                        className="wm-set-link"
                        onClick={() => nav.open({ dialog: "cap", subject: c.key })}
                      >
                        Edit <i className="bi bi-pencil ms-1" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="wm-set-subtitle">SOS_FUND_TIERS</h3>
            <div className="wm-set-table-wrap wm-scroll">
              <table className="wm-table wm-set-tier-tbl" aria-label="SOS fund tiers">
                <thead>
                  <tr><th scope="col">Tier</th><th scope="col">Contribution</th><th scope="col">Coverage cap</th><th scope="col">Enrolled</th>{perms.editCaps && <th scope="col"><span className="visually-hidden">Actions</span></th>}</tr>
                </thead>
                <tbody>
                  {sd.sosTiers.map((t) => (
                    <tr key={t.id}>
                      <td><strong>{t.name}</strong><div className="wm-muted">{t.regionScope}</div></td>
                      <td className="wm-num fw-semibold">{kes(t.monthlyKes)}<div className="wm-muted">{t.cadence}</div></td>
                      <td className="wm-num fw-semibold">{kes(t.coverageCapKes)}</td>
                      <td className="wm-num">{t.enrolled}</td>
                      {perms.editCaps && (
                        <td>
                          <button className="btn wm-btn-ghost btn-sm wm-set-btn-xs" onClick={() => nav.open({ dialog: "sos-tier", subject: t.id })}>
                            Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

/* ================= S5 · RBAC & Approval Policy ================= */

function RbacPolicySection() {
  const { perms, sd } = useSettings();
  const { db } = useData();
  const { account, signIn } = useRole();
  const nav = useSettingsNav();
  const toast = useToast();
  if (!perms.rbacPolicy) return null;

  return (
    <SectionCard
      id="wm-rbac-policy"
      icon="bi-diagram-3"
      title="RBAC & approval policy"
      sub="Hidden-not-disabled enforcement across all 15 admin pages. Co-sign rules synced live with AD-11."
      actions={
        <div className="d-flex gap-2 flex-wrap">
          {perms.danger && (
            <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "pin" })}>
              <i className="bi bi-key me-1" /> Change wallet PIN
            </button>
          )}
          <Link to="/admin/teams" className="btn wm-btn-primary btn-sm">
            <i className="bi bi-diagram-3 me-1" /> Open RBAC Matrix (AD-11)
          </Link>
        </div>
      }
    >
      <div className="row g-3">
        <div className="col-12 col-xl-6">
          <h3 className="wm-set-subtitle">4-eyes mandatory rules ({db.guardrails.length} enforced)</h3>
          <div className="wm-set-list">
            {db.guardrails.map((g) => (
              <button key={g.id} className="wm-set-list-row" onClick={() => nav.open({ rule: g.id })}>
                <span className={`wm-set-icon wm-set-icon--${g.severity === "critical" ? "red" : "navy"}`}><i className={`bi ${g.icon}`} /></span>
                <span className="flex-grow-1 min-w-0">
                  <strong>{g.action}</strong>
                  <small>{g.thresholdKes ? `Above ${kes(g.thresholdKes)}` : g.scope} · {g.signer}</small>
                </span>
                <i className="bi bi-chevron-right wm-muted" />
              </button>
            ))}
          </div>
        </div>

        <div className="col-12 col-xl-6 d-flex flex-column gap-3">
          <div className="wm-set-panel">
            <h3 className="wm-set-subtitle">Auth &amp; session policy</h3>
            <dl className="wm-def">
              <dt>Admin TOTP 2FA</dt><dd><span className="wm-badge wm-badge--green">Mandatory</span></dd>
              <dt>Idle timeout</dt><dd>30 minutes (JWT refresh + Redis)</dd>
              <dt>Wallet PIN</dt><dd>Separate 4-digit · rotated {relativeTime(sd.pinUpdatedAt)}</dd>
              <dt>Unauthorized UI</dt><dd>Removed from DOM (hidden, never disabled)</dd>
            </dl>
          </div>

          <div className="wm-set-panel">
            <h3 className="wm-set-subtitle">Quick role-switch credentials (demo)</h3>
            <div className="wm-set-list">
              {ACCOUNTS.map((a) => (
                <div key={a.role} className="wm-set-list-row">
                  <Avatar name={a.name} size="sm" tone={a.role === "super" ? "navy" : "blue"} />
                  <span className="flex-grow-1 min-w-0">
                    <strong>{a.label} · {a.name}</strong>
                    <code className="d-block">{a.email} / {a.password}</code>
                  </span>
                  {account.role === a.role ? (
                    <span className="wm-badge wm-badge--green">Active</span>
                  ) : (
                    <button
                      className="btn wm-btn-ghost btn-sm wm-set-btn-xs"
                      onClick={() => {
                        signIn(a);
                        toast.push({ tone: "info", title: `Switched to ${a.label}`, msg: "RBAC scope applied (hidden-not-disabled)." });
                      }}
                    >
                      Switch
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="d-flex gap-2 flex-wrap mt-3">
              <a className="btn wm-btn-ghost btn-sm wm-set-btn-xs" href={EXTERNAL_DASHBOARDS.finance} target="_blank" rel="noreferrer">
                Finance Dashboard <i className="bi bi-box-arrow-up-right ms-1" />
              </a>
              <a className="btn wm-btn-ghost btn-sm wm-set-btn-xs" href={EXTERNAL_DASHBOARDS.jobs} target="_blank" rel="noreferrer">
                Jobs Dashboard <i className="bi bi-box-arrow-up-right ms-1" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

/* ================= S6 · Appearance & Locale ================= */

function AppearanceSection() {
  const { sd, actions } = useSettings();
  const toast = useToast();
  const [theme, setTheme] = useState(sd.appearance.theme);
  const [language, setLanguage] = useState(sd.appearance.language);
  const [density, setDensity] = useState(sd.appearance.density);
  const [dateFormat, setDateFormat] = useState(sd.appearance.dateFormat);
  const [displayCurrency, setDisplayCurrency] = useState(sd.appearance.displayCurrency);

  const fx = FX_RATES.find((f) => f.code === displayCurrency) ?? FX_RATES[0]!;
  const sampleConverted = displayCurrency === "KES"
    ? "KES 85,000"
    : `${fx.symbol} ${Math.round(85000 / fx.rate).toLocaleString("en-KE")} (≈ KES 85,000)`;

  const save = () => {
    actions.saveAppearance({ theme, language, density, dateFormat, displayCurrency });
    toast.push({
      tone: "success",
      title: "Appearance & locale saved",
      msg: `${theme} theme · ${language} · display currency ${displayCurrency}`,
    });
  };

  return (
    <SectionCard
      id="wm-appearance"
      icon="bi-palette"
      title="Appearance & locale"
      sub="Light mode is the default. Navy command sidebar stays pinned across themes. Language preview supports EN & SW."
      actions={
        <button className="btn wm-btn-primary btn-sm" onClick={save}>
          <i className="bi bi-check2-circle me-1" /> Save preferences
        </button>
      }
    >
      <div className="row g-3">
        <div className="col-12 col-md-4">
          <span className="wm-set-label d-block">Org theme</span>
          <div className="wm-set-pills w-100" role="radiogroup" aria-label="Organisation theme">
            {(["light", "dark", "system"] as const).map((t) => (
              <button key={t} type="button" role="radio" aria-checked={theme === t} className={`flex-fill ${theme === t ? "is-active" : ""}`} onClick={() => setTheme(t)}>
                <i className={`bi ${t === "light" ? "bi-sun" : t === "dark" ? "bi-moon-stars" : "bi-display"} me-1`} />
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <small className="wm-muted d-block mt-1">Default: Light (`data-bs-theme="light"`).</small>
        </div>

        <div className="col-12 col-md-4">
          <label className="wm-set-label" htmlFor="wm-loc-lang">Default language</label>
          <select id="wm-loc-lang" className="form-select" value={language} onChange={(e) => setLanguage(e.target.value as "en-KE" | "sw-KE")}>
            <option value="en-KE">English (Kenya · en-KE)</option>
            <option value="sw-KE">Kiswahili (Kenya · sw-KE)</option>
          </select>
          <small className="wm-muted d-block mt-1">
            {language === "sw-KE" ? "Mfano: Karibu WORKMO — Fanya kazi sasa, lipa baadaye." : "Sample: Welcome to WORKMO — Work Now, Pay Later."}
          </small>
        </div>

        <div className="col-12 col-md-4">
          <label className="wm-set-label" htmlFor="wm-loc-fx">Display currency (abroad workers)</label>
          <select id="wm-loc-fx" className="form-select" value={displayCurrency} onChange={(e) => setDisplayCurrency(e.target.value as typeof displayCurrency)}>
            {FX_RATES.map((f) => <option key={f.code} value={f.code}>{f.code} — {f.label} ({f.rate} KES)</option>)}
          </select>
          <small className="wm-muted d-block mt-1">Ledger stays KES · preview: <strong>{sampleConverted}</strong></small>
        </div>

        <div className="col-6 col-md-4">
          <label className="wm-set-label" htmlFor="wm-loc-den">Table density</label>
          <select id="wm-loc-den" className="form-select" value={density} onChange={(e) => setDensity(e.target.value as "comfortable" | "compact")}>
            <option value="comfortable">Comfortable (default)</option>
            <option value="compact">Compact (power admin)</option>
          </select>
        </div>

        <div className="col-6 col-md-4">
          <label className="wm-set-label" htmlFor="wm-loc-df">Date format (EAT)</label>
          <select id="wm-loc-df" className="form-select" value={dateFormat} onChange={(e) => setDateFormat(e.target.value as "DD MMM YYYY" | "YYYY-MM-DD")}>
            <option value="DD MMM YYYY">18 Feb 2026</option>
            <option value="YYYY-MM-DD">2026-02-18 (ISO)</option>
          </select>
        </div>

        <div className="col-12 col-md-4 d-flex align-items-end">
          <div className="wm-set-locale-chip w-100">
            <i className="bi bi-clock" />
            <span>Africa/Nairobi (EAT, UTC+3) · locked org clock</span>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

/* ================= S7 · Data & Privacy ================= */

function DataPrivacySection() {
  const { sd, perms } = useSettings();
  const nav = useSettingsNav();
  if (!perms.privacy) return null;

  return (
    <SectionCard
      id="wm-privacy"
      icon="bi-shield-check"
      title="Data & privacy (Kenya DPA 2019)"
      sub="Statutory 7-year retention, data residency, legal holds, consent log links, and Super Admin security actions."
      actions={
        perms.editPrivacy ? (
          <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "retention" })}>
            <i className="bi bi-sliders me-1" /> Edit retention
          </button>
        ) : undefined
      }
    >
      <div className="row g-3">
        <div className="col-12 col-xl-7">
          <div className="row g-3">
            <div className="col-12 col-sm-4">
              <div className="wm-set-panel text-center h-100">
                <div className="wm-set-big-num">{sd.retention.years}<span>yrs</span></div>
                <strong style={{ fontSize: "0.82rem" }}>Retention floor</strong>
                <small className="wm-muted d-block">Docs &amp; audit trail</small>
              </div>
            </div>
            <div className="col-12 col-sm-8">
              <div className="wm-set-panel h-100">
                <dl className="wm-def">
                  <dt>Residency</dt><dd>{sd.retention.region}</dd>
                  <dt>ODPC Reg.</dt><dd className="wm-code">{sd.org.odpcReg}</dd>
                  <dt>Legal hold</dt>
                  <dd>
                    <span className={`wm-badge ${sd.retention.legalHold ? "wm-badge--gold" : "wm-badge--green"}`}>
                      {sd.retention.legalHold ? "Active hold" : "No active hold"}
                    </span>
                  </dd>
                  <dt>Master HMAC key</dt><dd className="wm-code">{sd.masterKeyId}</dd>
                </dl>
                <div className="d-flex gap-2 flex-wrap mt-3">
                  <Link to="/admin/compliance" className="btn wm-btn-ghost btn-sm wm-set-btn-xs">
                    Consent log (AD-12) <i className="bi bi-arrow-right ms-1" />
                  </Link>
                  <Link to="/admin/reports" className="btn wm-btn-ghost btn-sm wm-set-btn-xs">
                    Regulator reports (AD-14) <i className="bi bi-arrow-right ms-1" />
                  </Link>
                  {perms.export && (
                    <button className="btn wm-btn-primary btn-sm wm-set-btn-xs" onClick={() => nav.open({ dialog: "export" })}>
                      <i className="bi bi-download me-1" /> Export snapshot
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {perms.danger && (
          <div className="col-12 col-xl-5">
            <div className="wm-set-danger h-100">
              <h3 className="wm-set-subtitle wm-set-danger-title"><i className="bi bi-exclamation-triangle-fill me-1" /> Restricted security actions</h3>
              <p className="wm-muted mb-3">All actions below are logged, require reason + 2FA, and (for keys/PIN) a 4-eyes co-signer.</p>
              <div className="d-flex flex-wrap gap-2">
                <button className="btn wm-btn-danger btn-sm" onClick={() => nav.open({ confirm: "rotate-master:key" })}>
                  <i className="bi bi-key-fill me-1" /> Rotate HMAC key
                </button>
                <button className="btn wm-btn-danger btn-sm" onClick={() => nav.open({ dialog: "pin" })}>
                  <i className="bi bi-shield-lock me-1" /> Change wallet PIN
                </button>
                <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: "reset-demo:all" })}>
                  <i className="bi bi-arrow-counterclockwise me-1" /> Reset local demo
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  );
}

/* ================= S8 · Webhooks & Config Audit ================= */

function WebhooksAuditSection() {
  const { sd, perms } = useSettings();
  const { db } = useData();
  const nav = useSettingsNav();
  const toast = useToast();
  const { flash } = useFlash();
  const [tab, setTab] = useState<"outbound" | "inbound" | "audit">("outbound");
  const configAudit = useMemo(
    () =>
      db.audit
        .filter((a) => /^(org|integration|automation|flag|cap|sos-tier|appearance|retention|webhook|pin|settings)\./.test(a.action))
        .sort((a, b) => b.at.localeCompare(a.at)),
    [db.audit]
  );

  if (!perms.webhooks) return null;

  const columns: ColumnDef<OutboundWebhook>[] = [
    {
      id: "name",
      accessorKey: "name",
      header: "Endpoint",
      cell: ({ row }) => (
        <div>
          <div className="fw-semibold" style={{ fontSize: "0.82rem" }}>{row.original.name}</div>
          <div className="wm-code wm-set-url">{row.original.url}</div>
        </div>
      ),
    },
    {
      id: "events",
      header: "Events",
      cell: ({ row }) => <span className="wm-badge wm-badge--blue">{row.original.events.length} events</span>,
    },
    {
      id: "successRate",
      accessorKey: "successRate",
      header: "Success",
      cell: ({ row }) => <span className="wm-num fw-semibold">{row.original.successRate}%</span>,
    },
    {
      id: "lastStatus",
      header: "Last delivery",
      cell: ({ row }) => (
        <div>
          <span className={`wm-badge ${!row.original.lastStatus ? "wm-badge--slate" : row.original.lastStatus < 300 ? "wm-badge--green" : "wm-badge--red"}`}>
            {row.original.lastStatus ? `HTTP ${row.original.lastStatus}` : "Never"}
          </span>
          {row.original.lastLatencyMs && <div className="wm-muted mt-1">{row.original.lastLatencyMs} ms</div>}
        </div>
      ),
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <WebhookStatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: () => <span className="visually-hidden">Actions</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <ActionsMenu
          label={`Webhook actions for ${row.original.name}`}
          items={[
            { icon: "bi-eye", label: "View deliveries", onClick: () => nav.open({ webhook: row.original.id }) },
            { icon: "bi-send", label: "Test-fire (SIM)", onClick: () => nav.open({ dialog: "test-webhook", subject: row.original.id }) },
            { icon: "bi-pencil-square", label: "Edit", show: perms.manageWebhooks, onClick: () => nav.open({ dialog: "webhook", subject: row.original.id }) },
            { icon: "bi-key", label: "Rotate secret", show: perms.manageWebhooks, onClick: () => nav.open({ confirm: `rotate-wh:${row.original.id}` }) },
            { icon: row.original.status === "paused" ? "bi-play-circle" : "bi-pause-circle", label: row.original.status === "paused" ? "Resume" : "Pause", show: perms.manageWebhooks, onClick: () => nav.open({ confirm: `toggle-wh:${row.original.id}` }) },
            { icon: "bi-trash3", label: "Delete", danger: true, show: perms.manageWebhooks, onClick: () => nav.open({ confirm: `delete-wh:${row.original.id}` }) },
          ]}
        />
      ),
    },
  ];

  const copyText = (text: string, label: string) => {
    void navigator.clipboard?.writeText(text).then(
      () => toast.push({ tone: "info", title: `${label} copied`, msg: text }),
      () => toast.push({ tone: "warning", title: "Clipboard unavailable", msg: text })
    );
  };

  return (
    <SectionCard
      id="wm-webhooks"
      icon="bi-broadcast-pin"
      title="Webhooks & config audit"
      sub="Inbound callback docs (§3.5), outbound HTTPS subscribers with simulated test-fire, and immutable config changes."
      actions={
        <div className="d-flex gap-2 flex-wrap align-items-center">
          <div className="wm-set-pills" role="tablist" aria-label="Webhooks views">
            <button role="tab" aria-selected={tab === "outbound"} className={tab === "outbound" ? "is-active" : ""} onClick={() => setTab("outbound")}>Outbound ({sd.webhooks.length})</button>
            <button role="tab" aria-selected={tab === "inbound"} className={tab === "inbound" ? "is-active" : ""} onClick={() => setTab("inbound")}>Inbound docs (5)</button>
            <button role="tab" aria-selected={tab === "audit"} className={tab === "audit" ? "is-active" : ""} onClick={() => setTab("audit")}>Config audit ({configAudit.length})</button>
          </div>
          {perms.manageWebhooks && tab === "outbound" && (
            <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "webhook", subject: "new" })}>
              <i className="bi bi-plus-circle me-1" /> Add webhook
            </button>
          )}
        </div>
      }
      bodyClass={tab === "outbound" ? "p-0" : "wm-card-body"}
    >
      {tab === "outbound" && (
        <SettingsTable
          data={sd.webhooks}
          columns={columns}
          onRow={(w) => nav.open({ webhook: w.id })}
          label="Outbound webhooks"
          flash={flash}
          pageSize={6}
          mobile={(w) => (
            <button className="wm-set-m-card" onClick={() => nav.open({ webhook: w.id })}>
              <div className="d-flex justify-content-between align-items-center gap-2 w-100">
                <strong className="text-start">{w.name}</strong>
                <WebhookStatusBadge status={w.status} />
              </div>
              <small className="wm-code d-block wm-break mt-1">{w.url}</small>
              <small className="wm-muted d-block mt-1">{w.events.length} events · {w.successRate}% success</small>
            </button>
          )}
        />
      )}

      {tab === "inbound" && (
        <div className="accordion wm-set-accordion" id="wm-inbound-acc">
          {INBOUND_WEBHOOK_DOCS.map((doc, idx) => (
            <div key={doc.id} className="accordion-item">
              <h3 className="accordion-header">
                <button className={`accordion-button ${idx ? "collapsed" : ""}`} type="button" data-bs-toggle="collapse" data-bs-target={`#wm-in-${doc.id}`} aria-expanded={!idx} aria-controls={`wm-in-${doc.id}`}>
                  <span className="wm-badge wm-badge--navy me-2">{doc.method}</span>
                  <code className="wm-code me-2">{doc.path}</code>
                  <span className="fw-semibold d-none d-md-inline">{doc.name}</span>
                  <span className="wm-sim ms-auto me-2">PHASE 2</span>
                </button>
              </h3>
              <div id={`wm-in-${doc.id}`} className={`accordion-collapse collapse ${idx ? "" : "show"}`} data-bs-parent="#wm-inbound-acc">
                <div className="accordion-body">
                  <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap mb-2">
                    <div>
                      <strong>{doc.name}</strong> · <span className="wm-muted">{doc.integration}</span>
                      <p className="wm-muted mb-1 mt-1">{doc.effect}</p>
                      <small className="wm-muted">Header: <code className="wm-code">{doc.signatureHeader}</code></small>
                    </div>
                    <button className="btn wm-btn-ghost btn-sm wm-set-btn-xs" onClick={() => copyText(`https://api.workmo.co.ke${doc.path}`, "Callback URL")}>
                      <i className="bi bi-copy me-1" /> Copy URL
                    </button>
                  </div>
                  <pre className="wm-set-pre wm-scroll mb-0">{doc.samplePayload}</pre>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "audit" && (
        <div className="wm-set-list">
          {configAudit.slice(0, 12).map((a) => (
            <button key={a.id} className="wm-set-list-row" onClick={() => nav.open({ audit: a.id })}>
              <span className="wm-set-icon wm-set-icon--navy"><i className="bi bi-journal-check" /></span>
              <span className="flex-grow-1 min-w-0">
                <span className="d-flex align-items-center gap-2 flex-wrap">
                  <code className="wm-set-flag-key">{a.action}</code>
                  <strong>{a.entity}</strong>
                </span>
                <small>{a.actor} ({a.role}) · {fmtDateTime(a.at)} EAT · <span className="wm-code">{a.ip}</span></small>
                {a.reason && <small>{a.reason}</small>}
              </span>
              <i className="bi bi-chevron-right wm-muted" />
            </button>
          ))}
          <div className="text-end mt-2">
            <Link to="/admin/reports" className="wm-set-link">
              Open full org audit trail (AD-14) <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>
        </div>
      )}
    </SectionCard>
  );
}
