// src/services/commsStore.ts — LocalStorage persistence for R-7 Communications
import {
  MOCK_BROADCASTS,
  MOCK_CHANNEL_PREFS,
  MOCK_TEMPLATES,
  MOCK_THREADS,
} from "../data/mockComms";
import type { CommBroadcast, CommChannelPrefs, CommTemplate, CommThread } from "../types/workmo";

const THREADS_KEY = "workmo_r7_threads_v1";
const BROADCASTS_KEY = "workmo_r7_broadcasts_v1";
const TEMPLATES_KEY = "workmo_r7_templates_v1";
const PREFS_KEY = "workmo_r7_prefs_v1";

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

export function loadThreads(): CommThread[] {
  const stored = read<CommThread[]>(THREADS_KEY);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  return MOCK_THREADS.map((t) => ({ ...t, messages: t.messages.map((m) => ({ ...m })) }));
}
export const saveThreads = (list: CommThread[]) => write(THREADS_KEY, list);

export function loadBroadcasts(): CommBroadcast[] {
  const stored = read<CommBroadcast[]>(BROADCASTS_KEY);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  return MOCK_BROADCASTS.map((b) => ({ ...b }));
}
export const saveBroadcasts = (list: CommBroadcast[]) => write(BROADCASTS_KEY, list);

export function loadTemplates(): CommTemplate[] {
  const stored = read<CommTemplate[]>(TEMPLATES_KEY);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  return MOCK_TEMPLATES.map((t) => ({ ...t }));
}
export const saveTemplates = (list: CommTemplate[]) => write(TEMPLATES_KEY, list);

export function loadChannelPrefs(): CommChannelPrefs {
  const stored = read<CommChannelPrefs>(PREFS_KEY);
  if (stored && stored.matrix) return { ...MOCK_CHANNEL_PREFS, ...stored };
  return JSON.parse(JSON.stringify(MOCK_CHANNEL_PREFS)) as CommChannelPrefs;
}
export const saveChannelPrefs = (prefs: CommChannelPrefs) => write(PREFS_KEY, prefs);

export function resetCommsStore(): void {
  try {
    [THREADS_KEY, BROADCASTS_KEY, TEMPLATES_KEY, PREFS_KEY].forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
