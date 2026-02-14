import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { stripe } from "@/lib/stripe";
import prisma from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------

const lineItemSchema = z.object({
  productId: z.string().cuid(),
  quantity: z.number().int().min(1).max(99),
});

const checkoutSchema = z.object({
  items: z.array(lineItemSchema).min(1, "Cart must contain at least one item"),
});

// ---------------------------------------------------------------------------
// POST /api/checkout -- Create a Stripe Checkout Session
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = checkoutSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Invalid request body",
          details: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { items } = validation.data;
    const productIds = items.map((item) => item.productId);

    // Fetch products from database
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        isActive: true,
      },
      include: {
        images: {
          orderBy: { position: "asc" },
          take: 1,
        },
      },
    });

    // Verify all products exist and are active
    if (products.length !== productIds.length) {
      const foundIds = new Set(products.map((p) => p.id));
      const missingIds = productIds.filter((id) => !foundIds.has(id));
      return NextResponse.json(
        {
          error: "Some products are unavailable",
          missingProducts: missingIds,
        },
        { status: 400 },
      );
    }

    // Verify stock availability
    const outOfStock: string[] = [];
    for (const item of items) {
      const product = products.find((p) => p.id === item.productId);
      if (product && product.stock < item.quantity) {
        outOfStock.push(product.name);
      }
    }

    if (outOfStock.length > 0) {
      return NextResponse.json(
        {
          error: "Insufficient stock",
          products: outOfStock,
        },
        { status: 409 },
      );
    }

    // Build Stripe line items
    const lineItems = items.map((item) => {
      const product = products.find((p) => p.id === item.productId)!;
      const imageUrl = product.images[0]?.url;

      return {
        price_data: {
          currency: "usd",
          product_data: {
            name: product.name,
            description: product.description.slice(0, 500),
            ...(imageUrl && { images: [imageUrl] }),
            metadata: {
              productId: product.id,
            },
          },
          unit_amount: Math.round(Number(product.price) * 100),
        },
        quantity: item.quantity,
      };
    });

    // Create Stripe Checkout Session
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: lineItems,
      shipping_address_collection: {
        allowed_countries: ["US", "CA", "GB", "AU", "DE", "FR"],
      },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            fixed_amount: { amount: 0, currency: "usd" },
            display_name: "Free shipping",
            delivery_estimate: {
              minimum: { unit: "business_day", value: 5 },
              maximum: { unit: "business_day", value: 7 },
            },
          },
        },
        {
          shipping_rate_data: {
            type: "fixed_amount",
            fixed_amount: { amount: 999, currency: "usd" },
            display_name: "Express shipping",
            delivery_estimate: {
              minimum: { unit: "business_day", value: 1 },
              maximum: { unit: "business_day", value: 3 },
            },
          },
        },
      ],
      success_url: `${appUrl}/orders/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/cart`,
      metadata: {
        items: JSON.stringify(
          items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        ),
      },
    });

    return NextResponse.json(
      { sessionId: session.id, url: session.url },
      { status: 201 },
    );
  } catch (error) {
    console.error("[CHECKOUT_POST]", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.flatten() },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
