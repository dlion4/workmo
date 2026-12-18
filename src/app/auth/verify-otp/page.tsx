import type { Metadata } from "next";
import { Suspense } from "react";
import "@/styles/pages/auth-verify-otp.css";
import { VerifyOtpPage } from "@/components/auth/verify-otp-form";

export const metadata: Metadata = {
  title: "Verify your code",
  description: "Enter the 6-digit code we sent by SMS, WhatsApp or email to verify your phone and continue.",
};

/* the onward route depends on the URL context (?to · ?next · ?then · ?reset · ?channel) */
export const dynamic = "force-dynamic";

export default function VerifyOtpRoute() {
  return (
    <Suspense fallback={<div className="wm-page page-auth" aria-busy="true" />}>
      <VerifyOtpPage />
    </Suspense>
  );
}
