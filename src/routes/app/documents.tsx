import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/app-documents.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { DocumentsPage } from "@/components/app-documents/doc-page";

export const Route = createFileRoute("/app/documents")({
  head: () => ({
    meta: [
      { title: "Documents" },
      {
        name: "description",
        content: "Your WORKMO document vault: upload files, e-sign contracts, track expiry and see documents WORKMO procured for you.",
      },
    ],
  }),
  component: DocumentsRoute,
});

function DocumentsRoute() {
  return (
    <JobsShell active="documents" pageClass="page-app-documents">
      <DocumentsPage />
    </JobsShell>
  );
}
