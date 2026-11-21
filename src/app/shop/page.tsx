
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import ShopCatalogue from "@/components/ShopCatalogue";

// Fetch categories and products from Supabase
async function ShopCatalogueData() {
  const [categoryResult, productResult] =
    await Promise.all([
      supabase
        .from("categories")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("sort_order"),

      supabase
        .from("products")
        .select(
          "id, name, slug, category_id, description, price, image_path"
        )
        .eq("is_published", true)
        .eq("is_available", true)
        .order("name"),
    ]);

  // Handle database errors
  if (categoryResult.error || productResult.error) {
    console.error(
      "Catalogue loading failed:",
      categoryResult.error ?? productResult.error
    );

    return (
      <main className="min-h-screen bg-[#F8F5ED] px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h1 className="font-serif text-3xl text-[#103F32]">
            Food & Pastries
          </h1>

          <p className="mt-4" role="alert">
            We couldn&apos;t load our products right now.
            Please try again later.
          </p>
        </div>
      </main>
    );
  }

  // Render the shop with database products
  return (
    <ShopCatalogue
      categories={categoryResult.data ?? []}
      products={productResult.data ?? []}
    />
  );
}

// Main page with Suspense boundary
export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F8F5ED]">
          <section className="bg-[#103F32] px-6 py-16 text-center">
            <h1 className="font-serif text-4xl text-white">
              Food & Pastries
            </h1>
          </section>

          <div
            className="mx-auto max-w-6xl px-6 py-12"
            role="status"
            aria-live="polite"
          >
            <p className="text-[#103F32]">
              Loading our products...
            </p>
          </div>
        </main>
      }
    >
      <ShopCatalogueData />
    </Suspense>
  );
}
