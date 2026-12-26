import { setBroadcastRead } from "@/job-dashboard/services/communications";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { id?: string; read?: boolean };
    if (!body.id) {
      return Response.json({ ok: false, error: "Broadcast id is required." }, { status: 400 });
    }
    const result = await setBroadcastRead(body.id, Boolean(body.read));
    return Response.json({ ok: true, ...result });
  } catch {
    return Response.json({ ok: false, error: "Could not update this broadcast." }, { status: 500 });
  }
}
