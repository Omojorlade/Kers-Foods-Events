import { z } from "zod";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

// This is a new, additive endpoint. Your existing /api/order-requests food route remains intact.
const lineSchema = z.object({
  kind: z.enum(["food", "rental"]),
  id: z.uuid(), quantity: z.number().int().min(1).max(10000),
}).strict();
const schema = z.object({
  clientRequestId: z.uuid(),
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.email().max(254),
  customerPhone: z.string().trim().min(7).max(30),
  eventDate: z.iso.date(),
  eventLocation: z.string().trim().min(2).max(500),
  eventPostcode: z.string().trim().max(20).optional(),
  guestCount: z.number().int().positive().max(100000).nullable().optional(),
  details: z.string().trim().max(3000).optional(),
  budget: z.string().trim().max(80).optional(),
  preferredContact: z.enum(["WhatsApp", "Phone call", "Email"]),
  privacyAccepted: z.literal(true),
  serviceIds: z.array(z.uuid()).max(25),
  items: z.array(lineSchema).max(50),
}).strict().refine(x => x.serviceIds.length > 0 || x.items.length > 0, {
  message: "Choose at least one service or item",
});

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) return Response.json({error:"Origin not allowed"},{status:403});
    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json"))
      return Response.json({error:"Expected JSON"},{status:415});
    if (Number(request.headers.get("content-length") ?? 0) > 24000)
      return Response.json({error:"Request too large"},{status:413});
    const raw = await request.text();
    if (raw.length > 24000) return Response.json({error:"Request too large"},{status:413});
    let input: unknown;
    try { input = JSON.parse(raw); } catch { return Response.json({error:"Invalid JSON"},{status:400}); }
    const result = schema.safeParse(input);
    if (!result.success) return Response.json({error:"Please check your request details"},{status:400});
    const value = result.data;
    const today = new Date().toISOString().slice(0,10);
    if (value.eventDate < today) return Response.json({error:"Choose a future date"},{status:400});
    const keys = value.items.map(x=>`${x.kind}:${x.id}`);
    if (new Set(keys).size !== keys.length || new Set(value.serviceIds).size !== value.serviceIds.length)
      return Response.json({error:"Duplicate selection"},{status:400});
    const db = createSupabaseAdmin();
    const {data: existing, error: existingError} = await db.from("order_requests")
      .select("id").eq("client_request_id",value.clientRequestId).maybeSingle();
    if (existingError) throw existingError;
    if (existing) return Response.json({success:true,requestId:existing.id,alreadySaved:true},{status:200});

    const {data: services,error: serviceError} = value.serviceIds.length
      ? await db.from("kers_services").select("id,name,slug,is_active").in("id",value.serviceIds)
      : {data:[],error:null};
    if (serviceError) throw serviceError;
    if ((services?.length ?? 0)!==value.serviceIds.length || services?.some(s=>!s.is_active))
      return Response.json({error:"Some services are unavailable"},{status:409});

    const foodSelections = value.items.filter(x=>x.kind==="food");
    const rentalSelections = value.items.filter(x=>x.kind==="rental");
    const foodIds = foodSelections.map(x=>x.id);
    const rentalIds = rentalSelections.map(x=>x.id);
    const {data: foods,error: foodError} = foodIds.length
      ? await db.from("products").select("id,name,price,category_id,is_published,is_available").in("id",foodIds)
      : {data:[],error:null};
    if (foodError) throw foodError;
    if ((foods?.length ?? 0)!==foodIds.length || foods?.some(x=>!x.is_published||!x.is_available))
      return Response.json({error:"Some food products are unavailable"},{status:409});
    const foodCategoryIds = [...new Set((foods??[]).map(x=>x.category_id))];
    if (foodCategoryIds.length) {
      const {data: cats,error} = await db.from("categories").select("id,is_active").in("id", foodCategoryIds);
      if (error) throw error;
      if (cats?.length!==foodCategoryIds.length || cats.some(x=>!x.is_active))
        return Response.json({error:"A food category is unavailable"},{status:409});
    }
    const {data: rentals,error: rentalError} = rentalIds.length
      ? await db.from("rental_items").select("id,name,hire_price_pence,category_id,is_published,is_available").in("id",rentalIds)
      : {data:[],error:null};
    if (rentalError) throw rentalError;
    if ((rentals?.length ?? 0)!==rentalIds.length || rentals?.some(x=>!x.is_published||!x.is_available))
      return Response.json({error:"Some rental equipment is unavailable"},{status:409});
    const rentalCategoryIds = [...new Set((rentals??[]).map(x=>x.category_id))];
    if (rentalCategoryIds.length) {
      const {data: cats,error} = await db.from("rental_categories").select("id,is_active").in("id",rentalCategoryIds);
      if (error) throw error;
      if (cats?.length!==rentalCategoryIds.length || cats.some(x=>!x.is_active))
        return Response.json({error:"A rental category is unavailable"},{status:409});
    }
    // Values are DB-snapshotted so the browser cannot spoof names or prices.
    const snapshot = value.items.map(x=>{
      if (x.kind==="food") {
        const f = foods!.find(p=>p.id===x.id)!;
        const p = f.price===null?null:Number(f.price);
        return {kind:"food",service_slug:"food-pastries",service_name:"Food & Pastries",product_id:f.id,product_name:f.name,
          quantity:x.quantity,unit_price:p,line_total:p===null?null:Math.round(p*x.quantity*100)/100};
      }
      const r = rentals!.find(p=>p.id===x.id)!;
      const p = r.hire_price_pence===null?null:Number(r.hire_price_pence)/100;
      return {kind:"rental",service_slug:"rentals-hire",service_name:"Rentals & Hire",rental_item_id:r.id,product_id:null,
        product_name:r.name,quantity:x.quantity,unit_price:p,line_total:p===null?null:Math.round(p*x.quantity*100)/100};
    });
    // A custom service is represented as a zero-priced-on-request quotation line.
    for (const service of services??[]) snapshot.push({
      kind:"service", service_slug:service.slug, service_name:service.name, service_id:service.id, product_id:null,
      product_name:service.name, quantity:1, unit_price:null, line_total:null,
    } as (typeof snapshot)[number]);
    // A legacy single-category revenue label must not imply that a mixed order
    // belongs entirely to one service. New services retain their own line slug.
    const slugs = [...new Set(snapshot.map(line => line.service_slug))];
    const businessCategory = slugs.length !== 1 ? "mixed_services"
      : slugs[0] === "food-pastries" ? "pastries_food"
      : slugs[0] === "rentals-hire" ? "rentals_hire"
      : slugs[0] === "event-decoration" ? "event_decoration"
      : slugs[0] === "catering" ? "catering" : "other_services";
    const subtotal = Math.round(snapshot.reduce((sum,line)=>sum+(line.line_total??0),0)*100)/100;
    const details = [value.details??"",value.guestCount?`Guests: ${value.guestCount}`:"",
      value.budget?`Budget: ${value.budget}`:"",`Preferred contact: ${value.preferredContact}`].filter(Boolean).join("\n");
    const {data:saved,error:insertError} = await db.from("order_requests").insert({
      client_request_id:value.clientRequestId,
      customer_name:value.customerName,customer_email:value.customerEmail,customer_phone:value.customerPhone,
      fulfilment_type:"delivery",delivery_address:value.eventLocation,
      delivery_postcode:value.eventPostcode||null,preferred_date:value.eventDate,
      customer_notes:details.slice(0,1000),
      request_details: {
        event_date: value.eventDate, event_location: value.eventLocation,
        event_postcode: value.eventPostcode ?? null, guest_count: value.guestCount ?? null,
        details: value.details ?? "", budget: value.budget ?? "",
        preferred_contact: value.preferredContact,
        selected_service_ids: value.serviceIds,
      },
      business_category: businessCategory,
      items:snapshot,known_items_subtotal:subtotal,
      has_unpriced_items:snapshot.some(x=>x.unit_price===null),status:"pending_review",
    }).select("id").single();
    if (insertError) {
      // A concurrent retry may already have inserted this request ID.
      if (insertError.code==="23505") {
        const {data:prior} = await db.from("order_requests").select("id")
          .eq("client_request_id",value.clientRequestId).maybeSingle();
        if (prior) return Response.json({success:true,requestId:prior.id,alreadySaved:true},{status:200});
      }
      throw insertError;
    }
    return Response.json({success:true,requestId:saved.id},{status:201});
  } catch (error) {
    console.error("Unified KERS order failed",error);
    return Response.json({error:"Could not save your request. Please try again."},{status:500});
  }
}
