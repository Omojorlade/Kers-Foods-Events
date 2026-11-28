import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import type { RentalCategory, RentalItem, RentalImage } from "@/lib/rentals-types";
import { RENTAL_BUCKET } from "@/lib/rentals-types";

export function publicRentalImage(path: string | null | undefined) {
  if (!path) return null;
  return createSupabaseAdmin().storage.from(RENTAL_BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function getPublicRentalCatalogue() {
  const db = createSupabaseAdmin();
  const [categoriesResult, itemsResult] = await Promise.all([
    db.from("rental_categories").select("*").eq("is_active", true).order("sort_order").order("name"),
    db.from("rental_items").select("*").eq("is_published", true).order("sort_order").order("name"),
  ]);
  if (categoriesResult.error) throw new Error(categoriesResult.error.message);
  if (itemsResult.error) throw new Error(itemsResult.error.message);
  const categories = (categoriesResult.data ?? []) as RentalCategory[];
  const activeIds = new Set(categories.map((c) => c.id));
  const items = ((itemsResult.data ?? []) as RentalItem[]).filter((i) => activeIds.has(i.category_id));
  const ids = items.map((item) => item.id);
  let images: RentalImage[] = [];
  if (ids.length) {
    const result = await db.from("rental_item_images").select("*").in("rental_item_id", ids).order("sort_order");
    if (result.error) throw new Error(result.error.message);
    images = (result.data ?? []) as RentalImage[];
  }
  return { categories, items, images };
}

export async function getPublicRentalBySlug(slug: string) {
  const db = createSupabaseAdmin();
  const { data, error } = await db.from("rental_items").select("*").eq("slug", slug).eq("is_published", true).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const item = data as RentalItem;
  const [categoryResult, imagesResult] = await Promise.all([
    db.from("rental_categories").select("*").eq("id", item.category_id).eq("is_active", true).maybeSingle(),
    db.from("rental_item_images").select("*").eq("rental_item_id", item.id).order("sort_order"),
  ]);
  if (categoryResult.error || imagesResult.error) throw new Error(categoryResult.error?.message ?? imagesResult.error?.message);
  if (!categoryResult.data) return null;
  return { item, category: categoryResult.data as RentalCategory, images: (imagesResult.data ?? []) as RentalImage[] };
}
