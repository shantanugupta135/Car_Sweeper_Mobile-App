import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './client';
import type { CleanerService } from '../contracts';
import type { CleanerSocietyTask, CleanerJob, ApiResult } from '@/types/api';

const DRAFT_PREFIX = 'carsglow_job_draft_';
const QUEUE_KEY = 'carsglow_job_sync_queue';
const PHOTO_BUCKET = 'wash-photos';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** A job the cleaner finished but could not push yet (no signal, server error). */
interface QueuedJob {
  jobId: string;
  vehicleId: string;
  requiresInterior: boolean;
  stepsDone: Record<string, boolean>;
  keyStatus?: string;
  beforeUri: string | null;
  afterUri: string | null;
  intBeforeUri?: string | null;
  intAfterUri?: string | null;
  queuedAtIso: string;
}

async function readQueue(): Promise<QueuedJob[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedJob[]) : [];
  } catch {
    return [];
  }
}

async function writeQueue(queue: QueuedJob[]): Promise<void> {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

/**
 * Push a captured photo into storage and return its public URL.
 * Returns the original URI on failure so the caller can still queue the job —
 * a later sync retries the upload.
 */
async function uploadPhoto(localUri: string | null | undefined, jobId: string, label: string): Promise<string | null> {
  if (!localUri) return null;
  if (!localUri.startsWith('file:') && !localUri.startsWith('content:')) return localUri;

  try {
    const response = await fetch(localUri);
    const blob = await response.blob();
    const extension = localUri.split('.').pop()?.split('?')[0] || 'jpg';
    const path = `${jobId}/${label}-${Date.now()}.${extension}`;

    const { error } = await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: true });

    if (error) return localUri;

    const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  } catch {
    return localUri;
  }
}

/** Write the completion through in one place — used online and when draining the queue. */
async function pushCompletion(entry: QueuedJob): Promise<{ ok: true } | { ok: false; message: string }> {
  const [beforeUrl, afterUrl, intBeforeUrl, intAfterUrl] = await Promise.all([
    uploadPhoto(entry.beforeUri, entry.jobId, 'ext-before'),
    uploadPhoto(entry.afterUri, entry.jobId, 'ext-after'),
    uploadPhoto(entry.intBeforeUri, entry.jobId, 'int-before'),
    uploadPhoto(entry.intAfterUri, entry.jobId, 'int-after'),
  ]);

  const { data, error } = await supabase.functions.invoke('sync-cleaner-offline', {
    body: {
      jobs: [
        {
          id: entry.jobId,
          vehicleId: entry.vehicleId,
          requiresInterior: entry.requiresInterior,
          stepsDone: entry.stepsDone,
          keyStatus: entry.keyStatus,
          beforeUrl,
          afterUrl,
          intBeforeUrl,
          intAfterUrl,
          completedAtIso: entry.queuedAtIso,
        },
      ],
    },
  });

  if (error) return { ok: false, message: error.message };
  if (data?.error) return { ok: false, message: data.error.message ?? 'Sync failed' };
  return { ok: true };
}

export const supabaseCleanerService: CleanerService = {
  /**
   * Today's roster for the signed-in cleaner, grouped by society.
   * Previously this returned every cleaning job RLS would allow, of any age and
   * assigned to anyone, so a cleaner saw historical and other people's work.
   */
  async getTasks(): Promise<ApiResult<CleanerSocietyTask[]>> {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: { code: 'NO_SESSION', message: 'Not signed in' } };

    const { data, error } = await supabase
      .from('cleaning_jobs')
      .select('*, vehicles(*, societies(name))')
      .eq('created_at', todayIso())
      .or(`cleaner_id.eq.${user.id},cleaner_id.is.null`)
      .order('status', { ascending: true });

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };

    const queue = await readQueue();
    const queuedIds = new Set(queue.map((q) => q.jobId));

    const jobsMap: Record<string, CleanerJob[]> = {};
    for (const item of data ?? []) {
      const societyName = item.vehicles?.societies?.name || 'Unassigned';
      if (!jobsMap[societyName]) jobsMap[societyName] = [];

      const status: CleanerJob['status'] =
        item.status === 'completed' ? 'completed' : queuedIds.has(item.id) ? 'failed_sync' : 'pending';

      jobsMap[societyName].push({
        id: item.id,
        vehicleName: item.vehicles?.name || 'Unknown Vehicle',
        plate: item.vehicles?.registration_number || '',
        slot: item.vehicles?.parking_slot || '',
        societyName,
        requiresInterior: (item.services ?? []).includes('Interior Clean'),
        keyStatus: (item.key_status ?? undefined) as CleanerJob['keyStatus'],
        status,
        stepsDone: (item.steps_done ?? {}) as Record<string, boolean>,
        beforeUri: item.before_photo_url ?? null,
        afterUri: item.after_photo_url ?? null,
        intBeforeUri: item.int_before_photo_url ?? null,
        intAfterUri: item.int_after_photo_url ?? null,
      });
    }

    return {
      data: Object.entries(jobsMap).map(([title, jobs]) => ({ title, data: jobs })),
    };
  },

  /**
   * Drafts stay on the device: a cleaner works through a basement with no
   * signal, and the previous no-op stub silently dropped every tick and photo.
   */
  async saveDraft(jobId: string, updates: Partial<CleanerJob>): Promise<ApiResult<void>> {
    try {
      const key = `${DRAFT_PREFIX}${jobId}`;
      const raw = await AsyncStorage.getItem(key);
      const current = raw ? JSON.parse(raw) : {};
      await AsyncStorage.setItem(key, JSON.stringify({ ...current, ...updates }));
      return { data: undefined };
    } catch (err) {
      return { error: { code: 'DRAFT_ERROR', message: err instanceof Error ? err.message : 'Could not save progress' } };
    }
  },

  async getDraft(jobId: string): Promise<ApiResult<Partial<CleanerJob> | null>> {
    try {
      const raw = await AsyncStorage.getItem(`${DRAFT_PREFIX}${jobId}`);
      return { data: raw ? (JSON.parse(raw) as Partial<CleanerJob>) : null };
    } catch {
      return { data: null };
    }
  },

  /**
   * Completion is always durable. Resolves `true` when the wash reached the
   * server and `false` when it was queued on the device for a later sync —
   * either way the cleaner is done and the UI moves on.
   */
  async completeJob(jobId: string): Promise<ApiResult<boolean>> {
    const draftRaw = await AsyncStorage.getItem(`${DRAFT_PREFIX}${jobId}`);
    const draft: Partial<CleanerJob> = draftRaw ? JSON.parse(draftRaw) : {};

    const { data: job, error: jobError } = await supabase
      .from('cleaning_jobs')
      .select('vehicle_id, services')
      .eq('id', jobId)
      .maybeSingle();

    if (jobError) return { error: { code: 'DB_ERROR', message: jobError.message } };
    if (!job) return { error: { code: 'NOT_FOUND', message: 'Job not found' } };

    const entry: QueuedJob = {
      jobId,
      vehicleId: job.vehicle_id,
      requiresInterior: (job.services ?? []).includes('Interior Clean'),
      stepsDone: draft.stepsDone ?? {},
      keyStatus: draft.keyStatus,
      beforeUri: draft.beforeUri ?? null,
      afterUri: draft.afterUri ?? null,
      intBeforeUri: draft.intBeforeUri ?? null,
      intAfterUri: draft.intAfterUri ?? null,
      queuedAtIso: new Date().toISOString(),
    };

    const result = await pushCompletion(entry);

    if (!result.ok) {
      const queue = await readQueue();
      if (!queue.some((q) => q.jobId === jobId)) {
        await writeQueue([...queue, entry]);
      }
      return { data: false };
    }

    await AsyncStorage.removeItem(`${DRAFT_PREFIX}${jobId}`);
    return { data: true };
  },

  async syncOfflineJobs(): Promise<ApiResult<{ successCount: number }>> {
    const queue = await readQueue();
    if (queue.length === 0) return { data: { successCount: 0 } };

    const remaining: QueuedJob[] = [];
    let successCount = 0;

    for (const entry of queue) {
      const result = await pushCompletion(entry);
      if (result.ok) {
        successCount += 1;
        await AsyncStorage.removeItem(`${DRAFT_PREFIX}${entry.jobId}`);
      } else {
        remaining.push(entry);
      }
    }

    await writeQueue(remaining);
    return { data: { successCount } };
  },
};
