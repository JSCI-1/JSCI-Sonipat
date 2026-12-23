-- ============================================================
-- 007_qcr_rls_policies.sql
-- Adds RLS policies to quality_control_records so the browser
-- client (anon key) can INSERT and SELECT records.
-- The table has RLS enabled but no policies were defined,
-- which blocks every operation from the browser.
-- ============================================================

-- Enable RLS if not already (idempotent)
ALTER TABLE public.quality_control_records ENABLE ROW LEVEL SECURITY;

-- Drop any existing policies first (idempotent re-run safety)
DROP POLICY IF EXISTS "qcr_select" ON public.quality_control_records;
DROP POLICY IF EXISTS "qcr_insert" ON public.quality_control_records;
DROP POLICY IF EXISTS "qcr_update" ON public.quality_control_records;

-- Allow any authenticated or anonymous client to read all records.
-- All QC operators must see all records (shared view requirement).
CREATE POLICY "qcr_select" ON public.quality_control_records
  FOR SELECT USING (true);

-- Allow any client to insert new records.
-- Authorization is enforced at the application layer (OTP login + role check).
CREATE POLICY "qcr_insert" ON public.quality_control_records
  FOR INSERT WITH CHECK (true);

-- Allow updates (needed for the finalization / correction flow).
CREATE POLICY "qcr_update" ON public.quality_control_records
  FOR UPDATE USING (true) WITH CHECK (true);

-- ── Same fix for the other operator record tables that share the same
--    pattern (RLS enabled, no policies) so their saves don't break too.
-- ────────────────────────────────────────────────────────────────────

ALTER TABLE public.dryer_records     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slurry_records    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_records     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thermopack_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "dryer_select"      ON public.dryer_records;
DROP POLICY IF EXISTS "dryer_insert"      ON public.dryer_records;
DROP POLICY IF EXISTS "slurry_select"     ON public.slurry_records;
DROP POLICY IF EXISTS "slurry_insert"     ON public.slurry_records;
DROP POLICY IF EXISTS "batch_select"      ON public.batch_records;
DROP POLICY IF EXISTS "batch_insert"      ON public.batch_records;
DROP POLICY IF EXISTS "thermopack_select" ON public.thermopack_records;
DROP POLICY IF EXISTS "thermopack_insert" ON public.thermopack_records;

CREATE POLICY "dryer_select"      ON public.dryer_records      FOR SELECT USING (true);
CREATE POLICY "dryer_insert"      ON public.dryer_records      FOR INSERT WITH CHECK (true);
CREATE POLICY "slurry_select"     ON public.slurry_records     FOR SELECT USING (true);
CREATE POLICY "slurry_insert"     ON public.slurry_records     FOR INSERT WITH CHECK (true);
CREATE POLICY "batch_select"      ON public.batch_records      FOR SELECT USING (true);
CREATE POLICY "batch_insert"      ON public.batch_records      FOR INSERT WITH CHECK (true);
CREATE POLICY "thermopack_select" ON public.thermopack_records FOR SELECT USING (true);
CREATE POLICY "thermopack_insert" ON public.thermopack_records FOR INSERT WITH CHECK (true);
