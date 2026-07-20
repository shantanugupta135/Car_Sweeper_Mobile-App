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
  CleanerJob,
  CleanerSocietyTask,
  User,
} from '@/types/api';

export interface AuthService {
  sendOtp(phone: string): Promise<ApiResult<boolean>>;
  verifyOtp(phone: string, otp: string): Promise<ApiResult<{ session: Session; isNewUser: boolean }>>;
  googleLogin(): Promise<ApiResult<{ session: Session; isNewUser: boolean }>>;
  logout(): Promise<void>;
  restoreSession(): Promise<Session | null>;
  completeOnboarding(userUpdates: Partial<User>): Promise<ApiResult<Session>>;
  registerPushToken(token: string): Promise<ApiResult<void>>;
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
  updateInteriorDay(day: string): Promise<ApiResult<ScheduleState>>;
}

export interface CleanerService {
  getTasks(): Promise<ApiResult<CleanerSocietyTask[]>>;
  saveDraft(jobId: string, updates: Partial<CleanerJob>): Promise<ApiResult<void>>;
  getDraft(jobId: string): Promise<ApiResult<Partial<CleanerJob> | null>>;
  completeJob(jobId: string): Promise<ApiResult<boolean>>;
  syncOfflineJobs(): Promise<ApiResult<{ successCount: number }>>;
}
