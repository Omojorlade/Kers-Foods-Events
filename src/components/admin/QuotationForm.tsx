
"use client";

import { useActionState, useState } from "react";
import {
  saveQuotationDraft,
  type QuoteActionState,
} from "@/app/admin/quotations/actions";

export type QuoteItem = {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number | null;
};

export type DraftQuote = {
  items: {
    product_id: string;
    unit_price_pence: number | null;
  }[];
  delivery_charge_pence: number;
  setup_charge_pence: number;
  other_charge_pence: number;
  discount_pence: number;
  notes: string | null;
  status: string;
};

type Props = {
  orderId: string;
  items: QuoteItem[];
  existingQuote: DraftQuote | null;
};

const money = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

const initialState: QuoteActionState = {
  error: "",
  success: "",
};

function pounds(pence: number) {
  return (pence / 100).toFixed(2);
}

function previewPence(value: string): number | null {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(value)) {
    return null;
  }

  return Math.round(Number(value) * 100);
}

export default function QuotationForm({
  orderId,
  items,
  existingQuote,
}: Props) {
  const [state, formAction, pending] =
    useActionState(saveQuotationDraft, initialState);

  const [prices, setPrices] = useState<Record<string, string>>(
    () =>
      Object.fromEntries(
        items.map((item) => {
          const saved = existingQuote?.items.find(
            (entry) => entry.product_id === item.product_id
          );

          const price =
            saved !== undefined
              ? saved.unit_price_pence === null
                ? ""
                : pounds(saved.unit_price_pence)
              : item.unit_price === null
                ? ""
                : Number(item.unit_price).toFixed(2);

          return [item.product_id, price];
        })
      )
  );

  const [delivery, setDelivery] = useState(
    pounds(existingQuote?.delivery_charge_pence ?? 0)
  );
  const [setup, setSetup] = useState(
    pounds(existingQuote?.setup_charge_pence ?? 0)
  );
  const [other, setOther] = useState(
    pounds(existingQuote?.other_charge_pence ?? 0)
  );
  const [discount, setDiscount] = useState(
    pounds(existingQuote?.discount_pence ?? 0)
  );
  const [notes, setNotes] = useState(
    existingQuote?.notes ?? ""
  );

  const unpricedCount = items.filter(
    (item) =>
      previewPence(prices[item.product_id] ?? "") === null
  ).length;

  const subtotal = items.reduce((sum, item) => {
    const price = previewPence(
      prices[item.product_id] ?? ""
    );

    return sum + (price ?? 0) * item.quantity;
  }, 0);

  const chargesValid = [
    delivery,
    setup,
    other,
    discount,
  ].every((value) => previewPence(value) !== null);

  const total =
    subtotal +
    (previewPence(delivery) ?? 0) +
    (previewPence(setup) ?? 0) +
    (previewPence(other) ?? 0) -
    (previewPence(discount) ?? 0);

  const locked =
    existingQuote !== null &&
    existingQuote.status !== "draft";

  const chargeFields = [
    {
      label: "Delivery charge (£)",
      name: "delivery",
      value: delivery,
      setValue: setDelivery,
    },
    {
      label: "Setup charge (£)",
      name: "setup",
      value: setup,
      setValue: setSetup,
    },
    {
      label: "Other charges (£)",
      name: "other",
      value: other,
      setValue: setOther,
    },
    {
      label: "Discount (£)",
      name: "discount",
      value: discount,
      setValue: setDiscount,
    },
  ];

  return (
    <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
      <h2 className="font-serif text-2xl text-[#103F32]">
        Prepare Quotation
      </h2>

      <p className="mt-2 text-sm text-gray-600">
        Published prices are prefilled. For price-on-request
        products, enter a price when available or leave
        the field blank to save an incomplete draft.
      </p>

      {locked ? (
        <p className="mt-5 rounded-lg bg-[#F8F5ED] p-4">
          This quotation can no longer be edited as a draft.
        </p>
      ) : (
        <form action={formAction} className="mt-6 space-y-6">
          <input
            type="hidden"
            name="orderId"
            value={orderId}
          />

          <div className="space-y-4">
            {items.map((item) => {
              const value = prices[item.product_id] ?? "";
              const price = previewPence(value);

              return (
                <div
                  key={item.product_id}
                  className="grid gap-4 border-b pb-5 sm:grid-cols-[1fr_160px_150px] sm:items-end"
                >
                  <div>
                    <p className="font-semibold text-[#103F32]">
                      {item.product_name}
                    </p>

                    <p className="mt-1 text-sm text-gray-600">
                      Quantity: {item.quantity}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {item.unit_price === null
                        ? "Originally price on request"
                        : `Order price: ${money.format(
                            Number(item.unit_price)
                          )} each`}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor={`price_${item.product_id}`}
                      className="block text-sm font-medium"
                    >
                      Unit price (£)
                    </label>

                    <input
                      id={`price_${item.product_id}`}
                      name={`price_${item.product_id}`}
                      type="number"
                      min="0"
                      max="9999999.99"
                      step="0.01"
                      placeholder="To be confirmed"
                      value={value}
                      onChange={(event) =>
                        setPrices((previous) => ({
                          ...previous,
                          [item.product_id]:
                            event.target.value,
                        }))
                      }
                      className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-gray-600">
                      Line total
                    </p>
                    <p className="mt-2 font-semibold text-[#103F32]">
                      {price === null
                        ? "To be confirmed"
                        : money.format(
                            (price * item.quantity) / 100
                          )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {chargeFields.map((field) => (
              <div key={field.name}>
                <label
                  htmlFor={field.name}
                  className="block text-sm font-medium text-[#103F32]"
                >
                  {field.label}
                </label>

                <input
                  id={field.name}
                  name={field.name}
                  type="number"
                  min="0"
                  max="9999999.99"
                  step="0.01"
                  required
                  value={field.value}
                  onChange={(event) =>
                    field.setValue(event.target.value)
                  }
                  className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3"
                />
              </div>
            ))}
          </div>

          <div>
            <label
              htmlFor="quote-notes"
              className="block font-semibold text-[#103F32]"
            >
              Quotation Notes / Terms
            </label>

            <textarea
              id="quote-notes"
              name="notes"
              rows={4}
              maxLength={2000}
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value)
              }
              placeholder="Availability, delivery arrangements, payment terms..."
              className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3"
            />
          </div>

          <div className="rounded-xl bg-[#F8F5ED] p-5">
            <div className="flex justify-between gap-4">
              <span>Known product subtotal</span>
              <strong>{money.format(subtotal / 100)}</strong>
            </div>

            <div className="mt-4 flex justify-between gap-4 border-t pt-4">
              <span className="font-semibold">
                {unpricedCount > 0
                  ? "Known amount so far"
                  : "Draft quotation total"}
              </span>

              <strong className="text-xl text-[#103F32]">
                {total < 0 || !chargesValid
                  ? "Check amounts"
                  : money.format(total / 100)}
              </strong>
            </div>

            {unpricedCount > 0 && (
              <p
                className="mt-4 text-sm font-medium text-amber-800"
                role="status"
              >
                {unpricedCount} product
                {unpricedCount === 1 ? "" : "s"} still
                require pricing. This is not the final
                quotation amount.
              </p>
            )}

            {unpricedCount === 0 && (
              <p className="mt-4 text-sm text-[#103F32]">
                All products have prices. The quotation
                can be reviewed before sending.
              </p>
            )}
          </div>

          {state.error && (
            <p role="alert" className="text-sm text-red-700">
              {state.error}
            </p>
          )}

          {state.success && (
            <p
              role="status"
              className="text-sm text-green-800"
            >
              {state.success}
            </p>
          )}

          <button
            type="submit"
            disabled={pending || total < 0 || !chargesValid}
            className="rounded-lg bg-[#103F32] px-6 py-3 font-semibold text-white hover:bg-[#205646] disabled:opacity-60"
          >
            {pending
              ? "Saving Draft..."
              : "Save Quotation Draft"}
          </button>

          <p className="text-xs text-gray-500">
            Saving does not send the quotation, confirm
            the order or collect payment.
          </p>
        </form>
      )}
    </section>
  );
}
