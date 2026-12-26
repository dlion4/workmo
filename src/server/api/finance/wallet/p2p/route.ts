import { sendWalletToWallet } from "@/job-dashboard/services/wallet";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  recipientWalletId: z.string().regex(/^WM-WAL-\d{4}$/, "Select a valid WORKMO wallet ID."),
  recipientName: z.string().min(2),
  amountKes: z.number().int().min(50, "Minimum member transfer is KES 50.").max(70000, "Single member transfer cap is KES 70,000."),
  note: z.string().max(140).default("Member transfer"),
  pinConfirmed: z.boolean().refine((v) => v, "Confirm with your 4-digit wallet PIN."),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check P2P details." }, { status: 400 });
    const result = await sendWalletToWallet({
      recipientWalletId: parsed.data.recipientWalletId,
      recipientName: parsed.data.recipientName,
      amountKes: parsed.data.amountKes,
      note: parsed.data.note,
    });
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not complete P2P transfer." }, { status: 400 });
  }
}
