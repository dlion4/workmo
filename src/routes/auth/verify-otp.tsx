import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/auth-verify-otp.css";
import { Suspense } from "react";
import { VerifyOtpPage } from "@/components/auth/verify-otp-form";

export const Route = createFileRoute("/auth/verify-otp")({
  head: () => ({
    meta: [
      { title: "Verify your code" },
      {
        name: "description",
        content:
          "Enter the 6-digit code we sent by SMS, WhatsApp or email to verify your phone and continue.",
      },
    ],
  }),
  component: VerifyOtpRoute,
});

/* the onward route depends on the URL context (?to · ?next · ?then · ?reset · ?channel) */
function VerifyOtpRoute() {
  return (
    <Suspense fallback={<div className="wm-page page-auth" aria-busy="true" />}>
      <VerifyOtpPage />
    </Suspense>
  );
}
