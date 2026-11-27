import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";


function todayUK(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function whatsappNumber(phone: string): string | null {
  let value = phone.replace(/[^\d+]/g, "");
  if (value.startsWith("+")) value = value.slice(1);
  else if (value.startsWith("00")) value = value.slice(2);
  else if (value.startsWith("0")) value = `44${value.slice(1)}`;
  return /^\d{8,15}$/.test(value) ? value : null;
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Disabled until the owner has opted-in customers and configured Meta.
  if (process.env.KERS_AUTOMATIC_FOLLOWUPS_ENABLED !== "true") {
    return NextResponse.json({ enabled: false, checked: 0, acceptedByProvider: 0 });
  }

  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env.WHATSAPP_FOLLOWUP_TEMPLATE_NAME;
  const version = process.env.WHATSAPP_GRAPH_VERSION;
  if (!token || !phoneId || !template || !version || !/^v\d+\.\d+$/.test(version)) {
    return NextResponse.json({ error: "WhatsApp messaging configuration incomplete" }, { status: 503 });
  }

  const admin = createSupabaseAdmin();
  const { data: candidates, error } = await admin.from("quotations")
    .select("id,order_request_id")
    .eq("status", "sent")
    .lt("expires_on", todayUK())
    .order("expires_on", { ascending: true })
    .limit(50);
  if (error) {
    console.error("KERS follow-up candidate query failed:", error.code);
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  let checked = 0;
  let acceptedByProvider = 0;
  let failed = 0;

  for (const quote of candidates ?? []) {
    checked++;
    // This RPC atomically checks quotation expiry, payment count, order
    // status, opt-in, and the UNIQUE once-per-quotation send guard.
    const { data: attemptId, error: claimError } = await admin.rpc(
      "claim_expired_quotation_followup", { p_quote_id: quote.id }
    );
    if (claimError) {
      console.error("KERS reminder reservation failed:", claimError.code);
      failed++;
      continue;
    }
    if (!attemptId) continue;

    let providerMessageId: string | null = null;
    try {
      const { data: order, error: orderError } = await admin.from("order_requests")
        .select("customer_name,customer_phone,status")
        .eq("id", quote.order_request_id).single();
      if (orderError || !order) throw new Error("Order retrieval failed");
      const phone = whatsappNumber(order.customer_phone);
      if (!phone) throw new Error("Invalid destination phone");

      // One additional check after reservation; never send if a payment
      // was recorded between selection and the provider call.
      const { count, error: paymentsError } = await admin.from("order_payments")
        .select("id", { count: "exact", head: true })
        .eq("order_request_id", quote.order_request_id);
      if (paymentsError || count === null || count > 0 || order.status !== "quoted") {
        throw new Error("Order no longer eligible for reminder");
      }

      // Approved template body must have TWO parameters: customer name
      // and order reference, in that order. Language: en_GB.
      const response = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: phone,
          type: "template",
          template: {
            name: template,
            language: { code: "en_GB" },
            components: [{
              type: "body",
              parameters: [
                { type: "text", text: order.customer_name.slice(0, 100) },
                { type: "text", text: quote.order_request_id },
              ],
            }],
          },
        }),
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`WhatsApp API returned HTTP ${response.status}`);
      const result: unknown = await response.json();
      const obj = result as { messages?: { id?: string }[] };
      providerMessageId = obj.messages?.[0]?.id ?? null;
      if (!providerMessageId) throw new Error("Provider returned no message ID");

      await admin.from("quotation_followup_attempts")
        .update({ status: "provider_accepted", provider_message_id: providerMessageId, updated_at: new Date().toISOString() })
        .eq("id", attemptId);
      acceptedByProvider++;
    } catch (sendError) {
      // Never automatically retry an uncertain WhatsApp send; it may
      // have arrived despite a timeout. Investigate manually instead.
      console.error("KERS automatic follow-up not confirmed:", sendError instanceof Error ? sendError.message : "Unknown error");
      if (!providerMessageId) {
        await admin.from("quotation_followup_attempts")
          .update({ status: "failed", updated_at: new Date().toISOString() })
          .eq("id", attemptId);
      }
      failed++;
    }
  }

  return NextResponse.json({ enabled: true, checked, acceptedByProvider, failed });
}