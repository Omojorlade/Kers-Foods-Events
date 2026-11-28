"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import AddToEnquiryButton from "@/components/enquiry/AddToEnquiryButton";
import type { RentalCategory, RentalItem } from "@/lib/rentals-types";
import { rentalPrice } from "@/lib/rentals-types";

type Card = RentalItem & { imageUrl: string | null };
type CategoryCard = RentalCategory & { imageUrl: string | null };

export default function RentalCatalogue({ categories, items }: { categories: CategoryCard[]; items: Card[] }) {
  const [selected, setSelected] = useState<string>("all");
  const filtered = selected === "all" ? items : items.filter(item => item.category_id === selected);
  return <>
    <div className="flex flex-wrap justify-center gap-3" aria-label="Rental equipment categories">
      <button type="button" onClick={() => setSelected("all")} aria-pressed={selected === "all"} className={`pill ${selected === "all" ? "active" : ""}`}>All Equipment</button>
      {categories.map(cat => <button type="button" key={cat.id} onClick={() => setSelected(cat.id)} aria-pressed={selected === cat.id} className={`pill ${selected === cat.id ? "active" : ""}`}>{cat.name}</button>)}
    </div>
    <div className="mt-7 flex flex-wrap items-end justify-between gap-3">
      <h2 className="font-serif text-3xl text-[#103F32]">{selected === "all" ? "Explore Our Rental Equipment" : categories.find(c => c.id === selected)?.name}</h2>
      <span className="text-sm text-gray-600">{filtered.length} item(s)</span>
    </div>
    {filtered.length === 0 ? <div className="mt-5 rounded-xl border bg-white p-8 text-center text-gray-600">No equipment has been published in this category yet.</div> :
      <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(item => {
          const category = categories.find(cat => cat.id === item.category_id);
          return <article key={item.id} className="overflow-hidden rounded-xl border bg-white shadow-sm">
            <Link href={`/rentals/${item.slug}`} className="block"><div className="relative aspect-[4/3] bg-[#103F32]">
              {item.imageUrl ? <Image src={item.imageUrl} alt={item.name} fill unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" /> : <div className="flex h-full items-center justify-center p-5 text-center font-serif text-2xl text-[#E8BC56]">{item.name}</div>}
            </div></Link>
            <div className="p-5"><p className="text-xs font-bold uppercase tracking-wide text-[#98722D]">{category?.name}</p>
              <h3 className="mt-2 font-serif text-2xl text-[#103F32]">{item.name}</h3>
              {item.description && <p className="mt-2 line-clamp-3 text-sm text-gray-600">{item.description}</p>}
              <p className="mt-3 font-semibold text-[#103F32]">{rentalPrice(item.hire_price_pence)}</p>
              <p className="mt-1 text-xs text-gray-600">{item.is_available ? "Subject to availability confirmation" : "Currently unavailable"}</p>
              <div className="mt-4"><AddToEnquiryButton kind="rental" id={item.id} name={item.name} category={category?.name ?? "Rental Equipment"}
                serviceSlug="rentals-hire" unitPrice={item.hire_price_pence === null ? null : item.hire_price_pence / 100} disabled={!item.is_available} /></div>
              <Link href={`/rentals/${item.slug}`} className="mt-4 inline-block text-sm font-semibold text-[#103F32] underline">View details</Link>
            </div>
          </article>;
        })}
      </div>}
  </>;
}
