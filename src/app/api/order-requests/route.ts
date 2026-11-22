
import { z } from "zod";
import { createSupabaseAdmin } from "@/lib/supabase-admin";


const requestSchema = z
  .object({
    customerName: z.string().trim().min(2).max(120),
    customerEmail: z.email().max(254),
    customerPhone: z.string().trim().min(7).max(30),

    fulfilmentType: z.enum(["delivery", "collection"]),

    deliveryAddress: z.string().trim().max(500).optional(),
    deliveryPostcode: z.string().trim().max(20).optional(),

    preferredDate: z.iso.date(),
    customerNotes: z.string().trim().max(1000).optional(),

    privacyAccepted: z.literal(true),

    items: z.array(
      z.object({
        id: z.uuid(),
        quantity: z.number().int().min(1).max(100),
      }).strict()
    ).min(1).max(20),
  })
  .strict()
  .superRefine((data, context) => {
    if (
      data.fulfilmentType === "delivery" &&
      (!data.deliveryAddress || !data.deliveryPostcode)
    ) {
      context.addIssue({
        code: "custom",
        message:
          "Delivery address and postcode are required.",
        path: ["deliveryAddress"],
      });
    }
  });

export async function POST(request: Request) {
  try {
    // Reject cross-origin browser requests.
    const origin = request.headers.get("origin");

    if (
      origin &&
      origin !== new URL(request.url).origin
    ) {
      return Response.json(
        { error: "Request origin not allowed." },
        { status: 403 }
      );
    }

    if (
      !request.headers
        .get("content-type")
        ?.toLowerCase()
        .includes("application/json")
    ) {
      return Response.json(
        { error: "Expected JSON request." },
        { status: 415 }
      );
    }

    if (
      Number(request.headers.get("content-length")) >
      20000
    ) {
      return Response.json(
        { error: "Request is too large." },
        { status: 413 }
      );
    }

    const rawBody = await request.text();

    if (rawBody.length > 20000) {
      return Response.json(
        { error: "Request is too large." },
        { status: 413 }
      );
    }

    let body: unknown;

    try {
      body = JSON.parse(rawBody);
    } catch {
      return Response.json(
        { error: "Invalid JSON." },
        { status: 400 }
      );
    }

    const validation = requestSchema.safeParse(body);

    if (!validation.success) {
      return Response.json(
        { error: "Please check your order details." },
        { status: 400 }
      );
    }

    const order = validation.data;

    const today = new Date().toISOString().slice(0, 10);

    if (order.preferredDate < today) {
      return Response.json(
        { error: "Please choose a future date." },
        { status: 400 }
      );
    }

    const ids = order.items.map((item) => item.id);

    if (new Set(ids).size !== ids.length) {
      return Response.json(
        { error: "Duplicate products are not allowed." },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdmin();

    // Retrieve authoritative product information.
    const { data: products, error: productError } =
      await admin
        .from("products")
        .select(
          "id, name, price, category_id, is_published, is_available"
        )
        .in("id", ids);

    if (productError) {
      throw productError;
    }

    if (!products || products.length !== ids.length) {
      return Response.json(
        { error: "Some products no longer exist." },
        { status: 400 }
      );
    }

    if (
      products.some(
        (product) =>
          !product.is_published || !product.is_available
      )
    ) {
      return Response.json(
        {
          error:
            "Some products are currently unavailable. Please review your basket.",
        },
        { status: 409 }
      );
    }

    // Also verify category availability.
    const categoryIds = [
      ...new Set(
        products.map((product) => product.category_id)
      ),
    ];

    const { data: categories, error: categoryError } =
      await admin
        .from("categories")
        .select("id, is_active")
        .in("id", categoryIds);

    if (categoryError) {
      throw categoryError;
    }

    if (
      !categories ||
      categories.length !== categoryIds.length ||
      categories.some((category) => !category.is_active)
    ) {
      return Response.json(
        {
          error:
            "Some selected products are no longer available.",
        },
        { status: 409 }
      );
    }

    // Create a snapshot using database values, not
    // names or prices supplied by the browser.
    const orderItems = order.items.map((item) => {
      const product = products.find(
        (record) => record.id === item.id
      )!;

      const unitPrice =
        product.price === null
          ? null
          : Number(product.price);

      return {
        product_id: product.id,
        product_name: product.name,
        quantity: item.quantity,
        unit_price: unitPrice,
        line_total:
          unitPrice === null
            ? null
            : Math.round(
                unitPrice * item.quantity * 100
              ) / 100,
      };
    });

    const hasUnpricedItems = orderItems.some(
      (item) => item.unit_price === null
    );

    const knownSubtotal =
      Math.round(
        orderItems.reduce(
          (total, item) =>
            total + (item.line_total ?? 0),
          0
        ) * 100
      ) / 100;

    const { data: savedOrder, error: insertError } =
      await admin
        .from("order_requests")
        .insert({
          customer_name: order.customerName,
          customer_email: order.customerEmail,
          customer_phone: order.customerPhone,

          fulfilment_type: order.fulfilmentType,

          delivery_address:
            order.fulfilmentType === "delivery"
              ? order.deliveryAddress
              : null,

          delivery_postcode:
            order.fulfilmentType === "delivery"
              ? order.deliveryPostcode
              : null,

          preferred_date: order.preferredDate,
          customer_notes: order.customerNotes || null,

          items: orderItems,
          known_items_subtotal: knownSubtotal,
          has_unpriced_items: hasUnpricedItems,
          status: "pending_review",
        })
        .select("id")
        .single();

    if (insertError) {
      throw insertError;
    }

    return Response.json(
      {
        success: true,
        requestId: savedOrder.id,
        message:
          "Your request has been received and is awaiting review.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Order request submission failed:", error);

    return Response.json(
      {
        error:
          "We couldn't submit your request. Please try again later.",
      },
      { status: 500 }
    );
  }
}
