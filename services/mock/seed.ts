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
  interiorCleanDay: 'Sunday',
  pendingInteriorCleanDay: null,
};
