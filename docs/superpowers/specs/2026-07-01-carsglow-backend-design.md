# CarsGlow Backend Design Specification

This document details the backend design for **CarsGlow**, a daily doorstep car-cleaning subscription mobile application for Indian apartment-society car owners. 

The backend is structured as a **Hybrid Architecture** leveraging **Supabase** (PostgreSQL database, Row Level Security, Auth, and Storage) paired with **Supabase Edge Functions** (TypeScript/Deno) for custom business logic and integrations.

---

## 1. System Architecture

```mermaid
graph TD
    App[Mobile App - React Native] -->|Direct Query with JWT| DB[(Supabase Postgres Database)]
    App -->|Upload Photos| Storage[Supabase Storage - wash-photos]
    App -->|Custom APIs| EF[Supabase Edge Functions]
    EF -->|Query/Mutate| DB
    EF -->|Initiate Orders| RP[Razorpay Payment API]
    RP -->|Payment Webhook| EF
    Cron[pg_cron / Github Scheduler] -->|Trigger Daily Job| EF
```

*   **API Mode:** The mobile app switches from `mock` to `real` by setting `EXPO_PUBLIC_API_MODE=real` and configuring `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
*   **Authentication:** OTP authentication is simulated in development, allowing passwordless login via phone numbers, with the option to integrate MSG91, Fast2SMS, or Twilio in production.
*   **Payments:** Razorpay integration handles subscriptions, with webhook verification updating billing states asynchronously.

---

## 2. Database Schema (PostgreSQL DDL)

The database consists of the following tables, views, and indexes to support the client-side service contracts:

```sql
-- 1. Societies
CREATE TABLE societies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL DEFAULT 'Bengaluru',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Profiles (Extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'cleaner', 'society_admin')),
  society_id UUID REFERENCES societies(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Vehicles
CREATE TABLE vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  registration_number TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('sedan', 'suv', 'hatchback', 'bike')),
  society_id UUID NOT NULL REFERENCES societies(id),
  parking_slot TEXT NOT NULL,
  health_score INTEGER NOT NULL DEFAULT 100 CHECK (health_score BETWEEN 0 AND 100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Schedules (Vacation Mode & Preferences)
CREATE TABLE schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE UNIQUE,
  preferred_slot TEXT NOT NULL CHECK (preferred_slot IN ('6-8 AM', '8-10 AM', '4-6 PM')),
  paused_from_iso DATE,
  paused_until_iso DATE,
  is_paused BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Subscription Plans
CREATE TABLE subscription_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_per_month_inr INTEGER NOT NULL,
  popular BOOLEAN NOT NULL DEFAULT FALSE,
  features TEXT[] NOT NULL DEFAULT '{}'
);

-- 6. User Subscriptions
CREATE TABLE user_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  plan_id TEXT NOT NULL REFERENCES subscription_plans(id),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT
);

-- 7. Cleaning Jobs (Active Today)
CREATE TABLE cleaning_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  cleaner_id UUID REFERENCES profiles(id),
  status TEXT NOT NULL CHECK (status IN ('waiting', 'cleaning', 'completed')) DEFAULT 'waiting',
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  start_time TEXT,
  estimated_end TEXT,
  services TEXT[] DEFAULT '{}',
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at DATE DEFAULT CURRENT_DATE
);

-- 8. Service Records (Wash History)
CREATE TABLE service_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  date_iso DATE NOT NULL DEFAULT CURRENT_DATE,
  time TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Daily Wash',
  status TEXT NOT NULL CHECK (status IN ('completed', 'missed')),
  rating INTEGER NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
  cleaner_name TEXT NOT NULL
);

-- 9. Wash Photo Sets
CREATE TABLE wash_photo_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID NOT NULL REFERENCES service_records(id) ON DELETE CASCADE UNIQUE,
  before_url TEXT NOT NULL,
  after_url TEXT NOT NULL,
  taken_at_iso DATE NOT NULL DEFAULT CURRENT_DATE
);

-- 10. Complaint Issues
CREATE TABLE complaint_issues (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  icon TEXT NOT NULL
);

-- 11. Complaints
CREATE TABLE complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id TEXT NOT NULL REFERENCES complaint_issues(id),
  description TEXT,
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  created_at_iso TIMESTAMPTZ DEFAULT NOW(),
  status TEXT NOT NULL CHECK (status IN ('open', 'resolved')) DEFAULT 'open'
);

-- 12. Notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('arrival', 'completed', 'photos', 'billing', 'general')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  service_id UUID REFERENCES service_records(id) ON DELETE SET NULL,
  created_at_iso TIMESTAMPTZ DEFAULT NOW()
);
```

### Dynamic Views & Calculations
To ensure that client requests receive complete objects matching `types/api.ts` definitions:
1.  **Cleaner Ratings:** Cleaner rating fields in `Cleaner` objects are calculated on-the-fly by taking the average of `rating` in `service_records` where `cleaner_name = profile.name` and `rating > 0`.
2.  **Days Remaining on Subscription:** Returned to the client by computing:
    ```sql
    EXTRACT(DAY FROM (end_date::timestamp - NOW()::timestamp))
    ```

---

## 3. Security & Row Level Security (RLS) Policies

All tables default to RLS enabled: `ALTER TABLE <tablename> ENABLE ROW LEVEL SECURITY;`.

### RLS Rules Definitions
*   **Societies & Subscription Plans:** Read-only access allowed for all authenticated users.
*   **Profiles:**
    *   `SELECT`: Any authenticated user can read profiles within their own `society_id` (so owners can find their cleaner, and cleaners can find vehicle owners).
    *   `UPDATE`: Users can only edit their own profile (`id = auth.uid()`).
*   **Vehicles:**
    *   `SELECT`: Allowed for the owner (`owner_id = auth.uid()`) and cleaners who share the same `society_id` as the vehicle.
    *   `INSERT/UPDATE/DELETE`: Allowed only for the vehicle owner (`owner_id = auth.uid()`).
*   **Schedules & User Subscriptions & Complaints & Notifications:**
    *   `SELECT/INSERT/UPDATE`: Restricted to the owning user (`user_id = auth.uid()`).
*   **Cleaning Jobs & Service Records:**
    *   `SELECT`: Allowed for the vehicle owner and cleaners who share the same `society_id`.
    *   `INSERT/UPDATE`: Allowed only by authenticated users with the role `cleaner` within that society.

---

## 4. Supabase Edge Functions (REST API)

Four Edge Functions will handle secure server-side logic:

### 1. `auth-otp`
Handles passwordless SMS login (simulated).
*   **`POST /send`**
    *   *Body:* `{ "phone": "+91XXXXX XXXXX" }`
    *   *Logic:* Generates a 6-digit random code. Saves it to a short-lived `otp_codes` table. Prints the OTP code to the console/logs for developer retrieval.
*   **`POST /verify`**
    *   *Body:* `{ "phone": "+91XXXXX XXXXX", "otp": "123456" }`
    *   *Logic:* Checks the database table for a match. If verified:
        1. Checks if a profile exists for the phone.
        2. Signs in/creates the auth user via the Supabase Admin Auth API.
        3. Returns the JWT token, profile details, and `isNewUser` boolean flag.

### 2. `create-payment-order`
Creates the Razorpay checkout transaction.
*   **`POST /`** (Bearer Auth Token Required)
*   *Body:* `{ "planId": "premium" }`
*   *Logic:* Fetches the price from `subscription_plans`. Calls Razorpay `/orders` API using Razorpay credentials. Returns `{ "orderId": "order_XXXXXX", "amount": 99900 }` to the mobile client.

### 3. `razorpay-webhook`
Asynchronous listener for payment confirmations.
*   **`POST /`** (Public Endpoint)
*   *Logic:*
    1. Validates Razorpay event signature using webhook secret.
    2. Receives payment authorization payload.
    3. Fetches the associated `user_id` and `plan_id`.
    4. Upserts a `user_subscriptions` row (setting active to true and pushing `end_date` out by 30 days).

### 4. `sync-cleaner-offline`
Processes queues of offline cleaner washes.
*   **`POST /`** (Bearer Auth Token Required)
*   *Body:* `{ "jobs": [...] }`
*   *Logic:* Loops through offline completed tasks, inserts matching `service_records`, posts upload photo records, updates daily status, and publishes real-time push/in-app notifications for owners.

---

## 5. Storage Organization (Supabase Storage)

*   **Bucket Name:** `wash-photos`
*   **Bucket Privacy:** Public (Public URLs returned to client).
*   **Storage Path:** `wash-photos/{society_id}/{date_iso}/{job_id}_{before|after}.jpg`
*   **Storage RLS Policy:**
    *   `SELECT`: Allowed for any user (public).
    *   `INSERT`: Allowed only if the user is authenticated and has `profiles.role = 'cleaner'`.

---

## 6. Daily Job Scheduler (pg_cron / Scheduler Workflow)

Runs daily at **4:00 AM IST**:
1.  **Cleanup:** Identifies any active `cleaning_jobs` from the previous day that were never marked `completed` or `cleaning`. Creates a `service_record` for them with `status = 'missed'`. Deletes all rows from `cleaning_jobs`.
2.  **Filter:** Selects all `vehicles` where:
    *   Owner has an active subscription (`user_subscriptions.active = true`).
    *   Current date does not fall within a paused range (`schedules.is_paused = false` or current date outside `paused_from_iso`..`paused_until_iso`).
3.  **Generate:** Inserts a row into `cleaning_jobs` for each vehicle with:
    *   `status = 'waiting'`
    *   `progress = 0`
    *   `services` and `steps` default lists mapped from the user's `subscription_plans` features list.
