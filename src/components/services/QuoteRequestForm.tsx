
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

import {
  useEnquiryBasket,
  enquirySummary,
} from "@/lib/enquiry-basket";

import {
  QUOTE_SERVICES,
  WHATSAPP_NUMBER,
  createQuoteWhatsAppUrl,
} from "@/lib/quote-request";

type Props = {
  mode: "quote" | "event";
  initialService?: string;
  initialRentalItem?: string;
};

const field =
  "w-full rounded-lg border border-[#D6CCBA] bg-white px-3 py-3 text-sm text-[#262626] focus:border-[#103F32] focus:outline-none focus:ring-2 focus:ring-[#C8A86B]/50";

export default function QuoteRequestForm({
  mode,
  initialService = "",
  initialRentalItem = "",
}: Props) {
  // Read selected equipment and food items from basket
  const basket = useEnquiryBasket();

  const [services, setServices] = useState<string[]>(
    QUOTE_SERVICES.includes(
      initialService as (typeof QUOTE_SERVICES)[number]
    )
      ? [initialService]
      : []
  );

  const [error, setError] = useState("");

  // Services represented by items in the basket
  const basketServices = new Set<string>();

  if (basket.some((item) => item.kind === "rental")) {
    basketServices.add("Rentals & Hire");
  }

  if (basket.some((item) => item.kind === "food")) {
    basketServices.add("Pastries & Bakes");
  }

  // Combine manually selected services with basket services
  const selectedServices = Array.from(
    new Set([...services, ...basketServices])
  );

  function toggleService(service: string) {
    setServices((previous) =>
      previous.includes(service)
        ? previous.filter((item) => item !== service)
        : [...previous, service]
    );
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (selectedServices.length === 0) {
      setError(
        "Please select at least one service or add items to your enquiry basket."
      );
      return;
    }

    if (!WHATSAPP_NUMBER) {
      setError(
        "The KERS WhatsApp number is not configured."
      );
      return;
    }

    const data = new FormData(event.currentTarget);

    const get = (name: string) =>
      String(data.get(name) ?? "").trim();

    // Combine basket items into one quotation request
    const selectedItems = basket.length
      ? enquirySummary(basket)
      : "";

    const customerDetails = get("details");

    // Avoid duplicating a rental item already in the basket
    const extraRentalItem =
      initialRentalItem &&
      basket.length === 0
        ? `\nRental equipment requested: ${initialRentalItem}`
        : "";

    const combinedDetails = [
      customerDetails,
      extraRentalItem,
      selectedItems
        ? `\nSELECTED ITEMS AND QUANTITIES:\n${selectedItems}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    const url = createQuoteWhatsAppUrl({
      enquiryType:
        mode === "event"
          ? "Event planning"
          : "Service quotation",

      name: get("name"),
      email: get("email"),
      phone: get("phone"),
      eventDate: get("eventDate"),
      location: get("location"),
      guestCount: get("guestCount"),
      services: selectedServices,
      details: combinedDetails,
      budget: get("budget"),
      preferredContact: get("preferredContact"),
    });

    // Customer must press Send in WhatsApp.
    // No server-side order is created here.
    window.location.assign(url);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-5 rounded-2xl border border-[#E9E2D5] bg-white p-5 shadow-sm sm:p-8"
    >
      {/* SELECTED ENQUIRY ITEMS */}
      {basket.length > 0 && (
        <section className="rounded-xl border border-[#C8A86B] bg-[#F8F5ED] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl text-[#103F32]">
              Your Selected Items
            </h2>

            <span className="rounded-full bg-[#103F32] px-3 py-1 text-xs font-semibold text-white">
              {basket.length}{" "}
              {basket.length === 1 ? "item" : "items"}
            </span>
          </div>

          <p className="mt-2 text-sm text-gray-600">
            These items will be included automatically
            in your quotation request.
          </p>

          <div className="mt-4 space-y-3">
            {basket.map((item) => (
              <div
                key={`${item.kind}:${item.id}`}
                className="flex items-start justify-between gap-4 rounded-lg bg-white p-3"
              >
                <div>
                  <p className="font-semibold text-[#103F32]">
                    {item.name}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {item.category}
                  </p>
                </div>

                <span className="shrink-0 text-sm font-semibold text-[#103F32]">
                  Qty: {item.quantity}
                </span>
              </div>
            ))}
          </div>

          <Link
            href="/enquiry-basket"
            className="mt-4 inline-block text-sm font-semibold text-[#103F32] underline"
          >
            Edit selected items and quantities
          </Link>
        </section>
      )}

      {/* CUSTOMER INFORMATION */}
      <div className="grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold text-[#103F32]">
          Full name *
          <input
            name="name"
            required
            autoComplete="name"
            maxLength={120}
            className={field}
            placeholder="Your name"
          />
        </label>

        <label className="grid gap-2 text-sm font-semibold text-[#103F32]">
          Email address *
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            maxLength={200}
            className={field}
            placeholder="you@example.com"
          />
        </label>

        <label className="grid gap-2 text-sm font-semibold text-[#103F32]">
          Phone number *
          <input
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            maxLength={40}
            className={field}
            placeholder="Your contact number"
          />
        </label>

        <label className="grid gap-2 text-sm font-semibold text-[#103F32]">
          Event date
          <input
            name="eventDate"
            type="date"
            className={field}
          />
        </label>

        <label className="grid gap-2 text-sm font-semibold text-[#103F32]">
          Event location / postcode *
          <input
            name="location"
            required
            maxLength={200}
            className={field}
            placeholder="Town, venue or postcode"
          />
        </label>

        <label className="grid gap-2 text-sm font-semibold text-[#103F32]">
          Estimated guest count
          <input
            name="guestCount"
            type="number"
            min="1"
            max="100000"
            className={field}
            placeholder="e.g. 80"
          />
        </label>
      </div>

      {/* SERVICES REQUIRED */}
      <fieldset>
        <legend className="mb-3 text-sm font-bold text-[#103F32]">
          Services required *
        </legend>

        <div className="grid gap-3 sm:grid-cols-2">
          {QUOTE_SERVICES.map((service) => {
            const includedByBasket =
              basketServices.has(service);

            return (
              <label
                key={service}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#E9E2D5] bg-[#F8F5ED] px-4 py-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={selectedServices.includes(service)}
                  disabled={includedByBasket}
                  onChange={() => toggleService(service)}
                  className="h-4 w-4 accent-[#103F32]"
                />

                <span>
                  {service}

                  {includedByBasket && (
                    <span className="ml-2 text-xs text-[#98722D]">
                      (In basket)
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>

        <p className="mt-2 text-xs text-gray-500">
          Services included in your enquiry basket are
          automatically selected. To remove them, edit
          your enquiry basket.
        </p>
      </fieldset>

      {/* BUDGET AND CONTACT */}
      <div className="grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold text-[#103F32]">
          Indicative budget (optional)
          <input
            name="budget"
            maxLength={80}
            className={field}
            placeholder="e.g. £500–£1,000"
          />
        </label>

        <label className="grid gap-2 text-sm font-semibold text-[#103F32]">
          Preferred contact method
          <select
            name="preferredContact"
            defaultValue="WhatsApp"
            className={field}
          >
            <option>WhatsApp</option>
            <option>Phone call</option>
            <option>Email</option>
          </select>
        </label>
      </div>

      {/* ADDITIONAL REQUIREMENTS */}
      <label className="grid gap-2 text-sm font-semibold text-[#103F32]">
        Tell us about your plans *
        <textarea
          name="details"
          required
          minLength={10}
          maxLength={3000}
          rows={6}
          defaultValue={
            initialRentalItem && basket.length === 0
              ? `I would like to hire: ${initialRentalItem}.\nQuantity required: \nHire date / duration: \nOther requirements: `
              : ""
          }
          className={field}
          placeholder="Describe your celebration, food preferences, decoration theme, rental requirements, venue access, setup needs, and anything else KERS should know."
        />
      </label>

      {/* FORM ERRORS */}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800"
        >
          {error}
        </p>
      )}

      {/* SUBMISSION INFORMATION */}
      <p className="text-sm leading-6 text-gray-600">
        Clicking below opens WhatsApp with your combined
        enquiry prepared.{" "}
        <strong>
          Review and press Send in WhatsApp
        </strong>{" "}
        to submit it to KERS.
        This is not a confirmed booking or payment.
        KERS will review availability, prices,
        delivery, setup and collection charges.
      </p>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="submit"
          className="button button-gold"
        >
          Continue to WhatsApp →
        </button>

        <span className="text-xs text-gray-500">
          * Required fields
        </span>
      </div>
    </form>
  );
}
