# Workspace

## Overview

Smart Waste Management System — a city operations platform that uses simulated IoT data to monitor bin fill levels, generate alerts, and optimize waste collection routes.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, TailwindCSS, Recharts, Framer Motion

## Artifacts

- `artifacts/api-server` — Express API server (`/api`)
- `artifacts/waste-management` — React frontend (`/`)

## DB Schema

- `bins` — IoT-connected waste bins with fill level, status, location, battery
- `bin_readings` — Historical fill level readings per bin
- `alerts` — Auto-generated alerts for full, overflow-risk, and battery-low bins
- `collection_routes` — Optimized waste collection routes per zone

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Pages

- `/` — Dashboard: bin stats, fill trend chart, priority alerts feed
- `/bins` — Bin list with search/filter, status badges, fill level bars
- `/bins/:id` — Bin detail with 24h fill history chart and collect action
- `/alerts` — Alert feed with severity grouping and acknowledge actions
- `/routes` — Collection routes with route optimization trigger

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
