"use client";

/* Navy command sidebar — the 15 Jobs & Services pages, active one highlighted.
   Collapsible (icon-only) + sidebar-only theme + alert counter via the shared
   sidebar kit; state is owned by JobsShell and passed down. */

import Link from "@/components/ui/wm-link";
import { NAV, NAV_GROUPS, type NavId } from "@/components/dashboard/nav";
import { DemoNavigator } from "@/components/auth/demo-nav";
import { SidebarControls, type SidebarTheme } from "@/components/sidebar/sidebar-kit";
import { useCommandCenter, useDismissedAlerts } from "@/services/hooks";

interface SideNavProps {
  active: NavId;
  onNavigate: () => void;
  memberId: string | null;
  theme: SidebarTheme;
  collapsed: boolean;
  onTheme: (t: SidebarTheme) => void;
  onToggle: () => void;
}

export function SideNav({ active, onNavigate, memberId, theme, collapsed, onTheme, onToggle }: SideNavProps) {
  const cc = useCommandCenter(memberId);
  const dismissed = useDismissedAlerts();
  const alerts = (cc.data?.alerts ?? []).filter((a) => !(dismissed.data ?? []).includes(a.id)).length;

  return (
    <nav className="wm-side__nav" aria-label="Jobs & Services navigation">
      {NAV_GROUPS.map((group) => (
        <div className="wm-nav-group" key={group.label}>
          <span className="wm-nav-grouplabel" title={group.desc} tabIndex={0}>
            {group.label}
          </span>
          <ol className="wm-side__list">
            {NAV.filter((item) => group.ids.includes(item.id)).map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className={`wm-side__link${item.tone === "sos" ? " wm-side__link--sos" : ""}`}
                  aria-current={item.id === active ? "page" : undefined}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                >
                  <i className={`bi ${item.icon}`} aria-hidden="true" />
                  <span className="wm-sb-text">{item.label}</span>
                  {item.id === "command" && alerts > 0 && (
                    <span className="wm-sb-count">{alerts > 99 ? "99+" : alerts}</span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <SidebarControls theme={theme} collapsed={collapsed} onTheme={onTheme} onToggle={onToggle} />
      <div className="wm-side__foot">
        <DemoNavigator compact />
      </div>
    </nav>
  );
}
