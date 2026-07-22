# Supabase Database, Edge Functions & Types Sync Design

**Date:** 2026-07-22  
**Status:** Approved  
**Topic:** End-to-End Supabase Sync Pipeline (`db`, `edge-functions`, `types`, `.env`)

---

## 1. Overview & Objectives

This design outlines the full end-to-end synchronization workflow to connect the **CarsGlow Expo App** (`sweeper-clean-expoapp`) to a live Supabase backend.

### Goals
1. Execute and verify all 4 local SQL migrations on the remote PostgreSQL database.
2. Deploy all 4 Edge Functions (`auth-otp`, `create-payment-order`, `razorpay-webhook`, `sync-cleaner-offline`).
3. Generate strongly-typed TypeScript interfaces at `types/supabase.ts` based on the live remote database.
4. Configure `.env` for production/real API mode (`EXPO_PUBLIC_API_MODE=real`).
5. Add reusable `npm` scripts in `package.json` for future database and Edge Function maintenance.

---

## 2. Architecture Diagram

```mermaid
graph TD
    subgraph Local Workspace
        Migrations[supabase/migrations/*.sql]
        Functions[supabase/functions/*]
        Types[types/supabase.ts]
        Env[.env]
        Pkg[package.json]
    end

    subgraph Supabase Cloud Platform
        RemoteDB[(Supabase Postgres DB)]
        EdgeCloud[Supabase Edge Functions Engine]
        AuthConfig[Supabase Auth & RLS]
    end

    Migrations -->|Apply SQL DDL| RemoteDB
    Functions -->|Deploy TypeScript/Deno| EdgeCloud
    RemoteDB -->|Introspect Schema| Types
    Env -->|SUPABASE_URL & ANON_KEY| AuthConfig
```

---

## 3. Database Schema & Migrations Pipeline

The database schema will be synchronized by running the following SQL migration files sequentially against the remote PostgreSQL instance:

1. **`20260701000000_init_schema.sql`**
   - Tables: `societies`, `profiles`, `vehicles`, `schedules`, `subscription_plans`, `user_subscriptions`, `cleaning_jobs`, `cleaning_logs`, `payments`, `cleaner_ratings`, `admin_audits`.
   - Security: Enables Row Level Security (RLS) policies for user data isolation.

2. **`20260720000000_notifications_triggers.sql`**
   - Tables: `notifications`, `user_push_tokens`.
   - Triggers: Automatic notification generation upon cleaning job updates.

3. **`20260720010000_interior_clean_days.sql`**
   - Columns: `interior_clean_days` custom scheduling column for subscription rules.

4. **`20260720010000_profiles_push_token.sql`**
   - Columns: `expo_push_token` column on `profiles`.

---

## 4. Edge Functions Deployment & Secrets

The following 4 Edge Functions located in `supabase/functions/` will be deployed:

| Edge Function | Purpose | Required Secrets |
| :--- | :--- | :--- |
| `auth-otp` | Phone OTP authentication & token verification | `SUPABASE_SERVICE_ROLE_KEY` |
| `create-payment-order` | Server-side Razorpay payment order creation | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` |
| `razorpay-webhook` | Async payment verification & subscription activation | `RAZORPAY_WEBHOOK_SECRET` |
| `sync-cleaner-offline` | Batch offline log sync for cleaner role | `SUPABASE_SERVICE_ROLE_KEY` |

### Environment Configuration
The `.env` file will be updated with live project keys:
```env
EXPO_PUBLIC_API_MODE=real
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

---

## 5. TypeScript Types Generation

A script will introspect the active remote Supabase database and write the type definitions to `types/supabase.ts`.
This ensures high type-safety across React Native context providers (`context/AuthContext.tsx`, `services/supabase.ts`).

---

## 6. NPM Helper Commands

The following helper scripts will be added to `package.json`:
- `"db:types"`: Regenerates TypeScript interfaces from the remote Supabase project.
- `"edge:deploy"`: Deploys all Edge Functions in `supabase/functions/`.
- `"db:sync"`: Full sync sequence combining migrations and type generation.

---

## 7. Verification Plan

1. **Database Schema:** Query tables (`societies`, `profiles`, `vehicles`, `cleaning_jobs`) via Supabase MCP `execute_sql` / `list_tables` to confirm schema integrity.
2. **Edge Functions:** Run `list_edge_functions` to verify active status.
3. **Types:** Validate TypeScript compilation with `npx tsc --noEmit`.
4. **App Connection:** Verify Expo environment variables match active Supabase URL & Anon Key.
