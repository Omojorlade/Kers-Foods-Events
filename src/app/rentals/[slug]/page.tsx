
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import {
  getPublicRentalBySlug,
  publicRentalImage,
} from "@/lib/rentals-server";

import { rentalPrice } from "@/lib/rentals-types";

import AddToEnquiryButton from "@/components/enquiry/AddToEnquiryButton";

type Props = {
  params: Promise<{ slug: string }>;
};

async function Content({ params }: Props) {
  await connection();

  const { slug } = await params;

  const record = await getPublicRentalBySlug(slug);

  if (!record) {
    notFound();
  }

  const { item, category, images } = record;

  const photos = images
    .map((photo) => ({
      id: photo.id,
      url: publicRentalImage(photo.image_path),
      alt: photo.alt_text || item.name,
    }))
    .filter(
      (photo): photo is {
        id: string;
        url: string;
        alt: string;
      } => Boolean(photo.url)
    );

  const mainPhoto = photos[0];
  const additionalPhotos = photos.slice(1);

  return (
    <main className="container py-10">
      {/* BACK NAVIGATION */}
      <Link
        href="/rentals"
        className="text-sm font-semibold text-[#103F32] underline"
      >
        ← Back to Rentals &amp; Hire
      </Link>

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-2">
        {/* EQUIPMENT PHOTOGRAPHS */}
        <section aria-label={`${item.name} photographs`}>
          {mainPhoto ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#103F32]">
              <Image
                src={mainPhoto.url}
                alt={mainPhoto.alt}
                fill
                priority
                unoptimized
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-[#103F32] p-6 text-center">
              <p className="font-serif text-3xl text-[#E8BC56]">
                {item.name}
              </p>
            </div>
          )}

          {/* ADDITIONAL PHOTOGRAPHS */}
          {additionalPhotos.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {additionalPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#103F32]"
                >
                  <Image
                    src={photo.url}
                    alt={photo.alt}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 50vw, 20vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* EQUIPMENT INFORMATION */}
        <section>
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#A17C32]">
            {category.name}
          </p>

          <h1 className="mt-3 font-serif text-4xl leading-tight text-[#103F32]">
            {item.name}
          </h1>

          {item.description && (
            <p className="mt-6 whitespace-pre-line leading-7 text-gray-700">
              {item.description}
            </p>
          )}

          {/* SPECIFICATIONS */}
          {item.specifications && (
            <div className="mt-7">
              <h2 className="font-serif text-2xl text-[#103F32]">
                Specifications &amp; Hire Details
              </h2>

              <p className="mt-3 whitespace-pre-line leading-7 text-gray-700">
                {item.specifications}
              </p>
            </div>
          )}

          {/* HIRE PRICE */}
          <div className="mt-7 border-t border-[#E9E2D5] pt-6">
            <p className="font-serif text-2xl text-[#103F32]">
              {rentalPrice(item.hire_price_pence)}
            </p>

            <p className="mt-3 text-sm text-gray-600">
              {item.is_available
                ? "Available for enquiry, subject to confirmation."
                : "Currently unavailable. Please contact KERS to discuss alternatives."}
            </p>
          </div>

          {/* ENQUIRY BASKET ACTIONS */}
          <div className="mt-7 rounded-xl border border-[#E9E2D5] bg-white p-5">
            <h2 className="font-serif text-2xl text-[#103F32]">
              Interested in hiring this equipment?
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              Add this equipment to your enquiry basket.
              You can continue browsing other rental
              categories and request one combined quotation.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <AddToEnquiryButton
                kind="rental"
                id={item.id}
                name={item.name}
                category={category.name}
                disabled={!item.is_available}
              />

              <Link
                href="/enquiry-basket"
                className="button button-outline"
              >
                View Enquiry Basket
              </Link>
            </div>
          </div>

          {/* QUOTATION INFORMATION */}
          <p className="mt-6 text-sm leading-6 text-gray-600">
            KERS confirms equipment availability,
            quantities, hire duration, delivery,
            installation, setup and collection charges
            before agreeing to any booking.
          </p>
        </section>
      </div>
    </main>
  );
}

export default function RentalDetailPage({
  params,
}: Props) {
  return (
    <Suspense
      fallback={
        <main className="container py-16">
          Loading equipment...
        </main>
      }
    >
      <Content params={params} />
    </Suspense>
  );
}
