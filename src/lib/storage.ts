/* Client-side persistence for auth (Phase 1): this browser only — nothing is sent.
   Call these from effects or handlers only (never during server render). */

import type { Role } from "@/data/members";
import type { DashboardId } from "@/data/onboarding";

export interface Session {
  memberId: string;
  name: string;
  phone: string;
  role: Role;
  twoFactor: boolean;
}

export interface AppContext {
  defaultDashboard: DashboardId;
  quickTour: boolean;
}

export interface OnboardDraft {
  step: number;
  values: Record<string, unknown>;
  savedAt: string;
}

const KEY = { session: "wm.session.v1", context: "wm.context.v1", draft: "wm.onboard.draft.v1" } as const;

function store(kind: "local" | "session"): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function read<T>(key: string, kind: "local" | "session" = "local"): T | null {
  const s = store(kind);
  if (!s) return null;
  try {
    const raw = s.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown, kind: "local" | "session" = "local") {
  const s = store(kind);
  if (!s) return;
  try {
    s.setItem(key, JSON.stringify(value));
  } catch {
    /* quota or private mode — the flow still works without persistence */
  }
}

function remove(key: string) {
  for (const k of ["local", "session"] as const) {
    try {
      store(k)?.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}

export const readSession = () => read<Session>(KEY.session, "local") ?? read<Session>(KEY.session, "session");
export function writeSession(s: Session, remember: boolean) {
  remove(KEY.session);
  write(KEY.session, s, remember ? "local" : "session");
}
export const readContext = () => read<AppContext>(KEY.context);
export const writeContext = (c: AppContext) => write(KEY.context, c);
export const readDraft = () => read<OnboardDraft>(KEY.draft);
export const writeDraft = (d: OnboardDraft) => write(KEY.draft, d);
export const clearDraft = () => remove(KEY.draft);

export function clearSession() {
  remove(KEY.session);
}

const DISMISSED_KEY = "wm.alerts.dismissed.v1";
const SAVED_FILTERS_KEY = "wm.savedFilters.v1";
const APPLIED_KEY = "wm.applied.v1";
const JOBBAG_KEY = "wm.jobbag.v1";
export const readDismissed = () => read<string[]>(DISMISSED_KEY) ?? [];
export const writeDismissed = (ids: string[]) => write(DISMISSED_KEY, ids);

export const readSavedFilters = <T>() => read<T[]>(SAVED_FILTERS_KEY) ?? null;
export const writeSavedFilters = <T>(v: T[]) => write(SAVED_FILTERS_KEY, v);
export const readJobBag = () => read<string[]>(JOBBAG_KEY);
export const writeJobBag = (ids: string[]) => write(JOBBAG_KEY, ids);
export const readApplied = () => read<string[]>(APPLIED_KEY);
export const writeApplied = (ids: string[]) => write(APPLIED_KEY, ids);
