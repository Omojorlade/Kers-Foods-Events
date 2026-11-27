
import "server-only";

import { createSupabaseAdmin } from "@/lib/supabase-admin";
import type {
  GalleryPhoto,
  GalleryCategory,
} from "@/lib/gallery-shared";

type GalleryRow = {
  id: string;
  title: string;
  description: string | null;
  category: GalleryCategory;
  image_path: string;
  alt_text: string;
};

export async function getPublishedGalleryPhotos(
  homepageOnly = false
): Promise<GalleryPhoto[]> {
  const supabase = createSupabaseAdmin();

  let query = supabase
    .from("gallery_items")
    .select(
      "id, title, description, category, image_path, alt_text"
    )
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (homepageOnly) {
    query = query
      .eq("show_on_homepage", true)
      .limit(4);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(
      `Unable to load gallery photographs: ${error.message}`
    );
  }

  return ((data ?? []) as GalleryRow[]).map((photo) => ({
    id: photo.id,
    title: photo.title,
    description: photo.description,
    category: photo.category,
    altText: photo.alt_text || photo.title,
    imageUrl: supabase.storage
      .from("site-images")
      .getPublicUrl(photo.image_path).data.publicUrl,
  }));
}
