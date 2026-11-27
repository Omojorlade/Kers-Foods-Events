import "server-only";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

/** Removes only orphaned, admin-uploaded product images from product-images. */
export async function removeUnreferencedCatalogImage(
  imagePath: string | null
): Promise<{ removed: boolean; warning?: string }> {
  if (!imagePath || !/^catalog\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/i.test(imagePath)) {
    // Do not automatically remove demo/ or legacy image files.
    return { removed: false };
  }
  const admin = createSupabaseAdmin();
  const { data: references, error: lookupError } = await admin
    .from("products")
    .select("id")
    .eq("image_path", imagePath)
    .limit(1);
  if (lookupError) {
    console.error("Unable to check image references:", lookupError.message);
    return { removed: false, warning: "Could not check whether the old image is shared." };
  }
  if (references?.length) return { removed: false };

  const { error } = await admin.storage.from("product-images").remove([imagePath]);
  if (error) {
    console.error("Orphan product image cleanup failed:", error.message);
    return { removed: false, warning: "Product saved, but its old image may still need storage cleanup." };
  }
  return { removed: true };
}
