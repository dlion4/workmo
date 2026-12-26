import { createTicket } from "@/job-dashboard/services/support";
import type { TicketCategory, TicketPriority } from "@/job-dashboard/data/support";

export const dynamic = "force-dynamic";

const categories: TicketCategory[] = [
  "Application",
  "Contract & repayment",
  "Documents & e-sign",
  "Wallet & virtual account",
  "SOS & safety",
  "Employer issue",
  "Recruiter & referral",
  "Account & login",
];
const priorities: TicketPriority[] = ["low", "normal", "high", "urgent"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      subject?: string;
      category?: string;
      priority?: string;
      description?: string;
      linkedRef?: string;
      attachments?: number;
    };

    const subject = (body.subject ?? "").trim();
    const description = (body.description ?? "").trim();

    if (subject.length < 6) {
      return Response.json({ ok: false, error: "Subject must be at least 6 characters." }, { status: 400 });
    }
    if (!body.category || !categories.includes(body.category as TicketCategory)) {
      return Response.json({ ok: false, error: "Choose a category." }, { status: 400 });
    }
    if (!body.priority || !priorities.includes(body.priority as TicketPriority)) {
      return Response.json({ ok: false, error: "Choose a priority." }, { status: 400 });
    }
    if (description.length < 20) {
      return Response.json({ ok: false, error: "Describe the issue in at least 20 characters." }, { status: 400 });
    }

    const result = await createTicket({
      subject,
      category: body.category as TicketCategory,
      priority: body.priority as TicketPriority,
      description,
      linkedRef: body.linkedRef?.trim() || undefined,
      attachments: Math.max(0, Math.min(5, Number(body.attachments ?? 0))),
    });

    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not open this ticket." }, { status: 500 });
  }
}
