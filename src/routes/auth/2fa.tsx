import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/auth-2fa.css";
import TwoFactorRoutePage from "@/components/auth/two-factor-page";

export const Route = createFileRoute("/auth/2fa")({
  head: () => ({
    meta: [
      { title: "2FA & wallet PIN" },
      {
        name: "description",
        content:
          "Protect your WORKMO account with an authenticator app, and set a 4-digit wallet PIN that authorises withdrawals, payments, advances and SOS contribution changes.",
      },
    ],
  }),
  component: () => <TwoFactorRoutePage />,
});
