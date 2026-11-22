
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Europe/London",
});

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown"
    : dateFormat.format(date);
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ");
}

async function OrdersContent() {
  // Ensure the page runs per request, not at build time.
  await connection();

  // Verify admin membership BEFORE privileged database access.
  await requireAdmin();

  const admin = createSupabaseAdmin();

  const { data: orders, error } = await admin
    .from("order_requests")
    .select(
      "id, customer_name, fulfilment_type, preferred_date, status, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("Failed to load admin orders:", error.message);

    return (
      <main className="mx-auto max-w-6xl px-6 py-16">
        <p role="alert" className="text-red-700">
          Unable to load order requests.
        </p>
      </main>
    );
  }

  const requests = orders ?? [];

  const pending = requests.filter(
    (order) => order.status === "pending_review"
  ).length;

  const quoted = requests.filter(
    (order) => order.status === "quoted"
  ).length;

  const completed = requests.filter(
    (order) => order.status === "completed"
  ).length;

  return (
    <main className="min-h-screen bg-[#F8F5ED] px-5 py-12">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin"
          className="text-sm font-medium text-[#103F32] underline"
        >
          ← Back to Dashboard
        </Link>

        <h1 className="mt-7 font-serif text-4xl text-[#103F32]">
          Order Requests
        </h1>

        <p className="mt-3 text-gray-600">
          Review customer requests and prepare quotations.
          These are not confirmed orders.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Pending Review", count: pending },
            { label: "Quoted", count: quoted },
            { label: "Completed", count: completed },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl bg-white p-6 shadow-sm"
            >
              <p className="text-sm text-gray-600">
                {metric.label}
              </p>
              <p className="mt-2 text-3xl font-semibold text-[#103F32]">
                {metric.count}
              </p>
            </div>
          ))}
        </div>

        <section className="mt-10 overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="border-b px-6 py-5">
            <h2 className="font-serif text-2xl text-[#103F32]">
              Recent Requests
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Showing up to 100 most recent requests.
              Summary counts reflect these records only.
            </p>
          </div>

          {requests.length === 0 ? (
            <p className="px-6 py-10 text-gray-600">
              No customer requests have been submitted yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8F5ED] text-[#103F32]">
                  <tr>
                    <th scope="col" className="px-5 py-4">
                      Customer
                    </th>
                    <th scope="col" className="px-5 py-4">
                      Submitted
                    </th>
                    <th scope="col" className="px-5 py-4">
                      Preferred Date
                    </th>
                    <th scope="col" className="px-5 py-4">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-4">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {requests.map((order) => (
                    <tr
                      key={order.id}
                      className="border-t"
                    >
                      <td className="px-5 py-4 font-medium">
                        {order.customer_name}
                      </td>

                      <td className="px-5 py-4">
                        {formatDate(order.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        {order.preferred_date}
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-block rounded-full bg-[#E9E0CE] px-3 py-1 capitalize text-[#103F32]">
                          {statusLabel(order.status)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="font-semibold text-[#103F32] underline"
                        >
                          View Request
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#F8F5ED] px-6 py-20"
          role="status"
        >
          <p className="text-center text-[#103F32]">
            Loading order requests...
          </p>
        </main>
      }
    >
      <OrdersContent />
    </Suspense>
  );
}
