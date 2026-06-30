# Design Document: Cleaner Flow Enhancements
Date: 2026-06-30

We are upgrading the cleaner's workflow to include offline draft capabilities, a live dashboard showing progress and sync status, and key status management for interior wash tasks.

## User Flow & Requirements

1. **Daily Dashboard:**
   - Positioned at the top of the "Today's Tasks" list.
   - Shows active progress (e.g. `2/5 Completed`).
   - Shows offline status/pending sync count.
   - Displays a "Sync" action when jobs are queued for upload.

2. **Offline Drafts & Local Caching:**
   - Any progress (checked items, before/after photos, key status) is saved immediately to local storage (`AsyncStorage`).
   - If a cleaner goes offline or is in a basement with no network connection, completing a job marks it as `completed` locally and flags it as `pending_sync`.
   - A manual sync or network status trigger pushes these jobs online once connectivity is resolved.

3. **Key Status Indicator:**
   - For jobs requiring interior washing, cleaners can track where the keys are.
   - Statuses: "At Guard Room", "With Cleaner", "Not Handed Over".
   - Stored in local drafts alongside task checklist items.

## Architecture

A new `CleanerService` contract and implementation will manage fetching jobs, saving drafts, and synchronizing completed work.

```typescript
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
  status: 'pending' | 'completed' | 'syncing' | 'failed_sync';
}
```

We will implement this service in `services/mock/services.ts` and use it within:
- `app/(cleaner-tabs)/index.tsx` (Today's Tasks Dashboard)
- `app/job/[id].tsx` (Wash Details)
