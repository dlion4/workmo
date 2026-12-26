import { revealVirtualAccountNumber } from "@/job-dashboard/services/virtual-account";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const parsed = z.object({ twoFactorCode: z.string().regex(/^\d{6}$/, "Enter the 6-digit 2FA / OTP code.") }).safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Invalid 2FA code." }, { status: 400 });
    const result = await revealVirtualAccountNumber(parsed.data.twoFactorCode);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not reveal account number." }, { status: 400 });
  }
}
