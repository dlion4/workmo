import type { Testimonial } from "@/types";

/** Placed workers — anonymized (initials + home county only) per H-1 S7. */
export const TESTIMONIALS: Testimonial[] = [
  {
    id: "WM-TST-001", initials: "F.C.", homeCounty: "Kakamega County", role: "Housekeeping Attendant",
    country: "Qatar", region: "gulf", contractType: "total-cover", placedMonthsAgo: 9,
    financedKes: 246000, instalmentKes: 8500,
    quote: "I had no savings at all. WORKMO paid for my passport, medical and ticket, and I only started paying KES 8,500 a month after my first salary in Doha landed. My family in Kakamega still can't believe it.",
  },
  {
    id: "WM-TST-002", initials: "H.M.", homeCounty: "Trans-Nzoia County", role: "Security Guard",
    country: "Saudi Arabia", region: "gulf", contractType: "half-half", placedMonthsAgo: 14,
    financedKes: 123000, instalmentKes: 6200,
    quote: "With Half-Half I only raised half the costs myself. Riyadh was scary on WhatsApp, but the SOS line answered at 3am once when I felt unsafe — an agent called back in minutes.",
  },
  {
    id: "WM-TST-003", initials: "A.W.", homeCounty: "Nairobi County", role: "Sales Associate",
    country: "Kenya", region: "local", contractType: "local-first", placedMonthsAgo: 5,
    financedKes: 38000, instalmentKes: 12700,
    quote: "The Mombasa job needed transport money I didn't have. WORKMO covered my first month and I'm repaying over 3 months — already two instalments down, straight from my M-Pesa.",
  },
];
