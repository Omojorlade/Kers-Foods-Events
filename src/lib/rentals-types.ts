// Shared, browser-safe types only. Do not import the privileged Supabase client here.
export type RentalCategory = {
  id: string; name: string; slug: string; description: string | null;
  image_path: string | null; sort_order: number; is_active: boolean;
};
export type RentalItem = {
  id: string; category_id: string; name: string; slug: string;
  description: string | null; specifications: string | null;
  hire_price_pence: number | null; is_available: boolean;
  is_published: boolean; is_featured: boolean; sort_order: number;
};
export type RentalImage = {
  id: string; rental_item_id: string; image_path: string;
  alt_text: string; sort_order: number;
};
export const RENTAL_BUCKET = "site-images";
export function rentalPrice(pence: number | null) {
  return pence == null ? "Price on request" : `From £${(pence / 100).toFixed(2)} / hire`;
}
