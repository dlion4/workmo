import type { Metadata } from "next";
import { Suspense } from "react";
import "@/styles/pages/auth-reset.css";
import { ResetPasswordPage } from "@/components/auth/reset-password-page";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new WORKMO password after verifying your reset code.",
};

export const dynamic = "force-dynamic";

export default function ResetPasswordRoute() {
  return (
    <Suspense fallback={<div className="wm-page page-auth" aria-busy="true" />}>
      <ResetPasswordPage />
    </Suspense>
  );
}
