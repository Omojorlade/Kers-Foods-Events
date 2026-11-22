
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import QuotationWorkflow from "@/components/admin/QuotationWorkflow";

type PageProps = {
  params: Promise<{ id: string }>;
};

type QuotationItem = {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price_pence: number | null;
  line_total_pence: number | null;
};

const currency = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

function formatPence(value: number) {
  return currency.format(value / 100);
}

function isQuotationItem(
  value: unknown
): value is QuotationItem {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    typeof item.product_id === "string" &&
    typeof item.product_name === "string" &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    (
      item.unit_price_pence === null ||
      (
        typeof item.unit_price_pence === "number" &&
        Number.isSafeInteger(item.unit_price_pence) &&
        item.unit_price_pence >= 0
      )
    ) &&
    (
      item.line_total_pence === null ||
      (
        typeof item.line_total_pence === "number" &&
        Number.isSafeInteger(item.line_total_pence) &&
        item.line_total_pence >= 0
      )
    )
  );
}

async function QuotationPreview({
  params,
}: PageProps) {
  await connection();

  // Authorise before using the privileged database client.
  await requireAdmin();

  const { id } = await params;

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(id)) {
    notFound();
  }

  const admin = createSupabaseAdmin();

  const { data: order, error: orderError } =
    await admin
      .from("order_requests")
      .select(
        "id, customer_name, customer_phone, preferred_date, fulfilment_type"
      )
      .eq("id", id)
      .maybeSingle();

  if (orderError) {
    throw new Error("Unable to load order request.");
  }

  if (!order) {
    notFound();
  }

  const { data: quote, error: quoteError } =
    await admin
      .from("quotations")
      .select("*")
      .eq("order_request_id", id)
      .maybeSingle();

  if (quoteError) {
    throw new Error("Unable to load quotation.");
  }

  if (!quote) {
    return (
      <main className="min-h-screen bg-[#F8F5ED] px-6 py-16">
        <div className="mx-auto max-w-3xl">
          <h1 className="font-serif text-3xl text-[#103F32]">
            No Quotation Draft Yet
          </h1>

          <p className="mt-4">
            Prepare and save a quotation draft first.
          </p>

          <Link
            href={`/admin/orders/${id}`}
            className="mt-6 inline-block text-[#103F32] underline"
          >
            Return to Order Request
          </Link>
        </div>
      </main>
    );
  }

    const { data: businessPayment, error: settingsError } =
    await admin
      .from("business_payment_settings")
      .select(
        "payment_method, bank_name, account_name, sort_code, account_number"
      )
      .eq("id", 1)
      .maybeSingle();

  if (settingsError) {
    console.error(
      "Unable to load payment settings:",
      settingsError.message
    );
  }

  const rawItems: unknown = quote.items;

  if (
    !Array.isArray(rawItems) ||
    rawItems.length === 0 ||
    !rawItems.every(isQuotationItem)
  ) {
    throw new Error("Invalid quotation item data.");
  }

  const items: QuotationItem[] = rawItems;

  const incomplete = items.some(
    (item) =>
      item.unit_price_pence === null ||
      item.line_total_pence === null
  );

  const charges = [
    {
      label: "Delivery",
      value: Number(quote.delivery_charge_pence),
    },
    {
      label: "Setup",
      value: Number(quote.setup_charge_pence),
    },
    {
      label: "Other charges",
      value: Number(quote.other_charge_pence),
    },
  ];

  return (
    <main className="min-h-screen bg-[#F8F5ED] px-5 py-12">
      <div className="mx-auto max-w-4xl">
        <Link
          href={`/admin/orders/${id}`}
          className="text-sm font-medium text-[#103F32] underline"
        >
          ← Back to Order Request
        </Link>

        <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm sm:p-10">
          <div className="flex flex-wrap justify-between gap-4 border-b pb-6">
            <div>
              <h1 className="font-serif text-3xl text-[#103F32]">
                KERS Foods &amp; Events
              </h1>

              <p className="mt-2 text-gray-600">
                Quotation Preview
              </p>
            </div>

            <span className="h-fit rounded-full bg-[#E9E0CE] px-4 py-2 text-sm font-semibold uppercase text-[#103F32]">
              {quote.status}
            </span>
          </div>

          {incomplete && (
            <div
              role="status"
              className="mt-6 rounded-lg bg-amber-50 p-4 text-sm text-amber-900"
            >
              This quotation is incomplete.
              Some product prices are still to be confirmed.
              It must not be sent as a final quotation.
            </div>
          )}

          <div className="mt-8 grid gap-6 text-sm sm:grid-cols-2">
            <div>
              <h2 className="font-semibold text-[#103F32]">
                Prepared For
              </h2>
              <p className="mt-2">{order.customer_name}</p>
            </div>

            <div>
              <h2 className="font-semibold text-[#103F32]">
                Request Details
              </h2>

              <p className="mt-2 break-all">
                Reference: {order.id}
              </p>

              <p className="mt-2">
                Preferred date: {order.preferred_date}
              </p>

              <p className="mt-2 capitalize">
                {order.fulfilment_type}
              </p>
            </div>
          </div>

          <h2 className="mt-10 font-serif text-2xl text-[#103F32]">
            Quotation Breakdown
          </h2>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F5ED]">
                <tr>
                  <th scope="col" className="p-3">Product</th>
                  <th scope="col" className="p-3">Qty</th>
                  <th scope="col" className="p-3">Unit Price</th>
                  <th scope="col" className="p-3">Total</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.product_id}
                    className="border-b"
                  >
                    <td className="p-3">{item.product_name}</td>
                    <td className="p-3">{item.quantity}</td>

                    <td className="p-3">
                      {item.unit_price_pence === null
                        ? "To be confirmed"
                        : formatPence(item.unit_price_pence)}
                    </td>

                    <td className="p-3">
                      {item.line_total_pence === null
                        ? "To be confirmed"
                        : formatPence(item.line_total_pence)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8 ml-auto max-w-sm space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span>Known product subtotal</span>
              <strong>{formatPence(Number(quote.subtotal_pence))}</strong>
            </div>

            {charges.map((charge) => (
              <div
                key={charge.label}
                className="flex justify-between gap-4"
              >
                <span>{charge.label}</span>
                <strong>{formatPence(charge.value)}</strong>
              </div>
            ))}

            <div className="flex justify-between gap-4">
              <span>Discount</span>
              <strong>
                −{formatPence(Number(quote.discount_pence))}
              </strong>
            </div>

            <div className="flex justify-between gap-4 border-t pt-4 text-lg font-semibold text-[#103F32]">
              <span>
                {incomplete
                  ? "Known amount so far"
                  : "Draft total"}
              </span>
              <span>
                {formatPence(Number(quote.total_pence))}
              </span>
            </div>
          </div>

          <section className="mt-10 border-t pt-6">
            <h2 className="font-serif text-xl text-[#103F32]">
              Notes &amp; Terms
            </h2>

            <p className="mt-4 whitespace-pre-wrap break-words text-sm text-gray-700">
              {quote.notes || "No additional terms entered."}
            </p>
          </section>

          <section className="mt-8 border-t pt-6">
            <h2 className="font-serif text-xl text-[#103F32]">
              Payment Details
            </h2>

            {quote.payment_method === "bank_transfer" ? (
              <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-semibold">Bank Name</dt>
                  <dd>{quote.bank_name}</dd>
                </div>

                <div>
                  <dt className="font-semibold">Account Holder</dt>
                  <dd>{quote.account_name}</dd>
                </div>

                <div>
                  <dt className="font-semibold">Sort Code</dt>
                  <dd>
                    {quote.sort_code?.replace(
                      /^(\d{2})(\d{2})(\d{2})$/,
                      "$1-$2-$3"
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="font-semibold">Account Number</dt>
                  <dd>{quote.account_number}</dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="font-semibold">
                    Payment Reference
                  </dt>
                  <dd className="break-all">{order.id}</dd>
                </div>
              </dl>
            ) : quote.payment_method === "arranged_separately" ? (
              <p className="mt-4 text-sm text-gray-700">
                Payment arrangements will be confirmed
                directly with the customer.
              </p>
            ) : (
              <p className="mt-4 text-sm text-gray-600">
                Payment details will be added when this
                quotation is finalised.
              </p>
            )}
          </section>

          {quote.payment_terms && (
            <div className="mt-5">
              <h3 className="font-semibold text-[#103F32]">
                Payment Terms
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                {quote.payment_terms}
              </p>
            </div>
          )}

          {quote.expires_on && (
            <p className="mt-4 text-sm font-medium text-[#103F32]">
              Quotation valid until: {quote.expires_on}
            </p>
          )}

          <div className="mt-8 rounded-lg bg-[#F8F5ED] p-4 text-sm text-[#103F32]">
            Internal admin preview only. No quotation has
            been sent to the customer by viewing this page.
          </div>
          <QuotationWorkflow
            key={`${quote.id}-${quote.status}`}
            orderId={order.id}
            customerName={order.customer_name}
            customerPhone={order.customer_phone}
            status={quote.status}
            items={items}
            totalPence={Number(quote.total_pence)}
            expiresOn={quote.expires_on}
            paymentTerms={quote.payment_terms}
            paymentMethod={quote.payment_method}
            bankName={quote.bank_name}
            accountName={quote.account_name}
            sortCode={quote.sort_code}
            accountNumber={quote.account_number}
            businessPayment={businessPayment}
          />
        </div>
      </div>
    </main>
  );
}

export default function QuotationPreviewPage({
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
            Loading quotation preview...
          </p>
        </main>
      }
    >
      <QuotationPreview params={params} />
    </Suspense>
  );
}
