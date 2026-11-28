import type { RentalCategory, RentalItem } from "@/lib/rentals-types";

const input = "w-full rounded-lg border border-[#D6CCBA] bg-white px-3 py-2 text-sm";
export default function RentalItemForm({
  item, categories, action,
}: {
  item?: RentalItem;
  categories: RentalCategory[];
  action: (data: FormData) => Promise<void>;
}) {
  return (
    <form action={action} className="space-y-5 rounded-xl border border-[#E9E2D5] bg-white p-6">
      <label className="block text-sm font-semibold">Equipment name *
        <input required name="name" maxLength={150} defaultValue={item?.name ?? ""} className={input} />
      </label>
      <label className="block text-sm font-semibold">URL slug (optional; generated from name)
        <input name="slug" maxLength={150} defaultValue={item?.slug ?? ""} className={input} />
      </label>
      <label className="block text-sm font-semibold">Rental category *
        <select required name="category_id" defaultValue={item?.category_id ?? ""} className={input}>
          <option value="" disabled>Select a category</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}{!c.is_active ? " (Hidden)" : ""}</option>)}
        </select>
      </label>
      <label className="block text-sm font-semibold">Description
        <textarea name="description" rows={4} maxLength={5000} defaultValue={item?.description ?? ""} className={input} />
      </label>
      <label className="block text-sm font-semibold">Specifications, sizes and hire terms
        <textarea name="specifications" rows={4} maxLength={5000} defaultValue={item?.specifications ?? ""} className={input} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Optional hire price (£)
          <input name="hire_price" type="number" step="0.01" min="0" defaultValue={item?.hire_price_pence == null ? "" : (item.hire_price_pence / 100).toFixed(2)} className={input} placeholder="Leave empty for price on request" />
        </label>
        <label className="block text-sm font-semibold">Display order
          <input name="sort_order" type="number" defaultValue={item?.sort_order ?? 0} className={input} />
        </label>
      </div>
      <div className="space-y-3 rounded-lg bg-[#F8F5ED] p-4 text-sm">
        <label className="flex gap-3"><input type="checkbox" name="is_available" defaultChecked={item?.is_available ?? true} /> Available for enquiry</label>
        <label className="flex gap-3"><input type="checkbox" name="is_published" defaultChecked={item?.is_published ?? false} /> Published on customer website</label>
        <label className="flex gap-3"><input type="checkbox" name="is_featured" defaultChecked={item?.is_featured ?? false} /> Featured item</label>
      </div>
      <button className="button button-dark" type="submit">{item ? "Save Equipment Changes" : "Create Equipment"}</button>
      <p className="text-xs text-gray-600">Final hire, delivery, setup and collection charges are confirmed in a personal quotation.</p>
    </form>
  );
}
