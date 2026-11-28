
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

import type {
  RentalCategory,
  RentalItem,
} from "@/lib/rentals-types";

import {
  saveRentalCategory,
  deleteRentalCategory,
  archiveRentalItem,
} from "./actions";

import DeleteRentalCategoryButton from "@/components/rentals/DeleteRentalCategoryButton";

async function Content() {
  await connection();
  await requireAdmin();

  const db = createSupabaseAdmin();

  const [catResult, itemResult] = await Promise.all([
    db
      .from("rental_categories")
      .select("*")
      .order("sort_order")
      .order("name"),

    db
      .from("rental_items")
      .select("*")
      .order("sort_order")
      .order("name"),
  ]);

  if (catResult.error || itemResult.error) {
    throw new Error(
      catResult.error?.message ??
        itemResult.error?.message
    );
  }

  const categories =
    (catResult.data ?? []) as RentalCategory[];

  const items =
    (itemResult.data ?? []) as RentalItem[];

  const itemCounts = new Map<string, number>();

  for (const item of items) {
    itemCounts.set(
      item.category_id,
      (itemCounts.get(item.category_id) ?? 0) + 1
    );
  }

  return (
    <main className="container py-10">
      <Link
        href="/admin"
        className="text-sm underline"
      >
        ← Back to admin dashboard
      </Link>

      {/* PAGE HEADER */}
      <div className="my-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl text-[#103F32]">
            Rentals &amp; Hire Management
          </h1>

          <p className="mt-2 text-gray-600">
            Manage rental categories, equipment,
            photographs, availability and publishing.
          </p>
        </div>

        <Link
          href="/admin/rentals/new"
          className="button button-gold"
        >
          + Add Equipment
        </Link>
      </div>

      {/* ADD RENTAL CATEGORY */}
      <section className="rounded-xl border bg-white p-6">
        <h2 className="mb-3 font-serif text-2xl text-[#103F32]">
          Add Rental Category
        </h2>

        <p className="mb-5 text-sm text-gray-600">
          Categories organise your rental equipment.
          Photographs are uploaded for individual equipment,
          not for categories.
        </p>

        <form
          action={saveRentalCategory.bind(null, null)}
          className="grid gap-3 md:grid-cols-2"
        >
          <label className="text-sm">
            Category name *
            <input
              name="name"
              required
              className="mt-1 w-full rounded border p-2"
              placeholder="e.g. Outdoor Heating"
            />
          </label>

          <label className="text-sm">
            Slug (optional)
            <input
              name="slug"
              className="mt-1 w-full rounded border p-2"
              placeholder="outdoor-heating"
            />
          </label>

          <label className="text-sm md:col-span-2">
            Description
            <textarea
              name="description"
              rows={2}
              className="mt-1 w-full rounded border p-2"
            />
          </label>

          <label className="text-sm">
            Display order
            <input
              type="number"
              name="sort_order"
              defaultValue={0}
              className="mt-1 w-full rounded border p-2"
            />
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="is_active"
              defaultChecked
            />
            Active on site
          </label>

          <button
            className="button button-dark justify-self-start"
            type="submit"
          >
            Add Category
          </button>
        </form>
      </section>

      {/* CATEGORY MANAGEMENT */}
      <section className="mt-10">
        <h2 className="mb-4 font-serif text-3xl text-[#103F32]">
          Rental Categories ({categories.length})
        </h2>

        {categories.length === 0 ? (
          <div className="rounded-xl border bg-white p-6">
            <p className="text-gray-600">
              No categories yet. Add your first rental
              category above.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {categories.map((category) => {
              const equipmentCount =
                itemCounts.get(category.id) ?? 0;

              const canDelete = equipmentCount === 0;

              const deleteAction =
                deleteRentalCategory.bind(
                  null,
                  category.id
                );

              return (
                <article
                  key={category.id}
                  className="rounded-xl border bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-xl text-[#103F32]">
                        {category.name}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {equipmentCount}{" "}
                        {equipmentCount === 1
                          ? "equipment item"
                          : "equipment items"}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        category.is_active
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {category.is_active
                        ? "Active"
                        : "Hidden"}
                    </span>
                  </div>

                  {category.description && (
                    <p className="mt-3 text-sm leading-relaxed text-gray-600">
                      {category.description}
                    </p>
                  )}

                  {/* CATEGORY ACTIONS */}
                  <div className="mt-5 border-t pt-4">
                    <details>
                      <summary className="cursor-pointer text-sm font-semibold text-[#103F32] underline">
                        Edit Category
                      </summary>

                      <form
                        action={saveRentalCategory.bind(
                          null,
                          category.id
                        )}
                        className="mt-4 grid gap-3 text-sm"
                      >
                        <label>
                          Category name
                          <input
                            name="name"
                            required
                            defaultValue={category.name}
                            className="mt-1 w-full rounded border p-2"
                          />
                        </label>

                        <label>
                          Slug
                          <input
                            name="slug"
                            defaultValue={category.slug}
                            className="mt-1 w-full rounded border p-2"
                          />
                        </label>

                        <label>
                          Description
                          <textarea
                            name="description"
                            rows={3}
                            defaultValue={
                              category.description ?? ""
                            }
                            className="mt-1 w-full rounded border p-2"
                          />
                        </label>

                        <label>
                          Display order
                          <input
                            name="sort_order"
                            type="number"
                            defaultValue={category.sort_order}
                            className="mt-1 w-full rounded border p-2"
                          />
                        </label>

                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            name="is_active"
                            defaultChecked={
                              category.is_active
                            }
                          />
                          Active on site
                        </label>

                        <button
                          className="button button-dark justify-self-start"
                          type="submit"
                        >
                          Save Category
                        </button>
                      </form>
                    </details>

                    {/* DELETE ONLY EMPTY CATEGORIES */}
                    <div className="mt-4">
                      {canDelete ? (
                        <DeleteRentalCategoryButton
                          name={category.name}
                          action={deleteAction}
                        />
                      ) : (
                        <p className="text-xs text-gray-500">
                          This category cannot be deleted
                          while it contains equipment.
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* EQUIPMENT MANAGEMENT */}
      <section className="mt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-3xl text-[#103F32]">
            Rental Equipment ({items.length})
          </h2>

          <Link
            href="/admin/rentals/new"
            className="button button-gold"
          >
            + Add Equipment
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border bg-white p-8">
            <p className="text-gray-600">
              No equipment has been added yet.
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Add equipment under an existing category
              and upload its photographs.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((item) => {
              const categoryName =
                categories.find(
                  (category) =>
                    category.id === item.category_id
                )?.name ?? "Unknown category";

              return (
                <article
                  key={item.id}
                  className="rounded-xl border bg-white p-5 shadow-sm"
                >
                  <h3 className="font-serif text-xl text-[#103F32]">
                    {item.name}
                  </h3>

                  <p className="mt-2 text-sm text-gray-600">
                    {categoryName}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full bg-[#F8F5ED] px-3 py-1 text-xs text-[#103F32]">
                      {item.is_published
                        ? "Published"
                        : "Draft"}
                    </span>

                    <span className="rounded-full bg-[#F8F5ED] px-3 py-1 text-xs text-[#103F32]">
                      {item.is_available
                        ? "Available"
                        : "Unavailable"}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      href={`/admin/rentals/${item.id}/edit`}
                      className="button button-dark"
                    >
                      Edit &amp; Photos
                    </Link>

                    <form
                      action={archiveRentalItem.bind(
                        null,
                        item.id
                      )}
                    >
                      <button
                        type="submit"
                        className="button button-outline"
                      >
                        Hide &amp; Archive
                      </button>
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

export default function RentalAdminPage() {
  return (
    <Suspense
      fallback={
        <p className="container py-10">
          Loading rentals...
        </p>
      }
    >
      <Content />
    </Suspense>
  );
}
