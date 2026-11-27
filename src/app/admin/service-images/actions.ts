
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

const BUCKET = "site-images";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedServices = [
  "catering",
  "pastries",
  "event-decoration",
  "rentals",
] as const;

type ServiceKey = (typeof allowedServices)[number];

function isServiceKey(value: string): value is ServiceKey {
  return allowedServices.some((key) => key === value);
}

export async function updateServiceImage(
  serviceKey: string,
  formData: FormData
) {
  // Every mutation must verify admin access.
  await requireAdmin();

  if (!isServiceKey(serviceKey)) {
    throw new Error("Invalid service.");
  }

  const supabase = createSupabaseAdmin();

  const altText = String(formData.get("alt_text") ?? "")
    .trim()
    .slice(0, 200);

  const file = formData.get("image");
  const hasFile = file instanceof File && file.size > 0;

  if (hasFile) {
    if (file.size > MAX_FILE_SIZE) {
      throw new Error("Maximum image size is 5 MB.");
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      throw new Error(
        "Only JPG, PNG and WebP images are supported."
      );
    }
  }

  // Fetch the existing image so it can be replaced.
  const { data: existing, error: readError } = await supabase
    .from("homepage_service_images")
    .select("image_path")
    .eq("service_key", serviceKey)
    .single();

  if (readError) {
    throw new Error(readError.message);
  }

  let imagePath: string | null = existing.image_path;
  let newImagePath: string | null = null;

  if (hasFile) {
    const extension =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";

    newImagePath =
      `service-images/${serviceKey}/${randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(
        newImagePath,
        await file.arrayBuffer(),
        {
          contentType: file.type,
          upsert: false,
        }
      );

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    imagePath = newImagePath;
  }

  const { error: updateError } = await supabase
    .from("homepage_service_images")
    .update({
      image_path: imagePath,
      alt_text: altText,
      updated_at: new Date().toISOString(),
    })
    .eq("service_key", serviceKey);

  if (updateError) {
    // Remove the new upload if the database update fails.
    if (newImagePath) {
      await supabase.storage
        .from(BUCKET)
        .remove([newImagePath]);
    }

    throw new Error(updateError.message);
  }

  // Clean up the previous image after a successful update.
  if (
    newImagePath &&
    existing.image_path &&
    existing.image_path !== newImagePath &&
    existing.image_path.startsWith("service-images/")
  ) {
    const { error: cleanupError } = await supabase.storage
      .from(BUCKET)
      .remove([existing.image_path]);

    if (cleanupError) {
      console.error(
        "Could not remove previous service image:",
        cleanupError.message
      );
    }
  }

  revalidatePath("/");
  revalidatePath("/admin/service-images");

  redirect("/admin/service-images");
}
