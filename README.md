<div align="center">

# ShopNext

### A Modern E-Commerce Platform

[![Next.js](https://img.shields.io/badge/Next.js-15.1-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Stripe](https://img.shields.io/badge/Stripe-Payments-635BFF?style=for-the-badge&logo=stripe&logoColor=white)](https://stripe.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6.2-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

A full-featured, production-ready e-commerce platform built with Next.js 15 App Router, TypeScript, PostgreSQL, Prisma ORM, Stripe payments, and Tailwind CSS. Designed for performance, scalability, and developer experience.

[Live Demo](#) | [Documentation](#) | [Report Bug](../../issues) | [Request Feature](../../issues)

</div>

---

## Screenshots

> **Coming soon** -- Screenshots and a live demo link will be added once the UI is finalized.

---

## Features

- **Server-Side Rendering & Static Generation** -- Leverages Next.js 15 App Router with React Server Components for optimal performance and SEO.
- **Type-Safe End to End** -- Full TypeScript coverage across the frontend, API layer, and database queries via Prisma.
- **Stripe Checkout Integration** -- Secure, PCI-compliant payment processing with Stripe Checkout Sessions, webhooks, and automatic order fulfillment.
- **Product Catalog** -- Filterable, searchable product listings with categories, image galleries, and variant support.
- **Shopping Cart** -- Persistent cart with optimistic UI updates, powered by React Context and local storage sync.
- **User Authentication** -- NextAuth.js with credentials, Google, and GitHub OAuth providers. Role-based access control for admin routes.
- **Order Management** -- Complete order lifecycle tracking from checkout through fulfillment, with email notifications.
- **Product Reviews** -- Authenticated users can leave ratings and reviews; aggregated scores displayed on product pages.
- **Admin Dashboard** -- Protected admin routes for managing products, orders, users, and site analytics.
- **Responsive Design** -- Mobile-first UI built with Tailwind CSS and accessible component patterns.
- **Docker Support** -- One-command development environment with Docker Compose (PostgreSQL, Redis, app).
- **Redis Caching** -- Session storage and query caching via Redis for reduced database load.

---

## Tech Stack

| Layer          | Technology                              |
| -------------- | --------------------------------------- |
| Framework      | Next.js 15 (App Router)                 |
| Language       | TypeScript 5.7                          |
| Styling        | Tailwind CSS 3.4, clsx, tailwind-merge  |
| Database       | PostgreSQL 16                           |
| ORM            | Prisma 6.2                              |
| Authentication | NextAuth.js 5 (Auth.js)                 |
| Payments       | Stripe (Checkout Sessions + Webhooks)   |
| Caching        | Redis (via ioredis)                     |
| Validation     | Zod                                     |
| State          | React Context + useReducer              |
| Containerization | Docker & Docker Compose               |
| Testing        | Vitest, React Testing Library, Playwright |
| CI/CD          | GitHub Actions                          |

---

## Getting Started

### Prerequisites

- **Node.js** >= 20.x
- **pnpm** >= 9.x (recommended) or npm/yarn
- **Docker** & **Docker Compose** (for local database and Redis)
- **Stripe CLI** (optional, for webhook testing)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/nicolaslumbert/shopnext-ecommerce.git
   cd shopnext-ecommerce
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   Fill in the required values in `.env`. See the [Environment Variables](#environment-variables) section below.

4. **Start the infrastructure**

   ```bash
   docker compose up -d
   ```

   This starts PostgreSQL and Redis containers.

5. **Run database migrations**

   ```bash
   pnpm prisma migrate dev
   ```

6. **Seed the database** (optional)

   ```bash
   pnpm prisma db seed
   ```

7. **Start the development server**

   ```bash
   pnpm dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Stripe Webhook Testing

To test Stripe webhooks locally, install the [Stripe CLI](https://stripe.com/docs/stripe-cli) and run:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

---

## Environment Variables

Create a `.env` file in the project root (see `.env.example` for reference):

| Variable                    | Description                          | Required |
| --------------------------- | ------------------------------------ | -------- |
| `DATABASE_URL`              | PostgreSQL connection string         | Yes      |
| `REDIS_URL`                 | Redis connection string              | Yes      |
| `NEXTAUTH_URL`              | Base URL for NextAuth callbacks      | Yes      |
| `NEXTAUTH_SECRET`           | Secret for JWT signing               | Yes      |
| `STRIPE_SECRET_KEY`         | Stripe secret API key                | Yes      |
| `STRIPE_PUBLISHABLE_KEY`    | Stripe publishable key               | Yes      |
| `STRIPE_WEBHOOK_SECRET`     | Stripe webhook endpoint secret       | Yes      |
| `GOOGLE_CLIENT_ID`          | Google OAuth client ID               | No       |
| `GOOGLE_CLIENT_SECRET`      | Google OAuth client secret           | No       |
| `GITHUB_CLIENT_ID`          | GitHub OAuth client ID               | No       |
| `GITHUB_CLIENT_SECRET`      | GitHub OAuth client secret           | No       |
| `SMTP_HOST`                 | SMTP server for transactional emails | No       |
| `SMTP_PORT`                 | SMTP port                            | No       |
| `SMTP_USER`                 | SMTP username                        | No       |
| `SMTP_PASSWORD`             | SMTP password                        | No       |
| `FROM_EMAIL`                | Sender address for emails            | No       |

---

## Architecture

```
shopnext-ecommerce/
├── prisma/
│   ├── schema.prisma          # Database schema & relations
│   ├── migrations/            # Auto-generated migration files
│   └── seed.ts                # Database seeding script
├── public/
│   └── images/                # Static assets
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout with providers
│   │   ├── page.tsx           # Homepage
│   │   ├── products/
│   │   │   ├── page.tsx       # Product listing (SSR + filtering)
│   │   │   └── [id]/
│   │   │       └── page.tsx   # Product detail page
│   │   ├── cart/
│   │   │   └── page.tsx       # Full cart view
│   │   ├── checkout/
│   │   │   └── page.tsx       # Checkout flow
│   │   ├── orders/
│   │   │   └── page.tsx       # User order history
│   │   ├── admin/
│   │   │   └── ...            # Admin dashboard routes
│   │   └── api/
│   │       ├── checkout/
│   │       │   └── route.ts   # Stripe Checkout Session creation
│   │       ├── products/
│   │       │   └── route.ts   # Product CRUD endpoints
│   │       └── webhooks/
│   │           └── stripe/
│   │               └── route.ts  # Stripe webhook handler
│   ├── components/
│   │   ├── Header.tsx         # Site navigation & search
│   │   ├── ProductCard.tsx    # Reusable product card
│   │   ├── CartDrawer.tsx     # Slide-out cart panel
│   │   └── ...
│   ├── lib/
│   │   ├── prisma.ts          # Prisma client singleton
│   │   ├── stripe.ts          # Stripe SDK configuration
│   │   ├── redis.ts           # Redis client
│   │   └── utils.ts           # Shared utilities
│   ├── hooks/                 # Custom React hooks
│   ├── context/               # React Context providers
│   └── types/                 # Shared TypeScript types
├── docker-compose.yml         # Dev infrastructure
├── tailwind.config.ts         # Tailwind configuration
├── tsconfig.json              # TypeScript configuration
├── next.config.js             # Next.js configuration
└── package.json
```

---

## Scripts

| Command                  | Description                                  |
| ------------------------ | -------------------------------------------- |
| `pnpm dev`               | Start development server with Turbopack      |
| `pnpm build`             | Create optimized production build             |
| `pnpm start`             | Start production server                       |
| `pnpm lint`              | Run ESLint                                    |
| `pnpm test`              | Run unit tests with Vitest                    |
| `pnpm test:e2e`          | Run end-to-end tests with Playwright          |
| `pnpm prisma:studio`     | Open Prisma Studio GUI                        |
| `pnpm prisma:migrate`    | Run pending database migrations               |
| `pnpm prisma:generate`   | Regenerate Prisma Client                      |
| `pnpm prisma:seed`       | Seed the database with sample data            |
| `pnpm docker:up`         | Start Docker containers                       |
| `pnpm docker:down`       | Stop Docker containers                        |

---

## Contributing

Contributions are welcome. Please open an issue first to discuss the change you would like to make.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

Distributed under the MIT License. See `LICENSE` for more information.

---

## Author

**Nicolas Lumbert** -- [GitHub](https://github.com/nicolaslumbert)

---

<div align="center">
  <sub>Built with care using Next.js, TypeScript, and a lot of coffee.</sub>
</div>
