import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { publicRentalImage } from "@/lib/rentals-server";
import type { RentalItem, RentalCategory, RentalImage } from "@/lib/rentals-types";
import RentalItemForm from "@/components/rentals/RentalItemForm";
import { saveRentalItem, addRentalImages, deleteRentalImage } from "../../actions";
type Props = { params: Promise<{ id: string }> };
async function Content({ params }: Props) {
  await connection(); await requireAdmin();
  const { id } = await params;
  const db = createSupabaseAdmin();
  const [itemResult, categoriesResult, imagesResult] = await Promise.all([
    db.from("rental_items").select("*").eq("id", id).maybeSingle(),
    db.from("rental_categories").select("*").order("sort_order"),
    db.from("rental_item_images").select("*").eq("rental_item_id", id).order("sort_order"),
  ]);
  if (itemResult.error || categoriesResult.error || imagesResult.error) throw new Error(itemResult.error?.message ?? categoriesResult.error?.message ?? imagesResult.error?.message);
  if (!itemResult.data) notFound();
  const item = itemResult.data as RentalItem;
  const images = (imagesResult.data ?? []) as RentalImage[];
  return <main className="container max-w-5xl py-10"><Link href="/admin/rentals" className="underline">← Rentals dashboard</Link>
    <h1 className="my-7 font-serif text-4xl text-[#103F32]">Edit {item.name}</h1>
    <div className="grid gap-8 lg:grid-cols-2">
      <RentalItemForm item={item} categories={(categoriesResult.data ?? []) as RentalCategory[]} action={saveRentalItem.bind(null, id)} />
      <section className="space-y-5">
        <form action={addRentalImages.bind(null, id)} className="space-y-4 rounded-xl border bg-white p-6">
          <h2 className="font-serif text-2xl text-[#103F32]">Equipment Photos</h2>
          <p className="text-sm text-gray-600">Add up to 4 photos at a time (each up to 5 MB). The first photo is used for catalogue previews.</p>
          <label className="block text-sm font-semibold">Photos<input name="images" type="file" multiple required accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full text-sm" /></label>
          <label className="block text-sm font-semibold">Photo descriptions (optional)<input name="alt_text" maxLength={200} placeholder="e.g. Gold Chiavari chairs" className="mt-1 w-full rounded border p-2" /></label>
          <button className="button button-dark" type="submit">Upload Photos</button>
        </form>
        <div className="grid grid-cols-2 gap-4">
          {images.map(image => <article key={image.id} className="overflow-hidden rounded-xl border bg-white">
            <div className="relative h-32 bg-[#103F32]">{publicRentalImage(image.image_path) && <Image src={publicRentalImage(image.image_path)!} alt={image.alt_text || item.name} fill unoptimized sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover" />}</div>
            <div className="p-3"><p className="text-xs text-gray-600">{image.alt_text || item.name}</p>
              <form action={deleteRentalImage.bind(null, id, image.id)} className="mt-2"><button type="submit" className="text-sm font-semibold text-red-700 underline">Remove Photo</button></form>
            </div>
          </article>)}
        </div>
      </section>
    </div>
  </main>;
}
export default function EditRentalPage({ params }: Props) { return <Suspense fallback={<p className="container py-10">Loading equipment...</p>}><Content params={params}/></Suspense>; }
