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

