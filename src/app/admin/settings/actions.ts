
"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

export type PaymentSettingsState = {
  error: string;
  success: string;
};

export async function savePaymentSettings(
  _previousState: PaymentSettingsState,
  formData: FormData
): Promise<PaymentSettingsState> {
  await requireAdmin();

  const paymentMethod = String(
    formData.get("paymentMethod") ?? ""
  );

  const bankName = String(
    formData.get("bankName") ?? ""
  ).trim();

  const accountName = String(
    formData.get("accountName") ?? ""
  ).trim();

  const sortCode = String(
    formData.get("sortCode") ?? ""
  ).replace(/\D/g, "");

  const accountNumber = String(
    formData.get("accountNumber") ?? ""
  ).replace(/\s/g, "");

  if (
    paymentMethod !== "bank_transfer" &&
    paymentMethod !== "arranged_separately"
  ) {
    return {
      error: "Select a valid payment method.",
      success: "",
    };
  }

  if (paymentMethod === "bank_transfer") {
    if (
      bankName.length < 2 ||
      bankName.length > 100 ||
      accountName.length < 2 ||
      accountName.length > 150
    ) {
      return {
        error: "Enter a valid bank name and account holder name.",
        success: "",
      };
    }

    if (
      !/^\d{6}$/.test(sortCode) ||
      !/^\d{8}$/.test(accountNumber)
    ) {
      return {
        error:
          "Enter a six-digit UK sort code and eight-digit account number.",
        success: "",
      };
    }
  }

  const admin = createSupabaseAdmin();

  const { error } = await admin
    .from("business_payment_settings")
    .upsert(
      {
        id: 1,
        payment_method: paymentMethod,
        bank_name:
          paymentMethod === "bank_transfer"
            ? bankName
            : null,
        account_name:
          paymentMethod === "bank_transfer"
            ? accountName
            : null,
        sort_code:
          paymentMethod === "bank_transfer"
            ? sortCode
            : null,
        account_number:
          paymentMethod === "bank_transfer"
            ? accountNumber
            : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    console.error(
      "Unable to save payment settings:",
      error.message
    );

    return {
      error: "Payment settings could not be saved.",
      success: "",
    };
  }

  revalidatePath("/admin/settings");

  return {
    error: "",
    success: "Business payment settings saved successfully.",
  };
}
