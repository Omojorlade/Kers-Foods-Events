
"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export type StatusActionState = {
  error: string;
  success: string;
};

const allowedStatuses = [
  "pending_review",
  "under_review",
  "declined",
  "cancelled",
] as const;

type EditableStatus = (typeof allowedStatuses)[number];

function isEditableStatus(
  value: string
): value is EditableStatus {
  return allowedStatuses.some(
    (status) => status === value
  );
}

export async function updateOrderStatus(
  _previousState: StatusActionState,
  formData: FormData
): Promise<StatusActionState> {
  // Never trust a request just because it came
  // from the admin dashboard.
  await requireAdmin();

  const orderId = String(formData.get("orderId") ?? "");
  const status = String(formData.get("status") ?? "");

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(orderId)) {
    return {
      error: "Invalid order request reference.",
      success: "",
    };
  }

  if (!isEditableStatus(status)) {
    return {
      error: "Invalid status selection.",
      success: "",
    };
  }

  const admin = createSupabaseAdmin();

  const { data: existing, error: fetchError } =
    await admin
      .from("order_requests")
      .select("status")
      .eq("id", orderId)
      .maybeSingle();

  if (fetchError || !existing) {
    return {
      error: "Order request could not be found.",
      success: "",
    };
  }

  // Later workflow stages must use the
  // quotation and fulfilment features.
  if (!isEditableStatus(existing.status)) {
    return {
      error:
        "This request is already in a later workflow stage.",
      success: "",
    };
  }

  if (
    (existing.status === "declined" ||
      existing.status === "cancelled") &&
    status !== existing.status
  ) {
    return {
      error:
        "This request is closed and cannot be changed here.",
      success: "",
    };
  }

  const { data: updated, error: updateError } =
    await admin
      .from("order_requests")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)
      .eq("status", existing.status)
      .select("id")
      .maybeSingle();

  if (updateError) {
    console.error(
      "Unable to update order status:",
      updateError.message
    );

    return {
      error: "The status could not be saved.",
      success: "",
    };
  }

  if (!updated) {
    return {
      error:
        "This request was changed elsewhere. Refresh and try again.",
      success: "",
    };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);

  return {
    error: "",
    success: "Order status updated successfully.",
  };
}
