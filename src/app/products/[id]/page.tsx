import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Star, ShoppingCart, Heart, ChevronRight, Minus, Plus } from "lucide-react";

import prisma from "@/lib/prisma";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

async function getProduct(id: string) {
  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
      isActive: true,
    },
    include: {
      images: {
        orderBy: { position: "asc" },
      },
      category: {
        select: { id: true, name: true, slug: true },
      },
      reviews: {
        include: {
          user: {
            select: { id: true, name: true, image: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
      _count: {
        select: { reviews: true },
      },
    },
  });

  return product;
}

async function getRelatedProducts(categoryId: string, excludeId: string) {
  return prisma.product.findMany({
    where: {
      categoryId,
      id: { not: excludeId },
      isActive: true,
    },
    include: {
      images: {
        orderBy: { position: "asc" },
        take: 1,
      },
    },
    take: 4,
  });
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return { title: "Product Not Found" };
  }

  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: {
      title: product.name,
      description: product.description.slice(0, 160),
      images: product.images[0]
        ? [{ url: product.images[0].url, alt: product.images[0].alt }]
        : [],
    },
  };
}

function RatingStars({ rating, size = "sm" }: { rating: number; size?: "sm" | "lg" }) {
  const sizeClass = size === "lg" ? "h-5 w-5" : "h-4 w-4";

  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`${sizeClass} ${
            i < Math.round(rating)
              ? "fill-yellow-400 text-yellow-400"
              : "fill-muted text-muted"
          }`}
        />
      ))}
    </div>
  );
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedProducts(
    product.categoryId,
    product.id,
  );

  const avgRating =
    product.reviews.length > 0
      ? product.reviews.reduce((sum, r) => sum + r.rating, 0) /
        product.reviews.length
      : 0;

  const discount = product.compareAt
    ? Math.round(
        ((Number(product.compareAt) - Number(product.price)) /
          Number(product.compareAt)) *
          100,
      )
    : 0;

  return (
    <div className="container py-8">
      {/* Breadcrumbs */}
      <nav className="mb-8 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="transition-colors hover:text-foreground">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href="/products"
          className="transition-colors hover:text-foreground"
        >
          Products
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/products?category=${product.category.slug}`}
          className="transition-colors hover:text-foreground"
        >
          {product.category.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-foreground">{product.name}</span>
      </nav>

      {/* Product Details */}
      <div className="grid gap-10 lg:grid-cols-2">
        {/* Image Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-square overflow-hidden rounded-xl border bg-muted">
            {product.images[0] ? (
              <Image
                src={product.images[0].url}
                alt={product.images[0].alt || product.name}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
              />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                No image available
              </div>
            )}
            {discount > 0 && (
              <span className="absolute left-4 top-4 rounded-full bg-red-500 px-3 py-1 text-xs font-semibold text-white">
                -{discount}%
              </span>
            )}
          </div>

          {/* Thumbnail strip */}
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((image, index) => (
                <button
                  key={image.id}
                  className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                    index === 0
                      ? "border-primary"
                      : "border-transparent hover:border-muted-foreground/30"
                  }`}
                >
                  <Image
                    src={image.url}
                    alt={image.alt || `${product.name} ${index + 1}`}
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col">
          <div className="mb-2 text-sm font-medium uppercase tracking-wider text-primary">
            {product.category.name}
          </div>

          <h1 className="font-heading text-3xl font-bold tracking-tight lg:text-4xl">
            {product.name}
          </h1>

          {/* Rating */}
          <div className="mt-3 flex items-center gap-3">
            <RatingStars rating={avgRating} size="lg" />
            <span className="text-sm text-muted-foreground">
              {avgRating.toFixed(1)} ({product._count.reviews}{" "}
              {product._count.reviews === 1 ? "review" : "reviews"})
            </span>
          </div>

          {/* Price */}
          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-bold">
              ${Number(product.price).toFixed(2)}
            </span>
            {product.compareAt && (
              <span className="text-lg text-muted-foreground line-through">
                ${Number(product.compareAt).toFixed(2)}
              </span>
            )}
            {discount > 0 && (
              <span className="rounded-md bg-red-100 px-2 py-0.5 text-sm font-semibold text-red-700">
                Save {discount}%
              </span>
            )}
          </div>

          {/* Stock Status */}
          <div className="mt-4">
            {product.stock > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-green-600">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                In stock ({product.stock} available)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-sm text-red-600">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                Out of stock
              </span>
            )}
          </div>

          {/* Description */}
          <div className="mt-6 border-t pt-6">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Description
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          </div>

          {/* SKU */}
          {product.sku && (
            <p className="mt-4 text-xs text-muted-foreground">
              SKU: {product.sku}
            </p>
          )}

          {/* Add to Cart */}
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            {/* Quantity selector */}
            <div className="flex h-12 items-center rounded-md border">
              <button
                className="flex h-full w-12 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                disabled={product.stock === 0}
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="flex h-full w-12 items-center justify-center border-x text-sm font-medium">
                1
              </span>
              <button
                className="flex h-full w-12 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                disabled={product.stock === 0}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
              disabled={product.stock === 0}
            >
              <ShoppingCart className="h-4 w-4" />
              {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
            </button>

            <button className="inline-flex h-12 w-12 items-center justify-center rounded-md border shadow-sm transition-colors hover:bg-accent">
              <Heart className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-16 border-t pt-12">
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          Customer Reviews
        </h2>

        {product.reviews.length === 0 ? (
          <div className="mt-8 rounded-lg border border-dashed py-12 text-center">
            <p className="text-muted-foreground">
              No reviews yet. Be the first to review this product.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-8">
            {product.reviews.map((review) => (
              <div
                key={review.id}
                className="flex gap-4 border-b pb-8 last:border-0"
              >
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted">
                  {review.user.image ? (
                    <Image
                      src={review.user.image}
                      alt={review.user.name ?? "User"}
                      width={40}
                      height={40}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm font-medium text-muted-foreground">
                      {(review.user.name ?? "U").charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">
                      {review.user.name ?? "Anonymous"}
                    </span>
                    {review.isVerified && (
                      <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-green-700">
                        Verified
                      </span>
                    )}
                  </div>
                  <RatingStars rating={review.rating} />
                  {review.title && (
                    <p className="mt-2 font-medium">{review.title}</p>
                  )}
                  {review.body && (
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {review.body}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    {new Intl.DateTimeFormat("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    }).format(review.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t pt-12">
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            You May Also Like
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
            {relatedProducts.map((rp) => (
              <Link
                key={rp.id}
                href={`/products/${rp.slug}`}
                className="group overflow-hidden rounded-lg border bg-card shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-square overflow-hidden bg-muted">
                  {rp.images[0] ? (
                    <Image
                      src={rp.images[0].url}
                      alt={rp.images[0].alt || rp.name}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      No image
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="truncate font-medium group-hover:text-primary">
                    {rp.name}
                  </h3>
                  <p className="mt-1 font-semibold">
                    ${Number(rp.price).toFixed(2)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
