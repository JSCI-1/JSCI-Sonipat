-- ============================================================
-- 004_dryer_tables.sql
-- Creates Dryer Operator specific tables for data storage
-- Run after 001_tables.sql, 002_indexes.sql, 003_seed_users.sql
-- ============================================================

-- Dryer hourly draft - stores per-hour entries while operator is filling the form
-- Multiple operators can contribute to the same (dryer_type, log_date, hour, shift)
CREATE TABLE IF NOT EXISTS public.dryer_hourly_draft (
  id              BIGSERIAL PRIMARY KEY,
  dryer_type      TEXT NOT NULL,          -- 'new' or 'old'
  log_date        TEXT NOT NULL,          -- YYYY-MM-DD format
  hour            TEXT NOT NULL,          -- HH:00 format (08:00, 09:00, etc.)
  shift           TEXT NOT NULL,          -- 'Day' or 'Night' (auto-derived from hour)
  operator        TEXT NOT NULL,          -- operator phone or name
  values          JSONB NOT NULL DEFAULT '{}', -- hourly data: temperatures, pressures, production, etc.
  last_saved_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Unique constraint: only one entry per (dryer, date, hour, shift)
  UNIQUE (dryer_type, log_date, hour, shift)
);

-- Dryer logs - finalized daily record created when operator submits "Save Log Sheet"
-- Only one log per (dryer_type, date) - prevents duplicate submissions
CREATE TABLE IF NOT EXISTS public.dryer_logs (
  id                      BIGSERIAL PRIMARY KEY,
  dryer_type              TEXT NOT NULL,          -- 'new' or 'old'
  log_date                TEXT NOT NULL,          -- YYYY-MM-DD format
  shift                   TEXT,                   -- 'Day', 'Night', or combined
  operator                TEXT NOT NULL,          -- operator who submitted
  incharge                TEXT,                   -- person incharge/supervisor
  
  -- Blower readings
  id_blower_dp            TEXT,
  id_blower_mr            TEXT,
  fd_blower_dp            TEXT,
  fd_blower_mr            TEXT,
  chamber_dp              TEXT,
  fbd_pct_dp              TEXT,
  
  -- Calibration
  calibration_due         TEXT,
  calibration_sensors     JSONB DEFAULT '{}',
  
  -- Production breakdown
  fine_powder_bags        NUMERIC,
  fine_powder_qty         NUMERIC,
  fine_powder_total       NUMERIC,
  crust_papadi_bags       NUMERIC,
  crust_papadi_qty        NUMERIC,
  crust_papadi_total      NUMERIC,
  startup_bags            NUMERIC,
  startup_qty             NUMERIC,
  startup_total           NUMERIC,
  packed_production_bags  NUMERIC,
  packed_production_qty   NUMERIC,
  packed_production_total NUMERIC,
  
  -- Totals
  bags_per_hr_total       NUMERIC,
  bags_per_hr_50_total    NUMERIC,
  bags_50_wt_total        NUMERIC,
  bags_1000_wt_total      NUMERIC,
  kg_per_hr_total         NUMERIC,
  
  -- Full 24-hour record
  log_rows                JSONB NOT NULL DEFAULT '[]',  -- Array of 24 hourly row objects
  
  -- Metadata
  field_ts                JSONB DEFAULT '{}',   -- Per-field entry timestamps
  created_by              TEXT NOT NULL DEFAULT '',
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Unique constraint: only one log per dryer per date
  UNIQUE (dryer_type, log_date)
);

-- ============================================================
-- Indexes for query performance
-- ============================================================

-- Dryer hourly draft indexes
CREATE INDEX IF NOT EXISTS idx_dryer_hourly_draft_date 
  ON public.dryer_hourly_draft(log_date);

CREATE INDEX IF NOT EXISTS idx_dryer_hourly_draft_dryer_date 
  ON public.dryer_hourly_draft(dryer_type, log_date);

CREATE INDEX IF NOT EXISTS idx_dryer_hourly_draft_dryer_date_hour 
  ON public.dryer_hourly_draft(dryer_type, log_date, hour);

CREATE INDEX IF NOT EXISTS idx_dryer_hourly_draft_operator 
  ON public.dryer_hourly_draft(operator);

-- Dryer logs indexes
CREATE INDEX IF NOT EXISTS idx_dryer_logs_date 
  ON public.dryer_logs(log_date);

CREATE INDEX IF NOT EXISTS idx_dryer_logs_dryer_date 
  ON public.dryer_logs(dryer_type, log_date);

CREATE INDEX IF NOT EXISTS idx_dryer_logs_operator 
  ON public.dryer_logs(operator);

-- ============================================================
-- Row Level Security (RLS) Policies - ENABLED
-- ============================================================

-- Enable RLS on dryer_hourly_draft
ALTER TABLE public.dryer_hourly_draft ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read dryer_hourly_draft
CREATE POLICY "dryer_hourly_draft_read" ON public.dryer_hourly_draft
  FOR SELECT USING (true);

-- Allow users to insert their own records
CREATE POLICY "dryer_hourly_draft_insert" ON public.dryer_hourly_draft
  FOR INSERT WITH CHECK (true);

-- Allow users to update records
CREATE POLICY "dryer_hourly_draft_update" ON public.dryer_hourly_draft
  FOR UPDATE USING (true) WITH CHECK (true);

-- Allow deletion
CREATE POLICY "dryer_hourly_draft_delete" ON public.dryer_hourly_draft
  FOR DELETE USING (true);

-- Enable RLS on dryer_logs
ALTER TABLE public.dryer_logs ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read dryer_logs
CREATE POLICY "dryer_logs_read" ON public.dryer_logs
  FOR SELECT USING (true);

-- Allow users to insert logs
CREATE POLICY "dryer_logs_insert" ON public.dryer_logs
  FOR INSERT WITH CHECK (true);

-- Allow users to update logs
CREATE POLICY "dryer_logs_update" ON public.dryer_logs
  FOR UPDATE USING (true) WITH CHECK (true);

-- Allow deletion
CREATE POLICY "dryer_logs_delete" ON public.dryer_logs
  FOR DELETE USING (true);
