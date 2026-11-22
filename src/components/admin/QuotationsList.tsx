
"use client";

import { useState } from "react";
import Link from "next/link";

export type QuotationListItem = {
  id: string;
  orderId: string;
  customerName: string;
  status: string;
  totalPence: number;
  createdAt: string;
  updatedAt: string;
};

type Props = {
  quotations: QuotationListItem[];
};

type StatusFilter =
  | "all"
  | "draft"
  | "ready"
  | "sent"
  | "superseded";

const statusLabels: Record<string, string> = {
  draft: "Draft",
  ready: "Ready to Send",
  sent: "Sent",
  superseded: "Superseded",
};

function statusClass(status: string): string {
  switch (status) {
    case "draft":
      return "bg-amber-100 text-amber-900";
    case "ready":
      return "bg-blue-100 text-blue-900";
    case "sent":
      return "bg-green-100 text-green-900";
    case "superseded":
      return "bg-gray-200 text-gray-700";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function formatMoney(pence: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(pence / 100);
}

function formatDate(date: string): string {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export default function QuotationsList({
  quotations,
}: Props) {
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [search, setSearch] = useState("");

  const filters: {
    value: StatusFilter;
    label: string;
  }[] = [
    { value: "all", label: "All" },
    { value: "draft", label: "Drafts" },
    { value: "ready", label: "Ready" },
    { value: "sent", label: "Sent" },
    { value: "superseded", label: "Superseded" },
  ];

  const filteredQuotations = quotations.filter(
    (quotation) => {
      const matchesStatus =
        statusFilter === "all" ||
        quotation.status === statusFilter;

      const query = search.trim().toLowerCase();

      const matchesSearch =
        query === "" ||
        quotation.customerName
          .toLowerCase()
          .includes(query) ||
        quotation.orderId
          .toLowerCase()
          .includes(query) ||
        quotation.id
          .toLowerCase()
          .includes(query);

      return matchesStatus && matchesSearch;
    }
  );

  return (
    <section className="mt-8 space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-600">
            Total Quotations
          </p>
          <p className="mt-2 text-3xl font-semibold text-[#103F32]">
            {quotations.length}
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-600">
            Awaiting Finalisation
          </p>
          <p className="mt-2 text-3xl font-semibold text-[#103F32]">
            {
              quotations.filter(
                (item) => item.status === "draft"
              ).length
            }
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-600">
            Ready to Send
          </p>
          <p className="mt-2 text-3xl font-semibold text-[#103F32]">
            {
              quotations.filter(
                (item) => item.status === "ready"
              ).length
            }
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="w-full lg:max-w-sm">
            <label
              htmlFor="quotation-search"
              className="block text-sm font-semibold text-[#103F32]"
            >
              Search Quotations
            </label>

            <input
              id="quotation-search"
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Customer name or reference"
              className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() =>
                  setStatusFilter(filter.value)
                }
                aria-pressed={
                  statusFilter === filter.value
                }
                className={`rounded-lg px-4 py-2 text-sm font-medium ${
                  statusFilter === filter.value
                    ? "bg-[#103F32] text-white"
                    : "bg-[#F8F5ED] text-[#103F32] hover:bg-gray-200"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-gray-200 text-[#103F32]">
              <tr>
                <th scope="col" className="px-3 py-4">
                  Customer
                </th>
                <th scope="col" className="px-3 py-4">
                  Reference
                </th>
                <th scope="col" className="px-3 py-4">
                  Total
                </th>
                <th scope="col" className="px-3 py-4">
                  Status
                </th>
                <th scope="col" className="px-3 py-4">
                  Last Updated
                </th>
                <th scope="col" className="px-3 py-4">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredQuotations.map((quotation) => (
                <tr
                  key={quotation.id}
                  className="border-b border-gray-100"
                >
                  <td className="px-3 py-4 font-medium text-gray-900">
                    {quotation.customerName}
                  </td>

                  <td className="px-3 py-4 font-mono text-xs text-gray-600">
                    <span title={quotation.orderId}>
                      {quotation.orderId.slice(0, 8)}
                    </span>
                  </td>

                  <td className="px-3 py-4 font-semibold text-gray-900">
                    {formatMoney(
                      quotation.totalPence
                    )}
                  </td>

                  <td className="px-3 py-4">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusClass(
                        quotation.status
                      )}`}
                    >
                      {statusLabels[
                        quotation.status
                      ] ?? quotation.status}
                    </span>
                  </td>

                  <td className="px-3 py-4 text-gray-600">
                    {formatDate(
                      quotation.updatedAt
                    )}
                  </td>

                  <td className="px-3 py-4">
                    <Link
                      href={`/admin/orders/${quotation.orderId}/quotation`}
                      className="inline-block rounded-lg bg-[#103F32] px-4 py-2 font-semibold text-white hover:bg-[#205646]"
                    >
                      View Quotation
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredQuotations.length === 0 && (
            <div className="py-12 text-center">
              <p className="font-medium text-gray-700">
                No quotations found.
              </p>

              <p className="mt-2 text-sm text-gray-500">
                Try another search or status filter.
              </p>

              <Link
                href="/admin/orders"
                className="mt-4 inline-block text-sm font-semibold text-[#103F32] underline"
              >
                Go to Order Requests
              </Link>
            </div>
          )}
        </div>

        <p className="mt-5 text-xs text-gray-500">
          Showing {filteredQuotations.length} of{" "}
          {quotations.length} loaded quotations.
          The latest 200 records are loaded.
        </p>
      </div>
    </section>
  );
}
