"use client";

import Link from "@/compat/link";
import { useState } from "react";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  AppearanceModal,
  ConsentModal,
  DangerWizard,
  DataExportModal,
  IntegrationConnectModal,
  IntegrationsModal,
  LoginAlertsModal,
  NotificationsModal,
  PasswordModal,
  PrivacyModal,
  ProfilePrefsModal,
  RecoveryCodesModal,
  SessionsModal,
  TwoFactorModal,
  WalletPinModal,
} from "@/job-dashboard/components/settings/settings-overlays";
import { chipStyle } from "@/job-dashboard/lib/format";
import {
  appearanceOptions,
  channelClassMeta,
  channelLabels,
  type AppearanceOptions,
  type AuditEntry,
  type ChannelKey,
  type ChannelRow,
  type ConsentRecord,
  type Integration,
  type LoginAlert,
  type RecoveryCode,
  type Session,
} from "@/job-dashboard/data/settings";

type ChannelKeyUnion = ChannelKey;

export function SettingsPage({
  initialChannels,
  initialSessions,
  initialRecoveryCodes,
  initialLoginAlerts,
  initialConsent,
  integrations,
  dangerActions,
  privacyFacts,
  appearance,
  audit,
  preferences,
  source,
}: {
  initialChannels: ChannelRow[];
  initialSessions: Session[];
  initialRecoveryCodes: RecoveryCode[];
  initialLoginAlerts: LoginAlert[];
  initialConsent: ConsentRecord[];
  integrations: Integration[];
  dangerActions: { id: string; title: string; detail: string; icon: string; tone: string; cta: string }[];
  privacyFacts: { label: string; value: string }[];
  appearance: AppearanceOptions;
  audit: AuditEntry[];
  preferences: { preferredName: string; fullName: string; language: string; timezone: string; defaultDashboard: string };
  source: "database" | "mock";
}) {
  const toast = useToast();
  const [channels, setChannels] = useState<ChannelRow[]>(initialChannels);
  const [sessionsList, setSessionsList] = useState<Session[]>(initialSessions);
  const [codes, setCodes] = useState<RecoveryCode[]>(initialRecoveryCodes);
  const [alerts] = useState<LoginAlert[]>(initialLoginAlerts);
  const [consent, setConsent] = useState<ConsentRecord[]>(initialConsent);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(audit);

  const [prefs, setPrefs] = useState(preferences);
  const [theme, setTheme] = useState("light");
  const [density, setDensity] = useState("comfortable");
  const [motion, setMotion] = useState("full");
  const [quiet, setQuiet] = useState({ enabled: true, from: "21:00", to: "06:00" });
  const [digest, setDigest] = useState("Weekly digest");
  const [bellSound, setBellSound] = useState(true);

  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [twoFaOpen, setTwoFaOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [codesOpen, setCodesOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [integrationsOpen, setIntegrationsOpen] = useState(false);
  const [connectTarget, setConnectTarget] = useState<Integration | null>(null);
  const [dangerTarget, setDangerTarget] = useState<{ id: string; title: string; detail: string } | null>(null);
  const [integrationList, setIntegrationList] = useState<Integration[]>(integrations);

  const addAudit = (action: string, detail: string) => {
    setAuditLog((current) => [{ id: `au-${Date.now()}`, at: "just now · EAT", actor: "Oscar Kipkania", action, detail }, ...current]);
  };

  const saveChannels = async (row: ChannelRow, key: ChannelKeyUnion) => {
    if (row.locked) {
      toast.push("SOS alerts cannot be muted — this protects you.", "sos");
      return;
    }
    const nextChannels = { ...row.channels, [key as string]: !row.channels[key] };
    if (!nextChannels.inApp && !nextChannels.sms && !nextChannels.whatsapp && !nextChannels.email) {
      toast.push("Keep at least one channel on for this class.", "warn");
      return;
    }
    setChannels((current) => current.map((item) => (item.id === row.id ? { ...item, channels: nextChannels } : item)));
    try {
      const response = await fetch("/api/settings/channels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, channels: nextChannels }),
      });
      const payload = (await response.json()) as { ok: boolean; error?: string };
      if (!payload.ok) throw new Error(payload.error);
      addAudit("Notification channel changed", `${row.label} · ${channelLabels[key].label} ${nextChannels[key] ? "on" : "off"}`);
      toast.push(`${channelLabels[key].label} ${nextChannels[key] ? "enabled" : "disabled"} for ${row.label}.`, nextChannels[key] ? "success" : "info");
    } catch {
      toast.push("Could not save that channel — it stays changed only on this screen.", "warn");
    }
  };

  const savePreference = async (key: string, value: string | boolean, label: string) => {
    addAudit(`${label} updated`, `${key} → ${String(value)}`);
    try {
      await fetch("/api/settings/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value, label }),
      });
    } catch {
      // reflected in-session
    }
  };

  const toggleConsent = async (id: string, status: "granted" | "withdrawn") => {
    setConsent((current) => current.map((record) => (record.id === id ? { ...record, status } : record)));
    addAudit("Consent updated", `${id} → ${status}`);
    try {
      await fetch("/api/settings/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
    } catch {
      // reflected in-session
    }
    toast.push(`Consent ${status}. This is recorded in your consent log.`, status === "granted" ? "success" : "info");
  };

  const untrustedSessions = sessionsList.filter((session) => !session.trusted && !session.current).length;

  return (
    <div className="page-app-settings">
      {/* S1 — HEADER + PROFILE PREFERENCES ---------------------------- */}
      <section className="wm-section wm-reveal wm-settings-hero" aria-labelledby="settings-heading">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div style={{ maxWidth: 620 }}>
            <div className="wm-label mb-1">J-14 · Settings</div>
            <h1 id="settings-heading" style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)", margin: 0 }}>
              Your preferences, security and privacy.
            </h1>
            <p className="mb-2 mt-2" style={{ color: "var(--text-secondary)", maxWidth: "58ch" }}>
              Profile, channels, appearance and data controls — every change is written to your audit log.
            </p>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-secondary")}>
                <i className="bi bi-shield-check" aria-hidden="true" />
                {source === "database" ? "Synced to your record" : "Session only"}
              </span>
              <span className="wm-chip wm-chip--neutral">{sessionsList.length} sessions</span>
              <span className="wm-chip wm-chip--neutral">{untrustedSessions} untrusted</span>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--primary" onClick={() => setProfileOpen(true)}>
              <i className="bi bi-sliders" aria-hidden="true" />
              Profile preferences
            </button>
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => setPasswordOpen(true)}>
              <i className="bi bi-key" aria-hidden="true" />
              Change password
            </button>
            <Link href="/app/account" className="wm-btn wm-btn--ghost">
              Account &amp; identity
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="wm-kpi-row mt-4">
          <div className="wm-kpi">
            <div className="wm-kpi-label">Preferred name</div>
            <div className="wm-kpi-value" style={{ fontSize: "1.5rem" }}>
              {prefs.preferredName}
            </div>
            <div className="wm-kpi-note">{prefs.fullName} · {prefs.timezone.split(" ")[0]}</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Default dashboard</div>
            <div className="wm-kpi-value" style={{ fontSize: "1.25rem" }}>
              {prefs.defaultDashboard}
            </div>
            <div className="wm-kpi-note">{prefs.language}</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Sessions</div>
            <div className="wm-kpi-value">
              <CountUp value={sessionsList.length} />
            </div>
            <div className="wm-kpi-note">{untrustedSessions} untrusted devices</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Consent purposes</div>
            <div className="wm-kpi-value">
              <CountUp value={consent.length} />
            </div>
            <div className="wm-kpi-note">{consent.filter((record) => record.status === "withdrawn").length} withdrawn</div>
          </div>
        </div>
      </section>

      {/* S2 — SECURITY ------------------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="security-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="security-heading">
              <i className="bi bi-shield-lock" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Security
            </h2>
            <p className="wm-section-sub">Password, two-factor, wallet PIN, recovery codes, sessions and login alerts.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSessionsOpen(true)}>
              <i className="bi bi-laptop" aria-hidden="true" />
              Sessions
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setAlertsOpen(true)}>
              <i className="bi bi-bell" aria-hidden="true" />
              Login alerts
            </button>
          </div>
        </div>

        <div className="row g-2">
          {[
            { title: "Password", detail: "Last changed 42 days ago · strong", icon: "bi-key", action: "Change password", onClick: () => setPasswordOpen(true), tone: "--brand-primary", status: "healthy" },
            { title: "Two-factor authentication", detail: "Authenticator app enrolled · TOTP 30s", icon: "bi-shield-check", action: "Re-enrol 2FA", onClick: () => setTwoFaOpen(true), tone: "--brand-secondary", status: "enabled" },
            { title: "Wallet PIN", detail: "4-digit · admin co-sign required for changes", icon: "bi-wallet2", action: "Change wallet PIN", onClick: () => setPinOpen(true), tone: "--brand-accent", status: "protected" },
            { title: "Recovery codes", detail: `${codes.filter((code) => !code.used).length} unused of ${codes.length}`, icon: "bi-life-preserver", action: "View codes", onClick: () => setCodesOpen(true), tone: "--brand-purple", status: "available" },
          ].map((item) => (
            <div className="col-12 col-md-6 col-xl-3" key={item.title}>
              <div className="wm-card p-3 h-100 d-flex flex-column">
                <div className="d-flex align-items-center gap-2">
                  <span className="wm-topic-icon" style={{ color: `var(${item.tone})`, borderColor: `color-mix(in srgb, var(${item.tone}) 35%, transparent)` }}>
                    <i className={`bi ${item.icon}`} aria-hidden="true" />
                  </span>
                  <span className="wm-chip wm-chip--dot ms-auto" style={chipStyle(item.tone)}>
                    {item.status}
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: "0.875rem", marginTop: 8 }}>{item.title}</div>
                <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  {item.detail}
                </div>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-auto pt-2 align-self-start" style={{ marginTop: 10 }} onClick={item.onClick}>
                  {item.action}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="table-responsive mt-3">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Active sessions and devices</caption>
            <thead>
              <tr>
                <th scope="col">Device</th>
                <th scope="col">Location</th>
                <th scope="col">Last active</th>
                <th scope="col">Trust</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sessionsList.slice(0, 5).map((session) => (
                <tr key={session.id}>
                  <td data-label="Device">
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>
                      <i className={`bi ${session.icon} me-1`} aria-hidden="true" />
                      {session.device}
                    </div>
                    <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {session.browser} · {session.ip}
                    </div>
                  </td>
                  <td data-label="Location">{session.location}</td>
                  <td data-label="Last active" className="wm-num" style={{ fontSize: "0.75rem" }}>
                    {session.lastActive}
                  </td>
                  <td data-label="Trust">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(session.trusted ? "--brand-secondary" : "--brand-warning")}>
                      {session.current ? "this device" : session.trusted ? "trusted" : "untrusted"}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex justify-content-end">
                      <button
                        type="button"
                        className="wm-btn wm-btn--outline wm-btn--sm"
                        disabled={session.current}
                        onClick={() => {
                          setSessionsList((current) => current.filter((item) => item.id !== session.id));
                          addAudit("Session revoked", `${session.device} · ${session.location}`);
                          toast.push(`${session.device} signed out (SIMULATED).`, "warn");
                        }}
                      >
                        {session.current ? "Current" : "Revoke"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S3 — COMMUNICATION CHANNELS ---------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="channels-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="channels-heading">
              <i className="bi bi-broadcast" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Communication channels
            </h2>
            <p className="wm-section-sub">Choose how each class of message reaches you. SMS and WhatsApp carry a small delivery cost.</p>
          </div>
          <span className="wm-chip" style={chipStyle("--brand-sos")}>
            <i className="bi bi-shield-exclamation" aria-hidden="true" />
            SOS cannot be muted
          </span>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Communication channel matrix per message class</caption>
            <thead>
              <tr>
                <th scope="col">Message class</th>
                <th scope="col">In-app</th>
                <th scope="col">SMS</th>
                <th scope="col">WhatsApp</th>
                <th scope="col">Email</th>
                <th scope="col">Cost note</th>
              </tr>
            </thead>
            <tbody>
              {channels.map((row) => (
                <tr key={row.id}>
                  <td data-label="Message class">
                    <div className="d-flex align-items-center gap-2">
                      <i className={`bi ${channelClassMeta[row.class].icon}`} aria-hidden="true" style={{ color: `var(${channelClassMeta[row.class].tone})` }} />
                      <span>
                        <span style={{ display: "block", fontWeight: 600, fontSize: "0.8125rem" }}>{row.label}</span>
                        <span className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                          {row.detail}
                        </span>
                      </span>
                    </div>
                  </td>
                  {(["inApp", "sms", "whatsapp", "email"] as ChannelKey[]).map((key) => (
                    <td key={key} data-label={channelLabels[key].label}>
                      <button
                        type="button"
                        className={`wm-toggle${row.channels[key] ? " wm-toggle--on" : ""}${row.locked ? " wm-toggle--locked" : ""}`}
                        onClick={() => void saveChannels(row, key)}
                        aria-pressed={row.channels[key]}
                        aria-label={`${channelLabels[key].label} for ${row.label}: ${row.channels[key] ? "on" : "off"}`}
                      >
                        <span className="wm-toggle-knob" />
                        <span className="wm-toggle-text">{row.channels[key] ? "On" : "Off"}</span>
                      </button>
                    </td>
                  ))}
                  <td data-label="Cost note">
                    <span className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {row.costNote}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.6875rem" }}>
          <span className="wm-sim-badge me-1">SIMULATED DELIVERY</span> Estimated SMS cost KES 0.80 per message · WhatsApp KES 0.45. No messages are sent in this build.
        </p>
      </section>

      {/* S4 — NOTIFICATIONS ------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="notify-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="notify-heading">
              <i className="bi bi-bell" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Notifications
            </h2>
            <p className="wm-section-sub">In-app bell, quiet hours in EAT and digest delivery.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setNotifyOpen(true)}>
            <i className="bi bi-sliders" aria-hidden="true" />
            Edit notifications
          </button>
        </div>
        <div className="row g-2">
          {[
            { label: "In-app bell", value: "On", detail: "Unread badges on the top bar", icon: "bi-bell", on: true },
            { label: "Bell sound", value: bellSound ? "On" : "Off", detail: "Soft chime for new messages", icon: "bi-volume-up", on: bellSound },
            { label: "Quiet hours", value: quiet.enabled ? `${quiet.from} – ${quiet.to} EAT` : "Off", detail: "SOS always breaks through", icon: "bi-moon-stars", on: quiet.enabled },
            { label: "Digest", value: digest, detail: "Due dates and news in one message", icon: "bi-envelope-paper", on: digest !== "Off" },
          ].map((item) => (
            <div className="col-12 col-sm-6 col-xl-3" key={item.label}>
              <div className="wm-card p-3 h-100">
                <div className="d-flex align-items-center gap-2">
                  <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
                  <span className="wm-label">{item.label}</span>
                  <span className="wm-chip wm-chip--dot ms-auto" style={chipStyle(item.on ? "--brand-secondary" : "--app-saved")}>
                    {item.on ? "on" : "off"}
                  </span>
                </div>
                <div className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem", marginTop: 4 }}>
                  {item.value}
                </div>
                <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                  {item.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="wm-btn wm-btn--ghost wm-btn--sm mt-3 px-0"
          onClick={() => {
            setBellSound(!bellSound);
            void savePreference("bellSound", !bellSound, "Bell sound");
            toast.push(`Bell sound ${!bellSound ? "enabled" : "disabled"}.`, "info");
          }}
        >
          <i className={`bi ${bellSound ? "bi-volume-mute" : "bi-volume-up"}`} aria-hidden="true" />
          {bellSound ? "Mute the bell" : "Unmute the bell"}
        </button>
      </section>

      {/* S5 — APPEARANCE ---------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="appearance-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="appearance-heading">
              <i className="bi bi-palette" aria-hidden="true" style={{ color: "var(--brand-purple)" }} />
              Appearance
            </h2>
            <p className="wm-section-sub">Theme, density and motion. Light mode is the WORKMO default.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAppearanceOpen(true)}>
            <i className="bi bi-sliders" aria-hidden="true" />
            Edit appearance
          </button>
        </div>
        <div className="row g-3">
          <div className="col-12 col-lg-4">
            <div className="wm-label mb-1">Theme</div>
            <div className="d-flex flex-wrap gap-2">
              {appearance.themes.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={`wm-theme-swatch${theme === option.key ? " wm-theme-swatch--active" : ""}`}
                  onClick={() => {
                    setTheme(option.key);
                    void savePreference("theme", option.key, "Theme");
                    toast.push(option.key === "light" ? "Light theme kept — it is the WORKMO default." : `${option.label} theme selected (preview only in this build).`, "info");
                  }}
                  aria-pressed={theme === option.key}
                >
                  <span className={`wm-theme-preview wm-theme-preview--${option.key}`} aria-hidden="true" />
                  <span className="d-flex align-items-center gap-1 mt-1" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                    <i className={`bi ${option.icon}`} aria-hidden="true" />
                    {option.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="col-12 col-lg-4">
            <div className="wm-label mb-1">Density</div>
            {appearance.densities.map((option) => (
              <button
                key={option.key}
                type="button"
                className={`wm-btn wm-btn--sm w-100 justify-content-start mb-2 ${density === option.key ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => {
                  setDensity(option.key);
                  void savePreference("density", option.key, "Density");
                  toast.push(`Density set to ${option.label.toLowerCase()}.`, "success");
                }}
                aria-pressed={density === option.key}
              >
                {option.label} — {option.detail}
              </button>
            ))}
          </div>
          <div className="col-12 col-lg-4">
            <div className="wm-label mb-1">Motion</div>
            {appearance.motion.map((option) => (
              <button
                key={option.key}
                type="button"
                className={`wm-btn wm-btn--sm w-100 justify-content-start mb-2 ${motion === option.key ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => {
                  setMotion(option.key);
                  void savePreference("motion", option.key, "Motion");
                  toast.push(option.key === "reduced" ? "Motion reduced — count-ups snap instantly." : "Full motion enabled.", "info");
                }}
                aria-pressed={motion === option.key}
              >
                {option.label} — {option.detail}
              </button>
            ))}
            <p className="mb-0 wm-muted" style={{ fontSize: "0.6875rem" }}>
              Your device setting always wins: with reduced motion enabled at OS level, animations snap.
            </p>
          </div>
        </div>
      </section>

      {/* S6 — PRIVACY & DATA ------------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="privacy-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="privacy-heading">
              <i className="bi bi-file-earmark-lock" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Privacy &amp; data
            </h2>
            <p className="wm-section-sub">Export, consent log, DPA 2019 basis and account deletion.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setConsentOpen(true)}>
              <i className="bi bi-list-check" aria-hidden="true" />
              Consent log
            </button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setExportOpen(true)}>
              <i className="bi bi-download" aria-hidden="true" />
              Export my data
            </button>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-12 col-lg-7">
            <div className="table-responsive">
              <table className="wm-table align-middle">
                <caption className="visually-hidden">Consent purposes and status</caption>
                <thead>
                  <tr>
                    <th scope="col">Purpose</th>
                    <th scope="col">Basis</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {consent.slice(0, 6).map((record) => (
                    <tr key={record.id}>
                      <td data-label="Purpose">
                        <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{record.purpose}</div>
                        <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                          {record.scope}
                        </div>
                      </td>
                      <td data-label="Basis" style={{ fontSize: "0.75rem" }}>
                        {record.basis}
                      </td>
                      <td data-label="Status">
                        <span
                          className="wm-chip wm-chip--dot"
                          style={chipStyle(record.status === "granted" ? "--brand-secondary" : record.status === "withdrawn" ? "--brand-warning" : "--app-saved")}
                        >
                          {record.status}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="d-flex justify-content-end">
                          <button
                            type="button"
                            className="wm-btn wm-btn--ghost wm-btn--sm"
                            onClick={() => void toggleConsent(record.id, record.status === "granted" ? "withdrawn" : "granted")}
                          >
                            {record.status === "granted" ? "Withdraw" : "Grant"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm mt-2 px-0" onClick={() => setConsentOpen(true)}>
              See all {consent.length} purposes
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          </div>
          <div className="col-12 col-lg-5">
            <div className="wm-card p-3 h-100" style={{ background: "var(--surface-2)" }}>
              <div className="d-flex align-items-center gap-2">
                <i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
                <strong style={{ fontSize: "0.8125rem" }}>Data Protection Act 2019</strong>
              </div>
              <div className="d-flex flex-column gap-2 mt-2">
                {privacyFacts.slice(0, 4).map((fact) => (
                  <div key={fact.label}>
                    <div className="wm-label">{fact.label}</div>
                    <div style={{ fontSize: "0.8125rem" }}>{fact.value}</div>
                  </div>
                ))}
              </div>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-2" onClick={() => setPrivacyOpen(true)}>
                Read how we handle data
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* S7 — LINKED INTEGRATIONS ------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="integrations-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="integrations-heading">
              <i className="bi bi-link-45deg" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              Linked integrations
            </h2>
            <p className="wm-section-sub">M-Pesa default, virtual account, WhatsApp pairing and document sync.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setIntegrationsOpen(true)}>
            <i className="bi bi-grid" aria-hidden="true" />
            Manage all
          </button>
        </div>
        <div className="row g-2">
          {integrationList.slice(0, 6).map((integration) => (
            <div className="col-12 col-md-6 col-xl-4" key={integration.id}>
              <div className="wm-card p-3 h-100 d-flex flex-column">
                <div className="d-flex align-items-center gap-2">
                  <i className={`bi ${integration.icon}`} aria-hidden="true" style={{ color: "var(--brand-primary)", fontSize: "1.125rem" }} />
                  <span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{integration.name}</span>
                  <span
                    className="wm-chip wm-chip--dot ms-auto"
                    style={chipStyle(
                      integration.status === "connected"
                        ? "--brand-secondary"
                        : integration.status === "pending"
                          ? "--brand-warning"
                          : integration.status === "simulated"
                            ? "--brand-info"
                            : "--app-saved",
                    )}
                  >
                    {integration.status}
                  </span>
                </div>
                <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>
                  {integration.detail}
                </div>
                <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>
                  Last sync {integration.lastSync}
                </div>
                <div className="d-flex flex-wrap gap-1 mt-auto pt-2">
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setConnectTarget(integration)}>
                    {integration.status === "connected" ? "Manage" : "Connect"}
                  </button>
                  {integration.primary ? (
                    <span className="wm-chip wm-chip--neutral align-self-center">default route</span>
                  ) : (
                    <button
                      type="button"
                      className="wm-btn wm-btn--ghost wm-btn--sm"
                      onClick={() => {
                        setIntegrationList((current) =>
                          current.map((item) => ({ ...item, primary: item.id === integration.id, status: item.id === integration.id ? "connected" : item.status })),
                        );
                        addAudit("Default payment route changed", integration.name);
                        toast.push(`${integration.name} is now your default payment route.`, "success");
                      }}
                    >
                      Make default
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.6875rem" }}>
          <span className="wm-sim-badge me-1">SIMULATED</span> Integration states are mock data — no credentials are stored or transmitted.
        </p>
      </section>

      {/* S8 — DANGER ZONE + AUDIT ------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="danger-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="danger-heading">
              <i className="bi bi-exclamation-triangle" aria-hidden="true" style={{ color: "var(--brand-danger)" }} />
              Danger zone
            </h2>
            <p className="wm-section-sub">Freeze, close or revoke. Every request needs an OTP and admin review.</p>
          </div>
        </div>
        <div className="row g-2">
          {dangerActions.map((action) => (
            <div className="col-12 col-md-6" key={action.id}>
              <div className="wm-card p-3 h-100" style={{ borderLeft: `3px solid var(${action.tone})` }}>
                <div className="d-flex align-items-center gap-2">
                  <i className={`bi ${action.icon}`} aria-hidden="true" style={{ color: `var(${action.tone})` }} />
                  <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{action.title}</span>
                </div>
                <p className="mb-2 mt-1 wm-muted" style={{ fontSize: "0.75rem" }}>
                  {action.detail}
                </p>
                <button
                  type="button"
                  className="wm-btn wm-btn--outline wm-btn--sm"
                  onClick={() => {
                    if (action.id === "dg-03") {
                      setSessionsOpen(true);
                      return;
                    }
                    setDangerTarget(action);
                  }}
                >
                  {action.cta}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="wm-section-head mt-4 mb-2">
          <div>
            <h3 className="wm-section-title" style={{ fontSize: "1rem" }}>
              <i className="bi bi-clock-history" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Settings audit log
            </h3>
            <p className="wm-section-sub">Every change to these settings, newest first.</p>
          </div>
          <Link href="/app/timeline" className="wm-btn wm-btn--ghost wm-btn--sm">
            Full timeline
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
        <div className="table-responsive">
          <table className="wm-table">
            <caption className="visually-hidden">Audit log of settings changes</caption>
            <thead>
              <tr>
                <th scope="col">When (EAT)</th>
                <th scope="col">Actor</th>
                <th scope="col">Action</th>
                <th scope="col">Detail</th>
              </tr>
            </thead>
            <tbody>
              {auditLog.slice(0, 8).map((entry) => (
                <tr key={entry.id}>
                  <td data-label="When (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>
                    {entry.at}
                  </td>
                  <td data-label="Actor">{entry.actor}</td>
                  <td data-label="Action" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>
                    {entry.action}
                  </td>
                  <td data-label="Detail" className="wm-muted" style={{ fontSize: "0.75rem" }}>
                    {entry.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ————— overlays ————— */}
      <ProfilePrefsModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        defaults={prefs}
        onSaved={(values) => {
          setPrefs((current) => ({ ...current, ...values }));
          addAudit("Profile preferences updated", `${values.language} · ${values.defaultDashboard}`);
          void savePreference("preferredName", values.preferredName, "Preferred name");
        }}
      />

      <PasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} onSaved={() => addAudit("Password changed", "All other sessions signed out")} />

      <TwoFactorModal open={twoFaOpen} onClose={() => setTwoFaOpen(false)} onSaved={() => addAudit("2FA re-enrolled", "Authenticator app · new recovery codes")} />

      <WalletPinModal open={pinOpen} onClose={() => setPinOpen(false)} onSaved={() => addAudit("Wallet PIN change requested", "4-eyes admin co-sign pending")} />

      <SessionsModal
        open={sessionsOpen}
        onClose={() => setSessionsOpen(false)}
        onRevoke={(ids) => {
          setSessionsList((current) => current.filter((session) => !ids.includes(session.id)));
          addAudit("Sessions revoked", `${ids.length} device(s)`);
        }}
      />

      <RecoveryCodesModal
        open={codesOpen}
        onClose={() => setCodesOpen(false)}
        codes={codes}
      />

      <LoginAlertsModal open={alertsOpen} onClose={() => setAlertsOpen(false)} alerts={alerts} />

      <NotificationsModal
        open={notifyOpen}
        onClose={() => setNotifyOpen(false)}
        onSaved={(values) => {
          setQuiet({ enabled: values.quietHours, from: "21:00", to: "06:00" });
          setDigest(values.digest);
          setBellSound(values.bellSound);
          addAudit("Notification preferences updated", `${values.digest} · quiet hours ${values.quietHours ? "on" : "off"}`);
        }}
      />

      <AppearanceModal
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        theme={theme}
        density={density}
        motion={motion}
        onSaved={(values) => {
          setTheme(values.theme);
          setDensity(values.density);
          setMotion(values.motion);
          addAudit("Appearance changed", `${values.theme} · ${values.density} · ${values.motion}`);
        }}
      />

      <DataExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        onExported={(ref) => addAudit("Data export requested", `${ref} · SIMULATED`)}
      />

      <ConsentModal open={consentOpen} onClose={() => setConsentOpen(false)} onToggle={(id, status) => void toggleConsent(id, status)} />

      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />

      <IntegrationsModal
        open={integrationsOpen}
        onClose={() => setIntegrationsOpen(false)}
        onConnect={(integration) => {
          setIntegrationsOpen(false);
          setConnectTarget(integration);
        }}
      />

      <IntegrationConnectModal
        integration={connectTarget}
        open={Boolean(connectTarget)}
        onClose={() => {
          if (connectTarget) {
            setIntegrationList((current) =>
              current.map((item) =>
                item.id === connectTarget.id ? { ...item, status: item.status === "connected" ? "connected" : "pending", lastSync: "just now · EAT" } : item,
              ),
            );
            addAudit("Integration updated", connectTarget.name);
          }
          setConnectTarget(null);
        }}
      />

      <DangerWizard
        open={Boolean(dangerTarget)}
        onClose={() => setDangerTarget(null)}
        action={dangerTarget ?? dangerActions[0]}
        onSubmitted={(ref) => addAudit(dangerTarget?.title ?? "Danger request", ref)}
      />
    </div>
  );
}
