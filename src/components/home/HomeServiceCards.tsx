
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

const services = [
  {
    key: "catering",
    name: "Catering",
    description: "Authentic food for occasions of every size.",
    url: "/catering",
    fallback: "/images/catering.svg",
  },
  {
    key: "pastries",
    name: "Pastries & Bakes",
    description: "Freshly made treats, savouries and seasonal boxes.",
    url: "/shop",
    fallback: "/images/pastries.svg",
  },
  {
    key: "event-decoration",
    name: "Event Decoration",
    description: "Thoughtful styling for memorable celebrations.",
    url: "/event-decoration",
    fallback: "/images/decor.svg",
  },
  {
    key: "rentals",
    name: "Rentals & Hire",
    description: "Chairs, tables, marquees and event equipment.",
    url: "/rentals",
    fallback: "/images/rentals.svg",
  },
];

type ServiceImage = {
  service_key: string;
  image_path: string | null;
  alt_text: string;
};

export default async function HomeServiceCards() {
  await connection();

  const supabase = createSupabaseAdmin();

  const { data, error } = await supabase
    .from("homepage_service_images")
    .select("service_key, image_path, alt_text");

  if (error) {
    console.error(
      "Could not load homepage service images:",
      error.message
    );
  }

  const images = (data ?? []) as ServiceImage[];

  return (
    <div className="services-grid">
      {services.map((service) => {
        const record = images.find(
          (item) => item.service_key === service.key
        );

        const imageUrl = record?.image_path
          ? supabase.storage
              .from("site-images")
              .getPublicUrl(record.image_path).data.publicUrl
          : service.fallback;

        const hasUploadedImage = Boolean(record?.image_path);

        return (
          <article className="service" key={service.key}>
            <Image
              src={imageUrl}
              alt={
                record?.alt_text ||
                `${service.name} at KERS Foods & Events`
              }
              fill={false}
              width={640}
              height={460}
              unoptimized={hasUploadedImage}
              sizes="(max-width: 760px) 50vw, 25vw"
              className="h-full w-full object-cover"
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
        );
      })}
    </div>
  );
}
