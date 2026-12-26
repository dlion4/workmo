import { createFileRoute, notFound } from "@tanstack/react-router";
import { Suspense } from "react";
import RdHost from "@/recruiter-dashboard/RdHost";

// R1, R3..R9 — R2 (/recruiter) lives in index.tsx
const routes = new Set([
  "onboard",
  "recruits",
  "wallet",
  "referrals",
  "logs",
  "communications",
  "support",
  "settings",
]);

export const Route = createFileRoute("/recruiter/$")({
  beforeLoad: ({ params }) => {
    const slug = params._splat ?? "";
    if (slug.includes("/") || !routes.has(slug)) throw notFound();
  },
  component: RecruiterSubroute,
});

function RecruiterSubroute() {
  return (
    <Suspense fallback={<div className="rd-loading">Loading Recruiter Dashboard…</div>}>
      <RdHost />
    </Suspense>
  );
}
