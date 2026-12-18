import { updateWorkerProfile } from "@/job-dashboard/services/account";
import { z } from "zod";

export const dynamic = "force-dynamic";

const profileSchema = z.object({
  legalName: z.string().min(3).max(80),
  preferredName: z.string().min(2).max(40),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(["Female", "Male", "Non-binary", "Prefer not to say"]),
  county: z.string().min(2).max(40),
  subCounty: z.string().min(2).max(60),
  address: z.string().min(5).max(120),
  email: z.string().email(),
  nextOfKinName: z.string().min(3).max(80),
  nextOfKinRelation: z.string().min(2).max(40),
});

export async function POST(request: Request) {
  try {
    const parsed = profileSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check your profile details." }, { status: 400 });
    }
    const result = await updateWorkerProfile(parsed.data);
    return Response.json({ ok: true, ...result });
  } catch {
    return Response.json({ ok: false, error: "Could not save the identity profile." }, { status: 500 });
  }
}
