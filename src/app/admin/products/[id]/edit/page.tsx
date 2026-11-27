import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import ProductEditor from "@/components/admin/ProductEditor";
import DeleteProductButton from "@/components/admin/DeleteProductButton";

type Props = { params: Promise<{ id: string }> };
async function EditProductForm({ params }: Props) {
  await connection(); await requireAdmin();
  const { id } = await params;
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) notFound();
  const admin = createSupabaseAdmin();
  const [p, c] = await Promise.all([
    admin.from("products").select("id,name,category_id,description,ingredients,allergens,price,image_path,is_available,is_published,is_featured").eq("id", id).maybeSingle(),
    admin.from("categories").select("id,name").order("sort_order").order("name"),
  ]);
  if (p.error || c.error) return <p role="alert" className="text-red-700">Unable to load product details.</p>;
  if (!p.data) notFound();
  const imageUrl = p.data.image_path ? admin.storage.from("product-images").getPublicUrl(p.data.image_path).data.publicUrl : null;
  return <>
    <ProductEditor product={p.data} categories={c.data ?? []} imageUrl={imageUrl}/>
    <DeleteProductButton id={p.data.id} name={p.data.name}/>
  </>;
}
export default function EditProductPage({ params }: Props) {
  return <main className="min-h-screen bg-[#F8F5ED] px-5 py-10"><div className="mx-auto max-w-3xl">
    <Link href="/admin/products" className="text-[#103F32] underline">← Back to Products</Link>
    <h1 className="my-8 font-serif text-3xl text-[#103F32]">Edit Product</h1>
    <Suspense fallback={<p role="status">Loading product...</p>}><EditProductForm params={params}/></Suspense>
  </div></main>;
}
