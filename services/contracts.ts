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
