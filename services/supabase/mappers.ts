import type {
  AppNotification,
  CleaningJob,
  Role,
  ServiceRecord,
  User,
  Vehicle,
  VehicleType,
} from '@/types/api';

/** Normalise an Indian mobile number to E.164 so client and edge agree on the key. */
export function normalisePhone(raw: string): string {
  const trimmed = (raw ?? '').toString().trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) return trimmed.replace(/[^\d+]/g, '');
  const digits = trimmed.replace(/\D/g, '');
  return digits.length > 10 ? `+${digits}` : `+91${digits}`;
}

export function initialsFor(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * profiles row (snake_case, joined with societies) -> User.
 * The previous implementation cast the raw row straight to User, which left
 * societyId / societyName / avatarInitials undefined everywhere in the UI.
 */
export function toUser(row: any): User {
  return {
    id: row.id,
    name: row.name ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    role: (row.role ?? 'owner') as Role,
    avatarInitials: initialsFor(row.name),
    societyId: row.society_id ?? '',
    societyName: row.societies?.name ?? row.society_name ?? '',
  };
}

export function toVehicle(row: any): Vehicle {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name ?? [row.make, row.model].filter(Boolean).join(' ') ?? '',
    registrationNumber: row.registration_number ?? '',
    type: (row.type ?? 'sedan') as VehicleType,
    societyName: row.societies?.name ?? row.society_name ?? '',
    parkingSlot: row.parking_slot ?? '',
    healthScore: row.health_score ?? 100,
  };
}

export function toCleaningJob(row: any): CleaningJob {
  return {
    id: row.id,
    vehicleId: row.vehicle_id,
    status: row.status === 'skipped' ? 'skipped' : row.status,
    progress: row.progress ?? 0,
    cleaner: {
      id: row.cleaner_id ?? '',
      name: row.profiles?.name ?? 'Your cleaner',
      rating: Number(row.profiles?.rating ?? 5),
      phone: row.profiles?.phone ?? '',
    },
    startTime: row.start_time ?? '',
    estimatedEnd: row.estimated_end ?? '',
    services: row.services ?? [],
    steps: Array.isArray(row.steps) ? row.steps : [],
  };
}

export function toServiceRecord(row: any): ServiceRecord {
  return {
    id: row.id,
    vehicleId: row.vehicle_id,
    dateIso: row.date_iso,
    time: row.time ?? '',
    type: row.type ?? 'Daily Wash',
    status: row.status,
    rating: row.rating ?? 0,
    cleanerName: row.cleaner_name ?? '',
  };
}

export function toNotification(row: any): AppNotification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    createdAtIso: row.created_at_iso,
    read: row.read ?? false,
    serviceId: row.service_id ?? undefined,
    userId: row.user_id ?? undefined,
  };
}
