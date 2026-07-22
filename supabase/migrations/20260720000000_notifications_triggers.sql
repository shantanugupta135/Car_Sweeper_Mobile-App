-- Automated Notifications Triggers Migration

-- 1. Helper function to create arrival, photo, and completed notifications for cleaning jobs
CREATE OR REPLACE FUNCTION handle_cleaning_job_notifications()
RETURNS TRIGGER AS $$
DECLARE
  v_owner_id UUID;
  v_vehicle_name TEXT;
  v_cleaner_name TEXT;
BEGIN
  -- Look up owner and vehicle name
  SELECT owner_id, name INTO v_owner_id, v_vehicle_name
  FROM vehicles
  WHERE id = NEW.vehicle_id;

  -- Look up cleaner name if assigned
  IF NEW.cleaner_id IS NOT NULL THEN
    SELECT name INTO v_cleaner_name
    FROM profiles
    WHERE id = NEW.cleaner_id;
  ELSE
    v_cleaner_name := 'Your cleaner';
  END IF;

  -- Cleaner Arrival (Waiting -> Cleaning)
  IF OLD.status = 'waiting' AND NEW.status = 'cleaning' THEN
    INSERT INTO notifications (user_id, type, title, body)
    VALUES (
      v_owner_id,
      'arrival',
      'Cleaner Arrived',
      v_cleaner_name || ' has arrived and started cleaning your ' || v_vehicle_name || '.'
    );
  END IF;

  -- Wash Completed (Cleaning -> Completed)
  IF OLD.status <> 'completed' AND NEW.status = 'completed' THEN
    INSERT INTO notifications (user_id, type, title, body)
    VALUES (
      v_owner_id,
      'completed',
      'Wash Completed',
      'Exterior wash for your ' || v_vehicle_name || ' was completed.'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_cleaning_job_notifications
  AFTER UPDATE ON cleaning_jobs
  FOR EACH ROW
  EXECUTE FUNCTION handle_cleaning_job_notifications();


-- 2. Trigger for Wash Photos Ready
CREATE OR REPLACE FUNCTION handle_wash_photo_notifications()
RETURNS TRIGGER AS $$
DECLARE
  v_owner_id UUID;
  v_vehicle_name TEXT;
BEGIN
  -- Look up vehicle owner and vehicle name through service_records
  SELECT v.owner_id, v.name INTO v_owner_id, v_vehicle_name
  FROM service_records s
  JOIN vehicles v ON s.vehicle_id = v.id
  WHERE s.id = NEW.service_id;

  INSERT INTO notifications (user_id, type, title, body, service_id)
  VALUES (
    v_owner_id,
    'photos',
    'Wash Photos Ready',
    'Before & after photos for your ' || v_vehicle_name || ' are ready to view.',
    NEW.service_id
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_wash_photo_notifications
  AFTER INSERT ON wash_photo_sets
  FOR EACH ROW
  EXECUTE FUNCTION handle_wash_photo_notifications();


-- 3. Trigger for Subscription Activated / Billing
CREATE OR REPLACE FUNCTION handle_subscription_notifications()
RETURNS TRIGGER AS $$
DECLARE
  v_plan_name TEXT;
BEGIN
  IF NEW.active = TRUE AND (OLD.active IS NULL OR OLD.active = FALSE) THEN
    SELECT name INTO v_plan_name
    FROM subscription_plans
    WHERE id = NEW.plan_id;

    INSERT INTO notifications (user_id, type, title, body)
    VALUES (
      NEW.user_id,
      'billing',
      'Subscription Active',
      'Your subscription to ' || COALESCE(v_plan_name, 'Shield Plan') || ' is active. Enjoy daily washes!'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_subscription_notifications
  AFTER INSERT OR UPDATE ON user_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION handle_subscription_notifications();


-- 4. Trigger for New Vehicle Added (Notify Cleaners in Society)
CREATE OR REPLACE FUNCTION handle_new_vehicle_notifications()
RETURNS TRIGGER AS $$
DECLARE
  v_cleaner_id UUID;
  v_society_name TEXT;
BEGIN
  -- Get society name
  SELECT name INTO v_society_name
  FROM societies
  WHERE id = NEW.society_id;

  -- Notify all cleaners in the society
  FOR v_cleaner_id IN
    SELECT id FROM profiles WHERE role = 'cleaner' AND society_id = NEW.society_id
  LOOP
    INSERT INTO notifications (user_id, type, title, body)
    VALUES (
      v_cleaner_id,
      'general',
      'New Vehicle Assigned',
      'A new ' || NEW.type || ' (' || NEW.registration_number || ') in ' || COALESCE(v_society_name, 'your society') || ' (Slot ' || NEW.parking_slot || ') requires daily washing.'
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_new_vehicle_notifications
  AFTER INSERT ON vehicles
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_vehicle_notifications();


-- 5. Trigger for Schedule Paused / Resumed (Notify Cleaners)
CREATE OR REPLACE FUNCTION handle_schedule_notifications()
RETURNS TRIGGER AS $$
DECLARE
  v_cleaner_id UUID;
  v_vehicle_name TEXT;
  v_plate TEXT;
  v_slot TEXT;
  v_society_id UUID;
BEGIN
  -- Look up vehicle details
  SELECT name, registration_number, parking_slot, society_id INTO v_vehicle_name, v_plate, v_slot, v_society_id
  FROM vehicles
  WHERE id = NEW.vehicle_id;

  -- Notify cleaners when paused state changes
  IF OLD.is_paused = FALSE AND NEW.is_paused = TRUE THEN
    FOR v_cleaner_id IN
      SELECT id FROM profiles WHERE role = 'cleaner' AND society_id = v_society_id
    LOOP
      INSERT INTO notifications (user_id, type, title, body)
      VALUES (
        v_cleaner_id,
        'general',
        'Service Paused',
        'Washing for ' || v_vehicle_name || ' (' || v_plate || ') in Slot ' || v_slot || ' is paused' || 
        CASE WHEN NEW.paused_from_iso IS NOT NULL THEN ' from ' || NEW.paused_from_iso ELSE '' END || 
        CASE WHEN NEW.paused_until_iso IS NOT NULL THEN ' until ' || NEW.paused_until_iso ELSE '' END || '.'
      );
    END LOOP;
  ELSIF OLD.is_paused = TRUE AND NEW.is_paused = FALSE THEN
    FOR v_cleaner_id IN
      SELECT id FROM profiles WHERE role = 'cleaner' AND society_id = v_society_id
    LOOP
      INSERT INTO notifications (user_id, type, title, body)
      VALUES (
        v_cleaner_id,
        'general',
        'Service Resumed',
        'Washing for ' || v_vehicle_name || ' (' || v_plate || ') in Slot ' || v_slot || ' has been resumed.'
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_schedule_notifications
  AFTER UPDATE OF is_paused ON schedules
  FOR EACH ROW
  EXECUTE FUNCTION handle_schedule_notifications();


-- 6. Trigger for Complaints (Complaint Raised -> Cleaners / Complaint Resolved -> Owner)
CREATE OR REPLACE FUNCTION handle_complaint_notifications()
RETURNS TRIGGER AS $$
DECLARE
  v_owner_id UUID;
  v_cleaner_id UUID;
  v_vehicle_name TEXT;
  v_plate TEXT;
  v_society_id UUID;
  v_issue_label TEXT;
BEGIN
  -- Look up vehicle and owner info
  SELECT owner_id, name, registration_number, society_id INTO v_owner_id, v_vehicle_name, v_plate, v_society_id
  FROM vehicles
  WHERE id = NEW.vehicle_id;

  -- Look up issue label
  SELECT label INTO v_issue_label
  FROM complaint_issues
  WHERE id = NEW.issue_id;

  -- Complaint Raised: Notify Assigned Cleaner or Society Cleaners
  IF TG_OP = 'INSERT' THEN
    -- Try to find the most recently active cleaner who cleaned this vehicle
    SELECT cleaner_id INTO v_cleaner_id
    FROM cleaning_jobs
    WHERE vehicle_id = NEW.vehicle_id AND cleaner_id IS NOT NULL
    ORDER BY created_at DESC LIMIT 1;

    IF v_cleaner_id IS NOT NULL THEN
      INSERT INTO notifications (user_id, type, title, body)
      VALUES (
        v_cleaner_id,
        'general',
        'Complaint Raised',
        'A complaint was raised for ' || v_vehicle_name || ' (' || v_plate || '): "' || COALESCE(NEW.description, v_issue_label) || '".'
      );
    ELSE
      -- Fallback: notify all cleaners in the society
      FOR v_cleaner_id IN
        SELECT id FROM profiles WHERE role = 'cleaner' AND society_id = v_society_id
      LOOP
        INSERT INTO notifications (user_id, type, title, body)
        VALUES (
          v_cleaner_id,
          'general',
          'Complaint Raised',
          'A complaint was raised for ' || v_vehicle_name || ' (' || v_plate || '): "' || COALESCE(NEW.description, v_issue_label) || '".'
        );
      END LOOP;
    END IF;
  END IF;

  -- Complaint Resolved: Notify Owner
  IF TG_OP = 'UPDATE' AND OLD.status = 'open' AND NEW.status = 'resolved' THEN
    INSERT INTO notifications (user_id, type, title, body)
    VALUES (
      v_owner_id,
      'general',
      'Complaint Resolved',
      'Your complaint regarding "' || COALESCE(v_issue_label, 'wash quality') || '" has been resolved.'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_complaint_notifications
  AFTER INSERT OR UPDATE ON complaints
  FOR EACH ROW
  EXECUTE FUNCTION handle_complaint_notifications();
