import { addJournalNote, deleteJournalNote } from "@/job-dashboard/services/finance-records";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  txRef: z.string().min(4, "Transaction reference is required."),
  body: z.string().min(8, "Write at least 8 characters."),
  tags: z.array(z.string()).max(8).default([]),
});

export async function POST(request: Request) {
  try {
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the note." }, { status: 400 });
    const result = await addJournalNote(parsed.data);
    return Response.json({ ok: true, ...result });
  } catch {
    return Response.json({ ok: false, error: "Could not save the note." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return Response.json({ ok: false, error: "Note id is required." }, { status: 400 });
    return Response.json({ ok: true, ...(await deleteJournalNote(id)) });
  } catch {
    return Response.json({ ok: false, error: "Could not delete the note." }, { status: 500 });
  }
}
