/* Designed placeholder for Jobs & Services pages built in later steps. Keeps the
   shell and sidebar working everywhere — never a 404, never blank. */

import Link from "@/components/ui/wm-link";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import type { NavId } from "@/components/dashboard/nav";

interface DashboardStubProps {
  active: NavId;
  pageClass: string;
  code: string;
  title: string;
  blurb: string;
  note?: string;
}

export function DashboardStub({ active, pageClass, code, title, blurb, note }: DashboardStubProps) {
  return (
    <JobsShell active={active} pageClass={pageClass}>
      <section className="wm-stub-card">
        <span className="wm-chip wm-chip--info">{code} · opens in a later build step</span>
        <h1 className="wm-stub-card__title">{title}</h1>
        <p className="text-secondary mb-3">{blurb}</p>
        {note ? <p className="wm-num text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{note}</p> : null}
        <div className="d-flex flex-wrap gap-2">
          <Link href="/app" className="wm-btn wm-btn--primary">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Back to command center
          </Link>
          <Link href="/app/jobs" className="wm-btn wm-btn--outline">
            <i className="bi bi-briefcase" aria-hidden="true" /> Browse jobs
          </Link>
        </div>
      </section>
    </JobsShell>
  );
}
