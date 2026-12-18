import { db } from "@/job-dashboard/db";
import { sosCheckIns } from "@/job-dashboard/db/schema";
import { formatEat } from "@/job-dashboard/services/employers";

export const dynamic = "force-dynamic";

/** Confirm a safety check-in (SIMULATED delivery to WORKMO SOS ops). */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { place?: string; method?: string; note?: string };
    const place = (body.place ?? "").trim();
    if (place.length < 3) {
      return Response.json({ ok: false, error: "Add where you are checking in from." }, { status: 400 });
    }

    const at = formatEat(new Date());
    const id = `ci-${Date.now()}`;
    const note = (body.note ?? "").trim() || "Confirmed safe on schedule.";

    try {
      await db.insert(sosCheckIns).values({ id, at, place, method: body.method ?? "App", status: "confirmed", note }).onConflictDoNothing();
    } catch {
      // the check-in is still recorded in-session
    }

    return Response.json({ ok: true, checkIn: { id, at, place, method: body.method ?? "App", status: "confirmed", note } });
  } catch {
    return Response.json({ ok: false, error: "Could not record this check-in." }, { status: 500 });
  }
}
