import { connection } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { groupKersOrderLines, readKersOrderLines } from "@/lib/kers-order-lines";

const gbp = new Intl.NumberFormat("en-GB", {style: "currency", currency: "GBP"});
export async function ServiceBreakdownContent() {
  await connection();
  await requireAdmin();
  const {data, error} = await createSupabaseAdmin().from("order_requests")
    .select("id,items,status,created_at")
    .order("created_at", {ascending: false}).limit(500);
  if (error) throw error;
  const byService = new Map<string, {name: string; orders: Set<string>; lines: number; knownSubtotal: number; unpriced: number}>();
  for (const request of data ?? []) {
    for (const group of groupKersOrderLines(readKersOrderLines(request.items))) {
      let current = byService.get(group.slug);
      if (!current) {
        current = {name:group.name, orders: new Set(), lines: 0, knownSubtotal:0, unpriced:0};
        byService.set(group.slug, current);
      }
      current.orders.add(request.id);
      current.lines += group.lines.length;
      current.knownSubtotal += group.knownSubtotal;
      current.unpriced += group.lines.filter(line => line.lineTotal === null).length;
    }
  }
  return <section id="service-breakdown" className="mt-10 scroll-mt-8">
    <h2 className="font-serif text-2xl text-[#103F32]">Service Request Breakdown</h2>
    <p className="mt-3 text-sm text-gray-600">Based on the latest {data?.length ?? 0} order requests (maximum 500). A mixed-service request contributes to each relevant service. Totals below represent known catalogue values, NOT payments, revenue or final quotations.</p>
    <div className="mt-6 overflow-x-auto rounded-xl bg-white p-5 shadow-sm">
      <table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-3">Service</th><th className="p-3">Requests</th><th className="p-3">Item / service lines</th><th className="p-3">Unpriced lines</th><th className="p-3">Known catalogue value</th></tr></thead>
        <tbody>{[...byService.entries()].sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([slug, r]) => <tr key={slug} className="border-b"><td className="p-3">{r.name}</td><td className="p-3">{r.orders.size}</td><td className="p-3">{r.lines}</td><td className="p-3">{r.unpriced}</td><td className="p-3">{gbp.format(r.knownSubtotal)}</td></tr>)}</tbody>
      </table>
      {byService.size === 0 && <p className="mt-4 text-gray-600">No request lines yet.</p>}
    </div>
    <p className="mt-5 text-sm text-amber-800">Payment allocation across multiple services requires explicit amounts on each final quotation line. Do not use the original single-category payment summary as a per-service revenue breakdown for mixed orders.</p>
  </section>;
}
