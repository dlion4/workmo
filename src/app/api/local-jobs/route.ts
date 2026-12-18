import { listLocalJobs } from "@/job-dashboard/services/local-jobs";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await listLocalJobs();
  return Response.json({ ok: true, count: result.jobs.length, ...result });
}
