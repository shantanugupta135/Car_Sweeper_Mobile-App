# Supabase Database, Edge Functions & Types Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Synchronize the local Supabase schema migrations, Edge Functions, environment configuration, and TypeScript types with the connected remote Supabase project.

**Architecture:** Use Supabase MCP tools (`execute_sql`, `deploy_edge_function`, `generate_typescript_types`) to push the PostgreSQL DDL migrations and edge function code directly, then generate client type definitions and update local environment and `package.json` workflow scripts.

**Tech Stack:** React Native (Expo), TypeScript, Supabase (PostgreSQL, RLS, Edge Functions, Auth), Supabase MCP.

## Global Constraints

- Preserve all existing file paths and table definitions verbatim from `supabase/migrations/` and `supabase/functions/`.
- Ensure `EXPO_PUBLIC_API_MODE` in `.env` is set to `real` upon completion.
- TypeScript compilation must pass cleanly with zero type errors (`npx tsc --noEmit`).

---

### Task 1: Apply SQL Schema Migrations & Verify Remote Tables

**Files:**
- Read: `supabase/migrations/20260701000000_init_schema.sql`
- Read: `supabase/migrations/20260720000000_notifications_triggers.sql`
- Read: `supabase/migrations/20260720010000_interior_clean_days.sql`
- Read: `supabase/migrations/20260720010000_profiles_push_token.sql`

**Interfaces:**
- Consumes: Local SQL migration files in `supabase/migrations/`.
- Produces: Live PostgreSQL tables (`societies`, `profiles`, `vehicles`, `schedules`, `subscription_plans`, `user_subscriptions`, `cleaning_jobs`, `cleaning_logs`, `payments`, `cleaner_ratings`, `admin_audits`, `notifications`, `user_push_tokens`) with RLS and triggers.

- [ ] **Step 1: Execute Migration 1 (`20260701000000_init_schema.sql`)**

Run Supabase MCP `execute_sql` with the contents of `supabase/migrations/20260701000000_init_schema.sql`.

- [ ] **Step 2: Execute Migration 2 (`20260720000000_notifications_triggers.sql`)**

Run Supabase MCP `execute_sql` with the contents of `supabase/migrations/20260720000000_notifications_triggers.sql`.

- [ ] **Step 3: Execute Migration 3 (`20260720010000_interior_clean_days.sql`)**

Run Supabase MCP `execute_sql` with the contents of `supabase/migrations/20260720010000_interior_clean_days.sql`.

- [ ] **Step 4: Execute Migration 4 (`20260720010000_profiles_push_token.sql`)**

Run Supabase MCP `execute_sql` with the contents of `supabase/migrations/20260720010000_profiles_push_token.sql`.

- [ ] **Step 5: Verify remote schema tables**

Run Supabase MCP `list_tables` or `execute_sql` (`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';`) to confirm all 13 tables exist.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/
git commit -m "feat(db): apply core schema and notification migrations to Supabase"
```

---

### Task 2: Deploy Supabase Edge Functions

**Files:**
- Deploy: `supabase/functions/auth-otp/index.ts`
- Deploy: `supabase/functions/create-payment-order/index.ts`
- Deploy: `supabase/functions/razorpay-webhook/index.ts`
- Deploy: `supabase/functions/sync-cleaner-offline/index.ts`

**Interfaces:**
- Consumes: Edge Function directory sources in `supabase/functions/`.
- Produces: Live HTTP endpoints on Supabase Edge Functions platform.

- [ ] **Step 1: Deploy `auth-otp` Edge Function**

Run Supabase MCP `deploy_edge_function` for name `auth-otp` with files from `supabase/functions/auth-otp`.

- [ ] **Step 2: Deploy `create-payment-order` Edge Function**

Run Supabase MCP `deploy_edge_function` for name `create-payment-order` with files from `supabase/functions/create-payment-order`.

- [ ] **Step 3: Deploy `razorpay-webhook` Edge Function**

Run Supabase MCP `deploy_edge_function` for name `razorpay-webhook` with files from `supabase/functions/razorpay-webhook`.

- [ ] **Step 4: Deploy `sync-cleaner-offline` Edge Function**

Run Supabase MCP `deploy_edge_function` for name `sync-cleaner-offline` with files from `supabase/functions/sync-cleaner-offline`.

- [ ] **Step 5: Verify active Edge Functions**

Run Supabase MCP `list_edge_functions` to verify all 4 edge functions are active and returned in list.

- [ ] **Step 6: Commit**

```bash
git add supabase/functions/
git commit -m "feat(edge): deploy auth, payment, webhook, and sync edge functions"
```

---

### Task 3: Generate TypeScript Database Types & Update App Environment

**Files:**
- Create: `types/supabase.ts`
- Modify: `.env`

**Interfaces:**
- Consumes: Remote Supabase database schema & project connection details.
- Produces: Strongly typed `Database` export in `types/supabase.ts` and updated `.env` configuration.

- [ ] **Step 1: Generate `types/supabase.ts` via Supabase MCP**

Run Supabase MCP `generate_typescript_types` and save the resulting TypeScript declarations to `types/supabase.ts`.

- [ ] **Step 2: Verify TypeScript compilation**

Run command: `npx tsc --noEmit`
Expected output: No errors reported.

- [ ] **Step 3: Configure `.env` for real mode**

Ensure `.env` contains:
```env
EXPO_PUBLIC_API_MODE=real
EXPO_PUBLIC_SUPABASE_URL=<active-supabase-url>
EXPO_PUBLIC_SUPABASE_ANON_KEY=<active-supabase-anon-key>
```

- [ ] **Step 4: Commit**

```bash
git add types/supabase.ts .env
git commit -m "chore(types): generate Supabase TS definitions and set real API mode in .env"
```

---

### Task 4: Add NPM Workflow Scripts to `package.json`

**Files:**
- Modify: `package.json`

**Interfaces:**
- Consumes: Existing npm scripts object in `package.json`.
- Produces: `"db:types"`, `"edge:deploy"`, and `"db:sync"` package commands.

- [ ] **Step 1: Add helper scripts to `package.json`**

Update `package.json` scripts section to include:
```json
"scripts": {
  "start": "expo start",
  "reset-project": "node ./scripts/reset-project.js",
  "android": "expo run:android",
  "ios": "expo run:ios",
  "web": "expo start --web",
  "lint": "expo lint",
  "db:types": "supabase gen types typescript --local > types/supabase.ts",
  "edge:deploy": "supabase functions deploy",
  "db:sync": "npm run db:types && npm run edge:deploy"
}
```

- [ ] **Step 2: Verify `package.json` formatting**

Run command: `npx eslint package.json --fix` or `npm run lint`

- [ ] **Step 3: Commit**

```bash
git add package.json
git commit -m "chore: add db:types, edge:deploy, and db:sync scripts to package.json"
```
