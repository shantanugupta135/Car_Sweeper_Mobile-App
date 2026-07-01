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

-- Enable RLS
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
