-- Add interior cleaning day columns to schedules
ALTER TABLE schedules
ADD COLUMN interior_clean_day TEXT CHECK (interior_clean_day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')) DEFAULT 'Sunday',
ADD COLUMN pending_interior_clean_day TEXT CHECK (pending_interior_clean_day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'));
