import pageStyles from "@/finance-dashboard/styles/pages/fin-settings.css-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@/finance-dashboard/router";
import { useEffect, useMemo, useState } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import {
  ChannelChangeModal,
  ChannelPrefModal,
  CloseAccountModal,
  FreezeModal,
  IntegrationConfigModal,
  LimitsModal,
  PinChangeWizard,
  RepayDefaultsModal,
  TwoFactorWizard,
} from "@/finance-dashboard/components/finance/SettingsFlows";
import { formatEAT, kes, shortEAT } from "@/finance-dashboard/data/format";
import {
  changeWalletPin,
  checkIntegration,
  configureIntegration,
  exportFinanceData,
  getFinanceSettings,
  requestAccountClosure,
  requestRepaymentChannelChange,
  requestWalletFreeze,
  saveChannelPref,
  saveRepaymentDefaults,
  saveSecurityLimits,
  setTwoFactor,
} from "@/finance-dashboard/services/settings";
import type { SettingsDensity, SettingsTheme } from "@/finance-dashboard/types/finance";

const queryKey = ["finance", "settings"] as const;

type OverlayKind =
  | "pin"
  | "twofa"
  | "limits"
  | "repay"
  | "channel"
  | "pref"
  | "integration"
  | "configure"
  | "consent"
  | "export"
  | "freeze"
  | "close"
  | "audit"
  | "dpa"
  | "help"
  | "support";

const validOverlays = new Set<OverlayKind>([
  "pin", "twofa", "limits", "repay", "channel", "pref", "integration", "configure",
  "consent", "export", "freeze", "close", "audit", "dpa", "help", "support",
]);

const channelOptions = [
  { id: "LNK-MPS-980", label: "M-Pesa +254 712 ••• 980" },
  { id: "LNK-EQ-4190", label: "Equity Bank •••• 4190" },
  { id: "LNK-KCB-5225", label: "KCB Bank •••• 5225" },
  { id: "LNK-WLT-0001", label: "WORKMO Wallet WM-WAL-0001" },
];

function readTheme(): SettingsTheme {
  const stored = typeof window === "undefined" ? null : window.localStorage.getItem("wm-theme");
  return stored === "dark" ? "dark" : "light";
}

function readDensity(): SettingsDensity {
  return typeof window !== "undefined" && window.localStorage.getItem("wm-density") === "compact" ? "compact" : "comfortable";
}

function saveCsv(fileName: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function useCountUp(target: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 900, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

export function FinanceSettingsPage() {
  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.pageStyle = "fin-settings";
    style.textContent = pageStyles;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);


  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [theme, setTheme] = useState<SettingsTheme>(readTheme);
  const [density, setDensity] = useState<SettingsDensity>(readDensity);

  useEffect(() => {
    document.documentElement.dataset.bsTheme = theme;
    localStorage.setItem("wm-theme", theme);
  }, [theme]);

  useEffect(() => {
    const shell = document.querySelector(".wm-app-shell");
    if (shell) shell.classList.toggle("wm-density-compact", density === "compact");
    localStorage.setItem("wm-density", density);
  }, [density]);

  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  const active = useMemo(() => {
    const params = new URLSearchParams(searchStr);
    const raw = params.get("overlay") as OverlayKind | null;
    return { overlay: raw && validOverlays.has(raw) ? raw : null, id: params.get("id") ?? undefined };
  }, [searchStr]);

  const openOverlay = (overlay: OverlayKind | null, id?: string) => {
    void navigate({ to: "/finance/settings", search: overlay ? (id ? { overlay, id } : { overlay }) : {} });
  };

  const { data, isPending, isError, refetch } = useQuery({ queryKey, queryFn: getFinanceSettings });
  const refresh = () => void queryClient.invalidateQueries({ queryKey });

  const securityMutation = useMutation({
    mutationFn: saveSecurityLimits,
    onSuccess: () => { refresh(); notify("Limits and whitelist controls saved (SIMULATED).", "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not save limits.", "danger"),
  });

  const pinMutation = useMutation({
    mutationFn: changeWalletPin,
    onSuccess: (result) => { refresh(); notify(`Wallet PIN rotated (SIMULATED) · ${result.coSignRef}.`, "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "PIN change failed.", "danger"),
  });

  const twoFaMutation = useMutation({
    mutationFn: setTwoFactor,
    onSuccess: (security) => { refresh(); notify(security.twoFactorEnabled ? "2FA enabled (SIMULATED)." : "2FA disabled (SIMULATED).", security.twoFactorEnabled ? "success" : "warning"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not update 2FA.", "danger"),
  });

  const repayMutation = useMutation({
    mutationFn: saveRepaymentDefaults,
    onSuccess: () => { refresh(); notify("Repayment defaults saved.", "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not save defaults.", "danger"),
  });

  const channelMutation = useMutation({
    mutationFn: requestRepaymentChannelChange,
    onSuccess: (result) => { refresh(); notify(`Change request ${result.ref} logged for admin co-sign.`, "warning"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Request could not be logged.", "danger"),
  });

  const prefMutation = useMutation({
    mutationFn: saveChannelPref,
    onSuccess: (pref) => { refresh(); notify(`Channel preference saved for ${pref.topic}.`, "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not save preference.", "danger"),
  });

  const healthMutation = useMutation({
    mutationFn: checkIntegration,
    onSuccess: (integration) => { refresh(); notify(`${integration.label}: ${integration.latencyMs}ms · ${integration.note}`, integration.status === "error" ? "warning" : "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Health check failed.", "danger"),
  });

  const configMutation = useMutation({
    mutationFn: ({ id, reference }: { id: string; reference: string }) => configureIntegration(id, reference),
    onSuccess: (integration) => { refresh(); notify(`${integration.label} configured in SIMULATED mode.`, "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Configuration failed.", "danger"),
  });

  const exportMutation = useMutation({
    mutationFn: exportFinanceData,
    onSuccess: (file) => {
      saveCsv(file.fileName, file.content);
      refresh(); openOverlay(null);
      notify(`Finance data exported · ${file.signature}.`, "success");
    },
    onError: () => notify("Export failed.", "danger"),
  });

  const freezeMutation = useMutation({
    mutationFn: requestWalletFreeze,
    onSuccess: (security) => { refresh(); notify(security.walletFrozen ? "Wallet freeze logged (SIMULATED). Money-out is blocked in preview." : "Unfreeze request logged for admin review.", security.walletFrozen ? "warning" : "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Freeze request failed.", "danger"),
  });

  const closeMutation = useMutation({
    mutationFn: requestAccountClosure,
    onSuccess: (result) => { refresh(); notify(`Closure request ${result.ref} logged for admin review. Nothing was deleted.`, "warning"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Closure request failed.", "danger"),
  });

  const security = data?.security;
  const repayment = data?.repayment;
  const channels = data?.channels ?? [];
  const integrations = data?.integrations ?? [];
  const consents = data?.consents ?? [];
  const audit = data?.audit ?? [];
  const loading = isPending && !data;

  const selectedIntegration = active.id ? integrations.find((i) => i.id === active.id) : undefined;
  const selectedPref = active.id ? channels.find((c) => c.id === active.id) : undefined;
  const selectedConsent = active.id ? consents.find((c) => c.id === active.id) : undefined;

  const securityScore = security
    ? 45 + (security.twoFactorEnabled ? 20 : 0) + (security.whitelistEnforced ? 15 : 0) + (security.newPayeeHoldHours >= 24 ? 10 : 0) + (security.pinSet ? 10 : 0)
    : 0;
  const kpiScore = useCountUp(securityScore);
  const readyIntegrations = integrations.filter((i) => i.status !== "error").length;

  return (
    <div className="page-fin-settings">
      <div className="wm-fin-content">
        {/* S1 — WALLET & MONEY SECURITY + KPI */}
        <section className="wm-hero wm-reveal" aria-labelledby="wm-set-h1">
          <div className="wm-hero__main">
            <div className="wm-hero__meta">
              <span className="wm-kicker">F-15 · Finance settings</span>
              <span className={`wm-pill ${security?.walletFrozen ? "wm-pill--danger" : ""}`}>
                <i className={`bi ${security?.walletFrozen ? "bi-snow" : "bi-shield-check"}`} aria-hidden="true" />
                {security?.walletFrozen ? "Wallet frozen (SIMULATED)" : "Wallet active"}
              </span>
              <span className="wm-sim-badge">CONTROLS SIMULATED</span>
            </div>
            <h1 id="wm-set-h1">Finance settings</h1>
            <p>Wallet PIN, 2FA, limits, repayment defaults, channels, appearance, integrations and privacy — one control panel.</p>
            <div className="wm-hero__actions">
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => openOverlay("pin")}><i className="bi bi-key" aria-hidden="true" /> Change wallet PIN</button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("twofa")}><i className="bi bi-shield-lock" aria-hidden="true" /> 2FA settings</button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("limits")}><i className="bi bi-sliders" aria-hidden="true" /> Limits</button>
            </div>
          </div>
          <div className="wm-hero__kpis" aria-label="Security summary">
            <div className="wm-kpi wm-kpi--green">
              <span className="wm-kpi__label">Security score</span>
              <strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : `${kpiScore}%`}</strong>
              <span className="wm-kpi__sub">PIN, 2FA, whitelist, holds</span>
            </div>
            <div className="wm-kpi wm-kpi--blue">
              <span className="wm-kpi__label">Two-factor auth</span>
              <strong className="wm-kpi__value wm-kpi__value--text">{security?.twoFactorEnabled ? (security.twoFactorMethod === "sms" ? "SMS code" : "Authenticator") : "Off"}</strong>
              <span className="wm-kpi__sub">PIN changed {security ? shortEAT(security.pinChangedAt) : "—"}</span>
            </div>
            <div className="wm-kpi wm-kpi--gold">
              <span className="wm-kpi__label">Daily cap</span>
              <strong className="wm-kpi__value wm-kpi__value--text wm-num">{security ? kes(security.dailyLimitKes) : "—"}</strong>
              <span className="wm-kpi__sub">Per transaction {security ? kes(security.perTxLimitKes) : "—"}</span>
            </div>
            <div className="wm-kpi wm-kpi--purple">
              <span className="wm-kpi__label">Integrations</span>
              <strong className="wm-kpi__value wm-num">{readyIntegrations}/{integrations.length}</strong>
              <span className="wm-kpi__sub">SIMULATED adapters</span>
            </div>
          </div>
        </section>

        {isError && <div className="wm-alert" role="alert"><i className="bi bi-exclamation-triangle" aria-hidden="true" /> Settings could not be loaded.<button type="button" onClick={() => void refetch()}>Retry</button></div>}

        <section className="wm-panel wm-reveal" aria-labelledby="wm-s1">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-shield-lock" aria-hidden="true" /></span>
            <div><h2 id="wm-s1">Wallet &amp; money security</h2><p>PIN, 2FA, limits and whitelist enforcement.</p></div>
            <div className="wm-panel__actions"><button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("audit")}>Security audit</button></div>
          </header>
          <div className="wm-card-grid">
            <article className="wm-setting-card wm-hover-lift">
              <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-key" aria-hidden="true" /></span>
              <strong>Wallet PIN</strong>
              <p>{security?.pinSet ? "Set · rotation needs 2FA and optional 4-eyes co-sign." : "Not set. Create a 4-digit PIN to protect payouts."}</p>
              <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("pin")}>Rotate PIN</button>
            </article>
            <article className="wm-setting-card wm-hover-lift">
              <span className="wm-icon-tile wm-tone-green"><i className="bi bi-shield-check" aria-hidden="true" /></span>
              <strong>Two-factor authentication</strong>
              <p>{security?.twoFactorEnabled ? `On · ${security.twoFactorMethod === "sms" ? "SMS codes" : "authenticator app"} for payouts and settings.` : "Off. Turn on 2FA for safer money changes."}</p>
              <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("twofa")}>Configure 2FA</button>
            </article>
            <article className="wm-setting-card wm-hover-lift">
              <span className="wm-icon-tile wm-tone-gold"><i className="bi bi-speedometer2" aria-hidden="true" /></span>
              <strong>Transaction limits</strong>
              <p>Daily {security ? kes(security.dailyLimitKes) : "—"} · per transaction {security ? kes(security.perTxLimitKes) : "—"} · monthly {security ? kes(security.monthlyLimitKes) : "—"}.</p>
              <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("limits")}>Edit limits</button>
            </article>
            <article className="wm-setting-card wm-hover-lift">
              <span className="wm-icon-tile wm-tone-purple"><i className="bi bi-list-check" aria-hidden="true" /></span>
              <strong>Withdrawal whitelist</strong>
              <p>{security?.whitelistEnforced ? `Enforced · new payees held for ${security.newPayeeHoldHours}h before first payout.` : "Off. Any verified destination can receive payouts."}</p>
              <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("limits")}>Whitelist rules</button>
            </article>
          </div>
          <details className="wm-accordion">
            <summary>Why money changes need 2FA or a co-sign</summary>
            <p>Wallet PIN rotation, cap changes, new payout channels and repayment destinations are money-touching. WORKMO requires a second factor, and high-risk changes are reviewed by a finance admin before they apply.</p>
          </details>
        </section>

        {/* S2 — REPAYMENT DEFAULTS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s2">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-calendar2-check" aria-hidden="true" /></span>
            <div><h2 id="wm-s2">Repayment defaults</h2><p>Model, auto-collect channel, grace period and early-clear preference.</p></div>
            <div className="wm-panel__actions"><button type="button" className="btn wm-btn wm-btn--outline" onClick={() => repayment && openOverlay("repay")}>Edit defaults</button></div>
          </header>
          <div className="wm-repay-grid">
            <div className="wm-repay-item"><span>Default model</span><strong>{repayment?.model === "payg" ? "Pay as you go" : repayment?.model === "lump" ? "Lump sum" : "Fixed instalments"}</strong></div>
            <div className="wm-repay-item"><span>Grace period</span><strong className="wm-num">{repayment?.graceDays ?? 0} days</strong></div>
            <div className="wm-repay-item"><span>Early-clear</span><strong>{repayment?.earlyClearPreference === "lump-sum" ? `Early clear · ${repayment.earlyClearBonusPct}% bonus` : "Keep schedule"}</strong></div>
            <div className="wm-repay-item wm-repay-item--gated">
              <span>Auto-collect channel <i className="bi bi-lock-fill" aria-hidden="true" /></span>
              <strong>{repayment?.autoCollectLabel}</strong>
              <small>Admin-gated to protect scheduled collections</small>
              <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("channel")}>Request change</button>
            </div>
          </div>
        </section>

        {/* S3 — COMMUNICATION CHANNELS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s3">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-purple"><i className="bi bi-chat-dots" aria-hidden="true" /></span>
            <div><h2 id="wm-s3">Communication channels</h2><p>Primary and fallback delivery per finance class.</p></div>
            <div className="wm-panel__actions"><Link className="btn wm-btn wm-btn--outline" to="/finance/communications">F-13 inbox</Link></div>
          </header>
          <div className="wm-pref-grid">
            {channels.map((pref) => (
              <article key={pref.id} className="wm-pref-card">
                <strong>{pref.topic}</strong>
                <div className="wm-pref-card__channels">
                  <span><small>Primary</small><em>{pref.primary}</em></span>
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                  <span><small>Fallback</small><em>{pref.fallback}</em></span>
                </div>
                {pref.quiet && <span className="wm-flag wm-flag--muted"><i className="bi bi-moon-stars" aria-hidden="true" /> Quiet hours</span>}
                <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("pref", pref.id)}>Edit</button>
              </article>
            ))}
          </div>
        </section>

        {/* S4 — NOTIFICATIONS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s4">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-gold"><i className="bi bi-bell" aria-hidden="true" /></span>
            <div><h2 id="wm-s4">Notifications</h2><p>Event × channel matrix, quiet hours and delivery proofs live in F-14.</p></div>
          </header>
          <div className="wm-link-strip">
            <Link className="wm-link-card" to="/finance/notifications"><i className="bi bi-grid-3x3-gap" aria-hidden="true" /><span><strong>Event × channel matrix</strong><small>12 events · 5 channels</small></span><i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
            <Link className="wm-link-card" to="/finance/notifications" search={{ overlay: "quiet" }}><i className="bi bi-moon-stars" aria-hidden="true" /><span><strong>Quiet hours &amp; SMS cap</strong><small>22:00–06:00 EAT</small></span><i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
            <Link className="wm-link-card" to="/finance/notifications" search={{ overlay: "test" }}><i className="bi bi-send-check" aria-hidden="true" /><span><strong>Test delivery</strong><small>SIMULATED proofs</small></span><i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
          </div>
        </section>

        {/* S5 — APPEARANCE */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s5">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-palette" aria-hidden="true" /></span>
            <div><h2 id="wm-s5">Appearance</h2><p>Theme and density apply immediately across every dashboard.</p></div>
          </header>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <span className="wm-label-text">Theme</span>
              <div className="wm-preset-row">
                {(["light", "dark"] as const).map((value) => (
                  <button key={value} type="button" className={theme === value ? "is-active" : ""} onClick={() => { setTheme(value); notify(`${value === "dark" ? "Dark" : "Light"} theme applied across dashboards.`, "success"); }}>
                    <i className={`bi ${value === "dark" ? "bi-moon-fill" : "bi-sun-fill"}`} aria-hidden="true" /> {value === "dark" ? "Dark" : "Light (default)"}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-12 col-md-6">
              <span className="wm-label-text">Density</span>
              <div className="wm-preset-row">
                {(["comfortable", "compact"] as const).map((value) => (
                  <button key={value} type="button" className={density === value ? "is-active" : ""} onClick={() => { setDensity(value); notify(`${value === "compact" ? "Compact" : "Comfortable"} density applied.`, "success"); }}>
                    <i className={`bi ${value === "compact" ? "bi-arrows-collapse" : "bi-arrows-expand"}`} aria-hidden="true" /> {value}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className="wm-note"><i className="bi bi-universal-access" aria-hidden="true" /> Motion follows your device preference: reduced motion snaps count-ups and disables pulses and parallax.</p>
        </section>

        {/* S6 — LINKED INTEGRATIONS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s6">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-plug" aria-hidden="true" /></span>
            <div><h2 id="wm-s6">Linked integrations</h2><p>SIMULATED adapters. Health checks never call an external service.</p></div>
            <div className="wm-panel__actions"><button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("help")}>Integration notes</button></div>
          </header>
          <div className="wm-integration-list">
            {integrations.map((integration) => (
              <article key={integration.id} className="wm-integration-row">
                <span className={`wm-icon-tile wm-tone-${integration.category === "money" ? "green" : integration.category === "messaging" ? "blue" : "purple"}`}>
                  <i className={`bi ${integration.id === "mpesa" ? "bi-phone" : integration.id === "virtual-account" ? "bi-bank" : integration.id === "bank-eft" ? "bi-arrow-left-right" : integration.id === "whatsapp" ? "bi-whatsapp" : integration.id === "sms-at" ? "bi-chat-dots" : "bi-envelope"}`} aria-hidden="true" />
                </span>
                <div className="wm-integration-copy">
                  <strong>{integration.label}</strong>
                  <small>{integration.detail}</small>
                  <span className={`wm-badge wm-badge--${integration.status === "error" ? "failed" : "ready"}`}>SIMULATED · {integration.status === "error" ? "attention" : integration.status}</span>
                  <small className="wm-mono">checked {shortEAT(integration.lastCheckedAt)} · {integration.latencyMs}ms</small>
                </div>
                <div className="wm-integration-actions">
                  <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" disabled={healthMutation.isPending} onClick={() => healthMutation.mutate(integration.id)}>Check</button>
                  <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("configure", integration.id)}>Configure</button>
                  <button type="button" className="wm-icon-btn" aria-label={`Details for ${integration.label}`} onClick={() => openOverlay("integration", integration.id)}><i className="bi bi-three-dots" aria-hidden="true" /></button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* S7 — DATA & PRIVACY */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s7">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-database-lock" aria-hidden="true" /></span>
            <div><h2 id="wm-s7">Data &amp; privacy</h2><p>Finance-data export, consent log and DPA 2019 (Kenya) commitments.</p></div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("export")}><i className="bi bi-download" aria-hidden="true" /> Export data</button>
            </div>
          </header>
          <div className="row g-3">
            <div className="col-12 col-xl-7">
              <span className="wm-label-text">Consent log ({consents.length})</span>
              <ul className="wm-list wm-list--tight">
                {consents.map((consent) => (
                  <li key={consent.id}>
                    <button type="button" className="wm-list__row" onClick={() => openOverlay("consent", consent.id)}>
                      <span className={`wm-icon-tile wm-icon-tile--sm wm-tone-${consent.granted ? "green" : "gold"}`}><i className={`bi ${consent.granted ? "bi-check2" : "bi-x-lg"}`} aria-hidden="true" /></span>
                      <span className="wm-list__main">
                        <strong>{consent.purpose}</strong>
                        <small>{consent.scope} · {shortEAT(consent.at)}</small>
                      </span>
                      <span className={`wm-flag ${consent.granted ? "wm-flag--on" : "wm-flag--muted"}`}>{consent.granted ? "Granted" : "Declined"}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-12 col-xl-5">
              <details className="wm-accordion" open>
                <summary>DPA 2019 and data residency</summary>
                <p>Finance records are processed for repayment, fraud prevention and SOS safety. Consent is logged with a policy version and timestamp. Records are stored in the Kenya region with 7-year retention for audit and tax purposes.</p>
              </details>
              <details className="wm-accordion">
                <summary>Your rights</summary>
                <p>You can request access, correction or export of your finance data from this page. Marketing consent can be declined at any time without affecting repayments or SOS protection.</p>
              </details>
              <button type="button" className="btn wm-btn wm-btn--outline w-100 mt-3" onClick={() => openOverlay("dpa")}>Read privacy summary</button>
            </div>
          </div>
        </section>

        {/* S8 — DANGER ZONE + AUDIT */}
        <section className="wm-panel wm-panel--danger wm-reveal" aria-labelledby="wm-s8">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-sos"><i className="bi bi-exclamation-triangle" aria-hidden="true" /></span>
            <div><h2 id="wm-s8">Danger zone</h2><p>Freeze your wallet or request account closure. Both are admin-reviewed.</p></div>
          </header>
          <div className="wm-danger-grid">
            <article className="wm-danger-card">
              <strong>{security?.walletFrozen ? "Wallet is frozen" : "Freeze wallet"}</strong>
              <p>{security?.walletFrozen ? "Money-out is blocked in this preview. Request an unfreeze when you are ready." : "Block every payout, transfer and withdrawal immediately while you investigate."}</p>
              <button type="button" className={`btn wm-btn ${security?.walletFrozen ? "wm-btn--primary" : "wm-btn--danger"} wm-btn--sm`} onClick={() => openOverlay("freeze")}>{security?.walletFrozen ? "Request unfreeze" : "Request freeze"}</button>
            </article>
            <article className="wm-danger-card">
              <strong>Close finance account</strong>
              <p>Requires a typed confirmation, reason and OTP. An admin reviews it; records are retained for 7 years.</p>
              <button type="button" className="btn wm-btn wm-btn--danger wm-btn--sm" onClick={() => openOverlay("close")}>Request closure</button>
            </article>
          </div>
          <div className="wm-audit-head">
            <span className="wm-label-text">Settings audit trail</span>
            <button type="button" className="wm-link-btn" onClick={() => {
              const rows = [["Event", "Time EAT", "Actor", "Action", "Detail", "Reference"], ...audit.map((e) => [e.id, e.at, e.actor, e.action, e.detail, e.ref])];
              saveCsv("workmo-settings-audit.csv", rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\r\n"));
              notify("Settings audit exported locally.", "success");
            }}><i className="bi bi-download" aria-hidden="true" /> Export CSV</button>
          </div>
          <ul className="wm-list">
            {audit.slice(0, 6).map((event) => (
              <li key={event.id} className="wm-log-row">
                <strong>{event.action}</strong>
                <small>{event.detail}</small>
                <small>{event.actor} · {formatEAT(event.at, { year: undefined })} EAT · <span className="wm-mono">{event.ref}</span></small>
              </li>
            ))}
          </ul>
        </section>

        <section className="wm-cta-band wm-reveal" aria-label="Related links">
          <div><span className="wm-kicker wm-kicker--light">Related</span><h2>Need help with a money control?</h2><p>Talk to the finance desk in F-13 or check linked destinations in F-12.</p></div>
          <div className="wm-cta-band__actions">
            <Link className="btn wm-btn wm-btn--light" to="/finance/communications">F-13 Comms</Link>
            <Link className="btn wm-btn wm-btn--light-outline" to="/finance/linked">F-12 Linked accounts</Link>
            <button type="button" className="btn wm-btn wm-btn--light-outline" onClick={() => openOverlay("support")}>Support</button>
          </div>
        </section>
      </div>

      <PinChangeWizard open={active.overlay === "pin"} onClose={() => openOverlay(null)} onSubmit={(input) => pinMutation.mutateAsync(input).then(() => undefined)} />
      {security && <TwoFactorWizard open={active.overlay === "twofa"} security={security} onClose={() => openOverlay(null)} onSubmit={(input) => twoFaMutation.mutateAsync(input).then(() => undefined)} />}
      {security && <LimitsModal open={active.overlay === "limits"} security={security} onClose={() => openOverlay(null)} onSubmit={(input) => securityMutation.mutateAsync(input).then(() => undefined)} />}
      {repayment && <RepayDefaultsModal open={active.overlay === "repay"} repayment={repayment} onClose={() => openOverlay(null)} onSubmit={(input) => repayMutation.mutateAsync(input).then(() => undefined)} />}
      {repayment && <ChannelChangeModal open={active.overlay === "channel"} currentLabel={repayment.autoCollectLabel} options={channelOptions} onClose={() => openOverlay(null)} onSubmit={(input) => channelMutation.mutateAsync(input).then(() => undefined)} />}
      <ChannelPrefModal open={active.overlay === "pref"} pref={selectedPref} onClose={() => openOverlay(null)} onSubmit={(input) => prefMutation.mutateAsync(input).then(() => undefined)} />
      <IntegrationConfigModal open={active.overlay === "configure"} integration={selectedIntegration} onClose={() => openOverlay(null)} onSubmit={(reference) => selectedIntegration ? configMutation.mutateAsync({ id: selectedIntegration.id, reference }).then(() => undefined) : Promise.resolve()} />
      <FreezeModal open={active.overlay === "freeze"} frozen={Boolean(security?.walletFrozen)} onClose={() => openOverlay(null)} onSubmit={(input) => freezeMutation.mutateAsync(input).then(() => undefined)} />
      <CloseAccountModal open={active.overlay === "close"} onClose={() => openOverlay(null)} onSubmit={(input) => closeMutation.mutateAsync(input).then(() => undefined)} />

      <Overlay
        open={active.overlay === "integration" || active.overlay === "consent" || active.overlay === "export" || active.overlay === "audit" || active.overlay === "dpa" || active.overlay === "help" || active.overlay === "support"}
        title={
          active.overlay === "integration" ? selectedIntegration?.label ?? "Integration"
            : active.overlay === "consent" ? selectedConsent?.purpose ?? "Consent"
              : active.overlay === "export" ? "Export finance data"
                : active.overlay === "audit" ? "Security & settings audit"
                  : active.overlay === "dpa" ? "Privacy summary"
                    : active.overlay === "help" ? "How settings work" : "Finance support"
        }
        eyebrow={active.overlay === "consent" ? "S7 · consent record" : "F-15 · settings"}
        description={active.overlay === "export" ? "CSV is generated locally with a signature. No server is contacted." : undefined}
        type={["integration", "consent", "audit", "dpa", "help", "support"].includes(active.overlay ?? "") ? "drawer" : "dialog"}
        size={active.overlay === "audit" ? "lg" : "md"}
        onClose={() => openOverlay(null)}
        className="page-fin-settings"
      >
        {active.overlay === "integration" && selectedIntegration && (
          <div>
            <dl className="wm-review">
              <div><dt>Adapter</dt><dd>{selectedIntegration.label}</dd></div>
              <div><dt>Category</dt><dd>{selectedIntegration.category}</dd></div>
              <div><dt>Status</dt><dd>SIMULATED · {selectedIntegration.status}</dd></div>
              <div><dt>Last check</dt><dd>{formatEAT(selectedIntegration.lastCheckedAt)} EAT</dd></div>
              <div><dt>Latency</dt><dd className="wm-num">{selectedIntegration.latencyMs} ms</dd></div>
            </dl>
            <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> {selectedIntegration.note}</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => healthMutation.mutate(selectedIntegration.id)}>Run health check</button>
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => openOverlay("configure", selectedIntegration.id)}>Configure sandbox</button>
            </div>
          </div>
        )}

        {active.overlay === "consent" && selectedConsent && (
          <div>
            <dl className="wm-review">
              <div><dt>Purpose</dt><dd>{selectedConsent.purpose}</dd></div>
              <div><dt>Scope</dt><dd>{selectedConsent.scope}</dd></div>
              <div><dt>Decision</dt><dd>{selectedConsent.granted ? "Granted" : "Declined"}</dd></div>
              <div><dt>Channel</dt><dd>{selectedConsent.channel}</dd></div>
              <div><dt>Recorded</dt><dd>{formatEAT(selectedConsent.at)} EAT</dd></div>
              <div><dt>Policy version</dt><dd>{selectedConsent.policyVersion}</dd></div>
              <div><dt>Reference</dt><dd className="wm-mono">{selectedConsent.id}</dd></div>
            </dl>
            <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> Consent history is append-only. Marketing consent can be declined without affecting your loans or SOS cover.</p>
          </div>
        )}

        {active.overlay === "export" && (
          <ExportPanel isPending={exportMutation.isPending} onExport={(includeAudit) => exportMutation.mutate(includeAudit)} />
        )}

        {active.overlay === "audit" && (
          <ul className="wm-list wm-list--plain">
            {audit.map((event) => (
              <li key={event.id} className="wm-log-row">
                <strong>{event.action}</strong>
                <small>{event.detail}</small>
                <small>{event.actor} · {formatEAT(event.at)} EAT · <span className="wm-mono">{event.ref}</span></small>
              </li>
            ))}
          </ul>
        )}

        {active.overlay === "dpa" && (
          <div className="wm-help">
            {[
              ["bi-database-lock", "Purpose limitation", "Finance data is used only for lending, repayments, fraud prevention and SOS safety."],
              ["bi-geo-alt", "Kenya residency", "Records are stored in the Kenya region with 7-year retention for audit and tax."],
              ["bi-person-check", "Your rights", "Request access, correction or export at any time from S7. Marketing consent is optional."],
              ["bi-shield-check", "Append-only consent", "Every consent decision stores purpose, scope, channel, timestamp and policy version."],
            ].map(([icon, title, text]) => (
              <div key={title} className="wm-help__item"><span className="wm-icon-tile wm-tone-blue"><i className={`bi ${icon}`} aria-hidden="true" /></span><div><strong>{title}</strong><p>{text}</p></div></div>
            ))}
            <Link className="btn wm-btn wm-btn--primary" to="/policies">Open H-9 policies</Link>
          </div>
        )}

        {active.overlay === "help" && (
          <div className="wm-help">
            {[
              ["bi-key", "PIN & 2FA", "Every money action needs a PIN. High-risk changes also need an OTP and, where flagged, a co-sign."],
              ["bi-sliders", "Limits", "Per-transaction, daily and monthly caps are validated against each other before saving."],
              ["bi-shield-lock", "Repayment channel", "Changing the collection channel is admin-gated so scheduled instalments cannot be silently rerouted."],
              ["bi-plug", "Integrations", "All adapters are SIMULATED: full UI, local health checks, no live money or message delivery."],
            ].map(([icon, title, text]) => (
              <div key={title} className="wm-help__item"><span className="wm-icon-tile wm-tone-green"><i className={`bi ${icon}`} aria-hidden="true" /></span><div><strong>{title}</strong><p>{text}</p></div></div>
            ))}
          </div>
        )}

        {active.overlay === "support" && (
          <div><p className="wm-body-text">Record a local support note about a money control. Nothing is sent in this preview.</p><div className="wm-modal-actions"><button type="button" className="btn wm-btn wm-btn--primary" onClick={() => { openOverlay(null); notify("SIMULATED: support note recorded locally.", "warning"); }}>Record note</button></div></div>
        )}
      </Overlay>
    </div>
  );
}

function ExportPanel({ isPending, onExport }: { isPending: boolean; onExport: (includeAudit: boolean) => void }) {
  const [includeAudit, setIncludeAudit] = useState(true);
  return (
    <div>
      <label className="wm-switch-row">
        <span><strong>Include settings audit trail</strong><small>Appends every PIN, limit and preference change.</small></span>
        <input type="checkbox" className="form-check-input" checked={includeAudit} onChange={(e) => setIncludeAudit(e.target.checked)} />
      </label>
      <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · CSV contains security flags, repayment defaults and the consent log.</p>
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--primary w-100" disabled={isPending} onClick={() => onExport(includeAudit)}>
          {isPending ? <><span className="wm-spin" /> Signing CSV</> : <><i className="bi bi-download" aria-hidden="true" /> Download signed CSV</>}
        </button>
      </div>
    </div>
  );
}
