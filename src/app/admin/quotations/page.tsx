
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import QuotationsList, {
  type QuotationListItem,
} from "@/components/admin/QuotationsList";

async function QuotationsContent() {
  await connection();
  await requireAdmin();

  const admin = createSupabaseAdmin();

  const { data: quotations, error: quotationsError } =
    await admin
      .from("quotations")
      .select(
        "id, order_request_id, status, total_pence, created_at, updated_at"
      )
      .order("updated_at", { ascending: false })
      .limit(200);

  if (quotationsError) {
    console.error(
      "Unable to load quotations:",
      quotationsError.message
    );

    return (
      <p role="alert" className="mt-8 text-red-700">
        Unable to load quotations. Please try again.
      </p>
    );
  }

  const orderIds = [
    ...new Set(
      (quotations ?? []).map(
        (quote) => quote.order_request_id
      )
    ),
  ];

  const ordersById = new Map<
    string,
    { customer_name: string; created_at: string }
  >();

  if (orderIds.length > 0) {
    const { data: orders, error: ordersError } =
      await admin
        .from("order_requests")
        .select("id, customer_name, created_at")
        .in("id", orderIds);

    if (ordersError) {
      console.error(
        "Unable to load quotation customers:",
        ordersError.message
      );

      return (
        <p role="alert" className="mt-8 text-red-700">
          Unable to load quotation customer information.
          Please try again.
        </p>
      );
    }

    for (const order of orders ?? []) {
      ordersById.set(order.id, {
        customer_name: order.customer_name,
        created_at: order.created_at,
      });
    }
  }

  const items: QuotationListItem[] =
    (quotations ?? []).map((quote) => {
      const order = ordersById.get(
        quote.order_request_id
      );

      return {
        id: quote.id,
        orderId: quote.order_request_id,
        customerName:
          order?.customer_name ?? "Customer unavailable",
        status: quote.status,
        totalPence: Number(quote.total_pence ?? 0),
        createdAt: quote.created_at,
        updatedAt: quote.updated_at,
      };
    });

  return <QuotationsList quotations={items} />;
}

export default function ManageQuotationsPage() {
  return (
    <main className="min-h-screen bg-[#F8F5ED] px-5 py-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin"
          className="text-sm font-medium text-[#103F32] hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-8">
          <h1 className="font-serif text-3xl text-[#103F32]">
            Manage Quotations
          </h1>

          <p className="mt-3 text-gray-600">
            Review quotation drafts, finalised quotations
            and quotations sent to customers.
          </p>
        </div>

        <Suspense
          fallback={
            <p
              role="status"
              className="mt-8 text-gray-600"
            >
              Loading quotations...
            </p>
          }
        >
          <QuotationsContent />
        </Suspense>
      </div>
    </main>
  );
}
