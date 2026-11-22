
"use client";

import { useActionState, useState } from "react";
import {
  savePaymentSettings,
  type PaymentSettingsState,
} from "@/app/admin/settings/actions";

export type BusinessPaymentSettings = {
  payment_method: string;
  bank_name: string | null;
  account_name: string | null;
  sort_code: string | null;
  account_number: string | null;
};

type Props = {
  initialSettings: BusinessPaymentSettings | null;
};

const initialState: PaymentSettingsState = {
  error: "",
  success: "",
};

export default function BusinessPaymentForm({
  initialSettings,
}: Props) {
  const [state, action, pending] =
    useActionState(savePaymentSettings, initialState);

  const [method, setMethod] = useState(
    initialSettings?.payment_method ?? "bank_transfer"
  );

  const fieldClass =
    "mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:outline-2 focus:outline-[#103F32]";

  return (
    <form
      action={action}
      className="mt-8 space-y-6 rounded-xl bg-white p-6 shadow-sm sm:p-8"
    >
      <h2 className="font-serif text-2xl text-[#103F32]">
        Payment Information
      </h2>

      <p className="text-sm text-gray-600">
        These details will automatically populate
        future KERS quotations.
      </p>

      <div>
        <label
          htmlFor="settings-payment-method"
          className="block text-sm font-semibold text-[#103F32]"
        >
          Default Payment Method
        </label>

        <select
          id="settings-payment-method"
          name="paymentMethod"
          value={method}
          onChange={(event) => setMethod(event.target.value)}
          className={fieldClass}
        >
          <option value="bank_transfer">
            Bank Transfer
          </option>
          <option value="arranged_separately">
            Payment Arranged Separately
          </option>
        </select>
      </div>

      {method === "bank_transfer" && (
        <fieldset className="grid gap-5 rounded-xl border border-gray-200 p-5 sm:grid-cols-2">
          <legend className="px-2 font-serif text-xl text-[#103F32]">
            Bank Transfer Details
          </legend>

          <div>
            <label htmlFor="settings-bank" className="text-sm font-semibold">
              Bank Name *
            </label>
            <input
              id="settings-bank"
              name="bankName"
              required
              minLength={2}
              maxLength={100}
              defaultValue={initialSettings?.bank_name ?? ""}
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="settings-holder" className="text-sm font-semibold">
              Account Holder Name *
            </label>
            <input
              id="settings-holder"
              name="accountName"
              required
              minLength={2}
              maxLength={150}
              defaultValue={initialSettings?.account_name ?? ""}
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="settings-sort" className="text-sm font-semibold">
              Sort Code *
            </label>
            <input
              id="settings-sort"
              name="sortCode"
              required
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              placeholder="12-34-56"
              defaultValue={initialSettings?.sort_code ?? ""}
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="settings-account" className="text-sm font-semibold">
              Account Number *
            </label>
            <input
              id="settings-account"
              name="accountNumber"
              required
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              placeholder="8-digit account number"
              defaultValue={initialSettings?.account_number ?? ""}
              className={fieldClass}
            />
          </div>
        </fieldset>
      )}

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">
          {state.error}
        </p>
      )}

      {state.success && (
        <p role="status" className="rounded-lg bg-[#E8F2EB] p-4 text-sm text-[#103F32]">
          {state.success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-[#103F32] px-6 py-3 font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save Payment Settings"}
      </button>
    </form>
  );
}
