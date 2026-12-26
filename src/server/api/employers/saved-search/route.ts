import { createSavedSearch } from "@/job-dashboard/services/employers";
import type { RegionKey, SectorKey } from "@/job-dashboard/types/employers";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { name?: string; region?: string; sector?: string };
    const name = (body.name ?? "").trim();
    if (name.length < 3) {
      return Response.json({ ok: false, error: "Name must be at least 3 characters." }, { status: 400 });
    }
    const record = await createSavedSearch({
      name,
      region: (body.region as RegionKey | "all") ?? "all",
      sector: (body.sector as SectorKey | "all") ?? "all",
    });
    return Response.json({ ok: true, search: record });
  } catch {
    return Response.json({ ok: false, error: "Could not save this search." }, { status: 500 });
  }
}
