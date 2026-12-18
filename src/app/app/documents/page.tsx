import type { Metadata } from "next";
import "@/styles/pages/app-documents.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { DocumentsPage } from "@/components/app-documents/doc-page";

export const metadata: Metadata = {
  title: "Documents",
  description: "Your WORKMO document vault: upload files, e-sign contracts, track expiry and see documents WORKMO procured for you.",
};

export default function DocumentsRoute() {
  return (
    <JobsShell active="documents" pageClass="page-app-documents">
      <DocumentsPage />
    </JobsShell>
  );
}
