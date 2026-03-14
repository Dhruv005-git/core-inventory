# CoreInventory Workspace

## Overview

Full-stack Inventory Management System called CoreInventory. Built on a pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (Tailwind CSS, shadcn/ui)
- **Backend**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Authentication**: JWT (jsonwebtoken + bcryptjs)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Seed Credentials

- **Login ID**: `admin1`
- **Password**: `Admin@123`

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (auth, products, warehouses, locations, stock, receipts, deliveries, transfers, adjustments, moves, dashboard)
│   └── core-inventory/     # React + Vite frontend (all pages + auth)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/
│   └── src/seed.ts         # Database seeder (run: pnpm --filter @workspace/scripts run seed)
```

## Database Schema

- **users** — Auth users (loginId, email, passwordHash, resetOtp)
- **products** — Product catalog (name, sku, category, unitOfMeasure, lowStockThreshold)
- **warehouses** — Warehouses (name, address)
- **locations** — Locations within warehouses (warehouseId, name, type: rack/shelf/dispatch/production)
- **stock** — Stock per product per location (productId, locationId, quantity)
- **receipts** — Incoming stock receipts (supplier, destinationLocation, items, status)
- **deliveries** — Outgoing delivery orders (customer, sourceLocation, items, status)
- **transfers** — Internal transfers between locations (fromLocation, toLocation, items, status)
- **adjustments** — Manual stock adjustments (productId, locationId, previousQty, newQty, difference)
- **stock_moves** — Movement ledger (productId, fromLocation, toLocation, quantity, operationType)

## API Routes

All routes under `/api`:

- `POST /auth/signup` — Register
- `POST /auth/login` — Login (returns JWT)
- `POST /auth/forgot-password` — Simulate OTP reset
- `POST /auth/reset-password` — Reset with OTP
- `GET /auth/me` — Current user
- `GET/POST /products` — Product CRUD
- `GET/PUT/DELETE /products/:id`
- `GET/POST /warehouses` — Warehouse CRUD
- `GET/POST /locations` — Location CRUD
- `GET/POST /receipts` — Incoming stock receipts
- `POST /receipts/:id/validate` — Validates and increases stock
- `GET/POST /deliveries` — Outgoing delivery orders
- `POST /deliveries/:id/validate` — Validates and decreases stock
- `GET/POST /transfers` — Internal transfers
- `POST /transfers/:id/validate` — Validates and moves stock between locations
- `GET/POST /adjustments` — Inventory adjustments
- `GET /stock` — Stock overview (supports filters: productId, locationId, warehouseId, lowStock)
- `GET /moves` — Stock movement history
- `GET /dashboard` — Dashboard metrics

## Frontend Pages

- `/login`, `/signup`, `/forgot-password` — Auth pages
- `/` or `/dashboard` — Dashboard with metrics, filters, recent moves, low stock alerts
- `/products` — Product CRUD with SKU search
- `/receipts`, `/deliveries`, `/transfers`, `/adjustments` — Operations
- `/stock` — Stock overview with filters
- `/moves` — Move history
- `/warehouses`, `/locations` — Settings
