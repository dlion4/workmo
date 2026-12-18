import { logSettingsAudit, requestDangerAction } from "@/job-dashboard/services/settings";

export const dynamic = "force-dynamic";

const actions = ["freeze", "close", "marketing-withdrawal"] as const;
type Action = (typeof actions)[number];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { action?: string; reason?: string; confirmation?: string; otp?: string };

    if (!body.action || !actions.includes(body.action as Action)) {
      return Response.json({ ok: false, error: "Choose a valid action." }, { status: 400 });
    }
    if (!body.otp || body.otp.replace(/\D/g, "").length !== 6) {
      return Response.json({ ok: false, error: "A 6-digit OTP is required." }, { status: 400 });
    }
    if (!body.reason || body.reason.trim().length < 15) {
      return Response.json({ ok: false, error: "Give a reason of at least 15 characters." }, { status: 400 });
    }
    if (body.action === "close" && (body.confirmation ?? "").trim().toUpperCase() !== "CLOSE MY ACCOUNT") {
      return Response.json({ ok: false, error: "Type CLOSE MY ACCOUNT to confirm." }, { status: 400 });
    }

    const result = await requestDangerAction(body.action as Action, body.reason.trim());
    const audit = await logSettingsAudit(
      body.action === "close" ? "Account closure requested" : body.action === "freeze" ? "Account freeze requested" : "Marketing consent withdrawn",
      result.ref,
    );
    return Response.json({ ok: true, ...result, audit, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not submit this request." }, { status: 500 });
  }
}
