
"use client";

import useLocalStorageState from "use-local-storage-state";

export type BasketItem = {
  id: string;
  slug: string;
  name: string;
  price: number | null;
  imagePath: string | null;
  quantity: number;
};

const MAX_QUANTITY = 100;
const EMPTY_BASKET: BasketItem[] = [];

export function useBasket() {
  const [items, setItems] = useLocalStorageState<BasketItem[]>(
    "kers-order-basket-v1",
    { defaultValue: EMPTY_BASKET }
  );

  function addItem(
    product: Omit<BasketItem, "quantity">,
    quantity: number
  ) {
    const requested = Math.trunc(quantity);

    if (!Number.isFinite(requested) || requested < 1) {
      return;
    }

    setItems((current) => {
      const existing = current.find(
        (item) => item.id === product.id
      );

      if (existing) {
        return current.map((item) =>
          item.id === product.id
            ? {
                ...product,
                quantity: Math.min(
                  MAX_QUANTITY,
                  item.quantity + requested
                ),
              }
            : item
        );
      }

      return [
        ...current,
        {
          ...product,
          quantity: Math.min(
            MAX_QUANTITY,
            requested
          ),
        },
      ];
    });
  }

  function updateQuantity(id: string, quantity: number) {
    const nextQuantity = Math.trunc(quantity);

    if (!Number.isFinite(nextQuantity)) {
      return;
    }

    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: Math.max(
                1,
                Math.min(MAX_QUANTITY, nextQuantity)
              ),
            }
          : item
      )
    );
  }

  function removeItem(id: string) {
    setItems((current) =>
      current.filter((item) => item.id !== id)
    );
  }

  function clearBasket() {
    setItems([]);
  }

  const itemCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotal = items.reduce(
    (total, item) =>
      total + (item.price ?? 0) * item.quantity,
    0
  );

  const hasUnpricedItems = items.some(
    (item) => item.price === null
  );

  return {
    items,
    itemCount,
    subtotal,
    hasUnpricedItems,
    addItem,
    updateQuantity,
    removeItem,
    clearBasket,
  };
}
