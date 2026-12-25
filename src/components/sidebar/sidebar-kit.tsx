"use client";

/* Shared sidebar enhancement kit — used by all four WORKMO dashboards
   (Jobs & Services, Financial, Recruiter, Admin). Provides:
   - sidebar-only theme presets (dark / medium-dark / bright / clear)
   - collapse-to-icons state, both persisted in localStorage
   Presentation only: each shell renders <SidebarControls /> where it fits
   and applies `is-collapsed` + `data-sb-theme` to its own <aside>. */

import { useCallback, useSyncExternalStore } from "react";

export type SidebarTheme = "dark" | "mid" | "bright" | "clear";

const THEME_KEY = "wm-sb-theme";
const COLLAPSE_KEY = "wm-sb-collapsed";
const PREF_EVENT = "wm-sidebar-pref";

const THEMES: SidebarTheme[] = ["dark", "mid", "bright", "clear"];

function readKey(key: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeKey(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private mode — state stays in memory */
  }
}

function readTheme(): SidebarTheme {
  const stored = readKey(THEME_KEY, "dark");
  return THEMES.includes(stored as SidebarTheme) ? (stored as SidebarTheme) : "dark";
}

function readCollapsed(): boolean {
  return readKey(COLLAPSE_KEY, "0") === "1";
}

function subscribe(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener("storage", handler);
  window.addEventListener(PREF_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(PREF_EVENT, handler);
  };
}

/** Shared collapse + theme state, stored in localStorage (SSR-safe). */
export function useSidebarState() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "dark" as SidebarTheme);
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);

  const setTheme = useCallback((next: SidebarTheme) => {
    writeKey(THEME_KEY, next);
    window.dispatchEvent(new Event(PREF_EVENT));
  }, []);

  const toggleCollapsed = useCallback(() => {
    writeKey(COLLAPSE_KEY, readCollapsed() ? "0" : "1");
    window.dispatchEvent(new Event(PREF_EVENT));
  }, []);

  return { theme, collapsed, setTheme, toggleCollapsed };
}

const SWATCHES: Array<{ id: SidebarTheme; label: string; swatch: string }> = [
  { id: "dark", label: "Dark sidebar", swatch: "#0a2540" },
  { id: "mid", label: "Medium-dark sidebar", swatch: "#334155" },
  { id: "bright", label: "Bright sidebar", swatch: "#f1f5f9" },
  {
    id: "clear",
    label: "Clear (glass) sidebar",
    swatch: "linear-gradient(135deg, rgba(255,255,255,0.6), rgba(148,163,184,0.4))",
  },
];

export function SidebarControls({
  theme,
  collapsed,
  onTheme,
  onToggle,
}: {
  theme: SidebarTheme;
  collapsed: boolean;
  onTheme: (t: SidebarTheme) => void;
  onToggle: () => void;
}) {
  return (
    <div
      className={`wm-sb-ctl${collapsed ? " is-collapsed" : ""}`}
      role="group"
      aria-label="Sidebar appearance"
    >
      <div className="wm-sb-ctl-row" role="group" aria-label="Sidebar theme">
        {SWATCHES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`wm-sb-swatch${theme === s.id ? " is-active" : ""}`}
            style={{ background: s.swatch }}
            aria-label={s.label}
            title={s.label}
            aria-pressed={theme === s.id}
            onClick={() => onTheme(s.id)}
          />
        ))}
      </div>
      <button
        type="button"
        className="wm-sb-toggle"
        onClick={onToggle}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-expanded={!collapsed}
      >
        <i
          className={`bi ${collapsed ? "bi-chevron-bar-right" : "bi-chevron-bar-left"}`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}
