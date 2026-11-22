
"use client";

import Link from "next/link";
import { useBasket } from "@/hooks/useBasket";

const currency = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

export default function BasketPage() {
  const {
    items,
    itemCount,
    subtotal,
    hasUnpricedItems,
    updateQuantity,
    removeItem,
    clearBasket,
  } = useBasket();

  return (
    <main className="min-h-screen bg-[#F8F5ED] px-5 py-12">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/shop"
          className="text-sm font-medium text-[#103F32] underline"
        >
          ← Continue Shopping
        </Link>

        <div className="mt-8">
          <h1 className="font-serif text-4xl text-[#103F32]">
            Your Order Basket
          </h1>

          <p className="mt-3 text-gray-600">
            Review your food and pastry selections
            before submitting an order request.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-white p-10 text-center">
            <h2 className="text-2xl font-semibold text-[#103F32]">
              Your basket is empty
            </h2>

            <p className="mt-3 text-gray-600">
              Explore our food and pastries to get started.
            </p>

            <Link
              href="/shop"
              className="mt-6 inline-block rounded-lg bg-[#103F32] px-6 py-3 text-white"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[2fr_1fr]">
            <section aria-label="Basket items">
              <div className="space-y-4">
                {items.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap justify-between gap-4">
                      <div>
                        <Link
                          href={`/shop/${item.slug}`}
                          className="text-lg font-semibold text-[#103F32] hover:underline"
                        >
                          {item.name}
                        </Link>

                        <p className="mt-2 text-sm text-gray-600">
                          {item.price === null
                            ? "Price on request"
                            : `${currency.format(item.price)} each`}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-sm text-red-700 underline"
                        aria-label={`Remove ${item.name}`}
                      >
                        Remove
                      </button>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          aria-label={`Decrease ${item.name} quantity`}
                          disabled={item.quantity <= 1}
                          onClick={() =>
                            updateQuantity(
                              item.id,
                              item.quantity - 1
                            )
                          }
                          className="rounded border px-3 py-2 disabled:opacity-40"
                        >
                          −
                        </button>

                        <span
                          className="min-w-8 text-center"
                          aria-label={`Quantity: ${item.quantity}`}
                        >
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          aria-label={`Increase ${item.name} quantity`}
                          disabled={item.quantity >= 100}
                          onClick={() =>
                            updateQuantity(
                              item.id,
                              item.quantity + 1
                            )
                          }
                          className="rounded border px-3 py-2 disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>

                      <p className="font-semibold text-[#103F32]">
                        {item.price === null
                          ? "To be confirmed"
                          : currency.format(
                              item.price * item.quantity
                            )}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              <button
                type="button"
                onClick={clearBasket}
                className="mt-6 text-sm font-medium text-red-700 underline"
              >
                Clear Basket
              </button>
            </section>

            <aside className="h-fit rounded-xl bg-white p-6 shadow-sm">
              <h2 className="font-serif text-2xl text-[#103F32]">
                Request Summary
              </h2>

              <div className="mt-6 flex justify-between text-sm">
                <span>Items selected</span>
                <span>{itemCount}</span>
              </div>

              <div className="mt-4 flex justify-between border-t pt-4">
                <span className="font-semibold">
                  {hasUnpricedItems
                    ? "Known item subtotal"
                    : "Product subtotal"}
                </span>

                <span className="font-semibold">
                  {hasUnpricedItems && subtotal === 0
                    ? "To be confirmed"
                    : currency.format(subtotal)}
                </span>
              </div>

              {hasUnpricedItems && (
                <p className="mt-3 text-sm text-amber-800">
                  Some products do not yet have confirmed
                  prices. They are excluded from the
                  subtotal shown above.
                </p>
              )}

              <p className="mt-5 text-sm leading-relaxed text-gray-600">
                This is not a final quotation.
                Product availability, current prices,
                delivery and additional charges will
                be confirmed by KERS.
              </p>

              <Link
                href="/request-order"
                className="mt-6 block rounded-lg bg-[#103F32] px-6 py-4 text-center font-semibold text-white hover:bg-[#205646]"
                >
                Continue to Order Request
              </Link>

              <Link
                href="/shop"
                className="mt-5 block rounded-lg border border-[#103F32] px-5 py-3 text-center font-medium text-[#103F32]"
              >
                Continue Shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
