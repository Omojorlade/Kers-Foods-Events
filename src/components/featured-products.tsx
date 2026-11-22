
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import FeaturedProductsClient from "@/components/featured-products-client";

async function FeaturedProductsData() {
  const { data: products, error } = await supabase
    .from("products")
    .select(
      "id, name, slug, description, price, image_path"
    )
    .eq("is_featured", true)
    .eq("is_published", true)
    .eq("is_available", true)
    .order("name")
    .limit(4);

  if (error) {
    console.error(
      "Failed to load featured products:",
      error.message
    );
  }

  return (
    <FeaturedProductsClient products={products ?? []} />
  );
}

export function FeaturedProducts() {
  return (
    <section className="section container">
      <div className="section-heading">
        <h2>Featured Food &amp; Pastries</h2>
        <p>A taste of what KERS has to offer.</p>
      </div>

      <Suspense
        fallback={
          <p className="py-8 text-center text-[#103F32]">
            Loading featured products...
          </p>
        }
      >
        <FeaturedProductsData />
      </Suspense>
    </section>
  );
}
