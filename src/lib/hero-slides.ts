export const HERO_SERVICES = [
  { value: "catering", label: "Catering" },
  { value: "pastries", label: "Pastries & Bakes" },
  { value: "decoration", label: "Event Decoration" },
  { value: "rentals", label: "Rentals & Hire" },
] as const;

export type HeroService = (typeof HERO_SERVICES)[number]["value"];

export type HeroSlide = {
  id: string;
  title: string;
  subtitle: string;
  service: HeroService;
  image_path: string;
  alt_text: string;
  link_href: string;
  sort_order: number;
  is_active: boolean;
};

export function isHeroService(value: string): value is HeroService {
  return HERO_SERVICES.some((service) => service.value === value);
}

export function heroImageUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_SUPABASE_URL missing");
  // Only paths generated internally in the dedicated hero-images directory.
  if (!/^hero\/[-a-zA-Z0-9_.]+$/.test(path)) {
    throw new Error("Invalid hero image path");
  }
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/site-images/${path}`;
}
