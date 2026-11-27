"use client";
import { useActionState } from "react";
import { saveCategory, type CategoryFormState } from "@/app/admin/categories/actions";
import DeleteCategoryButton from "@/components/admin/DeleteCategoryButton";
export type Category = { id: string; name: string; description: string | null; sort_order: number; is_active: boolean };
const initial: CategoryFormState = { error: "", success: "" };
function CategoryForm({ category }: { category?: Category }) {
  const [state, action, pending] = useActionState(saveCategory, initial);
  return <form action={action} className="space-y-3 rounded-xl border border-gray-200 p-4">
    {category && <input type="hidden" name="id" value={category.id}/>}
    <div><label className="block text-sm font-semibold" htmlFor={`name-${category?.id ?? "new"}`}>Category Name</label>
      <input id={`name-${category?.id ?? "new"}`} name="name" minLength={2} maxLength={80} required defaultValue={category?.name ?? ""} className="mt-1 w-full rounded-lg border p-2"/></div>
    <div><label className="block text-sm font-semibold" htmlFor={`description-${category?.id ?? "new"}`}>Description</label>
      <textarea id={`description-${category?.id ?? "new"}`} name="description" maxLength={500} defaultValue={category?.description ?? ""} rows={2} className="mt-1 w-full rounded-lg border p-2"/></div>
    <div><label className="block text-sm font-semibold" htmlFor={`sort-${category?.id ?? "new"}`}>Display Order</label>
      <input id={`sort-${category?.id ?? "new"}`} name="sortOrder" type="number" min={0} max={99999} defaultValue={category?.sort_order ?? 0} className="mt-1 w-full rounded-lg border p-2"/></div>
    <label className="flex items-center gap-2 text-sm"><input name="isActive" type="checkbox" defaultChecked={category?.is_active ?? true}/> Active</label>
    {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    {state.success && <p role="status" className="text-sm text-green-800">{state.success}</p>}
    <button disabled={pending} type="submit" className="rounded-lg bg-[#103F32] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Saving..." : category ? "Save Category" : "Add Category"}</button>
  </form>;
}
export default function CategoryEditor({ categories }: { categories: Category[] }) {
  return <div className="mt-8 grid gap-6 lg:grid-cols-2">
    <section className="rounded-xl bg-white p-5 shadow-sm"><h2 className="mb-4 font-serif text-xl text-[#103F32]">New Category</h2><CategoryForm/></section>
    <section className="space-y-4 rounded-xl bg-white p-5 shadow-sm"><h2 className="font-serif text-xl text-[#103F32]">Existing Categories</h2>
      {categories.map(category => <details key={category.id} className="rounded-lg border p-3"><summary className="cursor-pointer font-semibold text-[#103F32]">{category.name} · {category.is_active ? "Active" : "Hidden"}</summary><div className="mt-4"><CategoryForm key={category.id} category={category}/><DeleteCategoryButton id={category.id}/></div></details>)}
      {categories.length === 0 && <p>No categories yet.</p>}
    </section>
  </div>;
}
