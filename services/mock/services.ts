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
