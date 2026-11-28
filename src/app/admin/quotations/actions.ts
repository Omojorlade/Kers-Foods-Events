"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export type QuoteActionState = { error: string; success: string };

type StoredLine = {
  product_id: string; // Stable quotation-line identifier for existing UI and downstream readers.
  product_name: string;
  quantity: number;
  unit_price: number | null;
  kind: "food" | "rental" | "service";
  service_slug: string;
  source_product_id: string | null;
  rental_item_id: string | null;
  service_id: string | null;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: unknown): value is string {
  return typeof value === "string" && uuidPattern.test(value);
}

function parseMoney(value: FormDataEntryValue | null, allowBlank: boolean): number | null | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (text === "" && allowBlank) return null;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) return undefined;
  const [pounds, pennies = ""] = text.split(".");
  const amount = Number(pounds) * 100 + Number(pennies.padEnd(2, "0"));
  return Number.isSafeInteger(amount) ? amount : undefined;
}

// Parse persisted order snapshots, not browser-submitted names or quantities.
// Legacy food records have no `kind`. New rental/service records have a kind
// and their own authoritative database identifier.
function parseStoredLine(value: unknown): StoredLine | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const kind = row.kind ?? "food";
  if (kind !== "food" && kind !== "rental" && kind !== "service") return null;

  const sourceId = kind === "food" ? row.product_id :
    kind === "rental" ? row.rental_item_id : row.service_id;
  if (!isUuid(sourceId)) return null;

  const name = row.product_name;
  const quantity = row.quantity;
  if (typeof name !== "string" || !name.trim() || name.length > 250 ||
      typeof quantity !== "number" || !Number.isSafeInteger(quantity) ||
      quantity < 1 || quantity > 10000) return null;

  const unitPrice = row.unit_price;
  if (unitPrice !== null && unitPrice !== undefined &&
      (typeof unitPrice !== "number" || !Number.isFinite(unitPrice) || unitPrice < 0)) return null;

  const serviceSlug = typeof row.service_slug === "string" && row.service_slug.trim()
    ? row.service_slug.trim().slice(0, 120)
    : kind === "food" ? "food-pastries" : kind === "rental" ? "rentals-hire" : "other-service";

  return {
    // The existing order details page passes sourceId as item.product_id.
    // QuotationForm uses that same ID as the price input key.
    product_id: sourceId,
    product_name: name.trim(),
    quantity,
    unit_price: typeof unitPrice === "number" ? unitPrice : null,
    kind,
    service_slug: serviceSlug,
    source_product_id: kind === "food" ? sourceId : null,
    rental_item_id: kind === "rental" ? sourceId : null,
    service_id: kind === "service" ? sourceId : null,
  };
}

function fail(message: string): QuoteActionState {
  return { error: message, success: "" };
}

export async function saveQuotationDraft(
  _previous: QuoteActionState,
  formData: FormData
): Promise<QuoteActionState> {
  await requireAdmin();
  const orderId = String(formData.get("orderId") ?? "");
  const notes = String(formData.get("notes") ?? "").trim();
  if (!isUuid(orderId)) return fail("Invalid order reference.");
  if (notes.length > 2000) return fail("Notes must be 2,000 characters or fewer.");

  const admin = createSupabaseAdmin();
  const { data: order, error: orderError } = await admin
    .from("order_requests").select("id, items, status").eq("id", orderId).maybeSingle();
  if (orderError || !order) return fail("Order request not found.");
  if (!["pending_review", "under_review"].includes(order.status)) {
    return fail("This request cannot be edited in the draft quotation workflow.");
  }

  const rawItems: unknown = order.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return fail("The request has no valid products or services.");
  }
  if (rawItems.length > 100) return fail("Too many requested lines.");
  const parsed = rawItems.map(parseStoredLine);
  if (parsed.some((line) => line === null)) {
    return fail("The saved order contains invalid product or service lines.");
  }
  const originalItems = parsed as StoredLine[];
  const identifiers = originalItems.map((line) => line.product_id);
  if (new Set(identifiers).size !== identifiers.length) {
    return fail("Conflicting item identifiers exist in this request.");
  }

  const quotedItems = [];
  for (const item of originalItems) {
    const field = `price_${item.product_id}`;
    if (formData.getAll(field).length !== 1) {
      return fail(`Price field missing or duplicated for ${item.product_name}.`);
    }
    const unitPrice = parseMoney(formData.get(field), true);
    if (unitPrice === undefined) {
      return fail(`Enter a valid price or leave ${item.product_name} blank.`);
    }
    const lineTotal = unitPrice === null ? null : unitPrice * item.quantity;
    if (lineTotal !== null && !Number.isSafeInteger(lineTotal)) {
      return fail(`The calculated total for ${item.product_name} is too large.`);
    }
    quotedItems.push({
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price_pence: unitPrice,
      line_total_pence: lineTotal,
      // Metadata supports service-aware future reports while maintaining
      // the existing quotation preview/finalisation field names.
      kind: item.kind,
      service_slug: item.service_slug,
      source_product_id: item.source_product_id,
      rental_item_id: item.rental_item_id,
      service_id: item.service_id,
    });
  }

  const delivery = parseMoney(formData.get("delivery"), false);
  const setup = parseMoney(formData.get("setup"), false);
  const other = parseMoney(formData.get("other"), false);
  const discount = parseMoney(formData.get("discount"), false);
  if (delivery == null || setup == null || other == null || discount == null) {
    return fail("Enter valid delivery, setup, other charge and discount amounts.");
  }
  const subtotal = quotedItems.reduce((sum, line) => sum + (line.line_total_pence ?? 0), 0);
  const total = subtotal + delivery + setup + other - discount;
  if (!Number.isSafeInteger(subtotal) || !Number.isSafeInteger(total) || total < 0) {
    return fail("The calculated amount is invalid. Check the charges and discount.");
  }

  const { data: existing, error: existingError } = await admin
    .from("quotations").select("id, status")
    .eq("order_request_id", orderId).maybeSingle();
  if (existingError) return fail("Could not check the existing quotation.");
  if (existing && existing.status !== "draft") {
    return fail("This quotation has already been sent or closed.");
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
    const { data: updated, error } = await admin.from("quotations")
      .update(record).eq("id", existing.id).eq("status", "draft")
      .select("id").maybeSingle();
    if (error || !updated) return fail("Could not update the quotation draft.");
  } else {
    const { error } = await admin.from("quotations").insert(record);
    if (error) {
      console.error("Quotation creation failed:", error.message);
      return fail("Could not create the quotation draft.");
    }
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath(`/admin/orders/${orderId}/quotation`);
  revalidatePath("/admin/quotations");
  return { error: "", success: "Quotation draft saved successfully." };
}
