"use client";

/* J-1 Command center — reads the worker file for the signed-in member, then
   renders sections S1–S8. Roles without a worker file see a routing card. */

import Link from "@/components/ui/wm-link";
import { useSessionState } from "@/lib/session";
import { useCommandCenter } from "@/services/hooks";
import { DASHBOARDS, dashboardsFor } from "@/data/onboarding";
import { CcHero } from "@/components/app-command/cc-hero";
import { CcPanels } from "@/components/app-command/cc-panels";

export function CommandCenterPage() {
  const { session } = useSessionState();
  const q = useCommandCenter(session?.memberId ?? null);

  if (!q.data) {
    if (q.isFetched) return <NoWorkerFile role={session?.role ?? "worker"} />;
    return <CcSkeleton />;
  }

  return (
    <div className="wm-cc">
      <CcHero data={q.data} />
      <CcPanels data={q.data} />
    </div>
  );
}

function CcSkeleton() {
  return (
    <div className="wm-cc" aria-busy="true" aria-label="Loading your command center">
      <div className="wm-skeleton mb-3" style={{ height: 120 }} />
      <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-3 mb-3">
        {Array.from({ length: 6 }).map((_, i) => <div className="col" key={i}><div className="wm-skeleton" style={{ height: 110 }} /></div>)}
      </div>
      <div className="wm-skeleton" style={{ height: 300 }} />
    </div>
  );
}

function NoWorkerFile({ role }: { role: "worker" | "recruiter" | "staff" }) {
  const options = dashboardsFor(role).filter((d) => d.id !== "jobs");
  return (
    <div className="wm-card wm-cc-nofile text-center">
      <span className="wm-cc-nofile__icon" aria-hidden="true"><i className="bi bi-person-workspace" /></span>
      <h2 className="h5 mt-3 mb-2">No worker file for this account</h2>
      <p className="text-secondary mb-4" style={{ maxWidth: 520, margin: "0 auto" }}>
        Jobs &amp; Services is for job seekers. Your account works from a different dashboard — pick one below or switch from the top bar.
      </p>
      <div className="d-flex flex-wrap justify-content-center gap-2">
        {options.length ? options.map((d) => (
          <Link key={d.id} href={d.route} className="wm-btn wm-btn--primary">
            <i className={`bi ${d.icon}`} aria-hidden="true" /> {d.title}
          </Link>
        )) : (
          <Link href="/auth/signin?demo=worker" className="wm-btn wm-btn--primary">
            Sign in as the demo worker <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        )}
      </div>
      <span className="visually-hidden">{DASHBOARDS.length} dashboards exist.</span>
    </div>
  );
}
