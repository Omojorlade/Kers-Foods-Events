"use client";

import { useActionState } from "react";
import { addHeroSlide, updateHeroSlide, type HeroActionState } from "@/app/admin/hero/actions";
import { HERO_SERVICES, type HeroSlide } from "@/lib/hero-slides";

const initial: HeroActionState = { error: "", success: "" };
const field = "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900";

export function HeroSlideForm({ slide }: { slide?: HeroSlide }) {
  const [state, action, pending] = useActionState(slide ? updateHeroSlide : addHeroSlide, initial);
  return (
    <form action={action} className="space-y-4 rounded-xl bg-white p-5 shadow-sm">
      <h3 className="font-serif text-xl text-[#103F32]">{slide ? "Edit Slide" : "Upload New Slide"}</h3>
      {slide && <input type="hidden" name="id" value={slide.id} />}
      <label className="block text-sm font-medium">Slide title<input className={field} name="title" required minLength={2} maxLength={100} defaultValue={slide?.title} /></label>
      <label className="block text-sm font-medium">Description<textarea className={field} name="subtitle" maxLength={250} rows={2} defaultValue={slide?.subtitle} /></label>
      <label className="block text-sm font-medium">Service<select className={field} name="service" defaultValue={slide?.service ?? "catering"}>{HERO_SERVICES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
      <label className="block text-sm font-medium">Image description (accessibility)<input className={field} name="altText" required minLength={5} maxLength={160} defaultValue={slide?.alt_text} placeholder="Photograph of KERS catering buffet" /></label>
      <label className="block text-sm font-medium">Button destination<input className={field} name="linkHref" required defaultValue={slide?.link_href ?? "/shop"} placeholder="/shop" /></label>
      {slide ? (
        <label className="block text-sm font-medium">Display order (lower first)<input type="number" min="0" max="9999" name="sortOrder" className={field} required defaultValue={slide.sort_order}/></label>
      ) : (
        <label className="block text-sm font-medium">Photograph (JPG, PNG or WebP, max 5 MB)<input className={field} name="image" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
      )}
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-green-800">{state.success}</p>}
      <button disabled={pending} type="submit" className="rounded-lg bg-[#103F32] px-5 py-3 font-semibold text-white disabled:opacity-50">{pending ? "Saving..." : slide ? "Save Changes" : "Upload Slide"}</button>
    </form>
  );
}
