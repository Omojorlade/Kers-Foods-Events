
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import BusinessPaymentForm from "@/components/admin/BusinessPaymentForm";

async function SettingsContent() {
  await connection();
  await requireAdmin();

  const admin = createSupabaseAdmin();

  const { data, error } = await admin
    .from("business_payment_settings")
    .select(
      "payment_method, bank_name, account_name, sort_code, account_number"
    )
    .eq("id", 1)
    .maybeSingle();

  return (
    <main className="min-h-screen bg-[#F8F5ED] px-5 py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/admin"
          className="text-sm font-medium text-[#103F32] underline"
        >
          ← Back to Dashboard
        </Link>

        <h1 className="mt-8 font-serif text-4xl text-[#103F32]">
          Business Settings
        </h1>

        <p className="mt-3 text-gray-600">
          Manage the official payment information
          used for KERS quotations.
        </p>

        {error ? (
          <p role="alert" className="mt-6 text-red-700">
            Unable to load business payment settings.
          </p>
        ) : (
          <BusinessPaymentForm initialSettings={data} />
        )}
      </div>
    </main>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F8F5ED] px-6 py-20">
          <p role="status" className="text-center text-[#103F32]">
            Loading business settings...
          </p>
        </main>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
