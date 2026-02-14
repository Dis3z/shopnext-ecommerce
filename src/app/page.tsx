import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Truck, Shield, RefreshCw } from "lucide-react";

import { ProductCard } from "@/components/ProductCard";
import prisma from "@/lib/prisma";

async function getFeaturedProducts() {
  return prisma.product.findMany({
    where: {
      isActive: true,
      isFeatured: true,
    },
    include: {
      images: {
        orderBy: { position: "asc" },
        take: 1,
      },
      reviews: {
        select: { rating: true },
      },
      category: {
        select: { name: true, slug: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 8,
  });
}

async function getCategories() {
  return prisma.category.findMany({
    where: { parentId: null },
    include: {
      _count: { select: { products: true } },
    },
    orderBy: { name: "asc" },
    take: 6,
  });
}

export default async function HomePage() {
  const [featuredProducts, categories] = await Promise.all([
    getFeaturedProducts(),
    getCategories(),
  ]);

  return (
    <>
      {/* ----------------------------------------------------------------- */}
      {/* Hero Section                                                       */}
      {/* ----------------------------------------------------------------- */}
      <section className="relative overflow-hidden bg-gradient-to-b from-background to-muted/30">
        <div className="container relative z-10 flex flex-col items-center gap-8 pb-20 pt-24 text-center md:pb-32 md:pt-36">
          <div className="inline-flex items-center rounded-full border bg-background px-4 py-1.5 text-sm font-medium shadow-sm">
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-green-500" />
            New arrivals just dropped
          </div>

          <h1 className="font-heading max-w-4xl text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
            Discover Products{" "}
            <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              You&apos;ll Love
            </span>
          </h1>

          <p className="max-w-2xl text-lg text-muted-foreground md:text-xl">
            Curated collections of premium products with fast shipping, secure
            checkout, and hassle-free returns. Your satisfaction is our
            priority.
          </p>

          <div className="flex flex-col gap-4 sm:flex-row">
            <Link
              href="/products"
              className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Shop Now
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <Link
              href="/categories"
              className="inline-flex h-12 items-center justify-center rounded-md border border-input bg-background px-8 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Browse Categories
            </Link>
          </div>
        </div>

        {/* Decorative gradient orbs */}
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
      </section>

      {/* ----------------------------------------------------------------- */}
      {/* Trust Badges                                                       */}
      {/* ----------------------------------------------------------------- */}
      <section className="border-y bg-background">
        <div className="container grid grid-cols-1 gap-8 py-10 sm:grid-cols-3">
          <div className="flex items-center justify-center gap-3">
            <Truck className="h-8 w-8 text-primary" />
            <div>
              <p className="font-medium">Free Shipping</p>
              <p className="text-sm text-muted-foreground">
                On orders over $50
              </p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3">
            <Shield className="h-8 w-8 text-primary" />
            <div>
              <p className="font-medium">Secure Payments</p>
              <p className="text-sm text-muted-foreground">
                256-bit SSL encryption
              </p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3">
            <RefreshCw className="h-8 w-8 text-primary" />
            <div>
              <p className="font-medium">Easy Returns</p>
              <p className="text-sm text-muted-foreground">
                30-day return policy
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------- */}
      {/* Featured Products                                                  */}
      {/* ----------------------------------------------------------------- */}
      <section className="container py-16 md:py-24">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <h2 className="font-heading text-3xl font-bold tracking-tight">
              Featured Products
            </h2>
            <p className="mt-2 text-muted-foreground">
              Hand-picked selections our customers love
            </p>
          </div>
          <Link
            href="/products?featured=true"
            className="hidden items-center text-sm font-medium text-primary hover:underline sm:inline-flex"
          >
            View all
            <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => {
            const avgRating =
              product.reviews.length > 0
                ? product.reviews.reduce((sum, r) => sum + r.rating, 0) /
                  product.reviews.length
                : 0;

            return (
              <ProductCard
                key={product.id}
                id={product.id}
                name={product.name}
                slug={product.slug}
                price={Number(product.price)}
                compareAtPrice={
                  product.compareAt ? Number(product.compareAt) : undefined
                }
                imageUrl={product.images[0]?.url ?? "/images/placeholder.png"}
                imageAlt={product.images[0]?.alt ?? product.name}
                category={product.category.name}
                rating={avgRating}
                reviewCount={product.reviews.length}
              />
            );
          })}
        </div>

        <div className="mt-8 text-center sm:hidden">
          <Link
            href="/products?featured=true"
            className="inline-flex items-center text-sm font-medium text-primary hover:underline"
          >
            View all featured products
            <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ----------------------------------------------------------------- */}
      {/* Categories Grid                                                    */}
      {/* ----------------------------------------------------------------- */}
      <section className="bg-muted/30 py-16 md:py-24">
        <div className="container">
          <div className="mb-10 text-center">
            <h2 className="font-heading text-3xl font-bold tracking-tight">
              Shop by Category
            </h2>
            <p className="mt-2 text-muted-foreground">
              Find exactly what you&apos;re looking for
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/products?category=${category.slug}`}
                className="group relative overflow-hidden rounded-lg border bg-card shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  {category.image ? (
                    <Image
                      src={category.image}
                      alt={category.name}
                      width={400}
                      height={300}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-muted">
                      <span className="text-4xl text-muted-foreground/30">
                        {category.name.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-medium">{category.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {category._count.products}{" "}
                    {category._count.products === 1 ? "product" : "products"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------- */}
      {/* Newsletter CTA                                                     */}
      {/* ----------------------------------------------------------------- */}
      <section className="container py-16 md:py-24">
        <div className="rounded-2xl bg-primary px-6 py-16 text-center text-primary-foreground sm:px-16">
          <h2 className="font-heading text-3xl font-bold tracking-tight">
            Stay in the Loop
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-primary-foreground/80">
            Subscribe to our newsletter for exclusive deals, new arrivals, and
            insider-only discounts delivered straight to your inbox.
          </p>
          <form className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row">
            <input
              type="email"
              placeholder="Enter your email"
              className="h-12 flex-1 rounded-md border-0 bg-primary-foreground/10 px-4 text-primary-foreground placeholder:text-primary-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary-foreground/30"
              required
            />
            <button
              type="submit"
              className="h-12 rounded-md bg-primary-foreground px-8 font-medium text-primary transition-opacity hover:opacity-90"
            >
              Subscribe
            </button>
          </form>
          <p className="mt-3 text-xs text-primary-foreground/60">
            No spam, unsubscribe at any time.
          </p>
        </div>
      </section>
    </>
  );
}
