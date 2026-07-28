-- =============================================================================
-- Push delivery
--
-- The notification triggers write rows into `notifications`, and the mobile app
-- stores `profiles.expo_push_token` — but nothing ever connected the two, so no
-- push was ever delivered. This forwards each new notification to the
-- `send-push` edge function via pg_net.
--
-- Configure once per project (values are read at trigger time, so the trigger is
-- inert until they are set):
--
--   ALTER DATABASE postgres SET app.settings.functions_url =
--     'https://<project-ref>.supabase.co/functions/v1';
--   ALTER DATABASE postgres SET app.settings.push_hook_secret = '<PUSH_HOOK_SECRET>';
--
-- Then set the same secret on the function:
--   supabase secrets set PUSH_HOOK_SECRET='<PUSH_HOOK_SECRET>'
-- =============================================================================

-- pg_net may need enabling from the dashboard (Database > Extensions) on some
-- projects. Don't let that abort the rest of the migration — the trigger below
-- degrades to a warning without it, and in-app notifications keep working.
DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Could not enable pg_net (%). Enable it under Database > Extensions to get push delivery.', SQLERRM;
END $$;

CREATE OR REPLACE FUNCTION dispatch_push_notification()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $$
DECLARE
  v_functions_url TEXT;
  v_secret TEXT;
BEGIN
  v_functions_url := current_setting('app.settings.functions_url', TRUE);
  v_secret := current_setting('app.settings.push_hook_secret', TRUE);

  -- Not configured yet — the in-app notification row still exists, we just
  -- skip the push rather than failing the write that created it.
  IF v_functions_url IS NULL OR v_secret IS NULL THEN
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := v_functions_url || '/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-push-secret', v_secret
    ),
    body := jsonb_build_object('notificationId', NEW.id)
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Never let a push failure roll back a completed wash or a resolved complaint.
  RAISE WARNING 'dispatch_push_notification failed: %', SQLERRM;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_dispatch_push_notification
  AFTER INSERT ON notifications
  FOR EACH ROW
  EXECUTE FUNCTION dispatch_push_notification();
