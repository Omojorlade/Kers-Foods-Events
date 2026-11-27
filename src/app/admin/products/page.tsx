import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
async function ProductsContent() {
  await connection();
  await requireAdmin();
  const admin = createSupabaseAdmin();
  const [p, c] = await Promise.all([
    admin.from("products").select("id,name,category_id,price,image_path,is_available,is_published,is_featured,created_at").order("created_at", { ascending: false }).limit(200),
    admin.from("categories").select("id,name"),
  ]);
  if (p.error || c.error) {
    console.error("Product admin load failed:", p.error?.message, c.error?.message);
    return <p role="alert" className="mt-6 text-red-700">Unable to load products and categories.</p>;
  }
  const categories = new Map((c.data ?? []).map(x => [x.id, x.name]));
  return <>
    <div className="mt-8 grid gap-4 sm:grid-cols-3">
      <div className="rounded-xl bg-white p-5 shadow-sm"><p className="text-sm text-gray-600">Products</p><p className="text-3xl font-bold text-[#103F32]">{p.data?.length ?? 0}</p></div>
      <div className="rounded-xl bg-white p-5 shadow-sm"><p className="text-sm text-gray-600">Published</p><p className="text-3xl font-bold text-[#103F32]">{(p.data ?? []).filter(x=>x.is_published).length}</p></div>
      <div className="rounded-xl bg-white p-5 shadow-sm"><p className="text-sm text-gray-600">Featured & Published</p><p className="text-3xl font-bold text-[#103F32]">{(p.data ?? []).filter(x=>x.is_published && x.is_featured).length}</p></div>
    </div>
    <div className="mt-6 overflow-x-auto rounded-xl bg-white p-5 shadow-sm">
      <table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b text-[#103F32]"><th className="p-3">Product</th><th className="p-3">Category</th><th className="p-3">Price</th><th className="p-3">Visibility</th><th className="p-3">Action</th></tr></thead>
        <tbody>{(p.data ?? []).map(product => <tr key={product.id} className="border-b border-gray-100">
          <td className="p-3 font-medium">{product.name}{product.is_featured && product.is_published ? " ★" : ""}</td>
          <td className="p-3">{categories.get(product.category_id) ?? "Unassigned"}</td>
          <td className="p-3">{product.price === null ? "On request" : gbp.format(Number(product.price))}</td>
          <td className="p-3">{product.is_published ? "Published" : "Hidden"} · {product.is_available ? "Available" : "Unavailable"}</td>
          <td className="p-3"><Link className="rounded-lg bg-[#103F32] px-4 py-2 font-semibold text-white" href={`/admin/products/${product.id}/edit`}>Edit</Link></td>
        </tr>)}</tbody></table>
      {(p.data ?? []).length === 0 && <p className="py-6 text-center text-gray-600">No products yet. Add your first product.</p>}
      <p className="mt-4 text-xs text-gray-500">Showing up to 200 products. Changes to catalogue prices do not update earlier order snapshots.</p>
    </div>
  </>;
}
export default function ProductsPage() {
  return <main className="min-h-screen bg-[#F8F5ED] px-5 py-10"><div className="mx-auto max-w-6xl">
    <Link href="/admin" className="text-sm font-medium text-[#103F32] underline">← Back to Dashboard</Link>
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3"><div><h1 className="font-serif text-3xl text-[#103F32]">Manage Products</h1><p className="mt-2 text-gray-600">Edit food, prices, photographs and availability.</p></div>
      <div className="flex gap-3"><Link href="/admin/categories" className="rounded-lg border border-[#103F32] px-4 py-3 text-[#103F32]">Categories</Link><Link href="/admin/products/new" className="rounded-lg bg-[#103F32] px-4 py-3 text-white">+ Add Product</Link></div></div>
    <Suspense fallback={<p className="mt-8" role="status">Loading products...</p>}><ProductsContent/></Suspense>
  </div></main>;
}
