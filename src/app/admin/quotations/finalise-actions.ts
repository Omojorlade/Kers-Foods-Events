"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export type FinaliseState = {
  error: string;
  success: string;
};

type QuoteItem = {
  product_name?: unknown;
  quantity?: unknown;
  unit_price_pence?: unknown;
  line_total_pence?: unknown;
};

const errorState = (error: string): FinaliseState => ({ error, success: "" });
const successState = (success: string): FinaliseState => ({ error: "", success });

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function ukToday(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validPence(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export async function finaliseQuotation(
  _previousState: FinaliseState,
  formData: FormData,
): Promise<FinaliseState> {
  try {
    await requireAdmin();

    const orderId = String(formData.get("orderId") ?? "").trim();
    const expiresOn = String(formData.get("expiresOn") ?? "").trim();
    const paymentTerms = String(formData.get("paymentTerms") ?? "").trim();

    if (!isUuid(orderId)) return errorState("Invalid order request.");
    if (!validDate(expiresOn) || expiresOn < ukToday()) {
      return errorState("Choose a valid quotation expiry date (today or later).");
    }
    if (paymentTerms.length < 5 || paymentTerms.length > 1000) {
      return errorState("Payment terms must be between 5 and 1,000 characters.");
    }

    const admin = createSupabaseAdmin();

    const { data: quotation, error: quotationError } = await admin
      .from("quotations")
      .select(
        "id, status, items, subtotal_pence, delivery_charge_pence, setup_charge_pence, other_charge_pence, discount_pence, total_pence",
      )
      .eq("order_request_id", orderId)
      .maybeSingle();

    if (quotationError) {
      console.error("Unable to load quotation:", quotationError.message);
      return errorState("Unable to load the quotation. Please try again.");
    }
    if (!quotation) return errorState("Save a quotation draft before finalising.");
    if (quotation.status !== "draft") {
      return errorState("Only draft quotations can be finalised.");
    }

    const items = quotation.items;
    if (!Array.isArray(items) || items.length === 0) {
      return errorState("Add quotation items before finalising.");
    }

    let calculatedSubtotal = 0;
    for (const rawItem of items as QuoteItem[]) {
      const quantity = rawItem.quantity;
      const unitPrice = rawItem.unit_price_pence;
      const lineTotal = rawItem.line_total_pence;

      if (
        typeof rawItem.product_name !== "string" ||
        !rawItem.product_name.trim() ||
        !Number.isSafeInteger(quantity) ||
        (quantity as number) <= 0 ||
        !validPence(unitPrice) ||
        !validPence(lineTotal) ||
        lineTotal !== unitPrice * (quantity as number)
      ) {
        return errorState(
          "All products must have valid prices and totals before finalising.",
        );
      }
      calculatedSubtotal += lineTotal;
    }

    const delivery = quotation.delivery_charge_pence;
    const setup = quotation.setup_charge_pence;
    const other = quotation.other_charge_pence;
    const discount = quotation.discount_pence;

    if (
      !validPence(calculatedSubtotal) ||
      !validPence(quotation.subtotal_pence) ||
      !validPence(delivery) ||
      !validPence(setup) ||
      !validPence(other) ||
      !validPence(discount) ||
      !validPence(quotation.total_pence)
    ) {
      return errorState("Quotation amounts are invalid. Please review the draft.");
    }

    const expectedTotal = calculatedSubtotal + delivery + setup + other - discount;
    if (
      calculatedSubtotal !== quotation.subtotal_pence ||
      expectedTotal < 0 ||
      !Number.isSafeInteger(expectedTotal) ||
      expectedTotal !== quotation.total_pence
    ) {
      return errorState(
        "Quotation totals do not match. Please review and save the draft again.",
      );
    }

    // Payment details always come from the protected business settings row,
    // never from client-submitted form values.
    const { data: paymentSettings, error: settingsError } = await admin
      .from("business_payment_settings")
      .select("payment_method, bank_name, account_name, sort_code, account_number")
      .eq("id", 1)
      .maybeSingle();

    if (settingsError || !paymentSettings) {
      if (settingsError) console.error("Payment settings:", settingsError.message);
      return errorState(
        "Unable to load business payment settings. Please save them in Admin → Business Settings.",
      );
    }

    const paymentMethod = paymentSettings.payment_method;
    if (
      paymentMethod !== "bank_transfer" &&
      paymentMethod !== "arranged_separately"
    ) {
      return errorState("Select a valid payment method in Business Settings.");
    }

    if (paymentMethod === "bank_transfer") {
      const bankName = paymentSettings.bank_name?.trim() ?? "";
      const accountName = paymentSettings.account_name?.trim() ?? "";
      const sortCode = (paymentSettings.sort_code ?? "").replace(/\D/g, "");
      const accountNumber = (paymentSettings.account_number ?? "").replace(/\s/g, "");
      if (
        bankName.length < 2 ||
        accountName.length < 2 ||
        !/^\d{6}$/.test(sortCode) ||
        !/^\d{8}$/.test(accountNumber)
      ) {
        return errorState("Complete the bank details in Business Settings before finalising.");
      }
    }

    const { data: updated, error: updateError } = await admin
      .from("quotations")
      .update({
        status: "ready",
        expires_on: expiresOn,
        payment_terms: paymentTerms,
        payment_method: paymentMethod,
        bank_name: paymentMethod === "bank_transfer" ? paymentSettings.bank_name : null,
        account_name: paymentMethod === "bank_transfer" ? paymentSettings.account_name : null,
        sort_code: paymentMethod === "bank_transfer" ? paymentSettings.sort_code : null,
        account_number: paymentMethod === "bank_transfer" ? paymentSettings.account_number : null,
        finalized_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", quotation.id)
      .eq("status", "draft")
      .select("id")
      .maybeSingle();

    if (updateError) {
      console.error("Unable to finalise quotation:", updateError.message);
      return errorState("Unable to finalise quotation. Please try again.");
    }
    if (!updated) {
      return errorState("This quotation has changed. Refresh the page before continuing.");
    }

    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath(`/admin/orders/${orderId}/quotation`);
    revalidatePath("/admin/orders");

    return successState("Quotation finalised. Review it before sharing with the customer.");
  } catch (error) {
    console.error("Finalise quotation failed:", error);
    return errorState("Unable to finalise quotation. Please try again or sign in again.");
  }
}

export async function confirmQuotationSent(
  _previousState: FinaliseState,
  formData: FormData,
): Promise<FinaliseState> {
  try {
    await requireAdmin();
    const orderId = String(formData.get("orderId") ?? "").trim();
    const confirmed = String(formData.get("confirmed") ?? "");

    if (!isUuid(orderId)) return errorState("Invalid order request.");
    if (confirmed !== "yes") {
      return errorState("Confirm that you actually sent the quotation first.");
    }

    const admin = createSupabaseAdmin();
    // The database function atomically transitions the ready quotation to sent
    // and its associated order request to quoted.
    const { error } = await admin.rpc("confirm_quotation_sent", {
      p_order_id: orderId,
    });

    if (error) {
      console.error("Unable to confirm quotation sent:", error.message);
      return errorState(
        "Unable to mark quotation as sent. Make sure it is finalised and the request is eligible.",
      );
    }

    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath(`/admin/orders/${orderId}/quotation`);
    revalidatePath("/admin/orders");

    return successState("Quotation marked as sent and order request updated to Quoted.");
  } catch (error) {
    console.error("Confirm quotation sent failed:", error);
    return errorState("Unable to update quotation. Please try again or sign in again.");
  }
}
