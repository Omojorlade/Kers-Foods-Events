
"use client";

import { useState } from "react";
import Image from "next/image";
import {
  galleryCategories,
  type GalleryPhoto,
  type GalleryCategory,
} from "@/lib/gallery-shared";

type Filter = GalleryCategory | "all";

export default function PublicGallery({
  photos,
}: {
  photos: GalleryPhoto[];
}) {
  const [activeCategory, setActiveCategory] =
    useState<Filter>("all");

  const visiblePhotos =
    activeCategory === "all"
      ? photos
      : photos.filter(
          (photo) => photo.category === activeCategory
        );

  return (
    <div>
      {/* CATEGORY FILTERS */}
      <div
        className="category-tabs"
        aria-label="Filter gallery by service"
      >
        {galleryCategories.map((category) => (
          <button
            key={category.key}
            type="button"
            onClick={() =>
              setActiveCategory(category.key)
            }
            aria-pressed={
              activeCategory === category.key
            }
            className={`pill ${
              activeCategory === category.key
                ? "active"
                : ""
            }`}
          >
            {category.label}
          </button>
        ))}
      </div>

      {/* EVENT PHOTOGRAPHS */}
      {visiblePhotos.length === 0 ? (
        <div className="rounded-xl border border-[#E9E2D5] bg-white px-6 py-14 text-center">
          <h2 className="font-serif text-2xl text-[#103F32]">
            No photographs available
          </h2>

          <p className="mt-3 text-gray-600">
            There are no published photographs in this
            category yet.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePhotos.map((photo) => (
            <article
              key={photo.id}
              className="overflow-hidden rounded-2xl bg-white shadow-sm"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#103F32]">
                <Image
                  src={photo.imageUrl}
                  alt={photo.altText}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-300 hover:scale-105"
                />
              </div>

              <div className="p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#98722D]">
                  {galleryCategories.find(
                    (category) =>
                      category.key === photo.category
                  )?.label}
                </p>

                <h2 className="mt-2 font-serif text-2xl text-[#103F32]">
                  {photo.title}
                </h2>

                {photo.description && (
                  <p className="mt-3 text-sm leading-relaxed text-gray-600">
                    {photo.description}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
