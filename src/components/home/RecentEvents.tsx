
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { getPublishedGalleryPhotos } from "@/lib/gallery";

export default async function RecentEvents() {
  await connection();

  const photos = await getPublishedGalleryPhotos(true);

  return (
    <section className="section container">
      <div className="section-heading">
        <h2>Our Recent Events</h2>

        <p>
          Explore the celebrations we&apos;ve supported.
        </p>
      </div>

      {photos.length > 0 ? (
        <div className="gallery-grid">
          {photos.map((photo) => (
            <Link
              key={photo.id}
              href="/gallery"
              className="group relative block overflow-hidden rounded-xl"
              aria-label={`Explore our gallery: ${photo.title}`}
            >
              <Image
                src={photo.imageUrl}
                alt={photo.altText}
                width={460}
                height={300}
                unoptimized
                sizes="(max-width: 760px) 50vw, 25vw"
                className="h-[220px] w-full rounded-xl object-cover transition-transform duration-300 group-hover:scale-105"
              />

              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-4 pb-4 pt-12">
                <h3 className="font-serif text-lg text-white">
                  {photo.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E9E2D5] bg-white px-6 py-10 text-center">
          <p className="text-gray-600">
            Our event gallery is being prepared.
          </p>
        </div>
      )}

      <div className="center">
        <Link
          href="/gallery"
          className="button button-outline"
        >
          View Our Gallery
        </Link>
      </div>
    </section>
  );
}
