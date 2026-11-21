
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { getProductImageUrl } from "@/lib/product-images";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  category_id: string;
  price: number | null;
  image_path: string | null;
};

type Props = {
  categories: Category[];
  products: Product[];
};

export default function FeaturedProductsClient({
  categories,
  products,
}: Props) {
  const [category, setCategory] = useState("all");

  const visible = products
    .filter(
      (product) =>
        category === "all" ||
        product.category_id === category
    )
    .slice(0, 4);

  const formatPrice = (price: number | null) => {
    if (price === null) {
      return "Price on request";
    }

    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(price);
  };

  return (
    <section
      className="section container"
      aria-labelledby="products-title"
    >
      <div className="section-heading">
        <h2 id="products-title">
          Our Food & Pastries
        </h2>
        <p>
          Freshly prepared favourites for your
          next celebration.
        </p>
      </div>

      <div
        className="category-tabs"
        role="group"
        aria-label="Filter featured products by category"
      >
        <button
          type="button"
          className={
            "pill " + (category === "all" ? "active" : "")
          }
          aria-pressed={category === "all"}
          onClick={() => setCategory("all")}
        >
          All Items
        </button>

        {categories.map((item) => (
          <button
            key={item.id}
            type="button"
            className={
              "pill " +
              (category === item.id ? "active" : "")
            }
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className="product-grid">
        {visible.length === 0 ? (
          <p className="empty">
            No featured products in this category yet.
          </p>
        ) : (
          visible.map((product) => {
            const imageUrl = getProductImageUrl(
              product.image_path
            );

            return (
              <article
                className="product"
                key={product.id}
              >
                <Image
                  src={
                    imageUrl ??
                    "/images/pastries.svg"
                  }
                  alt={
                    imageUrl
                      ? `Illustrative image of ${product.name}`
                      : `Placeholder image for ${product.name}`
                  }
                  width={550}
                  height={350}
                  className="object-cover"
                />

                <div className="product-content">
                  <h3>{product.name}</h3>

                  <p>
                    {formatPrice(product.price)}
                  </p>

                  <Link
                    className="button button-dark full"
                    href={`/shop/${product.slug}`}
                  >
                    View Details
                  </Link>
                </div>
              </article>
            );
          })
        )}
      </div>

      <div className="center">
        <Link
          className="button button-outline"
          href="/shop"
        >
          View All Products →
        </Link>
      </div>
    </section>
  );
}
