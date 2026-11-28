"use client";

import { useState } from "react";
import { addToUnifiedBasket, MAX_BASKET_QUANTITY, type UnifiedBasketItem } from "@/lib/unified-basket";

type Props = Pick<UnifiedBasketItem,"kind"|"id"|"name"|"category"> & {
  disabled?: boolean; className?: string; unitPrice?: number | null; serviceSlug?: string;
};
export default function AddToEnquiryButton({ kind, id, name, category, disabled, className, unitPrice, serviceSlug }: Props) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  return <div className="flex flex-wrap items-center gap-2">
    <label className="text-sm text-[#103F32]">Qty
      <input aria-label={`Quantity for ${name}`} type="number" min={1} max={MAX_BASKET_QUANTITY} value={quantity}
        onChange={e => {setQuantity(Math.max(1, Math.min(MAX_BASKET_QUANTITY, Math.trunc(Number(e.target.value)) || 1))); setAdded(false);}}
        className="ml-2 w-20 rounded-lg border border-[#D6CCBA] px-2 py-2" />
    </label>
    <button type="button" disabled={disabled} onClick={() => {
      addToUnifiedBasket({ kind, id, name, category, serviceSlug: serviceSlug ?? (kind === "rental" ? "rentals-hire" : "food-pastries"), unitPrice }, quantity);
      setAdded(true);
    }} className={className ?? "button button-gold disabled:cursor-not-allowed disabled:opacity-50"}>
      {added ? "Add More" : "Add to Basket"}
    </button>
    {added && <span role="status" className="text-xs text-[#103F32]">Added to basket</span>}
  </div>;
}
