
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { FeaturedProducts } from "@/components/featured-products";
import HeroCarouselServer from "@/components/home/HeroCarouselServer";

const services = [
  {
    name: "Catering",
    description: "Authentic food for occasions of every size.",
    url: "/catering",
    image: "/images/catering.svg",
  },
  {
    name: "Pastries & Bakes",
    description: "Freshly made treats, savouries and seasonal boxes.",
    url: "/shop",
    image: "/images/pastries.svg",
  },
  {
    name: "Event Decoration",
    description: "Thoughtful styling for memorable celebrations.",
    url: "/event-decoration",
    image: "/images/decor.svg",
  },
  {
    name: "Rentals & Hire",
    description: "Chairs, tables, marquees and event equipment.",
    url: "/rentals",
    image: "/images/rentals.svg",
  },
];

export default function Home() {
  return (
    <main>
      {/* HOMEPAGE HERO */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">
              CATERING · PASTRIES · EVENT DECORATION · RENTALS
            </p>

            <h1>
              Exceptional Flavours,
              <br />
              Beautiful <em>Celebrations.</em>
            </h1>

            <p>
              Delicious food, fresh pastries, elegant styling
              and quality event equipment hire across the UK.
            </p>

            <div className="actions">
              <Link
                className="button button-gold"
                href="#services"
              >
                Explore Our Services
              </Link>

              <Link
                className="button button-outline-light"
                href="/request-quote"
              >
                Request a Quote
              </Link>
            </div>
          </div>

          {/* HERO IMAGE CAROUSEL */}
          <div className="hero-image">
            <Suspense
              fallback={
                <div className="min-h-[350px] bg-[#103F32]" />
              }
            >
              <HeroCarouselServer />
            </Suspense>
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <div className="benefits">
        <div className="container benefits-grid">
          <span>✦ Quality Food & Service</span>
          <span>♧ Freshly Made Treats</span>
          <span>▦ Events of All Sizes</span>
          <span>↗ UK-wide Coverage</span>
        </div>
      </div>

      {/* OUR SERVICES */}
      <section id="services" className="section container">
        <div className="services-grid">
          {services.map((service) => (
            <article className="service" key={service.name}>
              <Image
                src={service.image}
                alt={`Illustrative placeholder for ${service.name}`}
                width={640}
                height={460}
              />

              <div className="service-overlay">
                <h2>{service.name}</h2>

                <p>{service.description}</p>

                <Link
                  href={service.url}
                  className="service-link"
                >
                  Explore {service.name} →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <FeaturedProducts />

      {/* EVENT BANNER */}
      <section className="event-banner container">
        <div>
          <h2>Planning an Event?</h2>

          <p>
            Request a personalised quotation for catering,
            decoration and equipment hire in one place.
          </p>
        </div>

        <Link
          href="/request-quote"
          className="button button-gold"
        >
          Plan Your Event →
        </Link>
      </section>

      {/* RECENT EVENTS */}
      <section className="section container">
        <div className="section-heading">
          <h2>Our Recent Events</h2>
          <p>
            Explore the celebrations we&apos;ve supported.
          </p>
        </div>

        <div className="gallery-grid">
          {services.map((service) => (
            <Link key={service.name} href="/gallery">
              <Image
                src={service.image}
                width={460}
                height={300}
                alt={`Gallery placeholder: ${service.name}`}
              />
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
