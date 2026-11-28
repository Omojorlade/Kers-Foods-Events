"use client";

import Link from "next/link";
import { useEnquiryBasket, setEnquiryQuantity, removeEnquiryItem } from "@/lib/enquiry-basket";

export default function EnquiryBasket() {
  const items = useEnquiryBasket();
  return <section className="mt-8 space-y-4">
    {items.length === 0 ? <div className="rounded-xl border bg-white p-8 text-center"><p>Your enquiry basket is empty.</p>
      <Link href="/rentals" className="button button-outline mt-4">Browse Rental Equipment</Link></div> : <>
      {items.map(item => <article key={`${item.kind}:${item.id}`} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-5">
        <div><p className="text-xs uppercase text-[#98722D]">{item.kind === "rental" ? "Rental Equipment" : "Food & Pastries"} · {item.category}</p>
          <h2 className="mt-1 font-serif text-xl text-[#103F32]">{item.name}</h2></div>
        <div className="flex items-center gap-3"><label className="text-sm">Quantity
          <input type="number" aria-label={`Quantity for ${item.name}`} min={1} max={100000} value={item.quantity}
            onChange={e => setEnquiryQuantity(item.kind, item.id, Number(e.target.value) || 1)} className="ml-2 w-20 rounded-lg border p-2" /></label>
          <button type="button" onClick={() => removeEnquiryItem(item.kind, item.id)} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">Remove</button>
        </div>
      </article>)}
      <div className="flex flex-wrap gap-3"><Link href="/rentals" className="button button-outline">Add More Equipment</Link>
        <Link href="/shop" className="button button-outline">Browse Food & Pastries</Link>
        <Link href="/request-quote" className="button button-gold">Request One Quote</Link></div>
      <p className="text-sm text-gray-600">Prices and delivery, installation and collection costs are confirmed by KERS. No payment is taken here.</p>
    </>}
  </section>;
}
