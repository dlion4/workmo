// src/services/settingsStore.ts — LocalStorage persistence for R-9 Account & Settings
import {
  DEFAULT_APPEARANCE,
  DEFAULT_PROFILE_EXTRAS,
  DEFAULT_SECURITY_STATE,
  MOCK_CONSENTS,
  MOCK_LOGIN_ALERTS,
  MOCK_SESSIONS,
  MOCK_SETTINGS_AUDIT,
} from "../data/mockSettings";
import { generateSimulatedHash } from "../data/format";
import type {
  AppearancePrefs,
  CommissionModelChangeRequest,
  ConsentRecord,
  LoginAlertEvent,
  ProfileExtras,
  RecruiterSession,
  SecurityState,
  SettingsAuditEntry,
} from "../types/workmo";

const PROFILE_KEY = "workmo_r9_profile_extras_v1";
const SECURITY_KEY = "workmo_r9_security_v1";
const SESSIONS_KEY = "workmo_r9_sessions_v1";
const ALERTS_KEY = "workmo_r9_login_alerts_v1";
const CONSENTS_KEY = "workmo_r9_consents_v1";
const APPEARANCE_KEY = "workmo_r9_appearance_v1";
const MODEL_REQ_KEY = "workmo_r9_model_requests_v1";
const AUDIT_KEY = "workmo_r9_settings_audit_v1";

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export function loadProfileExtras(): ProfileExtras {
  return { ...DEFAULT_PROFILE_EXTRAS, ...(read<Partial<ProfileExtras>>(PROFILE_KEY) ?? {}) };
}
export const saveProfileExtras = (val: ProfileExtras) => write(PROFILE_KEY, val);

export function loadSecurityState(): SecurityState {
  return { ...DEFAULT_SECURITY_STATE, ...(read<Partial<SecurityState>>(SECURITY_KEY) ?? {}) };
}
export const saveSecurityState = (val: SecurityState) => write(SECURITY_KEY, val);

export function loadSessions(): RecruiterSession[] {
  const stored = read<RecruiterSession[]>(SESSIONS_KEY);
  return Array.isArray(stored) && stored.length > 0 ? stored : MOCK_SESSIONS.map((s) => ({ ...s }));
}
export const saveSessions = (list: RecruiterSession[]) => write(SESSIONS_KEY, list);

export function loadLoginAlerts(): LoginAlertEvent[] {
  const stored = read<LoginAlertEvent[]>(ALERTS_KEY);
  return Array.isArray(stored) && stored.length > 0 ? stored : MOCK_LOGIN_ALERTS.map((a) => ({ ...a }));
}

export function loadConsents(): ConsentRecord[] {
  const stored = read<ConsentRecord[]>(CONSENTS_KEY);
  return Array.isArray(stored) && stored.length > 0 ? stored : MOCK_CONSENTS.map((c) => ({ ...c }));
}
export const saveConsents = (list: ConsentRecord[]) => write(CONSENTS_KEY, list);

export function loadAppearance(): AppearancePrefs {
  const stored = read<Partial<AppearancePrefs>>(APPEARANCE_KEY);
  return { ...DEFAULT_APPEARANCE, ...(stored ?? {}) };
}

export function applyAppearanceToDom(prefs: AppearancePrefs): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-bs-theme", prefs.theme);
  document.documentElement.setAttribute("data-wm-density", prefs.density);
  document.documentElement.setAttribute("data-wm-text", prefs.textScale);
}

export function saveAppearance(prefs: AppearancePrefs): AppearancePrefs {
  write(APPEARANCE_KEY, prefs);
  applyAppearanceToDom(prefs);
  window.dispatchEvent(new CustomEvent("wm-appearance-change", { detail: prefs }));
  return prefs;
}

export function loadModelChangeRequests(): CommissionModelChangeRequest[] {
  return read<CommissionModelChangeRequest[]>(MODEL_REQ_KEY) ?? [];
}
export const saveModelChangeRequests = (list: CommissionModelChangeRequest[]) => write(MODEL_REQ_KEY, list);

export function loadSettingsAudit(): SettingsAuditEntry[] {
  const stored = read<SettingsAuditEntry[]>(AUDIT_KEY);
  return Array.isArray(stored) && stored.length > 0 ? stored : MOCK_SETTINGS_AUDIT.map((a) => ({ ...a }));
}

export function pushSettingsAudit(entry: Omit<SettingsAuditEntry, "id" | "at" | "hmac">): SettingsAuditEntry {
  const at = new Date().toISOString();
  const full: SettingsAuditEntry = {
    ...entry,
    id: `SETA-${Math.floor(6100 + Math.random() * 3899)}`,
    at,
    hmac: generateSimulatedHash(`${entry.action}-${at}`),
  };
  write(AUDIT_KEY, [full, ...loadSettingsAudit()].slice(0, 80));
  return full;
}

export function resetSettingsStore(): void {
  try {
    [PROFILE_KEY, SECURITY_KEY, SESSIONS_KEY, ALERTS_KEY, CONSENTS_KEY, APPEARANCE_KEY, MODEL_REQ_KEY, AUDIT_KEY].forEach(
      (k) => window.localStorage.removeItem(k)
    );
    applyAppearanceToDom(DEFAULT_APPEARANCE);
    window.dispatchEvent(new CustomEvent("wm-appearance-change", { detail: DEFAULT_APPEARANCE }));
  } catch {
    // ignore
  }
}
