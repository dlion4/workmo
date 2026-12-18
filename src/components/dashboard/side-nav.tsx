"use client";

/* Navy command sidebar — the 15 Jobs & Services pages, active one highlighted. */

import Link from "@/components/ui/wm-link";
import { NAV, type NavId } from "@/components/dashboard/nav";
import { DemoNavigator } from "@/components/auth/demo-nav";

interface SideNavProps {
  active: NavId;
  onNavigate: () => void;
}

export function SideNav({ active, onNavigate }: SideNavProps) {
  return (
    <nav className="wm-side__nav" aria-label="Jobs & Services navigation">
      <ol className="wm-side__list">
        {NAV.map((item, i) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className={`wm-side__link${item.tone === "sos" ? " wm-side__link--sos" : ""}`}
              aria-current={item.id === active ? "page" : undefined}
              onClick={onNavigate}
            >
              <span className="wm-side__num wm-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <i className={`bi ${item.icon}`} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="wm-side__foot">
        <DemoNavigator compact />
      </div>
    </nav>
  );
}
