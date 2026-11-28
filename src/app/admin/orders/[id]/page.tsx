import { readKersOrderLines } from "@/lib/kers-order-lines";

import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
// import OrderStatusForm from "@/components/admin/OrderStatusForm";
import QuotationForm, { type DraftQuote,} from "@/components/admin/QuotationForm";

type PageProps = {
  params: Promise<{ id: string }>;
};

type OrderItem = {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number | null;
  line_total: number | null;
};

const currency = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

function isOrderItem(value: unknown): value is OrderItem {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    typeof item.product_id === "string" &&
    typeof item.product_name === "string" &&
    typeof item.quantity === "number" &&
    (item.unit_price === null ||
      typeof item.unit_price === "number") &&
    (item.line_total === null ||
      typeof item.line_total === "number")
  );
}

function formatAmount(value: number | null) {
  return value === null
    ? "To be confirmed"
    : currency.format(value);
}

async function OrderDetailsContent({
  params,
}: PageProps) {
  await connection();

  // Validate user and admin permission first.
  await requireAdmin();

  const { id } = await params;

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    notFound();
  }

  const admin = createSupabaseAdmin();

  const { data: order, error } = await admin
    .from("order_requests")
    .select(
      `id, customer_name, customer_email, customer_phone,
       fulfilment_type, delivery_address, delivery_postcode,
       preferred_date, customer_notes, items,
       known_items_subtotal, has_unpriced_items,
       status, created_at`
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Failed to load order:", error.message);

    return (
      <main className="mx-auto max-w-5xl px-6 py-16">
        <p role="alert" className="text-red-700">
          Unable to load this request.
        </p>
      </main>
    );
  }

  if (!order) {
    notFound();
  }

  const orderLines = readKersOrderLines(order.items);

  const items: OrderItem[] = orderLines.map((line) => ({
    product_id: line.sourceId ?? line.key,
    product_name: line.name,
    quantity: line.quantity,
    unit_price: line.unitPrice,
    line_total: line.lineTotal,
  }));

  const { data: savedQuote, error: quoteError } =
    await admin
      .from("quotations")
      .select(
        `items, delivery_charge_pence,
        setup_charge_pence, other_charge_pence,
        discount_pence, notes, status`
      )
      .eq("order_request_id", order.id)
      .maybeSingle();

  if (quoteError) {
    console.error(
      "Unable to load quotation:",
      quoteError.message
    );
  }  

  return (
    <main className="min-h-screen bg-[#F8F5ED] px-5 py-12">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/admin/orders"
          className="text-sm font-medium text-[#103F32] underline"
        >
          ← Back to Order Requests
        </Link>

        <h1 className="mt-7 font-serif text-3xl text-[#103F32]">
          Order Request Details
        </h1>

        <div className="mt-4 break-all rounded-lg bg-white p-4 text-sm">
          <p className="font-semibold text-[#103F32]">
            Request Reference
          </p>
          <p className="mt-1">{order.id}</p>
          <p className="mt-3 capitalize text-[#103F32]">
            Status: {order.status.replaceAll("_", " ")}
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <section className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="font-serif text-2xl text-[#103F32]">
              Customer Information
            </h2>

            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="font-semibold">Name</dt>
                <dd>{order.customer_name}</dd>
              </div>

              <div>
                <dt className="font-semibold">Email</dt>
                <dd className="break-all">
                  {order.customer_email}
                </dd>
              </div>

              <div>
                <dt className="font-semibold">Phone</dt>
                <dd>{order.customer_phone}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="font-serif text-2xl text-[#103F32]">
              Fulfilment Details
            </h2>

            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="font-semibold">Method</dt>
                <dd className="capitalize">
                  {order.fulfilment_type}
                </dd>
              </div>

              <div>
                <dt className="font-semibold">
                  Preferred Date
                </dt>
                <dd>{order.preferred_date}</dd>
              </div>

              {order.fulfilment_type === "delivery" && (
                <>
                  <div>
                    <dt className="font-semibold">
                      Delivery Address
                    </dt>
                    <dd>
                      {order.delivery_address ?? "Not provided"}
                    </dd>
                  </div>

                  <div>
                    <dt className="font-semibold">
                      Postcode
                    </dt>
                    <dd>
                      {order.delivery_postcode ?? "Not provided"}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </section>
        </div>

        <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="font-serif text-2xl text-[#103F32]">
            Requested Products
          </h2>

          {items.length === 0 ? (
            <p className="mt-4 text-gray-600">
              The saved product details could not be displayed.
            </p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-[#103F32]">
                    <th scope="col" className="py-3 pr-4">
                      Product
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      Qty
                    </th>
                    <th scope="col" className="py-3 pr-4">
                      Unit Price
                    </th>
                    <th scope="col" className="py-3">
                      Line Total
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item.product_id}
                      className="border-b"
                    >
                      <td className="py-4 pr-4">
                        {item.product_name}
                      </td>
                      <td className="py-4 pr-4">
                        {item.quantity}
                      </td>
                      <td className="py-4 pr-4">
                        {formatAmount(item.unit_price)}
                      </td>
                      <td className="py-4">
                        {formatAmount(item.line_total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-6 border-t pt-5 text-right">
            <p className="text-sm text-gray-600">
              {order.has_unpriced_items
                ? "Known item subtotal"
                : "Product subtotal"}
            </p>

            <p className="mt-2 text-2xl font-semibold text-[#103F32]">
              {order.has_unpriced_items &&
              Number(order.known_items_subtotal) === 0
                ? "To be confirmed"
                : currency.format(
                    Number(order.known_items_subtotal)
                  )}
            </p>

            <p className="mt-3 text-xs text-gray-600">
              Not a final quotation. Prices, availability
              and additional charges require owner review.
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="font-serif text-2xl text-[#103F32]">
            Customer Notes
          </h2>

          <p className="mt-4 whitespace-pre-wrap break-words text-sm text-gray-700">
            {order.customer_notes || "No additional notes."}
          </p>
        </section>
        {/* <OrderStatusForm
          key={`${order.id}-${order.status}`}
          orderId={order.id}
          currentStatus={order.status}
        /> */}
        {quoteError ? (
          <p role="alert" className="mt-6 text-red-700">
            Quotation information could not be loaded.
          </p>
        ) : items.length > 0 ? (
          <QuotationForm
            key={`${order.id}-${savedQuote?.status ?? "new"}`}
            orderId={order.id}
            items={items}
            existingQuote={savedQuote as DraftQuote | null}
          />
        ) : null}

        
        <div className="mt-6 flex flex-wrap gap-4">
          <Link
            href={`/admin/orders/${order.id}/quotation`}
            className="inline-block rounded-lg border border-[#103F32] px-6 py-3 font-semibold text-[#103F32] hover:bg-white"
          >
            Preview Saved Quotation
          </Link>

          {savedQuote?.status === "sent" &&
            ["quoted", "confirmed", "completed"].includes(order.status) && (
              <Link
                href={`/admin/orders/${order.id}/payments`}
                className="inline-block rounded-lg bg-[#103F32] px-6 py-3 font-semibold text-white hover:bg-[#205646]"
              >
                Manage Payments
              </Link>
            )}


          {savedQuote?.status === "sent" &&
            order.status === "quoted" && (
              <Link
                href={`/admin/orders/${order.id}/follow-up`}
                className="inline-block rounded-lg border border-[#103F32] px-6 py-3 font-semibold text-[#103F32] hover:bg-white"
              >
                Send WhatsApp Follow-up
              </Link>
            )}

        </div>

      </div>
    </main>
  );
}

export default function AdminOrderDetailsPage({
  params,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#F8F5ED] px-6 py-20"
          role="status"
        >
          <p className="text-center text-[#103F32]">
            Loading request details...
          </p>
        </main>
      }
    >
      <OrderDetailsContent params={params} />
    </Suspense>
  );
}
