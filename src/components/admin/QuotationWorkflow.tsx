"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  finaliseQuotation,
  confirmQuotationSent,
  type FinaliseState,
} from "@/app/admin/quotations/finalise-actions";

type QuoteItem = {
  product_name: string;
  quantity: number;
  unit_price_pence: number | null;
  line_total_pence: number | null;
};

type Props = {
  orderId: string;
  customerName: string;
  customerPhone: string;
  status: string;
  items: QuoteItem[];
  totalPence: number;
  expiresOn: string | null;
  paymentTerms: string | null;
  paymentMethod: string | null;
  bankName: string | null;
  accountName: string | null;
  sortCode: string | null;
  accountNumber: string | null;
  businessPayment: {
  payment_method: string;
  bank_name: string | null;
  account_name: string | null;
  sort_code: string | null;
  account_number: string | null;
} | null;
};

const initialState: FinaliseState = { error: "", success: "" };
const gbp = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

function whatsappNumber(phone: string): string | null {
  let number = phone.replace(/[^\d+]/g, "");
  if (number.startsWith("+")) {
    number = number.slice(1);
  } else if (number.startsWith("00")) {
    number = number.slice(2);
  } else if (number.startsWith("0")) {
    number = `44${number.slice(1)}`;
  }
  return /^\d{8,15}$/.test(number) ? number : null;
}

const fieldClass =
  "mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:outline-2 focus:outline-[#103F32]";
const labelClass = "block text-sm font-semibold text-[#103F32]";

export default function QuotationWorkflow({
  orderId,
  customerName,
  customerPhone,
  status,
  items,
  totalPence,
  expiresOn,
  paymentTerms,
  paymentMethod,
  bankName,
  accountName,
  sortCode,
  accountNumber,
  businessPayment,
}: Props) {
  const router = useRouter();
  const [finaliseState, finaliseAction, finalising] =
    useActionState(finaliseQuotation, initialState);
  const [sentState, sentAction, confirming] =
    useActionState(confirmQuotationSent, initialState);
  const [copied, setCopied] = useState(false);


  useEffect(() => {
    if (finaliseState.success || sentState.success) router.refresh();
  }, [finaliseState.success, sentState.success, router]);

  const message = [
    `Hello ${customerName},`,
    "",
    "KERS Foods & Events — Quotation",
    `Request Reference: ${orderId}`,
    "",
    "Products:",
    ...items.map((item) =>
      `${item.product_name} × ${item.quantity}: ${
        item.line_total_pence === null
          ? "To be confirmed"
          : gbp.format(item.line_total_pence / 100)
      }`
    ),
    "",
    `Quotation Total: ${gbp.format(totalPence / 100)}`,
    `Valid Until: ${expiresOn ?? "To be confirmed"}`,
    "",
    "Payment Terms:",
    paymentTerms ?? "To be confirmed",
    "",
    "Payment Details:",
    ...(paymentMethod === "bank_transfer"
      ? [
          `Bank: ${bankName ?? ""}`,
          `Account Name: ${accountName ?? ""}`,
          `Sort Code: ${sortCode ?? ""}`,
          `Account Number: ${accountNumber ?? ""}`,
          `Payment Reference: ${orderId}`,
        ]
      : ["Payment arrangements to be confirmed directly."]),
    "",
    "Please review this quotation and let us know whether you accept.",
    "No online payment is required.",
    "",
    "Thank you,",
    "KERS Foods & Events",
  ].join("\n");

  const number = whatsappNumber(customerPhone);
  const whatsappUrl =
    number && status === "ready"
      ? `https://wa.me/${number}?text=${encodeURIComponent(message)}`
      : null;

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (status === "sent") {
    return (
      <section className="mt-8 rounded-xl bg-[#E8F2EB] p-6">
        <h2 className="font-serif text-xl text-[#103F32]">Quotation Sent</h2>
        <p className="mt-3 text-sm text-[#103F32]">
          The owner has recorded this quotation as sent. The order request
          is now marked Quoted.
        </p>
        <p className="mt-2 text-sm text-gray-700">
          This quotation is locked against draft edits.
        </p>
      </section>
    );
  }

  if (status === "draft") {
    return (
      <section className="mt-8 rounded-xl border border-[#C8A86B] p-6">
        <h2 className="font-serif text-2xl text-[#103F32]">
          Finalise Quotation
        </h2>
        <p className="mt-3 text-sm text-gray-700">
          Check the quotation above before finalising. All product prices
          must be confirmed.
        </p>
        <form action={finaliseAction} className="mt-6 space-y-6">
          <input type="hidden" name="orderId" value={orderId} />

          <div>
            <label htmlFor="quote-expiry" className={labelClass}>
              Quotation Expiry Date *
            </label>
            <input
              id="quote-expiry"
              name="expiresOn"
              type="date"
              required
              className={fieldClass}
            />
          </div>

          <div className="space-y-5 border-t border-gray-200 pt-6">
            <h3 className="font-serif text-xl text-[#103F32]">
              Payment Information
            </h3>

            {!businessPayment ? (
              <p role="alert" className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
                Bank settings have not been saved. Open Admin → Business Settings
                and configure the payment details before finalising.
              </p>
            ) : (
              <>
                <div>
                  <p className={labelClass}>Payment Method</p>
                  <p className="mt-2 rounded-lg bg-[#F8F5ED] px-4 py-3 text-sm">
                    {businessPayment.payment_method === "bank_transfer"
                      ? "Bank Transfer"
                      : "Payment Arranged Separately"}
                  </p>
                </div>

                {businessPayment.payment_method === "bank_transfer" && (
                  <fieldset className="rounded-lg border border-gray-200 p-4">
                    <legend className="px-2 font-serif text-lg text-[#103F32]">
                      Bank Transfer Details
                    </legend>
                    <dl className="grid gap-5 sm:grid-cols-2">
                      {[
                        ["Bank Name", businessPayment.bank_name],
                        ["Account Holder", businessPayment.account_name],
                        ["Sort Code", businessPayment.sort_code?.replace(
                          /^(\d{2})(\d{2})(\d{2})$/,
                          "$1-$2-$3"
                        )],
                        ["Account Number", businessPayment.account_number],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <dt className={labelClass}>{label}</dt>
                          <dd className="mt-2 rounded-lg bg-[#F8F5ED] px-4 py-3 text-sm">
                            {value || "Not configured"}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-4 text-xs text-gray-600">
                      Read-only details from Business Settings. Check the account
                      carefully before finalising.
                    </p>
                  </fieldset>
                )}
              </>
            )}

            <div>
              <label htmlFor="payment-terms" className={labelClass}>
                Payment Terms *
              </label>
              <textarea
                id="payment-terms"
                name="paymentTerms"
                required
                minLength={5}
                maxLength={1000}
                rows={4}
                placeholder="Deposit requirements, deadlines, balance and booking conditions..."
                className={fieldClass}
              />
            </div>
          </div>

          {finaliseState.error && (
            <p role="alert" className="text-sm text-red-700">
              {finaliseState.error}
            </p>
          )}
          {finaliseState.success && (
            <p role="status" className="text-sm text-green-800">
              {finaliseState.success}
            </p>
          )}
          <button
            type="submit"
            disabled={finalising || !businessPayment || (businessPayment.payment_method === "bank_transfer" && (!businessPayment.bank_name || !businessPayment.account_name || !/^\d{6}$/.test(businessPayment.sort_code ?? "") || !/^\d{8}$/.test(businessPayment.account_number ?? "")))}
            className="rounded-lg bg-[#103F32] px-6 py-3 font-semibold text-white disabled:opacity-60"
          >
            {finalising ? "Finalising..." : "Finalise Quotation"}
          </button>
          <p className="text-xs text-gray-600">
            Finalising locks the draft. It does not send the quotation or
            confirm an order.
          </p>
        </form>
      </section>
    );
  }

  if (status !== "ready") return null;

  return (
    <section className="mt-8 rounded-xl border border-[#C8A86B] p-6">
      <h2 className="font-serif text-2xl text-[#103F32]">
        Share Quotation with Customer
      </h2>
      <p className="mt-3 text-sm text-gray-700">
        Your quotation is finalised. Send the prepared message using
        WhatsApp, or copy it for another communication channel.
      </p>
      {whatsappUrl ? (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 block rounded-lg bg-[#16803C] px-6 py-4 text-center font-semibold text-white"
        >
          Open Customer WhatsApp
        </a>
      ) : (
        <p className="mt-4 text-sm text-amber-800">
          The customer phone number cannot be used for a WhatsApp link.
          Verify it before sharing.
        </p>
      )}
      <button
        type="button"
        onClick={copyMessage}
        className="mt-3 w-full rounded-lg border border-[#103F32] px-6 py-3 font-semibold text-[#103F32]"
      >
        {copied ? "Message Copied" : "Copy Quotation Message"}
      </button>
      <p className="mt-3 text-xs text-gray-600">
        WhatsApp opens with a prepared message. You must press Send inside
        WhatsApp to deliver it.
      </p>
      <div className="mt-8 border-t pt-6">
        <h3 className="font-semibold text-[#103F32]">
          Confirm Quotation Was Sent
        </h3>
        <form action={sentAction} className="mt-4">
          <input type="hidden" name="orderId" value={orderId} />
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="confirmed"
              value="yes"
              required
              className="mt-1"
            />
            <span>
              I confirm that I have actually sent this quotation to the customer.
            </span>
          </label>
          {sentState.error && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {sentState.error}
            </p>
          )}
          {sentState.success && (
            <p role="status" className="mt-4 text-sm text-green-800">
              {sentState.success}
            </p>
          )}
          <button
            type="submit"
            disabled={confirming}
            className="mt-5 rounded-lg bg-[#103F32] px-6 py-3 font-semibold text-white disabled:opacity-60"
          >
            {confirming ? "Updating..." : "Mark Quotation as Sent"}
          </button>
        </form>
      </div>
    </section>
  );
}
