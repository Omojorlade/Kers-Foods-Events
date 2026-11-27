import { connection } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { heroImageUrl, type HeroSlide } from "@/lib/hero-slides";
import HeroCarousel from "./HeroCarousel";

export default async function HeroCarouselServer() {
  // Render under Suspense in src/app/page.tsx for Next.js 16 cacheComponents.
  await connection();
  const admin = createSupabaseAdmin();
  const { data, error } = await admin.from("hero_slides")
    .select("id,title,subtitle,service,image_path,alt_text,link_href,sort_order,is_active")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    console.error("Unable to load homepage hero slides", error.message);
    return <HeroCarousel slides={[]} />;
  }
  const slides = ((data ?? []) as HeroSlide[]).map(s => ({
    id: s.id, title: s.title, subtitle: s.subtitle, service: s.service,
    altText: s.alt_text, linkHref: s.link_href, imageUrl: heroImageUrl(s.image_path),
  }));
  return <HeroCarousel slides={slides} />;
}
