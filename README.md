# Dokaan POS — Frontend Demo

English **frontend-only** retail POS & inventory demo.  
No backend and no MSW — mock data lives in **localStorage** and is served through a local API router that looks like axios.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173

### Demo logins

| Role    | Email                 | Password     |
|---------|-----------------------|--------------|
| Admin   | admin@dokaan.local    | admin123     |
| Manager | manager@dokaan.local  | manager123   |
| Cashier | cashier@dokaan.local  | cashier123   |

## How mock data works

- Seeded grocery data is created once and saved under `localStorage` key `dokaan-pos-db-v1`
- Feature `api/*.js` files still use `import api from '@/lib/axios'` — that client calls `src/mocks/localRouter.js` instead of the network
- Sales, stock, customers, etc. persist across refresh
- To reset demo data: clear site localStorage (or remove `dokaan-pos-db-v1`) and reload

## Stack

Vite + React 18 (JSX) · Tailwind · React Router v7 · TanStack Query · Zustand · TanStack Table · react-hook-form + zod · recharts · sonner · lucide-react

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview build |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |

## Folder map

```
src/
  app/        router, guards, providers
  layouts/    app + POS shells
  features/   auth, dashboard, pos, products, inventory, …
  components/ shared UI
  lib/        local axios-like client, utils, queryClient
  mocks/      seed + localStorage DB + localRouter
  config/     English strings, permissions, nav
```

## Notes

- Money is stored as integer **paisa** (৳1 = 100). Format with `formatTaka()`.
- Dates use `Asia/Dhaka`.
- Light / dark theme toggle is in the top bar.
- Cashier role only sees POS (+ own sales history).
