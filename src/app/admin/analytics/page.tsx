import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { ServiceBreakdownContent } from "@/components/admin/ServiceBreakdownContent";

type PageProps = {
  searchParams: Promise<{ month?: string | string[] }>;
};

type Category =
  | "pastries_food"
  | "catering"
  | "event_decoration"
  | "rentals_hire";

const categories: { key: Category; label: string }[] = [
  { key: "pastries_food", label: "Pastries & Food" },
  { key: "catering", label: "Catering" },
  { key: "event_decoration", label: "Event Decoration" },
  { key: "rentals_hire", label: "Rentals & Hire" },
];

const pounds = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

function money(pence: number): string {
  return pounds.format(pence / 100);
}

function currentUKMonth(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  return `${year}-${month}`;
}

function validMonth(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
  );
}

function shiftMonth(month: string, offset: number): string {
  const [year, index] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, index - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(
    date.getUTCMonth() + 1
  ).padStart(2, "0")}`;
}

function labelMonth(month: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

async function AnalyticsContent({ searchParams }: PageProps) {
  // Required with Next.js 16 cacheComponents enabled.
  await connection();
  await requireAdmin();

  const requested = (await searchParams).month;
  const month = validMonth(requested) ? requested : currentUKMonth();
  const firstMonth = shiftMonth(month, -5);
  const admin = createSupabaseAdmin();

  const [receiptsResult, balancesResult] = await Promise.all([
    admin
      .from("kers_monthly_payment_summary")
      .select("month,business_category,total_pence,payment_count,paid_order_count")
      .gte("month", `${firstMonth}-01`)
      .lte("month", `${month}-01`),
    admin
      .from("kers_active_order_balances")
      .select("business_category,outstanding_pence"),
  ]);

  if (receiptsResult.error || balancesResult.error) {
    console.error("KERS analytics query failed", {
      receipts: receiptsResult.error?.message,
      balances: balancesResult.error?.message,
    });
    return (
      <p role="alert" className="mt-8 rounded-xl bg-white p-6 text-red-700">
        Unable to load analytics. Check that the analytics SQL migration
        was applied successfully.
      </p>
    );
  }

  const receipts = receiptsResult.data ?? [];
  const balances = balancesResult.data ?? [];
  const thisMonth = receipts.filter((row) => row.month === `${month}-01`);
  // Keep every classification returned by the existing verified-payment view.
  // Mixed-service / future classifications must not disappear from the total.
  const presentCategoryKeys = new Set(
    thisMonth.map((row) => String(row.business_category ?? "unclassified"))
  );
  const displayCategories: { key: string; label: string }[] = [
    ...categories,
    ...[...presentCategoryKeys]
      .filter((key) => !categories.some((category) => category.key === key))
      .sort()
      .map((key) => ({
        key,
        label: key === "mixed_services"
          ? "Mixed services (not allocated)"
          : key === "unclassified"
            ? "Unclassified"
            : key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
      })),
  ];
  const categoryAmounts = displayCategories.map((category) => ({
    ...category,
    pence: thisMonth
      .filter((row) => String(row.business_category ?? "unclassified") === category.key)
      .reduce((sum, row) => sum + Number(row.total_pence ?? 0), 0),
  }));
  const monthlyTotal = categoryAmounts.reduce((sum, row) => sum + row.pence, 0);
  const paymentsCount = thisMonth.reduce(
    (sum, row) => sum + Number(row.payment_count ?? 0),
    0
  );
  const paidOrdersCount = thisMonth.reduce(
    (sum, row) => sum + Number(row.paid_order_count ?? 0),
    0
  );
  const outstanding = balances.reduce(
    (sum, row) => sum + Number(row.outstanding_pence ?? 0),
    0
  );

  const trend = Array.from({ length: 6 }, (_, i) => {
    const trendMonth = shiftMonth(firstMonth, i);
    return {
      month: trendMonth,
      total: receipts
        .filter((row) => row.month === `${trendMonth}-01`)
        .reduce((sum, row) => sum + Number(row.total_pence ?? 0), 0),
    };
  });
  const maxCategory = Math.max(1, ...categoryAmounts.map((item) => item.pence));
  const maxTrend = Math.max(1, ...trend.map((item) => item.total));

  return (
    <div className="mt-8 space-y-8">
      <form method="GET" className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="month" className="block text-sm font-semibold text-[#103F32]">
            Reporting month
          </label>
          <input
            id="month"
            name="month"
            type="month"
            defaultValue={month}
            required
            className="mt-2 rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[#103F32] px-5 py-3 font-semibold text-white hover:bg-[#205646]"
        >
          View month
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: `Received — ${labelMonth(month)}`, value: money(monthlyTotal) },
          { label: "Verified payments this month", value: String(paymentsCount) },
          { label: "Orders receiving payments", value: String(paidOrdersCount) },
          { label: "Outstanding now (all active orders)", value: money(outstanding) },
        ].map((metric) => (
          <div key={metric.label} className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">{metric.label}</p>
            <p className="mt-2 font-serif text-2xl text-[#103F32]">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="font-serif text-2xl text-[#103F32]">
          Verified Payments — Existing Order Classification
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          {labelMonth(month)} · Verified payments only. A mixed-service order may appear in an unallocated category; these figures are not apportioned by service.
        </p>
        <div className="mt-6 space-y-5">
          {categoryAmounts.map((item) => (
            <div key={item.key}>
              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-[#103F32]">{item.label}</span>
                <span className="font-semibold text-gray-900">{money(item.pence)}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-[#F8F5ED]">
                <div
                  className="h-full rounded-full bg-[#103F32]"
                  style={{ width: `${(item.pence / maxCategory) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between border-t pt-5 font-semibold text-[#103F32]">
          <span>Overall Total</span>
          <span>{money(monthlyTotal)}</span>
        </div>
      </section>

      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="font-serif text-2xl text-[#103F32]">
          Payment Trend — Last 6 Months
        </h2>
        <div className="mt-6 grid grid-cols-6 items-end gap-2" role="img" aria-label="Verified payments received per month over the selected six-month period">
          {trend.map((item) => (
            <div key={item.month} className="flex min-w-0 flex-col items-center gap-2">
              <span className="text-center text-xs font-medium text-gray-700">
                {money(item.total)}
              </span>
              <div className="flex h-36 w-full items-end rounded-md bg-[#F8F5ED]">
                <div
                  className="w-full rounded-t-md bg-[#C8A86B]"
                  style={{ height: `${item.total === 0 ? 0 : Math.max(4, (item.total / maxTrend) * 100)}%` }}
                />
              </div>
              <span className="text-center text-xs text-gray-600">
                {new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(new Date(`${item.month}-01T00:00:00Z`))}
              </span>
            </div>
          ))}
        </div>
      </section>
      <p className="text-xs text-gray-600">
        These figures show verified cash receipts, not profit or formal accrual revenue.
        Deposits count in the month received. Current outstanding balances are a
        snapshot across active quoted/confirmed orders, not a monthly amount.
        The category chart uses the existing order-level classification, not
        verified per-service allocation. Mixed-service payments and refunds need
        a dedicated allocation policy before service revenue can be reported.
      </p>
    </div>
  );
}

export default function AdminAnalyticsPage({ searchParams }: PageProps) {
  return (
    <main className="min-h-screen bg-[#F8F5ED] px-5 py-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin"
          className="text-sm font-medium text-[#103F32] hover:underline"
        >
          ← Back to Dashboard
        </Link>
        <h1 className="mt-8 font-serif text-3xl text-[#103F32]">
          Business Analytics
        </h1>
        <p className="mt-3 text-gray-600">
          Verified payments, outstanding balances and service requests for KERS Foods & Events.
        </p>
        <Suspense fallback={<p role="status" className="mt-8 text-gray-600">Loading analytics...</p>}>
          <AnalyticsContent searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<p role="status" className="mt-8 text-gray-600">Loading service breakdown...</p>}>
          <ServiceBreakdownContent />
        </Suspense>
      </div>
    </main>
  );
}
