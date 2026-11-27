
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type Slide = {
  id: string;
  title: string;
  subtitle: string;
  service: string;
  imageUrl: string;
  altText: string;
  linkHref: string;
};

export default function HeroCarousel({
  slides,
}: {
  slides: Slide[];
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  // Respect the visitor's reduced-motion preference
  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const change = () => setReduceMotion(media.matches);

    change();
    media.addEventListener("change", change);

    return () => media.removeEventListener("change", change);
  }, []);

  // Automatically change photographs every 5 seconds
  useEffect(() => {
    if (paused || reduceMotion || slides.length < 2) {
      return;
    }

    const interval = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [paused, reduceMotion, slides.length]);

  // Display a fallback when no carousel images exist
  if (slides.length === 0) {
    return (
      <div className="relative flex h-full min-h-[400px] w-full items-center justify-center bg-[#103F32] p-8 text-center text-white">
        <p className="font-serif text-3xl">
          Beautiful KERS Celebrations
        </p>
      </div>
    );
  }

  const current = slides[index % slides.length];

  return (
    <section
      aria-label="KERS services photo gallery"
      aria-roledescription="carousel"
      className="relative h-full min-h-[400px] w-full overflow-hidden bg-[#103F32]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setPaused(false);
        }
      }}
    >
      {/* CAROUSEL PHOTOGRAPH */}
      <Image
        key={current.id}
        src={current.imageUrl}
        alt={current.altText || current.title}
        fill
        priority={index === 0}
        sizes="(max-width: 760px) 100vw, 50vw"
        unoptimized
        className="object-cover object-center"
      />

      {/* Subtle shading for navigation visibility */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent"
        aria-hidden="true"
      />

      {slides.length > 1 && (
        <>
          {/* PREVIOUS SLIDE */}
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() =>
              setIndex(
                (current) =>
                  (current - 1 + slides.length) %
                  slides.length
              )
            }
            className="absolute left-4 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/30 px-3 py-2 text-xl text-white transition hover:bg-black/60"
          >
            ‹
          </button>

          {/* NEXT SLIDE */}
          <button
            type="button"
            aria-label="Next slide"
            onClick={() =>
              setIndex(
                (current) =>
                  (current + 1) % slides.length
              )
            }
            className="absolute right-4 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/30 px-3 py-2 text-xl text-white transition hover:bg-black/60"
          >
            ›
          </button>

          {/* CAROUSEL NAVIGATION DOTS */}
          <div
            className="absolute inset-x-0 bottom-4 z-20 flex justify-center gap-2"
            aria-label="Choose slide"
          >
            {slides.map((slide, slideIndex) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Show slide ${slideIndex + 1}: ${slide.title}`}
                aria-current={
                  slideIndex === index
                    ? "true"
                    : undefined
                }
                onClick={() => setIndex(slideIndex)}
                className={`h-2.5 w-2.5 rounded-full border border-white transition ${
                  slideIndex === index
                    ? "bg-[#C8A86B]"
                    : "bg-white/50 hover:bg-white"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
