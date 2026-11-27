"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { isHeroService } from "@/lib/hero-slides";

export type HeroActionState = { error: string; success: string };
const fail = (message: string): HeroActionState => ({ error: message, success: "" });
const ok = (message: string): HeroActionState => ({ error: "", success: message });
const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i;
const BUCKET = "site-images";

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin/hero");
}

// Prevent off-site destinations in customer-facing links.
function safeHref(raw: string): string | null {
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\") || /[\r\n]/.test(raw)) return null;
  return raw;
}

export async function addHeroSlide(
  _previous: HeroActionState,
  formData: FormData
): Promise<HeroActionState> {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const subtitle = String(formData.get("subtitle") ?? "").trim();
  const service = String(formData.get("service") ?? "").trim();
  const altText = String(formData.get("altText") ?? "").trim();
  const linkHref = safeHref(String(formData.get("linkHref") ?? "/").trim());
  const file = formData.get("image");
  if (title.length < 2 || title.length > 100 || subtitle.length > 250) return fail("Check the slide title and description lengths.");
  if (!isHeroService(service)) return fail("Choose a valid service.");
  if (altText.length < 5 || altText.length > 160) return fail("Add meaningful image alternative text (5–160 characters).");
  if (!linkHref) return fail("Link must be a relative site path such as /shop.");
  if (!(file instanceof File) || !file.size) return fail("Choose a photograph to upload.");
  if (file.size > 5 * 1024 * 1024) return fail("Image must be 5 MB or smaller.");
  const extension: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const ext = extension[file.type];
  if (!ext) return fail("Upload a JPG, PNG or WebP image.");
  // Check file header as well as claimed browser MIME type.
  const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const matches = file.type === "image/jpeg"
    ? signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff
    : file.type === "image/png"
      ? [137,80,78,71,13,10,26,10].every((v,i) => signature[i] === v)
      : String.fromCharCode(...signature.slice(0,4)) === "RIFF" && String.fromCharCode(...signature.slice(8,12)) === "WEBP";
  if (!matches) return fail("Image file format does not match its content.");

  const path = `hero/${randomUUID()}.${ext}`;
  const { error: uploadError } = await admin.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: false,
    cacheControl: "3600",
  });
  if (uploadError) {
    console.error("Hero upload failed", uploadError.message);
    return fail("Image upload failed. Check the site-images Storage bucket.");
  }
  const { error: insertError } = await admin.from("hero_slides").insert({
    title, subtitle, service, alt_text: altText, link_href: linkHref,
    image_path: path, sort_order: 100, is_active: true,
  });
  if (insertError) {
    await admin.storage.from(BUCKET).remove([path]);
    console.error("Hero insert failed", insertError.message);
    return fail("Could not save the slide.");
  }
  refresh();
  return ok("Hero slide uploaded successfully.");
}

export async function updateHeroSlide(
  _previous: HeroActionState,
  formData: FormData
): Promise<HeroActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const subtitle = String(formData.get("subtitle") ?? "").trim();
  const altText = String(formData.get("altText") ?? "").trim();
  const service = String(formData.get("service") ?? "");
  const linkHref = safeHref(String(formData.get("linkHref") ?? "/").trim());
  const sortOrder = Number(String(formData.get("sortOrder") ?? ""));
  if (!UUID.test(id)) return fail("Invalid slide reference.");
  if (title.length < 2 || title.length > 100 || subtitle.length > 250 || altText.length < 5 || altText.length > 160) return fail("Check title, description and alternative text.");
  if (!isHeroService(service) || !linkHref) return fail("Invalid service or link.");
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) return fail("Display order must be between 0 and 9999.");
  const admin = createSupabaseAdmin();
  const { error } = await admin.from("hero_slides").update({
    title, subtitle, alt_text: altText, service, link_href: linkHref,
    sort_order: sortOrder, updated_at: new Date().toISOString(),
  }).eq("id", id);
  if (error) return fail("Unable to update slide.");
  refresh();
  return ok("Slide updated.");
}

export async function toggleHeroSlide(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid slide ID");
  const admin = createSupabaseAdmin();
  const { data, error: lookupError } = await admin.from("hero_slides")
    .select("is_active").eq("id", id).single();
  if (lookupError || !data) throw new Error("Slide not found");
  const { error } = await admin.from("hero_slides")
    .update({ is_active: !data.is_active, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error("Unable to change slide visibility");
  refresh();
}

export async function deleteHeroSlide(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid slide ID");
  const admin = createSupabaseAdmin();
  const { data, error: lookupError } = await admin.from("hero_slides")
    .select("image_path").eq("id", id).single();
  if (lookupError || !data) throw new Error("Slide not found");
  const { error } = await admin.from("hero_slides").delete().eq("id", id);
  if (error) throw new Error("Unable to delete slide");
  const removed = await admin.storage.from(BUCKET).remove([data.image_path]);
  if (removed.error) console.error("Orphaned hero image", removed.error.message);
  refresh();
}
