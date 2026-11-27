"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteUnusedProduct, type ProductFormState } from "@/app/admin/products/actions";
const initialState: ProductFormState = { error: "", success: "" };
export default function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [state, action, pending] = useActionState(deleteUnusedProduct, initialState);
  useEffect(() => {
    if (state.success) router.replace("/admin/products");
  }, [state.success, router]);
  return <section className="mt-6 rounded-xl border border-red-200 bg-white p-6">
    <h2 className="font-serif text-xl text-red-800">Delete Product</h2>
    <p className="mt-2 text-sm text-gray-700">Only products without order or quotation history can be deleted. For existing customer history, unpublish the product instead. Unshared images uploaded through the admin will be removed from Storage.</p>
    {!expanded ? <button type="button" onClick={() => setExpanded(true)} className="mt-4 rounded-lg border border-red-700 px-4 py-2 text-sm font-semibold text-red-800">Delete {name}</button> :
      <form action={action} className="mt-4 space-y-3">
        <input type="hidden" name="id" value={id}/>
        <label className="block text-sm font-semibold" htmlFor="confirm-product-delete">Type DELETE to confirm</label>
        <input id="confirm-product-delete" name="confirmation" required pattern="DELETE" autoComplete="off" className="w-full rounded-lg border p-3"/>
        <div className="flex gap-3">
          <button type="submit" disabled={pending} className="rounded-lg bg-red-700 px-5 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Deleting..." : "Permanently Delete Product"}</button>
          <button type="button" onClick={() => setExpanded(false)} className="rounded-lg border px-4 py-3">Cancel</button>
        </div>
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state.success && <p role="status" className="text-sm text-green-700">{state.success}</p>}
      </form>}
  </section>;
}
