
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

const BUCKET = "site-images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const categories = [
  "catering",
  "pastries",
  "event-decoration",
  "rentals",
] as const;

type Category = (typeof categories)[number];

function isCategory(value: string): value is Category {
  return categories.some((category) => category === value);
}

function readText(
  formData: FormData,
  key: string,
  maxLength: number
) {
  return String(formData.get(key) ?? "")
    .trim()
    .slice(0, maxLength);
}

function refreshGallery() {
  revalidatePath("/admin/gallery");
  revalidatePath("/gallery");
  revalidatePath("/");
}

export async function saveGalleryItem(
  itemId: string | null,
  formData: FormData
) {
  await requireAdmin();

  const supabase = createSupabaseAdmin();

  const title = readText(formData, "title", 150);
  const description = readText(
    formData,
    "description",
    2000
  );
  const category = readText(formData, "category", 50);
  const altText = readText(formData, "alt_text", 200);

  const isPublished =
    formData.get("is_published") === "on";

  const showOnHomepage =
    isPublished &&
    formData.get("show_on_homepage") === "on";

  const sortValue = Number(
    formData.get("sort_order") ?? 0
  );

  const sortOrder = Number.isSafeInteger(sortValue)
    ? Math.max(-10000, Math.min(10000, sortValue))
    : 0;

  if (!title) {
    throw new Error("Event title is required.");
  }

  if (!isCategory(category)) {
    throw new Error("Select a valid category.");
  }

  let existingPath: string | null = null;

  if (itemId) {
    const { data, error } = await supabase
      .from("gallery_items")
      .select("image_path")
      .eq("id", itemId)
      .single();

    if (error || !data) {
      throw new Error(
        "Gallery item could not be found."
      );
    }

    existingPath = data.image_path;
  }

  const image = formData.get("image");

  const hasNewImage =
    image instanceof File && image.size > 0;

  if (!itemId && !hasNewImage) {
    throw new Error(
      "Please upload a photograph for the new event."
    );
  }

  let newPath: string | null = null;

  if (hasNewImage) {
    if (image.size > MAX_IMAGE_SIZE) {
      throw new Error(
        "Image must not exceed 5 MB."
      );
    }

    const extensions: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };

    const extension = extensions[image.type];

    if (!extension) {
      throw new Error(
        "Only JPG, PNG and WebP files are supported."
      );
    }

    newPath = `gallery/${randomUUID()}.${extension}`;

    const { error: uploadError } =
      await supabase.storage
        .from(BUCKET)
        .upload(
          newPath,
          await image.arrayBuffer(),
          {
            contentType: image.type,
            upsert: false,
          }
        );

    if (uploadError) {
      throw new Error(uploadError.message);
    }
  }

  const imagePath = newPath ?? existingPath;

  if (!imagePath) {
    throw new Error("A gallery photograph is required.");
  }

  const values = {
    title,
    description,
    category,
    alt_text: altText || title,
    image_path: imagePath,
    is_published: isPublished,
    show_on_homepage: showOnHomepage,
    sort_order: sortOrder,
    updated_at: new Date().toISOString(),
  };

  let saveError: string | null = null;

  if (itemId) {
    const { error } = await supabase
      .from("gallery_items")
      .update(values)
      .eq("id", itemId);

    saveError = error?.message ?? null;
  } else {
    const { error } = await supabase
      .from("gallery_items")
      .insert(values);

    saveError = error?.message ?? null;
  }

  if (saveError) {
    // Avoid leaving a new file behind if saving fails.
    if (newPath) {
      await supabase.storage
        .from(BUCKET)
        .remove([newPath]);
    }

    throw new Error(saveError);
  }

  // Remove an old image only after saving succeeds.
  if (
    newPath &&
    existingPath &&
    existingPath !== newPath &&
    existingPath.startsWith("gallery/")
  ) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .remove([existingPath]);

    if (error) {
      console.error(
        "Old gallery image cleanup failed:",
        error.message
      );
    }
  }

  refreshGallery();
  redirect("/admin/gallery");
}

export async function deleteGalleryItem(
  itemId: string
) {
  await requireAdmin();

  const supabase = createSupabaseAdmin();

  const { data: item, error: readError } =
    await supabase
      .from("gallery_items")
      .select("image_path")
      .eq("id", itemId)
      .single();

  if (readError || !item) {
    throw new Error(
      "Gallery item could not be found."
    );
  }

  const { error: deleteError } = await supabase
    .from("gallery_items")
    .delete()
    .eq("id", itemId);

  if (deleteError) {
    throw new Error(deleteError.message);
  }

  // Only delete files belonging to the gallery folder.
  if (item.image_path.startsWith("gallery/")) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .remove([item.image_path]);

    if (error) {
      console.error(
        "Gallery image cleanup failed:",
        error.message
      );
    }
  }

  refreshGallery();
  redirect("/admin/gallery");
}
