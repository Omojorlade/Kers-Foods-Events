"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useUnifiedBasket, setUnifiedQuantity, removeUnifiedItem, clearUnifiedBasket,
  migrateLegacyFoodBasket, MAX_BASKET_QUANTITY } from "@/lib/unified-basket";

const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
export default function BasketPage() {
  const items = useUnifiedBasket();
  useEffect(() => { migrateLegacyFoodBasket(); }, []);
  const count = items.reduce((n,x) => n + x.quantity, 0);
  const subtotal = items.reduce((n,x) => n + (x.unitPrice ?? 0) * x.quantity, 0);
  const needsQuote = items.some(x => x.unitPrice == null);
  return <main className="min-h-screen bg-[#F8F5ED] px-5 py-12">
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-4xl text-[#103F32]">Your Basket</h1>
      <p className="mt-3 text-gray-600">Review your food, rental equipment and other selections in one place.</p>
      {items.length === 0 ? <div className="mt-8 rounded-xl bg-white p-8">
        <p>Your basket is empty.</p>
        <div className="mt-5 flex flex-wrap gap-3"><Link className="button button-dark" href="/shop">Browse Food &amp; Pastries</Link><Link className="button button-outline" href="/rentals">Browse Rentals</Link></div>
      </div> : <div className="mt-8 grid gap-7 lg:grid-cols-[2fr_1fr]">
        <section aria-label="Basket items" className="space-y-4">
          {items.map(item => <article key={`${item.kind}:${item.id}`} className="rounded-xl bg-white p-5 shadow-sm">
            <div className="flex flex-wrap justify-between gap-3"><div>
              <p className="text-xs font-bold uppercase text-[#98722D]">{item.category}</p>
              <h2 className="mt-1 font-serif text-xl text-[#103F32]">{item.name}</h2>
              <p className="mt-2 text-sm text-gray-600">{item.unitPrice == null ? "Price on request" : `${money.format(item.unitPrice)} each`}</p>
            </div><button type="button" onClick={() => removeUnifiedItem(item.kind,item.id)} className="self-start text-sm font-medium text-red-700 underline">Remove</button></div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3">
              <button type="button" aria-label={`Decrease ${item.name} quantity`} disabled={item.quantity <= 1}
                onClick={() => setUnifiedQuantity(item.kind,item.id,item.quantity-1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">−</button>
              <span aria-live="polite" className="min-w-8 text-center font-semibold">{item.quantity}</span>
              <button type="button" aria-label={`Increase ${item.name} quantity`} disabled={item.quantity >= MAX_BASKET_QUANTITY}
                onClick={() => setUnifiedQuantity(item.kind,item.id,item.quantity+1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">+</button>
            </div><p className="font-semibold text-[#103F32]">{item.unitPrice == null ? "To be confirmed" : money.format(item.unitPrice*item.quantity)}</p></div>
          </article>)}
          <button type="button" onClick={clearUnifiedBasket} className="text-sm font-medium text-red-700 underline">Clear Basket</button>
        </section>
        <aside className="h-fit rounded-xl bg-white p-6 shadow-sm">
          <h2 className="font-serif text-2xl text-[#103F32]">Request Summary</h2>
          <div className="mt-5 flex justify-between text-sm"><span>Items selected</span><span>{count}</span></div>
          <div className="mt-4 flex justify-between gap-3 border-t pt-4 font-semibold"><span>{needsQuote ? "Known subtotal" : "Product subtotal"}</span><span>{money.format(subtotal)}</span></div>
          {needsQuote && <p className="mt-3 text-sm text-amber-800">Items marked Price on Request are excluded from the known subtotal.</p>}
          <p className="mt-4 text-sm text-gray-600">Published prices are provisional; KERS confirms availability and applicable delivery or setup charges.</p>
          <Link href="/request-quote" className="button button-gold mt-6 block text-center">{needsQuote ? "Request a Quote" : "Submit Order Request"}</Link>
          <Link href="/shop" className="button button-outline mt-4 block text-center">Continue Shopping</Link>
        </aside>
      </div>}
    </div>
  </main>;
}
