# CarsGlow Mobile App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `sweeper-clean-expoapp` into the CarsGlow consumer app — light/vibrant "Saffron & Trust" design, 14 screens, typed mock-service data layer ready for backend swap.

**Architecture:** expo-router file-based navigation (onboarding → auth group → tabs group + 6 stack screens). UI imports only from `services/` (interface contracts) and `types/api.ts`; the mock implementation behind those interfaces seeds Indianized data, simulates 300–600ms latency, and persists mutations to AsyncStorage. Design tokens live in `constants/theme.ts`; all screens compose ~24 shared components.

**Tech Stack:** Expo 54, expo-router 6, React Native 0.81, TypeScript strict, react-native-svg, expo-linear-gradient, @expo-google-fonts/plus-jakarta-sans, AsyncStorage, @expo/vector-icons (MaterialCommunityIcons).

**Spec:** `docs/superpowers/specs/2026-06-11-carsglow-mobile-app-design.md`

---

## Working conventions (every task)

- Working directory: `d:\carSweeper\sweeper-clean-expoapp`.
- **No test runner exists and this is UI + mocks.** Per the approved spec, verification per task is:
  1. `npx tsc --noEmit` → expect exit 0, no output.
  2. `npx expo lint` → expect no errors (warnings acceptable).
- Commit after every task (`git add <files> && git commit`). Old dark-theme files are deleted only in Task 22 so the tree always type-checks.
- Path alias `@/*` → repo root (tsconfig). Use it for all cross-folder imports.
- Icons: ONLY `MaterialCommunityIcons` from `@expo/vector-icons`. Never emojis.
- Currency: render ₹ via `{'₹'}` or literal ₹ in strings.

## File structure (target)

```
constants/theme.ts                 design tokens (rewrite)
types/api.ts                       data contracts (new)
services/contracts.ts              service interfaces (new)
services/mock/seed.ts              seed data (new)
services/mock/store.ts             AsyncStorage-backed mock DB (new)
services/mock/services.ts          mock service implementations (new)
services/index.ts                  factory: mock|real via env (new)
context/AuthContext.tsx            rewrite in TS around AuthService
hooks/useApi.ts                    generic data-fetch hook (new)
components/                        24 new shared components (new files)
app/_layout.tsx                    fonts + providers + stack (rewrite)
app/index.tsx                      redirect gate (rewrite)
app/onboarding.tsx                 carousel (new)
app/(auth)/{_layout,login,signup}.tsx        (rewrite)
app/(tabs)/{_layout,index,plans,add-car,history,profile}.tsx
app/{cleaning-status,rating,complaint,photos,notifications,schedule}.tsx (new)
```

---

### Task 1: Dependencies, app.json, stale-route cleanup

**Files:**
- Modify: `package.json` (via npm commands), `app.json`, `app/(tabs)/_layout.tsx`
- Delete: `app/(dashboard)/` (whole folder), `app/modal.tsx`, `app/(tabs)/status.tsx`

- [ ] **Step 1: Swap dependencies**

```bash
npm uninstall axios react-native-linear-gradient react-native-vector-icons
npx expo install @expo-google-fonts/plus-jakarta-sans
```

- [ ] **Step 2: Replace `app.json` entirely** (deleted template images were still referenced; rebrand to CarsGlow; force light mode):

```json
{
  "expo": {
    "name": "CarsGlow",
    "slug": "carsglow",
    "version": "1.0.0",
    "orientation": "portrait",
    "scheme": "carsglow",
    "userInterfaceStyle": "light",
    "newArchEnabled": true,
    "ios": {
      "supportsTablet": true
    },
    "android": {
      "adaptiveIcon": {
        "backgroundColor": "#FFF7ED"
      },
      "edgeToEdgeEnabled": true,
      "predictiveBackGestureEnabled": false
    },
    "web": {
      "output": "static"
    },
    "plugins": [
      "expo-router",
      [
        "expo-splash-screen",
        {
          "backgroundColor": "#FFF7ED"
        }
      ]
    ],
    "experiments": {
      "typedRoutes": true,
      "reactCompiler": true
    }
  }
}
```

- [ ] **Step 3: Delete stale routes**

```bash
git rm -r "app/(dashboard)" && git rm app/modal.tsx "app/(tabs)/status.tsx"
```

- [ ] **Step 4: Remove the STATUS tab entry** from `app/(tabs)/_layout.tsx` — delete the whole `{/* STATUS */}` block (the `<Tabs.Screen name="status" ... />` element, currently lines ~57–70). The file is fully rewritten in Task 10; this just keeps the router consistent.

- [ ] **Step 5: Verify**

Run: `npx tsc --noEmit` → exit 0. Run: `npx expo lint` → no errors.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "chore: rebrand app.json, swap deps, remove stale routes"
```

---

### Task 2: Design tokens — `constants/theme.ts`

**Files:**
- Rewrite: `constants/theme.ts` (replace template content entirely)
- Note: do NOT touch `constants/colors.ts` yet (old screens still import it; deleted in Task 22).

- [ ] **Step 1: Replace `constants/theme.ts` with:**

```ts
import type { CleaningStatusValue } from '@/types/api';

export const colors = {
  primary: '#EA580C',
  onPrimary: '#FFFFFF',
  primarySoft: '#FFEDD5',
  accent: '#1D4ED8',
  accentSoft: '#DBEAFE',
  success: '#059669',
  successSoft: '#D1FAE5',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  gold: '#F59E0B',
  background: '#FFF7ED',
  card: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#64748B',
  borderWarm: '#FED7AA',
  border: '#F1F5F9',
} as const;

export const gradients = {
  primary: ['#EA580C', '#F97316'] as const,
};

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const radius = { sm: 8, md: 12, lg: 16, full: 999 } as const;

export const shadow = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
} as const;

export type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

export const toneColors: Record<Tone, { fg: string; bg: string }> = {
  primary: { fg: colors.primary, bg: colors.primarySoft },
  accent: { fg: colors.accent, bg: colors.accentSoft },
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  neutral: { fg: colors.textMuted, bg: colors.border },
};

export const statusMeta: Record<
  CleaningStatusValue,
  { label: string; tone: Tone; icon: 'clock-outline' | 'water' | 'check-circle-outline' }
> = {
  waiting: { label: 'Waiting', tone: 'warning', icon: 'clock-outline' },
  cleaning: { label: 'In Progress', tone: 'primary', icon: 'water' },
  completed: { label: 'Completed', tone: 'success', icon: 'check-circle-outline' },
};
```

Note: `types/api.ts` does not exist yet — create it in the same commit (Task 3 content) **or** reorder: implement Task 3 Step 1 first, then this file. Recommended execution order for an agent: do Task 3 Step 1, then Task 2, then verify+commit both together. (Tasks listed separately for reviewability.)

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0 (requires `types/api.ts` from Task 3), `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add constants/theme.ts types/api.ts && git commit -m "feat: CarsGlow design tokens + API data contracts"
```

---

### Task 3: Data contracts — `types/api.ts` + `services/contracts.ts`

**Files:**
- Create: `types/api.ts`
- Create: `services/contracts.ts`

- [ ] **Step 1: Create `types/api.ts`:**

```ts
export type Role = 'owner' | 'cleaner' | 'society_admin';
export type VehicleType = 'sedan' | 'suv' | 'hatchback' | 'bike';
export type CleaningStatusValue = 'waiting' | 'cleaning' | 'completed';
export type ServiceStatus = 'completed' | 'missed';
export type NotificationType = 'arrival' | 'completed' | 'photos' | 'billing' | 'general';
export type TimeSlot = '6-8 AM' | '8-10 AM' | '4-6 PM';

export interface ApiError {
  code: string;
  message: string;
}

export type ApiResult<T> = { data: T; error?: never } | { data?: never; error: ApiError };

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  avatarInitials: string;
  societyId: string;
  societyName: string;
}

export interface Session {
  token: string;
  user: User;
}

export interface SignupInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface Vehicle {
  id: string;
  ownerId: string;
  name: string;
  registrationNumber: string;
  type: VehicleType;
  societyName: string;
  parkingSlot: string;
  healthScore: number;
}

export interface NewVehicleInput {
  type: VehicleType;
  registrationNumber: string;
  name?: string;
  societyName: string;
  parkingSlot: string;
}

export interface Cleaner {
  id: string;
  name: string;
  rating: number;
  phone: string;
}

export interface CleaningStep {
  label: string;
  time: string;
  done: boolean;
}

export interface CleaningJob {
  id: string;
  vehicleId: string;
  status: CleaningStatusValue;
  progress: number;
  cleaner: Cleaner;
  startTime: string;
  estimatedEnd: string;
  services: string[];
  steps: CleaningStep[];
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  pricePerMonthInr: number;
  popular: boolean;
  features: string[];
}

export interface UserSubscription {
  planId: string;
  planName: string;
  pricePerMonthInr: number;
  active: boolean;
  daysRemaining: number;
  features: string[];
}

export interface ServiceRecord {
  id: string;
  vehicleId: string;
  dateIso: string;
  time: string;
  type: string;
  status: ServiceStatus;
  rating: number; // 0 = not yet rated
  cleanerName: string;
}

export interface ComplaintIssue {
  id: string;
  label: string;
  icon: string; // MaterialCommunityIcons name
}

export interface ComplaintInput {
  issueId: string;
  description: string;
  vehicleId: string;
}

export interface Complaint {
  id: string;
  issueId: string;
  description: string;
  vehicleId: string;
  createdAtIso: string;
  status: 'open' | 'resolved';
}

export interface RatingSubmission {
  serviceId: string;
  stars: number; // 1..5
  tags: string[];
  comment?: string;
}

export interface MonthlyStats {
  nextCleanTime: string;
  nextCleanDay: string;
  avgRating: number;
  washesThisMonth: number;
  missedThisMonth: number;
  streakDays: number;
}

export interface WashPhotoSet {
  id: string;
  serviceId: string;
  beforeUrl: string;
  afterUrl: string;
  takenAtIso: string;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAtIso: string;
  read: boolean;
  serviceId?: string;
}

export interface ScheduleState {
  preferredSlot: TimeSlot;
  pausedFromIso?: string;
  pausedUntilIso?: string;
  isPaused: boolean;
}
```

- [ ] **Step 2: Create `services/contracts.ts`:**

```ts
import type {
  ApiResult,
  AppNotification,
  CleaningJob,
  Complaint,
  ComplaintInput,
  ComplaintIssue,
  MonthlyStats,
  NewVehicleInput,
  RatingSubmission,
  ScheduleState,
  ServiceRecord,
  Session,
  SignupInput,
  SubscriptionPlan,
  TimeSlot,
  UserSubscription,
  Vehicle,
  WashPhotoSet,
} from '@/types/api';

export interface AuthService {
  login(email: string, password: string): Promise<ApiResult<Session>>;
  signup(input: SignupInput): Promise<ApiResult<Session>>;
  logout(): Promise<void>;
  restoreSession(): Promise<Session | null>;
}

export interface VehicleService {
  list(): Promise<ApiResult<Vehicle[]>>;
  add(input: NewVehicleInput): Promise<ApiResult<Vehicle>>;
  remove(vehicleId: string): Promise<ApiResult<true>>;
  getSocieties(): Promise<ApiResult<string[]>>;
}

export interface CleaningService {
  getActiveJob(vehicleId: string): Promise<ApiResult<CleaningJob | null>>;
}

export interface SubscriptionService {
  getPlans(): Promise<ApiResult<SubscriptionPlan[]>>;
  getCurrent(): Promise<ApiResult<UserSubscription | null>>;
  subscribe(planId: string): Promise<ApiResult<UserSubscription>>;
}

export interface HistoryService {
  list(vehicleId?: string): Promise<ApiResult<ServiceRecord[]>>;
  getPhotos(serviceId: string): Promise<ApiResult<WashPhotoSet | null>>;
}

export interface FeedbackService {
  getComplaintIssues(): Promise<ApiResult<ComplaintIssue[]>>;
  submitComplaint(input: ComplaintInput): Promise<ApiResult<Complaint>>;
  submitRating(input: RatingSubmission): Promise<ApiResult<true>>;
}

export interface StatsService {
  getMonthlyStats(): Promise<ApiResult<MonthlyStats>>;
}

export interface NotificationService {
  list(): Promise<ApiResult<AppNotification[]>>;
  markRead(id: string): Promise<ApiResult<true>>;
  markAllRead(): Promise<ApiResult<true>>;
  unreadCount(): Promise<ApiResult<number>>;
}

export interface ScheduleService {
  get(): Promise<ApiResult<ScheduleState>>;
  pause(fromIso: string, untilIso: string): Promise<ApiResult<ScheduleState>>;
  resume(): Promise<ApiResult<ScheduleState>>;
  setPreferredSlot(slot: TimeSlot): Promise<ApiResult<ScheduleState>>;
}
```

- [ ] **Step 3: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 4: Commit** (combined with Task 2 if executed together):

```bash
git add services/contracts.ts && git commit -m "feat: service interface contracts"
```

---

### Task 4: Mock data layer — seed, store, services, factory

**Files:**
- Create: `services/mock/seed.ts`
- Create: `services/mock/store.ts`
- Create: `services/mock/services.ts`
- Create: `services/index.ts`

- [ ] **Step 1: Create `services/mock/seed.ts`:**

```ts
import type {
  AppNotification,
  CleaningJob,
  ComplaintIssue,
  MonthlyStats,
  ScheduleState,
  ServiceRecord,
  SubscriptionPlan,
  User,
  UserSubscription,
  Vehicle,
  WashPhotoSet,
} from '@/types/api';

export const seedUser: User = {
  id: 'usr-001',
  name: 'Aarav Kapoor',
  email: 'aarav.kapoor@example.com',
  phone: '+91 98200 12345',
  role: 'owner',
  avatarInitials: 'AK',
  societyId: 'soc-001',
  societyName: 'Prestige Towers',
};

export const societies = [
  'Prestige Towers',
  'Royal Palms',
  'Green Valley Enclave',
  'Sunrise Heights',
  'Lake View Residency',
  'Palm Springs',
];

export const seedVehicles: Vehicle[] = [
  {
    id: 'veh-001',
    ownerId: 'usr-001',
    name: 'BMW 5 Series',
    registrationNumber: 'MH 02 AB 1234',
    type: 'sedan',
    societyName: 'Prestige Towers',
    parkingSlot: 'B2-045',
    healthScore: 92,
  },
  {
    id: 'veh-002',
    ownerId: 'usr-001',
    name: 'Hyundai Creta',
    registrationNumber: 'MH 02 CD 5678',
    type: 'suv',
    societyName: 'Prestige Towers',
    parkingSlot: 'B1-012',
    healthScore: 88,
  },
];

export const seedJob: CleaningJob = {
  id: 'job-001',
  vehicleId: 'veh-001',
  status: 'cleaning',
  progress: 68,
  cleaner: { id: 'cln-001', name: 'Rajesh Kumar', rating: 4.8, phone: '+91 99300 55667' },
  startTime: '07:15 AM',
  estimatedEnd: '07:45 AM',
  services: ['Exterior Wash', 'Tire Shine', 'Window Clean'],
  steps: [
    { label: 'Assigned', time: '07:10 AM', done: true },
    { label: 'Arrived', time: '07:15 AM', done: true },
    { label: 'Cleaning', time: '07:18 AM', done: true },
    { label: 'Finishing', time: '~07:40 AM', done: false },
    { label: 'Completed', time: '~07:45 AM', done: false },
  ],
};

export const seedPlans: SubscriptionPlan[] = [
  {
    id: 'basic',
    name: 'Daily Shield',
    pricePerMonthInr: 499,
    popular: false,
    features: ['Daily exterior wash', 'Basic cleaning supplies', 'Before & after photos', 'Scheduled timing'],
  },
  {
    id: 'premium',
    name: 'Premium Shield',
    pricePerMonthInr: 999,
    popular: true,
    features: [
      'Daily exterior wash',
      'Weekly interior vacuum',
      'Tire shine included',
      'Before & after photos',
      'Priority scheduling',
      'Dedicated cleaner',
    ],
  },
  {
    id: 'elite',
    name: 'Elite Shield',
    pricePerMonthInr: 1499,
    popular: false,
    features: [
      'Daily full service',
      'Weekly deep interior',
      'Tire & alloy treatment',
      'Before & after photos',
      'On-demand scheduling',
      'Dedicated premium cleaner',
      'Monthly ceramic coating',
    ],
  },
];

export const seedSubscription: UserSubscription = {
  planId: 'premium',
  planName: 'Premium Shield',
  pricePerMonthInr: 999,
  active: true,
  daysRemaining: 18,
  features: seedPlans[1].features,
};

export const seedHistory: ServiceRecord[] = [
  { id: 'svc-001', vehicleId: 'veh-001', dateIso: '2026-06-10', time: '07:30 AM', type: 'Exterior Wash', status: 'completed', rating: 0, cleanerName: 'Rajesh Kumar' },
  { id: 'svc-002', vehicleId: 'veh-001', dateIso: '2026-06-09', time: '07:25 AM', type: 'Full Service', status: 'completed', rating: 4, cleanerName: 'Rajesh Kumar' },
  { id: 'svc-003', vehicleId: 'veh-002', dateIso: '2026-06-08', time: '07:40 AM', type: 'Exterior Wash', status: 'completed', rating: 5, cleanerName: 'Amit Sharma' },
  { id: 'svc-004', vehicleId: 'veh-001', dateIso: '2026-06-07', time: '07:20 AM', type: 'Interior Clean', status: 'completed', rating: 4, cleanerName: 'Rajesh Kumar' },
  { id: 'svc-005', vehicleId: 'veh-001', dateIso: '2026-06-06', time: '07:35 AM', type: 'Exterior Wash', status: 'missed', rating: 0, cleanerName: 'Rajesh Kumar' },
  { id: 'svc-006', vehicleId: 'veh-002', dateIso: '2026-06-05', time: '07:30 AM', type: 'Full Service', status: 'completed', rating: 5, cleanerName: 'Amit Sharma' },
];

export const seedPhotoSets: WashPhotoSet[] = seedHistory
  .filter((r) => r.status === 'completed')
  .map((r) => ({
    id: `photo-${r.id}`,
    serviceId: r.id,
    beforeUrl: `https://picsum.photos/seed/${r.id}-before/640/480`,
    afterUrl: `https://picsum.photos/seed/${r.id}-after/640/480`,
    takenAtIso: r.dateIso,
  }));

export const complaintIssues: ComplaintIssue[] = [
  { id: 'missed', label: 'Cleaning was missed', icon: 'clock-alert-outline' },
  { id: 'quality', label: 'Poor cleaning quality', icon: 'alert-circle-outline' },
  { id: 'late', label: 'Cleaner arrived late', icon: 'timer-sand' },
  { id: 'damage', label: 'Vehicle damage reported', icon: 'shield-alert-outline' },
  { id: 'behavior', label: 'Unprofessional behavior', icon: 'account-alert-outline' },
  { id: 'other', label: 'Other issue', icon: 'help-circle-outline' },
];

export const seedNotifications: AppNotification[] = [
  { id: 'ntf-001', type: 'arrival', title: 'Rajesh has arrived', body: 'Your cleaner has arrived at Prestige Towers parking B2-045.', createdAtIso: '2026-06-11T07:15:00', read: false },
  { id: 'ntf-002', type: 'photos', title: 'Wash photos ready', body: 'Before & after photos for your BMW 5 Series are ready to view.', createdAtIso: '2026-06-10T07:50:00', read: false, serviceId: 'svc-001' },
  { id: 'ntf-003', type: 'completed', title: 'Cleaning completed', body: 'Exterior wash for MH 02 AB 1234 was completed at 07:45 AM.', createdAtIso: '2026-06-10T07:46:00', read: true, serviceId: 'svc-001' },
  { id: 'ntf-004', type: 'billing', title: 'Renewal reminder', body: 'Your Premium Shield plan renews in 18 days. ₹999/month.', createdAtIso: '2026-06-08T10:00:00', read: true },
];

export const seedStats: MonthlyStats = {
  nextCleanTime: '7:15 AM',
  nextCleanDay: 'Tomorrow',
  avgRating: 4.8,
  washesThisMonth: 22,
  missedThisMonth: 3,
  streakDays: 8,
};

export const seedSchedule: ScheduleState = {
  preferredSlot: '6-8 AM',
  isPaused: false,
};
```

- [ ] **Step 2: Create `services/mock/store.ts`:**

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  ApiError,
  ApiResult,
  AppNotification,
  CleaningJob,
  Complaint,
  ScheduleState,
  ServiceRecord,
  UserSubscription,
  Vehicle,
  WashPhotoSet,
} from '@/types/api';
import {
  seedHistory,
  seedJob,
  seedNotifications,
  seedPhotoSets,
  seedSchedule,
  seedSubscription,
  seedVehicles,
} from './seed';

const DB_KEY = 'carsglow_mock_db_v1';

export interface MockDb {
  vehicles: Vehicle[];
  job: CleaningJob | null;
  subscription: UserSubscription | null;
  history: ServiceRecord[];
  photoSets: WashPhotoSet[];
  complaints: Complaint[];
  notifications: AppNotification[];
  schedule: ScheduleState;
}

function freshDb(): MockDb {
  return {
    vehicles: [...seedVehicles],
    job: { ...seedJob },
    subscription: { ...seedSubscription },
    history: [...seedHistory],
    photoSets: [...seedPhotoSets],
    complaints: [],
    notifications: [...seedNotifications],
    schedule: { ...seedSchedule },
  };
}

let cache: MockDb | null = null;

export async function getDb(): Promise<MockDb> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(DB_KEY);
    cache = raw ? (JSON.parse(raw) as MockDb) : freshDb();
  } catch {
    cache = freshDb();
  }
  return cache;
}

export async function mutateDb(fn: (db: MockDb) => void): Promise<MockDb> {
  const db = await getDb();
  fn(db);
  await AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
  return db;
}

export async function resetDb(): Promise<void> {
  cache = null;
  await AsyncStorage.removeItem(DB_KEY);
}

export function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}

export function ok<T>(data: T): ApiResult<T> {
  return { data };
}

export function fail<T>(code: string, message: string): ApiResult<T> {
  const error: ApiError = { code, message };
  return { error };
}
```

- [ ] **Step 3: Create `services/mock/services.ts`** (implements every contract):

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AuthService,
  CleaningService,
  FeedbackService,
  HistoryService,
  NotificationService,
  ScheduleService,
  StatsService,
  SubscriptionService,
  VehicleService,
} from '@/services/contracts';
import type { Session, User, Vehicle } from '@/types/api';
import { complaintIssues, seedPlans, seedStats, seedUser, societies } from './seed';
import { delay, fail, getDb, mutateDb, ok } from './store';

const TOKEN_KEY = 'carsglow_token';
const USER_KEY = 'carsglow_user';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

function initialsOf(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export const mockAuthService: AuthService = {
  async login(email, password) {
    await delay();
    if (!EMAIL_RE.test(email)) return fail('invalid_email', 'Enter a valid email address.');
    if (password.length < 6) return fail('weak_password', 'Password must be at least 6 characters.');
    const user: User = { ...seedUser, email };
    const session: Session = { token: `mock-${Date.now()}`, user };
    await AsyncStorage.setItem(TOKEN_KEY, session.token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    return ok(session);
  },
  async signup(input) {
    await delay();
    if (!input.name.trim()) return fail('invalid_name', 'Enter your name.');
    if (!EMAIL_RE.test(input.email)) return fail('invalid_email', 'Enter a valid email address.');
    if (input.phone.replace(/\D/g, '').length < 10) return fail('invalid_phone', 'Enter a valid 10-digit mobile number.');
    if (input.password.length < 6) return fail('weak_password', 'Password must be at least 6 characters.');
    const user: User = {
      ...seedUser,
      id: `usr-${Date.now()}`,
      name: input.name.trim(),
      email: input.email,
      phone: input.phone,
      avatarInitials: initialsOf(input.name),
    };
    const session: Session = { token: `mock-${Date.now()}`, user };
    await AsyncStorage.setItem(TOKEN_KEY, session.token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    return ok(session);
  },
  async logout() {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
  },
  async restoreSession() {
    const [token, rawUser] = await Promise.all([
      AsyncStorage.getItem(TOKEN_KEY),
      AsyncStorage.getItem(USER_KEY),
    ]);
    if (!token || !rawUser) return null;
    try {
      return { token, user: JSON.parse(rawUser) as User };
    } catch {
      return null;
    }
  },
};

export const mockVehicleService: VehicleService = {
  async list() {
    await delay();
    const db = await getDb();
    return ok(db.vehicles);
  },
  async add(input) {
    await delay();
    if (input.registrationNumber.trim().length < 4) {
      return fail('invalid_registration', 'Enter a valid registration number.');
    }
    const vehicle: Vehicle = {
      id: `veh-${Date.now()}`,
      ownerId: seedUser.id,
      name: input.name?.trim() || input.registrationNumber.toUpperCase(),
      registrationNumber: input.registrationNumber.toUpperCase(),
      type: input.type,
      societyName: input.societyName,
      parkingSlot: input.parkingSlot,
      healthScore: 80,
    };
    await mutateDb((db) => {
      db.vehicles.push(vehicle);
    });
    return ok(vehicle);
  },
  async remove(vehicleId) {
    await delay();
    await mutateDb((db) => {
      db.vehicles = db.vehicles.filter((v) => v.id !== vehicleId);
    });
    return ok(true as const);
  },
  async getSocieties() {
    await delay();
    return ok(societies);
  },
};

export const mockCleaningService: CleaningService = {
  async getActiveJob(vehicleId) {
    await delay();
    const db = await getDb();
    return ok(db.job && db.job.vehicleId === vehicleId ? db.job : null);
  },
};

export const mockSubscriptionService: SubscriptionService = {
  async getPlans() {
    await delay();
    return ok(seedPlans);
  },
  async getCurrent() {
    await delay();
    const db = await getDb();
    return ok(db.subscription);
  },
  async subscribe(planId) {
    await delay();
    const plan = seedPlans.find((p) => p.id === planId);
    if (!plan) return fail('unknown_plan', 'That plan is not available.');
    const sub = {
      planId: plan.id,
      planName: plan.name,
      pricePerMonthInr: plan.pricePerMonthInr,
      active: true,
      daysRemaining: 30,
      features: plan.features,
    };
    await mutateDb((db) => {
      db.subscription = sub;
    });
    return ok(sub);
  },
};

export const mockHistoryService: HistoryService = {
  async list(vehicleId) {
    await delay();
    const db = await getDb();
    const records = vehicleId ? db.history.filter((r) => r.vehicleId === vehicleId) : db.history;
    return ok([...records].sort((a, b) => (a.dateIso < b.dateIso ? 1 : -1)));
  },
  async getPhotos(serviceId) {
    await delay();
    const db = await getDb();
    return ok(db.photoSets.find((p) => p.serviceId === serviceId) ?? null);
  },
};

export const mockFeedbackService: FeedbackService = {
  async getComplaintIssues() {
    await delay();
    return ok(complaintIssues);
  },
  async submitComplaint(input) {
    await delay();
    if (!input.issueId) return fail('missing_issue', 'Select an issue type.');
    const complaint = {
      id: `cmp-${Date.now()}`,
      issueId: input.issueId,
      description: input.description,
      vehicleId: input.vehicleId,
      createdAtIso: new Date().toISOString(),
      status: 'open' as const,
    };
    await mutateDb((db) => {
      db.complaints.push(complaint);
    });
    return ok(complaint);
  },
  async submitRating(input) {
    await delay();
    if (input.stars < 1 || input.stars > 5) return fail('invalid_stars', 'Pick a rating from 1 to 5 stars.');
    await mutateDb((db) => {
      const record = db.history.find((r) => r.id === input.serviceId);
      if (record) record.rating = input.stars;
    });
    return ok(true as const);
  },
};

export const mockStatsService: StatsService = {
  async getMonthlyStats() {
    await delay();
    return ok(seedStats);
  },
};

export const mockNotificationService: NotificationService = {
  async list() {
    await delay();
    const db = await getDb();
    return ok([...db.notifications].sort((a, b) => (a.createdAtIso < b.createdAtIso ? 1 : -1)));
  },
  async markRead(id) {
    await mutateDb((db) => {
      const n = db.notifications.find((x) => x.id === id);
      if (n) n.read = true;
    });
    return ok(true as const);
  },
  async markAllRead() {
    await delay();
    await mutateDb((db) => {
      db.notifications.forEach((n) => {
        n.read = true;
      });
    });
    return ok(true as const);
  },
  async unreadCount() {
    const db = await getDb();
    return ok(db.notifications.filter((n) => !n.read).length);
  },
};

export const mockScheduleService: ScheduleService = {
  async get() {
    await delay();
    const db = await getDb();
    return ok(db.schedule);
  },
  async pause(fromIso, untilIso) {
    await delay();
    const db = await mutateDb((d) => {
      d.schedule = { ...d.schedule, isPaused: true, pausedFromIso: fromIso, pausedUntilIso: untilIso };
    });
    return ok(db.schedule);
  },
  async resume() {
    await delay();
    const db = await mutateDb((d) => {
      d.schedule = { preferredSlot: d.schedule.preferredSlot, isPaused: false };
    });
    return ok(db.schedule);
  },
  async setPreferredSlot(slot) {
    await delay();
    const db = await mutateDb((d) => {
      d.schedule = { ...d.schedule, preferredSlot: slot };
    });
    return ok(db.schedule);
  },
};
```

- [ ] **Step 4: Create `services/index.ts`** (the only module UI imports services from):

```ts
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
} from './mock/services';

const mode = process.env.EXPO_PUBLIC_API_MODE ?? 'mock';

if (mode !== 'mock') {
  // Real implementations land here later: implement the interfaces in
  // services/contracts.ts with an HTTP client and switch on this flag.
  throw new Error(`EXPO_PUBLIC_API_MODE="${mode}" is not implemented yet — only "mock".`);
}

export const authService = mockAuthService;
export const vehicleService = mockVehicleService;
export const cleaningService = mockCleaningService;
export const subscriptionService = mockSubscriptionService;
export const historyService = mockHistoryService;
export const feedbackService = mockFeedbackService;
export const statsService = mockStatsService;
export const notificationService = mockNotificationService;
export const scheduleService = mockScheduleService;
```

- [ ] **Step 5: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 6: Commit**

```bash
git add services/ && git commit -m "feat: mock service layer with AsyncStorage persistence"
```

---

### Task 5: AuthContext rewrite + `useApi` hook

**Files:**
- Rewrite: `context/AuthContext.tsx`
- Create: `hooks/useApi.ts`
- Note: `service/authService.ts` (old axios file) becomes unused after this task; it is deleted in Task 22.

- [ ] **Step 1: Rewrite `context/AuthContext.tsx`:**

```tsx
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '@/services';
import type { SignupInput, User } from '@/types/api';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  signup: (input: SignupInput) => Promise<string | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authService
      .restoreSession()
      .then((session) => setUser(session?.user ?? null))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      async login(email, password) {
        const res = await authService.login(email, password);
        if (res.error) return res.error.message;
        setUser(res.data.user);
        return null;
      },
      async signup(input) {
        const res = await authService.signup(input);
        if (res.error) return res.error.message;
        setUser(res.data.user);
        return null;
      },
      async logout() {
        await authService.logout();
        setUser(null);
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
```

- [ ] **Step 2: Create `hooks/useApi.ts`:**

```ts
import React, { useCallback, useEffect, useState } from 'react';
import type { ApiResult } from '@/types/api';

export function useApi<T>(call: () => Promise<ApiResult<T>>, deps: React.DependencyList = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await call();
    if (res.error) {
      setError(res.error.message);
    } else {
      setData(res.data);
    }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { data, loading, error, refetch: run };
}
```

- [ ] **Step 3: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean. Note: `app/_layout.tsx` still calls `useAuth()` destructuring `{ user, loading }` — both exist on the new context, so it keeps compiling.

- [ ] **Step 4: Commit**

```bash
git add context/AuthContext.tsx hooks/useApi.ts && git commit -m "feat: typed AuthContext over AuthService + useApi hook"
```

---

### Task 6: Core components (batch 1 — layout, buttons, inputs, feedback)

**Files (all new):**
- `components/Screen.tsx`, `components/AppHeader.tsx`, `components/Card.tsx`, `components/GradientCard.tsx`, `components/PrimaryButton.tsx`, `components/SecondaryButton.tsx`, `components/TextField.tsx`, `components/Badge.tsx`, `components/EmptyState.tsx`, `components/Skeleton.tsx`

These coexist with the old dark components (different filenames) until Task 22 deletes the old ones.

- [ ] **Step 1: Create `components/Screen.tsx`:**

```tsx
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** extra bottom padding so content clears the floating tab bar */
  tabBarClearance?: boolean;
}

export function Screen({ children, scroll = true, padded = true, tabBarClearance = false }: ScreenProps) {
  const padding = { paddingHorizontal: padded ? 20 : 0, paddingBottom: tabBarClearance ? 120 : 32 };
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={padding}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, padding]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
});
```

- [ ] **Step 2: Create `components/AppHeader.tsx`:**

```tsx
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, fonts, radius } from '@/constants/theme';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  backable?: boolean;
  right?: React.ReactNode;
}

export function AppHeader({ title, subtitle, backable = true, right }: AppHeaderProps) {
  const router = useRouter();
  return (
    <View style={styles.row}>
      {backable && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          hitSlop={8}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.text} />
        </Pressable>
      )}
      <View style={styles.titles}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, gap: 12 },
  back: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.8 },
  titles: { flex: 1 },
  title: { fontFamily: fonts.extraBold, fontSize: 22, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 2 },
});
```

- [ ] **Step 3: Create `components/Card.tsx`:**

```tsx
import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadow } from '@/constants/theme';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Card({ children, onPress, style, accessibilityLabel }: CardProps) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
});
```

- [ ] **Step 4: Create `components/GradientCard.tsx`:**

```tsx
import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients, radius, shadow } from '@/constants/theme';

interface GradientCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function GradientCard({ children, onPress, style, accessibilityLabel }: GradientCardProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.wrap, pressed && onPress ? styles.pressed : null]}
    >
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.inner, style]}>
        {children}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, ...shadow.card },
  inner: { borderRadius: radius.lg, padding: 18, overflow: 'hidden' },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.95 },
});
```

- [ ] **Step 5: Create `components/PrimaryButton.tsx`:**

```tsx
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, gradients, radius } from '@/constants/theme';

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}

export function PrimaryButton({ title, onPress, loading, disabled, icon }: PrimaryButtonProps) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed, inactive && styles.disabled]}
    >
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.inner}>
        {loading ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <>
            {icon ? <MaterialCommunityIcons name={icon} size={20} color={colors.onPrimary} /> : null}
            <Text style={styles.label}>{title}</Text>
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.full },
  inner: {
    height: 52,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
  },
  label: { fontFamily: fonts.bold, fontSize: 16, color: colors.onPrimary },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  disabled: { opacity: 0.5 },
});
```

- [ ] **Step 6: Create `components/SecondaryButton.tsx`:**

```tsx
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';

interface SecondaryButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'danger';
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}

export function SecondaryButton({ title, onPress, disabled, tone = 'primary', icon }: SecondaryButtonProps) {
  const fg = tone === 'danger' ? colors.danger : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { borderColor: tone === 'danger' ? colors.dangerSoft : colors.borderWarm },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={20} color={fg} /> : null}
      <Text style={[styles.label, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: radius.full,
    borderWidth: 1.5,
    backgroundColor: colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
  },
  label: { fontFamily: fonts.bold, fontSize: 16 },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  disabled: { opacity: 0.5 },
});
```

- [ ] **Step 7: Create `components/TextField.tsx`:**

```tsx
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string | null;
  helper?: string;
  secure?: boolean;
}

export function TextField({ label, error, helper, secure, ...inputProps }: TextFieldProps) {
  const [hidden, setHidden] = useState(!!secure);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, error ? styles.inputError : null]}>
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={hidden}
          accessibilityLabel={label}
          {...inputProps}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((h) => !h)}
            hitSlop={8}
          >
            <MaterialCommunityIcons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : helper ? (
        <Text style={styles.helper}>{helper}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 16 },
  label: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text, marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 52,
  },
  inputError: { borderColor: colors.danger },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  error: { fontFamily: fonts.regular, fontSize: 12, color: colors.danger, marginTop: 4 },
  helper: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 4 },
});
```

- [ ] **Step 8: Create `components/Badge.tsx`:**

```tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { fonts, radius, toneColors, type Tone } from '@/constants/theme';

interface BadgeProps {
  label: string;
  tone?: Tone;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}

export function Badge({ label, tone = 'neutral', icon }: BadgeProps) {
  const { fg, bg } = toneColors[tone];
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      {icon ? <MaterialCommunityIcons name={icon} size={12} color={fg} /> : null}
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  label: { fontFamily: fonts.semiBold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 },
});
```

- [ ] **Step 9: Create `components/EmptyState.tsx`:**

```tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';

interface EmptyStateProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconWrap}>
        <MaterialCommunityIcons name={icon} size={36} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <PrimaryButton title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { fontFamily: fonts.bold, fontSize: 18, color: colors.text, marginBottom: 6, textAlign: 'center' },
  message: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 21 },
  action: { marginTop: 20, alignSelf: 'stretch' },
});
```

- [ ] **Step 10: Create `components/Skeleton.tsx`:**

```tsx
import React, { useEffect, useRef } from 'react';
import { Animated, type DimensionValue } from 'react-native';
import { radius } from '@/constants/theme';

interface SkeletonProps {
  height: number;
  width?: DimensionValue;
  round?: number;
  style?: object;
}

export function Skeleton({ height, width = '100%', round = radius.md, style }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 600, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ height, width, borderRadius: round, backgroundColor: '#FDE8D7', opacity, marginBottom: 12 }, style]}
    />
  );
}
```

- [ ] **Step 11: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 12: Commit**

```bash
git add components/ && git commit -m "feat: core UI components (layout, buttons, inputs, feedback)"
```

---

### Task 7: Domain components (batch 2)

**Files (all new):**
- `components/StatTile.tsx`, `components/ProgressRing.tsx`, `components/StepIndicator.tsx`, `components/TimelineStep.tsx`, `components/StarRating.tsx`, `components/SelectCard.tsx`, `components/PlanCard.tsx`, `components/VehicleSwitcher.tsx`, `components/PhotoComparePair.tsx`, `components/NotificationRow.tsx`, `components/NotificationBell.tsx`, `components/SlotPicker.tsx`, `components/OnboardingSlide.tsx`

- [ ] **Step 1: Create `components/StatTile.tsx`:**

```tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, toneColors, type Tone } from '@/constants/theme';
import { Card } from '@/components/Card';

interface StatTileProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  value: string;
  sublabel: string;
  tone?: Tone;
  onPress?: () => void;
}

export function StatTile({ icon, label, value, sublabel, tone = 'primary', onPress }: StatTileProps) {
  const { fg, bg } = toneColors[tone];
  return (
    <Card onPress={onPress} style={styles.tile} accessibilityLabel={`${label}: ${value}, ${sublabel}`}>
      <View style={[styles.iconWrap, { backgroundColor: bg }]}>
        <MaterialCommunityIcons name={icon} size={20} color={fg} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.sublabel}>{sublabel}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, minWidth: '45%' },
  iconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  value: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.text, fontVariant: ['tabular-nums'] },
  label: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.text, marginTop: 2 },
  sublabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 1 },
});
```

- [ ] **Step 2: Create `components/ProgressRing.tsx`** (animated SVG ring):

```tsx
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, fonts } from '@/constants/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
  progress: number; // 0..100
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  color?: string;
  onCard?: boolean; // true when rendered on a gradient/colored background
}

export function ProgressRing({
  progress,
  size = 100,
  strokeWidth = 6,
  label,
  sublabel,
  color = colors.primary,
  onCard = false,
}: ProgressRingProps) {
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const animated = useSharedValue(0);

  useEffect(() => {
    animated.value = withTiming(progress, { duration: 600 });
  }, [progress, animated]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animated.value / 100),
  }));

  const track = onCard ? 'rgba(255,255,255,0.3)' : colors.primarySoft;
  const stroke = onCard ? '#FFFFFF' : color;
  const textColor = onCard ? '#FFFFFF' : colors.text;

  return (
    <View
      style={{ width: size, height: size }}
      accessibilityLabel={`Progress ${Math.round(progress)} percent${sublabel ? `, ${sublabel}` : ''}`}
    >
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={strokeWidth} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.label, { color: textColor, fontSize: size / 5 }]}>{label ?? `${Math.round(progress)}%`}</Text>
        {sublabel ? <Text style={[styles.sublabel, { color: textColor }]}>{sublabel}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.extraBold, fontVariant: ['tabular-nums'] },
  sublabel: { fontFamily: fonts.regular, fontSize: 11, opacity: 0.85 },
});
```

- [ ] **Step 3: Create `components/StepIndicator.tsx`:**

```tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';

interface StepIndicatorProps {
  steps: string[];
  current: number; // index of active step
}

export function StepIndicator({ steps, current }: StepIndicatorProps) {
  return (
    <View style={styles.row}>
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={label}>
            {i > 0 && <View style={[styles.line, done || active ? styles.lineDone : null]} />}
            <View style={styles.step}>
              <View style={[styles.dot, done && styles.dotDone, active && styles.dotActive]}>
                {done ? (
                  <MaterialCommunityIcons name="check" size={14} color={colors.onPrimary} />
                ) : (
                  <Text style={[styles.dotNum, active && styles.dotNumActive]}>{i + 1}</Text>
                )}
              </View>
              <Text style={[styles.label, (done || active) && styles.labelActive]}>{label}</Text>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  step: { alignItems: 'center', width: 64 },
  dot: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  dotActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  dotNum: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  dotNumActive: { color: colors.primary },
  label: { fontFamily: fonts.regular, fontSize: 10, color: colors.textMuted, marginTop: 4 },
  labelActive: { fontFamily: fonts.semiBold, color: colors.text },
  line: { flex: 1, height: 2, backgroundColor: colors.border, marginTop: 13, marginHorizontal: -18 },
  lineDone: { backgroundColor: colors.primary },
});
```

- [ ] **Step 4: Create `components/TimelineStep.tsx`:**

```tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';

interface TimelineStepProps {
  label: string;
  time: string;
  done: boolean;
  last?: boolean;
}

export function TimelineStep({ label, time, done, last }: TimelineStepProps) {
  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        <View style={[styles.dot, done && styles.dotDone]}>
          {done ? (
            <MaterialCommunityIcons name="check" size={12} color={colors.onPrimary} />
          ) : (
            <View style={styles.dotInner} />
          )}
        </View>
        {!last && <View style={[styles.line, done && styles.lineDone]} />}
      </View>
      <View style={styles.body}>
        <Text style={[styles.label, done && styles.labelDone]}>{label}</Text>
        <Text style={styles.time}>{time}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  rail: { alignItems: 'center', width: 24 },
  dot: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.primary },
  dotInner: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.textMuted },
  line: { width: 2, flex: 1, minHeight: 28, backgroundColor: colors.border },
  lineDone: { backgroundColor: colors.primary },
  body: { marginLeft: 12, paddingBottom: 24 },
  label: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textMuted },
  labelDone: { color: colors.text },
  time: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
```

- [ ] **Step 5: Create `components/StarRating.tsx`** (display + input modes):

```tsx
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';

interface StarRatingProps {
  value: number;
  onChange?: (stars: number) => void;
  size?: number;
}

export function StarRating({ value, onChange, size = 20 }: StarRatingProps) {
  return (
    <View style={styles.row} accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        const icon = (
          <MaterialCommunityIcons
            name={filled ? 'star' : 'star-outline'}
            size={size}
            color={filled ? colors.gold : colors.textMuted}
          />
        );
        if (!onChange) return <View key={star}>{icon}</View>;
        return (
          <Pressable
            key={star}
            accessibilityRole="button"
            accessibilityLabel={`Rate ${star} star${star > 1 ? 's' : ''}`}
            onPress={() => onChange(star)}
            hitSlop={6}
            style={({ pressed }) => pressed && styles.pressed}
          >
            {icon}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4 },
  pressed: { transform: [{ scale: 1.15 }] },
});
```

- [ ] **Step 6: Create `components/SelectCard.tsx`** (selectable option card for wizard/complaint grids):

```tsx
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius, shadow } from '@/constants/theme';

interface SelectCardProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function SelectCard({ icon, label, selected, onPress }: SelectCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
    >
      <MaterialCommunityIcons name={icon} size={30} color={selected ? colors.primary : colors.textMuted} />
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    paddingVertical: 22,
    gap: 8,
    ...shadow.card,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { transform: [{ scale: 0.97 }] },
  label: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  labelSelected: { color: colors.primary },
});
```

- [ ] **Step 7: Create `components/PlanCard.tsx`:**

```tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import type { SubscriptionPlan } from '@/types/api';

interface PlanCardProps {
  plan: SubscriptionPlan;
  isCurrent: boolean;
  subscribing: boolean;
  onSubscribe: (planId: string) => void;
}

export function PlanCard({ plan, isCurrent, subscribing, onSubscribe }: PlanCardProps) {
  return (
    <Card style={[styles.card, plan.popular ? styles.popular : null]}>
      <View style={styles.head}>
        <Text style={styles.name}>{plan.name}</Text>
        {plan.popular ? <Badge label="Most Popular" tone="primary" icon="fire" /> : null}
      </View>
      <View style={styles.priceRow}>
        <Text style={styles.price}>₹{plan.pricePerMonthInr}</Text>
        <Text style={styles.period}>/month</Text>
      </View>
      <View style={styles.features}>
        {plan.features.map((f) => (
          <View key={f} style={styles.featureRow}>
            <MaterialCommunityIcons name="check-circle" size={16} color={colors.success} />
            <Text style={styles.feature}>{f}</Text>
          </View>
        ))}
      </View>
      {isCurrent ? (
        <SecondaryButton title="Current Plan" onPress={() => {}} disabled icon="check" />
      ) : (
        <PrimaryButton title="Choose Plan" onPress={() => onSubscribe(plan.id)} loading={subscribing} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16 },
  popular: { borderColor: colors.primary, borderWidth: 2, borderRadius: radius.lg },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 8, marginBottom: 12 },
  price: { fontFamily: fonts.extraBold, fontSize: 32, color: colors.primary, fontVariant: ['tabular-nums'] },
  period: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, marginLeft: 2 },
  features: { gap: 8, marginBottom: 16 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  feature: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
});
```

- [ ] **Step 8: Create `components/VehicleSwitcher.tsx`:**

```tsx
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';
import type { Vehicle, VehicleType } from '@/types/api';

const typeIcons: Record<VehicleType, keyof typeof MaterialCommunityIcons.glyphMap> = {
  sedan: 'car-side',
  suv: 'car-estate',
  hatchback: 'car-hatchback',
  bike: 'motorbike',
};

interface VehicleSwitcherProps {
  vehicles: Vehicle[];
  selectedId: string;
  onSelect: (vehicleId: string) => void;
}

export function VehicleSwitcher({ vehicles, selectedId, onSelect }: VehicleSwitcherProps) {
  if (vehicles.length < 2) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {vehicles.map((v) => {
        const selected = v.id === selectedId;
        return (
          <Pressable
            key={v.id}
            accessibilityRole="button"
            accessibilityLabel={`Switch to ${v.name}`}
            accessibilityState={{ selected }}
            onPress={() => onSelect(v.id)}
            style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons
              name={typeIcons[v.type]}
              size={16}
              color={selected ? colors.onPrimary : colors.text}
            />
            <Text style={[styles.label, selected && styles.labelSelected]}>{v.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.card,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderWarm,
    paddingHorizontal: 14,
    height: 40,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { opacity: 0.85 },
  label: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text },
  labelSelected: { color: colors.onPrimary },
});

export { typeIcons };
```

- [ ] **Step 9: Create `components/PhotoComparePair.tsx`:**

```tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { colors, fonts, radius } from '@/constants/theme';
import type { WashPhotoSet } from '@/types/api';

export function PhotoComparePair({ photoSet }: { photoSet: WashPhotoSet }) {
  return (
    <View style={styles.row}>
      <View style={styles.col}>
        <Image
          source={{ uri: photoSet.beforeUrl }}
          style={styles.img}
          contentFit="cover"
          accessibilityLabel="Before cleaning photo"
        />
        <Text style={styles.caption}>Before</Text>
      </View>
      <View style={styles.col}>
        <Image
          source={{ uri: photoSet.afterUrl }}
          style={styles.img}
          contentFit="cover"
          accessibilityLabel="After cleaning photo"
        />
        <Text style={[styles.caption, styles.captionAfter]}>After</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  col: { flex: 1 },
  img: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md, backgroundColor: colors.border },
  caption: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  captionAfter: { color: colors.success },
});
```

- [ ] **Step 10: Create `components/NotificationRow.tsx`:**

```tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts } from '@/constants/theme';
import { Card } from '@/components/Card';
import type { AppNotification, NotificationType } from '@/types/api';
import type { Tone } from '@/constants/theme';
import { toneColors } from '@/constants/theme';

const typeMeta: Record<NotificationType, { icon: keyof typeof MaterialCommunityIcons.glyphMap; tone: Tone }> = {
  arrival: { icon: 'map-marker-check-outline', tone: 'accent' },
  completed: { icon: 'check-circle-outline', tone: 'success' },
  photos: { icon: 'image-multiple-outline', tone: 'primary' },
  billing: { icon: 'currency-inr', tone: 'warning' },
  general: { icon: 'bell-outline', tone: 'neutral' },
};

export function NotificationRow({ notification, onPress }: { notification: AppNotification; onPress: () => void }) {
  const meta = typeMeta[notification.type];
  const { fg, bg } = toneColors[meta.tone];
  return (
    <Card onPress={onPress} style={styles.card} accessibilityLabel={notification.title}>
      <View style={[styles.icon, { backgroundColor: bg }]}>
        <MaterialCommunityIcons name={meta.icon} size={20} color={fg} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, !notification.read && styles.unreadTitle]}>{notification.title}</Text>
        <Text style={styles.text} numberOfLines={2}>
          {notification.body}
        </Text>
      </View>
      {!notification.read && <View style={styles.dot} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
  title: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  unreadTitle: { fontFamily: fonts.bold },
  text: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2, lineHeight: 17 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
});
```

- [ ] **Step 11: Create `components/NotificationBell.tsx`:**

```tsx
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';

export function NotificationBell({ unread, onPress }: { unread: number; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      hitSlop={8}
    >
      <MaterialCommunityIcons name="bell-outline" size={22} color={colors.text} />
      {unread > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.85 },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 9, color: colors.onPrimary },
});
```

- [ ] **Step 12: Create `components/SlotPicker.tsx`:**

```tsx
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/constants/theme';
import type { TimeSlot } from '@/types/api';

const SLOTS: TimeSlot[] = ['6-8 AM', '8-10 AM', '4-6 PM'];

export function SlotPicker({ value, onChange }: { value: TimeSlot; onChange: (slot: TimeSlot) => void }) {
  return (
    <View style={styles.row}>
      {SLOTS.map((slot) => {
        const selected = slot === value;
        return (
          <Pressable
            key={slot}
            accessibilityRole="button"
            accessibilityLabel={`Time slot ${slot}`}
            accessibilityState={{ selected }}
            onPress={() => onChange(slot)}
            style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{slot}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.85 },
  label: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted },
  labelSelected: { color: colors.primary },
});
```

- [ ] **Step 13: Create `components/OnboardingSlide.tsx`:**

```tsx
import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/constants/theme';

interface OnboardingSlideProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  body: string;
}

export function OnboardingSlide({ icon, title, body }: OnboardingSlideProps) {
  const { width } = useWindowDimensions();
  return (
    <View style={[styles.slide, { width }]}>
      <View style={styles.iconWrap}>
        <MaterialCommunityIcons name={icon} size={64} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  iconWrap: {
    width: 140,
    height: 140,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  title: { fontFamily: fonts.extraBold, fontSize: 26, color: colors.text, textAlign: 'center', marginBottom: 12 },
  body: { fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 23 },
});
```

- [ ] **Step 14: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 15: Commit**

```bash
git add components/ && git commit -m "feat: domain components (stats, ring, wizard, rating, plans, notifications)"
```

---

### Task 8: Root layout, redirect gate, onboarding carousel

**Files:**
- Rewrite: `app/_layout.tsx`
- Rewrite: `app/index.tsx`
- Create: `app/onboarding.tsx`

- [ ] **Step 1: Rewrite `app/_layout.tsx`** (fonts, light status bar, auth-gated stacks):

```tsx
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/context/AuthContext';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      {!user ? (
        <>
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(auth)" />
        </>
      ) : (
        <>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="cleaning-status" />
          <Stack.Screen name="rating" />
          <Stack.Screen name="complaint" />
          <Stack.Screen name="photos" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="schedule" />
        </>
      )}
    </Stack>
  );
}

export default function Layout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <RootNavigator />
      <StatusBar style="dark" />
    </AuthProvider>
  );
}
```

Also delete the `unstable_settings` export that exists in the current file (it anchors to `(tabs)` which breaks the unauthenticated tree).

- [ ] **Step 2: Rewrite `app/index.tsx`** (redirect gate):

```tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';

const ONBOARDED_KEY = 'carsglow_onboarded';

export default function Index() {
  const { user } = useAuth();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDED_KEY).then((v) => setOnboarded(v === '1'));
  }, []);

  if (onboarded === null) return null;
  if (user) return <Redirect href="/(tabs)" />;
  if (!onboarded) return <Redirect href="/onboarding" />;
  return <Redirect href="/(auth)/login" />;
}
```

- [ ] **Step 3: Create `app/onboarding.tsx`:**

```tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OnboardingSlide } from '@/components/OnboardingSlide';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, fonts, radius } from '@/constants/theme';

const SLIDES = [
  {
    icon: 'shield-check' as const,
    title: 'Verified Cleaners You Can Trust',
    body: 'Every CarsGlow partner is background-verified, trained, and carries an ID badge. The same professional, every day.',
  },
  {
    icon: 'map-marker-radius' as const,
    title: 'Track Every Wash, Live',
    body: 'Watch progress in real time and get before & after photos of every clean — right on your phone.',
  },
  {
    icon: 'car-wash' as const,
    title: 'Daily Shine, At Your Doorstep',
    body: 'Plans from ₹499/month. Your car cleaned every morning in your society parking, before you even wake up.',
  },
];

const ONBOARDED_KEY = 'carsglow_onboarded';

export default function Onboarding() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const last = page === SLIDES.length - 1;

  const finish = async () => {
    await AsyncStorage.setItem(ONBOARDED_KEY, '1');
    router.replace('/(auth)/login');
  };

  const next = () => {
    if (last) {
      finish();
    } else {
      scrollRef.current?.scrollTo({ x: width * (page + 1), animated: true });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topRow}>
        <Text style={styles.brand}>CarsGlow</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Skip onboarding" onPress={finish} hitSlop={8}>
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={styles.flex}
      >
        {SLIDES.map((s) => (
          <OnboardingSlide key={s.title} icon={s.icon} title={s.title} body={s.body} />
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
        ))}
      </View>
      <View style={styles.cta}>
        <PrimaryButton title={last ? 'Get Started' : 'Next'} onPress={next} icon={last ? 'arrow-right' : undefined} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20 },
  brand: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.primary },
  skip: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textMuted, padding: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 20 },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.borderWarm },
  dotActive: { width: 24, backgroundColor: colors.primary },
  cta: { paddingHorizontal: 20, paddingBottom: 16 },
});
```

- [ ] **Step 4: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 5: Commit**

```bash
git add app/_layout.tsx app/index.tsx app/onboarding.tsx && git commit -m "feat: root layout with fonts, redirect gate, onboarding carousel"
```

---

### Task 9: Auth screens — login + signup

**Files:**
- Rewrite: `app/(auth)/_layout.tsx`, `app/(auth)/login.tsx`, `app/(auth)/signup.tsx`

- [ ] **Step 1: Rewrite `app/(auth)/_layout.tsx`:**

```tsx
import { Stack } from 'expo-router';

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

- [ ] **Step 2: Rewrite `app/(auth)/login.tsx`:**

```tsx
import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, radius } from '@/constants/theme';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validateEmail = () => setEmailError(EMAIL_RE.test(email) ? null : 'Enter a valid email address.');
  const validatePassword = () => setPasswordError(password.length >= 6 ? null : 'At least 6 characters.');

  const submit = async () => {
    validateEmail();
    validatePassword();
    if (!EMAIL_RE.test(email) || password.length < 6) return;
    setSubmitting(true);
    setFormError(null);
    const err = await login(email, password);
    setSubmitting(false);
    if (err) {
      setFormError(err);
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <View style={styles.hero}>
          <View style={styles.logo}>
            <MaterialCommunityIcons name="car-wash" size={36} color={colors.onPrimary} />
          </View>
          <Text style={styles.brand}>CarsGlow</Text>
          <Text style={styles.tagline}>Daily doorstep car care</Text>
        </View>

        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          onBlur={validateEmail}
          error={emailError}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={setPassword}
          onBlur={validatePassword}
          error={passwordError}
          placeholder="••••••"
          secure
          autoComplete="password"
          textContentType="password"
        />

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <PrimaryButton title="Log In" onPress={submit} loading={submitting} />

        <View style={styles.switchRow}>
          <Text style={styles.switchText}>New to CarsGlow? </Text>
          <Link href="/(auth)/signup" style={styles.switchLink}>
            Create account
          </Link>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, justifyContent: 'center' },
  hero: { alignItems: 'center', marginBottom: 36 },
  logo: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brand: { fontFamily: fonts.extraBold, fontSize: 28, color: colors.text },
  tagline: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, marginTop: 4 },
  formError: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginBottom: 12, textAlign: 'center' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  switchLink: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
});
```

- [ ] **Step 3: Rewrite `app/(auth)/signup.tsx`:**

```tsx
import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { TextField } from '@/components/TextField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts } from '@/constants/theme';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function Signup() {
  const router = useRouter();
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const next: Record<string, string | null> = {
      name: name.trim() ? null : 'Enter your name.',
      email: EMAIL_RE.test(email) ? null : 'Enter a valid email address.',
      phone: phone.replace(/\D/g, '').length >= 10 ? null : 'Enter a valid 10-digit mobile number.',
      password: password.length >= 6 ? null : 'At least 6 characters.',
    };
    setErrors(next);
    return Object.values(next).every((v) => v === null);
  };

  const submit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    setFormError(null);
    const err = await signup({ name, email, phone, password });
    setSubmitting(false);
    if (err) {
      setFormError(err);
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <Screen>
      <AppHeader title="Create Account" subtitle="Join CarsGlow in under a minute" />
      <TextField
        label="Full Name"
        value={name}
        onChangeText={setName}
        error={errors.name}
        placeholder="Aarav Kapoor"
        autoComplete="name"
        textContentType="name"
      />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <TextField
        label="Mobile Number"
        value={phone}
        onChangeText={setPhone}
        error={errors.phone}
        placeholder="+91 98xxx xxxxx"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        helper="Minimum 6 characters"
        placeholder="••••••"
        secure
        autoComplete="new-password"
        textContentType="newPassword"
      />

      {formError ? <Text style={styles.formError}>{formError}</Text> : null}

      <PrimaryButton title="Create Account" onPress={submit} loading={submitting} />

      <View style={styles.switchRow}>
        <Text style={styles.switchText}>Already have an account? </Text>
        <Link href="/(auth)/login" style={styles.switchLink}>
          Log in
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  formError: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginBottom: 12, textAlign: 'center' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  switchLink: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
});
```

- [ ] **Step 4: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 5: Commit**

```bash
git add "app/(auth)" && git commit -m "feat: login and signup screens with inline validation"
```

---

### Task 10: Tab bar — `app/(tabs)/_layout.tsx`

**Files:**
- Rewrite: `app/(tabs)/_layout.tsx`
- Create placeholders are NOT needed: `plans.tsx` and `history.tsx` don't exist yet, and expo-router warns at runtime for missing screens but type-check stays clean. To keep the app runnable after this task, create the two screens in Tasks 14–15 immediately after — or accept the warning until then.

- [ ] **Step 1: Rewrite `app/(tabs)/_layout.tsx`:**

```tsx
import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius, shadow } from '@/constants/theme';

function tabIcon(name: keyof typeof MaterialCommunityIcons.glyphMap, outline: keyof typeof MaterialCommunityIcons.glyphMap) {
  return ({ color, focused }: { color: string; focused: boolean }) => (
    <MaterialCommunityIcons name={focused ? name : outline} size={24} color={color} />
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: styles.bar,
        tabBarLabelStyle: styles.label,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: tabIcon('home-variant', 'home-variant-outline') }}
      />
      <Tabs.Screen
        name="plans"
        options={{ title: 'Plans', tabBarIcon: tabIcon('shield-star', 'shield-star-outline') }}
      />
      <Tabs.Screen
        name="add-car"
        options={{
          title: '',
          tabBarIcon: () => null,
          tabBarButton: (props) => (
            <View style={styles.centerWrapper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add vehicle"
                onPress={props.onPress as never}
                style={({ pressed }) => [styles.centerButton, pressed && styles.centerPressed]}
              >
                <MaterialCommunityIcons name="plus" size={30} color={colors.onPrimary} />
              </Pressable>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: 'History', tabBarIcon: tabIcon('history', 'history') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: tabIcon('account', 'account-outline') }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    height: 84,
    paddingTop: 8,
  },
  label: { fontFamily: fonts.semiBold, fontSize: 11 },
  centerWrapper: { flex: 1, alignItems: 'center' },
  centerButton: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
    borderWidth: 4,
    borderColor: colors.background,
    ...shadow.card,
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    elevation: 6,
  },
  centerPressed: { transform: [{ scale: 0.94 }] },
});
```

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add "app/(tabs)/_layout.tsx" && git commit -m "feat: light-theme tab bar with center add-vehicle FAB"
```

---

### Task 11: Home dashboard — `app/(tabs)/index.tsx`

**Files:**
- Rewrite: `app/(tabs)/index.tsx`

- [ ] **Step 1: Rewrite `app/(tabs)/index.tsx`:**

```tsx
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Card } from '@/components/Card';
import { GradientCard } from '@/components/GradientCard';
import { Badge } from '@/components/Badge';
import { ProgressRing } from '@/components/ProgressRing';
import { StatTile } from '@/components/StatTile';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { VehicleSwitcher } from '@/components/VehicleSwitcher';
import { NotificationBell } from '@/components/NotificationBell';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import {
  cleaningService,
  historyService,
  notificationService,
  scheduleService,
  statsService,
  vehicleService,
} from '@/services';
import { colors, fonts, statusMeta } from '@/constants/theme';

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const vehicles = useApi(() => vehicleService.list());
  const stats = useApi(() => statsService.getMonthlyStats());
  const schedule = useApi(() => scheduleService.get());
  const unread = useApi(() => notificationService.unreadCount());
  const job = useApi(
    () => (selectedId ? cleaningService.getActiveJob(selectedId) : Promise.resolve({ data: null })),
    [selectedId]
  );
  const recent = useApi(
    () => (selectedId ? historyService.list(selectedId) : Promise.resolve({ data: [] })),
    [selectedId]
  );

  useEffect(() => {
    const list = vehicles.data;
    if (list && list.length > 0 && (!selectedId || !list.some((v) => v.id === selectedId))) {
      setSelectedId(list[0].id);
    }
  }, [vehicles.data, selectedId]);

  useFocusEffect(
    useCallback(() => {
      unread.refetch();
      vehicles.refetch();
      schedule.refetch();
      recent.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const selected = vehicles.data?.find((v) => v.id === selectedId) ?? null;

  if (vehicles.loading) {
    return (
      <Screen tabBarClearance>
        <Skeleton height={44} style={{ marginTop: 24 }} />
        <Skeleton height={180} />
        <Skeleton height={100} />
        <Skeleton height={100} />
      </Screen>
    );
  }

  if (vehicles.error) {
    return (
      <Screen tabBarClearance>
        <EmptyState
          icon="wifi-off"
          title="Couldn't load your garage"
          message={vehicles.error}
          actionLabel="Retry"
          onAction={vehicles.refetch}
        />
      </Screen>
    );
  }

  if (!vehicles.data || vehicles.data.length === 0) {
    return (
      <Screen tabBarClearance>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greetLabel}>CARSGLOW</Text>
            <Text style={styles.greeting}>Hi {user?.name.split(' ')[0] ?? 'there'}</Text>
          </View>
          <NotificationBell unread={unread.data ?? 0} onPress={() => router.push('/notifications')} />
        </View>
        <EmptyState
          icon="car-outline"
          title="Add your first car"
          message="Tell us about your vehicle and we'll have it shining every morning."
          actionLabel="Add Your Car"
          onAction={() => router.push('/(tabs)/add-car')}
        />
      </Screen>
    );
  }

  const meta = job.data ? statusMeta[job.data.status] : null;

  return (
    <Screen tabBarClearance>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.greetLabel}>CARSGLOW</Text>
          <Text style={styles.greeting}>Hi {user?.name.split(' ')[0] ?? 'there'}</Text>
        </View>
        <NotificationBell unread={unread.data ?? 0} onPress={() => router.push('/notifications')} />
      </View>

      {/* Paused banner */}
      {schedule.data?.isPaused && (
        <Card style={styles.pausedCard} onPress={() => router.push('/schedule')} accessibilityLabel="Service paused, manage schedule">
          <MaterialCommunityIcons name="pause-circle-outline" size={20} color={colors.warning} />
          <Text style={styles.pausedText}>Service paused — tap to manage</Text>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.warning} />
        </Card>
      )}

      {/* Vehicle switcher */}
      <VehicleSwitcher vehicles={vehicles.data} selectedId={selectedId ?? ''} onSelect={setSelectedId} />

      {/* Hero card */}
      {selected && (
        <GradientCard
          onPress={() =>
            router.push({ pathname: '/cleaning-status', params: { vehicleId: selected.id } })
          }
          accessibilityLabel={`${selected.name} cleaning status`}
          style={styles.hero}
        >
          <View style={styles.heroRow}>
            <View style={styles.heroLeft}>
              {meta ? (
                <Badge label={meta.label} tone="neutral" icon={meta.icon} />
              ) : (
                <Badge label="No wash today" tone="neutral" icon="weather-night" />
              )}
              <Text style={styles.heroName}>{selected.name}</Text>
              <Text style={styles.heroPlate}>{selected.registrationNumber}</Text>
              <View style={styles.heroHealthRow}>
                <MaterialCommunityIcons name="star-four-points" size={14} color={colors.onPrimary} />
                <Text style={styles.heroHealth}>Health {selected.healthScore}%</Text>
              </View>
            </View>
            {job.data ? (
              <ProgressRing progress={job.data.progress} size={96} onCard />
            ) : (
              <MaterialCommunityIcons name="car-wash" size={72} color="rgba(255,255,255,0.6)" />
            )}
          </View>
          <View style={styles.heroFooter}>
            <Text style={styles.heroFooterText}>
              {job.data ? `Cleaner: ${job.data.cleaner.name}` : `Next clean ${stats.data?.nextCleanDay ?? ''} ${stats.data?.nextCleanTime ?? ''}`}
            </Text>
            <Text style={styles.heroFooterText}>
              {job.data ? `ETA ${job.data.estimatedEnd} ›` : 'View details ›'}
            </Text>
          </View>
        </GradientCard>
      )}

      {/* Stats grid */}
      <View style={styles.grid}>
        <StatTile icon="clock-outline" label="Next Clean" value={stats.data?.nextCleanTime ?? '—'} sublabel={stats.data?.nextCleanDay ?? ''} tone="accent" />
        <StatTile
          icon="star"
          label="Rating"
          value={`${stats.data?.avgRating ?? '—'}/5`}
          sublabel="Avg. this month"
          tone="warning"
          onPress={() => router.push('/(tabs)/history')}
        />
        <StatTile icon="water" label="This Month" value={`${stats.data?.washesThisMonth ?? '—'}`} sublabel={`${stats.data?.missedThisMonth ?? 0} missed`} tone="primary" />
        <StatTile icon="trending-up" label="Streak" value={`${stats.data?.streakDays ?? '—'} days`} sublabel="Keep it going!" tone="success" />
      </View>

      {/* Recent activity */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="View all history" onPress={() => router.push('/(tabs)/history')} hitSlop={8}>
          <Text style={styles.sectionLink}>View All ›</Text>
        </Pressable>
      </View>
      {(recent.data ?? []).slice(0, 3).map((r) => (
        <Card key={r.id} style={styles.activityRow} onPress={() => router.push('/(tabs)/history')} accessibilityLabel={`${r.type} on ${r.dateIso}`}>
          <View style={[styles.activityIcon, r.status === 'completed' ? styles.activityDone : styles.activityMissed]}>
            <MaterialCommunityIcons
              name={r.status === 'completed' ? 'car-wash' : 'close-circle-outline'}
              size={18}
              color={r.status === 'completed' ? colors.success : colors.danger}
            />
          </View>
          <View style={styles.activityBody}>
            <Text style={styles.activityTitle}>{r.type}</Text>
            <Text style={styles.activitySub}>
              {r.dateIso} at {r.time}
            </Text>
          </View>
          <Badge label={r.status === 'completed' ? 'Done' : 'Missed'} tone={r.status === 'completed' ? 'success' : 'danger'} />
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 },
  greetLabel: { fontFamily: fonts.semiBold, fontSize: 11, color: colors.primary, letterSpacing: 2 },
  greeting: { fontFamily: fonts.extraBold, fontSize: 26, color: colors.text },
  pausedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.warningSoft,
    borderColor: colors.warningSoft,
    marginBottom: 12,
  },
  pausedText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, color: colors.warning },
  hero: { marginTop: 12 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroLeft: { gap: 6, flex: 1, paddingRight: 12 },
  heroName: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.onPrimary },
  heroPlate: { fontFamily: fonts.semiBold, fontSize: 13, color: 'rgba(255,255,255,0.85)', fontVariant: ['tabular-nums'] },
  heroHealthRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroHealth: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.onPrimary },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.25)',
  },
  heroFooterText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.onPrimary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  sectionLink: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  activityIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  activityDone: { backgroundColor: colors.successSoft },
  activityMissed: { backgroundColor: colors.dangerSoft },
  activityBody: { flex: 1 },
  activityTitle: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  activitySub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
});
```

Note on the hero badge: `Badge` renders dark text on light pill — on the gradient this neutral tone reads as a white-ish chip; acceptable. If contrast looks poor on device, switch the hero badge to a `View` with `backgroundColor: 'rgba(255,255,255,0.25)'` and white text — same pill shape.

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add "app/(tabs)/index.tsx" && git commit -m "feat: home dashboard with hero status card, stats, activity"
```

---

### Task 12: Cleaning status — `app/cleaning-status.tsx`

**Files:**
- Create: `app/cleaning-status.tsx`

- [ ] **Step 1: Create `app/cleaning-status.tsx`:**

```tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { ProgressRing } from '@/components/ProgressRing';
import { TimelineStep } from '@/components/TimelineStep';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { StarRating } from '@/components/StarRating';
import { useApi } from '@/hooks/useApi';
import { cleaningService, vehicleService } from '@/services';
import { colors, fonts, radius, statusMeta } from '@/constants/theme';

export default function CleaningStatus() {
  const router = useRouter();
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();

  const vehicles = useApi(() => vehicleService.list());
  const job = useApi(
    () => (vehicleId ? cleaningService.getActiveJob(vehicleId) : Promise.resolve({ data: null })),
    [vehicleId]
  );

  const vehicle = vehicles.data?.find((v) => v.id === vehicleId) ?? null;

  return (
    <Screen>
      <AppHeader title="Live Status" subtitle={vehicle ? `${vehicle.name} · ${vehicle.registrationNumber}` : undefined} />

      {job.loading ? (
        <>
          <Skeleton height={200} round={100} style={{ alignSelf: 'center', width: 200 }} />
          <Skeleton height={80} />
          <Skeleton height={200} />
        </>
      ) : job.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load status" message={job.error} actionLabel="Retry" onAction={job.refetch} />
      ) : !job.data ? (
        <EmptyState
          icon="weather-night"
          title="No wash in progress"
          message="Your next clean is scheduled for tomorrow morning. We'll notify you when the cleaner arrives."
        />
      ) : (
        <>
          {/* Ring */}
          <View style={styles.ringWrap}>
            <ProgressRing progress={job.data.progress} size={180} strokeWidth={10} sublabel={statusMeta[job.data.status].label} />
            <Text style={styles.eta}>
              Estimated completion: <Text style={styles.etaStrong}>{job.data.estimatedEnd}</Text>
            </Text>
          </View>

          {/* Services chips */}
          <View style={styles.chips}>
            {job.data.services.map((s) => (
              <Badge key={s} label={s} tone="accent" icon="check" />
            ))}
          </View>

          {/* Cleaner card */}
          <Card style={styles.cleanerCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {job.data.cleaner.name.split(' ').map((n) => n[0]).join('')}
              </Text>
            </View>
            <View style={styles.cleanerBody}>
              <Text style={styles.cleanerName}>{job.data.cleaner.name}</Text>
              <View style={styles.cleanerRating}>
                <StarRating value={Math.round(job.data.cleaner.rating)} size={14} />
                <Text style={styles.cleanerRatingText}>{job.data.cleaner.rating}</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Call ${job.data.cleaner.name}`}
              onPress={() => Linking.openURL(`tel:${job.data?.cleaner.phone ?? ''}`)}
              style={({ pressed }) => [styles.contactBtn, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="phone" size={18} color={colors.accent} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Message ${job.data.cleaner.name}`}
              onPress={() => Linking.openURL(`sms:${job.data?.cleaner.phone ?? ''}`)}
              style={({ pressed }) => [styles.contactBtn, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="message-outline" size={18} color={colors.accent} />
            </Pressable>
          </Card>

          {/* Timeline */}
          <Text style={styles.sectionTitle}>Progress Timeline</Text>
          <Card>
            {job.data.steps.map((step, i) => (
              <TimelineStep
                key={step.label}
                label={step.label}
                time={step.time}
                done={step.done}
                last={i === (job.data?.steps.length ?? 0) - 1}
              />
            ))}
          </Card>

          {/* Photos teaser */}
          <Card style={styles.photosCard} accessibilityLabel="Before and after photos">
            <MaterialCommunityIcons name="image-multiple-outline" size={22} color={colors.primary} />
            <View style={styles.photosBody}>
              <Text style={styles.photosTitle}>Before & after photos</Text>
              <Text style={styles.photosSub}>Available here once the wash is completed</Text>
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  ringWrap: { alignItems: 'center', gap: 12, marginVertical: 16 },
  eta: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  etaStrong: { fontFamily: fonts.bold, color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 16 },
  cleanerCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
  cleanerBody: { flex: 1 },
  cleanerName: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  cleanerRating: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  cleanerRatingText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  contactBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.85 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, marginBottom: 12 },
  photosCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  photosBody: { flex: 1 },
  photosTitle: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  photosSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
});
```

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add app/cleaning-status.tsx && git commit -m "feat: live cleaning status screen with timeline and cleaner card"
```

---

### Task 13: Add-vehicle wizard — `app/(tabs)/add-car.tsx`

**Files:**
- Rewrite: `app/(tabs)/add-car.tsx`

- [ ] **Step 1: Rewrite `app/(tabs)/add-car.tsx`:**

```tsx
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { StepIndicator } from '@/components/StepIndicator';
import { SelectCard } from '@/components/SelectCard';
import { TextField } from '@/components/TextField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { EmptyState } from '@/components/EmptyState';
import { useApi } from '@/hooks/useApi';
import { vehicleService } from '@/services';
import { colors, fonts } from '@/constants/theme';
import type { VehicleType } from '@/types/api';

const STEPS = ['Type', 'Details', 'Location', 'Confirm'];

const VEHICLE_TYPES: { id: VehicleType; label: string; icon: 'car-side' | 'car-estate' | 'car-hatchback' | 'motorbike' }[] = [
  { id: 'sedan', label: 'Sedan', icon: 'car-side' },
  { id: 'suv', label: 'SUV', icon: 'car-estate' },
  { id: 'hatchback', label: 'Hatchback', icon: 'car-hatchback' },
  { id: 'bike', label: 'Bike', icon: 'motorbike' },
];

export default function AddCar() {
  const router = useRouter();
  const societies = useApi(() => vehicleService.getSocieties());

  const [step, setStep] = useState(0);
  const [type, setType] = useState<VehicleType | null>(null);
  const [registration, setRegistration] = useState('');
  const [name, setName] = useState('');
  const [society, setSociety] = useState<string | null>(null);
  const [slot, setSlot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const canNext =
    (step === 0 && type !== null) ||
    (step === 1 && registration.trim().length >= 4) ||
    (step === 2 && society !== null && slot.trim().length > 0) ||
    step === 3;

  const reset = () => {
    setStep(0);
    setType(null);
    setRegistration('');
    setName('');
    setSociety(null);
    setSlot('');
    setDone(false);
    setSubmitError(null);
  };

  const submit = async () => {
    if (!type || !society) return;
    setSubmitting(true);
    setSubmitError(null);
    const res = await vehicleService.add({
      type,
      registrationNumber: registration,
      name: name || undefined,
      societyName: society,
      parkingSlot: slot,
    });
    setSubmitting(false);
    if (res.error) {
      setSubmitError(res.error.message);
    } else {
      setDone(true);
    }
  };

  const next = () => {
    if (step < 3) setStep(step + 1);
    else submit();
  };

  if (done) {
    return (
      <Screen tabBarClearance>
        <EmptyState
          icon="check-circle"
          title="Vehicle added!"
          message="Your vehicle is registered. Pick a plan to start daily cleaning."
          actionLabel="Go to Home"
          onAction={() => {
            reset();
            router.replace('/(tabs)');
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen tabBarClearance>
      {/* Header back arrow only on step 0 (pops the tab); steps 1-3 use the explicit Back button below */}
      <AppHeader title="Add Vehicle" backable={step === 0} />
      <StepIndicator steps={STEPS} current={step} />

      <View style={styles.body}>
        {step === 0 && (
          <>
            <Text style={styles.prompt}>What type of vehicle is it?</Text>
            <View style={styles.typeGrid}>
              {VEHICLE_TYPES.map((t) => (
                <SelectCard key={t.id} icon={t.icon} label={t.label} selected={type === t.id} onPress={() => setType(t.id)} />
              ))}
            </View>
          </>
        )}

        {step === 1 && (
          <>
            <Text style={styles.prompt}>Vehicle details</Text>
            <TextField
              label="Registration Number"
              value={registration}
              onChangeText={(v) => setRegistration(v.toUpperCase())}
              placeholder="MH 02 AB 1234"
              autoCapitalize="characters"
              helper="As printed on your number plate"
            />
            <TextField
              label="Vehicle Name (optional)"
              value={name}
              onChangeText={setName}
              placeholder="My BMW 5 Series"
            />
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.prompt}>Where is it parked?</Text>
            <Text style={styles.fieldLabel}>Society</Text>
            <View style={styles.societyList}>
              {(societies.data ?? []).map((s) => (
                <Card
                  key={s}
                  onPress={() => setSociety(s)}
                  style={[styles.societyRow, society === s ? styles.societySelected : null]}
                  accessibilityLabel={`Society ${s}`}
                >
                  <MaterialCommunityIcons
                    name={society === s ? 'radiobox-marked' : 'radiobox-blank'}
                    size={20}
                    color={society === s ? colors.primary : colors.textMuted}
                  />
                  <Text style={[styles.societyText, society === s ? styles.societyTextSelected : null]}>{s}</Text>
                </Card>
              ))}
            </View>
            <TextField
              label="Parking Slot"
              value={slot}
              onChangeText={(v) => setSlot(v.toUpperCase())}
              placeholder="B2-045"
              autoCapitalize="characters"
            />
          </>
        )}

        {step === 3 && (
          <>
            <Text style={styles.prompt}>Confirm details</Text>
            <Card style={styles.summary}>
              {[
                ['Type', VEHICLE_TYPES.find((t) => t.id === type)?.label ?? ''],
                ['Registration', registration],
                ['Name', name || '—'],
                ['Society', society ?? ''],
                ['Parking Slot', slot],
              ].map(([k, v]) => (
                <View key={k} style={styles.summaryRow}>
                  <Text style={styles.summaryKey}>{k}</Text>
                  <Text style={styles.summaryValue}>{v}</Text>
                </View>
              ))}
            </Card>
            {submitError ? <Text style={styles.error}>{submitError}</Text> : null}
          </>
        )}
      </View>

      <View style={styles.actions}>
        {step > 0 && <SecondaryButton title="Back" onPress={() => setStep(step - 1)} icon="arrow-left" />}
        <View style={styles.nextWrap}>
          <PrimaryButton
            title={step === 3 ? 'Add Vehicle' : 'Continue'}
            onPress={next}
            disabled={!canNext}
            loading={submitting}
            icon={step === 3 ? 'check' : 'arrow-right'}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { marginTop: 24, marginBottom: 24 },
  prompt: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, textAlign: 'center', marginBottom: 16 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  fieldLabel: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text, marginBottom: 8 },
  societyList: { gap: 8, marginBottom: 16 },
  societyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  societySelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  societyText: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  societyTextSelected: { fontFamily: fonts.semiBold, color: colors.primary },
  summary: { gap: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryKey: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  summaryValue: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginTop: 12, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12 },
  nextWrap: { flex: 1 },
});
```

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add "app/(tabs)/add-car.tsx" && git commit -m "feat: 4-step add-vehicle wizard"
```

---

### Task 14: Subscription plans — `app/(tabs)/plans.tsx`

**Files:**
- Create: `app/(tabs)/plans.tsx`

- [ ] **Step 1: Create `app/(tabs)/plans.tsx`:**

```tsx
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { PlanCard } from '@/components/PlanCard';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { subscriptionService } from '@/services';
import { colors, fonts } from '@/constants/theme';

export default function Plans() {
  const plans = useApi(() => subscriptionService.getPlans());
  const current = useApi(() => subscriptionService.getCurrent());
  const [subscribingId, setSubscribingId] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const subscribe = async (planId: string) => {
    setSubscribingId(planId);
    setConfirmation(null);
    const res = await subscriptionService.subscribe(planId);
    setSubscribingId(null);
    if (!res.error) {
      setConfirmation(`You're now on ${res.data.planName}. Happy shining!`);
      current.refetch();
    }
  };

  return (
    <Screen tabBarClearance>
      <AppHeader title="Plans" subtitle="Daily doorstep cleaning, one subscription" backable={false} />

      {current.data && (
        <Card style={styles.currentCard}>
          <MaterialCommunityIcons name="shield-check" size={22} color={colors.success} />
          <View style={styles.currentBody}>
            <Text style={styles.currentTitle}>
              Active: {current.data.planName} · ₹{current.data.pricePerMonthInr}/mo
            </Text>
            <Text style={styles.currentSub}>{current.data.daysRemaining} days remaining</Text>
          </View>
        </Card>
      )}

      {confirmation && (
        <Card style={styles.confirmCard}>
          <MaterialCommunityIcons name="check-circle" size={20} color={colors.success} />
          <Text style={styles.confirmText}>{confirmation}</Text>
        </Card>
      )}

      {plans.loading ? (
        <>
          <Skeleton height={260} />
          <Skeleton height={260} />
        </>
      ) : plans.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load plans" message={plans.error} actionLabel="Retry" onAction={plans.refetch} />
      ) : (
        (plans.data ?? []).map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            isCurrent={current.data?.planId === plan.id}
            subscribing={subscribingId === plan.id}
            onSubscribe={subscribe}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  currentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.successSoft,
    borderColor: colors.successSoft,
    marginBottom: 16,
  },
  currentBody: { flex: 1 },
  currentTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  currentSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
  confirmCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.successSoft,
    borderColor: colors.successSoft,
    marginBottom: 16,
  },
  confirmText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, color: colors.success },
});
```

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add "app/(tabs)/plans.tsx" && git commit -m "feat: subscription plans screen with subscribe flow"
```

---

### Task 15: Service history — `app/(tabs)/history.tsx`

**Files:**
- Create: `app/(tabs)/history.tsx`

- [ ] **Step 1: Create `app/(tabs)/history.tsx`:**

```tsx
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { StarRating } from '@/components/StarRating';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { VehicleSwitcher } from '@/components/VehicleSwitcher';
import { useApi } from '@/hooks/useApi';
import { historyService, vehicleService } from '@/services';
import { colors, fonts } from '@/constants/theme';

export default function History() {
  const router = useRouter();
  const [vehicleFilter, setVehicleFilter] = useState<string | null>(null);

  const vehicles = useApi(() => vehicleService.list());
  const records = useApi(() => historyService.list(vehicleFilter ?? undefined), [vehicleFilter]);

  useFocusEffect(
    useCallback(() => {
      records.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const allVehicles = vehicles.data ?? [];
  // Prepend a pseudo "All" chip by using VehicleSwitcher only for actual vehicles
  // and a separate All pill when 2+ vehicles exist.

  return (
    <Screen tabBarClearance>
      <AppHeader title="Service History" backable={false} />

      {allVehicles.length >= 2 && (
        <View style={styles.filterRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show all vehicles"
            accessibilityState={{ selected: vehicleFilter === null }}
            onPress={() => setVehicleFilter(null)}
            style={[styles.allChip, vehicleFilter === null && styles.allChipSelected]}
          >
            <Text style={[styles.allChipText, vehicleFilter === null && styles.allChipTextSelected]}>All</Text>
          </Pressable>
          <View style={styles.switcherWrap}>
            <VehicleSwitcher vehicles={allVehicles} selectedId={vehicleFilter ?? ''} onSelect={setVehicleFilter} />
          </View>
        </View>
      )}

      {records.loading ? (
        <>
          <Skeleton height={84} />
          <Skeleton height={84} />
          <Skeleton height={84} />
        </>
      ) : records.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load history" message={records.error} actionLabel="Retry" onAction={records.refetch} />
      ) : (records.data ?? []).length === 0 ? (
        <EmptyState
          icon="history"
          title="No services yet"
          message="Once your daily cleans start, every wash shows up here with photos and ratings."
        />
      ) : (
        (records.data ?? []).map((r) => {
          const vehicle = allVehicles.find((v) => v.id === r.vehicleId);
          const completed = r.status === 'completed';
          return (
            <Card key={r.id} style={styles.row}>
              <View style={styles.rowTop}>
                <View style={styles.rowBody}>
                  <Text style={styles.type}>{r.type}</Text>
                  <Text style={styles.meta}>
                    {r.dateIso} · {r.time} · {r.cleanerName}
                  </Text>
                  {vehicle ? <Text style={styles.vehicle}>{vehicle.name}</Text> : null}
                </View>
                <Badge label={completed ? 'Completed' : 'Missed'} tone={completed ? 'success' : 'danger'} icon={completed ? 'check' : 'close'} />
              </View>
              <View style={styles.rowBottom}>
                {completed && r.rating > 0 ? (
                  <StarRating value={r.rating} size={16} />
                ) : completed ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Rate this service"
                    onPress={() => router.push({ pathname: '/rating', params: { serviceId: r.id } })}
                    style={styles.actionLink}
                    hitSlop={8}
                  >
                    <MaterialCommunityIcons name="star-outline" size={16} color={colors.primary} />
                    <Text style={styles.actionText}>Rate</Text>
                  </Pressable>
                ) : (
                  <View />
                )}
                {completed && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="View before and after photos"
                    onPress={() => router.push({ pathname: '/photos', params: { serviceId: r.id } })}
                    style={styles.actionLink}
                    hitSlop={8}
                  >
                    <MaterialCommunityIcons name="image-multiple-outline" size={16} color={colors.accent} />
                    <Text style={[styles.actionText, { color: colors.accent }]}>Photos</Text>
                  </Pressable>
                )}
              </View>
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  allChip: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderWarm,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allChipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  allChipText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.text },
  allChipTextSelected: { color: colors.onPrimary },
  switcherWrap: { flex: 1 },
  row: { marginBottom: 12 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  rowBody: { flex: 1, paddingRight: 8 },
  type: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  vehicle: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.accent, marginTop: 2 },
  rowBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionLink: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 24 },
  actionText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
});
```

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add "app/(tabs)/history.tsx" && git commit -m "feat: service history with vehicle filter, rate and photos actions"
```

---

### Task 16: Rating — `app/rating.tsx`

**Files:**
- Create: `app/rating.tsx`

- [ ] **Step 1: Create `app/rating.tsx`:**

```tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { StarRating } from '@/components/StarRating';
import { PrimaryButton } from '@/components/PrimaryButton';
import { EmptyState } from '@/components/EmptyState';
import { useApi } from '@/hooks/useApi';
import { feedbackService, historyService } from '@/services';
import { colors, fonts, radius } from '@/constants/theme';

const TAGS = ['Sparkling clean', 'On time', 'Polite & professional', 'Great attention to detail', 'Could be better'];

export default function Rating() {
  const router = useRouter();
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();

  const records = useApi(() => historyService.list());
  const record = records.data?.find((r) => r.id === serviceId) ?? null;

  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const toggleTag = (tag: string) =>
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  const submit = async () => {
    if (!serviceId || stars === 0) {
      setError('Pick a star rating first.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await feedbackService.submitRating({ serviceId, stars, tags, comment: comment || undefined });
    setSubmitting(false);
    if (res.error) {
      setError(res.error.message);
    } else {
      setDone(true);
    }
  };

  if (done) {
    return (
      <Screen>
        <EmptyState
          icon="check-circle"
          title="Thanks for the feedback!"
          message="Your rating helps us keep every wash up to the CarsGlow standard."
          actionLabel="Done"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader title="Rate Your Wash" subtitle={record ? `${record.type} · ${record.dateIso}` : undefined} />

      <Card style={styles.starsCard}>
        <Text style={styles.prompt}>How was the service{record ? ` by ${record.cleanerName}` : ''}?</Text>
        <StarRating value={stars} onChange={setStars} size={40} />
      </Card>

      <Text style={styles.sectionTitle}>What stood out?</Text>
      <View style={styles.tagWrap}>
        {TAGS.map((tag) => {
          const selected = tags.includes(tag);
          return (
            <Pressable
              key={tag}
              accessibilityRole="button"
              accessibilityLabel={tag}
              accessibilityState={{ selected }}
              onPress={() => toggleTag(tag)}
              style={[styles.tag, selected && styles.tagSelected]}
            >
              <Text style={[styles.tagText, selected && styles.tagTextSelected]}>{tag}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>Anything else? (optional)</Text>
      <TextInput
        value={comment}
        onChangeText={setComment}
        placeholder="Tell us more…"
        placeholderTextColor={colors.textMuted}
        multiline
        numberOfLines={4}
        style={styles.comment}
        accessibilityLabel="Additional comments"
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <PrimaryButton title="Submit Rating" onPress={submit} loading={submitting} disabled={stars === 0} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  starsCard: { alignItems: 'center', gap: 16, paddingVertical: 28, marginBottom: 24 },
  prompt: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.text, textAlign: 'center' },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginBottom: 10 },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  tag: {
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  tagSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  tagText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted },
  tagTextSelected: { color: colors.primary },
  comment: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 14,
    minHeight: 100,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    marginBottom: 20,
  },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginBottom: 12, textAlign: 'center' },
});
```

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add app/rating.tsx && git commit -m "feat: rating screen with stars, tags, comment"
```

---

### Task 17: Complaint — `app/complaint.tsx`

**Files:**
- Create: `app/complaint.tsx`

- [ ] **Step 1: Create `app/complaint.tsx`:**

```tsx
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { SelectCard } from '@/components/SelectCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { feedbackService, vehicleService } from '@/services';
import { colors, fonts, radius } from '@/constants/theme';
import type { MaterialCommunityIcons } from '@expo/vector-icons';

export default function Complaint() {
  const router = useRouter();
  const issues = useApi(() => feedbackService.getComplaintIssues());
  const vehicles = useApi(() => vehicleService.list());

  const [issueId, setIssueId] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!issueId) {
      setError('Select an issue type first.');
      return;
    }
    const vehicleId = vehicles.data?.[0]?.id ?? '';
    setSubmitting(true);
    setError(null);
    const res = await feedbackService.submitComplaint({ issueId, description, vehicleId });
    setSubmitting(false);
    if (res.error) {
      setError(res.error.message);
    } else {
      setDone(true);
    }
  };

  if (done) {
    return (
      <Screen>
        <EmptyState
          icon="check-circle"
          title="Complaint registered"
          message="Our support team will get back to you within 24 hours. Sorry for the trouble!"
          actionLabel="Done"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader title="Report an Issue" subtitle="We'll make it right" />

      {issues.loading ? (
        <>
          <Skeleton height={90} />
          <Skeleton height={90} />
        </>
      ) : issues.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load" message={issues.error} actionLabel="Retry" onAction={issues.refetch} />
      ) : (
        <>
          <View style={styles.grid}>
            {(issues.data ?? []).map((issue) => (
              <SelectCard
                key={issue.id}
                icon={issue.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                label={issue.label}
                selected={issueId === issue.id}
                onPress={() => setIssueId(issue.id)}
              />
            ))}
          </View>

          <Text style={styles.sectionTitle}>Describe the issue (optional)</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="What happened?"
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={4}
            style={styles.input}
            accessibilityLabel="Issue description"
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <PrimaryButton title="Submit Complaint" onPress={submit} loading={submitting} disabled={!issueId} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginBottom: 10 },
  input: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 14,
    minHeight: 100,
    textAlignVertical: 'top',
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    marginBottom: 20,
  },
  error: { fontFamily: fonts.regular, fontSize: 13, color: colors.danger, marginBottom: 12, textAlign: 'center' },
});
```

Type note: `SelectCard`'s `icon` prop is `keyof typeof MaterialCommunityIcons.glyphMap` while `ComplaintIssue.icon` is `string` (a backend can send any icon name). The cast shown is the intended seam. The `import type { MaterialCommunityIcons }` line imports only the type, which is valid.

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add app/complaint.tsx && git commit -m "feat: complaint screen with issue grid"
```

---

### Task 18: Before/after photos — `app/photos.tsx`

**Files:**
- Create: `app/photos.tsx`

- [ ] **Step 1: Create `app/photos.tsx`:**

```tsx
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { PhotoComparePair } from '@/components/PhotoComparePair';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { historyService } from '@/services';
import { colors, fonts } from '@/constants/theme';

export default function Photos() {
  const { serviceId } = useLocalSearchParams<{ serviceId: string }>();

  const photos = useApi(
    () => (serviceId ? historyService.getPhotos(serviceId) : Promise.resolve({ data: null })),
    [serviceId]
  );
  const records = useApi(() => historyService.list());
  const record = records.data?.find((r) => r.id === serviceId) ?? null;

  return (
    <Screen>
      <AppHeader title="Wash Photos" subtitle={record ? `${record.type} · ${record.dateIso}` : undefined} />

      {photos.loading ? (
        <Skeleton height={160} />
      ) : photos.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load photos" message={photos.error} actionLabel="Retry" onAction={photos.refetch} />
      ) : !photos.data ? (
        <EmptyState
          icon="image-off-outline"
          title="No photos for this service"
          message="Photos are captured for completed washes. They'll appear here right after your next clean."
        />
      ) : (
        <Card>
          <Text style={styles.caption}>Proof of shine — captured by your cleaner</Text>
          <PhotoComparePair photoSet={photos.data} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  caption: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted, marginBottom: 12 },
});
```

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add app/photos.tsx && git commit -m "feat: before/after photos screen"
```

---

### Task 19: Notifications — `app/notifications.tsx`

**Files:**
- Create: `app/notifications.tsx`

- [ ] **Step 1: Create `app/notifications.tsx`:**

```tsx
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { NotificationRow } from '@/components/NotificationRow';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { notificationService } from '@/services';
import { colors, fonts } from '@/constants/theme';
import type { AppNotification } from '@/types/api';

export default function Notifications() {
  const router = useRouter();
  const notifications = useApi(() => notificationService.list());

  const open = async (n: AppNotification) => {
    await notificationService.markRead(n.id);
    notifications.refetch();
    if (n.type === 'photos' && n.serviceId) {
      router.push({ pathname: '/photos', params: { serviceId: n.serviceId } });
    } else if (n.type === 'billing') {
      router.push('/(tabs)/plans');
    } else if (n.type === 'arrival' || n.type === 'completed') {
      router.push('/(tabs)/history');
    }
  };

  const markAll = async () => {
    await notificationService.markAllRead();
    notifications.refetch();
  };

  const hasUnread = (notifications.data ?? []).some((n) => !n.read);

  return (
    <Screen>
      <AppHeader
        title="Notifications"
        right={
          hasUnread ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Mark all as read" onPress={markAll} hitSlop={8}>
              <Text style={styles.markAll}>Mark all read</Text>
            </Pressable>
          ) : undefined
        }
      />

      {notifications.loading ? (
        <>
          <Skeleton height={72} />
          <Skeleton height={72} />
          <Skeleton height={72} />
        </>
      ) : notifications.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load" message={notifications.error} actionLabel="Retry" onAction={notifications.refetch} />
      ) : (notifications.data ?? []).length === 0 ? (
        <EmptyState
          icon="bell-off-outline"
          title="No notifications"
          message="Arrival alerts, completed washes, and photo updates will show up here."
        />
      ) : (
        (notifications.data ?? []).map((n) => <NotificationRow key={n.id} notification={n} onPress={() => open(n)} />)
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  markAll: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
});
```

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add app/notifications.tsx && git commit -m "feat: notifications center with tap-through and mark-all-read"
```

---

### Task 20: Schedule & pause — `app/schedule.tsx`

**Files:**
- Create: `app/schedule.tsx`

Pause duration uses preset chips (3 days / 1 week / 2 weeks / 1 month) instead of a date-range picker — no datetime-picker dependency exists and the spec's intent is "vacation mode", which presets cover. Dates are computed from today.

- [ ] **Step 1: Create `app/schedule.tsx`:**

```tsx
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { SlotPicker } from '@/components/SlotPicker';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { EmptyState } from '@/components/EmptyState';
import { Skeleton } from '@/components/Skeleton';
import { useApi } from '@/hooks/useApi';
import { scheduleService } from '@/services';
import { colors, fonts, radius } from '@/constants/theme';
import type { TimeSlot } from '@/types/api';

const PAUSE_PRESETS = [
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
];

function isoInDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function Schedule() {
  const schedule = useApi(() => scheduleService.get());
  const [pauseDays, setPauseDays] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const setSlot = async (slot: TimeSlot) => {
    setBusy(true);
    await scheduleService.setPreferredSlot(slot);
    await schedule.refetch();
    setBusy(false);
  };

  const pause = () => {
    if (pauseDays === null) return;
    Alert.alert('Pause service?', `Cleaning will be paused until ${isoInDays(pauseDays)}.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Pause',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          await scheduleService.pause(isoInDays(0), isoInDays(pauseDays));
          await schedule.refetch();
          setPauseDays(null);
          setBusy(false);
        },
      },
    ]);
  };

  const resume = () => {
    Alert.alert('Resume service?', 'Daily cleaning will restart from tomorrow morning.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Resume',
        onPress: async () => {
          setBusy(true);
          await scheduleService.resume();
          await schedule.refetch();
          setBusy(false);
        },
      },
    ]);
  };

  return (
    <Screen>
      <AppHeader title="Schedule & Pause" subtitle="Control when we clean" />

      {schedule.loading ? (
        <>
          <Skeleton height={120} />
          <Skeleton height={160} />
        </>
      ) : schedule.error ? (
        <EmptyState icon="wifi-off" title="Couldn't load" message={schedule.error} actionLabel="Retry" onAction={schedule.refetch} />
      ) : schedule.data ? (
        <>
          <Text style={styles.sectionTitle}>Preferred time slot</Text>
          <SlotPicker value={schedule.data.preferredSlot} onChange={setSlot} />

          <Text style={[styles.sectionTitle, styles.sectionGap]}>Vacation mode</Text>
          {schedule.data.isPaused ? (
            <Card style={styles.pausedCard}>
              <MaterialCommunityIcons name="pause-circle" size={28} color={colors.warning} />
              <View style={styles.pausedBody}>
                <Text style={styles.pausedTitle}>Service paused</Text>
                <Text style={styles.pausedSub}>
                  {schedule.data.pausedFromIso} → {schedule.data.pausedUntilIso}
                </Text>
              </View>
              <SecondaryButton title="Resume" onPress={resume} disabled={busy} icon="play" />
            </Card>
          ) : (
            <Card>
              <Text style={styles.pauseHint}>
                Going out of town? Pause daily cleaning and resume any time. Unused days are not billed.
              </Text>
              <View style={styles.presetRow}>
                {PAUSE_PRESETS.map((p) => {
                  const selected = pauseDays === p.days;
                  return (
                    <Pressable
                      key={p.days}
                      accessibilityRole="button"
                      accessibilityLabel={`Pause for ${p.label}`}
                      accessibilityState={{ selected }}
                      onPress={() => setPauseDays(p.days)}
                      style={[styles.preset, selected && styles.presetSelected]}
                    >
                      <Text style={[styles.presetText, selected && styles.presetTextSelected]}>{p.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <PrimaryButton title="Pause Cleaning" onPress={pause} disabled={pauseDays === null || busy} icon="pause" />
            </Card>
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginBottom: 10 },
  sectionGap: { marginTop: 28 },
  pausedCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.warningSoft, borderColor: colors.warningSoft },
  pausedBody: { flex: 1 },
  pausedTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  pausedSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 2, fontVariant: ['tabular-nums'] },
  pauseHint: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, lineHeight: 19, marginBottom: 14 },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  preset: {
    flex: 1,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  presetText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  presetTextSelected: { color: colors.primary },
});
```

Note: `SecondaryButton` inside the paused card is full-height (52); if it crowds the row on a small device, wrap it in `<View style={{width: 120}}>`. Functional either way.

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add app/schedule.tsx && git commit -m "feat: schedule screen with slot picker and vacation pause"
```

---

### Task 21: Profile — `app/(tabs)/profile.tsx`

**Files:**
- Rewrite: `app/(tabs)/profile.tsx`

- [ ] **Step 1: Rewrite `app/(tabs)/profile.tsx`:**

```tsx
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { SecondaryButton } from '@/components/SecondaryButton';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { subscriptionService, vehicleService } from '@/services';
import { typeIcons } from '@/components/VehicleSwitcher';
import { colors, fonts, radius } from '@/constants/theme';

export default function Profile() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const vehicles = useApi(() => vehicleService.list());
  const subscription = useApi(() => subscriptionService.getCurrent());

  useFocusEffect(
    useCallback(() => {
      vehicles.refetch();
      subscription.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const removeVehicle = (vehicleId: string, name: string) => {
    Alert.alert('Remove vehicle?', `${name} will be removed from your garage.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await vehicleService.remove(vehicleId);
          vehicles.refetch();
        },
      },
    ]);
  };

  const confirmLogout = () => {
    Alert.alert('Log out?', 'You can log back in any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <Screen tabBarClearance>
      <AppHeader title="Profile" backable={false} />

      {/* Identity card */}
      <Card style={styles.identity}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.avatarInitials ?? '?'}</Text>
        </View>
        <View style={styles.identityBody}>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.detail}>{user?.email}</Text>
          <Text style={styles.detail}>{user?.phone}</Text>
        </View>
      </Card>

      {/* Subscription summary */}
      <Text style={styles.sectionTitle}>Subscription</Text>
      <Card onPress={() => router.push('/(tabs)/plans')} accessibilityLabel="View subscription plans" style={styles.subCard}>
        {subscription.data ? (
          <>
            <MaterialCommunityIcons name="shield-star" size={24} color={colors.primary} />
            <View style={styles.subBody}>
              <Text style={styles.subName}>{subscription.data.planName}</Text>
              <Text style={styles.detail}>
                ₹{subscription.data.pricePerMonthInr}/month · {subscription.data.daysRemaining} days left
              </Text>
            </View>
            <Badge label="Active" tone="success" icon="check" />
          </>
        ) : (
          <>
            <MaterialCommunityIcons name="shield-off-outline" size={24} color={colors.textMuted} />
            <View style={styles.subBody}>
              <Text style={styles.subName}>No active plan</Text>
              <Text style={styles.detail}>Choose a plan to start daily cleaning</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
          </>
        )}
      </Card>

      {/* Vehicles */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>My Vehicles</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Add vehicle" onPress={() => router.push('/(tabs)/add-car')} hitSlop={8}>
          <Text style={styles.sectionLink}>+ Add</Text>
        </Pressable>
      </View>
      {(vehicles.data ?? []).map((v) => (
        <Card key={v.id} style={styles.vehicleRow}>
          <View style={styles.vehicleIcon}>
            <MaterialCommunityIcons name={typeIcons[v.type]} size={22} color={colors.accent} />
          </View>
          <View style={styles.vehicleBody}>
            <Text style={styles.vehicleName}>{v.name}</Text>
            <Text style={styles.detail}>
              {v.registrationNumber} · {v.societyName} · {v.parkingSlot}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${v.name}`}
            onPress={() => removeVehicle(v.id, v.name)}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.danger} />
          </Pressable>
        </Card>
      ))}

      {/* Menu */}
      <Text style={styles.sectionTitle}>Settings</Text>
      <Card onPress={() => router.push('/schedule')} accessibilityLabel="Schedule and pause" style={styles.menuRow}>
        <MaterialCommunityIcons name="calendar-clock" size={22} color={colors.accent} />
        <Text style={styles.menuText}>Schedule & Pause</Text>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
      </Card>
      <Card onPress={() => router.push('/complaint')} accessibilityLabel="Report an issue" style={styles.menuRow}>
        <MaterialCommunityIcons name="shield-alert-outline" size={22} color={colors.warning} />
        <Text style={styles.menuText}>Report an Issue</Text>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
      </Card>
      <Card style={styles.menuRow}>
        <MaterialCommunityIcons name="help-circle-outline" size={22} color={colors.textMuted} />
        <Text style={styles.menuText}>Help & Support</Text>
        <Text style={styles.soon}>Coming soon</Text>
      </Card>
      <Card style={styles.menuRow}>
        <MaterialCommunityIcons name="information-outline" size={22} color={colors.textMuted} />
        <Text style={styles.menuText}>About CarsGlow</Text>
        <Text style={styles.soon}>v1.0.0</Text>
      </Card>

      <View style={styles.logoutWrap}>
        <SecondaryButton title="Log Out" onPress={confirmLogout} tone="danger" icon="logout" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 24 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.onPrimary },
  identityBody: { flex: 1 },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  detail: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginBottom: 10 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24 },
  sectionLink: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
  subCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subBody: { flex: 1 },
  subName: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  vehicleIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleBody: { flex: 1 },
  vehicleName: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  menuText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  soon: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  logoutWrap: { marginTop: 24 },
});
```

Note: the "My Vehicles" section heading is inside `sectionRow` which already renders `sectionTitle`; the duplicate `marginBottom` is harmless. The `+ Add` row appears above the vehicle list.

- [ ] **Step 2: Verify** — `npx tsc --noEmit` exit 0, `npx expo lint` clean.

- [ ] **Step 3: Commit**

```bash
git add "app/(tabs)/profile.tsx" && git commit -m "feat: profile with vehicles, subscription, settings, logout"
```

---

### Task 22: Final cleanup, full verification, smoke test

**Files:**
- Delete: all old dark-theme components and template leftovers, old constants, old service file.

- [ ] **Step 1: Delete old files** (nothing references them after Tasks 8–21):

```bash
git rm components/ActivityCard.tsx components/AnimatedGlassCard.tsx components/AnimatedStatusRing.tsx \
  components/CarCard.tsx components/DashboardTile.tsx components/FabButton.tsx components/FeatureCard.tsx \
  components/GlassCard.tsx components/GlassView.tsx components/GradientBackground.tsx components/StatusRing.tsx \
  components/external-link.tsx components/haptic-tab.tsx components/hello-wave.tsx \
  components/parallax-scroll-view.tsx components/themed-text.tsx components/themed-view.tsx
git rm -r components/ui
git rm constants/colors.ts
git rm -r service
git rm hooks/use-theme-color.ts hooks/use-color-scheme.ts hooks/use-color-scheme.web.ts
```

If any `git rm` fails because a new screen still imports the file, fix the import to the new component instead of keeping the old file. (Expected importers: none.)

- [ ] **Step 2: Full verification**

```bash
npx tsc --noEmit     # expect: exit 0, no output
npx expo lint        # expect: no errors
```

- [ ] **Step 3: Manual smoke test** — run `npx expo start`, open in Expo Go (or `w` for web), and walk the full flow:

1. Fresh install path: onboarding (3 slides, skip works, dots animate) → Get Started → login.
2. Signup: create account (validation errors fire on bad input) → lands on Home.
3. Home: greeting, bell with unread badge, vehicle switcher (BMW ⇄ Creta), hero card shows In Progress + ring for BMW, stats grid, recent activity.
4. Tap hero → cleaning status: ring animates, cleaner card, timeline, call/message buttons present.
5. Tab Plans: current plan banner (Premium), subscribe to Elite → success confirmation + current badge moves.
6. Center FAB: add-car wizard 4 steps → success → Home shows third chip.
7. Tab History: filter chips (All/BMW/Creta), missed record shows red badge, "Rate" on unrated record → rating screen → submit → back → stars now shown.
8. History "Photos" → before/after pair renders (needs network for picsum).
9. Bell → notifications: unread bold + dot, tap photos notification → photos screen; mark all read → badge clears on Home.
10. Profile: vehicles list (remove works with confirm), subscription summary, Schedule & Pause → pause 1 week → Home shows paused banner → resume.
11. Logout (confirm dialog) → back at login; relogin keeps added vehicles (AsyncStorage persistence).

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "chore: remove legacy dark-theme components and template files"
```

---

## Self-review notes (already applied)

- **Execution order within Tasks 2–3:** `constants/theme.ts` imports `CleaningStatusValue` from `types/api.ts`. Create `types/api.ts` (Task 3 Step 1) before or together with Task 2; verify/commit them together. The task split is for review granularity only.
- **`useApi` inline `Promise.resolve({ data: ... })`:** these literals satisfy `ApiResult<T>` because `error` is absent; TypeScript accepts them structurally.
- **Old `(tabs)/explore.tsx`** was already deleted by the user (git status shows `D`); no task needed.
- **`react-native-worklets` / `nativewind`** stay in package.json untouched — nativewind is unused but harmless; removing it is optional and NOT part of this plan.
- **Spec coverage check:** onboarding ✓ (T8), auth ✓ (T9), home ✓ (T11), cleaning-status ✓ (T12), add-car ✓ (T13), plans ✓ (T14), history ✓ (T15), rating ✓ (T16), complaint ✓ (T17), photos ✓ (T18), notifications ✓ (T19), schedule/pause ✓ (T20), profile ✓ (T21), role field ✓ (T3), multi-vehicle ✓ (T11/T15/T21), data contracts + mock layer + env flag ✓ (T3/T4), design tokens ✓ (T2), tab bar + FAB ✓ (T10), cleanup ✓ (T1/T22).
