"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { RENTAL_BUCKET } from "@/lib/rentals-types";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES_PER_UPLOAD = 4;
const types: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const value = (data: FormData, key: string, max = 2000) =>
  String(data.get(key) ?? "").trim().slice(0, max);
const checked = (data: FormData, key: string) => data.get(key) === "on";

function order(data: FormData) {
  const n = Number(value(data, "sort_order", 10));
  return Number.isSafeInteger(n)
    ? Math.max(-10000, Math.min(10000, n))
    : 0;
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);
}

function refresh() {
  revalidatePath("/admin/rentals");
  revalidatePath("/rentals");
  revalidatePath("/request-quote");
}

function readImages(form: FormData): File[] {
  const files = form
    .getAll("images")
    .filter((item): item is File => item instanceof File && item.size > 0);

  if (files.length > MAX_IMAGES_PER_UPLOAD) {
    throw new Error("Upload a maximum of 4 photographs at a time.");
  }
  for (const file of files) {
    if (!types[file.type] || file.size > MAX_IMAGE_SIZE) {
      throw new Error("Each photograph must be JPG, PNG or WebP, up to 5 MB.");
    }
  }
  return files;
}

async function uploadImage(file: File, prefix: string) {
  const extension = types[file.type];
  if (!extension || file.size === 0 || file.size > MAX_IMAGE_SIZE) {
    throw new Error("Upload JPG, PNG or WebP photographs up to 5 MB each.");
  }

  const path = `${prefix}/${randomUUID()}.${extension}`;
  const db = createSupabaseAdmin();
  const { error } = await db.storage
    .from(RENTAL_BUCKET)
    .upload(path, await file.arrayBuffer(), {
      contentType: file.type,
      upsert: false,
    });

  if (error) throw new Error(error.message);
  return path;
}

async function cleanup(paths: string[]) {
  const safe = paths.filter((path) => path.startsWith("rentals/"));
  if (safe.length === 0) return;

  const { error } = await createSupabaseAdmin().storage
    .from(RENTAL_BUCKET)
    .remove(safe);
  if (error) console.error("Rental photo cleanup:", error.message);
}

async function uploadItemPhotos(
  itemId: string,
  itemName: string,
  files: File[],
  altText: string
) {
  if (files.length === 0) return;
  const db = createSupabaseAdmin();
  const { data: latest, error: countError } = await db
    .from("rental_item_images")
    .select("sort_order")
    .eq("rental_item_id", itemId)
    .order("sort_order", { ascending: false })
    .limit(1);
  if (countError) throw new Error(countError.message);

  const nextPosition = (latest?.[0]?.sort_order ?? -1) + 1;
  const uploaded: string[] = [];

  try {
    for (const file of files) {
      uploaded.push(await uploadImage(file, `rentals/items/${itemId}`));
    }

    const { error } = await db.from("rental_item_images").insert(
      uploaded.map((path, index) => ({
        rental_item_id: itemId,
        image_path: path,
        alt_text: altText || itemName,
        sort_order: nextPosition + index,
      }))
    );
    if (error) throw new Error(error.message);
  } catch (error) {
    await cleanup(uploaded);
    throw error;
  }
}

export async function saveRentalCategory(id: string | null, form: FormData) {
  await requireAdmin();
  const db = createSupabaseAdmin();
  const name = value(form, "name", 120);
  const slug = slugify(value(form, "slug", 120) || name);
  if (!name || !slug) throw new Error("Category name and slug are required.");

  const fields = {
    name,
    slug,
    description: value(form, "description"),
    sort_order: order(form),
    is_active: checked(form, "is_active"),
  };

  if (id) {
    const { data, error } = await db.from("rental_categories")
      .update(fields).eq("id", id).select("id").single();
    if (error || !data) throw new Error(error?.message ?? "Category not found.");
  } else {
    const { error } = await db.from("rental_categories").insert(fields);
    if (error) throw new Error(error.message);
  }

  refresh();
  redirect("/admin/rentals");
}

export async function deleteRentalCategory(categoryId: string) {
  await requireAdmin();
  const db = createSupabaseAdmin();
  const { data: items, error: readError } = await db.from("rental_items")
    .select("id").eq("category_id", categoryId).limit(1);
  if (readError) throw new Error(readError.message);
  if (items && items.length > 0) {
    throw new Error("Move or delete equipment before deleting this category.");
  }

  const { data: category, error: categoryError } = await db
    .from("rental_categories")
    .select("image_path")
    .eq("id", categoryId)
    .single();
  if (categoryError || !category) throw new Error("Category not found.");

  const { error } = await db.from("rental_categories")
    .delete().eq("id", categoryId);
  if (error) throw new Error(error.message);

  // Clean up old legacy category photos, if one was uploaded previously.
  if (category.image_path?.startsWith("rentals/categories/")) {
    await cleanup([category.image_path]);
  }
  refresh();
  redirect("/admin/rentals");
}

export async function saveRentalItem(id: string | null, form: FormData) {
  await requireAdmin();
  const db = createSupabaseAdmin();

  const name = value(form, "name", 150);
  const slug = slugify(value(form, "slug", 150) || name);
  const categoryId = value(form, "category_id", 50);
  if (!name || !slug || !categoryId) {
    throw new Error("Name, slug and category are required.");
  }

  // Validate photos before writing the equipment record.
  const images = readImages(form);
  const altText = value(form, "alt_text", 200);

  const { data: category, error: categoryError } = await db
    .from("rental_categories")
    .select("id")
    .eq("id", categoryId)
    .maybeSingle();
  if (categoryError || !category) {
    throw new Error("Select an existing rental category.");
  }

  const priceText = value(form, "hire_price", 30);
  const priceAmount = priceText ? Number(priceText) : null;
  if (
    priceAmount !== null &&
    (!Number.isFinite(priceAmount) ||
      priceAmount < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(priceText))
  ) {
    throw new Error("Enter a valid GBP hire price, or leave blank for price on request.");
  }

  const fields = {
    category_id: categoryId,
    name,
    slug,
    description: value(form, "description", 5000),
    specifications: value(form, "specifications", 5000),
    hire_price_pence: priceAmount === null ? null : Math.round(priceAmount * 100),
    is_available: checked(form, "is_available"),
    is_published: checked(form, "is_published"),
    is_featured: checked(form, "is_featured"),
    sort_order: order(form),
    updated_at: new Date().toISOString(),
  };

  let itemId = id;
  let previousSlug: string | null = null;

  if (id) {
    const { data: oldItem, error: oldError } = await db.from("rental_items")
      .select("slug").eq("id", id).single();
    if (oldError || !oldItem) throw new Error("Equipment not found.");
    previousSlug = oldItem.slug;

    const { data, error } = await db.from("rental_items")
      .update(fields).eq("id", id).select("id").single();
    if (error || !data) throw new Error(error?.message ?? "Equipment not found.");
  } else {
    const { data, error } = await db.from("rental_items")
      .insert(fields).select("id").single();
    if (error || !data) throw new Error(error?.message ?? "Could not create equipment.");
    itemId = data.id;
  }

  if (!itemId) throw new Error("Could not determine equipment ID.");

  try {
    await uploadItemPhotos(itemId, name, images, altText);
  } catch (error) {
    // Roll back a newly created item if its photo upload failed.
    // Existing-item edits remain saved even if new uploads fail.
    if (!id) {
      const { error: rollbackError } = await db.from("rental_items")
        .delete().eq("id", itemId);
      if (rollbackError) {
        console.error("Could not roll back new rental item:", rollbackError.message);
      }
    }
    throw error;
  }

  refresh();
  revalidatePath(`/rentals/${slug}`);
  if (previousSlug && previousSlug !== slug) {
    revalidatePath(`/rentals/${previousSlug}`);
  }
  redirect(`/admin/rentals/${itemId}/edit`);
}

export async function addRentalImages(itemId: string, form: FormData) {
  await requireAdmin();
  const db = createSupabaseAdmin();
  const { data: item, error } = await db.from("rental_items")
    .select("id,name,slug").eq("id", itemId).maybeSingle();
  if (error || !item) throw new Error("Equipment not found.");

  const images = readImages(form);
  if (images.length === 0) {
    throw new Error("Choose at least one photograph.");
  }

  await uploadItemPhotos(
    itemId,
    item.name,
    images,
    value(form, "alt_text", 200)
  );

  refresh();
  revalidatePath(`/rentals/${item.slug}`);
  redirect(`/admin/rentals/${itemId}/edit`);
}

export async function deleteRentalImage(itemId: string, imageId: string) {
  await requireAdmin();
  const db = createSupabaseAdmin();
  const { data: photo } = await db.from("rental_item_images")
    .select("image_path")
    .eq("id", imageId)
    .eq("rental_item_id", itemId)
    .maybeSingle();
  if (!photo) throw new Error("Photo not found.");

  const { error } = await db.from("rental_item_images")
    .delete().eq("id", imageId).eq("rental_item_id", itemId);
  if (error) throw new Error(error.message);

  await cleanup([photo.image_path]);
  refresh();
  redirect(`/admin/rentals/${itemId}/edit`);
}

export async function deleteRentalItem(itemId: string) {
  await requireAdmin();
  const db = createSupabaseAdmin();
  const { data: item, error: itemError } = await db.from("rental_items")
    .select("slug").eq("id", itemId).single();
  if (itemError || !item) throw new Error("Equipment not found.");

  const { data: photos, error: photosError } = await db.from("rental_item_images")
    .select("image_path").eq("rental_item_id", itemId);
  if (photosError) throw new Error(photosError.message);

  // The FK cascade removes related rental_item_images database rows.
  const { error: deleteError } = await db.from("rental_items")
    .delete().eq("id", itemId);
  if (deleteError) throw new Error(deleteError.message);

  await cleanup((photos ?? []).map((photo) => photo.image_path));
  refresh();
  revalidatePath(`/rentals/${item.slug}`);
  redirect("/admin/rentals");
}

export async function archiveRentalItem(itemId: string) {
  await requireAdmin();
  const db = createSupabaseAdmin();
  const { data: item, error } = await db.from("rental_items")
    .update({
      is_published: false,
      is_available: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", itemId)
    .select("slug")
    .single();
  if (error || !item) throw new Error(error?.message ?? "Equipment not found.");

  refresh();
  revalidatePath(`/rentals/${item.slug}`);
  redirect("/admin/rentals");
}
