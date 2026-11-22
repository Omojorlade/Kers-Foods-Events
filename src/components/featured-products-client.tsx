
"use client";

import Image from "next/image";
import Link from "next/link";
import { getProductImageUrl } from "@/lib/product-images";

type FeaturedProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number | null;
  image_path: string | null;
};

type Props = {
  products: FeaturedProduct[];
};

const currency = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

export default function FeaturedProductsClient({
  products,
}: Props) {
  return (
    <>
      {products.length > 0 ? (
        <div className="product-grid">
          {products.map((product) => {
            const imageUrl = getProductImageUrl(
              product.image_path
            );

            return (
              <article
                key={product.id}
                className="product"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-t-xl bg-[#E9E0CE]">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center px-4 text-center text-sm text-[#103F32]">
                      Product image coming soon
                    </div>
                  )}
                </div>

                <div className="product-content">
                  <h3>{product.name}</h3>

                  {product.description && (
                    <p className="mt-2 text-sm text-gray-600">
                      {product.description}
                    </p>
                  )}

                  <p className="mt-3 font-semibold text-[#103F32]">
                    {product.price === null
                      ? "Price on request"
                      : currency.format(product.price)}
                  </p>

                  <Link
                    href={`/shop/${product.slug}`}
                    className="button button-dark full"
                  >
                    View Details
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="py-6 text-center text-gray-600">
          Featured products will be available soon.
        </p>
      )}

      <div className="center mt-10">
        <Link
          href="/shop"
          className="inline-flex items-center justify-center rounded-lg bg-[#103F32] px-8 py-4 font-semibold text-white transition-colors hover:bg-[#205646]"
        >
          View All Food &amp; Pastries →
        </Link>
      </div>
    </>
  );
}
