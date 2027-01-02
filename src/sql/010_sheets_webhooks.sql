-- ============================================================
-- 010_sheets_webhooks.sql
-- Sends every insert/update/delete on the synced tables to the
-- Vercel route /api/sheets-sync, which mirrors it into Google Sheets.
-- Uses the pg_net extension directly, so Supabase "Database Webhooks"
-- do not need to be enabled.
--
-- BEFORE RUNNING: replace the two placeholders in the function below.
-- Do NOT commit the real secret. It must equal SHEETS_WEBHOOK_SECRET on Vercel.
--   <YOUR_DOMAIN>  domain only, no https://  e.g. your-app.vercel.app
--   <SECRET>       the same value as SHEETS_WEBHOOK_SECRET
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.notify_sheets_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://<YOUR_DOMAIN>/api/sheets-sync',
    body := jsonb_build_object(
      'type',       TG_OP,
      'table',      TG_TABLE_NAME,
      'schema',     TG_TABLE_SCHEMA,
      'record',     CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END,
      'old_record', CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END
    ),
    headers := jsonb_build_object(
      'Content-Type',     'application/json',
      'x-webhook-secret', '<SECRET>'
    ),
    timeout_milliseconds := 5000
  );
  RETURN COALESCE(NEW, OLD);
EXCEPTION WHEN OTHERS THEN
  -- Never block a save because the sheet sync failed.
  RAISE WARNING 'sheets sync failed: %', SQLERRM;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'quality_control_records',
    'coa_issued',
    'coa_batch_entry',
    'dryer_logs',
    'slurry_operator_job_cards',
    'slurry_operator_motor_amp',
    'process_job_cards',
    'batch_traceability',
    'slurry_consumption',
    'thermopack_job_cards',
    'motor_amp_status'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS sheets_sync ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER sheets_sync
         AFTER INSERT OR UPDATE OR DELETE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION public.notify_sheets_sync()',
      t
    );
  END LOOP;
END $$;
