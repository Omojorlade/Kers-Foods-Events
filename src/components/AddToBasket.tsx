
"use client";

import { useState } from "react";
import Link from "next/link";
import { useBasket } from "@/hooks/useBasket";

type Props = {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number | null;
    image_path: string | null;
  };
};

export default function AddToBasket({ product }: Props) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const { addItem } = useBasket();

  function handleAdd() {
    addItem(
      {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        imagePath: product.image_path,
      },
      quantity
    );

    setAdded(true);
  }

  return (
    <div className="mt-8 rounded-xl bg-white p-6 shadow-sm">
      <label
        htmlFor="product-quantity"
        className="block font-semibold text-[#103F32]"
      >
        Quantity
      </label>

      <div className="mt-3 flex items-center gap-4">
        <button
          type="button"
          aria-label="Decrease quantity"
          disabled={quantity <= 1}
          onClick={() => {
            setQuantity((q) => Math.max(1, q - 1));
            setAdded(false);
          }}
          className="rounded-lg border px-4 py-2 disabled:opacity-40"
        >
          −
        </button>

        <output
          id="product-quantity"
          aria-live="polite"
          className="min-w-8 text-center font-semibold"
        >
          {quantity}
        </output>

        <button
          type="button"
          aria-label="Increase quantity"
          disabled={quantity >= 100}
          onClick={() => {
            setQuantity((q) => Math.min(100, q + 1));
            setAdded(false);
          }}
          className="rounded-lg border px-4 py-2 disabled:opacity-40"
        >
          +
        </button>
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className="mt-6 w-full rounded-lg bg-[#103F32] px-6 py-3 font-medium text-white hover:bg-[#205646]"
      >
        Add to Basket
      </button>

      {added && (
        <div
          className="mt-4 rounded-lg bg-[#EAF4EE] p-4"
          role="status"
        >
          <p className="font-medium text-[#103F32]">
            Added to your basket!
          </p>

          <Link
            href="/basket"
            className="mt-2 inline-block font-medium text-[#103F32] underline"
          >
            View Basket
          </Link>
        </div>
      )}

      <p className="mt-4 text-sm text-gray-600">
        No payment is taken online. Your order and
        any additional charges require confirmation
        from KERS.
      </p>
    </div>
  );
}
