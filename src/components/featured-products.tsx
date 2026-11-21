
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import FeaturedProductsClient from "./featured-products-client";

async function FeaturedProductsData() {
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
          "id, name, slug, category_id, price, image_path"
        )
        .eq("is_featured", true)
        .eq("is_published", true)
        .eq("is_available", true)
        .order("created_at", {
          ascending: false,
        }),
    ]);

  if (categoryResult.error || productResult.error) {
    console.error(
      "Failed to load featured products:",
      categoryResult.error ?? productResult.error
    );

    return (
      <section className="section container">
        <h2>Our Food & Pastries</h2>
        <p>Featured products are temporarily unavailable.</p>
      </section>
    );
  }

  return (
    <FeaturedProductsClient
      categories={categoryResult.data ?? []}
      products={productResult.data ?? []}
    />
  );
}

export function FeaturedProducts() {
  return (
    <Suspense
      fallback={
        <section className="section container">
          <div className="section-heading">
            <h2>Our Food & Pastries</h2>
            <p>Loading featured products...</p>
          </div>
        </section>
      }
    >
      <FeaturedProductsData />
    </Suspense>
  );
}
