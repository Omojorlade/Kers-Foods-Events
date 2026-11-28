import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import { listKersServices } from "@/lib/kers-services";
import { saveKersService } from "./actions";

const input = "mt-1 w-full rounded border border-[#D6CCBA] p-2";
async function ServicesContent() {
  await connection();
  await requireAdmin();
  const services = await listKersServices(false);
  return <main className="container py-10">
    <Link href="/admin" className="underline">← Admin dashboard</Link>
    <h1 className="my-7 font-serif text-4xl text-[#103F32]">Manage KERS Services</h1>
    <p className="mb-6 text-gray-600">Add or rename services. Disable one instead of deleting it, so past quotations retain their service history.</p>
    <section className="rounded-xl bg-white p-6 shadow-sm">
      <h2 className="mb-4 font-serif text-2xl">Add Service</h2>
      <form action={saveKersService.bind(null, null)} className="grid gap-4 md:grid-cols-2">
        <label>Service name *<input name="name" required maxLength={120} className={input}/></label>
        <label>Slug (optional)<input name="slug" className={input}/></label>
        <label className="md:col-span-2">Description<textarea name="description" rows={2} className={input}/></label>
        <label>Display order<input name="sort_order" type="number" defaultValue={0} className={input}/></label>
        <label className="flex items-center gap-2"><input type="checkbox" name="is_active" defaultChecked/> Active</label>
        <button type="submit" className="button button-dark justify-self-start">Add Service</button>
      </form>
    </section>
    <section className="mt-9 grid gap-4 md:grid-cols-2">
      {services.map(s => <article key={s.id} className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-serif text-xl text-[#103F32]">{s.name} {s.is_active ? "· Active" : "· Hidden"}</h2>
        <form action={saveKersService.bind(null,s.id)} className="grid gap-3">
          <label>Name<input name="name" required defaultValue={s.name} className={input}/></label>
          <label>Slug<input name="slug" defaultValue={s.slug} className={input}/></label>
          <label>Description<textarea name="description" defaultValue={s.description} className={input}/></label>
          <label>Display order<input name="sort_order" type="number" defaultValue={s.sort_order} className={input}/></label>
          <label className="flex items-center gap-2"><input type="checkbox" name="is_active" defaultChecked={s.is_active}/> Active</label>
          <button type="submit" className="button button-dark justify-self-start">Save Service</button>
        </form>
      </article>)}
    </section>
  </main>;
}
export default function ServicesPage() {
  return <Suspense fallback={<div className="container py-10">Loading services...</div>}><ServicesContent/></Suspense>;
}
