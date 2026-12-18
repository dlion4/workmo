import type { Employer } from "@/types";

/** Verified employers — 4 Kenyan local + 17 partners abroad (Gulf · Europe · UK ·
 *  USA · Japan · Canada). WM-EMP-xxxx. Read by H-1 featured jobs + H-3 partners. */
export const EMPLOYERS: Employer[] = [
  {
    id: "WM-EMP-0001", name: "Al Maha Facilities Cleaning", country: "Qatar", city: "Doha", region: "gulf",
    sector: "hospitality", verified: true, licenseNo: "QAT-MLC-4471", placements: 412, rating: 4.8, since: 2022,
    about: "Facilities cleaning contractor for hotels and malls across Doha; WORKMO's largest Qatar partner since 2022.",
  },
  {
    id: "WM-EMP-0002", name: "Gulf Star Security LLC", country: "Saudi Arabia", city: "Riyadh", region: "gulf",
    sector: "security", verified: true, licenseNo: "KSA-MOI-88213", placements: 356, rating: 4.6, since: 2022,
    about: "Licensed security provider for compounds, malls and hospitals in Riyadh, Jeddah and Dammam.",
  },
  {
    id: "WM-EMP-0003", name: "Emirates Elite Hospitality Group", country: "United Arab Emirates", city: "Dubai", region: "gulf",
    sector: "hospitality", verified: true, licenseNo: "UAE-DED-551209", placements: 289, rating: 4.7, since: 2022,
    about: "Hotel group operating 14 properties in Dubai and Abu Dhabi; hires housekeeping and F&B staff year-round.",
  },
  {
    id: "WM-EMP-0004", name: "Northgate Construction Co.", country: "Kenya", city: "Nairobi", region: "local",
    sector: "construction", verified: true, licenseNo: "NCA-KE-2210", placements: 178, rating: 4.4, since: 2021,
    about: "Nairobi-based contractor on Thika Road and Mombasa projects; carpenters, masons and site supervisors.",
  },
  {
    id: "WM-EMP-0005", name: "Meridian Health Staffing", country: "United Kingdom", city: "London", region: "uk",
    sector: "healthcare", verified: true, licenseNo: "UK-CQC-A1004577", placements: 96, rating: 4.9, since: 2023,
    about: "CQC-registered care provider in London and Manchester placing care assistants in residential homes.",
  },
  {
    id: "WM-EMP-0006", name: "Rising Sun Logistics K.K.", country: "Japan", city: "Osaka", region: "japan",
    sector: "driver", verified: true, licenseNo: "JP-MOL-3390021", placements: 64, rating: 4.5, since: 2024,
    about: "Osaka logistics firm hiring delivery and forklift drivers under the Specified Skilled Worker program.",
  },
  {
    id: "WM-EMP-0007", name: "Maple Care Homes Ltd.", country: "Canada", city: "Vancouver", region: "canada",
    sector: "healthcare", verified: true, licenseNo: "CA-LMIA-7782214", placements: 141, rating: 4.8, since: 2023,
    about: "Toronto and Vancouver care homes hiring nurses and personal support workers with LMIA-backed permits.",
  },
  {
    id: "WM-EMP-0008", name: "BlueLine Hotels International", country: "United States", city: "Houston, TX", region: "usa",
    sector: "hospitality", verified: true, licenseNo: "US-DOL-H2B-9931", placements: 52, rating: 4.3, since: 2024,
    about: "Houston, TX hotel chain hiring housekeepers and front-desk agents under the H-2B seasonal program.",
  },
  {
    id: "WM-EMP-0009", name: "Sunfield Farms Ltd.", country: "Kenya", city: "Naivasha", region: "local",
    sector: "agriculture", verified: true, licenseNo: "NCA-KE-8890", placements: 203, rating: 4.5, since: 2022,
    about: "Naivasha flower and vegetable farms; supervisors and packhouse leads, housing on site.",
  },
  {
    id: "WM-EMP-0010", name: "Petrofield Energy Services", country: "United Arab Emirates", city: "Abu Dhabi", region: "gulf",
    sector: "engineering", verified: true, licenseNo: "UAE-AD-445190", placements: 87, rating: 4.7, since: 2023,
    about: "Abu Dhabi oil & gas services contractor hiring civil engineers and site supervisors.",
  },
  {
    id: "WM-EMP-0011", name: "Casa Verde Domestic Services", country: "Kuwait", city: "Kuwait City", region: "gulf",
    sector: "domestic", verified: true, licenseNo: "KWT-MOI-1123", placements: 231, rating: 4.4, since: 2022,
    about: "Kuwait City agency placing live-in domestic workers with vetted sponsor families.",
  },
  {
    id: "WM-EMP-0012", name: "TechBridge Africa", country: "Kenya", city: "Nairobi", region: "local",
    sector: "it", verified: true, licenseNo: "BR-KE-774410", placements: 118, rating: 4.6, since: 2023,
    about: "Nairobi software house hiring junior developers and QA analysts; remote-friendly after probation.",
  },
  {
    id: "WM-EMP-0013", name: "NorthStar Distribution Inc.", country: "Canada", city: "Toronto", region: "canada",
    sector: "factory", verified: true, licenseNo: "CA-LMIA-5590034", placements: 73, rating: 4.5, since: 2024,
    about: "Toronto warehouse operator hiring packers and sorters with a path to permanent residency.",
  },
  {
    id: "WM-EMP-0014", name: "Coast Retail Group", country: "Kenya", city: "Mombasa", region: "local",
    sector: "sales", verified: true, licenseNo: "BR-KE-662108", placements: 154, rating: 4.2, since: 2023,
    about: "Mombasa retail chain hiring sales associates across 9 stores on the Coast.",
  },
  {
    id: "WM-EMP-0015", name: "Rhein Pflege GmbH", country: "Germany", city: "Düsseldorf", region: "europe",
    sector: "healthcare", verified: true, licenseNo: "DE-BA-PFL-22871", placements: 58, rating: 4.7, since: 2024,
    about: "Elderly-care homes across North Rhine-Westphalia; recognition-pathway support and funded German A2/B1 classes.",
  },
  {
    id: "WM-EMP-0016", name: "Vistula Logistics Sp. z o.o.", country: "Poland", city: "Wrocław", region: "europe",
    sector: "factory", verified: true, licenseNo: "PL-KRAZ-19044", placements: 77, rating: 4.4, since: 2023,
    about: "Warehouse and parcel-sorting operator; single-permit work visas and shared housing near Wrocław.",
  },
  {
    id: "WM-EMP-0017", name: "Westland Greenhouse Group B.V.", country: "Netherlands", city: "Naaldwijk", region: "europe",
    sector: "agriculture", verified: true, licenseNo: "NL-SNA-50331", placements: 44, rating: 4.6, since: 2024,
    about: "Tomato and flower greenhouses in the Westland; seasonal and year-round contracts with housing included.",
  },
  {
    id: "WM-EMP-0018", name: "Mediterranea Resorts Ltd", country: "Malta", city: "St Julian's", region: "europe",
    sector: "hospitality", verified: true, licenseNo: "MT-JS-77120", placements: 39, rating: 4.5, since: 2025,
    about: "Resort group hiring housekeeping and kitchen staff; single-permit processing handled end to end.",
  },
  {
    id: "WM-EMP-0019", name: "Lone Star Elder Care LLC", country: "United States", city: "Dallas, TX", region: "usa",
    sector: "healthcare", verified: true, licenseNo: "US-DOL-PERM-4471", placements: 31, rating: 4.6, since: 2024,
    about: "Assisted-living operator sponsoring caregivers on EB-3 immigrant visas with employer-paid relocation.",
  },
  {
    id: "WM-EMP-0020", name: "Sakura Kaigo Care Co., Ltd.", country: "Japan", city: "Nagoya", region: "japan",
    sector: "healthcare", verified: true, licenseNo: "JP-SSW-KAIGO-2203", placements: 46, rating: 4.8, since: 2023,
    about: "Nursing-care (kaigo) homes hiring under the Specified Skilled Worker visa; Japanese N4 classes funded.",
  },
  {
    id: "WM-EMP-0021", name: "Thames Valley Hospitality Ltd", country: "United Kingdom", city: "Reading", region: "uk",
    sector: "hospitality", verified: true, licenseNo: "UK-SL-OXR-3301", placements: 41, rating: 4.4, since: 2025,
    about: "Hotel and catering group with a Home Office sponsor licence for chefs and front-of-house staff.",
  },
];

export function employerById(id: string): Employer | undefined {
  return EMPLOYERS.find((e) => e.id === id);
}
