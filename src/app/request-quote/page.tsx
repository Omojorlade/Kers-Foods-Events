import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import UnifiedQuoteForm from "@/components/services/UnifiedQuoteForm";
import { listKersServices } from "@/lib/kers-services";
export const metadata:Metadata={title:"Request a Quote | KERS Foods & Events"};
async function Content(){
  await connection();
  const services=await listKersServices();
  return <main className="bg-[#F8F5ED] pb-16">
    <section className="bg-[#103F32] px-5 py-14 text-center text-white"><h1 className="font-serif text-4xl">Request a Quote</h1>
    <p className="mt-3">One request for any combination of KERS products and services.</p></section>
    <div className="mx-auto mt-8 max-w-3xl px-4"><UnifiedQuoteForm services={services}/></div>
  </main>;
}
export default function QuotePage(){return <Suspense fallback={<p className="container py-10">Loading services...</p>}><Content/></Suspense>;}
