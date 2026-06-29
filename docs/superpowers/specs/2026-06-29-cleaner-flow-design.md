# Cleaner Flow Architecture Design

This document outlines the architecture for the cleaner experience in the Car Sweeper app. 

## Routing & Navigation
- **Role-based Redirection**: `app/index.tsx` and `app/_layout.tsx` will be updated. If `user.role === 'cleaner'`, redirect to `app/(cleaner-tabs)`. Otherwise, continue routing to `app/(tabs)`.
- **Cleaner Tabs**:
  - `app/(cleaner-tabs)/index.tsx`: The Tasks (Home) screen.
  - `app/(cleaner-tabs)/history.tsx`: The completed washes screen.
  - `app/(cleaner-tabs)/profile.tsx`: Cleaner profile, stats, and logout.

## Tasks Screen (Home)
- **Unified List Layout**: Displays all vehicles assigned to the cleaner for the day.
- **Grouping**: Uses a `SectionList` to group vehicles by `societyName`.
- **Vehicle Cards**: Display vehicle model, license plate, and parking slot to help the cleaner quickly locate the car.

## Job Execution Flow (`app/job/[id].tsx`)
Clicking on a vehicle opens the Job Detail screen where the wash is recorded.

### Photo Capture
To support the owner's `PhotoComparePair` view, the cleaner must capture:
1. **Before Photo**: Taken before the wash starts.
2. **After Photo**: Taken once the wash is complete.
The UI will use `expo-image-picker` or `expo-camera` to let the cleaner snap these photos. 

### Checklist
- A list of `CleaningStep` items (e.g., Exterior, Interior).
- The cleaner toggles each step as they work.

### Completion
- The "Complete Wash" button remains disabled until:
  - All checklist items are checked.
  - Both the Before and After photos have been captured.
- Clicking "Complete Wash" submits the job, uploads the photos to create the `WashPhotoSet`, and marks the service as `completed`.
