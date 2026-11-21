
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import ProductImage from "@/components/ProductImage";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

// Retrieve a single product from Supabase
async function ProductDetails({
  slug,
}: {
  slug: string;
}) {
  const { data: product, error } = await supabase
    .from("products")
    .select(
      `id, name, slug, description, ingredients,
       allergens, price, image_path,
       is_available, is_published,
       category_id`
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .eq("is_available", true)
    .maybeSingle();

  // Handle database errors
  if (error) {
    console.error(
      "Error loading product:",
      error.message
    );

    return (
      <main className="min-h-screen bg-[#F8F5ED] px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h1 className="font-serif text-3xl text-[#103F32]">
            Unable to load product
          </h1>

          <p className="mt-4 text-gray-700">
            We couldn&apos;t load this product right now.
            Please try again later.
          </p>

          <Link
            href="/shop"
            className="mt-6 inline-block rounded-lg bg-[#103F32] px-6 py-3 text-white"
          >
            Back to Shop
          </Link>
        </div>
      </main>
    );
  }

  // Return 404 for unknown or unpublished products
  if (!product) {
    notFound();
  }

  const formattedPrice =
    product.price === null
      ? "Price on request"
      : new Intl.NumberFormat("en-GB", {
          style: "currency",
          currency: "GBP",
        }).format(product.price);

  return (
    <main className="min-h-screen bg-[#F8F5ED]">
      <div className="mx-auto max-w-6xl px-6 py-12">

        {/* Breadcrumb navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-8 text-sm text-[#103F32]"
        >
          <Link
            href="/"
            className="hover:underline"
          >
            Home
          </Link>

          <span className="mx-2">/</span>

          <Link
            href="/shop"
            className="hover:underline"
          >
            Food & Pastries
          </Link>

          <span className="mx-2">/</span>

          <span aria-current="page">
            {product.name}
          </span>
        </nav>

        {/* Product image and details */}
        <div className="grid gap-10 md:grid-cols-2">

          <ProductImage
            name={product.name}
            imagePath={product.image_path}
            priority
          />

          <div>
            <p className="text-sm uppercase tracking-widest text-[#A7813B]">
              KERS Foods & Events
            </p>

            <h1 className="mt-4 font-serif text-4xl text-[#103F32]">
              {product.name}
            </h1>

            <p className="mt-5 text-2xl font-semibold text-[#103F32]">
              {formattedPrice}
            </p>

            <p className="mt-6 leading-relaxed text-gray-700">
              {product.description ??
                "Contact KERS for more information about this product."}
            </p>

            {/* Basket integration comes next */}
            <div className="mt-8 rounded-xl bg-white p-5">
              <p className="font-medium text-[#103F32]">
                Ordering coming soon
              </p>

              <p className="mt-2 text-sm text-gray-600">
                Online order requests will be available
                once our shopping basket is complete.
              </p>
            </div>

            <Link
              href="/shop"
              className="mt-8 inline-block rounded-lg bg-[#103F32] px-6 py-3 font-medium text-white hover:bg-[#205646] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F32]"
            >
              Back to Shop
            </Link>
          </div>
        </div>

        {/* Product information */}
        <section className="mt-16 border-t border-gray-200 pt-8">
          <h2 className="font-serif text-2xl text-[#103F32]">
            Product Information
          </h2>

          {product.ingredients && (
            <div className="mt-6">
              <h3 className="font-semibold text-[#103F32]">
                Ingredients
              </h3>

              <p className="mt-2 text-gray-700">
                {product.ingredients}
              </p>
            </div>
          )}

          {product.allergens?.length > 0 && (
            <div className="mt-6">
              <h3 className="font-semibold text-[#103F32]">
                Allergen Information
              </h3>

              <p className="mt-2 text-gray-700">
                {product.allergens.join(", ")}
              </p>
            </div>
          )}

          {!product.ingredients &&
            !product.allergens?.length && (
              <p className="mt-4 text-gray-700">
                Ingredient and allergen information
                is not yet available online.
                Please contact KERS before ordering
                if you have food allergies or
                dietary requirements.
              </p>
            )}
        </section>
      </div>
    </main>
  );
}

// Resolve Next.js dynamic route parameters
async function ProductRouteContent({
  params,
}: ProductPageProps) {
  const { slug } = await params;

  return <ProductDetails slug={slug} />;
}

// Page entry point
export default function ProductPage({
  params,
}: ProductPageProps) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#F8F5ED] px-6 py-20"
          role="status"
        >
          <div className="mx-auto max-w-6xl">
            <p className="text-[#103F32]">
              Loading product details...
            </p>
          </div>
        </main>
      }
    >
      <ProductRouteContent params={params} />
    </Suspense>
  );
}
