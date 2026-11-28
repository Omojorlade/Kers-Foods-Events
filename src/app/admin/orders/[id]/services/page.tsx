import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { groupKersOrderLines, readKersOrderLines } from "@/lib/kers-order-lines";

const money = new Intl.NumberFormat("en-GB", {style: "currency", currency: "GBP"});
async function Content({params}: {params: Promise<{id: string}>}) {
  await connection();
  const {id} = await params;
  await requireAdmin();
  const {data, error} = await createSupabaseAdmin().from("order_requests")
    .select("id,customer_name,customer_email,customer_phone,preferred_date,customer_notes,items,known_items_subtotal,has_unpriced_items,status")
    .eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return <main className="container py-10">Request not found. <Link href="/admin/orders" className="underline">Return to orders</Link></main>;
  const groups = groupKersOrderLines(readKersOrderLines(data.items));
  return <main className="container py-10">
    <Link href={`/admin/orders/${id}`} className="underline">← Back to order and quotation</Link>
    <h1 className="mt-5 font-serif text-3xl text-[#103F32]">Service breakdown</h1>
    <p className="mt-2 text-sm text-gray-600">This view reads existing food orders and new mixed-service requests without changing the payment or quotation workflow.</p>
    <section className="mt-6 rounded-xl bg-white p-5 shadow-sm">
      <p><strong>Customer:</strong> {data.customer_name}</p>
      <p><strong>Email:</strong> {data.customer_email}</p>
      <p><strong>Phone:</strong> {data.customer_phone}</p>
      <p><strong>Event / preferred date:</strong> {data.preferred_date}</p>
      <p><strong>Status:</strong> {data.status}</p>
      {data.customer_notes && <div className="mt-4"><strong>Requirements and notes</strong><p className="whitespace-pre-wrap text-sm">{data.customer_notes}</p></div>}
    </section>
    {groups.length === 0 && <p className="mt-6">No saved item lines were found.</p>}
    {groups.map(g => <section key={g.slug} className="mt-6 rounded-xl bg-white p-5 shadow-sm">
      <h2 className="font-serif text-2xl text-[#103F32]">{g.name}</h2>
      <div className="mt-4 space-y-3">{g.lines.map(line => <div key={line.key} className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
        <div><p className="font-medium">{line.name}</p><p className="text-sm text-gray-600">Quantity: {line.quantity} · {line.kind === "service" ? "Custom service" : "Catalogue item"}</p></div>
        <p className="text-sm">{line.lineTotal === null ? "Price to be quoted" : money.format(line.lineTotal)}</p>
      </div>)}</div>
      <p className="mt-3 text-right font-semibold">Known subtotal: {money.format(g.knownSubtotal)}</p>
      {g.hasUnpriced && <p className="mt-2 text-sm text-amber-800">Some prices are yet to be confirmed.</p>}
    </section>)}
    <p className="mt-6 text-sm text-gray-600">Known subtotal across services: {money.format(Number(data.known_items_subtotal ?? 0))}. This is not a final quotation.</p>
  </main>;
}
export default function OrderServicesPage({params}: {params: Promise<{id: string}>}) {
  return (
    <Suspense fallback={<p className="container py-10">Loading service details...</p>}>
      <Content params={params} />
    </Suspense>
  );
}
