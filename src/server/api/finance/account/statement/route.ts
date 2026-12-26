import { requestVirtualStatement } from "@/job-dashboard/services/virtual-account";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const parsed = z.object({ period: z.string().min(3), format: z.enum(["PDF", "XLSX", "CSV"]) }).safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Choose period and format." }, { status: 400 });
    const result = await requestVirtualStatement(parsed.data.period, parsed.data.format);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not generate statement." }, { status: 500 });
  }
}
