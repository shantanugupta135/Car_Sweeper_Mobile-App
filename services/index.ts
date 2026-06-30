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
export const cleanerService = mockCleanerService;
