# Dokaan POS — Frontend App

**Live Demo:** [https://pos-system-nine-blond.vercel.app/](https://pos-system-nine-blond.vercel.app/)

Retail POS, FIFO inventory costing, supplier/customer due management, expenses, cashbook, reporting, and real-time notifications — built as a **frontend-only** React SPA backed by an axios-compatible `localStorage` mock API router ([localRouter.js](src/mocks/localRouter.js)) ready to swap for a real backend.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173

### Demo logins

| Role    | Email                  | Password     | Access |
|---------|------------------------|--------------|--------|
| Admin   | `admin@dokaan.local`   | `admin123`   | Full access (all pages + POS live profit + settings) |
| Cashier | `cashier@dokaan.local` | `cashier123` | POS Counter, own Sales History, and Notifications |

## Key features implemented

- **Dashboard (`/dashboard`):** Monthly & daily sales/profit/expenses/purchases KPIs, customer & supplier dues, cash on hand, selectable trend charts (`7d`, `15d`, `30d`, `3m`, `6m`, `12m`), payment mix donut chart, Target vs Sales bar chart (Daily/Weekly targets), Sales/Profit/Expenses comparison chart, low-stock alerts, due customers, and recent invoices (with mobile card view).
- **POS Counter (`/pos`):** Search + barcode scanner support (with quick-add modal for unknown barcodes), category & subcategory chips, responsive product grid (2/3/4 columns across breakpoints), live stock deduction, newest-first cart items, admin-only live profit preview, bill discount & VAT toggle, quick-pay + split payment with automatic remaining amount calculation, thermal receipt modal, and slide-over side cart drawer on mobile/tablet.
- **Inventory & FIFO Batches (`/inventory`):** Product creation with initial purchase payment (`Paid`, `Partial`, `Due`), **Restock** modal with supplier selection, purchase payment split, **Selling Price** update option (`Apply to existing stock` vs per-batch MRP), automatic **FIFO batch costing (`stockBatches`)**, read-only stock on product edit to protect audit trails, stock status filters, pagination, and full CSV export.
- **Customers (`/customers`, `/customers/:id`):** Unique `CS-1001` IDs, search by ID/name/mobile, pagination, due settlement (`Receive Money`) with live remaining-due preview, purchase history, and payment history.
- **Suppliers (`/suppliers`, `/suppliers/:id`):** Unique `SUP-1001` IDs, search by ID/name/mobile, pagination, aggregated `Total Purchased` / `Total Paid` / `Total Due`, `Pay Due` modal, and purchase/payment histories.
- **Sales History (`/sales`):** Invoice/customer search, `Asia/Dhaka` date-range filtering, pagination, and 3 row actions: **View** (receipt modal + print), **Download** (printable `.html` invoice), and **Return** (partial/full return with optional restock, proportional discount/VAT calculation, and customer due reduction before cash refund).
- **Expenses & Cashbook (`/accounting`, `/expenses`):** Operational expense CRUD, category/method/date-range filters, pagination, CSV export, and unified Cashbook ledger (`sale`, `due_collection`, `expense`, `purchase`, `supplier_payment`, `return`) with In/Out/Net Balance cards.
- **Reports (`/reports`):** 7 report types (`Daily sales`, `Monthly sales`, `Profit & loss` excluding VAT from profit, `Stock report` using FIFO batch valuation, `Due report`, `Top products`, `By cashier`), date-range filter, and CSV export.
- **Notifications (`/notifications` + Header Bell):** Real-time unread counter, header dropdown preview, full `/notifications` page with filters (`All`, `Unread`, `Stock Alerts`, `New Sales`), and automatic triggers on new sales and low/out-of-stock products.
- **Settings (`/settings`):** Shop profile (synced dynamically to Sidebar & invoices), VAT %, daily/weekly targets, interactive Category & Subcategory manager, and Users & Roles management.

## How mock data works

- Seeded retail/grocery data is created in [seed.js](src/mocks/data/seed.js) and persisted under `localStorage` key `dokaan-pos-db-v2` (managed with schema migrations in [db.js](src/mocks/db.js), currently `seedVersion: 7`).
- Feature `src/api/*.js` modules call `import api from '@/lib/axios'`, which routes requests through [localRouter.js](src/mocks/localRouter.js) and returns axios-compatible `{ data, status }` responses.
- To reset demo data: clear site `localStorage` (or remove `dokaan-pos-db-v2`) and reload.

## Stack

- **Core:** Vite 6 · React 19 · React Router v7
- **Styling & Icons:** Tailwind CSS v4 · `lucide-react`
- **State & Data:** TanStack React Query v5 · Zustand (`authStore`, `cartStore`, `useUiStore`) · TanStack React Table v8
- **Forms & Validation:** `react-hook-form` · `zod`
- **Charts & Feedback:** `recharts` · `react-toastify` · `date-fns`

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format `src/**` with Prettier |

## Folder map

```
src/
  api/         API client wrappers per domain (auth, pos, products, sales, customers, reports)
  app/         Router, route guards (ProtectedRoute, PublicOnlyRoute, RoleGuard), error boundary
  components/  Reusable UI primitives, DataTable, Pagination, NotificationBell, POS & product components
  config/      Env, permissions, navigation items, UI strings
  hooks/       TanStack Query hooks and shared UI/debounce hooks
  layouts/     AppLayout, Sidebar, Topbar
  lib/         Axios-compatible client, FIFO allocator, invoice HTML downloader, queryClient, Dhaka date/money utils
  mocks/       LocalStorage persistence/migrations (db.js), seed data, and local API router
  pages/       Route pages (auth, dashboard, pos, inventory, customers, suppliers, sales, accounting, reports, notifications, settings)
  store/       Zustand stores (authStore, cartStore)
  styles/      Tailwind CSS theme and utility styles
```

## Notes

- Money is stored as integer **paisa** (`৳1 = 100 paisa`). Format with `formatTaka()` and convert user input with `toPaisa()` / `fromPaisa()`.
- All dates, filters, and report groupings use the `Asia/Dhaka` timezone (`todayDhaka()`, `formatDhaka()`).
- Revenue & profit calculations exclude VAT (`Profit = (Subtotal - Discount) - FIFO COGS`).
