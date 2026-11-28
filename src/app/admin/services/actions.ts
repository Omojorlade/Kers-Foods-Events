"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

function val(f: FormData, k: string, limit = 2000) {
  return String(f.get(k) ?? "").trim().slice(0, limit);
}
function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
}
export async function saveKersService(id: string | null, form: FormData) {
  await requireAdmin();
  const name = val(form, "name", 120);
  const slug = slugify(val(form, "slug", 120) || name);
  if (!name || !slug) throw new Error("Service name and slug required");
  const n = Number(val(form, "sort_order", 10));
  const values = {
    name, slug, description: val(form, "description", 2000),
    is_active: form.get("is_active") === "on",
    sort_order: Number.isSafeInteger(n) ? n : 0,
    updated_at: new Date().toISOString(),
  };
  const db = createSupabaseAdmin();
  const result = id ? await db.from("kers_services").update(values).eq("id", id).select("id").single()
    : await db.from("kers_services").insert(values).select("id").single();
  if (result.error || !result.data) throw new Error(result.error?.message ?? "Service could not be saved");
  revalidatePath("/admin/services"); revalidatePath("/request-quote");
  redirect("/admin/services");
}
