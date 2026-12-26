import { completePendingItem } from "@/job-dashboard/services/timeline";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { id?: string; note?: string };
    const id = (body.id ?? "").trim();
    if (id.length < 2) {
      return Response.json({ ok: false, error: "Activity id is required." }, { status: 400 });
    }

    const result = await completePendingItem(id, (body.note ?? "").trim());
    return Response.json({ ok: true, ...result });
  } catch {
    return Response.json({ ok: false, error: "Could not complete this activity." }, { status: 500 });
  }
}
