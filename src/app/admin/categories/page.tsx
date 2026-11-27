import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import CategoryEditor from "@/components/admin/CategoryEditor";
async function CategoriesContent() {
  await connection(); await requireAdmin();
  const {data,error} = await createSupabaseAdmin().from("categories")
    .select("id,name,description,sort_order,is_active").order("sort_order").order("name");
  if (error) return <p role="alert" className="text-red-700">Unable to load categories.</p>;
  return <CategoryEditor categories={data ?? []}/>;
}
export default function CategoriesPage() {
  return <main className="min-h-screen bg-[#F8F5ED] px-5 py-10"><div className="mx-auto max-w-6xl">
    <Link href="/admin/products" className="text-[#103F32] underline">← Back to Products</Link>
    <h1 className="mt-8 font-serif text-3xl text-[#103F32]">Manage Categories</h1>
    <p className="mt-3 text-gray-600">Add or edit catalogue categories. Existing URL slugs stay unchanged when you rename a category.</p>
    <Suspense fallback={<p role="status">Loading categories...</p>}><CategoriesContent/></Suspense>
  </div></main>;
}
