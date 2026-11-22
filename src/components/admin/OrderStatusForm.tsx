
"use client";

import { useActionState } from "react";
import {
  updateOrderStatus,
  type StatusActionState,
} from "@/app/admin/orders/actions";

type Props = {
  orderId: string;
  currentStatus: string;
};

const initialState: StatusActionState = {
  error: "",
  success: "",
};

const statusOptions = [
  { value: "pending_review", label: "Pending Review" },
  { value: "under_review", label: "Under Review" },
  { value: "declined", label: "Declined" },
  { value: "cancelled", label: "Cancelled" },
];

export default function OrderStatusForm({
  orderId,
  currentStatus,
}: Props) {
  const [state, formAction, pending] =
    useActionState(updateOrderStatus, initialState);

  const isClosed = [
    "declined",
    "cancelled",
    "quoted",
    "accepted",
    "completed",
  ].includes(currentStatus);

  return (
    <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
      <h2 className="font-serif text-2xl text-[#103F32]">
        Manage Request Status
      </h2>

      <p className="mt-2 text-sm text-gray-600">
        Update the progress of this customer request.
        This does not send a message to the customer.
      </p>

      {isClosed ? (
        <p className="mt-5 rounded-lg bg-[#F8F5ED] p-4 text-sm text-[#103F32]">
          This request cannot be changed using the
          initial review controls.
        </p>
      ) : (
        <form action={formAction} className="mt-6">
          <input
            type="hidden"
            name="orderId"
            value={orderId}
          />

          <label
            htmlFor="order-status"
            className="block text-sm font-semibold text-[#103F32]"
          >
            Request Status
          </label>

          <select
            id="order-status"
            name="status"
            defaultValue={currentStatus}
            disabled={pending}
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:outline-2 focus:outline-[#103F32]"
          >
            {statusOptions.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={pending}
            className="mt-5 rounded-lg bg-[#103F32] px-6 py-3 font-semibold text-white hover:bg-[#205646] disabled:opacity-60"
          >
            {pending ? "Saving..." : "Update Status"}
          </button>
        </form>
      )}

      {state.error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800"
        >
          {state.error}
        </p>
      )}

      {state.success && (
        <p
          role="status"
          className="mt-4 rounded-lg bg-[#E8F2EB] p-4 text-sm text-[#103F32]"
        >
          {state.success}
        </p>
      )}
    </section>
  );
}
