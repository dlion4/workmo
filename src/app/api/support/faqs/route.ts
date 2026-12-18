import { listFaqs } from "@/job-dashboard/services/support";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const topic = searchParams.get("topic");
  const query = (searchParams.get("q") ?? "").toLowerCase();
  const result = await listFaqs();
  const rows = result.faqs.filter(
    (faq) => (!topic || faq.topic === topic) && (!query || faq.question.toLowerCase().includes(query) || faq.answer.toLowerCase().includes(query)),
  );
  return Response.json({ ok: true, count: rows.length, faqs: rows, source: result.source });
}
