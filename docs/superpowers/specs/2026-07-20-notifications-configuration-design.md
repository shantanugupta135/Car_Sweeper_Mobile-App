# Notification Configuration Design

This document details the design for configuring all possible and important notifications for the CarSweeper app, supporting both the **Consumer (Owner)** and the **Cleaner** roles.

---

## 1. Notification Events & Routing Matrix

The following table summarizes the notifications configured, the target recipient, the database event, and the message content:

| Recipient Role | Event Trigger | Notification Type | Notification Title | Notification Body |
| :--- | :--- | :--- | :--- | :--- |
| **Consumer (Owner)** | Cleaning Job started (cleaner arrives) | `arrival` | `Cleaner Arrived` | `{cleanerName} has arrived and started cleaning your {vehicleName}.` |
| **Consumer (Owner)** | Cleaning Job completed | `completed` | `Wash Completed` | `Exterior wash for your {vehicleName} ({plate}) was completed.` |
| **Consumer (Owner)** | Wash photos uploaded / submitted | `photos` | `Wash Photos Ready` | `Before & after photos for your {vehicleName} are ready to view.` |
| **Consumer (Owner)** | Subscription Plan Purchased / Renewed | `billing` | `Subscription Active` | `Your subscription to {planName} is active. Enjoy daily washes!` |
| **Consumer (Owner)** | Complaint resolved by admin/cleaner | `general` | `Complaint Resolved` | `Your complaint regarding {issueLabel} has been marked as resolved.` |
| **Cleaner** | New vehicle added in their society | `general` | `New Vehicle Assigned` | `A new {vehicleType} ({plate}) in {societyName} (Slot {slot}) requires daily washing.` |
| **Cleaner** | Schedule paused by owner | `general` | `Service Paused` | `Washing for {vehicleName} ({plate}) in Slot {slot} is paused from {from} to {until}.` |
| **Cleaner** | Schedule resumed by owner | `general` | `Service Resumed` | `Washing for {vehicleName} ({plate}) in Slot {slot} has been resumed.` |
| **Cleaner** | Complaint raised by owner | `general` | `Complaint Raised` | `A complaint was raised for {vehicleName} ({plate}): "{description}"` |

---

## 2. Technical Design

To ensure the notification system is robust and functions identically across database updates (whether from the mobile app, backend/cron jobs, admin panel, or offline-sync operations), we will implement a dual-layer strategy:

1. **Production (Supabase Backend)**: Real Postgres Database Triggers automatically inserting notification rows on table inserts/updates.
2. **Development / Demo (Client-Side Mock)**: Matching TypeScript interceptors in `services/mock/services.ts` that write notifications into the mock AsyncStorage database.

### 2.1 Database Schema Mapping

The database table `notifications` is defined as:
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('arrival', 'completed', 'photos', 'billing', 'general')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  service_id UUID REFERENCES service_records(id) ON DELETE SET NULL,
  created_at_iso TIMESTAMPTZ DEFAULT NOW()
);
```

We will expose the `user_id` mapping in our TypeScript entity definition `AppNotification`:
```typescript
// types/api.ts
export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAtIso: string;
  read: boolean;
  serviceId?: string;
  userId?: string; // Links notification to specific recipient
}
```

And map `user_id` to `userId` in `services/supabase/notifications.ts`.

### 2.2 Postgres Triggers (Supabase Migration)

We will create a new SQL migration containing database triggers to automate notification insertion:

1. **Trigger on `cleaning_jobs` (Arrival, Completion, Photos)**:
   - When status changes from `waiting` to `cleaning`, lookup the owner of the vehicle and insert `arrival` notification.
   - When status changes to `completed`, lookup the owner and insert `completed` notification.
2. **Trigger on `wash_photo_sets` (Photos Ready)**:
   - When a photo set is inserted, lookup the service record -> vehicle -> owner, and insert `photos` notification.
3. **Trigger on `user_subscriptions` (Billing/Active Subscription)**:
   - When active subscription is created/renewed, lookup the user and insert `billing` notification.
4. **Trigger on `vehicles` (New Vehicle Added)**:
   - When a new vehicle is added, find all cleaners in the vehicle's society (`profiles.role = 'cleaner' AND profiles.society_id = NEW.society_id`) and insert `general` notification for each.
5. **Trigger on `schedules` (Schedule Paused / Resumed)**:
   - When `is_paused` changes, look up the vehicle's cleaners and notify them of the pause/resume event.
6. **Trigger on `complaints` (Complaint Raised / Resolved)**:
   - When complaint is inserted, find the cleaner assigned to that vehicle's cleaning job (or cleaners in the society) and notify them of `Complaint Raised`.
   - When status changes to `resolved`, notify the vehicle owner of `Complaint Resolved`.

### 2.3 Mock Services Implementation

For the mock database service `services/mock/services.ts`, we will intercept calls and modify `db.notifications`:
- **`mockVehicleService.add`**: Notify cleaners in the society.
- **`mockScheduleService.pause` / `resume`**: Notify cleaners of pause/resume.
- **`mockFeedbackService.submitComplaint`**: Notify cleaners of complaint.
- **`mockSubscriptionService.subscribe`**: Notify owner of active subscription.
- **`mockCleanerService.completeJob` & `syncOfflineJobs`**: Notify owner of arrival (when first step completed), photos ready (when photos uploaded), and wash completion.

### 2.4 User Interface Integration

1. **Notification List Filtering**: 
   Update `mockNotificationService.list()` to fetch the logged-in user from AsyncStorage and filter `db.notifications` so owners only see owner notifications and cleaners only see cleaner notifications.
2. **Cleaner Tab Notification Bell**:
   Add a `NotificationBell` to the header of the cleaner dashboard (`app/(cleaner-tabs)/index.tsx`) using the `AppHeader`'s `right` prop.
3. **Bell Theme Support**:
   Update `NotificationBell.tsx` to support a `theme` prop (`'light' | 'dark'`), applying light colors (`lightColors`) for the cleaner's light-themed interface and standard colors for the owner's dark-themed interface.
