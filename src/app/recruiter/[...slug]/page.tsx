import { notFound } from "next/navigation";
import { Suspense } from "react";
import RdHost from "@/recruiter-dashboard/RdHost";

// R1, R3..R9 — R2 (/recruiter) lives in ../page.tsx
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

export default async function RecruiterSubroute({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  if (slug.length !== 1 || !routes.has(slug[0])) notFound();
  return (
    <Suspense fallback={<div className="rd-loading">Loading Recruiter Dashboard…</div>}>
      <RdHost />
    </Suspense>
  );
}
