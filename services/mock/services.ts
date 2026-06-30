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
  CleanerService,
} from '@/services/contracts';
import type { Session, User, Vehicle, CleanerJob, CleanerSocietyTask } from '@/types/api';
import { complaintIssues, seedPlans, seedStats, seedUser, societies } from './seed';
import { delay, fail, getDb, mutateDb, ok } from './store';

const TOKEN_KEY = 'carsglow_token';
const USER_KEY = 'carsglow_user';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export const mockAuthService: AuthService = {
  async sendOtp(phone) {
    await delay();
    if (phone.replace(/\D/g, '').length !== 10) return fail('invalid_phone', 'Enter a valid 10-digit phone number.');
    return ok(true);
  },
  async verifyOtp(phone, otp) {
    await delay();
    if (otp !== '123456') return fail('invalid_otp', 'Invalid OTP. Use 123456.');
    const cleanPhone = phone.replace(/\D/g, '');
    const isCleaner = cleanPhone === '9930055667';
    
    // For demonstration, let's treat any number other than the two mock numbers as a new user.
    const isNewUser = cleanPhone !== '9930055667' && cleanPhone !== '9820012345';

    const user: User = { 
      ...seedUser, 
      id: `usr-${Date.now()}`,
      phone: cleanPhone,
      email: isCleaner ? 'cleaner@example.com' : (isNewUser ? '' : 'owner@example.com'),
      name: isNewUser ? 'New User' : (isCleaner ? 'Rajesh Kumar' : 'Aarav Kapoor'),
      role: isCleaner ? 'cleaner' : 'owner'
    };
    const session: Session = { token: `mock-${Date.now()}`, user };
    await AsyncStorage.multiSet([
      [TOKEN_KEY, session.token],
      [USER_KEY, JSON.stringify(user)],
    ]);
    return ok({ session, isNewUser });
  },
  async googleLogin() {
    await delay();
    // Simulate a Google login that usually implies a new user for this flow demonstration
    const isNewUser = true;
    const user: User = { 
      ...seedUser, 
      id: `usr-${Date.now()}`,
      name: 'Google User',
      email: 'google@example.com',
      role: 'owner'
    };
    const session: Session = { token: `mock-google-${Date.now()}`, user };
    await AsyncStorage.multiSet([
      [TOKEN_KEY, session.token],
      [USER_KEY, JSON.stringify(user)],
    ]);
    return ok({ session, isNewUser });
  },
  async completeOnboarding(userUpdates) {
    await delay();
    const rawUser = await AsyncStorage.getItem(USER_KEY);
    if (!rawUser) return fail('no_session', 'Not logged in');
    const user: User = { ...JSON.parse(rawUser), ...userUpdates };
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    return ok({ token: `mock-update-${Date.now()}`, user });
  },
  async logout() {
    try {
      await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    } catch {
      // best-effort: session state is cleared by the caller regardless
    }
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

const MOCK_JOBS_KEY = 'carsglow_cleaner_jobs';
const OFFLINE_MODE_KEY = 'carsglow_mock_offline';

const DEFAULT_CLEANER_JOBS: CleanerJob[] = [
  {
    id: 'job1',
    vehicleName: 'Honda Civic',
    plate: 'KA01AB1234',
    slot: 'A-12',
    societyName: 'Sunnyville Society',
    requiresInterior: true,
    keyStatus: 'guard',
    stepsDone: { ext: false, int: false, tire: false },
    beforeUri: null,
    afterUri: null,
    status: 'pending'
  },
  {
    id: 'job2',
    vehicleName: 'Hyundai Creta',
    plate: 'KA05XY9876',
    slot: 'B-34',
    societyName: 'Prestige Park',
    requiresInterior: false,
    stepsDone: { ext: false, int: false, tire: false },
    beforeUri: null,
    afterUri: null,
    status: 'pending'
  },
  {
    id: 'job3',
    vehicleName: 'Tesla Model 3',
    plate: 'KA03ZZ5555',
    slot: 'C-08',
    societyName: 'Sunnyville Society',
    requiresInterior: true,
    keyStatus: 'guard',
    stepsDone: { ext: true, int: true, tire: true },
    beforeUri: 'https://images.unsplash.com/photo-1563720223185-11003d516935',
    afterUri: 'https://images.unsplash.com/photo-1563720223185-11003d516935',
    status: 'completed'
  }
];

export const mockCleanerService: CleanerService = {
  async getTasks() {
    await delay();
    let stored = await AsyncStorage.getItem(MOCK_JOBS_KEY);
    let jobs: CleanerJob[];
    if (!stored) {
      jobs = DEFAULT_CLEANER_JOBS;
      await AsyncStorage.setItem(MOCK_JOBS_KEY, JSON.stringify(jobs));
    } else {
      jobs = JSON.parse(stored);
    }

    // Merge in any draft states
    const mergedJobs = await Promise.all(
      jobs.map(async (job) => {
        const draftKey = `cleaner_draft_${job.id}`;
        const draftRaw = await AsyncStorage.getItem(draftKey);
        if (draftRaw) {
          const draft = JSON.parse(draftRaw);
          return { ...job, ...draft };
        }
        return job;
      })
    );

    // Group by society
    const groups: Record<string, CleanerJob[]> = {};
    mergedJobs.forEach((job) => {
      if (!groups[job.societyName]) {
        groups[job.societyName] = [];
      }
      groups[job.societyName].push(job);
    });

    const tasks: CleanerSocietyTask[] = Object.keys(groups).map((title) => ({
      title,
      data: groups[title]
    }));

    return ok(tasks);
  },

  async saveDraft(jobId, updates) {
    const draftKey = `cleaner_draft_${jobId}`;
    const existingRaw = await AsyncStorage.getItem(draftKey);
    const existing = existingRaw ? JSON.parse(existingRaw) : {};
    const updated = { ...existing, ...updates };
    await AsyncStorage.setItem(draftKey, JSON.stringify(updated));
    return ok(undefined);
  },

  async getDraft(jobId) {
    const draftKey = `cleaner_draft_${jobId}`;
    const draftRaw = await AsyncStorage.getItem(draftKey);
    return ok(draftRaw ? JSON.parse(draftRaw) : null);
  },

  async completeJob(jobId) {
    await delay();
    const isOffline = (await AsyncStorage.getItem(OFFLINE_MODE_KEY)) === 'true';

    // Fetch the draft to get current progress
    const draftKey = `cleaner_draft_${jobId}`;
    const draftRaw = await AsyncStorage.getItem(draftKey);
    const draft = draftRaw ? JSON.parse(draftRaw) : {};

    if (isOffline) {
      // Save locally as failed_sync to represent "completed, but pending sync"
      const updatedDraft = { ...draft, status: 'failed_sync' as const };
      await AsyncStorage.setItem(draftKey, JSON.stringify(updatedDraft));
      return fail('offline_error', 'Device is offline. Saved to sync later.');
    }

    // Success sync: Merge updates into MOCK_JOBS_KEY and clean up the draft
    let stored = await AsyncStorage.getItem(MOCK_JOBS_KEY);
    let jobs: CleanerJob[] = stored ? JSON.parse(stored) : DEFAULT_CLEANER_JOBS;

    jobs = jobs.map((job) => {
      if (job.id === jobId) {
        return {
          ...job,
          ...draft,
          status: 'completed' as const
        };
      }
      return job;
    });

    await AsyncStorage.setItem(MOCK_JOBS_KEY, JSON.stringify(jobs));
    await AsyncStorage.removeItem(draftKey); // Clear the draft since it's fully sync'd
    return ok(true);
  },

  async syncOfflineJobs() {
    await delay();
    const isOffline = (await AsyncStorage.getItem(OFFLINE_MODE_KEY)) === 'true';
    if (isOffline) {
      return fail('offline_error', 'Cannot sync while offline.');
    }

    let stored = await AsyncStorage.getItem(MOCK_JOBS_KEY);
    let jobs: CleanerJob[] = stored ? JSON.parse(stored) : DEFAULT_CLEANER_JOBS;
    let successCount = 0;

    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i];
      const draftKey = `cleaner_draft_${job.id}`;
      const draftRaw = await AsyncStorage.getItem(draftKey);
      if (draftRaw) {
        const draft = JSON.parse(draftRaw);
        if (draft.status === 'failed_sync') {
          jobs[i] = {
            ...job,
            ...draft,
            status: 'completed' as const
          };
          await AsyncStorage.removeItem(draftKey);
          successCount++;
        }
      }
    }

    await AsyncStorage.setItem(MOCK_JOBS_KEY, JSON.stringify(jobs));
    return ok({ successCount });
  }
};
