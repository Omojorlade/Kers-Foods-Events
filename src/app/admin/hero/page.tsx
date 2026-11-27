import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { heroImageUrl, type HeroSlide } from "@/lib/hero-slides";
import { HeroSlideForm } from "@/components/admin/HeroSlideForm";
import { deleteHeroSlide, toggleHeroSlide } from "./actions";

async function HeroAdminContent() {
  await connection();
  await requireAdmin();
  const admin = createSupabaseAdmin();
  const { data, error } = await admin.from("hero_slides").select("id,title,subtitle,service,image_path,alt_text,link_href,sort_order,is_active")
    .order("sort_order", { ascending: true }).order("created_at", { ascending: true });
  if (error) return <p role="alert" className="mt-6 text-red-700">Unable to load hero slides. Run the hero-carousel migration first.</p>;
  const slides = (data ?? []) as HeroSlide[];
  return (
    <div className="mt-8 space-y-8">
      <HeroSlideForm />
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-[#103F32]">Saved Slides ({slides.length})</h2>
        {slides.length === 0 && <p>No slides yet. Upload a client-approved photo to begin.</p>}
        {slides.map((slide) => (
          <div key={slide.id} className="rounded-xl bg-white p-5 shadow-sm">
            <div className="grid gap-5 md:grid-cols-[210px_1fr]">
              <div className="relative h-36 overflow-hidden rounded-lg bg-[#F8F5ED]">
                <Image src={heroImageUrl(slide.image_path)} alt={slide.alt_text} fill sizes="210px" unoptimized className="object-cover" />
              </div>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <strong className="text-[#103F32]">{slide.title}</strong>
                  <span className="rounded-full bg-gray-100 px-2 py-1 text-xs">{slide.service}</span>
                  <span className="rounded-full bg-gray-100 px-2 py-1 text-xs">{slide.is_active ? "Visible" : "Hidden"}</span>
                </div>
                <HeroSlideForm slide={slide} />
                <div className="flex flex-wrap gap-3">
                  <form action={toggleHeroSlide}>
                    <input type="hidden" name="id" value={slide.id} />
                    <button className="rounded-lg border border-[#103F32] px-4 py-2 text-sm font-semibold text-[#103F32]" type="submit">{slide.is_active ? "Hide Slide" : "Show Slide"}</button>
                  </form>
                  <form action={deleteHeroSlide}>
                    <input type="hidden" name="id" value={slide.id} />
                    <button className="rounded-lg border border-red-500 px-4 py-2 text-sm font-semibold text-red-700" type="submit">Delete Slide</button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

export default function AdminHeroPage() {
  return <main className="min-h-screen bg-[#F8F5ED] px-5 py-10"><div className="mx-auto max-w-5xl">
    <Link href="/admin" className="text-sm font-medium text-[#103F32] hover:underline">← Back to Dashboard</Link>
    <h1 className="mt-7 font-serif text-3xl text-[#103F32]">Homepage Hero Carousel</h1>
    <p className="mt-2 text-gray-600">Upload photographs, change their display order, and show or hide them on the homepage.</p>
    <Suspense fallback={<p className="mt-8" role="status">Loading slides...</p>}><HeroAdminContent /></Suspense>
  </div></main>;
}
