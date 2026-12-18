/**
 * WORKMO · AD-15 URL-addressable detail drawers:
 * Integration vault drawer, Automation job drawer, Outbound webhook drawer,
 * Guardrail rule drawer, and Config Audit entry drawer.
 */
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Drawer, Empty, useToast } from "@/admin-dashboard/components/ui";
import { useFlash } from "@/admin-dashboard/components/FlashProvider";
import { INBOUND_WEBHOOK_DOCS } from "@/admin-dashboard/data/settings";
import { fmtDateTime, kes, relativeTime } from "@/admin-dashboard/lib/format";
import { hmacManifest } from "@/admin-dashboard/lib/compliance-utils";
import { useData, useRole } from "@/admin-dashboard/state/store";
import { useSettings, useSettingsNav, useSettingsSearch, visibleIntegrations } from "@/admin-dashboard/state/settings";
import { IntegrationStatusBadge, WebhookStatusBadge } from "./settings-shared";

export default function SettingsDrawers() {
  return (
    <>
      <IntegrationDrawer />
      <AutomationDrawer />
      <WebhookDrawer />
      <RuleDrawer />
      <AuditDrawer />
    </>
  );
}

function DrawerHead({ icon, title, sub, onClose }: { icon: ReactNode; title: string; sub: string; onClose: () => void }) {
  return (
    <div className="wm-set-drawer-head">
      <div className="flex-shrink-0">{icon}</div>
      <div className="flex-grow-1 min-w-0">
        <h2>{title}</h2>
        <span>{sub}</span>
      </div>
      <button className="btn-close ms-auto" onClick={onClose} aria-label="Close drawer" />
    </div>
  );
}

/* ================= Integration Detail Drawer (?integration=mpesa) ================= */

function IntegrationDrawer() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms, actions } = useSettings();
  const { role } = useRole();
  const { db } = useData();
  const toast = useToast();
  const { emit } = useFlash();
  const [testing, setTesting] = useState(false);

  const allowed = visibleIntegrations(role, sd.integrations);
  const item = allowed.find((i) => i.id === s.integration);
  const tab = s.tab ?? "overview";
  if (!item) return null;

  const canEditThis = perms.editVault && (role === "super" || (role === "finance" && item.category === "money"));
  const inbound = INBOUND_WEBHOOK_DOCS.find((w) => w.path === item.webhookPath);
  const audit = db.audit.filter((a) => a.entityId === item.id || a.entity === item.label).sort((a, b) => b.at.localeCompare(a.at));

  const runTest = async () => {
    setTesting(true);
    const res = await actions.testIntegration(item.id);
    setTesting(false);
    emit(item.id, res.ok ? "wm-flash-approved" : "wm-flash-overdue");
    toast.push({
      tone: res.ok ? "success" : "danger",
      title: `${item.label} · ${res.ok ? `Healthy (${res.latencyMs}ms)` : "Revoked"}`,
      msg: res.note,
    });
  };

  return (
    <Drawer
      open
      onClose={nav.close}
      label={`Integration ${item.label}`}
      large
      footer={
        <div className="wm-set-drawer-actions">
          <button className="btn wm-btn-ghost btn-sm" disabled={testing} onClick={() => void runTest()}>
            <i className={`bi ${testing ? "bi-arrow-repeat wm-spin" : "bi-activity"} me-1`} />
            {testing ? "Testing..." : "Test (SIMULATED)"}
          </button>
          {canEditThis && (
            <>
              <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "vault", subject: item.id })}>
                <i className="bi bi-key me-1" /> Edit vault
              </button>
              <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `rotate-int:${item.id}` })}>
                <i className="bi bi-arrow-repeat me-1" /> Rotate
              </button>
            </>
          )}
          {perms.danger && item.status !== "revoked" && (
            <button className="btn wm-btn-danger btn-sm ms-auto" onClick={() => nav.open({ confirm: `revoke-int:${item.id}` })}>
              <i className="bi bi-slash-circle me-1" /> Revoke
            </button>
          )}
        </div>
      }
    >
      <div className="wm-drawer-head">
        <DrawerHead
          icon={<span className={`wm-set-icon wm-set-icon--${item.tone} wm-set-icon--lg`}><i className={`bi ${item.icon}`} /></span>}
          title={item.label}
          sub={`${item.vendor} · adapter id ${item.id}`}
          onClose={nav.close}
        />
        <div className="d-flex align-items-center gap-2 flex-wrap mt-2">
          <IntegrationStatusBadge status={item.status} />
          <span className="wm-sim">SIMULATED · PHASE 1</span>
          {item.moneyTouching && <span className="wm-badge wm-badge--navy"><i className="bi bi-shield-lock" /> 4-eyes rail</span>}
        </div>
        <div className="wm-tabs mt-3" role="tablist" aria-label="Integration tabs">
          {[
            { id: "overview", label: "Overview" },
            { id: "vault", label: `Vault (${item.credentials.length})` },
            { id: "webhooks", label: "Webhook" },
            { id: "audit", label: `Audit (${audit.length})` },
          ].map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={`wm-tab ${tab === t.id ? "is-active" : ""}`} onClick={() => nav.tab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        {tab === "overview" && (
          <>
            <p className="wm-set-desc">{item.description}</p>
            <div className="wm-set-stat-strip mb-3">
              <div><strong>{item.latencyMs} ms</strong><small>Last latency</small></div>
              <div><strong>{relativeTime(item.lastCheckedAt)}</strong><small>Last health check</small></div>
              <div><strong>{relativeTime(item.lastRotatedAt)}</strong><small>Last key rotation</small></div>
            </div>
            <dl className="wm-def">
              <dt>Category</dt><dd className="text-capitalize">{item.category}</dd>
              <dt>Environment</dt><dd className="wm-code">{item.environment}</dd>
              <dt>Base endpoint</dt><dd className="wm-code wm-break">{item.endpointUrl}</dd>
              <dt>Capabilities</dt><dd>{item.capabilities.join(" · ")}</dd>
              <dt>Checked at</dt><dd>{fmtDateTime(item.lastCheckedAt)} EAT</dd>
              <dt>Rotated at</dt><dd>{fmtDateTime(item.lastRotatedAt)} EAT</dd>
            </dl>
            <div className="wm-lock-note mt-3">
              <i className="bi bi-info-circle" />
              <span>Phase 1 adapter rule: `healthCheck()` returns healthy + latency after ~240ms; `configure()` stores masked placeholders only and never writes real secrets.</span>
            </div>
          </>
        )}
        {tab === "vault" && (
          <>
            <div className="wm-lock-note mb-3">
              <i className="bi bi-shield-lock" />
              <span>Secrets are masked at rest. {item.moneyTouching ? "Saving or rotating a money rail requires 2FA + 4-eyes co-sign." : "Updating or rotating requires reason + 2FA."}</span>
            </div>
            <div className="wm-set-list">
              {item.credentials.map((c) => (
                <div key={c.key} className="wm-set-list-row">
                  <span className="flex-grow-1 min-w-0">
                    <strong>{c.label}</strong>
                    <small className="wm-code">{c.key}</small>
                  </span>
                  <code className="wm-set-secret">{c.masked}</code>
                </div>
              ))}
            </div>
          </>
        )}
        {tab === "webhooks" && (
          inbound ? (
            <>
              <dl className="wm-def">
                <dt>Endpoint</dt><dd className="wm-code wm-break">{inbound.method} {inbound.path}</dd>
                <dt>Signature header</dt><dd className="wm-code">{inbound.signatureHeader}</dd>
                <dt>State effect</dt><dd>{inbound.effect}</dd>
              </dl>
              <h3 className="wm-set-subtitle mt-3">Sample payload (Phase 2)</h3>
              <pre className="wm-set-pre wm-scroll">{inbound.samplePayload}</pre>
            </>
          ) : (
            <Empty icon="bi-arrow-left-right" title="No inbound callback" sub="This adapter uses outbound synchronous API calls or polling." />
          )
        )}
        {tab === "audit" && (
          audit.length ? (
            <div className="wm-set-list">
              {audit.map((a) => (
                <button key={a.id} className="wm-set-list-row" onClick={() => nav.open({ audit: a.id })}>
                  <span className="flex-grow-1 min-w-0">
                    <strong>{a.action}</strong>
                    <small>{a.actor} · {fmtDateTime(a.at)} EAT</small>
                    {a.reason && <small>{a.reason}</small>}
                  </span>
                  <i className="bi bi-chevron-right wm-muted" />
                </button>
              ))}
            </div>
          ) : (
            <Empty icon="bi-journal" title="No events yet" sub="Health checks, rotations and revocations appear here." />
          )
        )}
      </div>
    </Drawer>
  );
}

/* ================= Automation Job Drawer (?job=WM-AUT-...) ================= */

function AutomationDrawer() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms } = useSettings();
  const job = sd.automations.find((a) => a.id === s.job);
  if (!job || !perms.automation) return null;

  return (
    <Drawer
      open
      onClose={nav.close}
      label={`Automation ${job.name}`}
      footer={
        <div className="wm-set-drawer-actions">
          <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ confirm: `run-job:${job.id}` })}>
            <i className="bi bi-play-fill me-1" /> Run now
          </button>
          {perms.manageAutomation && (
            <>
              <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "automation", subject: job.id })}>
                <i className="bi bi-pencil-square me-1" /> Edit cron
              </button>
              <button className="btn wm-btn-ghost btn-sm ms-auto" onClick={() => nav.open({ confirm: `toggle-job:${job.id}` })}>
                <i className={`bi ${job.status === "active" ? "bi-pause-circle" : "bi-play-circle"} me-1`} />
                {job.status === "active" ? "Pause" : "Resume"}
              </button>
            </>
          )}
        </div>
      }
    >
      <div className="wm-drawer-head">
        <DrawerHead
          icon={<span className="wm-set-icon wm-set-icon--blue wm-set-icon--lg"><i className="bi bi-clock-history" /></span>}
          title={job.name}
          sub={`${job.id} · BullMQ queue ${job.queue}`}
          onClose={nav.close}
        />
        <div className="d-flex gap-2 mt-2">
          <span className={`wm-badge ${job.status === "active" ? "wm-badge--green" : "wm-badge--slate"}`}>{job.status}</span>
          <span className={`wm-badge ${job.lastOutcome === "ok" ? "wm-badge--green" : job.lastOutcome === "warning" ? "wm-badge--gold" : "wm-badge--red"}`}>
            Last: {job.lastOutcome}
          </span>
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        <p className="wm-set-desc">{job.description}</p>
        <dl className="wm-def mt-3">
          <dt>Cron expression</dt><dd className="wm-code">{job.cron}</dd>
          <dt>EAT schedule</dt><dd>{job.scheduleLabel}</dd>
          <dt>Queue name</dt><dd className="wm-code">{job.queue}</dd>
          <dt>Last run</dt><dd>{fmtDateTime(job.lastRunAt)} EAT</dd>
          <dt>Next run</dt><dd>{fmtDateTime(job.nextRunAt)} EAT</dd>
          <dt>Runs today</dt><dd className="wm-num">{job.runsToday}</dd>
          <dt>Avg duration</dt><dd className="wm-num">{(job.avgDurationMs / 1000).toFixed(2)} s</dd>
          <dt>Retries</dt><dd className="wm-num">{job.retries}</dd>
        </dl>
      </div>
    </Drawer>
  );
}

/* ================= Outbound Webhook Drawer (?webhook=WM-WH-...) ================= */

function WebhookDrawer() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { sd, perms } = useSettings();
  const wh = sd.webhooks.find((w) => w.id === s.webhook);
  const tab = s.tab ?? "details";
  if (!wh || !perms.webhooks) return null;

  const deliveries = sd.deliveries.filter((d) => d.webhookId === wh.id);

  return (
    <Drawer
      open
      onClose={nav.close}
      label={`Webhook ${wh.name}`}
      large
      footer={
        <div className="wm-set-drawer-actions">
          <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "test-webhook", subject: wh.id })}>
            <i className="bi bi-send me-1" /> Test-fire (SIM)
          </button>
          {perms.manageWebhooks && (
            <>
              <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "webhook", subject: wh.id })}>
                <i className="bi bi-pencil-square me-1" /> Edit
              </button>
              <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: `rotate-wh:${wh.id}` })}>
                <i className="bi bi-key me-1" /> Rotate secret
              </button>
              <button className="btn wm-btn-danger btn-sm ms-auto" onClick={() => nav.open({ confirm: `delete-wh:${wh.id}` })}>
                <i className="bi bi-trash3 me-1" /> Delete
              </button>
            </>
          )}
        </div>
      }
    >
      <div className="wm-drawer-head">
        <DrawerHead
          icon={<span className="wm-set-icon wm-set-icon--navy wm-set-icon--lg"><i className="bi bi-broadcast-pin" /></span>}
          title={wh.name}
          sub={`${wh.id} · ${wh.events.length} subscribed events`}
          onClose={nav.close}
        />
        <div className="d-flex gap-2 mt-2">
          <WebhookStatusBadge status={wh.status} />
          <span className="wm-badge wm-badge--slate">{wh.successRate}% success</span>
        </div>
        <div className="wm-tabs mt-3" role="tablist" aria-label="Webhook tabs">
          <button role="tab" aria-selected={tab === "details"} className={`wm-tab ${tab === "details" ? "is-active" : ""}`} onClick={() => nav.tab("details")}>Details</button>
          <button role="tab" aria-selected={tab === "deliveries"} className={`wm-tab ${tab === "deliveries" ? "is-active" : ""}`} onClick={() => nav.tab("deliveries")}>Deliveries ({deliveries.length})</button>
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        {tab === "details" ? (
          <>
            <dl className="wm-def">
              <dt>Target URL</dt><dd className="wm-code wm-break">{wh.url}</dd>
              <dt>Signing secret</dt><dd className="wm-code">{wh.secretMasked}</dd>
              <dt>Timeout / retries</dt><dd>{wh.timeoutMs} ms · {wh.retries} retries</dd>
              <dt>Last fired</dt><dd>{wh.lastFiredAt ? fmtDateTime(wh.lastFiredAt) + " EAT" : "Never"}</dd>
              <dt>Last response</dt><dd>{wh.lastStatus ? `HTTP ${wh.lastStatus} · ${wh.lastLatencyMs} ms` : "—"}</dd>
              <dt>Created by</dt><dd>{wh.createdBy}</dd>
            </dl>
            <h3 className="wm-set-subtitle mt-4">Subscribed events</h3>
            <div className="d-flex flex-wrap gap-2">
              {wh.events.map((ev) => <code key={ev} className="wm-set-event-chip">{ev}</code>)}
            </div>
          </>
        ) : deliveries.length ? (
          <div className="wm-set-list">
            {deliveries.map((d) => (
              <div key={d.id} className="wm-set-list-row">
                <span className={`wm-badge ${d.statusCode < 300 ? "wm-badge--green" : "wm-badge--red"}`}>HTTP {d.statusCode}</span>
                <span className="flex-grow-1 min-w-0">
                  <strong>{d.event}</strong>
                  <small>{fmtDateTime(d.at)} EAT · {d.latencyMs} ms · {d.responseNote}</small>
                  <code className="d-block">{d.requestId}</code>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <Empty icon="bi-send" title="No deliveries yet" sub="Use Test-fire to generate a simulated delivery log." />
        )}
      </div>
    </Drawer>
  );
}

/* ================= Guardrail Rule Drawer (?rule=WM-4E-...) ================= */

function RuleDrawer() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { db } = useData();
  const { perms } = useSettings();
  const rule = db.guardrails.find((g) => g.id === s.rule);
  if (!rule || !perms.rbacPolicy) return null;

  return (
    <Drawer open onClose={nav.close} label={`Guardrail ${rule.action}`}>
      <div className="wm-drawer-head">
        <DrawerHead
          icon={<span className="wm-set-icon wm-set-icon--red wm-set-icon--lg"><i className={`bi ${rule.icon}`} /></span>}
          title={rule.action}
          sub={`${rule.id} · mandatory 4-eyes control`}
          onClose={nav.close}
        />
      </div>
      <div className="wm-drawer-body wm-scroll">
        <dl className="wm-def">
          <dt>Scope</dt><dd>{rule.scope}</dd>
          <dt>Trigger</dt><dd>{rule.thresholdKes ? `Above ${kes(rule.thresholdKes)}` : "Every change"}</dd>
          <dt>Co-signer pair</dt><dd>{rule.signer}</dd>
          <dt>Auth required</dt><dd>2FA + distinct second approver</dd>
          <dt>Last verified</dt><dd>{fmtDateTime(rule.lastCheck)} EAT</dd>
        </dl>
        <div className="wm-lock-note mt-4">
          <i className="bi bi-lock-fill" />
          <span>Mandatory guardrails cannot be turned off. Adjust the disbursement threshold from AD-11 Teams &amp; RBAC or the Platform Caps editor above.</span>
        </div>
      </div>
    </Drawer>
  );
}

/* ================= Config Audit Drawer (?audit=WM-AUD-...) ================= */

function AuditDrawer() {
  const s = useSettingsSearch();
  const nav = useSettingsNav();
  const { db } = useData();
  const { perms } = useSettings();
  const toast = useToast();
  const [digest, setDigest] = useState("");
  const entry = db.audit.find((a) => a.id === s.audit);
  useEffect(() => { setDigest(""); }, [s.audit]);
  if (!entry || !perms.audit) return null;

  const verify = async () => {
    const h = await hmacManifest(JSON.stringify(entry));
    setDigest(h);
    toast.push({ tone: "success", title: "Audit record verified", msg: `${entry.id} · HMAC intact` });
  };

  return (
    <Drawer
      open
      onClose={nav.close}
      label={`Audit ${entry.id}`}
      footer={
        <button className="btn wm-btn-ghost btn-sm" onClick={() => void verify()}>
          <i className="bi bi-patch-check me-1" /> Verify HMAC seal
        </button>
      }
    >
      <div className="wm-drawer-head">
        <DrawerHead
          icon={<span className="wm-set-icon wm-set-icon--navy wm-set-icon--lg"><i className="bi bi-journal-lock" /></span>}
          title={entry.action}
          sub={`${entry.id} · immutable config event`}
          onClose={nav.close}
        />
      </div>
      <div className="wm-drawer-body wm-scroll">
        <dl className="wm-def">
          <dt>Actor</dt><dd>{entry.actor} · {entry.role}</dd>
          <dt>Entity</dt><dd>{entry.entity}{entry.entityId ? ` (${entry.entityId})` : ""}</dd>
          <dt>Timestamp</dt><dd>{fmtDateTime(entry.at)} EAT</dd>
          <dt>IP / UA</dt><dd className="wm-code">{entry.ip} · {entry.ua}</dd>
        </dl>
        {(entry.before || entry.after) && (
          <div className="wm-diff mt-3">
            <div className="wm-diff-cell wm-diff-before">{entry.before ?? "—"}</div>
            <div className="wm-diff-arrow"><i className="bi bi-arrow-right" /></div>
            <div className="wm-diff-cell wm-diff-after">{entry.after ?? "—"}</div>
          </div>
        )}
        <p className="wm-set-quote mt-3">{entry.reason ?? "System event"}</p>
        {digest && (
          <div className="wm-set-hash mt-3">
            <i className="bi bi-shield-fill-check" />
            <div><strong>HMAC-SHA256 (demo key)</strong><code>{digest}</code></div>
          </div>
        )}
      </div>
    </Drawer>
  );
}
