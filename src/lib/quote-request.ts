export const QUOTE_SERVICES = [
  "Catering",
  "Pastries & Bakes",
  "Event Decoration",
  "Rentals & Hire",
] as const;

export type QuoteService = (typeof QUOTE_SERVICES)[number];

// Public phone number used on the existing site. Override in .env.local for changes.
// Example: NEXT_PUBLIC_KERS_WHATSAPP_NUMBER=447902030231
export const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_KERS_WHATSAPP_NUMBER || "447902030231"
).replace(/\D/g, "");

export type QuoteEnquiry = {
  enquiryType: "Service quotation" | "Event planning";
  name: string;
  email: string;
  phone: string;
  eventDate: string;
  location: string;
  guestCount: string;
  services: string[];
  details: string;
  budget: string;
  preferredContact: string;
};

export function createQuoteWhatsAppUrl(enquiry: QuoteEnquiry) {
  const lines = [
    "*KERS FOODS & EVENTS — NEW ENQUIRY*",
    `Enquiry type: ${enquiry.enquiryType}`,
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    `Phone: ${enquiry.phone}`,
    `Services: ${enquiry.services.join(", ")}`,
    `Event date: ${enquiry.eventDate || "Not confirmed"}`,
    `Location: ${enquiry.location}`,
    `Estimated guests: ${enquiry.guestCount || "Not confirmed"}`,
    `Budget: ${enquiry.budget || "Not specified"}`,
    `Preferred contact: ${enquiry.preferredContact}`,
    "",
    "*Event details*",
    enquiry.details,
    "",
    "Please confirm availability, pricing and any delivery/setup charges.",
  ];
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}
