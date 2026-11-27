"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export type PaymentActionState = { error: string; success: string };
const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const response = (error = "", success = ""): PaymentActionState => ({ error, success });

function refreshOrder(orderId: string) {
  revalidatePath("/admin/orders");
  revalidatePath("/admin/quotations");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath(`/admin/orders/${orderId}/payments`);
}

export async function recordPayment(
  _previousState: PaymentActionState,
  formData: FormData,
): Promise<PaymentActionState> {
  await requireAdmin();

  const orderId = String(formData.get("orderId") ?? "").trim();
  const amountText = String(formData.get("amount") ?? "").trim();
  const receivedOn = String(formData.get("receivedOn") ?? "").trim();
  const paymentReference = String(formData.get("paymentReference") ?? "").trim();
  const confirmBooking = formData.get("confirmBooking") === "yes";

  if (!UUID.test(orderId)) return response("Invalid order reference.");
  if (!/^(?:0|[1-9]\d{0,8})(?:\.\d{1,2})?$/.test(amountText)) {
    return response("Enter a valid payment amount in pounds, such as 50 or 50.25.");
  }
  const [whole, fraction = ""] = amountText.split(".");
  const amountPence = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(amountPence) || amountPence <= 0) {
    return response("Payment amount must be greater than zero.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(receivedOn)) {
    return response("Select the actual date the payment was received.");
  }
  const date = new Date(`${receivedOn}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== receivedOn) {
    return response("Invalid payment date.");
  }
  if (paymentReference.length > 150) return response("Reference is too long.");
  if (formData.get("bankVerified") !== "yes") {
    return response("Verify the payment in the business bank account first.");
  }
  if (confirmBooking && formData.get("termsConfirmed") !== "yes") {
    return response("Confirm the agreed deposit, price and availability before confirming the order.");
  }

  const admin = createSupabaseAdmin();
  const { error } = await admin.rpc("record_verified_order_payment", {
    p_order_id: orderId,
    p_amount_pence: amountPence,
    p_received_on: receivedOn,
    p_payment_reference: paymentReference || null,
    p_confirm_booking: confirmBooking,
  });
  if (error) {
    console.error("Payment recording failed:", error.message);
    return response(error.message);
  }
  refreshOrder(orderId);
  return response("", confirmBooking
    ? "Verified payment recorded and order confirmed."
    : "Verified payment recorded successfully.");
}

export async function markOrderCompleted(
  _previousState: PaymentActionState,
  formData: FormData,
): Promise<PaymentActionState> {
  await requireAdmin();
  const orderId = String(formData.get("orderId") ?? "").trim();
  if (!UUID.test(orderId)) return response("Invalid order reference.");
  if (formData.get("fulfilled") !== "yes") {
    return response("Confirm the order has been fulfilled.");
  }
  const admin = createSupabaseAdmin();
  const { error } = await admin.rpc("complete_paid_order", {
    p_order_id: orderId,
  });
  if (error) {
    console.error("Order completion failed:", error.message);
    return response(error.message);
  }
  refreshOrder(orderId);
  return response("", "Order marked completed.");
}
