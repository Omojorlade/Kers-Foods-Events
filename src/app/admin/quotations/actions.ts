
"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export type QuoteActionState = {
  error: string;
  success: string;
};

type RequestedItem = {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number | null;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseMoney(
  value: FormDataEntryValue | null,
  allowBlank: boolean
): number | null | undefined {
  if (typeof value !== "string") return undefined;

  const text = value.trim();

  if (text === "" && allowBlank) return null;

  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) {
    return undefined;
  }

  const [pounds, pennies = ""] = text.split(".");

  return (
    Number(pounds) * 100 +
    Number(pennies.padEnd(2, "0"))
  );
}

function isRequestedItem(
  value: unknown
): value is RequestedItem {
  if (!value || typeof value !== "object") return false;

  const item = value as Record<string, unknown>;

  return (
    typeof item.product_id === "string" &&
    uuidPattern.test(item.product_id) &&
    typeof item.product_name === "string" &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= 100
  );
}

function fail(message: string): QuoteActionState {
  return { error: message, success: "" };
}

export async function saveQuotationDraft(
  _previous: QuoteActionState,
  formData: FormData
): Promise<QuoteActionState> {
  // Authentication and authorisation happen on the server.
  await requireAdmin();

  const orderId = String(formData.get("orderId") ?? "");
  const notes = String(formData.get("notes") ?? "").trim();

  if (!uuidPattern.test(orderId)) {
    return fail("Invalid order reference.");
  }

  if (notes.length > 2000) {
    return fail("Notes must be 2,000 characters or fewer.");
  }

  const admin = createSupabaseAdmin();

  const { data: order, error: orderError } =
    await admin
      .from("order_requests")
      .select("id, items, status")
      .eq("id", orderId)
      .maybeSingle();

  if (orderError || !order) {
    return fail("Order request not found.");
  }

  if (
    !["pending_review", "under_review"].includes(
      order.status
    )
  ) {
    return fail(
      "This request cannot be edited in the draft quotation workflow."
    );
  }

  const rawItems: unknown = order.items;

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return fail("The request has no valid products.");
  }

  if (!rawItems.every(isRequestedItem)) {
    return fail("The saved order contains invalid products.");
  }

  const originalItems: RequestedItem[] = rawItems;

  const productIds = originalItems.map(
    (item) => item.product_id
  );

  if (new Set(productIds).size !== productIds.length) {
    return fail("Duplicate products exist in the order.");
  }

  const quotedItems = [];

  for (const item of originalItems) {
    const unitPrice = parseMoney(
      formData.get(`price_${item.product_id}`),
      true
    );

    if (unitPrice === undefined) {
      return fail(
        `Enter a valid price or leave ${item.product_name} blank.`
      );
    }

    quotedItems.push({
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price_pence: unitPrice,
      line_total_pence:
        unitPrice === null
          ? null
          : unitPrice * item.quantity,
    });
  }

  const delivery = parseMoney(
    formData.get("delivery"),
    false
  );
  const setup = parseMoney(
    formData.get("setup"),
    false
  );
  const other = parseMoney(
    formData.get("other"),
    false
  );
  const discount = parseMoney(
    formData.get("discount"),
    false
  );

  if (
    delivery == null ||
    setup == null ||
    other == null ||
    discount == null
  ) {
    return fail(
      "Enter valid delivery, setup, other charge and discount amounts."
    );
  }

  const subtotal = quotedItems.reduce(
    (sum, item) => sum + (item.line_total_pence ?? 0),
    0
  );

  const total =
    subtotal + delivery + setup + other - discount;

  if (
    !Number.isSafeInteger(subtotal) ||
    !Number.isSafeInteger(total) ||
    total < 0
  ) {
    return fail(
      "The calculated amount is invalid. Check the charges and discount."
    );
  }

  const { data: existing, error: existingError } =
    await admin
      .from("quotations")
      .select("id, status")
      .eq("order_request_id", orderId)
      .maybeSingle();

  if (existingError) {
    return fail("Could not check the existing quotation.");
  }

  if (existing && existing.status !== "draft") {
    return fail(
      "This quotation has already been sent or closed."
    );
  }

  const record = {
    order_request_id: orderId,
    items: quotedItems,
    subtotal_pence: subtotal,
    delivery_charge_pence: delivery,
    setup_charge_pence: setup,
    other_charge_pence: other,
    discount_pence: discount,
    total_pence: total,
    notes: notes || null,
    status: "draft",
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    const { data: updated, error } = await admin
      .from("quotations")
      .update(record)
      .eq("id", existing.id)
      .eq("status", "draft")
      .select("id")
      .maybeSingle();

    if (error || !updated) {
      return fail(
        "Could not update the quotation draft."
      );
    }
  } else {
    const { error } = await admin
      .from("quotations")
      .insert(record);

    if (error) {
      console.error(
        "Quotation creation failed:",
        error.message
      );

      return fail(
        "Could not create the quotation draft."
      );
    }
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);

  return {
    error: "",
    success: "Quotation draft saved successfully.",
  };
}
