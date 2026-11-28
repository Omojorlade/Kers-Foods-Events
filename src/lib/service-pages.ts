export type ServiceId = "catering" | "event-decoration" | "rentals";

export type ServicePageConfig = {
  id: ServiceId;
  eyebrow: string;
  heading: string;
  introduction: string;
  imageFallback: string;
  imageAlt: string;
  highlights: { title: string; detail: string }[];
  steps: { title: string; description: string }[];
  examples: string[];
  quoteHint: string;
};

export const SERVICE_PAGES: Record<ServiceId, ServicePageConfig> = {
  catering: {
    id: "catering",
    eyebrow: "KERS • FOOD & HOSPITALITY",
    heading: "Catering that brings people together.",
    introduction:
      "From intimate family gatherings to larger celebrations, we help you plan a delicious, thoughtfully presented menu. Tell us about your event and we'll prepare a personalised quotation.",
    imageFallback: "/images/catering.svg",
    imageAlt: "Catering presentation by KERS Foods & Events",
    highlights: [
      { title: "Made for your occasion", detail: "Menus and serving arrangements tailored to your event." },
      { title: "Flexible guest numbers", detail: "Discuss the number of guests and the style of service you need." },
      { title: "UK-wide enquiries", detail: "Location, delivery and setup are considered in your quotation." },
    ],
    steps: [
      { title: "Share your event", description: "Tell us the date, location, guest count and food preferences." },
      { title: "Receive a quotation", description: "We confirm menu availability, quantities and any delivery or service charges." },
      { title: "Confirm the details", description: "We'll agree arrangements with you before the booking proceeds." },
    ],
    examples: ["Birthday parties", "Wedding receptions", "Corporate gatherings", "Family celebrations"],
    quoteHint: "Catering",
  },
  "event-decoration": {
    id: "event-decoration",
    eyebrow: "KERS • EVENT STYLING",
    heading: "Beautiful spaces for memorable celebrations.",
    introduction:
      "Tell us your vision and we'll discuss a decoration package for your occasion, from an elegant, understated look to a statement celebration. Every quotation reflects your venue and requirements.",
    imageFallback: "/images/decor.svg",
    imageAlt: "Elegant event decoration arranged for a celebration",
    highlights: [
      { title: "Personalised styling", detail: "Discuss colours, theme, focal points and the atmosphere you want." },
      { title: "Venue-aware planning", detail: "We consider room layout, access times and installation requirements." },
      { title: "One point of contact", detail: "Combine decoration with food or equipment hire in one enquiry." },
    ],
    steps: [
      { title: "Describe your vision", description: "Share inspiration, theme, date and venue information." },
      { title: "Review the proposal", description: "We'll discuss options, availability, setup and collection requirements." },
      { title: "Agree the arrangements", description: "We finalise the styling details before confirming the booking." },
    ],
    examples: ["Weddings & receptions", "Milestone birthdays", "Baby showers", "Corporate occasions"],
    quoteHint: "Event Decoration",
  },
  rentals: {
    id: "rentals",
    eyebrow: "KERS • EQUIPMENT & HIRE",
    heading: "The essentials for events of every size.",
    introduction:
      "Planning an event is easier when the practical details are covered. Enquire about chairs, tables, marquees and other event equipment, with transport and setup assessed for your venue.",
    imageFallback: "/images/rentals.svg",
    imageAlt: "Tables, chairs and equipment arranged for an event",
    highlights: [
      { title: "Flexible equipment hire", detail: "Discuss item types, quantities and your event layout." },
      { title: "Delivery & collection", detail: "Transport, installation and collection are quoted for your location." },
      { title: "Combined event planning", detail: "Request hire alongside decoration or catering where suitable." },
    ],
    steps: [
      { title: "List what you need", description: "Tell us which items you need, quantities and your event date." },
      { title: "Check availability", description: "We confirm equipment availability and logistical requirements." },
      { title: "Receive your quotation", description: "The owner confirms the hire, transport, setup and collection charges." },
    ],
    examples: ["Chairs & tables", "Marquees", "Event furniture", "Other event equipment"],
    quoteHint: "Rentals & Hire",
  },
};
