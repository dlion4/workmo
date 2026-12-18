/* All 47 Kenyan counties, with sub-counties for the five recruitment hubs
   (Nairobi, Mombasa, Kisumu, Uasin Gishu/Eldoret, Kakamega). */

export interface County {
  name: string;
  subcounties?: string[];
}

export const COUNTIES: County[] = [
  { name: "Baringo" }, { name: "Bomet" }, { name: "Bungoma" }, { name: "Busia" },
  { name: "Elgeyo-Marakwet" }, { name: "Embu" }, { name: "Garissa" }, { name: "Homa Bay" },
  { name: "Isiolo" }, { name: "Kajiado" },
  { name: "Kakamega", subcounties: ["Lurambi", "Malava", "Lugari", "Likuyani", "Mumias East", "Mumias West", "Navakholo", "Shinyalu", "Ikolomani", "Butere", "Khwisero", "Matungu"] },
  { name: "Kericho" }, { name: "Kiambu" }, { name: "Kilifi" }, { name: "Kirinyaga" },
  { name: "Kisii" },
  { name: "Kisumu", subcounties: ["Kisumu Central", "Kisumu East", "Kisumu West", "Seme", "Nyando", "Muhoroni"] },
  { name: "Kitui" }, { name: "Kwale" }, { name: "Laikipia" }, { name: "Lamu" },
  { name: "Machakos" }, { name: "Makueni" }, { name: "Mandera" }, { name: "Marsabit" },
  { name: "Meru" }, { name: "Migori" },
  { name: "Mombasa", subcounties: ["Mvita", "Changamwe", "Jomvu", "Kisauni", "Nyali", "Likoni"] },
  { name: "Murang'a" },
  { name: "Nairobi", subcounties: ["Westlands", "Dagoretti North", "Dagoretti South", "Langata", "Kibra", "Roysambu", "Kasarani", "Ruaraka", "Embakasi South", "Embakasi North", "Embakasi Central", "Embakasi East", "Embakasi West", "Makadara", "Kamukunji", "Starehe", "Mathare"] },
  { name: "Nakuru" }, { name: "Nandi" }, { name: "Narok" }, { name: "Nyamira" },
  { name: "Nyandarua" }, { name: "Nyeri" }, { name: "Samburu" }, { name: "Siaya" },
  { name: "Taita-Taveta" }, { name: "Tana River" }, { name: "Tharaka-Nithi" },
  { name: "Trans-Nzoia" }, { name: "Turkana" },
  { name: "Uasin Gishu", subcounties: ["Ainabkoi", "Kapseret", "Kesses", "Moiben", "Soy", "Turbo"] },
  { name: "Vihiga" }, { name: "Wajir" }, { name: "West Pokot" },
];

/** normalize a Kenyan phone to E.164 (+254…) — used by the Zod schema */
export function normalizePhoneKE(input: string): string {
  const digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+254")) return `+254${digits.slice(4).replace(/^0/, "")}`;
  if (digits.startsWith("254")) return `+254${digits.slice(3).replace(/^0/, "")}`;
  if (digits.startsWith("0")) return `+254${digits.slice(1)}`;
  if (/^[17]\d{8}$/.test(digits)) return `+254${digits}`;
  return input;
}

export const PHONE_PATTERN = /^(\+254|0)(7\d|1\d)\d{7}$/;
