import type { Metadata } from "next";
import QuoteRequestForm from "@/components/services/QuoteRequestForm";

export const metadata: Metadata = {
  title: "Plan Your Event | KERS Foods & Events",
  description: "Plan an event with KERS catering, decoration, pastries and equipment hire in one enquiry.",
};

export default function PlanEventPage() {
  return (
    <main>
      <section className="bg-[#103F32] px-4 py-14 text-center text-white">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#E8BC56]">EVERY DETAIL MATTERS</p>
        <h1 className="mt-4 font-serif text-4xl md:text-5xl">Plan Your Event</h1>
        <p className="mx-auto mt-4 max-w-2xl text-white/90">Food, decoration and equipment hire can all be included in one enquiry. We&apos;ll discuss the options and prepare a personalised quotation.</p>
      </section>
      <section className="container max-w-4xl py-10">
        <div className="mb-7 grid gap-4 sm:grid-cols-3">
          {[
            ["01", "Tell us the occasion"],
            ["02", "Choose your services"],
            ["03", "Discuss the quotation"],
          ].map(([number, label]) => (
            <div key={number} className="rounded-xl border border-[#E9E2D5] bg-white p-5">
              <span className="font-serif text-2xl text-[#B99146]">{number}</span>
              <p className="mt-2 text-sm font-semibold text-[#103F32]">{label}</p>
            </div>
          ))}
        </div>
        <QuoteRequestForm mode="event" />
      </section>
    </main>
  );
}
