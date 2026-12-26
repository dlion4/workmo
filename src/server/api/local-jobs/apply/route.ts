import { submitLocalApplication, type LocalApplyInput } from "@/job-dashboard/services/local-jobs";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<LocalApplyInput>;

    if (!body.jobId || !body.jobTitle || !body.employer) {
      return Response.json({ ok: false, error: "Job, title and employer are required." }, { status: 400 });
    }
    if (!body.amountCovered || body.amountCovered < 1000) {
      return Response.json({ ok: false, error: "Cover amount must be at least KES 1,000." }, { status: 400 });
    }
    if (!body.reason || body.reason.trim().length < 30) {
      return Response.json({ ok: false, error: "Reason must be at least 30 characters." }, { status: 400 });
    }
    if (!body.consent) {
      return Response.json({ ok: false, error: "Consent is required to submit." }, { status: 400 });
    }

    const result = await submitLocalApplication({
      jobId: body.jobId,
      jobTitle: body.jobTitle,
      employer: body.employer,
      amountCovered: body.amountCovered,
      currentEmployment: body.currentEmployment ?? "Not currently working",
      monthlyExpenses: body.monthlyExpenses ?? 0,
      reason: body.reason,
      referenceOne: body.referenceOne ?? "",
      referenceOnePhone: body.referenceOnePhone ?? "",
      referenceTwo: body.referenceTwo ?? "",
      referenceTwoPhone: body.referenceTwoPhone ?? "",
      disbursementMethod: body.disbursementMethod ?? "bank",
      accountName: body.accountName ?? "",
      accountNumber: body.accountNumber ?? "",
      bank: body.bank ?? "",
      consent: Boolean(body.consent),
    });

    return Response.json({ ok: true, ...result });
  } catch {
    return Response.json({ ok: false, error: "Could not submit this application." }, { status: 500 });
  }
}
