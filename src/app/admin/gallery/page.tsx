
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import {
  saveGalleryItem,
  deleteGalleryItem,
} from "./actions";

type GalleryItem = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  image_path: string;
  alt_text: string;
  is_published: boolean;
  show_on_homepage: boolean;
  sort_order: number;
  created_at: string;
};

const categories = [
  { value: "catering", label: "Catering" },
  { value: "pastries", label: "Pastries & Bakes" },
  { value: "event-decoration", label: "Event Decoration" },
  { value: "rentals", label: "Rentals & Hire" },
];

function GalleryForm({
  item,
}: {
  item?: GalleryItem;
}) {
  const action = saveGalleryItem.bind(
    null,
    item?.id ?? null
  );

  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-semibold">
          Event title
        </label>
        <input
          type="text"
          name="title"
          required
          maxLength={150}
          defaultValue={item?.title ?? ""}
          placeholder="e.g. Elegant Wedding Reception"
          className="w-full rounded-lg border border-gray-300 p-3"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-semibold">
          Category
        </label>
        <select
          name="category"
          required
          defaultValue={item?.category ?? "catering"}
          className="w-full rounded-lg border border-gray-300 p-3"
        >
          {categories.map((category) => (
            <option
              key={category.value}
              value={category.value}
            >
              {category.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-semibold">
          Description
        </label>
        <textarea
          name="description"
          rows={3}
          maxLength={2000}
          defaultValue={item?.description ?? ""}
          placeholder="Describe the event..."
          className="w-full rounded-lg border border-gray-300 p-3"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-semibold">
          Photograph
        </label>
        <input
          type="file"
          name="image"
          accept="image/jpeg,image/png,image/webp"
          required={!item}
          className="block w-full text-sm"
        />
        <p className="mt-1 text-xs text-gray-500">
          JPG, PNG or WebP. Maximum 5 MB.
          {item && " Leave empty to keep the current image."}
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-semibold">
          Image description (alt text)
        </label>
        <input
          type="text"
          name="alt_text"
          maxLength={200}
          defaultValue={item?.alt_text ?? ""}
          placeholder="Describe what is shown in the photo"
          className="w-full rounded-lg border border-gray-300 p-3"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-semibold">
          Display order
        </label>
        <input
          type="number"
          name="sort_order"
          min={-10000}
          max={10000}
          defaultValue={item?.sort_order ?? 0}
          className="w-full rounded-lg border border-gray-300 p-3"
        />
      </div>

      <div className="space-y-3 rounded-lg bg-[#F8F5ED] p-4">
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="is_published"
            defaultChecked={item?.is_published ?? false}
            className="h-4 w-4"
          />
          Publish in the public gallery
        </label>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="show_on_homepage"
            defaultChecked={
              item?.show_on_homepage ?? false
            }
            className="h-4 w-4"
          />
          Feature in homepage Recent Events
        </label>
      </div>

      <button
        type="submit"
        className="rounded-lg bg-[#103F32] px-5 py-3 font-semibold text-white hover:bg-[#07513D]"
      >
        {item ? "Save Changes" : "Add Gallery Photograph"}
      </button>
    </form>
  );
}

async function GalleryAdminContent() {
  await connection();
  await requireAdmin();

  const supabase = createSupabaseAdmin();

  const { data, error } = await supabase
    .from("gallery_items")
    .select(
      "id, title, description, category, image_path, alt_text, is_published, show_on_homepage, sort_order, created_at"
    )
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const items = (data ?? []) as GalleryItem[];

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Link
        href="/admin"
        className="text-sm font-semibold text-[#103F32] underline"
      >
        ← Back to Dashboard
      </Link>

      <div className="my-8">
        <h1 className="font-serif text-4xl text-[#103F32]">
          Gallery Management
        </h1>
        <p className="mt-3 text-gray-600">
          Manage event photographs, public visibility,
          categories and homepage featured images.
        </p>
      </div>

      {/* ADD NEW GALLERY IMAGE */}
      <section className="mb-12 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 font-serif text-2xl text-[#103F32]">
          Add New Event Photograph
        </h2>
        <GalleryForm />
      </section>

      {/* EXISTING GALLERY IMAGES */}
      <section>
        <h2 className="mb-5 font-serif text-3xl text-[#103F32]">
          Existing Photographs ({items.length})
        </h2>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-gray-500">
            No gallery photographs uploaded yet.
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-2">
            {items.map((item) => {
              const imageUrl = supabase.storage
                .from("site-images")
                .getPublicUrl(item.image_path).data.publicUrl;

              const deleteAction =
                deleteGalleryItem.bind(null, item.id);

              return (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
                >
                  <div className="relative h-64 bg-[#103F32]">
                    <Image
                      src={imageUrl}
                      alt={item.alt_text || item.title}
                      fill
                      unoptimized
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>

                  <div className="p-6">
                    <div className="mb-5 flex flex-wrap gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.is_published
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {item.is_published
                          ? "Published"
                          : "Draft"}
                      </span>

                      {item.show_on_homepage && (
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                          Homepage Featured
                        </span>
                      )}
                    </div>

                    <GalleryForm item={item} />

                    <form
                      action={deleteAction}
                      className="mt-6 border-t border-gray-200 pt-5"
                    >
                      <button
                        type="submit"
                        className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
                      >
                        Delete Photograph
                      </button>
                      <p className="mt-2 text-xs text-gray-500">
                        Deletion permanently removes this
                        gallery record and its stored image.
                      </p>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default function GalleryAdminPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center">
          Loading gallery management...
        </div>
      }
    >
      <GalleryAdminContent />
    </Suspense>
  );
}
