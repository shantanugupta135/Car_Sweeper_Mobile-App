import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  ApiError,
  ApiResult,
  AppNotification,
  CleaningJob,
  Complaint,
  ScheduleState,
  ServiceRecord,
  UserSubscription,
  Vehicle,
  WashPhotoSet,
} from '@/types/api';
import {
  seedHistory,
  seedJob,
  seedNotifications,
  seedPhotoSets,
  seedSchedule,
  seedSubscription,
  seedVehicles,
} from './seed';

const DB_KEY = 'carsglow_mock_db_v1';

export interface MockDb {
  vehicles: Vehicle[];
  job: CleaningJob | null;
  subscription: UserSubscription | null;
  history: ServiceRecord[];
  photoSets: WashPhotoSet[];
  complaints: Complaint[];
  notifications: AppNotification[];
  schedule: ScheduleState;
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function freshDb(): MockDb {
  return {
    vehicles: deepClone(seedVehicles),
    job: deepClone(seedJob),
    subscription: deepClone(seedSubscription),
    history: deepClone(seedHistory),
    photoSets: deepClone(seedPhotoSets),
    complaints: [],
    notifications: deepClone(seedNotifications),
    schedule: deepClone(seedSchedule),
  };
}

let cache: MockDb | null = null;

export async function getDb(): Promise<MockDb> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(DB_KEY);
    cache = raw ? (JSON.parse(raw) as MockDb) : freshDb();
  } catch {
    cache = freshDb();
  }
  return cache;
}

export async function mutateDb(fn: (db: MockDb) => void): Promise<MockDb> {
  const db = await getDb();
  fn(db);
  await AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
  return db;
}

export async function resetDb(): Promise<void> {
  cache = null;
  await AsyncStorage.removeItem(DB_KEY);
}

export function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}

export function ok<T>(data: T): ApiResult<T> {
  return { data };
}

export function fail<T>(code: string, message: string): ApiResult<T> {
  const error: ApiError = { code, message };
  return { error };
}
