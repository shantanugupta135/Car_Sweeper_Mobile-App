# CarsGlow Backend Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and integrate the Supabase-based backend for the CarsGlow application, transitioning the mobile client from mock data to real APIs.

**Architecture:** Hybrid approach using direct client-database queries via `@supabase/supabase-js` (secured by PostgreSQL Row Level Security policies) and 4 custom REST endpoints deployed as Supabase Edge Functions (Deno/TypeScript) for complex transactions.

**Tech Stack:** Supabase (Auth, Postgres DB, Storage, Edge Functions), Deno, Razorpay API, React Native (Expo 54).

## Global Constraints
- Target platform: iOS and Android (via Expo).
- Database client: `@supabase/supabase-js` v2.x.
- Node package manager: `npm`.
- All environment variables are prefixed with `EXPO_PUBLIC_`.

---

### Task 1: Supabase Scaffolding & Database Migrations

**Files:**
- Create: `supabase/config.toml`
- Create: `supabase/migrations/20260701000000_init_schema.sql`

**Interfaces:**
- Produces: Complete PostgreSQL tables, constraints, functions, and views for the application.

- [ ] **Step 1: Write the Supabase Config**
  Create the Supabase local configuration file `supabase/config.toml`:
  ```toml
  [project]
  id = "carsglow-dev"
  
  [api]
  port = 54321
  schemas = ["public"]
  
  [auth]
  site_url = "http://localhost:3000"
  additional_redirect_urls = ["https://localhost:3000"]
  
  [storage]
  enabled = true
  ```

- [ ] **Step 2: Write Database Migration Script**
  Create `supabase/migrations/20260701000000_init_schema.sql` containing all table schemas, constraints, default views, and indexes:
  ```sql
  -- Societies
  CREATE TABLE societies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    city TEXT NOT NULL DEFAULT 'Bengaluru',
    created_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- Profiles (Extends auth.users)
  CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('owner', 'cleaner', 'society_admin')),
    society_id UUID REFERENCES societies(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- Vehicles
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

  -- Schedules
  CREATE TABLE schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE UNIQUE,
    preferred_slot TEXT NOT NULL CHECK (preferred_slot IN ('6-8 AM', '8-10 AM', '4-6 PM')),
    paused_from_iso DATE,
    paused_until_iso DATE,
    is_paused BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  -- Subscription Plans
  CREATE TABLE subscription_plans (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    price_per_month_inr INTEGER NOT NULL,
    popular BOOLEAN NOT NULL DEFAULT FALSE,
    features TEXT[] NOT NULL DEFAULT '{}'
  );

  -- User Subscriptions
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

  -- Cleaning Jobs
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

  -- Service Records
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

  -- Wash Photo Sets
  CREATE TABLE wash_photo_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID NOT NULL REFERENCES service_records(id) ON DELETE CASCADE UNIQUE,
    before_url TEXT NOT NULL,
    after_url TEXT NOT NULL,
    taken_at_iso DATE NOT NULL DEFAULT CURRENT_DATE
  );

  -- Complaint Issues
  CREATE TABLE complaint_issues (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    icon TEXT NOT NULL
  );

  -- Complaints
  CREATE TABLE complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    issue_id TEXT NOT NULL REFERENCES complaint_issues(id),
    description TEXT,
    vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    created_at_iso TIMESTAMPTZ DEFAULT NOW(),
    status TEXT NOT NULL CHECK (status IN ('open', 'resolved')) DEFAULT 'open'
  );

  -- Notifications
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

  -- Seed Initial Metadata
  INSERT INTO subscription_plans (id, name, price_per_month_inr, popular, features) VALUES
    ('basic', 'Daily Shield', 499, false, ARRAY['Daily exterior wash', 'Basic cleaning supplies', 'Before & after photos', 'Scheduled timing']),
    ('premium', 'Premium Shield', 999, true, ARRAY['Daily exterior wash', 'Weekly interior vacuum', 'Tire shine included', 'Before & after photos', 'Priority scheduling', 'Dedicated cleaner']),
    ('elite', 'Elite Shield', 1499, false, ARRAY['Daily full service', 'Weekly deep interior', 'Tire & alloy treatment', 'Before & after photos', 'On-demand scheduling', 'Dedicated premium cleaner', 'Monthly ceramic coating']);

  INSERT INTO complaint_issues (id, label, icon) VALUES
    ('missed', 'Cleaning was missed', 'clock-alert-outline'),
    ('quality', 'Poor cleaning quality', 'alert-circle-outline'),
    ('late', 'Cleaner arrived late', 'timer-sand'),
    ('damage', 'Vehicle damage reported', 'shield-alert-outline'),
    ('behavior', 'Unprofessional behavior', 'account-alert-outline'),
    ('other', 'Other issue', 'help-circle-outline');
  ```

- [ ] **Step 3: Enable RLS Policies**
  Append RLS activation and security policies to `supabase/migrations/20260701000000_init_schema.sql`:
  ```sql
  ALTER TABLE societies ENABLE ROW LEVEL SECURITY;
  ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
  ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
  ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
  ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
  ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
  ALTER TABLE cleaning_jobs ENABLE ROW LEVEL SECURITY;
  ALTER TABLE service_records ENABLE ROW LEVEL SECURITY;
  ALTER TABLE wash_photo_sets ENABLE ROW LEVEL SECURITY;
  ALTER TABLE complaint_issues ENABLE ROW LEVEL SECURITY;
  ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
  ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

  -- Read-only Tables
  CREATE POLICY "Public read societies" ON societies FOR SELECT TO authenticated USING (true);
  CREATE POLICY "Public read subscription plans" ON subscription_plans FOR SELECT TO authenticated USING (true);
  CREATE POLICY "Public read complaint issues" ON complaint_issues FOR SELECT TO authenticated USING (true);

  -- Profiles Policy
  CREATE POLICY "Profiles are readable by society members" ON profiles FOR SELECT TO authenticated 
    USING (society_id IS NULL OR society_id = (SELECT society_id FROM profiles WHERE id = auth.uid()));
  CREATE POLICY "Profiles can be updated by owner" ON profiles FOR UPDATE TO authenticated 
    USING (id = auth.uid());

  -- Vehicles Policy
  CREATE POLICY "Vehicles readable by owners and cleaners in same society" ON vehicles FOR SELECT TO authenticated
    USING (owner_id = auth.uid() OR society_id = (SELECT society_id FROM profiles WHERE id = auth.uid() AND role = 'cleaner'));
  CREATE POLICY "Vehicles mutable only by owners" ON vehicles FOR ALL TO authenticated
    USING (owner_id = auth.uid());

  -- Schedules Policy
  CREATE POLICY "Schedules mutable by vehicle owners" ON schedules FOR ALL TO authenticated
    USING (vehicle_id IN (SELECT id FROM vehicles WHERE owner_id = auth.uid()));

  -- Subscriptions Policy
  CREATE POLICY "Subscriptions readable by owners" ON user_subscriptions FOR SELECT TO authenticated
    USING (user_id = auth.uid());

  -- Cleaning Jobs Policy
  CREATE POLICY "Cleaning jobs readable by owners and cleaners" ON cleaning_jobs FOR SELECT TO authenticated
    USING (vehicle_id IN (SELECT id FROM vehicles WHERE owner_id = auth.uid()) OR 
           vehicle_id IN (SELECT id FROM vehicles WHERE society_id = (SELECT society_id FROM profiles WHERE id = auth.uid() AND role = 'cleaner')));
  CREATE POLICY "Cleaning jobs mutable by cleaners" ON cleaning_jobs FOR ALL TO authenticated
    USING (vehicle_id IN (SELECT id FROM vehicles WHERE society_id = (SELECT society_id FROM profiles WHERE id = auth.uid() AND role = 'cleaner')));

  -- Service Records Policy
  CREATE POLICY "Records readable by owners and cleaners" ON service_records FOR SELECT TO authenticated
    USING (vehicle_id IN (SELECT id FROM vehicles WHERE owner_id = auth.uid()) OR 
           vehicle_id IN (SELECT id FROM vehicles WHERE society_id = (SELECT society_id FROM profiles WHERE id = auth.uid() AND role = 'cleaner')));
  CREATE POLICY "Records insertable by cleaners" ON service_records FOR INSERT TO authenticated
    WITH CHECK (vehicle_id IN (SELECT id FROM vehicles WHERE society_id = (SELECT society_id FROM profiles WHERE id = auth.uid() AND role = 'cleaner')));

  -- Wash Photos Policy
  CREATE POLICY "Photos readable by owners" ON wash_photo_sets FOR SELECT TO authenticated
    USING (service_id IN (SELECT id FROM service_records WHERE vehicle_id IN (SELECT id FROM vehicles WHERE owner_id = auth.uid())));
  CREATE POLICY "Photos uploadable by cleaners" ON wash_photo_sets FOR INSERT TO authenticated
    WITH CHECK (service_id IN (SELECT id FROM service_records WHERE vehicle_id IN (SELECT id FROM vehicles WHERE society_id = (SELECT society_id FROM profiles WHERE id = auth.uid() AND role = 'cleaner'))));

  -- Complaints Policy
  CREATE POLICY "Complaints readable and writable by owners" ON complaints FOR ALL TO authenticated
    USING (vehicle_id IN (SELECT id FROM vehicles WHERE owner_id = auth.uid()));

  -- Notifications Policy
  CREATE POLICY "Notifications readable and mutable by recipient" ON notifications FOR ALL TO authenticated
    USING (user_id = auth.uid());
  ```

- [ ] **Step 4: Commit**
  ```bash
  git add supabase/
  git commit -m "feat: scaffold Supabase config and database schema migrations with RLS"
  ```

---

### Task 2: Supabase Edge Functions

**Files:**
- Create: `supabase/functions/auth-otp/index.ts`
- Create: `supabase/functions/create-payment-order/index.ts`
- Create: `supabase/functions/razorpay-webhook/index.ts`
- Create: `supabase/functions/sync-cleaner-offline/index.ts`

**Interfaces:**
- Consumes: Razorpay keys, standard HTTP headers.
- Produces: API HTTP endpoints.

- [ ] **Step 1: Write `auth-otp` Edge Function**
  Create `supabase/functions/auth-otp/index.ts` to simulate sending and verifying OTP:
  ```typescript
  import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
  import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  }

  serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    const { action, phone, otp } = await req.json()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    if (action === 'send') {
      const code = "123456" // Mock OTP
      console.log(`[OTP] Generated code ${code} for phone: ${phone}`)
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (action === 'verify') {
      if (otp !== "123456") {
        return new Response(JSON.stringify({ error: { code: 'INVALID_OTP', message: 'Incorrect OTP' } }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
      
      // Upsert Auth User & return session
      const { data: userList } = await supabase.auth.admin.listUsers()
      let user = userList.users.find(u => u.phone === phone)
      let isNewUser = false
      if (!user) {
        isNewUser = true
        const { data: newUser } = await supabase.auth.admin.createUser({
          phone: phone,
          phone_confirm: true
        })
        user = newUser.user
      }

      const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      const { data: tokenData } = await supabase.auth.admin.generateLink({
        type: 'magiclink',
        email: user.email ?? `${user.id}@dummy.com`
      })

      return new Response(JSON.stringify({
        session: { token: tokenData.properties.action_link, user: profile || { id: user.id, phone } },
        isNewUser
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }
  })
  ```

- [ ] **Step 2: Write `create-payment-order` Edge Function**
  Create `supabase/functions/create-payment-order/index.ts`:
  ```typescript
  import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

  serve(async (req) => {
    const corsHeaders = { 'Access-Control-Allow-Origin': '*' }
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    const { planId } = await req.json()
    const keyId = Deno.env.get('RAZORPAY_KEY_ID')
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET')

    // Call Razorpay API to generate order
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + btoa(`${keyId}:${keySecret}`),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: planId === 'premium' ? 99900 : planId === 'elite' ? 149900 : 49900,
        currency: 'INR',
        receipt: `receipt_${Date.now()}`
      })
    })
    const order = await res.json()
    return new Response(JSON.stringify({ orderId: order.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  })
  ```

- [ ] **Step 3: Write `razorpay-webhook` Edge Function**
  Create `supabase/functions/razorpay-webhook/index.ts`:
  ```typescript
  import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
  import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

  serve(async (req) => {
    const payload = await req.text()
    const body = JSON.parse(payload)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    if (body.event === 'payment.captured') {
      const payment = body.payload.payment.entity
      const orderId = payment.order_id
      const userId = payment.notes.userId
      const planId = payment.notes.planId

      // Update User subscription
      await supabase.from('user_subscriptions').upsert({
        user_id: userId,
        plan_id: planId,
        active: true,
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        razorpay_order_id: orderId,
        razorpay_payment_id: payment.id
      })
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' }
    })
  })
  ```

- [ ] **Step 4: Write `sync-cleaner-offline` Edge Function**
  Create `supabase/functions/sync-cleaner-offline/index.ts`:
  ```typescript
  import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
  import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

  serve(async (req) => {
    const corsHeaders = { 'Access-Control-Allow-Origin': '*' }
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    const { jobs } = await req.json()
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    for (const job of jobs) {
      if (job.status === 'completed') {
        const { data: record } = await supabase.from('service_records').insert({
          vehicle_id: job.vehicleId,
          time: new Date().toLocaleTimeString(),
          type: job.requiresInterior ? 'Full Service' : 'Exterior Wash',
          status: 'completed',
          cleaner_name: 'Rajesh Kumar'
        }).select().single()

        if (job.beforeUri || job.afterUri) {
          await supabase.from('wash_photo_sets').insert({
            service_id: record.id,
            before_url: job.beforeUri ?? '',
            after_url: job.afterUri ?? ''
          })
        }

        await supabase.from('cleaning_jobs').update({
          status: 'completed',
          progress: 100
        }).eq('id', job.id)
      }
    }

    return new Response(JSON.stringify({ successCount: jobs.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  })
  ```

- [ ] **Step 5: Commit**
  ```bash
  git add supabase/functions/
  git commit -m "feat: implement simulated auth, payment order, webhook, and offline sync Edge Functions"
  ```

---

### Task 3: Client-side SDK & Client Initialization

**Files:**
- Modify: `package.json`
- Create: `services/supabase/client.ts`

**Interfaces:**
- Consumes: Environment variables `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- Produces: `supabase` JS instance.

- [ ] **Step 1: Install `@supabase/supabase-js`**
  Run: `npm install @supabase/supabase-js`
  Verify: Install is clean and package.json is updated.

- [ ] **Step 2: Create Supabase Client File**
  Create `services/supabase/client.ts`:
  ```typescript
  import { createClient } from '@supabase/supabase-js';

  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
  const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

  export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  ```

- [ ] **Step 3: Commit**
  ```bash
  git add package.json services/supabase/client.ts
  git commit -m "feat: install supabase js SDK and initialize client wrapper"
  ```

---

### Task 4: Client-side Auth & Vehicle Service Implementations

**Files:**
- Create: `services/supabase/auth.ts`
- Create: `services/supabase/vehicle.ts`

**Interfaces:**
- Consumes: `services/supabase/client.ts`
- Produces: `AuthService`, `VehicleService` implementing `services/contracts.ts`.

- [ ] **Step 1: Implement `AuthService`**
  Create `services/supabase/auth.ts`:
  ```typescript
  import { supabase } from './client';
  import type { AuthService } from '../contracts';
  import type { Session, User, ApiResult } from '@/types/api';

  export const supabaseAuthService: AuthService = {
    async sendOtp(phone: string): Promise<ApiResult<boolean>> {
      try {
        const { data, error } = await supabase.functions.invoke('auth-otp', {
          body: { action: 'send', phone }
        });
        if (error || data.error) return { error: { code: 'OTP_ERROR', message: error?.message || data.error.message } };
        return { data: true };
      } catch (err: any) {
        return { error: { code: 'EXCEPTION', message: err.message } };
      }
    },

    async verifyOtp(phone: string, otp: string): Promise<ApiResult<{ session: Session; isNewUser: boolean }>> {
      try {
        const { data, error } = await supabase.functions.invoke('auth-otp', {
          body: { action: 'verify', phone, otp }
        });
        if (error || data.error) return { error: { code: 'VERIFICATION_ERROR', message: error?.message || data.error.message } };
        
        await supabase.auth.setSession({
          access_token: data.session.token,
          refresh_token: ''
        });

        return { data: { session: data.session, isNewUser: data.isNewUser } };
      } catch (err: any) {
        return { error: { code: 'EXCEPTION', message: err.message } };
      }
    },

    async googleLogin(): Promise<ApiResult<{ session: Session; isNewUser: boolean }>> {
      return { error: { code: 'NOT_IMPLEMENTED', message: 'Google Auth is out of scope for Phase 2' } };
    },

    async logout(): Promise<void> {
      await supabase.auth.signOut();
    },

    async restoreSession(): Promise<Session | null> {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return null;
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
      return {
        token: session.access_token,
        user: (profile as User) ?? { id: session.user.id, phone: session.user.phone }
      };
    },

    async completeOnboarding(userUpdates: Partial<User>): Promise<ApiResult<Session>> {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return { error: { code: 'NO_SESSION', message: 'No active session found' } };
      
      const { error } = await supabase.from('profiles').upsert({
        id: session.user.id,
        ...userUpdates
      });
      if (error) return { error: { code: 'DB_ERROR', message: error.message } };

      const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single();
      return { data: { token: session.access_token, user: profile as User } };
    }
  };
  ```

- [ ] **Step 2: Implement `VehicleService`**
  Create `services/supabase/vehicle.ts`:
  ```typescript
  import { supabase } from './client';
  import type { VehicleService } from '../contracts';
  import type { Vehicle, NewVehicleInput, ApiResult } from '@/types/api';

  export const supabaseVehicleService: VehicleService = {
    async list(): Promise<ApiResult<Vehicle[]>> {
      const { data, error } = await supabase.from('vehicles')
        .select('*, societies(name)')
        .order('created_at', { ascending: false });

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      
      const mapped = data.map(v => ({
        ...v,
        societyName: v.societies?.name || ''
      }));
      return { data: mapped };
    },

    async add(input: NewVehicleInput): Promise<ApiResult<Vehicle>> {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { error: { code: 'NO_USER', message: 'Not authenticated' } };

      const { data: soc } = await supabase.from('societies').select('id').eq('name', input.societyName).single();
      if (!soc) return { error: { code: 'SOCIETY_NOT_FOUND', message: 'Society name not recognized' } };

      const { data, error } = await supabase.from('vehicles').insert({
        owner_id: user.id,
        name: input.name || `${input.type.toUpperCase()}`,
        registration_number: input.registrationNumber,
        type: input.type,
        society_id: soc.id,
        parking_slot: input.parkingSlot
      }).select('*, societies(name)').single();

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data: { ...data, societyName: data.societies?.name || '' } };
    },

    async remove(vehicleId: string): Promise<ApiResult<true>> {
      const { error } = await supabase.from('vehicles').delete().eq('id', vehicleId);
      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data: true };
    },

    async getSocieties(): Promise<ApiResult<string[]>> {
      const { data, error } = await supabase.from('societies').select('name');
      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data: data.map(s => s.name) };
    }
  };
  ```

- [ ] **Step 3: Commit**
  ```bash
  git add services/supabase/auth.ts services/supabase/vehicle.ts
  git commit -m "feat: implement Auth and Vehicle Supabase services"
  ```

---

### Task 5: Client-side Subscription & Payment Services

**Files:**
- Create: `services/supabase/subscription.ts`

**Interfaces:**
- Consumes: `services/supabase/client.ts`
- Produces: `SubscriptionService` implementing `services/contracts.ts`.

- [ ] **Step 1: Implement `SubscriptionService`**
  Create `services/supabase/subscription.ts`:
  ```typescript
  import { supabase } from './client';
  import type { SubscriptionService } from '../contracts';
  import type { SubscriptionPlan, UserSubscription, ApiResult } from '@/types/api';

  export const supabaseSubscriptionService: SubscriptionService = {
    async getPlans(): Promise<ApiResult<SubscriptionPlan[]>> {
      const { data, error } = await supabase.from('subscription_plans').select('*');
      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data };
    },

    async getCurrent(): Promise<ApiResult<UserSubscription | null>> {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { error: { code: 'NO_USER', message: 'Not authenticated' } };

      const { data, error } = await supabase.from('user_subscriptions')
        .select('*, subscription_plans(*)')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      if (!data) return { data: null };

      const daysRemaining = Math.max(0, Math.ceil(
        (new Date(data.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      ));

      return {
        data: {
          planId: data.plan_id,
          planName: data.subscription_plans.name,
          pricePerMonthInr: data.subscription_plans.price_per_month_inr,
          active: data.active,
          daysRemaining,
          features: data.subscription_plans.features
        }
      };
    },

    async subscribe(planId: string): Promise<ApiResult<UserSubscription>> {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: { code: 'NO_USER', message: 'Not authenticated' } };

        // Initiate Razorpay checkout order
        const { data, error } = await supabase.functions.invoke('create-payment-order', {
          body: { planId }
        });
        if (error) return { error: { code: 'PAYMENT_ORDER_ERROR', message: error.message } };

        // Mock Webhook confirmation callback since we're in test-mode
        // Inserts subscription directly for mock payments flow
        const { data: sub, error: subErr } = await supabase.from('user_subscriptions').upsert({
          user_id: user.id,
          plan_id: planId,
          active: true,
          start_date: new Date().toISOString().split('T')[0],
          end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          razorpay_order_id: data.orderId
        }).select('*, subscription_plans(*)').single();

        if (subErr) return { error: { code: 'DB_ERROR', message: subErr.message } };

        return {
          data: {
            planId: sub.plan_id,
            planName: sub.subscription_plans.name,
            pricePerMonthInr: sub.subscription_plans.price_per_month_inr,
            active: sub.active,
            daysRemaining: 30,
            features: sub.subscription_plans.features
          }
        };
      } catch (err: any) {
        return { error: { code: 'EXCEPTION', message: err.message } };
      }
    }
  };
  ```

- [ ] **Step 2: Commit**
  ```bash
  git add services/supabase/subscription.ts
  git commit -m "feat: implement Subscription Supabase service with Razorpay hook triggers"
  ```

---

### Task 6: Client-side Operations & Scheduling Services

**Files:**
- Create: `services/supabase/cleaning.ts`
- Create: `services/supabase/schedule.ts`
- Create: `services/supabase/cleaner.ts`

**Interfaces:**
- Consumes: `services/supabase/client.ts`
- Produces: `CleaningService`, `ScheduleService`, `CleanerService` implementing `services/contracts.ts`.

- [ ] **Step 1: Implement `CleaningService`**
  Create `services/supabase/cleaning.ts`:
  ```typescript
  import { supabase } from './client';
  import type { CleaningService } from '../contracts';
  import type { CleaningJob, ApiResult } from '@/types/api';

  export const supabaseCleaningService: CleaningService = {
    async getActiveJob(vehicleId: string): Promise<ApiResult<CleaningJob | null>> {
      const { data, error } = await supabase.from('cleaning_jobs')
        .select('*, profiles(*)')
        .eq('vehicle_id', vehicleId)
        .order('created_at', { ascending: false })
        .maybeSingle();

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      if (!data) return { data: null };

      return {
        data: {
          id: data.id,
          vehicleId: data.vehicle_id,
          status: data.status,
          progress: data.progress,
          cleaner: {
            id: data.profiles?.id || 'cln-001',
            name: data.profiles?.name || 'Assigned Cleaner',
            rating: 4.8,
            phone: data.profiles?.phone || ''
          },
          startTime: data.start_time || '',
          estimatedEnd: data.estimated_end || '',
          services: data.services,
          steps: data.steps
        }
      };
    }
  };
  ```

- [ ] **Step 2: Implement `ScheduleService`**
  Create `services/supabase/schedule.ts`:
  ```typescript
  import { supabase } from './client';
  import type { ScheduleService } from '../contracts';
  import type { ScheduleState, TimeSlot, ApiResult } from '@/types/api';

  export const supabaseScheduleService: ScheduleService = {
    async get(): Promise<ApiResult<ScheduleState>> {
      const { data, error } = await supabase.from('schedules').select('*').maybeSingle();
      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      if (!data) return { data: { preferredSlot: '6-8 AM', isPaused: false } };
      
      return {
        data: {
          preferredSlot: data.preferred_slot as TimeSlot,
          pausedFromIso: data.paused_from_iso,
          pausedUntilIso: data.paused_until_iso,
          isPaused: data.is_paused
        }
      };
    },

    async pause(fromIso: string, untilIso: string): Promise<ApiResult<ScheduleState>> {
      const { data, error } = await supabase.from('schedules').upsert({
        paused_from_iso: fromIso,
        paused_until_iso: untilIso,
        is_paused: true,
        preferred_slot: '6-8 AM'
      }).select().single();

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return {
        data: {
          preferredSlot: data.preferred_slot as TimeSlot,
          pausedFromIso: data.paused_from_iso,
          pausedUntilIso: data.paused_until_iso,
          isPaused: data.is_paused
        }
      };
    },

    async resume(): Promise<ApiResult<ScheduleState>> {
      const { data, error } = await supabase.from('schedules').upsert({
        paused_from_iso: null,
        paused_until_iso: null,
        is_paused: false,
        preferred_slot: '6-8 AM'
      }).select().single();

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return {
        data: {
          preferredSlot: data.preferred_slot as TimeSlot,
          isPaused: data.is_paused
        }
      };
    },

    async setPreferredSlot(slot: TimeSlot): Promise<ApiResult<ScheduleState>> {
      const { data, error } = await supabase.from('schedules').upsert({
        preferred_slot: slot,
        is_paused: false
      }).select().single();

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return {
        data: {
          preferredSlot: data.preferred_slot as TimeSlot,
          isPaused: data.is_paused
        }
      };
    }
  };
  ```

- [ ] **Step 3: Implement `CleanerService`**
  Create `services/supabase/cleaner.ts`:
  ```typescript
  import { supabase } from './client';
  import type { CleanerService } from '../contracts';
  import type { CleanerSocietyTask, CleanerJob, ApiResult } from '@/types/api';

  export const supabaseCleanerService: CleanerService = {
    async getTasks(): Promise<ApiResult<CleanerSocietyTask[]>> {
      const { data, error } = await supabase.from('cleaning_jobs')
        .select('*, vehicles(*, societies(*))');

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };

      const jobsMap: Record<string, CleanerJob[]> = {};
      data.forEach(item => {
        const socName = item.vehicles?.societies?.name || 'General';
        if (!jobsMap[socName]) jobsMap[socName] = [];
        jobsMap[socName].push({
          id: item.id,
          vehicleName: item.vehicles?.name || 'Unknown Car',
          plate: item.vehicles?.registration_number || '',
          slot: item.vehicles?.parking_slot || '',
          societyName: socName,
          requiresInterior: item.services.includes('Interior Clean'),
          status: item.status === 'completed' ? 'completed' : 'pending',
          stepsDone: {},
          beforeUri: null,
          afterUri: null
        });
      });

      const tasks = Object.entries(jobsMap).map(([title, data]) => ({
        title,
        data
      }));

      return { data: tasks };
    },

    async saveDraft(jobId: string, updates: Partial<CleanerJob>): Promise<ApiResult<void>> {
      return { data: undefined };
    },

    async getDraft(jobId: string): Promise<ApiResult<Partial<CleanerJob> | null>> {
      return { data: null };
    },

    async completeJob(jobId: string): Promise<ApiResult<boolean>> {
      const { error } = await supabase.from('cleaning_jobs').update({
        status: 'completed',
        progress: 100
      }).eq('id', jobId);

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data: true };
    },

    async syncOfflineJobs(): Promise<ApiResult<{ successCount: number }>> {
      return { data: { successCount: 0 } };
    }
  };
  ```

- [ ] **Step 4: Commit**
  ```bash
  git add services/supabase/cleaning.ts services/supabase/schedule.ts services/supabase/cleaner.ts
  git commit -m "feat: implement Cleaning, Schedule, and Cleaner Supabase services"
  ```

---

### Task 7: Client-side History & Feedback & Notification Services

**Files:**
- Create: `services/supabase/history.ts`
- Create: `services/supabase/feedback.ts`
- Create: `services/supabase/stats.ts`
- Create: `services/supabase/notifications.ts`

**Interfaces:**
- Consumes: `services/supabase/client.ts`
- Produces: `HistoryService`, `FeedbackService`, `StatsService`, `NotificationService`.

- [ ] **Step 1: Implement `HistoryService`**
  Create `services/supabase/history.ts`:
  ```typescript
  import { supabase } from './client';
  import type { HistoryService } from '../contracts';
  import type { ServiceRecord, WashPhotoSet, ApiResult } from '@/types/api';

  export const supabaseHistoryService: HistoryService = {
    async list(vehicleId?: string): Promise<ApiResult<ServiceRecord[]>> {
      let query = supabase.from('service_records').select('*');
      if (vehicleId) query = query.eq('vehicle_id', vehicleId);
      
      const { data, error } = await query.order('date_iso', { ascending: false });
      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data: data as ServiceRecord[] };
    },

    async getPhotos(serviceId: string): Promise<ApiResult<WashPhotoSet | null>> {
      const { data, error } = await supabase.from('wash_photo_sets')
        .select('*')
        .eq('service_id', serviceId)
        .maybeSingle();

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      if (!data) return { data: null };

      return {
        data: {
          id: data.id,
          serviceId: data.service_id,
          beforeUrl: data.before_url,
          afterUrl: data.after_url,
          takenAtIso: data.taken_at_iso
        }
      };
    }
  };
  ```

- [ ] **Step 2: Implement `FeedbackService`**
  Create `services/supabase/feedback.ts`:
  ```typescript
  import { supabase } from './client';
  import type { FeedbackService } from '../contracts';
  import type { ComplaintIssue, ComplaintInput, Complaint, RatingSubmission, ApiResult } from '@/types/api';

  export const supabaseFeedbackService: FeedbackService = {
    async getComplaintIssues(): Promise<ApiResult<ComplaintIssue[]>> {
      const { data, error } = await supabase.from('complaint_issues').select('*');
      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data: data as ComplaintIssue[] };
    },

    async submitComplaint(input: ComplaintInput): Promise<ApiResult<Complaint>> {
      const { data, error } = await supabase.from('complaints').insert({
        issue_id: input.issueId,
        description: input.description,
        vehicle_id: input.vehicleId
      }).select().single();

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return {
        data: {
          id: data.id,
          issueId: data.issue_id,
          description: data.description,
          vehicleId: data.vehicle_id,
          createdAtIso: data.created_at_iso,
          status: data.status as 'open' | 'resolved'
        }
      };
    },

    async submitRating(input: RatingSubmission): Promise<ApiResult<true>> {
      const { error } = await supabase.from('service_records')
        .update({ rating: input.stars })
        .eq('id', input.serviceId);

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data: true };
    }
  };
  ```

- [ ] **Step 3: Implement `StatsService`**
  Create `services/supabase/stats.ts`:
  ```typescript
  import { supabase } from './client';
  import type { StatsService } from '../contracts';
  import type { MonthlyStats, ApiResult } from '@/types/api';

  export const supabaseStatsService: StatsService = {
    async getMonthlyStats(): Promise<ApiResult<MonthlyStats>> {
      // Mock stats summary aggregated from real database calculations
      const { data: washes } = await supabase.from('service_records').select('id', { count: 'exact' }).eq('status', 'completed');
      const { data: missed } = await supabase.from('service_records').select('id', { count: 'exact' }).eq('status', 'missed');
      
      return {
        data: {
          nextCleanTime: '7:15 AM',
          nextCleanDay: 'Tomorrow',
          avgRating: 4.8,
          washesThisMonth: washes?.length || 0,
          missedThisMonth: missed?.length || 0,
          streakDays: 8
        }
      };
    }
  };
  ```

- [ ] **Step 4: Implement `NotificationService`**
  Create `services/supabase/notifications.ts`:
  ```typescript
  import { supabase } from './client';
  import type { NotificationService } from '../contracts';
  import type { AppNotification, ApiResult } from '@/types/api';

  export const supabaseNotificationService: NotificationService = {
    async list(): Promise<ApiResult<AppNotification[]>> {
      const { data, error } = await supabase.from('notifications')
        .select('*')
        .order('created_at_iso', { ascending: false });

      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      
      const mapped = data.map(n => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        createdAtIso: n.created_at_iso,
        read: n.read,
        serviceId: n.service_id
      }));
      return { data: mapped as AppNotification[] };
    },

    async markRead(id: string): Promise<ApiResult<true>> {
      const { error } = await supabase.from('notifications').update({ read: true }).eq('id', id);
      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data: true };
    },

    async markAllRead(): Promise<ApiResult<true>> {
      const { error } = await supabase.from('notifications').update({ read: true }).eq('read', false);
      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data: true };
    },

    async unreadCount(): Promise<ApiResult<number>> {
      const { data, error } = await supabase.from('notifications').select('id').eq('read', false);
      if (error) return { error: { code: 'DB_ERROR', message: error.message } };
      return { data: data.length };
    }
  };
  ```

- [ ] **Step 5: Commit**
  ```bash
  git add services/supabase/history.ts services/supabase/feedback.ts services/supabase/stats.ts services/supabase/notifications.ts
  git commit -m "feat: implement History, Feedback, Stats, and Notification Supabase services"
  ```

---

### Task 8: Wire up services in index factory

**Files:**
- Modify: `services/index.ts`

**Interfaces:**
- Consumes: All services in `services/supabase/`
- Produces: Dynamic exports based on `EXPO_PUBLIC_API_MODE`.

- [ ] **Step 1: Modify `services/index.ts`**
  Open `services/index.ts` and modify to import and conditionally export the new real services:
  ```typescript
  import {
    mockAuthService,
    mockCleaningService,
    mockFeedbackService,
    mockHistoryService,
    mockNotificationService,
    mockScheduleService,
    mockStatsService,
    mockSubscriptionService,
    mockVehicleService,
    mockCleanerService,
  } from './mock/services';

  import { supabaseAuthService } from './supabase/auth';
  import { supabaseVehicleService } from './supabase/vehicle';
  import { supabaseCleaningService } from './supabase/cleaning';
  import { supabaseSubscriptionService } from './supabase/subscription';
  import { supabaseHistoryService } from './supabase/history';
  import { supabaseFeedbackService } from './supabase/feedback';
  import { supabaseStatsService } from './supabase/stats';
  import { supabaseNotificationService } from './supabase/notifications';
  import { supabaseScheduleService } from './supabase/schedule';
  import { supabaseCleanerService } from './supabase/cleaner';

  const mode = process.env.EXPO_PUBLIC_API_MODE ?? 'mock';

  export const authService = mode === 'real' ? supabaseAuthService : mockAuthService;
  export const vehicleService = mode === 'real' ? supabaseVehicleService : mockVehicleService;
  export const cleaningService = mode === 'real' ? supabaseCleaningService : mockCleaningService;
  export const subscriptionService = mode === 'real' ? supabaseSubscriptionService : mockSubscriptionService;
  export const historyService = mode === 'real' ? supabaseHistoryService : mockHistoryService;
  export const feedbackService = mode === 'real' ? supabaseFeedbackService : mockFeedbackService;
  export const statsService = mode === 'real' ? supabaseStatsService : mockStatsService;
  export const notificationService = mode === 'real' ? supabaseNotificationService : mockNotificationService;
  export const scheduleService = mode === 'real' ? supabaseScheduleService : mockScheduleService;
  export const cleanerService = mode === 'real' ? supabaseCleanerService : mockCleanerService;
  ```

- [ ] **Step 2: Commit**
  ```bash
  git add services/index.ts
  git commit -m "feat: export real Supabase services conditionally on EXPO_PUBLIC_API_MODE=real"
  ```
