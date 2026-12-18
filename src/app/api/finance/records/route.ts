import { exportRecords, getRecordsBundle } from "@/job-dashboard/services/finance-records";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET() {
  const bundle = await getRecordsBundle();
  return Response.json({
    ok: true,
    source: bundle.source,
    records: bundle.records.length,
    notes: bundle.notes.length,
    exceptions: bundle.exceptions.filter((item) => item.status === "open").length,
    walletBalanceKes: bundle.walletBalanceKes,
    tags: bundle.tags.length,
  });
}

export async function POST(request: Request) {
  try {
    const parsed = z.object({ format: z.string().min(2), scope: z.string().min(2), filters: z.array(z.string()).max(12) }).safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Choose a format and scope." }, { status: 400 });
    const result = await exportRecords(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not queue this export." }, { status: 500 });
  }
}
