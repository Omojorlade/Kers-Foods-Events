import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { adminLogout } from "@/app/admin/actions";
import Link from "next/link";

const dashboardItems = [
  {
    title: "Order Requests",
    description: "Review customer orders and preferred dates.",
    href: "/admin/orders",
    buttonText: "View Order Requests",
  },
  {
    title: "Quotations",
    description:
      "Prepare, finalise and share customer quotations via WhatsApp.",
    href: "/admin/quotations",
    buttonText: "Manage Quotations",
  },
  {
  title: "Website Hero Images",
  description:
    "Upload, organise and manage homepage carousel photographs.",
  href: "/admin/hero",
  buttonText: "Manage Hero Images",
  },
  {
  title: "Service Images",
  description:
    "Manage homepage service photographs",
  href: "/admin/service-images",
  buttonText: "Manage Service Images",
  },
  {
  title: "Gallery Management",
  description:
    "Upload, edit and publish event photograph",
  href: "/admin/gallery",
  buttonText: "Manage gallery Images",
  },
  {
    title: "Products & Categories",
    description:
      "Manage products, prices, availability, photos and categories.",
    href: "/admin/products",
    buttonText: "Manage Products",
  },
  {
    title: "Catering & Events",
    description: "Event enquiries and bookings are managed under Order Requests.",
    href: null,
    buttonText: null,
  },
  {
    title: "Rentals & Hire",
    description: "Manage rental categories, equipment, photographs, pricing and availability",
    href: "/admin/rentals",
    buttonText: "Manage Rentals",
  },

{
    title: "Services Management",
    description: "Manage current and future KERS services",
    href: "/admin/services",
    buttonText: "Manage Services",
  },
  {
    title: "Business Settings",
    description:
      "Manage bank details and payment settings for quotations.",
    href: "/admin/settings",
    buttonText: "Manage Business Settings",
  },
  {
    title: "Business Analytics",
    description:
      "View verified payments, order balances and service request breakdowns.",
    href: "/admin/analytics",
    buttonText: "View Analytics",
  },
];

async function DashboardContent() {
  // Wait for the incoming request before checking authentication.
  await connection();

  const { email } = await requireAdmin();

  return (
    <main className="min-h-screen bg-[#F8F5ED]">
      <header className="bg-[#103F32] px-6 py-5 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl text-[#C8A86B]">
              KERS Admin Dashboard
            </h1>

            <p className="mt-1 text-xs text-white/80">
              Foods & Events Management
            </p>
          </div>

          <form action={adminLogout}>
            <button
              type="submit"
              className="rounded-lg border border-[#C8A86B] px-5 py-2 text-sm font-medium text-white hover:bg-white/10"
            >
              Log Out
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="font-serif text-3xl text-[#103F32]">
          Welcome to KERS Admin
        </h2>

        <p className="mt-3 text-gray-700">
          Signed in as {email || "an authorised administrator"}.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {dashboardItems.map((item) => (
            <section
              key={item.title}
              className="rounded-xl bg-white p-6 shadow-sm"
            >
              <h3 className="font-serif text-xl text-[#103F32]">
                {item.title}
              </h3>

              <p className="mt-3 text-sm text-gray-600">
                {item.description}
              </p>

              {item.href && item.buttonText ? (
                <Link
                  href={item.href}
                  className="mt-5 inline-block rounded-lg bg-[#103F32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#205646]"
                >
                  {item.buttonText}
                </Link>
              ) : (
                <p className="mt-5 text-xs font-medium text-[#A7813B]">
                  Coming in the next milestone
                </p>
              )}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#F8F5ED] px-6 py-20"
          role="status"
        >
          <p className="text-center text-[#103F32]">
            Verifying administrator access...
          </p>
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
