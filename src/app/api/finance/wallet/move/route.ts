import { moveWalletMoney } from "@/job-dashboard/services/wallet";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  action: z.enum(["to-savings", "from-savings", "to-virtual", "from-virtual", "to-linked", "sim-topup", "sim-withdraw"]),
  amountKes: z.number().int().min(100, "Minimum transfer is KES 100.").max(500000),
  destinationLabel: z.string().min(2),
  note: z.string().max(140).default(""),
  pinConfirmed: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check transfer details." }, { status: 400 });
    if ((parsed.data.action === "to-linked" || parsed.data.action === "sim-withdraw") && !parsed.data.pinConfirmed) {
      return Response.json({ ok: false, error: "Confirm outbound transfer with your 4-digit wallet PIN." }, { status: 400 });
    }
    const result = await moveWalletMoney(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not process transfer." }, { status: 400 });
  }
}
