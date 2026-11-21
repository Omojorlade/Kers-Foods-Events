
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import ProductImage from "@/components/ProductImage";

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
  description: string | null;
  price: number | null;
  image_path: string | null;
};

type Props = {
  categories: Category[];
  products: Product[];
};

export default function ShopCatalogue({
  categories,
  products,
}: Props) {
  const [selectedCategory, setSelectedCategory] =
    useState("all");

  const [search, setSearch] = useState("");

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" ||
        product.category_id === selectedCategory;

      const matchesSearch =
        product.name
          .toLowerCase()
          .includes(search.trim().toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, search]);

  return (
    <main className="min-h-screen bg-[#F8F5ED]">
      <section className="bg-[#103F32] px-6 py-16 text-center text-white">
        <p className="text-sm uppercase tracking-widest text-[#C8A86B]">
          KERS Foods & Events
        </p>

        <h1 className="mt-4 font-serif text-4xl md:text-5xl">
          Food & Pastries
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-sm">
          Freshly prepared favourites for everyday
          treats, parties and special occasions.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-8">
          <label
            htmlFor="product-search"
            className="mb-2 block font-medium text-[#103F32]"
          >
            Search products
          </label>

          <input
            id="product-search"
            type="search"
            placeholder="Search pastries, snacks..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-[#262626] focus:outline-2 focus:outline-[#103F32]"
          />
        </div>

        <div
          className="mb-8 flex flex-wrap gap-3"
          aria-label="Product categories"
        >
          <button
            type="button"
            aria-pressed={selectedCategory === "all"}
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full border px-5 py-2 text-sm ${
              selectedCategory === "all"
                ? "bg-[#103F32] text-white"
                : "border-[#C8A86B] bg-white text-[#103F32]"
            }`}
          >
            All Items
          </button>

          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              aria-pressed={
                selectedCategory === category.id
              }
              onClick={() =>
                setSelectedCategory(category.id)
              }
              className={`rounded-full border px-5 py-2 text-sm ${
                selectedCategory === category.id
                  ? "bg-[#103F32] text-white"
                  : "border-[#C8A86B] bg-white text-[#103F32]"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>

        <p className="mb-6 text-sm text-gray-600">
          {filteredProducts.length} products found
        </p>

        {filteredProducts.length === 0 ? (
          <div className="rounded-xl border bg-white p-12 text-center">
            <h2 className="text-xl font-semibold text-[#103F32]">
              No products available
            </h2>
            <p className="mt-2 text-gray-600">
              Please try another category or search.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="overflow-hidden rounded-xl bg-white shadow-sm"
              >

                <ProductImage
                  name={product.name}
                  imagePath={product.image_path}
                />

                <div className="p-5">
                  <h2 className="font-semibold text-[#103F32]">
                     <Link
                        href={`/shop/${product.slug}`}
                        className="hover:underline focus-visible:outline-2 focus-visible:outline-[#103F32]"
                    >
                        {product.name}
                    </Link>
                  </h2>
                  <p className="mt-2 text-sm text-gray-600">
                    {product.description ??
                      "Freshly prepared by KERS"}
                  </p>

                  <p className="mt-4 font-semibold text-[#103F32]">
                    {product.price === null
                      ? "Price on request"
                      : new Intl.NumberFormat("en-GB", {
                          style: "currency",
                          currency: "GBP",
                        }).format(product.price)}
                  </p>

                  <span className="mt-4 block rounded-lg bg-gray-100 px-4 py-3 text-center text-sm text-gray-600">
                    
                    <Link
                    href={`/shop/${product.slug}`}
                    className="mt-4 block rounded-lg bg-[#103F32] px-4 py-3 text-center text-sm font-medium text-white hover:bg-[#205646]"
                    >
                    View Details
                    </Link>

                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
