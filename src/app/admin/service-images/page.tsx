
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { updateServiceImage } from "./actions";

const services = [
  { key: "catering", name: "Catering" },
  { key: "pastries", name: "Pastries & Bakes" },
  { key: "event-decoration", name: "Event Decoration" },
  { key: "rentals", name: "Rentals & Hire" },
] as const;

type ServiceImage = {
  service_key: string;
  image_path: string | null;
  alt_text: string;
};

async function ServiceImagesContent() {
  await connection();
  await requireAdmin();

  const supabase = createSupabaseAdmin();

  const { data, error } = await supabase
    .from("homepage_service_images")
    .select("service_key, image_path, alt_text");

  if (error) {
    throw new Error(error.message);
  }

  const images = (data ?? []) as ServiceImage[];

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Link
        href="/admin"
        className="text-sm font-semibold text-[#103F32] underline"
      >
        ← Back to Dashboard
      </Link>

      <div className="mb-8 mt-6">
        <h1 className="font-serif text-4xl text-[#103F32]">
          Homepage Service Images
        </h1>

        <p className="mt-3 text-gray-600">
          Manage the photographs displayed in the four
          homepage service cards.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {services.map((service) => {
          const record = images.find(
            (item) => item.service_key === service.key
          );

          const imageUrl = record?.image_path
            ? supabase.storage
                .from("site-images")
                .getPublicUrl(record.image_path).data.publicUrl
            : null;

          const action = updateServiceImage.bind(
            null,
            service.key
          );

          return (
            <article
              key={service.key}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
            >
              <div className="relative h-64 bg-[#103F32]">
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt={record?.alt_text || service.name}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-white">
                    No photograph uploaded
                  </div>
                )}
              </div>

              <div className="p-6">
                <h2 className="font-serif text-2xl text-[#103F32]">
                  {service.name}
                </h2>

                <form action={action} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor={`image-${service.key}`}
                      className="mb-2 block text-sm font-semibold"
                    >
                      Upload or replace photograph
                    </label>

                    <input
                      id={`image-${service.key}`}
                      name="image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="block w-full text-sm"
                    />

                    <p className="mt-1 text-xs text-gray-500">
                      JPG, PNG or WebP. Maximum 5 MB.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor={`alt-${service.key}`}
                      className="mb-2 block text-sm font-semibold"
                    >
                      Image description
                    </label>

                    <input
                      id={`alt-${service.key}`}
                      name="alt_text"
                      type="text"
                      maxLength={200}
                      defaultValue={record?.alt_text ?? ""}
                      placeholder="Describe the photograph"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-lg bg-[#103F32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#07513D]"
                  >
                    Save Image Changes
                  </button>
                </form>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}

export default function ServiceImagesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center">
          Loading service images...
        </div>
      }
    >
      <ServiceImagesContent />
    </Suspense>
  );
}
