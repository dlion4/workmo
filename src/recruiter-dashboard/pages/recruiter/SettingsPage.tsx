// src/pages/recruiter/SettingsPage.tsx — Page R-9: Account & Settings (/recruiter/settings)
// Implements all 8 blueprint sections from workmoMO.md §9 + 16 deep-linkable overlays.
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KENYA_BANKS, KENYA_COUNTIES, REGION_OPTIONS } from "../../data/mockRecruiter";
import { COMM_EVENT_DEFS, MOCK_CHANNEL_PREFS } from "../../data/mockComms";
import {
  DEFAULT_APPEARANCE,
  DEFAULT_PROFILE_EXTRAS,
  DEFAULT_SECURITY_STATE,
  LANGUAGE_OPTIONS,
} from "../../data/mockSettings";
import {
  fmtDate,
  kes,
  maskAccount,
  maskPhone,
  memberInitials,
  regionColorVar,
  relativeTime,
} from "../../data/format";
import {
  profileSettingsSchema,
  settingsZodToMap,
  type SettingsErrorMap,
} from "../../schemas/settingsSchemas";
import { recruiterService } from "../../services/recruiterService";
import { useToast } from "../../hooks/useToast";
import type {
  AppearancePrefs,
  ChangeRequestRecord,
  CommChannelPrefs,
  CommEventPref,
  OnboardingDraft,
  RecruiterRoute,
  Region,
} from "../../types/workmo";
import { ProgressRing, SimulatedBadge } from "../../components/shared/ChipsAndBadges";
import { CommissionBreakdown } from "../../components/shared/DataTable";
import { PhoneInput } from "../../components/shared/SecurityInputs";
import { DeleteAccountWizardModal } from "./settings/DeleteAccountWizardModal";
import { SettingsDrawers } from "./settings/SettingsDrawers";
import { SettingsModals } from "./settings/SettingsModals";

const SECTION_LINKS = [
  { id: "r9-s1", label: "Profile", icon: "bi-person" },
  { id: "r9-s2", label: "Security", icon: "bi-shield-lock" },
  { id: "r9-s3", label: "Payment (Locked)", icon: "bi-lock-fill" },
  { id: "r9-s4", label: "Commission Model", icon: "bi-cash-coin" },
  { id: "r9-s5", label: "Notifications", icon: "bi-bell" },
  { id: "r9-s6", label: "Appearance", icon: "bi-palette" },
  { id: "r9-s7", label: "Data & Privacy", icon: "bi-file-earmark-lock" },
  { id: "r9-s8", label: "Danger Zone", icon: "bi-exclamation-triangle" },
];

export function SettingsPage({
  draft,
  changeRequests,
  urlParams,
  setUrlParams,
  onNavigate,
  onUpdateDraft,
  onAddChangeRequest,
}: {
  draft: OnboardingDraft;
  changeRequests: ChangeRequestRecord[];
  urlParams: Record<string, string>;
  setUrlParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
  onUpdateDraft: (patch: Partial<OnboardingDraft>) => void;
  onAddChangeRequest: (req: ChangeRequestRecord) => void;
}) {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  /* ── Queries (240–500ms fake latency) ── */
  const bundleQuery = useQuery({
    queryKey: ["r9-settings-bundle"],
    queryFn: () => recruiterService.getSettingsBundle(),
  });
  const prefsQuery = useQuery({
    queryKey: ["r7-prefs"],
    queryFn: () => recruiterService.getChannelPrefs(),
  });
  const walletQuery = useQuery({
    queryKey: ["r4-wallet-summary"],
    queryFn: () => recruiterService.getWalletSummary(),
  });
  const leadsQuery = useQuery({
    queryKey: ["r3-recruits"],
    queryFn: () => recruiterService.listRecruits(),
  });

  const bundle = bundleQuery.data;
  const security = bundle?.security ?? DEFAULT_SECURITY_STATE;
  const sessions = bundle?.sessions ?? [];
  const loginAlerts = bundle?.loginAlerts ?? [];
  const consents = bundle?.consents ?? [];
  const modelRequests = bundle?.modelRequests ?? [];
  const auditEntries = bundle?.audit ?? [];
  const appearance: AppearancePrefs = bundle?.appearance ?? DEFAULT_APPEARANCE;

  /* ── S1 Profile Form State ── */
  const [fullName, setFullName] = useState(draft.fullName);
  const [preferredName, setPreferredName] = useState(DEFAULT_PROFILE_EXTRAS.preferredName);
  const [email, setEmail] = useState(draft.email);
  const [whatsappPhone, setWhatsappPhone] = useState(draft.whatsappPhone || draft.phone);
  const [homeCounty, setHomeCounty] = useState(draft.homeCounty);
  const [operatingCounties, setOperatingCounties] = useState<string[]>(draft.operatingCounties);
  const [targetRegions, setTargetRegions] = useState<Region[]>(draft.targetRegions);
  const [bio, setBio] = useState(DEFAULT_PROFILE_EXTRAS.bio);
  const [languagesSpoken, setLanguagesSpoken] = useState<string[]>(DEFAULT_PROFILE_EXTRAS.languagesSpoken);
  const [profileErrors, setProfileErrors] = useState<SettingsErrorMap>({});
  const [profileDirty, setProfileDirty] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (bundle?.profile && !profileDirty) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setPreferredName(bundle.profile.preferredName);
      setBio(bundle.profile.bio);
      setLanguagesSpoken(bundle.profile.languagesSpoken);
    }
  }, [bundle?.profile, profileDirty]);

  useEffect(() => {
    const onAppearance = () => queryClient.invalidateQueries({ queryKey: ["r9-settings-bundle"] });
    window.addEventListener("wm-appearance-change", onAppearance);
    return () => window.removeEventListener("wm-appearance-change", onAppearance);
  }, [queryClient]);

  /* ── S5 Comms Prefs synced with R-7 ── */
  const [commsPrefs, setCommsPrefs] = useState<CommChannelPrefs>(MOCK_CHANNEL_PREFS);
  const [prefsDirty, setPrefsDirty] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
    if (prefsQuery.data && !prefsDirty) setCommsPrefs(prefsQuery.data);
  }, [prefsQuery.data, prefsDirty]);

  /* ── S7 Consent accordion ── */
  const [openConsentId, setOpenConsentId] = useState("CON-01");

  /* ── Deep-link overlays ── */
  const deleteOpen = urlParams.delete === "1";
  const activeModal = urlParams.modal ?? "";
  const activeDrawer = urlParams.drawer ?? "";

  const openModal = (name: string) =>
    setUrlParams({ modal: name, drawer: null, delete: null, step: null });
  const closeModal = () => setUrlParams({ modal: null });
  const openDrawer = (name: "sessions" | "change-requests" | "dpa" | "audit") =>
    setUrlParams({ drawer: name, modal: null, delete: null, step: null });
  const closeDrawer = () => setUrlParams({ drawer: null });
  const openDelete = (step = 1) =>
    setUrlParams({ delete: "1", step: String(step), modal: null, drawer: null });
  const closeDelete = () => setUrlParams({ delete: null, step: null });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["r9-settings-bundle"] });
  };

  /* ── Derived metrics ── */
  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId) ?? KENYA_BANKS[0];
  const activeSessions = sessions.filter((s) => !s.revoked);
  const securityScore = useMemo(() => {
    let score = 20;
    if (security.twoFactorEnabled) score += 25;
    if (draft.walletPinSet) score += 20;
    if (security.loginAlertsEnabled) score += 15;
    if (security.newDeviceAlertSms) score += 10;
    if (activeSessions.length <= 4) score += 10;
    return Math.min(100, score);
  }, [security, draft.walletPinSet, activeSessions.length]);

  const activeLeads = (leadsQuery.data ?? []).filter((l) => !l.archived);
  const solidCount = activeLeads.filter((l) => l.status === "solid").length;
  const abroadActiveCount = activeLeads.filter(
    (l) => l.targetRegion !== "local" && (l.status === "solid" || l.status === "onboarded")
  ).length;

  const osReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  /* ── Handlers ── */
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onUpdateDraft({ photoDataUrl: reader.result });
        pushToast("success", "Profile photo updated", "Displayed across your recruiter shell & referral cards.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = profileSettingsSchema.safeParse({
      fullName,
      preferredName,
      email,
      whatsappPhone,
      homeCounty,
      operatingCounties,
      targetRegions,
      bio,
    });
    if (!parsed.success) {
      setProfileErrors(settingsZodToMap(parsed.error));
      pushToast("warning", "Check profile fields", parsed.error.issues[0]?.message ?? "Review highlighted inputs.");
      return;
    }
    setProfileErrors({});
    setSavingProfile(true);
    try {
      onUpdateDraft({
        fullName: fullName.trim(),
        email: email.trim(),
        whatsappPhone,
        homeCounty,
        operatingCounties,
        targetRegions,
      });
      await recruiterService.saveProfileExtrasSimulated(
        { preferredName: preferredName.trim(), bio: bio.trim(), languagesSpoken },
        `${operatingCounties.length} counties · ${homeCounty}`
      );
      setProfileDirty(false);
      invalidate();
      pushToast("success", "Profile saved", `${preferredName.trim()} · ${homeCounty}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAppearance = async (patch: Partial<AppearancePrefs>) => {
    const next: AppearancePrefs = { ...appearance, ...patch };
    await recruiterService.saveAppearancePrefs(next);
    invalidate();
    pushToast("info", "Appearance updated", `${next.theme} theme · ${next.density} · ${next.textScale} text.`);
  };

  const handleSaveCommsPrefs = async () => {
    setSavingPrefs(true);
    try {
      await recruiterService.saveChannelPrefsSimulated(commsPrefs);
      setPrefsDirty(false);
      queryClient.invalidateQueries({ queryKey: ["r7-prefs"] });
      pushToast("success", "Notification preferences saved", "Synced live with R-7 Communications.");
    } finally {
      setSavingPrefs(false);
    }
  };

  const toggleCounty = (c: string) => {
    setProfileDirty(true);
    setOperatingCounties((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const toggleRegion = (r: Region) => {
    setProfileDirty(true);
    setTargetRegions((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]));
  };

  const toggleLang = (lang: string) => {
    setProfileDirty(true);
    setLanguagesSpoken((prev) => (prev.includes(lang) ? prev.filter((x) => x !== lang) : [...prev, lang]));
  };

  const toggleCommsCell = (key: string, ch: keyof CommEventPref) => {
    setPrefsDirty(true);
    setCommsPrefs((p) => ({
      ...p,
      matrix: { ...p.matrix, [key]: { ...p.matrix[key], [ch]: !p.matrix[key][ch] } },
    }));
  };

  return (
    <div className="page-recr-settings">
      {/* ══ Header Strip ══ */}
      <section aria-labelledby="r9-hero-heading" className="wm-set-hero mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-xl-8">
            <div className="d-flex align-items-center gap-3">
              <div className="wm-hero-avatar">
                {draft.photoDataUrl ? (
                  <img src={draft.photoDataUrl} alt={draft.fullName} />
                ) : (
                  memberInitials(draft.fullName || "Recruiter")
                )}
              </div>
              <div className="min-w-0">
                <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                  <span className="wm-set-hero__pill">
                    <i className="bi bi-sliders" />
                    R-9 · Account &amp; Settings
                  </span>
                  <SimulatedBadge label="Local Persisted · DPA 2019" />
                </div>
                <h1 id="r9-hero-heading" className="h3 fw-bold text-white mb-0 text-truncate">
                  {preferredName ? `${preferredName} — ` : ""}{draft.fullName || "Recruiter"}
                </h1>
                <div className="text-white-50 small wm-tabular mt-1">
                  {draft.recruiterId ?? "WM-RCT-0412"} · {draft.referralCode} · {draft.homeCounty}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-4">
            <div className="d-flex align-items-center justify-content-xl-end gap-3">
              <ProgressRing
                value={securityScore}
                size={68}
                stroke={6}
                color={securityScore >= 80 ? "var(--brand-secondary)" : "var(--brand-accent)"}
              />
              <div>
                <div className="fw-bold text-white small">Security Score: {securityScore}/100</div>
                <div className="text-white-50" style={{ fontSize: "0.73rem" }}>
                  {security.twoFactorEnabled ? "2FA Active" : "2FA Off"} · {draft.walletPinSet ? "PIN Set" : "PIN Missing"}
                </div>
                <button
                  type="button"
                  className="btn btn-link p-0 text-decoration-none fw-semibold mt-1"
                  style={{ color: "var(--brand-accent)", fontSize: "0.74rem" }}
                  onClick={() => openDrawer("change-requests")}
                >
                  Change requests ({changeRequests.length + modelRequests.length}) →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Freeze / Deletion Grace Banners */}
      {security.accountFrozen && (
        <div className="wm-status-banner wm-status-banner--frozen mb-3 wm-reveal">
          <div>
            <i className="bi bi-snow2 me-1" />
            <strong>Account Freeze Requested ({security.freezeRef}):</strong> Outgoing withdrawals are paused (SIMULATED). Reason: “{security.freezeReason}”
          </div>
          <button type="button" className="wm-btn wm-btn-navy wm-btn-sm" onClick={() => openModal("freeze-account")}>
            Withdraw Freeze
          </button>
        </div>
      )}

      {security.deleteRequestRef && (
        <div className="wm-status-banner wm-status-banner--danger mb-3 wm-reveal">
          <div>
            <i className="bi bi-exclamation-octagon-fill me-1" />
            <strong>Deletion Scheduled ({security.deleteRequestRef}):</strong> Closes {fmtDate(security.deleteScheduledAt ?? "", true)} unless cancelled during the 14-day grace period.
          </div>
          <button
            type="button"
            className="wm-btn wm-btn-danger wm-btn-sm"
            onClick={async () => {
              await recruiterService.cancelAccountDeletionSimulated();
              invalidate();
              pushToast("success", "Deletion cancelled", "Your recruiter account remains active.");
            }}
          >
            Cancel Deletion
          </button>
        </div>
      )}

      {/* Jump Anchor Pills */}
      <nav aria-label="Settings sections" className="d-flex gap-2 flex-wrap mb-4">
        {SECTION_LINKS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            className="wm-jump-pill"
            onClick={() => document.getElementById(sec.id)?.scrollIntoView({ behavior: "smooth" })}
          >
            <i className={`bi ${sec.icon}`} />
            {sec.label}
          </button>
        ))}
      </nav>

      {/* ══ S1 — PROFILE ══ */}
      <section id="r9-s1" aria-labelledby="r9-s1-h" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r9-s1-h" className="h6 fw-bold mb-0">S1 · Recruiter Profile</h2>
            <span className="text-secondary small">Names, preferred name, portrait, home county &amp; operating territories</span>
          </div>
          {profileDirty && <span className="wm-sec-pill wm-sec-pill--warn">Unsaved changes</span>}
        </div>

        <form onSubmit={handleSaveProfile} noValidate>
          <div className="wm-card-muted p-3 rounded-3 mb-4 d-flex flex-column flex-sm-row align-items-sm-center gap-3">
            <div className="wm-avatar-lg">
              {draft.photoDataUrl ? (
                <img src={draft.photoDataUrl} alt={draft.fullName} />
              ) : (
                memberInitials(fullName || "Recruiter")
              )}
            </div>
            <div className="flex-grow-1">
              <div className="fw-bold small">Profile Portrait</div>
              <p className="text-secondary small mb-2">
                Appears in the navy sidebar, recruiter badge, and digital referral posters. Stored locally in Phase 1.
              </p>
              <div className="d-flex gap-2 flex-wrap">
                <label className="wm-btn wm-btn-secondary wm-btn-sm mb-0">
                  <i className="bi bi-upload" />
                  Upload Photo
                  <input type="file" accept="image/*" className="d-none" onChange={handlePhotoUpload} />
                </label>
                {draft.photoDataUrl && (
                  <button
                    type="button"
                    className="wm-btn wm-btn-ghost wm-btn-sm"
                    onClick={() => {
                      onUpdateDraft({ photoDataUrl: "" });
                      pushToast("info", "Photo removed", "Reverted to monogram initials.");
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="row g-3 mb-4">
            <div className="col-12 col-md-4">
              <label className="wm-form-label" htmlFor="p-legal">Full Legal Name <span className="text-danger">*</span></label>
              <input id="p-legal" type="text" className={`wm-input ${profileErrors.fullName ? "is-invalid" : ""}`} value={fullName} onChange={(e) => { setFullName(e.target.value); setProfileDirty(true); }} />
              {profileErrors.fullName && <div className="wm-form-error">{profileErrors.fullName}</div>}
            </div>
            <div className="col-12 col-md-4">
              <label className="wm-form-label" htmlFor="p-pref">Preferred Name <span className="text-danger">*</span></label>
              <input id="p-pref" type="text" className={`wm-input ${profileErrors.preferredName ? "is-invalid" : ""}`} value={preferredName} onChange={(e) => { setPreferredName(e.target.value); setProfileDirty(true); }} />
              {profileErrors.preferredName && <div className="wm-form-error">{profileErrors.preferredName}</div>}
            </div>
            <div className="col-12 col-md-4">
              <label className="wm-form-label" htmlFor="p-nid">National ID (KYC Locked)</label>
              <input id="p-nid" type="text" className="wm-input wm-tabular" value={draft.nationalId || "34819204"} disabled />
              <div className="wm-form-hint">Contact Compliance (R-8) to rectify KYC ID.</div>
            </div>
            <div className="col-12 col-md-4">
              <label className="wm-form-label" htmlFor="p-email">Email Address <span className="text-danger">*</span></label>
              <input id="p-email" type="email" className={`wm-input ${profileErrors.email ? "is-invalid" : ""}`} value={email} onChange={(e) => { setEmail(e.target.value); setProfileDirty(true); }} />
              {profileErrors.email && <div className="wm-form-error">{profileErrors.email}</div>}
            </div>
            <div className="col-12 col-md-4">
              <PhoneInput id="p-wa" label="WhatsApp Field Line (+254)" required value={whatsappPhone} onChange={(v) => { setWhatsappPhone(v); setProfileDirty(true); }} error={profileErrors.whatsappPhone} />
            </div>
            <div className="col-12 col-md-4">
              <label className="wm-form-label" htmlFor="p-county">Home County <span className="text-danger">*</span></label>
              <select id="p-county" className={`wm-select ${profileErrors.homeCounty ? "is-invalid" : ""}`} value={homeCounty} onChange={(e) => { setHomeCounty(e.target.value); setProfileDirty(true); }}>
                {KENYA_COUNTIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <label className="wm-form-label mb-0">Operating Field Counties ({operatingCounties.length})</label>
              {profileErrors.operatingCounties && <span className="wm-form-error m-0">{profileErrors.operatingCounties}</span>}
            </div>
            <div className="d-flex flex-wrap gap-2">
              {KENYA_COUNTIES.map((c) => {
                const active = operatingCounties.includes(c);
                return (
                  <button key={c} type="button" className={`wm-county-chip ${active ? "is-selected" : ""}`} onClick={() => toggleCounty(c)}>
                    {active && <i className="bi bi-check2 me-1" />}
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-3">
            <label className="wm-form-label">Target Placement Regions</label>
            <div className="d-flex flex-wrap gap-2">
              {REGION_OPTIONS.map((r) => {
                const active = targetRegions.includes(r.id);
                const color = regionColorVar(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    className="wm-county-chip"
                    style={active ? { borderColor: color, color, background: "var(--surface-2)", fontWeight: 700 } : undefined}
                    onClick={() => toggleRegion(r.id)}
                  >
                    {active && <i className="bi bi-check2 me-1" />}
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-3">
            <label className="wm-form-label">Languages Spoken</label>
            <div className="d-flex flex-wrap gap-1">
              {LANGUAGE_OPTIONS.map((lang) => {
                const active = languagesSpoken.includes(lang);
                return (
                  <button key={lang} type="button" className={`wm-county-chip ${active ? "is-selected" : ""}`} onClick={() => toggleLang(lang)}>
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-3">
            <label className="wm-form-label" htmlFor="p-bio">Short Field Bio</label>
            <textarea id="p-bio" rows={2} className={`wm-textarea ${profileErrors.bio ? "is-invalid" : ""}`} value={bio} onChange={(e) => { setBio(e.target.value); setProfileDirty(true); }} />
            <div className="wm-form-hint wm-tabular">{bio.length}/320 characters</div>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button type="submit" className="wm-btn wm-btn-primary" disabled={savingProfile || !profileDirty}>
              {savingProfile && <span className="spinner-border spinner-border-sm" />}
              <i className="bi bi-check2-circle" />
              Save Profile
            </button>
          </div>
        </form>
      </section>

      {/* ══ S2 — SECURITY ══ */}
      <section id="r9-s2" aria-labelledby="r9-s2-h" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r9-s2-h" className="h6 fw-bold mb-0">S2 · Security &amp; Access</h2>
            <span className="text-secondary small">Password, 2FA, 4-digit Wallet PIN, login alerts &amp; active Kenyan sessions</span>
          </div>
          <span className={`wm-sec-pill ${securityScore >= 80 ? "wm-sec-pill--ok" : "wm-sec-pill--warn"}`}>
            Score {securityScore}/100
          </span>
        </div>

        <div className="row row-cols-1 row-cols-md-3 g-3 mb-4">
          <div className="col">
            <div className="wm-sec-tile">
              <div className="d-flex justify-content-between align-items-center">
                <span className="wm-sec-icon" style={{ background: "var(--brand-primary-soft)", color: "var(--brand-primary)" }}>
                  <i className="bi bi-key-fill" />
                </span>
                <span className="wm-sec-pill wm-sec-pill--ok">Strong</span>
              </div>
              <div className="fw-bold small">Account Password</div>
              <div className="text-secondary small flex-grow-1">
                Last changed {fmtDate(security.passwordUpdatedAt)} ({relativeTime(security.passwordUpdatedAt)}).
              </div>
              <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm align-self-start" onClick={() => openModal("change-password")}>
                Change Password
              </button>
            </div>
          </div>

          <div className="col">
            <div className="wm-sec-tile">
              <div className="d-flex justify-content-between align-items-center">
                <span className="wm-sec-icon" style={{ background: "var(--brand-success-soft)", color: "var(--brand-secondary)" }}>
                  <i className="bi bi-shield-check" />
                </span>
                <span className={`wm-sec-pill ${security.twoFactorEnabled ? "wm-sec-pill--ok" : "wm-sec-pill--danger"}`}>
                  {security.twoFactorEnabled ? `ON · ${security.twoFactorMethod.toUpperCase()}` : "Disabled"}
                </span>
              </div>
              <div className="fw-bold small">Two-Factor Auth (2FA)</div>
              <div className="text-secondary small flex-grow-1">
                Protects logins, withdrawals &amp; payment-detail change requests. {security.backupCodes.length} backup codes.
              </div>
              <div className="d-flex gap-2 flex-wrap">
                <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("two-factor")}>
                  Configure
                </button>
                <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openModal("backup-codes")}>
                  Backup Codes
                </button>
              </div>
            </div>
          </div>

          <div className="col">
            <div className="wm-sec-tile">
              <div className="d-flex justify-content-between align-items-center">
                <span className="wm-sec-icon" style={{ background: "var(--brand-navy)", color: "var(--brand-accent)" }}>
                  <i className="bi bi-grid-3x3-gap-fill" />
                </span>
                <span className={`wm-sec-pill ${draft.walletPinSet ? "wm-sec-pill--ok" : "wm-sec-pill--warn"}`}>
                  {draft.walletPinSet ? "Set ••••" : "Not set"}
                </span>
              </div>
              <div className="fw-bold small">4-Digit Wallet PIN</div>
              <div className="text-secondary small flex-grow-1">
                Required before releasing funds from R-4 Payment Wallet to your locked M-Pesa/bank line.
              </div>
              <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm align-self-start" onClick={() => openModal("wallet-pin")}>
                {draft.walletPinSet ? "Reset Wallet PIN" : "Set Wallet PIN"}
              </button>
            </div>
          </div>
        </div>

        {/* Login Alerts */}
        <div className="row g-3 mb-4 small">
          <div className="col-12 col-md-4">
            <div className="wm-session-row h-100">
              <label className="fw-medium mb-0" htmlFor="al-login">In-app login alerts</label>
              <div className="form-check form-switch m-0">
                <input
                  id="al-login"
                  type="checkbox"
                  className="form-check-input"
                  checked={security.loginAlertsEnabled}
                  onChange={async (e) => {
                    await recruiterService.updateSecurityAlertFlags({ loginAlertsEnabled: e.target.checked });
                    invalidate();
                    pushToast("info", "Security alert updated", `In-app login alerts ${e.target.checked ? "enabled" : "disabled"}.`);
                  }}
                />
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="wm-session-row h-100">
              <label className="fw-medium mb-0" htmlFor="al-dev">New-device SMS alert</label>
              <div className="form-check form-switch m-0">
                <input
                  id="al-dev"
                  type="checkbox"
                  className="form-check-input"
                  checked={security.newDeviceAlertSms}
                  onChange={async (e) => {
                    await recruiterService.updateSecurityAlertFlags({ newDeviceAlertSms: e.target.checked });
                    invalidate();
                    pushToast("info", "Security alert updated", `New-device SMS alerts ${e.target.checked ? "enabled" : "disabled"}.`);
                  }}
                />
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="wm-session-row h-100">
              <label className="fw-medium mb-0" htmlFor="al-pay">WhatsApp payout receipt</label>
              <div className="form-check form-switch m-0">
                <input
                  id="al-pay"
                  type="checkbox"
                  className="form-check-input"
                  checked={security.payoutAlertWhatsapp}
                  onChange={async (e) => {
                    await recruiterService.updateSecurityAlertFlags({ payoutAlertWhatsapp: e.target.checked });
                    invalidate();
                    pushToast("info", "Security alert updated", `WhatsApp payout alerts ${e.target.checked ? "enabled" : "disabled"}.`);
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Active Sessions Preview */}
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
          <div className="fw-bold small">Active Sessions ({activeSessions.length})</div>
          <div className="d-flex gap-2">
            <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openDrawer("sessions")}>
              Manage all &amp; login history ({loginAlerts.length}) →
            </button>
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("revoke-all")}>
              Sign out others
            </button>
          </div>
        </div>
        <div className="d-flex flex-column gap-2">
          {activeSessions.slice(0, 3).map((s) => (
            <div key={s.id} className={`wm-session-row small ${s.current ? "wm-session-row--current" : ""}`}>
              <div>
                <div className="fw-semibold d-flex align-items-center gap-2 flex-wrap">
                  <span>{s.device}</span>
                  {s.current && <span className="wm-sec-pill wm-sec-pill--ok">Current</span>}
                </div>
                <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
                  {s.location} · {s.browser} · {relativeTime(s.lastActiveAt)}
                </div>
              </div>
              {!s.current && (
                <button
                  type="button"
                  className="wm-btn wm-btn-ghost wm-btn-sm"
                  onClick={async () => {
                    await recruiterService.revokeSessionSimulated(s.id);
                    invalidate();
                    pushToast("warning", "Session revoked", s.device);
                  }}
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ══ S3 — PAYMENT DETAILS (LOCKED) ══ */}
      <section id="r9-s3" aria-labelledby="r9-s3-h" className="wm-locked-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-start justify-content-between flex-wrap gap-3 mb-3">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
              <span className="wm-lock-badge"><i className="bi bi-lock-fill" />Locked Since R-1</span>
              <h2 id="r9-s3-h" className="h6 fw-bold mb-0">S3 · Payment Details</h2>
            </div>
            <span className="text-secondary small">
              Changes route strictly through the Admin-gated wizard (reason + 6-digit SMS OTP + approval — shared with R-8 S7).
            </span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn-navy wm-btn-sm" onClick={() => openModal("change-request")}>
              <i className="bi bi-arrow-left-right" />
              Request change →
            </button>
            <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openDrawer("change-requests")}>
              Queue ({changeRequests.length})
            </button>
          </div>
        </div>

        <div className="row g-2 mb-3">
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">M-Pesa B2C Line <i className="bi bi-lock-fill" /></div>
              <div className="wm-locked-field__val wm-tabular">{maskPhone(draft.mpesaPhone || "+254712849201")}</div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">Settlement Bank <i className="bi bi-lock-fill" /></div>
              <div className="wm-locked-field__val wm-tabular">{bank.name} · {maskAccount(draft.bankAccountNumber || "128492044821")}</div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">Account Holder <i className="bi bi-lock-fill" /></div>
              <div className="wm-locked-field__val">{draft.bankAccountName || draft.fullName}</div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <div className="wm-locked-field">
              <div className="wm-locked-field__label">Payout Form <i className="bi bi-lock-fill" /></div>
              <div className="wm-locked-field__val">{draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Batch"}</div>
            </div>
          </div>
        </div>

        <div className="wm-lock-notice d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span><i className="bi bi-shield-check me-1" />Old payment details stay active until Admin approves.</span>
          <button type="button" className="btn btn-link btn-sm p-0 fw-bold text-decoration-none" style={{ color: "inherit" }} onClick={() => onNavigate("/recruiter/wallet")}>
            Open R-4 Wallet →
          </button>
        </div>
      </section>

      {/* ══ S4 — COMMISSION MODEL ══ */}
      <section id="r9-s4" aria-labelledby="r9-s4-h" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r9-s4-h" className="h6 fw-bold mb-0">S4 · Commission Model</h2>
            <span className="text-secondary small">Current election is locked per cycle; switching requires Admin approval + OTP</span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("model-compare")}>
              <i className="bi bi-calculator" />
              Compare Models
            </button>
            <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={() => openModal("model-change")}>
              <i className="bi bi-arrow-repeat" />
              Request model change →
            </button>
          </div>
        </div>

        <div className="row g-3 mb-3">
          <div className="col-12 col-md-6">
            <div className={`wm-model-box ${draft.commissionModel === "per-head" ? "wm-model-box--active" : ""}`}>
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="fw-bold">Per-Head Placement</span>
                {draft.commissionModel === "per-head" && <span className="wm-sec-pill wm-sec-pill--info">Current</span>}
              </div>
              <div className="wm-font-display fw-bold fs-4 wm-tabular text-primary">{kes(500)} / solid</div>
              <div className="text-secondary small mt-1">Credited once when a recruit officially acquires a verified job.</div>
            </div>
          </div>
          <div className="col-12 col-md-6">
            <div className={`wm-model-box ${draft.commissionModel === "recurring" ? "wm-model-box--active" : ""}`}>
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="fw-bold">Monthly Recurring (Abroad)</span>
                {draft.commissionModel === "recurring" && <span className="wm-sec-pill wm-sec-pill--info">Current</span>}
              </div>
              <div className="wm-font-display fw-bold fs-4 wm-tabular">{kes(350)} / mo</div>
              <div className="text-secondary small mt-1">Recurring monthly for every active abroad-placed client.</div>
            </div>
          </div>
        </div>

        <CommissionBreakdown
          selectedModel={draft.commissionModel}
          solidCount={solidCount}
          abroadActiveCount={abroadActiveCount}
          referralActiveClients={15}
        />

        {modelRequests.length > 0 && (
          <div className="mt-3 wm-card-muted p-3 rounded-3 small d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span>
              <strong>Pending request:</strong> <code>{modelRequests[0].id}</code> ({modelRequests[0].fromModel} → {modelRequests[0].toModel} · {modelRequests[0].effectiveCycle})
            </span>
            <SimulatedBadge label="Admin Queue" />
          </div>
        )}
      </section>

      {/* ══ S5 — COMMUNICATION CHANNELS + NOTIFICATIONS PREFS ══ */}
      <section id="r9-s5" aria-labelledby="r9-s5-h" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r9-s5-h" className="h6 fw-bold mb-0">S5 · Communication Channels &amp; Notifications</h2>
            <span className="text-secondary small">Synced live with R-7 Communications · SOS incidents remain locked ON</span>
          </div>
          <div className="d-flex gap-2 flex-wrap align-items-center">
            {prefsDirty && <span className="wm-sec-pill wm-sec-pill--warn">Unsaved</span>}
            <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => onNavigate("/recruiter/communications")}>
              Full R-7 Prefs →
            </button>
            <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" disabled={savingPrefs || !prefsDirty} onClick={handleSaveCommsPrefs}>
              {savingPrefs && <span className="spinner-border spinner-border-sm" />}
              Save Prefs
            </button>
          </div>
        </div>

        <div className="table-responsive mb-3">
          <table className="wm-pref-table" aria-label="Notification preferences matrix">
            <thead>
              <tr>
                <th>Event</th>
                <th>In-app</th>
                <th>WhatsApp</th>
                <th>SMS</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              {COMM_EVENT_DEFS.map((ev) => (
                <tr key={ev.key}>
                  <td>
                    <div className="fw-semibold small d-flex align-items-center gap-1">
                      {ev.locked && <i className="bi bi-lock-fill text-danger" />}
                      {ev.label}
                    </div>
                  </td>
                  {(["inapp", "whatsapp", "sms", "email"] as (keyof CommEventPref)[]).map((ch) => (
                    <td key={ch}>
                      <div className="form-check form-switch d-inline-block m-0">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          role="switch"
                          aria-label={`${ev.label} via ${ch}`}
                          checked={commsPrefs.matrix[ev.key]?.[ch] ?? false}
                          disabled={ev.locked}
                          onChange={() => toggleCommsCell(ev.key, ch)}
                        />
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="row g-2 small align-items-center">
          <div className="col-12 col-sm-4">
            <div className="form-check form-switch">
              <input id="r9-qh" type="checkbox" className="form-check-input" checked={commsPrefs.quietHoursEnabled} onChange={(e) => { setCommsPrefs((p) => ({ ...p, quietHoursEnabled: e.target.checked })); setPrefsDirty(true); }} />
              <label className="form-check-label fw-medium" htmlFor="r9-qh">Quiet hours ({commsPrefs.quietStart}–{commsPrefs.quietEnd} EAT)</label>
            </div>
          </div>
          <div className="col-6 col-sm-4">
            <label className="text-secondary me-2" htmlFor="r9-dch">Default channel:</label>
            <select id="r9-dch" className="wm-select py-1 px-2 d-inline-block" style={{ width: "auto" }} value={commsPrefs.defaultChannel} onChange={(e) => { setCommsPrefs((p) => ({ ...p, defaultChannel: e.target.value as CommChannelPrefs["defaultChannel"] })); setPrefsDirty(true); }}>
              <option value="whatsapp">WhatsApp</option>
              <option value="sms">SMS</option>
              <option value="inapp">In-app</option>
            </select>
          </div>
          <div className="col-6 col-sm-4">
            <label className="text-secondary me-2" htmlFor="r9-cap">SMS cap/day:</label>
            <input id="r9-cap" type="number" min={1} max={200} className="wm-input py-1 px-2 d-inline-block wm-tabular" style={{ width: 80 }} value={commsPrefs.smsDailyCap} onChange={(e) => { setCommsPrefs((p) => ({ ...p, smsDailyCap: Number(e.target.value) })); setPrefsDirty(true); }} />
          </div>
        </div>
      </section>

      {/* ══ S6 — APPEARANCE (Light / Dark / Density / Text Scale) ══ */}
      <section id="r9-s6" aria-labelledby="r9-s6-h" className="wm-card p-3 p-md-4 mb-4">
        <div className="mb-3">
          <h2 id="r9-s6-h" className="h6 fw-bold mb-0">S6 · Appearance &amp; Accessibility</h2>
          <span className="text-secondary small">Changes apply instantaneously across all 9 recruiter pages (synced with topbar)</span>
        </div>

        <div className="row g-3 mb-3">
          <div className="col-12 col-sm-6">
            <button type="button" className={`wm-theme-tile ${appearance.theme === "light" ? "is-selected" : ""}`} onClick={() => handleAppearance({ theme: "light" })}>
              <div className="wm-theme-preview">
                <div className="wm-theme-preview__rail" />
                <div className="wm-theme-preview__body--light">
                  <div className="wm-theme-bar" />
                  <div className="wm-theme-bar wm-theme-bar--gold" />
                </div>
              </div>
              <div className="fw-bold small">Light Mode (Default)</div>
              <div className="text-secondary" style={{ fontSize: "0.74rem" }}>Soft slate canvas, high readability outdoors.</div>
            </button>
          </div>
          <div className="col-12 col-sm-6">
            <button type="button" className={`wm-theme-tile ${appearance.theme === "dark" ? "is-selected" : ""}`} onClick={() => handleAppearance({ theme: "dark" })}>
              <div className="wm-theme-preview">
                <div className="wm-theme-preview__rail" />
                <div className="wm-theme-preview__body--dark">
                  <div className="wm-theme-bar" />
                  <div className="wm-theme-bar wm-theme-bar--gold" />
                </div>
              </div>
              <div className="fw-bold small">Dark Mode</div>
              <div className="text-secondary" style={{ fontSize: "0.74rem" }}>Deep navy surfaces for evening field reviews.</div>
            </button>
          </div>
        </div>

        <div className="row g-3 small">
          <div className="col-12 col-md-4">
            <div className="wm-form-label">Interface Density</div>
            <div className="btn-group btn-group-sm w-100" role="group">
              <button type="button" className={`btn ${appearance.density === "comfortable" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => handleAppearance({ density: "comfortable" })}>Comfortable</button>
              <button type="button" className={`btn ${appearance.density === "compact" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => handleAppearance({ density: "compact" })}>Compact</button>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="wm-form-label">Text Size</div>
            <div className="btn-group btn-group-sm w-100" role="group">
              <button type="button" className={`btn ${appearance.textScale === "normal" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => handleAppearance({ textScale: "normal" })}>Standard (15px)</button>
              <button type="button" className={`btn ${appearance.textScale === "large" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => handleAppearance({ textScale: "large" })}>Large (16.5px)</button>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="wm-form-label">Reduced Motion</div>
            <div className="wm-card-muted px-3 py-2 rounded-3 text-secondary">
              OS preference: <strong>{osReducedMotion ? "Reduced (Active)" : "Standard"}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* ══ S7 — DATA & PRIVACY ══ */}
      <section id="r9-s7" aria-labelledby="r9-s7-h" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r9-s7-h" className="h6 fw-bold mb-0">S7 · Data &amp; Privacy (DPA 2019 Kenya)</h2>
            <span className="text-secondary small">Export your archive, inspect signed consents &amp; manage erasure rights</span>
          </div>
          <div className="d-flex gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("dpa")}>
              <i className="bi bi-file-earmark-text" />
              DPA Policy &amp; Rights
            </button>
            <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={() => openModal("export-data")}>
              <i className="bi bi-download" />
              Export My Data (SIM)
            </button>
          </div>
        </div>

        {/* Consent Accordion */}
        <div className="mb-3">
          {consents.map((c) => {
            const isOpen = openConsentId === c.id;
            return (
              <div key={c.id} className="wm-acc-item">
                <button type="button" className="wm-acc-trigger" aria-expanded={isOpen} onClick={() => setOpenConsentId(isOpen ? "" : c.id)}>
                  <span className="d-flex align-items-center gap-2 min-w-0">
                    <i className={`bi ${c.granted ? "bi-check-circle-fill text-success" : "bi-circle text-secondary"} flex-shrink-0`} />
                    <span className="text-truncate">{c.title}</span>
                    <span className="badge text-bg-light d-none d-sm-inline" style={{ fontSize: "0.64rem" }}>{c.version}</span>
                    {c.required && <span className="wm-sec-pill wm-sec-pill--info d-none d-md-inline-flex">Required</span>}
                  </span>
                  <i className={`bi ${isOpen ? "bi-chevron-up" : "bi-chevron-down"} text-secondary flex-shrink-0`} />
                </button>
                {isOpen && (
                  <div className="px-3 pb-3 pt-2 border-top small">
                    <p className="text-secondary mb-2">{c.summary}</p>
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                      <span className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
                        Updated {fmtDate(c.updatedAt, true)} · <code>{c.hash}</code>
                      </span>
                      {!c.required && (
                        <div className="form-check form-switch m-0">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={c.granted}
                            onChange={async () => {
                              await recruiterService.toggleOptionalConsentSimulated(c.id);
                              invalidate();
                              pushToast("info", "Consent updated", `${c.title} toggled.`);
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-center flex-wrap gap-2 small">
          <span>
            <i className="bi bi-trash3 text-danger me-1" />
            <strong>Right to Erasure:</strong> Request permanent closure with a 14-day grace period (multi-step OTP wizard).
          </span>
          <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" style={{ color: "var(--brand-danger)" }} onClick={() => openDelete(1)}>
            Delete Account Wizard →
          </button>
        </div>
      </section>

      {/* ══ S8 — DANGER ZONE + AUDIT ══ */}
      <section id="r9-s8" aria-labelledby="r9-s8-h" className="row g-3">
        <div className="col-12 col-xl-5">
          <div className="wm-danger-card p-3 p-md-4 h-100 d-flex flex-column gap-3">
            <div>
              <h2 id="r9-s8-h" className="h6 fw-bold text-danger mb-0">
                <i className="bi bi-exclamation-octagon-fill me-1" />
                S8 · Danger Zone
              </h2>
              <span className="text-secondary small">High-impact actions require a reason, OTP, and/or Admin review</span>
            </div>

            <div className="wm-danger-row small">
              <div>
                <div className="fw-bold">Sign out of all other devices</div>
                <div className="text-secondary" style={{ fontSize: "0.73rem" }}>Revokes {Math.max(0, activeSessions.length - 1)} active remote session(s).</div>
              </div>
              <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("revoke-all")}>
                Sign Out Others
              </button>
            </div>

            <div className="wm-danger-row small">
              <div>
                <div className="fw-bold">{security.accountFrozen ? "Withdraw freeze request" : "Freeze account request"}</div>
                <div className="text-secondary" style={{ fontSize: "0.73rem" }}>
                  {security.accountFrozen ? `Active hold ${security.freezeRef}` : "Pauses payouts & logins safely (SIMULATED)."}
                </div>
              </div>
              <button type="button" className={`wm-btn wm-btn-sm ${security.accountFrozen ? "wm-btn-success" : "wm-btn-danger"}`} onClick={() => openModal("freeze-account")}>
                {security.accountFrozen ? "Unfreeze" : "Freeze"}
              </button>
            </div>

            <div className="wm-danger-row small">
              <div>
                <div className="fw-bold text-danger">Close &amp; delete account</div>
                <div className="text-secondary" style={{ fontSize: "0.73rem" }}>4-step OTP wizard · 14-day cooling-off grace period.</div>
              </div>
              <button type="button" className="wm-btn wm-btn-danger wm-btn-sm" onClick={() => openDelete(1)}>
                Delete Account
              </button>
            </div>

            <button
              type="button"
              className="btn btn-link btn-sm text-secondary text-decoration-none align-self-start p-0 mt-auto"
              onClick={() => {
                recruiterService.resetSettingsDemo();
                setProfileDirty(false);
                invalidate();
                pushToast("info", "Settings demo reset", "Restored seeded profile extras, sessions, appearance & consents.");
              }}
            >
              Reset settings demo data
            </button>
          </div>
        </div>

        <div className="col-12 col-xl-7">
          <div className="wm-card p-3 p-md-4 h-100">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
              <div>
                <h3 className="h6 fw-bold mb-0">Recent Account &amp; Settings Audit</h3>
                <span className="text-secondary small wm-tabular">{auditEntries.length} EAT-timestamped events · HMAC (SIM)</span>
              </div>
              <div className="d-flex gap-2">
                <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openDrawer("audit")}>
                  Full Audit ({auditEntries.length})
                </button>
                <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => onNavigate("/recruiter/logs")}>
                  R-6 Logs →
                </button>
              </div>
            </div>

            <div>
              {auditEntries.slice(0, 6).map((a) => (
                <div key={a.id} className="wm-audit-row small">
                  <div className="min-w-0">
                    <div className="fw-semibold">{a.action}</div>
                    <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                      {a.actor}{a.reason ? ` · “${a.reason}”` : ""}
                    </div>
                  </div>
                  <div className="text-end flex-shrink-0">
                    <span className="badge rounded-pill text-bg-light text-uppercase" style={{ fontSize: "0.62rem" }}>{a.category}</span>
                    <div className="text-secondary wm-tabular" style={{ fontSize: "0.68rem" }}>{relativeTime(a.at)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ Deep-Linkable Overlays ══ */}
      <DeleteAccountWizardModal
        open={deleteOpen}
        onClose={closeDelete}
        stepParam={urlParams.step}
        onStepChange={(s) => setUrlParams({ step: String(s) }, true)}
        draft={draft}
        availableBalanceKes={walletQuery.data?.availableBalanceKes ?? 4950}
        pendingPayoutsKes={walletQuery.data?.pendingPayoutsKes ?? 1000}
        activeRecruitsCount={activeLeads.length}
        onOpenExport={() => openModal("export-data")}
        onNavigate={onNavigate}
        onSubmitted={() => invalidate()}
      />

      <SettingsDrawers
        activeDrawer={activeDrawer}
        onClose={closeDrawer}
        sessions={sessions}
        loginAlerts={loginAlerts}
        changeRequests={changeRequests}
        modelRequests={modelRequests}
        consents={consents}
        auditEntries={auditEntries}
        draft={draft}
        onChanged={invalidate}
        onOpenModal={(m) => openModal(m)}
      />

      <SettingsModals
        activeModal={activeModal}
        draft={draft}
        security={security}
        onClose={closeModal}
        onUpdateDraft={onUpdateDraft}
        onAddChangeRequest={onAddChangeRequest}
        onChanged={invalidate}
      />
    </div>
  );
}
