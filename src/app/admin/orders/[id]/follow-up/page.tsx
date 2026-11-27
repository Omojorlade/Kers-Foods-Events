import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

type PageProps = { params: Promise<{ id: string }> };

function phoneForWhatsApp(phone: string): string | null {
  let number = phone.replace(/[^\d+]/g, "");
  if (number.startsWith("+")) number = number.slice(1);
  else if (number.startsWith("00")) number = number.slice(2);
  else if (number.startsWith("0")) number = `44${number.slice(1)}`;
  return /^\d{8,15}$/.test(number) ? number : null;
}

function ukToday(): string {
  const fields = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", day: "2-digit", month: "2-digit", year: "numeric",
  }).formatToParts(new Date());
  const value = (key: string) => fields.find((p) => p.type === key)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

async function FollowUpContent({ params }: PageProps) {
  await connection();
  const { id } = await params;
  await requireAdmin();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const admin = createSupabaseAdmin();
  const { data: order, error: orderError } = await admin.from("order_requests")
    .select("id,customer_name,customer_phone,status")
    .eq("id", id).maybeSingle();
  if (orderError) throw new Error("Unable to load the order.");
  if (!order) notFound();

  const { data: quotation, error: quoteError } = await admin.from("quotations")
    .select("status,expires_on").eq("order_request_id", id).maybeSingle();
  if (quoteError) throw new Error("Unable to load the quotation.");

  const { count, error: paymentError } = await admin.from("order_payments")
    .select("id", { count: "exact", head: true }).eq("order_request_id", id);
  if (paymentError || count === null) {
    return <p role="alert" className="mt-8 text-red-700">Unable to verify payment history. Follow-up is unavailable until this can be checked.</p>;
  }

  const eligible = order.status === "quoted" && quotation?.status === "sent" && count === 0;
  const expired = Boolean(quotation?.expires_on && quotation.expires_on < ukToday());
  const number = phoneForWhatsApp(order.customer_phone);
  const message = expired
    ? `Hello ${order.customer_name},\n\nWe hope you are well. We are following up on your quotation from KERS Foods & Events (reference ${id}). The quotation has expired, but we would be happy to help whenever you are ready. Please contact us to reconfirm current prices and availability before making any payment.\n\nThank you,\nKERS Foods & Events`
    : `Hello ${order.customer_name},\n\nWe hope you are well. We are following up on the quotation we sent for your KERS Foods & Events order (reference ${id}). Please let us know if you have any questions or would like to proceed.\n\nThank you,\nKERS Foods & Events`;
  const url = eligible && number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;

  return <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
    <Link href={`/admin/orders/${id}`} className="text-sm font-medium text-[#103F32] underline">← Back to Order Request</Link>
    <h2 className="font-serif text-2xl text-[#103F32]">Manual WhatsApp Follow-up</h2>
    <p className="mt-3 text-sm text-gray-700">Customer: {order.customer_name}</p>
    <p className="mt-2 text-sm text-gray-700">Quotation: {expired ? "Expired — reconfirm pricing first" : "Within validity period"}</p>
    {count > 0 ? (
      <p className="mt-5 text-sm text-[#103F32]">A payment has already been recorded. Quotation follow-up is not needed.</p>
    ) : !eligible ? (
      <p className="mt-5 text-sm text-amber-800">Manual follow-up is available only for sent quotations on unpaid quoted orders.</p>
    ) : <>
      <p className="mt-5 text-sm font-semibold text-[#103F32]">Prepared message</p>
      <div className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-[#F8F5ED] p-4 text-sm text-gray-800">{message}</div>
      {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block rounded-lg bg-[#103F32] px-6 py-3 font-semibold text-white hover:bg-[#205646]">Open WhatsApp Follow-up</a>
        : <p className="mt-5 text-sm text-red-700">The customer phone number cannot be converted to a WhatsApp number. Verify it before contacting the customer.</p>}
      <p className="mt-3 text-xs text-gray-600">WhatsApp opens with a prepared message. The owner must press Send. Opening the link does not send a message or change the order status.</p>
    </>}
  </section>;
}

export default function FollowUpPage({ params }: PageProps) {
  return (
    <main className="min-h-screen bg-[#F8F5ED] px-5 py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="font-serif text-3xl text-[#103F32]">
          Quotation Follow-up
        </h1>
        <Suspense
          fallback={
            <p role="status" className="mt-8">
              Checking quotation and payments...
            </p>
          }
        >
          <FollowUpContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}
