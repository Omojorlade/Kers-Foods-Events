
export type GalleryCategory =
  | "catering"
  | "pastries"
  | "event-decoration"
  | "rentals";

export type GalleryPhoto = {
  id: string;
  title: string;
  description: string | null;
  category: GalleryCategory;
  altText: string;
  imageUrl: string;
};

export const galleryCategories = [
  { key: "all", label: "All Events" },
  { key: "catering", label: "Catering" },
  { key: "pastries", label: "Pastries & Bakes" },
  { key: "event-decoration", label: "Event Decoration" },
  { key: "rentals", label: "Rentals & Hire" },
] as const;
