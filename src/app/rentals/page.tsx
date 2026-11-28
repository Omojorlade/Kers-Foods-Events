import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import RentalCatalogue from "@/components/rentals/RentalCatalogue";
import { getPublicRentalCatalogue, publicRentalImage } from "@/lib/rentals-server";

export const metadata: Metadata = { title: "Rentals & Hire | KERS Foods & Events", description: "Browse chairs, tables, marquees and equipment and request one combined rental quotation." };

async function Content() {
  await connection();
  const { categories, items, images } = await getPublicRentalCatalogue();
  const categoryCards = categories.map(c => ({ ...c, imageUrl: null }));
  const itemCards = items.map(i => ({ ...i, imageUrl: publicRentalImage(images.find(photo => photo.rental_item_id === i.id)?.image_path) }));
  return <main><section className="bg-[#103F32] px-4 py-14 text-center text-white">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-[#E8BC56]">KERS FOODS & EVENTS</p>
      <h1 className="mt-4 font-serif text-4xl md:text-5xl">Rentals &amp; Hire</h1>
      <p className="mx-auto mt-4 max-w-2xl text-white/90">Browse equipment across our rental categories. Select what you need and send one combined enquiry for your event.</p>
    </section><section className="section container"><RentalCatalogue categories={categoryCards} items={itemCards} /></section></main>;
}
export default function RentalsPage() { return <Suspense fallback={<main className="container py-16">Loading rental equipment...</main>}><Content /></Suspense>; }
