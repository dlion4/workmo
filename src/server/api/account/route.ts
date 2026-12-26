import { getAccountBundle } from "@/job-dashboard/services/account";

export const dynamic = "force-dynamic";

export async function GET() {
  const bundle = await getAccountBundle();
  return Response.json({ ok: true, ...bundle });
}
