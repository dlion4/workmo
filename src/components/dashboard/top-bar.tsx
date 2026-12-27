"use client";

/* Dashboard top bar (workmoMO.md §6): menu · logo · dashboard switcher (only the
   dashboards this role may enter — hidden, not disabled) · alerts bell with
   unread count · SOS (always visible) · profile menu with sign-out. */

import { useRouter } from "@/compat/navigation";
import { useState, type MouseEvent } from "react";
import Link from "@/components/ui/wm-link";
import type { Role } from "@/data/members";
import { DASHBOARDS, dashboardsFor, type DashboardId } from "@/data/onboarding";
import { useToast } from "@/components/providers";
import { useCommandCenter, useDismissedAlerts, useSosLine } from "@/services/hooks";
import { MasterDrawer, useMasterPromptCount } from "@/components/header/master-drawer";
import { clearSession } from "@/lib/storage";

/** close the <details> menu a link or button lives in */
const closeMenu = (e: MouseEvent<HTMLElement>) => {
  (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open");
};

interface TopBarProps {
  memberId: string;
  name: string;
  role: Role;
  current: DashboardId;
  onMenu: () => void;
}

export function TopBar({ memberId, name, role, current, onMenu }: TopBarProps) {
  const router = useRouter();
  const toast = useToast();
  const sos = useSosLine();
  const cc = useCommandCenter(memberId);
  const dismissed = useDismissedAlerts();
  const [masterOpen, setMasterOpen] = useState(false);
  const promptsPending = useMasterPromptCount();

  const unread = (cc.data?.alerts ?? []).filter((a) => !(dismissed.data ?? []).includes(a.id)).length;
  const options = dashboardsFor(role);
  const currentDash = DASHBOARDS.find((d) => d.id === current) ?? DASHBOARDS[0];
  const initials = name.split(" ").map((p) => p[0] ?? "").slice(0, 2).join("");

  return (
    <header className="wm-top">
      <button type="button" className="wm-top__menu d-xl-none" onClick={onMenu} aria-label="Open navigation">
        <i className="bi bi-list" aria-hidden="true" />
      </button>

      <Link href="/app" className="wm-nav__brand" aria-label="WORKMO command center">
        <span className="wm-nav__logo" aria-hidden="true"><i className="bi bi-briefcase-fill" /></span>
        <span className="wm-nav__word">WORKMO</span>
      </Link>

      <details className="wm-dd wm-top__switch d-none d-md-block">
        <summary className="wm-dd__summary">
          <i className={`bi ${currentDash.icon}`} aria-hidden="true" /> {currentDash.title} <i className="bi bi-chevron-down" aria-hidden="true" />
        </summary>
        <ul className="wm-dd__panel" aria-label="Switch dashboard">
          {options.map((d) => (
            <li key={d.id}>
              <Link
                href={d.route}
                className={`wm-dd__item${d.id === current ? " is-current" : ""}`}
                aria-current={d.id === current ? "page" : undefined}
                onClick={closeMenu}
              >
                <i className={`bi ${d.icon}`} aria-hidden="true" /> {d.title}
              </Link>
            </li>
          ))}
        </ul>
      </details>

      <div className="wm-top__actions">
        {/* Quick-efficiency extras: schedule · messages · contracts */}
        <Link href="/app/timeline" className="wm-top__icon" aria-label="Schedule and timeline" title="Schedule & timeline">
          <i className="bi bi-calendar3" aria-hidden="true" />
        </Link>
        <Link href="/app/communications" className="wm-top__icon" aria-label="Messages" title="Messages">
          <i className="bi bi-chat-dots" aria-hidden="true" />
        </Link>
        <Link href="/app/contracts" className="wm-top__icon" aria-label="Contracts and payouts" title="Contracts & payouts">
          <i className="bi bi-cash-coin" aria-hidden="true" />
        </Link>

        <Link href="/app#alerts" className="wm-top__icon" aria-label={`Alerts, ${unread} unread`}>
          <i className="bi bi-bell" aria-hidden="true" />
          {unread > 0 ? <span className="wm-top__badge wm-num" aria-hidden="true">{unread}</span> : null}
        </Link>

        <button
          type="button"
          className="wm-btn wm-btn--sos wm-btn--sm wm-top__sos"
          disabled={sos.isPending}
          onClick={() =>
            sos.mutate(undefined, {
              onSuccess: (r) => toast.push({ variant: "sos", title: `SOS line — SIMULATED (${r.ref})`, body: r.note }),
            })
          }
        >
          <span className="wm-pulse" aria-hidden="true" /> {sos.isPending ? "Opening…" : "SOS"}
        </button>

        <button
          type="button"
          className="wm-hdr-master"
          aria-label="Open super-master quick access"
          title="Quick access — calendar, pending matters, time & permits, safety, account integrity"
          onClick={() => setMasterOpen(true)}
        >
          <i className="bi bi-command" aria-hidden="true" />
          {promptsPending > 0 ? <span className="wm-hdr-master__dot" aria-hidden="true" /> : null}
        </button>

        <button
          type="button"
          className="wm-top__icon"
          aria-label="Log out and return to sign in"
          title="Log out"
          onClick={() => {
            clearSession();
            toast.push({ variant: "ok", title: "Signed out", body: "Your session was cleared on this device." });
            router.replace("/auth/signin");
          }}
        >
          <i className="bi bi-box-arrow-right" aria-hidden="true" />
        </button>

        <details className="wm-dd wm-top__profile">
          <summary className="wm-dd__summary" aria-label={`Account menu for ${name}`}>
            <span className="wm-avatar wm-avatar--primary wm-top__avatar" aria-hidden="true">{initials}</span>
            <span className="d-none d-lg-inline">{name}</span>
            <i className="bi bi-chevron-down" aria-hidden="true" />
          </summary>
          <div className="wm-dd__panel wm-dd__panel--right">
            <div className="wm-dd__who">
              <span className="fw-semibold">{name}</span>
              <span className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>{memberId}</span>
            </div>
            <Link href="/app/account" className="wm-dd__item" onClick={closeMenu}><i className="bi bi-person" aria-hidden="true" /> Account</Link>
            <Link href="/app/settings" className="wm-dd__item" onClick={closeMenu}><i className="bi bi-gear" aria-hidden="true" /> Settings</Link>
            <button
              type="button"
              className="wm-dd__item wm-dd__item--danger"
              onClick={() => {
                clearSession();
                toast.push({ variant: "ok", title: "Signed out", body: "Your session was cleared on this device." });
                router.replace("/auth/signin");
              }}
            >
              <i className="bi bi-box-arrow-right" aria-hidden="true" /> Sign out
            </button>
          </div>
        </details>
      </div>

      <MasterDrawer dashboard="jobs" open={masterOpen} onClose={() => setMasterOpen(false)} memberId={memberId} onNavigate={(p) => router.push(p)} />
    </header>
  );
}
