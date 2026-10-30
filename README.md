# LocalShop AI

LocalShop AI is a production-oriented, multi-tenant agentic-commerce platform
for small retailers. Customers describe what they need in natural language;
the backend extracts structured intent, ranks only real in-stock products, and
creates a Razorpay **test** checkout only after explicit confirmation.

The same application includes three core user experiences:

- Public landing page: `/`
- Merchant login/signup + workspace: `/merchant`
- Customer login/signup portal: `/customer`
- Customer storefront: `/store/nova-clothing`

The application runs as a Node.js/Vinext service with Neon Postgres. It is
designed for a managed HTTPS deployment, and the payment integration is
test-mode-first.

## What it solves

Small retailers lose sales because customers describe a problem or budget—not
an exact product name. LocalShop AI shortens the journey from “I need wireless
headphones under ₹2,000 for online classes” to an explainable recommendation
and confirmation-gated checkout. Retailers control catalogue truth, stock,
orders and audit history.

## Working capabilities

- Multiple isolated merchant tenants and customer storefront slugs.
- Merchant owner role with isolated, store-scoped access.
- Customer account login/signup and order visibility.
- Durable Postgres tables (Neon) for tenants, identities, memberships, products,
  sessions, orders and audit events.
- Gemini structured intent extraction with a deterministic offline fallback.
- Server-side product ranking; the AI never controls price, stock or payment.
- Confirmation-gated Razorpay test Payment Links and verified webhooks.
- Catalogue search and stock filters, direct product editing, and inventory controls.
- Product archive/restore lifecycle and persisted merchant storefront profile.
- Order search/status filters with fulfilment transition controls.
- Merchant insights for inventory risk, checkout activity, AI sessions and unmatched
  category demand from real shopping sessions, including checkout conversion.
- Catalogue, inventory, orders, insights, audit and integration dashboards.
- Security headers, server-side authorization and tenant-scoped queries.
- Local safe mode: no paid credentials are required to demonstrate the flow.
- Platform administrator console at `/admin` for merchant onboarding, suspension
  and platform metrics.
- Health endpoint at `/api/health`, plus starter privacy and terms surfaces at
  `/privacy` and `/terms` for production policy customization.

## Architecture

```mermaid
flowchart LR
  C[Customer storefront] --> API[Worker API routes]
  M[Merchant workspace] --> API
  API --> AUTH[Identity + RBAC + tenant resolver]
  API --> AI[Gemini or deterministic intent]
  AUTH --> DB[(Neon Postgres)]
  AI --> RANK[Trusted catalogue ranking]
  RANK --> DB
  API --> RP[Razorpay test Payment Links]
  RP --> WH[Signed webhook]
  WH --> DB
```

Every merchant-owned row carries a `merchant_id`, and backend queries include
that tenant identifier. Browser-provided prices and merchant IDs are never
trusted for protected operations.

## Technology stack

| Layer | Technology |
|---|---|
| UI | React 19, TypeScript, responsive CSS |
| App framework | Vinext/Next-compatible App Router, Vite |
| Runtime | Node.js / Vite (vinext) |
| Database | Neon Postgres, Prisma ORM |
| AI | Gemini structured output + deterministic fallback |
| Payments | Razorpay Payment Links in test mode + HMAC webhooks |
| Identity | Merchant/customer sessions; optional verified hosted identity headers |

## Quick start on Windows PowerShell

Requirements: Node.js 22.13+ and npm, plus a Neon Postgres database.

```powershell
cd D:\Projects\LocalShop-AI
npm install
Copy-Item .env.example .env
# Edit .env and set DATABASE_URL to your Neon connection string
npm run db:migrate
npm run dev:portable
```

Vercel deployments run `prisma migrate deploy` before the production build.
The deployment must provide `DATABASE_URL` (and `DIRECT_DATABASE_URL` when
required by the database provider) to the build environment.

Open the URL printed by Vite (normally `http://localhost:3000`).

macOS/Linux equivalents:

```bash
npm install
cp .env.example .env
# Edit .env and set DATABASE_URL to your Neon connection string
npm run db:migrate
npm run dev:portable
```

Create a merchant owner account from `/merchant`. Customers use `/customer` or the storefront's
password or OTP flow. `DEV_*` values are local-only compatibility settings;
never enable `DEV_AUTOLOGIN` in production.

## Optional integrations

The app works without external keys. Add these only in a private `.env` file:

```env
DATABASE_URL=postgresql://...
DIRECT_DATABASE_URL=postgresql://...
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.7-flash
RAZORPAY_KEY_ID=rzp_test_xxx
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
PLATFORM_ADMIN_EMAILS=verified-admin@example.com
CUSTOMER_SESSION_SECRET=long-random-value
MERCHANT_SESSION_SECRET=another-long-random-value
```

Never commit `.env` or live-mode payment credentials.

## Deployment

For a complete runbook, see [INSTALLATION.md](./INSTALLATION.md). The short
version is: configure Neon and production secrets, run `npm ci`, apply
`npm run db:migrate`, build with `npm run build:portable`, and start with
`npm run start`. Configure the Razorpay webhook at
`https://YOUR_DOMAIN/api/webhooks/razorpay` only when the public HTTPS domain is
available.

Required production settings are `DATABASE_URL`,
`CUSTOMER_SESSION_SECRET`, `MERCHANT_SESSION_SECRET`, and
`PLATFORM_ADMIN_EMAILS`. Add `DIRECT_DATABASE_URL` for a separate migration
connection, and add Resend, Gemini, or Razorpay settings for those integrations.

## Verification commands

```bash
npm run typecheck
npm run build:portable
npm run check
```

## Documentation

- [PROJECT_GUIDE.md](./PROJECT_GUIDE.md) — architecture, roles, database,
  workflows, security and go-live checklist.
- [INSTALLATION.md](./INSTALLATION.md) — Windows/macOS/Linux setup,
  credentials, verification and deployment.
- [SUBMISSION.md](./SUBMISSION.md) — objectives, technical challenges and
  five-minute buildathon pitch script.

## Production boundary

This repository is a deployable production-oriented reference implementation,
not a claim of regulatory certification. Before accepting real customers or
money, connect managed public authentication and transactional email, provision
per-merchant payment onboarding, add edge rate limiting/WAF policies, complete
privacy and retention work, run security/load tests, and obtain Razorpay live
approval. The included payment path is intentionally test-mode-first.
