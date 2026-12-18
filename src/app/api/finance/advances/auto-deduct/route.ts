import { updateAutoDeductConfig } from "@/job-dashboard/services/advances";
import type { AdvanceChannel } from "@/job-dashboard/data/advances";
import { z } from "zod";

export const dynamic = "force-dynamic";

const channels = [
  "Virtual Account ••4190",
  "M-Pesa ••••78",
  "Equity Bank ••••4412",
  "KCB Bank ••••9071",
  "Workmo Wallet",
] as const;

const schema = z.object({
  enabled: z.boolean(),
  primaryRail: z.enum(channels),
  fallbackRail: z.enum(channels),
  reminderHoursBefore: z.number().int().min(6).max(168),
  sweepOnPayday: z.boolean(),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ ok: false, error: "Check auto-deduct fields." }, { status: 400 });
    }
    const result = await updateAutoDeductConfig({
      enabled: parsed.data.enabled,
      primaryRail: parsed.data.primaryRail as AdvanceChannel,
      fallbackRail: parsed.data.fallbackRail as AdvanceChannel,
      reminderHoursBefore: parsed.data.reminderHoursBefore,
      sweepOnPayday: parsed.data.sweepOnPayday,
    });
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not save auto-deduct settings." }, { status: 500 });
  }
}
