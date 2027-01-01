-- ============================================================
-- 012_thermopack_rls_indexes.sql
-- Adds RLS policies and indexes to thermopack tables
-- Run AFTER 011_thermopack_complete.sql succeeds
-- ============================================================

-- ============================================================
-- Enable RLS on all thermopack tables
-- ============================================================
ALTER TABLE public.thermopack_jobcard_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thermopack_hourly_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thermopack_motor_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thermopack_job_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.motor_amp_status ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS Policies - Allow all (open access for internal factory use)
-- ============================================================

-- thermopack_jobcard_draft
DROP POLICY IF EXISTS "jobcard_draft_all" ON public.thermopack_jobcard_draft;
CREATE POLICY "jobcard_draft_all" ON public.thermopack_jobcard_draft FOR ALL USING (true) WITH CHECK (true);

-- thermopack_hourly_draft
DROP POLICY IF EXISTS "hourly_draft_all" ON public.thermopack_hourly_draft;
CREATE POLICY "hourly_draft_all" ON public.thermopack_hourly_draft FOR ALL USING (true) WITH CHECK (true);

-- thermopack_motor_draft
DROP POLICY IF EXISTS "motor_draft_all" ON public.thermopack_motor_draft;
CREATE POLICY "motor_draft_all" ON public.thermopack_motor_draft FOR ALL USING (true) WITH CHECK (true);

-- thermopack_job_cards
DROP POLICY IF EXISTS "job_cards_all" ON public.thermopack_job_cards;
CREATE POLICY "job_cards_all" ON public.thermopack_job_cards FOR ALL USING (true) WITH CHECK (true);

-- motor_amp_status
DROP POLICY IF EXISTS "motor_amp_all" ON public.motor_amp_status;
CREATE POLICY "motor_amp_all" ON public.motor_amp_status FOR ALL USING (true) WITH CHECK (true);

-- ============================================================
-- Indexes for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_jobcard_draft_log_date 
  ON public.thermopack_jobcard_draft(log_date);

CREATE INDEX IF NOT EXISTS idx_hourly_draft_log_date 
  ON public.thermopack_hourly_draft(log_date);

CREATE INDEX IF NOT EXISTS idx_hourly_draft_variant 
  ON public.thermopack_hourly_draft(variant);

CREATE INDEX IF NOT EXISTS idx_hourly_draft_draft_key 
  ON public.thermopack_hourly_draft(draft_key);

CREATE INDEX IF NOT EXISTS idx_motor_draft_running_date 
  ON public.thermopack_motor_draft(running_date);

CREATE INDEX IF NOT EXISTS idx_job_cards_date
  ON public.thermopack_job_cards(date);

CREATE INDEX IF NOT EXISTS idx_job_cards_created_at 
  ON public.thermopack_job_cards(created_at);

CREATE INDEX IF NOT EXISTS idx_motor_amp_running_date 
  ON public.motor_amp_status(running_date);

CREATE INDEX IF NOT EXISTS idx_motor_amp_created_at
  ON public.motor_amp_status(created_at);

-- ============================================================
-- Done
-- ============================================================
