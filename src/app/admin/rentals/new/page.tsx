
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";

import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import type { RentalCategory } from "@/lib/rentals-types";

import RentalItemForm from "@/components/rentals/RentalItemForm";
import { saveRentalItem } from "../actions";

async function Content() {
  await connection();
  await requireAdmin();

  const { data, error } = await createSupabaseAdmin()
    .from("rental_categories")
    .select("*")
    .order("sort_order");

  if (error) {
    throw new Error(error.message);
  }

  const categories = (data ?? []) as RentalCategory[];

  return (
    <main className="container max-w-3xl py-10">
      <Link
        href="/admin/rentals"
        className="underline"
      >
        ← Rentals dashboard
      </Link>

      <h1 className="my-7 font-serif text-4xl text-[#103F32]">
        Add Rental Equipment
      </h1>

      <p className="mb-6 text-gray-600">
        Add equipment details and upload photographs
        together. Each equipment item belongs to one
        rental category and can have multiple photographs.
      </p>

      <RentalItemForm
        categories={categories}
        action={saveRentalItem.bind(null, null)}
      />
    </main>
  );
}

export default function NewRentalPage() {
  return (
    <Suspense
      fallback={
        <p className="container py-10">
          Loading equipment form...
        </p>
      }
    >
      <Content />
    </Suspense>
  );
}
