import type {
  AuthService,
  CleanerService,
  CleaningService,
  FeedbackService,
  HistoryService,
  NotificationService,
  ScheduleService,
  StatsService,
  SubscriptionService,
  VehicleService,
} from "@/services/contracts";
import type {
  CleanerJob,
  CleanerSocietyTask,
  Session,
  User,
  Vehicle,
} from "@/types/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  complaintIssues,
  seedPlans,
  seedStats,
  seedUser,
  societies,
} from "./seed";
import { delay, fail, getDb, mutateDb, ok } from "./store";
// Lazy import to avoid expo-notifications module-level side effects during route discovery
function getNotifications() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("expo-notifications") as typeof import("expo-notifications");
}

const TOKEN_KEY = "carsglow_token";
const USER_KEY = "carsglow_user";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function addMockOwnerNotifications(
  db: any,
  vehicleName: string,
  plate: string,
) {
  const arrId = `ntf-arr-${Date.now()}-${Math.random()}`;
  const phoId = `ntf-pho-${Date.now()}-${Math.random()}`;
  const compId = `ntf-comp-${Date.now()}-${Math.random()}`;

  db.notifications.push({
    id: arrId,
    type: "arrival",
    title: "Cleaner Arrived",
    body: `Rajesh Kumar has arrived and started cleaning your ${vehicleName}.`,
    createdAtIso: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    read: false,
    userId: "usr-001",
  });
  db.notifications.push({
    id: phoId,
    type: "photos",
    title: "Wash Photos Ready",
    body: `Before & after photos for your ${vehicleName} are ready to view.`,
    createdAtIso: new Date(Date.now() - 10 * 1000).toISOString(),
    read: false,
    userId: "usr-001",
  });
  db.notifications.push({
    id: compId,
    type: "completed",
    title: "Wash Completed",
    body: `Exterior wash for your ${vehicleName} (${plate}) was completed.`,
    createdAtIso: new Date().toISOString(),
    read: false,
    userId: "usr-001",
  });

  // Trigger native OS-level notifications immediately / staggered
  getNotifications()
    .scheduleNotificationAsync({
      content: {
        title: "Cleaner Arrived",
        body: `Rajesh Kumar has arrived and started cleaning your ${vehicleName}.`,
        data: { type: "arrival" },
      },
      trigger: null,
    })
    .catch(() => {});

  getNotifications()
    .scheduleNotificationAsync({
      content: {
        title: "Wash Photos Ready",
        body: `Before & after photos for your ${vehicleName} are ready to view.`,
        data: { type: "photos", serviceId: "svc-001" },
      },
      trigger: { seconds: 1 } as any,
    })
    .catch(() => {});

  getNotifications()
    .scheduleNotificationAsync({
      content: {
        title: "Wash Completed",
        body: `Exterior wash for your ${vehicleName} (${plate}) was completed.`,
        data: { type: "completed" },
      },
      trigger: { seconds: 2 } as any,
    })
    .catch(() => {});
}

export const mockAuthService: AuthService = {
  async sendOtp(phone) {
    await delay();
    if (phone.replace(/\D/g, "").length !== 10)
      return fail("invalid_phone", "Enter a valid 10-digit phone number.");
    return ok(true);
  },
  async verifyOtp(phone, otp) {
    await delay();
    if (otp !== "123456")
      return fail("invalid_otp", "Invalid OTP. Use 123456.");
    const cleanPhone = phone.replace(/\D/g, "");
    const isCleaner = cleanPhone === "9930055667";

    // For demonstration, let's treat any number other than the two mock numbers as a new user.
    const isNewUser =
      cleanPhone !== "9930055667" && cleanPhone !== "9820012345";

    const user: User = {
      ...seedUser,
      id: `usr-${Date.now()}`,
      phone: cleanPhone,
      email: isCleaner
        ? "cleaner@example.com"
        : isNewUser
          ? ""
          : "owner@example.com",
      name: isNewUser
        ? "New User"
        : isCleaner
          ? "Rajesh Kumar"
          : "Aarav Kapoor",
      role: isCleaner ? "cleaner" : "owner",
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
      name: "Google User",
      email: "google@example.com",
      role: "owner",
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
    if (!rawUser) return fail("no_session", "Not logged in");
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
  async registerPushToken(token: string) {
    return ok(undefined);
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
      return fail("invalid_registration", "Enter a valid registration number.");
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
      db.notifications.push({
        id: `ntf-veh-${Date.now()}`,
        type: "general",
        title: "New Vehicle Assigned",
        body: `A new ${input.type} (${input.registrationNumber.toUpperCase()}) in ${input.societyName} (Slot ${input.parkingSlot}) requires daily washing.`,
        createdAtIso: new Date().toISOString(),
        read: false,
        role: "cleaner",
      } as any);
    });

    getNotifications()
      .scheduleNotificationAsync({
        content: {
          title: "New Vehicle Assigned",
          body: `A new ${input.type} (${input.registrationNumber.toUpperCase()}) in ${input.societyName} (Slot ${input.parkingSlot}) requires daily washing.`,
          data: { type: "general" },
        },
        trigger: null,
      })
      .catch(() => {});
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
    if (!plan) return fail("unknown_plan", "That plan is not available.");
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
      db.notifications.push({
        id: `ntf-sub-${Date.now()}`,
        type: "billing",
        title: "Subscription Active",
        body: `Your subscription to ${plan.name} is active. Enjoy daily washes!`,
        createdAtIso: new Date().toISOString(),
        read: false,
        userId: "usr-001",
      });
    });

    getNotifications()
      .scheduleNotificationAsync({
        content: {
          title: "Subscription Active",
          body: `Your subscription to ${plan.name} is active. Enjoy daily washes!`,
          data: { type: "billing" },
        },
        trigger: null,
      })
      .catch(() => {});
    return ok(sub);
  },
};

export const mockHistoryService: HistoryService = {
  async list(vehicleId) {
    await delay();
    const db = await getDb();
    const records = vehicleId
      ? db.history.filter((r) => r.vehicleId === vehicleId)
      : db.history;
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
    if (!input.issueId) return fail("missing_issue", "Select an issue type.");
    const complaint = {
      id: `cmp-${Date.now()}`,
      issueId: input.issueId,
      description: input.description,
      vehicleId: input.vehicleId,
      createdAtIso: new Date().toISOString(),
      status: "open" as const,
    };
    await mutateDb((db) => {
      db.complaints.push(complaint);
      const vehicle = db.vehicles.find((v) => v.id === input.vehicleId) || {
        name: "BMW 5 Series",
        registrationNumber: "MH 02 AB 1234",
      };
      const issueText =
        complaintIssues.find((i) => i.id === input.issueId)?.label ||
        "Wash Issue";
      db.notifications.push({
        id: `ntf-cmp-${Date.now()}`,
        type: "general",
        title: "Complaint Raised",
        body: `A complaint was raised for ${vehicle.name} (${vehicle.registrationNumber}) regarding ${issueText}: "${input.description}"`,
        createdAtIso: new Date().toISOString(),
        read: false,
        role: "cleaner",
      } as any);
    });

    const issueLabel =
      complaintIssues.find((i) => i.id === input.issueId)?.label ||
      "Wash Issue";
    getNotifications()
      .scheduleNotificationAsync({
        content: {
          title: "Complaint Raised",
          body: `A complaint was raised for vehicle MH 02 AB 1234 regarding ${issueLabel}.`,
          data: { type: "general" },
        },
        trigger: null,
      })
      .catch(() => {});
    return ok(complaint);
  },
  async submitRating(input) {
    await delay();
    if (input.stars < 1 || input.stars > 5)
      return fail("invalid_stars", "Pick a rating from 1 to 5 stars.");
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
    const userRaw = await AsyncStorage.getItem(USER_KEY);
    if (!userRaw) return ok([]);
    const user = JSON.parse(userRaw);
    const filtered = db.notifications.filter((n: any) => {
      if (user.role === "cleaner") {
        return n.userId === user.id || n.role === "cleaner";
      } else {
        return (
          n.userId === user.id || (!n.userId && (!n.role || n.role === "owner"))
        );
      }
    });
    return ok(
      [...filtered].sort((a, b) => (a.createdAtIso < b.createdAtIso ? 1 : -1)),
    );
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
      const userRaw = AsyncStorage.getItem(USER_KEY);
      userRaw.then((raw) => {
        if (raw) {
          const user = JSON.parse(raw);
          db.notifications.forEach((n: any) => {
            const isForUser =
              user.role === "cleaner"
                ? n.userId === user.id || n.role === "cleaner"
                : n.userId === user.id ||
                  (!n.userId && (!n.role || n.role === "owner"));
            if (isForUser) {
              n.read = true;
            }
          });
        }
      });
    });
    return ok(true as const);
  },
  async unreadCount() {
    await delay();
    const db = await getDb();
    const userRaw = await AsyncStorage.getItem(USER_KEY);
    if (!userRaw) return ok(0);
    const user = JSON.parse(userRaw);
    const filtered = db.notifications.filter((n: any) => {
      if (user.role === "cleaner") {
        return n.userId === user.id || n.role === "cleaner";
      } else {
        return (
          n.userId === user.id || (!n.userId && (!n.role || n.role === "owner"))
        );
      }
    });
    return ok(filtered.filter((n) => !n.read).length);
  },
};

export const mockScheduleService: ScheduleService = {
  async get() {
    await delay();
    const db = await getDb();

    // Promote pending interior clean day if we are in a new calendar month
    const now = new Date();
    const currentMonthStr = now.toISOString().slice(0, 7); // YYYY-MM
    const lastUpdatedRaw = await AsyncStorage.getItem(
      "carsglow_schedule_last_updated_month",
    );

    if (
      db.schedule.pendingInteriorCleanDay &&
      lastUpdatedRaw &&
      lastUpdatedRaw !== currentMonthStr
    ) {
      await mutateDb((d) => {
        d.schedule.interiorCleanDay = d.schedule.pendingInteriorCleanDay;
        d.schedule.pendingInteriorCleanDay = null;
      });
      await AsyncStorage.setItem(
        "carsglow_schedule_last_updated_month",
        currentMonthStr,
      );
    } else if (!lastUpdatedRaw) {
      await AsyncStorage.setItem(
        "carsglow_schedule_last_updated_month",
        currentMonthStr,
      );
    }

    return ok(db.schedule);
  },
  async pause(fromIso, untilIso) {
    await delay();
    const db = await mutateDb((d) => {
      d.schedule = {
        ...d.schedule,
        isPaused: true,
        pausedFromIso: fromIso,
        pausedUntilIso: untilIso,
      };
      const primaryVehicle = d.vehicles[0] || {
        name: "BMW 5 Series",
        registrationNumber: "MH 02 AB 1234",
        parkingSlot: "B2-045",
      };
      d.notifications.push({
        id: `ntf-pause-${Date.now()}`,
        type: "general",
        title: "Service Paused",
        body: `Washing for ${primaryVehicle.name} (${primaryVehicle.registrationNumber}) in Slot ${primaryVehicle.parkingSlot} is paused from ${fromIso} to ${untilIso}.`,
        createdAtIso: new Date().toISOString(),
        read: false,
        role: "cleaner",
      } as any);
    });

    getNotifications()
      .scheduleNotificationAsync({
        content: {
          title: "Service Paused",
          body: `Washing is paused from ${fromIso} to ${untilIso}.`,
          data: { type: "general" },
        },
        trigger: null,
      })
      .catch(() => {});

    return ok(db.schedule);
  },
  async resume() {
    await delay();
    const db = await mutateDb((d) => {
      d.schedule = {
        ...d.schedule,
        isPaused: false,
        pausedFromIso: undefined,
        pausedUntilIso: undefined,
      };
      const primaryVehicle = d.vehicles[0] || {
        name: "BMW 5 Series",
        registrationNumber: "MH 02 AB 1234",
        parkingSlot: "B2-045",
      };
      d.notifications.push({
        id: `ntf-resume-${Date.now()}`,
        type: "general",
        title: "Service Resumed",
        body: `Washing for ${primaryVehicle.name} (${primaryVehicle.registrationNumber}) in Slot ${primaryVehicle.parkingSlot} has been resumed.`,
        createdAtIso: new Date().toISOString(),
        read: false,
        role: "cleaner",
      } as any);
    });

    getNotifications()
      .scheduleNotificationAsync({
        content: {
          title: "Service Resumed",
          body: "Washing service has been resumed.",
          data: { type: "general" },
        },
        trigger: null,
      })
      .catch(() => {});

    return ok(db.schedule);
  },
  async setPreferredSlot(slot) {
    await delay();
    const db = await mutateDb((d) => {
      d.schedule = { ...d.schedule, preferredSlot: slot };
    });
    return ok(db.schedule);
  },
  async updateInteriorDay(day) {
    await delay();
    const db = await getDb();

    // Check if an interior wash already occurred this month
    const now = new Date();
    const currentMonthPrefix = now.toISOString().slice(0, 7); // YYYY-MM

    const interiorCleanCompletedThisMonth = db.history.some(
      (record) =>
        record.status === "completed" &&
        (record.type === "Interior Clean" || record.type === "Full Service") &&
        record.dateIso.startsWith(currentMonthPrefix),
    );

    await mutateDb((d) => {
      if (interiorCleanCompletedThisMonth) {
        d.schedule.pendingInteriorCleanDay = day;
      } else {
        d.schedule.interiorCleanDay = day;
        d.schedule.pendingInteriorCleanDay = null;
      }
    });

    // Store current month as last updated month
    await AsyncStorage.setItem(
      "carsglow_schedule_last_updated_month",
      currentMonthPrefix,
    );

    return ok(db.schedule);
  },
};

const MOCK_JOBS_KEY = "carsglow_cleaner_jobs";
const OFFLINE_MODE_KEY = "carsglow_mock_offline";

const DEFAULT_CLEANER_JOBS: CleanerJob[] = [
  {
    id: "job1",
    vehicleName: "Honda Civic",
    plate: "KA01AB1234",
    slot: "A-12",
    societyName: "Sunnyville Society",
    requiresInterior: true,
    keyStatus: "guard",
    stepsDone: { ext: false, int: false, tire: false },
    beforeUri: null,
    afterUri: null,
    status: "pending",
  },
  {
    id: "job2",
    vehicleName: "Hyundai Creta",
    plate: "KA05XY9876",
    slot: "B-34",
    societyName: "Prestige Park",
    requiresInterior: false,
    stepsDone: { ext: false, int: false, tire: false },
    beforeUri: null,
    afterUri: null,
    status: "pending",
  },
  {
    id: "job3",
    vehicleName: "Tesla Model 3",
    plate: "KA03ZZ5555",
    slot: "C-08",
    societyName: "Sunnyville Society",
    requiresInterior: true,
    keyStatus: "guard",
    stepsDone: { ext: true, int: true, tire: true },
    beforeUri: "https://images.unsplash.com/photo-1563720223185-11003d516935",
    afterUri: "https://images.unsplash.com/photo-1563720223185-11003d516935",
    status: "completed",
  },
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
      }),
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
      data: groups[title],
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
    const isOffline = (await AsyncStorage.getItem(OFFLINE_MODE_KEY)) === "true";

    // Fetch the draft to get current progress
    const draftKey = `cleaner_draft_${jobId}`;
    const draftRaw = await AsyncStorage.getItem(draftKey);
    const draft = draftRaw ? JSON.parse(draftRaw) : {};

    if (isOffline) {
      // Save locally as failed_sync to represent "completed, but pending sync"
      const updatedDraft = { ...draft, status: "failed_sync" as const };
      await AsyncStorage.setItem(draftKey, JSON.stringify(updatedDraft));
      return fail("offline_error", "Device is offline. Saved to sync later.");
    }

    // Success sync: Merge updates into MOCK_JOBS_KEY and clean up the draft
    let stored = await AsyncStorage.getItem(MOCK_JOBS_KEY);
    let jobs: CleanerJob[] = stored ? JSON.parse(stored) : DEFAULT_CLEANER_JOBS;

    const targetJob = jobs.find((j) => j.id === jobId);
    const vehicleName = targetJob?.vehicleName || "BMW 5 Series";
    const plate = targetJob?.plate || "MH 02 AB 1234";

    jobs = jobs.map((job) => {
      if (job.id === jobId) {
        return {
          ...job,
          ...draft,
          status: "completed" as const,
        };
      }
      return job;
    });

    await AsyncStorage.setItem(MOCK_JOBS_KEY, JSON.stringify(jobs));
    await AsyncStorage.removeItem(draftKey); // Clear the draft since it's fully sync'd

    await mutateDb((db) => {
      addMockOwnerNotifications(db, vehicleName, plate);
    });

    return ok(true);
  },

  async syncOfflineJobs() {
    await delay();
    const isOffline = (await AsyncStorage.getItem(OFFLINE_MODE_KEY)) === "true";
    if (isOffline) {
      return fail("offline_error", "Cannot sync while offline.");
    }

    let stored = await AsyncStorage.getItem(MOCK_JOBS_KEY);
    let jobs: CleanerJob[] = stored ? JSON.parse(stored) : DEFAULT_CLEANER_JOBS;
    let successCount = 0;

    const drafts: Record<string, any> = {};
    for (const job of jobs) {
      const draftKey = `cleaner_draft_${job.id}`;
      const draftRaw = await AsyncStorage.getItem(draftKey);
      if (draftRaw) {
        drafts[job.id] = JSON.parse(draftRaw);
      }
    }

    await mutateDb((db) => {
      for (let i = 0; i < jobs.length; i++) {
        const job = jobs[i];
        const draft = drafts[job.id];
        if (draft && draft.status === "failed_sync") {
          jobs[i] = {
            ...job,
            ...draft,
            status: "completed" as const,
          };
          addMockOwnerNotifications(db, job.vehicleName, job.plate);
          successCount++;
        }
      }
    });

    for (const job of jobs) {
      const draft = drafts[job.id];
      if (draft && draft.status === "failed_sync") {
        const draftKey = `cleaner_draft_${job.id}`;
        await AsyncStorage.removeItem(draftKey);
      }
    }

    await AsyncStorage.setItem(MOCK_JOBS_KEY, JSON.stringify(jobs));
    return ok({ successCount });
  },
};
