"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export type CategoryFormState = { error: string; success: string };
const fail = (error: string): CategoryFormState => ({error,success:""});
const slugify = (value: string) => value.toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function saveCategory(_prev: CategoryFormState, form: FormData): Promise<CategoryFormState> {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  const id = String(form.get("id") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const orderText = String(form.get("sortOrder") ?? "0").trim();
  const active = form.get("isActive") === "on";
  if (name.length < 2 || name.length > 80) return fail("Category name must be 2–80 characters.");
  if (description.length > 500) return fail("Description must be 500 characters or fewer.");
  if (!/^\d{1,5}$/.test(orderText)) return fail("Display order must be a positive integer between 0 and 99999.");
  let existingSlug: string | null = null;
  if (id) {
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) return fail("Invalid category reference.");
    const result = await admin.from("categories").select("slug").eq("id", id).maybeSingle();
    if (result.error || !result.data) return fail("Category not found.");
    existingSlug = result.data.slug;
  }
  const slug = existingSlug ?? slugify(name);
  if (!slug) return fail("Category name must contain letters or numbers.");
  const payload = {name, slug, description: description || null, sort_order: Number(orderText), is_active: active};
  const result = id
    ? await admin.from("categories").update(payload).eq("id",id)
    : await admin.from("categories").insert(payload);
  if (result.error) {
    console.error("Save category failed:", result.error.code, result.error.message);
    return fail(result.error.code === "23505" ? "A category with that URL slug already exists." : "Unable to save this category.");
  }
  revalidatePath("/admin/categories"); revalidatePath("/admin/products"); revalidatePath("/shop"); revalidatePath("/");
  return {error:"",success:id ? "Category updated." : "Category created."};
}


export async function deleteEmptyCategory(
  _previous: CategoryFormState,
  form: FormData
): Promise<CategoryFormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "").trim();
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) {
    return fail("Invalid category reference.");
  }
  if (String(form.get("confirmation") ?? "").trim() !== "DELETE") {
    return fail("Type DELETE to confirm deletion.");
  }
  const admin = createSupabaseAdmin();
  const { error } = await admin.rpc("delete_empty_category", { p_category_id: id });
  if (error) {
    console.error("Category deletion blocked:", error.message);
    if (/contains products/i.test(error.message) || error.code === "23503") {
      return fail("This category contains products. Move or remove them first.");
    }
    return fail("Category could not be deleted. Check that the deletion SQL migration has been applied.");
  }
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/shop");
  revalidatePath("/");
  return { error: "", success: "Category deleted successfully." };
}
