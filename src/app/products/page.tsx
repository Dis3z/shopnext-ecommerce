import { Suspense } from "react";
import type { Metadata } from "next";

import { ProductCard } from "@/components/ProductCard";
import prisma from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Browse our full catalog of premium products. Filter by category, price, and more.",
};

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    sort?: string;
    q?: string;
    page?: string;
    featured?: string;
    minPrice?: string;
    maxPrice?: string;
  }>;
}

const PRODUCTS_PER_PAGE = 12;

const SORT_OPTIONS: Record<string, { label: string; orderBy: object }> = {
  newest: { label: "Newest", orderBy: { createdAt: "desc" } },
  "price-asc": { label: "Price: Low to High", orderBy: { price: "asc" } },
  "price-desc": { label: "Price: High to Low", orderBy: { price: "desc" } },
  name: { label: "Name: A-Z", orderBy: { name: "asc" } },
};

async function getProducts(params: {
  category?: string;
  sort?: string;
  q?: string;
  page?: string;
  featured?: string;
  minPrice?: string;
  maxPrice?: string;
}) {
  const page = Math.max(1, parseInt(params.page ?? "1", 10));
  const sortKey = params.sort ?? "newest";
  const orderBy = SORT_OPTIONS[sortKey]?.orderBy ?? { createdAt: "desc" };

  const where: Record<string, unknown> = {
    isActive: true,
  };

  if (params.category) {
    where.category = { slug: params.category };
  }

  if (params.featured === "true") {
    where.isFeatured = true;
  }

  if (params.q) {
    where.OR = [
      { name: { contains: params.q, mode: "insensitive" } },
      { description: { contains: params.q, mode: "insensitive" } },
    ];
  }

  if (params.minPrice || params.maxPrice) {
    where.price = {};
    if (params.minPrice) {
      (where.price as Record<string, unknown>).gte = parseFloat(params.minPrice);
    }
    if (params.maxPrice) {
      (where.price as Record<string, unknown>).lte = parseFloat(params.maxPrice);
    }
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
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
      orderBy,
      skip: (page - 1) * PRODUCTS_PER_PAGE,
      take: PRODUCTS_PER_PAGE,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    total,
    page,
    totalPages: Math.ceil(total / PRODUCTS_PER_PAGE),
  };
}

async function getCategories() {
  return prisma.category.findMany({
    where: { parentId: null },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const [{ products, total, page, totalPages }, categories] = await Promise.all(
    [getProducts(params), getCategories()],
  );

  const currentSort = params.sort ?? "newest";

  return (
    <div className="container py-10">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {params.q ? `Search results for "${params.q}"` : "All Products"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {total} {total === 1 ? "product" : "products"} found
        </p>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Sidebar Filters */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="sticky top-24 space-y-6">
            {/* Search */}
            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Search
              </h3>
              <form>
                <input
                  type="text"
                  name="q"
                  defaultValue={params.q}
                  placeholder="Search products..."
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </form>
            </div>

            {/* Categories */}
            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Categories
              </h3>
              <ul className="space-y-1.5">
                <li>
                  <a
                    href="/products"
                    className={`block rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-accent ${
                      !params.category
                        ? "bg-accent font-medium text-accent-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    All Categories
                  </a>
                </li>
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <a
                      href={`/products?category=${cat.slug}`}
                      className={`block rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-accent ${
                        params.category === cat.slug
                          ? "bg-accent font-medium text-accent-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {cat.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Price Range */}
            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Price Range
              </h3>
              <form className="flex items-center gap-2">
                <input
                  type="number"
                  name="minPrice"
                  placeholder="Min"
                  defaultValue={params.minPrice}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  min="0"
                  step="0.01"
                />
                <span className="text-muted-foreground">-</span>
                <input
                  type="number"
                  name="maxPrice"
                  placeholder="Max"
                  defaultValue={params.maxPrice}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  min="0"
                  step="0.01"
                />
                <button
                  type="submit"
                  className="h-9 shrink-0 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground"
                >
                  Go
                </button>
              </form>
            </div>
          </div>
        </aside>

        {/* Products Grid */}
        <div className="flex-1">
          {/* Sort Bar */}
          <div className="mb-6 flex items-center justify-between rounded-lg border bg-card p-3">
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <label
                htmlFor="sort"
                className="text-sm font-medium text-muted-foreground"
              >
                Sort by:
              </label>
              <form>
                <select
                  id="sort"
                  name="sort"
                  defaultValue={currentSort}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {Object.entries(SORT_OPTIONS).map(([value, { label }]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </form>
            </div>
          </div>

          {/* Grid */}
          <Suspense
            fallback={
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-[3/4] animate-pulse rounded-lg bg-muted"
                  />
                ))}
              </div>
            }
          >
            {products.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-20">
                <p className="text-lg font-medium">No products found</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try adjusting your search or filter criteria.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => {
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
                        product.compareAt
                          ? Number(product.compareAt)
                          : undefined
                      }
                      imageUrl={
                        product.images[0]?.url ?? "/images/placeholder.png"
                      }
                      imageAlt={product.images[0]?.alt ?? product.name}
                      category={product.category.name}
                      rating={avgRating}
                      reviewCount={product.reviews.length}
                    />
                  );
                })}
              </div>
            )}
          </Suspense>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-2">
              {page > 1 && (
                <a
                  href={`/products?page=${page - 1}${params.category ? `&category=${params.category}` : ""}${params.sort ? `&sort=${params.sort}` : ""}`}
                  className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors hover:bg-accent"
                >
                  Previous
                </a>
              )}

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(
                  (p) =>
                    p === 1 ||
                    p === totalPages ||
                    Math.abs(p - page) <= 2,
                )
                .map((p, idx, arr) => (
                  <span key={p}>
                    {idx > 0 && arr[idx - 1] !== p - 1 && (
                      <span className="px-2 text-muted-foreground">...</span>
                    )}
                    <a
                      href={`/products?page=${p}${params.category ? `&category=${params.category}` : ""}${params.sort ? `&sort=${params.sort}` : ""}`}
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-md text-sm font-medium transition-colors ${
                        p === page
                          ? "bg-primary text-primary-foreground"
                          : "border hover:bg-accent"
                      }`}
                    >
                      {p}
                    </a>
                  </span>
                ))}

              {page < totalPages && (
                <a
                  href={`/products?page=${page + 1}${params.category ? `&category=${params.category}` : ""}${params.sort ? `&sort=${params.sort}` : ""}`}
                  className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors hover:bg-accent"
                >
                  Next
                </a>
              )}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
