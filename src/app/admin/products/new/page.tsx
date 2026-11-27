import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import ProductEditor from "@/components/admin/ProductEditor";
async function NewProductForm() {
  await connection(); await requireAdmin();
  const { data, error } = await createSupabaseAdmin().from("categories")
    .select("id,name").eq("is_active", true).order("sort_order").order("name");
  if (error) return <p role="alert" className="text-red-700">Unable to load categories.</p>;
  if (!data?.length) return <p>First add an active category from <Link className="underline" href="/admin/categories">Manage Categories</Link>.</p>;
  return <ProductEditor categories={data}/>;
}
export default function NewProductPage() {
  return <main className="min-h-screen bg-[#F8F5ED] px-5 py-10"><div className="mx-auto max-w-3xl">
    <Link href="/admin/products" className="text-[#103F32] underline">← Back to Products</Link>
    <h1 className="my-8 font-serif text-3xl text-[#103F32]">Add Product</h1>
    <Suspense fallback={<p role="status">Loading...</p>}><NewProductForm/></Suspense>
  </div></main>;
}
