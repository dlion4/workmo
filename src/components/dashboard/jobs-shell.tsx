"use client";

/* JobsShell — the Jobs & Services dashboard frame (workmoMO.md §6): sticky top
   bar, navy 15-item sidebar (drawer below xl), light content. Pages pass their
   nav id and page class. Signed-out visitors see the sign-in gate instead. */

import { useState, type ReactNode } from "react";
import { SessionProvider, useSessionState } from "@/lib/session";
import { TopBar } from "@/components/dashboard/top-bar";
import { SideNav } from "@/components/dashboard/side-nav";
import { SignInGate } from "@/components/dashboard/sign-in-gate";
import { useSidebarState } from "@/components/sidebar/sidebar-kit";
import type { NavId } from "@/components/dashboard/nav";

export function JobsShell({ active, pageClass, children }: { active: NavId; pageClass: string; children: ReactNode }) {
  return (
    <SessionProvider>
      <ShellFrame active={active} pageClass={pageClass}>{children}</ShellFrame>
    </SessionProvider>
  );
}

function ShellFrame({ active, pageClass, children }: { active: NavId; pageClass: string; children: ReactNode }) {
  const { ready, session } = useSessionState();
  const [open, setOpen] = useState(false);
  const sb = useSidebarState();

  if (!ready) {
    return (
      <div className={`wm-shell ${pageClass}`} aria-busy="true">
        <div className="wm-skeleton" style={{ height: "100vh" }} />
      </div>
    );
  }

  if (!session) {
    return (
      <div className={`wm-shell ${pageClass}`}>
        <SignInGate />
      </div>
    );
  }

  return (
    <div className={`wm-shell ${pageClass}`}>
      <a href="#wm-main" className="wm-skip">Skip to content</a>
      <TopBar
        memberId={session.memberId}
        name={session.name}
        role={session.role}
        current="jobs"
        onMenu={() => setOpen(true)}
      />
      <div className="wm-shell__body">
        <aside
          className={`wm-side${open ? " is-open" : ""}${sb.collapsed ? " is-collapsed" : ""}`}
          data-sb-theme={sb.theme}
          aria-label="Dashboard sidebar"
        >
          <SideNav
            active={active}
            onNavigate={() => setOpen(false)}
            memberId={session.memberId}
            theme={sb.theme}
            collapsed={sb.collapsed}
            onTheme={sb.setTheme}
            onToggle={sb.toggleCollapsed}
          />
        </aside>
        {open ? <button type="button" className="wm-side-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} /> : null}
        <main id="wm-main" className="wm-shell__main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
