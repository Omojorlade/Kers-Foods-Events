
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import PublicGallery from "@/components/gallery/PublicGallery";
import { getPublishedGalleryPhotos } from "@/lib/gallery";

async function GalleryContent() {
  await connection();

  const photos = await getPublishedGalleryPhotos();

  return (
    <main>
      <section className="bg-[#103F32] px-4 py-16 text-center text-white">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E8BC56]">
          KERS FOODS & EVENTS
        </p>

        <h1 className="mt-4 font-serif text-4xl md:text-5xl">
          Our Gallery
        </h1>

        <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-white/90">
          Explore our catering, pastries, event decoration
          and equipment hire services.
        </p>
      </section>

      <section className="section container">
        <PublicGallery photos={photos} />

        <div className="center">
          <Link
            href="/request-quote"
            className="button button-gold"
          >
            Plan Your Event
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function GalleryPage() {
  return (
    <Suspense
      fallback={
        <main className="container py-16 text-center">
          Loading gallery...
        </main>
      }
    >
      <GalleryContent />
    </Suspense>
  );
}
