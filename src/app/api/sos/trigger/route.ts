import { triggerSos } from "@/job-dashboard/services/sos";
import type { SosCategory } from "@/job-dashboard/data/sos";

export const dynamic = "force-dynamic";

const allowed: SosCategory[] = ["war", "violence", "death", "court-order", "illegal-stay", "employer-abuse", "medical"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      category?: string;
      categoryLabel?: string;
      place?: string;
      country?: string;
      safeToCall?: boolean;
      details?: string;
    };

    if (!body.category || !allowed.includes(body.category as SosCategory)) {
      return Response.json({ ok: false, error: "Choose an incident category." }, { status: 400 });
    }
    if (!body.place || body.place.trim().length < 3) {
      return Response.json({ ok: false, error: "Tell us where you are right now." }, { status: 400 });
    }
    if (!body.country || body.country.trim().length < 2) {
      return Response.json({ ok: false, error: "Country is required for consular notification." }, { status: 400 });
    }
    if (!body.details || body.details.trim().length < 20) {
      return Response.json({ ok: false, error: "Details must be at least 20 characters." }, { status: 400 });
    }

    const result = await triggerSos({
      category: body.category as SosCategory,
      categoryLabel: body.categoryLabel ?? body.category,
      place: body.place.trim(),
      country: body.country.trim(),
      safeToCall: Boolean(body.safeToCall),
      details: body.details.trim(),
    });

    return Response.json({ ok: true, ...result });
  } catch {
    return Response.json({ ok: false, error: "Could not trigger this incident." }, { status: 500 });
  }
}
