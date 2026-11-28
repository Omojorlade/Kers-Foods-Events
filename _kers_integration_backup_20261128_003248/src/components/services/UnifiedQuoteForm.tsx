"use client";
import { useEffect,useRef,useState,type FormEvent } from "react";
import Link from "next/link";
import {useUnifiedBasket,clearUnifiedBasket,migrateLegacyFoodBasket} from "@/lib/unified-basket";

type Service={id:string;name:string;slug:string;description:string};
const field="w-full rounded-lg border border-[#D6CCBA] bg-white px-3 py-3 text-sm";
const WA=process.env.NEXT_PUBLIC_KERS_WHATSAPP_NUMBER??"";
export default function UnifiedQuoteForm({services}:{services:Service[]}) {
  const items=useUnifiedBasket();
  const [chosen,setChosen]=useState<string[]>([]);
  const needsQuote = chosen.length > 0 || items.some(item => item.unitPrice == null);
  const actionLabel = needsQuote ? "Request a Quote" : "Submit Order Request";
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const [saved,setSaved]=useState<{id:string;url:string}|null>(null);
  const requestId=useRef<string|null>(null);
  useEffect(()=>{migrateLegacyFoodBasket();},[]);
  function toggle(id:string){setChosen(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);}
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(pending)return;setError("");
    if(!items.length&&!chosen.length){setError("Add products or select at least one service.");return;}
    if(!requestId.current)requestId.current=crypto.randomUUID();
    const data=new FormData(event.currentTarget);
    const get=(key:string)=>String(data.get(key)??"").trim();
    const payload={
      clientRequestId:requestId.current,customerName:get("name"),customerEmail:get("email"),
      customerPhone:get("phone"),eventDate:get("eventDate"),eventLocation:get("location"),
      eventPostcode:get("postcode"),guestCount:get("guestCount")?Number(get("guestCount")):null,
      details:get("details"),budget:get("budget"),preferredContact:get("preferredContact"),
      privacyAccepted:data.get("privacyAccepted")==="on",serviceIds:chosen,
      items:items.map(x=>({kind:x.kind,id:x.id,quantity:x.quantity})),
    };
    setPending(true);
    try {
      const response=await fetch("/api/unified-order-requests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result: {success?:boolean;requestId?:string;error?:string}=await response.json();
      if(!response.ok||!result.success||!result.requestId)throw new Error(result.error??"Could not save request");
      const summary=items.map(x=>`• ${x.name} (${x.category}) × ${x.quantity}`).join("\n");
      const serviceNames=services.filter(x=>chosen.includes(x.id)).map(x=>x.name).join(", ");
      const message=["Hello KERS Foods & Events,","",`Request Reference: ${result.requestId}`,
        `Name: ${get("name")}`,`Event Date: ${get("eventDate")}`,`Location: ${get("location")}`,
        serviceNames?`Services: ${serviceNames}`:"",summary?`Items:\n${summary}`:"",
        get("details")?`Notes: ${get("details")}`:"", "Please confirm availability and any additional delivery or setup charges."].filter(Boolean).join("\n");
      const number=WA.replace(/\D/g,"");
      setSaved({id:result.requestId,url:number?`https://wa.me/${number}?text=${encodeURIComponent(message)}`:""});
      clearUnifiedBasket();
    }catch(e){setError(e instanceof Error?e.message:"Could not submit request");}
    finally{setPending(false);}
  }
  if(saved)return <section className="rounded-xl bg-white p-8 text-center shadow-sm">
    <h2 className="font-serif text-3xl text-[#103F32]">Request received</h2>
    <p className="mt-3">Your request has been saved in KERS Admin Order Requests.</p>
    <p className="mt-3 break-all text-sm">Reference: {saved.id}</p>
    <p className="mt-4 text-sm">This is not a confirmed booking. Sending WhatsApp is optional.</p>
    {saved.url&&<a className="button button-gold mt-5" href={saved.url} target="_blank" rel="noreferrer">Notify KERS on WhatsApp</a>}
    <Link className="button button-outline mt-5 ml-3" href="/">Return home</Link>
  </section>;
  return <form onSubmit={submit} className="grid gap-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
    <section className="rounded-xl bg-[#F8F5ED] p-4"><h2 className="font-serif text-2xl text-[#103F32]">Selected items ({items.length})</h2>
      {items.map(x=><p key={`${x.kind}:${x.id}`} className="mt-2 text-sm">{x.name} — {x.category}, Qty: {x.quantity}</p>)}
      <Link href="/basket" className="mt-3 inline-block text-sm underline">Edit basket</Link></section>
    <fieldset><legend className="mb-2 font-semibold text-[#103F32]">Additional services (select any)</legend>
      <div className="grid gap-3 sm:grid-cols-2">{services.map(s=><label key={s.id} className="flex items-center gap-2 rounded-lg bg-[#F8F5ED] p-3 text-sm">
        <input type="checkbox" checked={chosen.includes(s.id)} onChange={()=>toggle(s.id)}/>{s.name}</label>)}</div></fieldset>
    <div className="grid gap-4 md:grid-cols-2">
      <label>Full name *<input name="name" required maxLength={120} className={field}/></label>
      <label>Email *<input name="email" required type="email" maxLength={254} className={field}/></label>
      <label>Phone *<input name="phone" required type="tel" minLength={7} maxLength={30} className={field}/></label>
      <label>Event date *<input name="eventDate" required type="date" className={field}/></label>
      <label>Event location / venue *<input name="location" required className={field} maxLength={500}/></label>
      <label>Postcode (if known)<input name="postcode" className={field} maxLength={20}/></label>
      <label>Estimated guests<input name="guestCount" type="number" min={1} max={100000} className={field}/></label>
      <label>Budget (optional)<input name="budget" maxLength={80} className={field}/></label>
      <label>Preferred contact<select name="preferredContact" className={field} defaultValue="WhatsApp">
        <option>WhatsApp</option><option>Phone call</option><option>Email</option></select></label>
    </div>
    <label>Event requirements<textarea name="details" rows={5} maxLength={3000} className={field} placeholder="Menus, decoration colours, hire period, delivery, setup or special requirements"/></label>
    <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="privacyAccepted" required/>
      I consent to KERS using these details to process and respond to my request.</label>
    {error&&<p role="alert" className="rounded bg-red-50 p-3 text-red-800">{error}</p>}
    <p className="text-sm text-gray-600">Your request is saved before the optional WhatsApp notification. KERS will confirm prices and availability.</p>
    <button type="submit" disabled={pending} className="button button-gold justify-self-start">{pending?"Saving request...":actionLabel}</button>
  </form>;
}
