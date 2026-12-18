import { requestTimelineExport } from "@/job-dashboard/services/timeline";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { format?: string; range?: string; types?: string[] };
    const format = (body.format ?? "").trim();
    const range = (body.range ?? "").trim();

    if (!format || !range) {
      return Response.json({ ok: false, error: "Format and range are required." }, { status: 400 });
    }

    const result = await requestTimelineExport({ format, range, types: body.types ?? [] });
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not generate this export." }, { status: 500 });
  }
}
