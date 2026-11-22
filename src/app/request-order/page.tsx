
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useBasket } from "@/hooks/useBasket";

type FulfilmentType = "delivery" | "collection";

const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_KERS_WHATSAPP_NUMBER ?? "";

type SubmittedRequest = {
  id: string;
  whatsappUrl: string;
};

export default function RequestOrderPage() {
  const { items, clearBasket } = useBasket();

  // Customer details
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // Delivery details
  const [fulfilment, setFulfilment] =
    useState<FulfilmentType>("delivery");

  const [address, setAddress] = useState("");
  const [postcode, setPostcode] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [notes, setNotes] = useState("");
  const [privacyAccepted, setPrivacyAccepted] =
    useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedRequest, setSubmittedRequest] =
    useState<SubmittedRequest | null>(null);

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting || items.length === 0) {
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      // Submit only product IDs and quantities.
      // Product prices are verified by the server.
      const response = await fetch("/api/order-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: name.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),

          fulfilmentType: fulfilment,

          deliveryAddress:
            fulfilment === "delivery" ? address.trim() : "",

          deliveryPostcode:
            fulfilment === "delivery" ? postcode.trim() : "",

          preferredDate,
          customerNotes: notes.trim(),
          privacyAccepted,

          items: items.map((item) => ({
            id: item.id,
            quantity: item.quantity,
          })),
        }),
      });

      const result: {
        success?: boolean;
        requestId?: string;
        error?: string;
      } = await response.json();

      if (!response.ok || !result.success || !result.requestId) {
        throw new Error(
          result.error || "Unable to submit your request."
        );
      }

      // Prepare WhatsApp details BEFORE clearing the basket.
      const productSummary = items
        .map(
          (item) =>
            `• ${item.name} × ${item.quantity}`
        )
        .join("\n");

      const message = [
        "Hello KERS Foods & Events,",
        "",
        "I have submitted an order request through your website.",
        "",
        `Order Reference: ${result.requestId}`,
        "",
        "Requested Products:",
        productSummary,
        "",
        `Preferred Date: ${preferredDate}`,
        `Fulfilment: ${
          fulfilment === "delivery"
            ? "Delivery"
            : "Collection"
        }`,
        "",
        "Please confirm availability, pricing and any additional charges.",
        "",
        "Thank you.",
      ].join("\n");


      const whatsappNumber = WHATSAPP_NUMBER.replace(/\D/g, "");

      const whatsappUrl = whatsappNumber
        ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
        : "";  

      setSubmittedRequest({
        id: result.requestId,
        whatsappUrl,
      });

      // Clear only when the API has saved the request.
      clearBasket();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // SUCCESS SCREEN
  if (submittedRequest) {
    return (
      <main className="min-h-screen bg-[#F8F5ED] px-5 py-20">
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 text-center shadow-sm sm:p-10">
          <div
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F2EB] text-3xl text-[#103F32]"
            aria-hidden="true"
          >
            ✓
          </div>

          <h1 className="mt-6 font-serif text-3xl text-[#103F32]">
            Request Received
          </h1>

          <p className="mt-4 text-gray-700">
            Thank you for contacting KERS Foods & Events.
            Your order request has been saved successfully.
          </p>

          <div className="mt-6 rounded-lg bg-[#F8F5ED] p-4">
            <p className="text-sm font-medium text-[#103F32]">
              Request Reference
            </p>

            <p className="mt-2 break-all text-sm text-gray-700">
              {submittedRequest.id}
            </p>
          </div>

          <p className="mt-6 text-gray-700">
            This is not a confirmed order. KERS will
            review your request and contact you to
            confirm availability, prices and any
            applicable delivery or setup charges.
          </p>

          {/* WhatsApp notification */}
          <section className="mt-8 rounded-xl bg-[#E8F2EB] p-6">
            <h2 className="font-serif text-xl text-[#103F32]">
              One More Step — Notify KERS
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-gray-700">
              Your order request has already been saved.
              {submittedRequest.whatsappUrl
                ? " You can also send the prepared WhatsApp message to notify KERS directly."
                : " KERS will review your request and contact you."}
            </p>

            {submittedRequest.whatsappUrl && (
              <a
                href={submittedRequest.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 block rounded-lg bg-[#16803C] px-6 py-4 text-center font-semibold text-white hover:bg-[#11652F]"
              >
                Send Request via WhatsApp
              </a>
            )}

            <p className="mt-3 text-xs leading-relaxed text-gray-600">
              WhatsApp will open with your request
              details already entered. You must press
              Send in WhatsApp to deliver the message.
            </p>
          </section>

          <p className="mt-6 text-sm text-gray-600">
            Unable to use WhatsApp? Keep your request
            reference and contact KERS directly.
            Your request is already saved.
          </p>

          <Link
            href="/shop"
            className="mt-8 inline-block rounded-lg border border-[#103F32] px-6 py-3 font-medium text-[#103F32] hover:bg-[#F8F5ED]"
          >
            Return to Shop
          </Link>
        </div>
      </main>
    );
  }

  // EMPTY BASKET
  if (items.length === 0) {
    return (
      <main className="min-h-screen bg-[#F8F5ED] px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="font-serif text-3xl text-[#103F32]">
            Your basket is empty
          </h1>

          <p className="mt-4 text-gray-700">
            Please select some products before
            submitting an order request.
          </p>

          <Link
            href="/shop"
            className="mt-6 inline-block rounded-lg bg-[#103F32] px-6 py-3 text-white"
          >
            Browse Products
          </Link>
        </div>
      </main>
    );
  }

  const inputClass =
    "mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:border-[#103F32] focus:outline-2 focus:outline-[#103F32]";

  const fieldLabel =
    "block text-sm font-semibold text-[#103F32]";

  // ORDER REQUEST FORM
  return (
    <main className="min-h-screen bg-[#F8F5ED] px-5 py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/basket"
          className="text-sm font-medium text-[#103F32] underline"
        >
          ← Back to Basket
        </Link>

        <h1 className="mt-8 font-serif text-4xl text-[#103F32]">
          Submit Order Request
        </h1>

        <p className="mt-3 text-gray-700">
          Complete the form below. KERS will review
          your request before confirming any order.
          No online payment is required.
        </p>

        {/* Selected products */}
        <section className="mt-8 rounded-xl bg-white p-6">
          <h2 className="font-serif text-xl text-[#103F32]">
            Your Selections
          </h2>

          <ul className="mt-4 space-y-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex justify-between gap-4 text-sm"
              >
                <span>{item.name}</span>

                <span className="font-semibold">
                  Qty: {item.quantity}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <form
          onSubmit={submitOrder}
          className="mt-6 space-y-6 rounded-xl bg-white p-6 shadow-sm sm:p-8"
        >
          <h2 className="font-serif text-2xl text-[#103F32]">
            Customer Information
          </h2>

          <div>
            <label htmlFor="customer-name" className={fieldLabel}>
              Full Name *
            </label>

            <input
              id="customer-name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="customer-email" className={fieldLabel}>
              Email Address *
            </label>

            <input
              id="customer-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="customer-phone" className={fieldLabel}>
              Phone Number *
            </label>

            <input
              id="customer-phone"
              type="tel"
              autoComplete="tel"
              required
              minLength={7}
              maxLength={30}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className={inputClass}
            />
          </div>

          {/* Fulfilment options */}
          <fieldset className="border-t pt-6">
            <legend className="mb-4 font-serif text-xl text-[#103F32]">
              Delivery or Collection
            </legend>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="fulfilment"
                  checked={fulfilment === "delivery"}
                  onChange={() => setFulfilment("delivery")}
                />
                Delivery
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="fulfilment"
                  checked={fulfilment === "collection"}
                  onChange={() => setFulfilment("collection")}
                />
                Collection
              </label>
            </div>

            {fulfilment === "delivery" && (
              <div className="mt-5 space-y-5">
                <div>
                  <label
                    htmlFor="delivery-address"
                    className={fieldLabel}
                  >
                    Delivery Address *
                  </label>

                  <textarea
                    id="delivery-address"
                    autoComplete="street-address"
                    required
                    maxLength={500}
                    rows={3}
                    value={address}
                    onChange={(event) =>
                      setAddress(event.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="delivery-postcode"
                    className={fieldLabel}
                  >
                    Delivery Postcode *
                  </label>

                  <input
                    id="delivery-postcode"
                    autoComplete="postal-code"
                    required
                    maxLength={20}
                    value={postcode}
                    onChange={(event) =>
                      setPostcode(event.target.value)
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </fieldset>

          {/* Requested date */}
          <div>
            <label
              htmlFor="preferred-date"
              className={fieldLabel}
            >
              Preferred Order Date *
            </label>

            <input
              id="preferred-date"
              type="date"
              required
              value={preferredDate}
              onChange={(event) =>
                setPreferredDate(event.target.value)
              }
              className={inputClass}
            />

            <p className="mt-2 text-xs text-gray-600">
              All requested dates are subject
              to availability.
            </p>
          </div>

          {/* Optional notes */}
          <div>
            <label
              htmlFor="customer-notes"
              className={fieldLabel}
            >
              Additional Instructions (Optional)
            </label>

            <textarea
              id="customer-notes"
              rows={4}
              maxLength={1000}
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value)
              }
              placeholder="Event details, special requirements, dietary queries..."
              className={inputClass}
            />
          </div>

          {/* Data acknowledgement */}
          <label className="flex items-start gap-3 text-sm text-gray-700">
            <input
              type="checkbox"
              required
              checked={privacyAccepted}
              onChange={(event) =>
                setPrivacyAccepted(event.target.checked)
              }
              className="mt-1"
            />

            <span>
              I understand that KERS will use my
              contact and order details to respond
              to this request, and that submitting
              this form does not confirm an order.
            </span>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-4 text-sm text-red-800"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#103F32] px-6 py-4 font-semibold text-white hover:bg-[#205646] disabled:opacity-60"
          >
            {submitting
              ? "Submitting Request..."
              : "Submit Order Request"}
          </button>

          <p className="text-center text-xs text-gray-600">
            No online payment is taken.
            KERS will review and confirm your request.
          </p>
        </form>
      </div>
    </main>
  );
}
