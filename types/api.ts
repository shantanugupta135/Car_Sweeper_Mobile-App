/**
 * admin   — the product owner; full access across the platform (web portal only)
 * cleaner — cleans cars, scoped to their assigned society
 * owner   — a car owner / subscriber, scoped to their own vehicles
 */
export type Role = 'owner' | 'cleaner' | 'admin';
export type VehicleType = 'sedan' | 'suv' | 'hatchback' | 'bike';
export type CleaningStatusValue = 'waiting' | 'cleaning' | 'completed' | 'skipped';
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
  /** `in_review` is set by the admin portal while a resolution is in flight. */
  status: 'open' | 'in_review' | 'resolved';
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
  userId?: string;
}

export interface ScheduleState {
  preferredSlot: TimeSlot;
  pausedFromIso?: string;
  pausedUntilIso?: string;
  isPaused: boolean;
  interiorCleanDay?: string | null;
  pendingInteriorCleanDay?: string | null;
}

export interface CleanerJob {
  id: string;
  vehicleName: string;
  plate: string;
  slot: string;
  societyName: string;
  requiresInterior: boolean;
  keyStatus?: 'guard' | 'cleaner' | 'not_handed_over';
  stepsDone: Record<string, boolean>;
  beforeUri: string | null;
  afterUri: string | null;
  intBeforeUri?: string | null;
  intAfterUri?: string | null;
  status: 'pending' | 'completed' | 'syncing' | 'failed_sync';
}

export interface CleanerSocietyTask {
  title: string;
  data: CleanerJob[];
}
