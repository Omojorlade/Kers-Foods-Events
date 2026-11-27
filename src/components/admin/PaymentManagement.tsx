"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  markOrderCompleted,
  recordPayment,
  type PaymentActionState,
} from "@/app/admin/payments/actions";

type Payment = {
  id: string;
  amount_pence: number;
  received_on: string;
  payment_reference: string | null;
};

type Props = {
  orderId: string;
  orderStatus: string;
  quoteTotalPence: number;
  expiresOn: string | null;
  payments: Payment[];
};

const initial: PaymentActionState = { error: "", success: "" };
const gbp = (pence: number) => new Intl.NumberFormat("en-GB", {
  style: "currency", currency: "GBP",
}).format(pence / 100);

export default function PaymentManagement({
  orderId, orderStatus, quoteTotalPence, expiresOn, payments,
}: Props) {
  const router = useRouter();
  const [paymentState, paymentAction, paymentPending] = useActionState(recordPayment, initial);
  const [completeState, completeAction, completePending] = useActionState(markOrderCompleted, initial);
  const [confirmBooking, setConfirmBooking] = useState(false);
  const paid = payments.reduce((sum, p) => sum + Number(p.amount_pence), 0);
  const outstanding = Math.max(0, quoteTotalPence - paid);
  const canPay = (orderStatus === "quoted" || orderStatus === "confirmed") && outstanding > 0;
  const canComplete = orderStatus === "confirmed" && outstanding === 0;
  const isExpired = Boolean(expiresOn && expiresOn < new Date().toLocaleDateString("en-CA", {timeZone:"Europe/London"}));

  useEffect(() => {
    if (paymentState.success || completeState.success) router.refresh();
  }, [paymentState.success, completeState.success, router]);

  return (
    <div className="mt-8 space-y-6">
      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="font-serif text-2xl text-[#103F32]">Payment & Order Management</h2>
        <p className="mt-2 text-sm text-gray-600">Only record money verified in the business bank account.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {[
            ["Quotation Total", gbp(quoteTotalPence)],
            ["Payments Received", gbp(paid)],
            ["Outstanding Balance", gbp(outstanding)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-[#F8F5ED] p-4">
              <p className="text-sm text-gray-600">{label}</p>
              <p className="mt-2 text-xl font-semibold text-[#103F32]">{value}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-gray-700">
          Order status: <strong>{orderStatus.replaceAll("_", " ")}</strong> · Payment: <strong>{paid === 0 ? "Unpaid" : outstanding === 0 ? "Fully paid" : "Partially paid"}</strong>
        </p>
        {isExpired && orderStatus === "quoted" && (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            The quotation has expired. Reconfirm prices and availability with the customer before accepting further payment.
          </p>
        )}
      </section>

      {canPay && (
        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h3 className="font-serif text-xl text-[#103F32]">Record Verified Payment</h3>
          <form action={paymentAction} className="mt-5 space-y-4">
            <input type="hidden" name="orderId" value={orderId} />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-[#103F32]">
                Amount received (£) *
                <input name="amount" type="number" min="0.01" step="0.01" max={(outstanding / 100).toFixed(2)} required className="mt-2 w-full rounded-lg border border-gray-300 p-3 text-gray-900" />
              </label>
              <label className="block text-sm font-semibold text-[#103F32]">
                Date received *
                <input name="receivedOn" type="date" required defaultValue={new Date().toLocaleDateString("en-CA", {timeZone:"Europe/London"})} className="mt-2 w-full rounded-lg border border-gray-300 p-3 text-gray-900" />
              </label>
            </div>
            <label className="block text-sm font-semibold text-[#103F32]">
              Bank payment reference (optional)
              <input name="paymentReference" maxLength={150} className="mt-2 w-full rounded-lg border border-gray-300 p-3 text-gray-900" />
            </label>
            <label className="flex items-start gap-3 text-sm text-gray-800">
              <input className="mt-1" type="checkbox" name="bankVerified" value="yes" required />
              I have verified this payment in the KERS bank account.
            </label>
            {orderStatus === "quoted" && (
              <div className="space-y-3 rounded-lg border border-[#C8A86B] p-4">
                <label className="flex items-start gap-3 text-sm text-gray-800">
                  <input className="mt-1" type="checkbox" name="confirmBooking" value="yes" checked={confirmBooking} onChange={(e) => setConfirmBooking(e.target.checked)} />
                  Confirm this order now (the verified amount satisfies the agreed deposit or full-payment requirement).
                </label>
                {confirmBooking && (
                  <label className="flex items-start gap-3 text-sm text-gray-800">
                    <input className="mt-1" type="checkbox" name="termsConfirmed" value="yes" required />
                    I have reconfirmed current prices, availability and booking terms where needed.
                  </label>
                )}
              </div>
            )}
            {paymentState.error && <p role="alert" className="text-sm text-red-700">{paymentState.error}</p>}
            {paymentState.success && <p role="status" className="text-sm text-green-700">{paymentState.success}</p>}
            <button type="submit" disabled={paymentPending} className="rounded-lg bg-[#103F32] px-6 py-3 font-semibold text-white disabled:opacity-50">
              {paymentPending ? "Saving..." : "Record Payment"}
            </button>
          </form>
        </section>
      )}

      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h3 className="font-serif text-xl text-[#103F32]">Payment History</h3>
        {payments.length === 0 ? (
          <p className="mt-3 text-sm text-gray-600">No verified payments recorded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-gray-100">
            {payments.map((payment) => (
              <li key={payment.id} className="flex flex-wrap justify-between gap-3 py-3 text-sm">
                <span>{payment.received_on} · {payment.payment_reference || "No reference"}</span>
                <strong>{gbp(Number(payment.amount_pence))}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      {orderStatus === "confirmed" && (
        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h3 className="font-serif text-xl text-[#103F32]">Order Completion</h3>
          <p className="mt-2 text-sm text-gray-600">
            Mark completed only after the products have been delivered, collected or the service fulfilled, and the balance is fully paid.
          </p>
          {!canComplete ? (
            <p className="mt-3 text-sm text-amber-900">The outstanding balance must be fully paid before completion.</p>
          ) : (
            <form action={completeAction} className="mt-4 space-y-4">
              <input type="hidden" name="orderId" value={orderId} />
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" name="fulfilled" value="yes" required className="mt-1" />
                I confirm that this order has been fulfilled.
              </label>
              {completeState.error && <p role="alert" className="text-sm text-red-700">{completeState.error}</p>}
              {completeState.success && <p role="status" className="text-sm text-green-700">{completeState.success}</p>}
              <button type="submit" disabled={completePending} className="rounded-lg bg-[#103F32] px-6 py-3 font-semibold text-white disabled:opacity-50">
                {completePending ? "Updating..." : "Mark Order Completed"}
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
