import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import "@/styles/pages/auth-reset.css";
import { ResetPasswordPage } from "@/components/auth/reset-password-page";

export const Route = createFileRoute("/auth/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password" },
      { name: "description", content: "Choose a new WORKMO password after verifying your reset code." },
    ],
  }),
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  return (
    <Suspense fallback={<div className="wm-page page-auth" aria-busy="true" />}>
      <ResetPasswordPage />
    </Suspense>
  );
}
