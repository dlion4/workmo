import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/contact.css";
import { ContactPage } from "@/components/contact/contact-page";
import { getContactPage } from "@/services/contact.service";

export const Route = createFileRoute("/contact")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData({ queryKey: ["contact", "page"], queryFn: getContactPage }),
  head: () => ({
    meta: [
      { title: "Contact" },
      {
        name: "description",
        content:
          "Reach WORKMO — call, WhatsApp, SMS, email or walk into one of five offices (Nairobi, Mombasa, Kisumu, Eldoret, Kakamega). Send a message and we reply within one business day. 24/7 SOS line 0700 112 911.",
      },
    ],
  }),
  component: () => <ContactPage />,
});
