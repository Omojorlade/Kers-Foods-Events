"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteEmptyCategory, type CategoryFormState } from "@/app/admin/categories/actions";
const initialState: CategoryFormState = { error: "", success: "" };
export default function DeleteCategoryButton({ id }: { id: string }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [state, action, pending] = useActionState(deleteEmptyCategory, initialState);
  useEffect(() => { if (state.success) router.refresh(); }, [state.success, router]);
  return <div className="mt-3 border-t pt-3">
    {!expanded ? <button type="button" className="text-sm font-semibold text-red-700 underline" onClick={() => setExpanded(true)}>Delete Category</button> :
      <form action={action} className="space-y-2">
        <input type="hidden" name="id" value={id}/>
        <p className="text-sm text-gray-600">Only empty categories can be deleted. Type DELETE to confirm.</p>
        <input name="confirmation" aria-label="Type DELETE to confirm category deletion" pattern="DELETE" required autoComplete="off" className="w-full rounded-lg border p-2"/>
        <div className="flex gap-2">
          <button disabled={pending} type="submit" className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Deleting..." : "Permanently Delete"}</button>
          <button type="button" onClick={() => setExpanded(false)} className="rounded-lg border px-3 py-2 text-sm">Cancel</button>
        </div>
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state.success && <p role="status" className="text-sm text-green-700">{state.success}</p>}
      </form>}
  </div>;
}
