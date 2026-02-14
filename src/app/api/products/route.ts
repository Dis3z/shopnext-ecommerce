import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import prisma from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Validation schemas
// ---------------------------------------------------------------------------

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  category: z.string().optional(),
  search: z.string().optional(),
  sort: z.enum(["newest", "price-asc", "price-desc", "name"]).default("newest"),
  featured: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
});

const createProductSchema = z.object({
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(1)
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase with hyphens"),
  description: z.string().min(1),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().optional(),
  sku: z.string().optional(),
  stock: z.number().int().min(0).default(0),
  categoryId: z.string().cuid(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  weight: z.number().positive().optional(),
  images: z
    .array(
      z.object({
        url: z.string().url(),
        alt: z.string().default(""),
        position: z.number().int().min(0).default(0),
      }),
    )
    .optional()
    .default([]),
});

// ---------------------------------------------------------------------------
// Sort mapping
// ---------------------------------------------------------------------------

const SORT_MAP: Record<string, object> = {
  newest: { createdAt: "desc" },
  "price-asc": { price: "asc" },
  "price-desc": { price: "desc" },
  name: { name: "asc" },
};

// ---------------------------------------------------------------------------
// GET /api/products -- List products with filtering and pagination
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const params = querySchema.parse(Object.fromEntries(searchParams));

    const where: Record<string, unknown> = {
      isActive: true,
    };

    if (params.category) {
      where.category = { slug: params.category };
    }

    if (params.featured) {
      where.isFeatured = true;
    }

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: "insensitive" } },
        { description: { contains: params.search, mode: "insensitive" } },
      ];
    }

    if (params.minPrice !== undefined || params.maxPrice !== undefined) {
      where.price = {
        ...(params.minPrice !== undefined && { gte: params.minPrice }),
        ...(params.maxPrice !== undefined && { lte: params.maxPrice }),
      };
    }

    const orderBy = SORT_MAP[params.sort] ?? { createdAt: "desc" };
    const skip = (params.page - 1) * params.limit;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          images: {
            orderBy: { position: "asc" },
            take: 1,
          },
          category: {
            select: { id: true, name: true, slug: true },
          },
          reviews: {
            select: { rating: true },
          },
        },
        orderBy,
        skip,
        take: params.limit,
      }),
      prisma.product.count({ where }),
    ]);

    // Transform for the API response
    const data = products.map((product) => {
      const avgRating =
        product.reviews.length > 0
          ? product.reviews.reduce((sum, r) => sum + r.rating, 0) /
            product.reviews.length
          : null;

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: Number(product.price),
        compareAtPrice: product.compareAt ? Number(product.compareAt) : null,
        sku: product.sku,
        stock: product.stock,
        isActive: product.isActive,
        isFeatured: product.isFeatured,
        category: product.category,
        image: product.images[0] ?? null,
        rating: avgRating ? Math.round(avgRating * 10) / 10 : null,
        reviewCount: product.reviews.length,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      };
    });

    return NextResponse.json({
      data,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.ceil(total / params.limit),
        hasNext: params.page * params.limit < total,
        hasPrev: params.page > 1,
      },
    });
  } catch (error) {
    console.error("[PRODUCTS_GET]", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid query parameters", details: error.flatten() },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// POST /api/products -- Create a new product (admin only)
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
  try {
    // TODO: Add authentication and admin role check
    // const session = await getServerSession(authOptions);
    // if (!session || session.user.role !== "ADMIN") {
    //   return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    // }

    const body = await request.json();
    const validation = createProductSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { images, ...productData } = validation.data;

    // Check for slug uniqueness
    const existingProduct = await prisma.product.findUnique({
      where: { slug: productData.slug },
    });

    if (existingProduct) {
      return NextResponse.json(
        { error: "A product with this slug already exists" },
        { status: 409 },
      );
    }

    // Verify category exists
    const category = await prisma.category.findUnique({
      where: { id: productData.categoryId },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 },
      );
    }

    // Create product with images in a transaction
    const product = await prisma.$transaction(async (tx) => {
      const newProduct = await tx.product.create({
        data: {
          name: productData.name,
          slug: productData.slug,
          description: productData.description,
          price: productData.price,
          compareAt: productData.compareAtPrice,
          sku: productData.sku,
          stock: productData.stock,
          categoryId: productData.categoryId,
          isActive: productData.isActive,
          isFeatured: productData.isFeatured,
          weight: productData.weight,
        },
      });

      if (images.length > 0) {
        await tx.productImage.createMany({
          data: images.map((img, index) => ({
            productId: newProduct.id,
            url: img.url,
            alt: img.alt,
            position: img.position ?? index,
          })),
        });
      }

      return tx.product.findUnique({
        where: { id: newProduct.id },
        include: {
          images: { orderBy: { position: "asc" } },
          category: { select: { id: true, name: true, slug: true } },
        },
      });
    });

    return NextResponse.json({ data: product }, { status: 201 });
  } catch (error) {
    console.error("[PRODUCTS_POST]", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
