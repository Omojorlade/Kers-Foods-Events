"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { removeUnreferencedCatalogImage } from "@/lib/admin-product-image-cleanup";

export type ProductFormState = { error: string; success: string };
const fail = (error: string): ProductFormState => ({ error, success: "" });
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const imageTypes: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
};
const read = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const slugify = (input: string) => input.toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function validImageSignature(bytes: Uint8Array, mime: string): boolean {
  if (mime === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return [137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v);
  if (mime === "image/webp") return String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP";
  return false;
}

export async function saveProduct(
  _previous: ProductFormState,
  data: FormData
): Promise<ProductFormState> {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  const id = read(data, "id");
  const isEdit = Boolean(id);
  if (isEdit && !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) return fail("Invalid product reference.");
  const name = read(data, "name");
  const description = read(data, "description");
  const ingredients = read(data, "ingredients");
  const categoryId = read(data, "categoryId");
  const priceInput = read(data, "price");
  const isAvailable = data.get("isAvailable") === "on";
  const isPublished = data.get("isPublished") === "on";
  const isFeatured = data.get("isFeatured") === "on";
  const allergens = read(data, "allergens").split(",").map(v => v.trim()).filter(Boolean);
  if (name.length < 2 || name.length > 120) return fail("Product name must be between 2 and 120 characters.");
  if (description.length > 2000 || ingredients.length > 2000) return fail("Description or ingredients are too long.");
  if (allergens.some(x => x.length > 100) || allergens.length > 30) return fail("Invalid allergens list.");
  let price: string | null = null;
  if (priceInput !== "") {
    if (!/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(priceInput)) return fail("Enter a valid GBP price (maximum 2 decimal places) or leave blank for Price on Request.");
    price = Number(priceInput).toFixed(2);
  }
  const { data: category, error: categoryError } = await admin.from("categories")
    .select("id, is_active").eq("id", categoryId).maybeSingle();
  if (categoryError || !category || !category.is_active) return fail("Choose an active category.");

  let old: { slug: string; image_path: string | null } | null = null;
  if (isEdit) {
    const response = await admin.from("products").select("slug, image_path").eq("id", id).maybeSingle();
    if (response.error || !response.data) return fail("Product could not be found.");
    old = response.data;
  }
  const slug = old?.slug ?? slugify(name);
  if (!slug) return fail("Product name must contain letters or numbers.");
  if (isFeatured && isPublished) {
    const { data: featured, error: featuredError } = await admin.from("products")
      .select("id").eq("is_featured", true).eq("is_published", true);
    if (featuredError) return fail("Could not validate featured product limit.");
    const otherFeatured = (featured ?? []).filter(p => p.id !== id);
    if (otherFeatured.length >= 4) return fail("Only four published products can be featured. Unfeature one first.");
  }

  const upload = data.get("image");
  let imagePath: string | null = old?.image_path ?? null;
  let newImagePath: string | null = null;
  if (upload instanceof File && upload.size > 0) {
    if (upload.size > MAX_IMAGE_BYTES) return fail("Image must be 5 MB or smaller.");
    const ext = imageTypes[upload.type];
    if (!ext) return fail("Upload JPG, PNG or WebP images only.");
    const bytes = new Uint8Array(await upload.arrayBuffer());
    if (!validImageSignature(bytes, upload.type)) return fail("The image file format could not be verified.");
    newImagePath = `catalog/${randomUUID()}.${ext}`;
    const { error: storageError } = await admin.storage.from("product-images")
      .upload(newImagePath, bytes, { contentType: upload.type, upsert: false });
    if (storageError) return fail("Image upload failed. Please try again.");
    imagePath = newImagePath;
  }
  const payload = {
    name, slug, category_id: categoryId, description: description || null,
    ingredients: ingredients || null, allergens,
    price, image_path: imagePath, is_available: isAvailable,
    is_published: isPublished, is_featured: isFeatured && isPublished,
  };
  const result = isEdit
    ? await admin.from("products").update(payload).eq("id", id).select("id").single()
    : await admin.from("products").insert(payload).select("id").single();
  if (result.error) {
    if (newImagePath) await admin.storage.from("product-images").remove([newImagePath]);
    console.error("Product save failed:", result.error.code, result.error.message);
    return fail(result.error.code === "23505" ? "This product URL slug is already taken. Use a different name." : "Could not save product. Check the product schema and try again.");
  }
  // Only after a successful save, safely clean up the previous image.
  if (newImagePath && old?.image_path && old.image_path !== newImagePath) {
    const cleanup = await removeUnreferencedCatalogImage(old.image_path);
    if (cleanup.warning) console.warn(cleanup.warning);
  }
  revalidatePath("/admin/products"); revalidatePath("/"); revalidatePath("/shop");
  revalidatePath(`/shop/${slug}`);
  return { error: "", success: isEdit ? "Product updated successfully." : "Product added successfully." };
}


export async function deleteUnusedProduct(
  _previous: ProductFormState,
  form: FormData
): Promise<ProductFormState> {
  await requireAdmin();
  const id = read(form, "id");
  const confirmation = read(form, "confirmation");
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) {
    return fail("Invalid product reference.");
  }
  if (confirmation !== "DELETE") return fail("Type DELETE to confirm deletion.");
  const admin = createSupabaseAdmin();
  const { data: imagePath, error } = await admin.rpc("delete_unused_product", {
    p_product_id: id,
  });
  if (error) {
    console.error("Product deletion blocked:", error.message);
    if (/history/i.test(error.message)) return fail("This product appears in order or quotation history. Unpublish it instead.");
    if (/not found/i.test(error.message)) return fail("Product was not found.");
    return fail("Product could not be deleted. Check that the deletion SQL migration has been applied.");
  }
  let warning = "";
  if (typeof imagePath === "string") {
    const cleanup = await removeUnreferencedCatalogImage(imagePath);
    warning = cleanup.warning ?? "";
  }
  revalidatePath("/admin/products");
  revalidatePath("/shop");
  revalidatePath("/");
  return {
    error: "",
    success: warning ? `Product deleted. ${warning}` : "Product deleted successfully.",
  };
}
