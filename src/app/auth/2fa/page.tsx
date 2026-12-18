import type { Metadata } from "next";
import "@/styles/pages/auth-2fa.css";
import TwoFactorRoutePage from "@/components/auth/two-factor-page";

export const metadata: Metadata = {
  title: "2FA & wallet PIN",
  description:
    "Protect your WORKMO account with an authenticator app, and set a 4-digit wallet PIN that authorises withdrawals, payments, advances and SOS contribution changes.",
};

export default function TwoFactorRoute() {
  return <TwoFactorRoutePage />;
}
