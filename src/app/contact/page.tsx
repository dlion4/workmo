import type { Metadata } from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import "@/styles/pages/contact.css";
import { ContactPage } from "@/components/contact/contact-page";
import { getContactPage } from "@/services/contact.service";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Reach WORKMO — call, WhatsApp, SMS, email or walk into one of five offices (Nairobi, Mombasa, Kisumu, Eldoret, Kakamega). Send a message and we reply within one business day. 24/7 SOS line 0700 112 911.",
};

export default async function ContactRoute() {
  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({ queryKey: ["contact", "page"], queryFn: getContactPage });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ContactPage />
    </HydrationBoundary>
  );
}
