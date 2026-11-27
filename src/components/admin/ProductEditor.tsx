"use client";
import { useActionState } from "react";
import { saveProduct, type ProductFormState } from "@/app/admin/products/actions";

type Category = { id: string; name: string };
export type EditableProduct = {
  id: string; name: string; category_id: string; description: string | null;
  ingredients: string | null; allergens: string[] | null; price: number | string | null;
  image_path: string | null; is_available: boolean; is_published: boolean; is_featured: boolean;
};
const initialState: ProductFormState = { error: "", success: "" };
const inputClass = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900";
export default function ProductEditor({ categories, product, imageUrl }: {
  categories: Category[]; product?: EditableProduct | null; imageUrl?: string | null;
}) {
  const [state, action, pending] = useActionState(saveProduct, initialState);
  return <form action={action}  className="space-y-5 rounded-xl bg-white p-6 shadow-sm">
    {product && <input type="hidden" name="id" value={product.id} />}
    <div><label htmlFor="productName" className="font-semibold">Product Name *</label>
      <input id="productName" name="name" required minLength={2} maxLength={120} defaultValue={product?.name ?? ""} className={inputClass}/></div>
    <div><label htmlFor="productCategory" className="font-semibold">Category *</label>
      <select id="productCategory" name="categoryId" defaultValue={product?.category_id ?? ""} required className={inputClass}>
        <option value="" disabled>Select a category</option>
        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select></div>
    <div><label htmlFor="productDescription" className="font-semibold">Description</label>
      <textarea id="productDescription" name="description" maxLength={2000} rows={3} defaultValue={product?.description ?? ""} className={inputClass}/></div>
    <div><label htmlFor="ingredients" className="font-semibold">Ingredients (optional)</label>
      <textarea id="ingredients" name="ingredients" maxLength={2000} rows={2} defaultValue={product?.ingredients ?? ""} className={inputClass}/></div>
    <div><label htmlFor="allergens" className="font-semibold">Allergens (comma-separated)</label>
      <input id="allergens" name="allergens" defaultValue={(product?.allergens ?? []).join(", ")} placeholder="Milk, Eggs, Wheat" className={inputClass}/></div>
    <div><label htmlFor="price" className="font-semibold">Price (£)</label>
      <input id="price" name="price" inputMode="decimal" placeholder="Leave blank for Price on Request" defaultValue={product?.price == null ? "" : Number(product.price).toFixed(2)} className={inputClass}/>
      <p className="mt-1 text-xs text-gray-600">Leave blank to show Price on Request.</p></div>
    <div><label htmlFor="image" className="font-semibold">Product Photo (JPG, PNG or WebP; max 5 MB)</label>
      <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" className={inputClass}/>
      {imageUrl && <div className="mt-3"><p className="text-xs text-gray-600">Current photo:</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl} alt={product?.name ?? "Product"} className="mt-1 h-28 w-28 rounded-lg object-cover" /></div>}
    </div>
    <fieldset className="space-y-3 rounded-lg border p-4"><legend className="px-2 font-semibold">Visibility and availability</legend>
      <label className="flex items-center gap-2"><input type="checkbox" name="isAvailable" defaultChecked={product?.is_available ?? true}/> Available for orders</label>
      <label className="flex items-center gap-2"><input type="checkbox" name="isPublished" defaultChecked={product?.is_published ?? false}/> Published on website</label>
      <label className="flex items-center gap-2"><input type="checkbox" name="isFeatured" defaultChecked={product?.is_featured ?? false}/> Featured on homepage (maximum 4)</label>
    </fieldset>
    {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    {state.success && <p role="status" className="text-sm text-green-800">{state.success} Refresh the product list to review changes.</p>}
    <button disabled={pending} type="submit" className="rounded-lg bg-[#103F32] px-6 py-3 font-semibold text-white disabled:opacity-50">
      {pending ? "Saving..." : product ? "Save Product Changes" : "Add Product"}
    </button>
  </form>;
}
