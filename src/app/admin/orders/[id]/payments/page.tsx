import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import PaymentManagement from "@/components/admin/PaymentManagement";

type Props = { params: Promise<{ id: string }> };

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function PaymentsContent({ params }: Props) {
  // Read request-dependent params and session only inside the Suspense boundary.
  await connection();
  await requireAdmin();

  const { id: orderId } = await params;
  if (!uuidPattern.test(orderId)) notFound();

  const admin = createSupabaseAdmin();

  const { data: order, error: orderError } = await admin
    .from("order_requests")
    .select("id, customer_name, status")
    .eq("id", orderId)
    .maybeSingle();

  if (orderError) {
    console.error("Order loading failed:", orderError.message);
    return (
      <p role="alert" className="mt-8 text-red-700">
        Unable to load order.
      </p>
    );
  }
  if (!order) notFound();

  const { data: quote, error: quoteError } = await admin
    .from("quotations")
    .select("id, status, total_pence, expires_on")
    .eq("order_request_id", orderId)
    .maybeSingle();

  if (quoteError) {
    console.error("Quotation loading failed:", quoteError.message);
    return (
      <p role="alert" className="mt-8 text-red-700">
        Unable to load quotation.
      </p>
    );
  }

  if (!quote || quote.status !== "sent") {
    return (
      <p className="mt-8 rounded-lg bg-white p-6 text-gray-700">
        A sent quotation is needed before recording a payment.
      </p>
    );
  }

  const { data: payments, error: paymentsError } = await admin
    .from("order_payments")
    .select("id, amount_pence, received_on, payment_reference")
    .eq("order_request_id", orderId)
    .order("received_on", { ascending: false });

  if (paymentsError) {
    console.error("Payment history loading failed:", paymentsError.message);
    return (
      <p role="alert" className="mt-8 text-red-700">
        Unable to load payment history.
      </p>
    );
  }

  return (
    <>
      <Link
        href={`/admin/orders/${order.id}`}
        className="mt-6 inline-block text-sm font-semibold text-[#103F32] hover:underline"
      >
        ← Back to Order Request
      </Link>

      <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="font-serif text-2xl text-[#103F32]">
          {order.customer_name}
        </h2>
        <p className="mt-2 break-all text-xs text-gray-600">
          Request: {order.id}
        </p>
        <Link
          href={`/admin/orders/${order.id}/quotation`}
          className="mt-4 inline-block text-sm font-semibold text-[#103F32] underline"
        >
          View quotation
        </Link>
      </section>

      <PaymentManagement
        orderId={order.id}
        orderStatus={order.status}
        quoteTotalPence={Number(quote.total_pence)}
        expiresOn={quote.expires_on}
        payments={(payments ?? []).map((payment) => ({
          id: payment.id,
          amount_pence: Number(payment.amount_pence),
          received_on: payment.received_on,
          payment_reference: payment.payment_reference,
        }))}
      />
    </>
  );
}

export default function OrderPaymentsPage({ params }: Props) {
  return (
    <main className="min-h-screen bg-[#F8F5ED] px-5 py-10">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/admin/orders"
          className="text-sm font-semibold text-[#103F32] hover:underline"
        >
          ← Back to Order Requests
        </Link>
        <h1 className="mt-8 font-serif text-3xl text-[#103F32]">
          Payment Verification
        </h1>
        <p className="mt-3 text-gray-600">
          Record verified deposits, balances and completed orders.
        </p>
        <Suspense
          fallback={
            <p role="status" className="mt-8 text-gray-600">
              Loading payments...
            </p>
          }
        >
          <PaymentsContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}
