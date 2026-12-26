import { listEmployers } from "@/job-dashboard/services/employers";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await listEmployers();
  return Response.json({ ok: true, count: result.employers.length, ...result });
}
