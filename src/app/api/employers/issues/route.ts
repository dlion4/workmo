import { createIssueReport } from "@/job-dashboard/services/employers";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { employerName?: string; category?: string };
    if (!body.employerName || !body.category) {
      return Response.json({ ok: false, error: "Employer and category are required." }, { status: 400 });
    }
    const report = await createIssueReport({ employerName: body.employerName, category: body.category });
    return Response.json({ ok: true, report });
  } catch {
    return Response.json({ ok: false, error: "Could not open this case." }, { status: 500 });
  }
}
