-- ============================================================
-- 004_draft_tables.sql
-- Run FOURTH. Creates all hourly/draft tables for per-row saves.
--
-- These tables store in-progress (draft) and finalized hourly/batch
-- records across all operator sections. They are distinct from the
-- main *_records tables which store finalized full-day submissions.
--
-- Migration is SAFE:
--   - Uses IF NOT EXISTS (idempotent)
--   - Never drops existing data
--   - Preserves any production data already in these tables
-- ============================================================

-- ============================================================
-- ADD is_admin FLAG TO USERS TABLE (FIRST, before inserts)
-- ============================================================

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'is_admin'
  ) THEN
    ALTER TABLE public.users ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT FALSE;
    CREATE INDEX idx_users_admin ON public.users(is_admin);
  END IF;
END $$;

-- ============================================================
-- DRYER OPERATOR: hourly draft rows
-- ============================================================

CREATE TABLE IF NOT EXISTS public.dryer_hourly_draft (
  id               BIGSERIAL PRIMARY KEY,
  dryer_type       TEXT NOT NULL,                -- which dryer unit (e.g., "Dryer-1")
  log_date         TEXT NOT NULL,                -- YYYY-MM-DD
  hour             TEXT NOT NULL,                -- HH:MM (08:00, 09:00, ... 07:00)
  shift            TEXT NOT NULL,                -- "Day" or "Night" (auto-derived from hour)
  values           JSONB NOT NULL DEFAULT '{}', -- { temp_inlet, batch_no, operator_name, __ts, __hist, __events, ... }
  operator         TEXT,                        -- operator who initiated the form
  operator_name    TEXT,                        -- operator who saved THIS row
  last_saved_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(dryer_type, log_date, hour, shift)
);

CREATE INDEX IF NOT EXISTS idx_dryer_draft_key
  ON public.dryer_hourly_draft(dryer_type, log_date, hour);
CREATE INDEX IF NOT EXISTS idx_dryer_draft_date
  ON public.dryer_hourly_draft(log_date);
CREATE INDEX IF NOT EXISTS idx_dryer_draft_saved
  ON public.dryer_hourly_draft(last_saved_at);

-- ============================================================
-- THERMOPACK OPERATOR: hourly draft rows (30-min intervals)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.thermopack_hourly_draft (
  id               BIGSERIAL PRIMARY KEY,
  draft_key        TEXT NOT NULL,                -- variant identifier (e.g., "10L", "6L")
  log_date         TEXT NOT NULL,                -- YYYY-MM-DD
  hour             TEXT NOT NULL,                -- HH:MM (7:30, 8:30, ... 6:30, 24 slots)
  variant          TEXT NOT NULL DEFAULT '10L', -- "10L" or "6L" (which job card type)
  values           JSONB NOT NULL DEFAULT '{}', -- { temp_in, temp_out, operator, __ts, __hist, __events, ... }
  operator         TEXT,
  operator_name    TEXT,
  last_saved_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(draft_key, log_date, hour, variant)
);

CREATE INDEX IF NOT EXISTS idx_thermopack_draft_key
  ON public.thermopack_hourly_draft(draft_key, log_date, hour);
CREATE INDEX IF NOT EXISTS idx_thermopack_draft_date
  ON public.thermopack_hourly_draft(log_date);
CREATE INDEX IF NOT EXISTS idx_thermopack_draft_saved
  ON public.thermopack_hourly_draft(last_saved_at);

-- ============================================================
-- BATCH OPERATOR: per-batch draft rows
-- ============================================================

CREATE TABLE IF NOT EXISTS public.batch_hourly_draft (
  id               BIGSERIAL PRIMARY KEY,
  log_date         TEXT NOT NULL,                -- YYYY-MM-DD
  batch_no         TEXT NOT NULL,                -- batch number or identifier
  shift            TEXT,                        -- "Day" or "Night" (optional for batch context)
  values           JSONB NOT NULL DEFAULT '{}', -- { charge_tank, charge_start, charge_stop, hs_tank, hs_start, hs_stop, operator_name, __ts, __hist, __events, ... }
  operator         TEXT,
  operator_name    TEXT,
  last_saved_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(log_date, batch_no)
);

CREATE INDEX IF NOT EXISTS idx_batch_draft_key
  ON public.batch_hourly_draft(log_date, batch_no);
CREATE INDEX IF NOT EXISTS idx_batch_draft_date
  ON public.batch_hourly_draft(log_date);
CREATE INDEX IF NOT EXISTS idx_batch_draft_saved
  ON public.batch_hourly_draft(last_saved_at);

-- ============================================================
-- SLURRY OPERATOR: per-batch draft rows
-- ============================================================

CREATE TABLE IF NOT EXISTS public.slurry_hourly_draft (
  id               BIGSERIAL PRIMARY KEY,
  log_date         TEXT NOT NULL,                -- YYYY-MM-DD
  batch_no         TEXT NOT NULL,                -- batch identifier
  shift            TEXT,                        -- "Day" or "Night" (optional for batch context)
  values           JSONB NOT NULL DEFAULT '{}', -- { batch, inputs, quantities, operator_name, __ts, __hist, __events, ... }
  operator         TEXT,
  operator_name    TEXT,
  last_saved_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(log_date, batch_no)
);

CREATE INDEX IF NOT EXISTS idx_slurry_draft_key
  ON public.slurry_hourly_draft(log_date, batch_no);
CREATE INDEX IF NOT EXISTS idx_slurry_draft_date
  ON public.slurry_hourly_draft(log_date);
CREATE INDEX IF NOT EXISTS idx_slurry_draft_saved
  ON public.slurry_hourly_draft(last_saved_at);

-- ============================================================
-- CREATE BATCH TRACEABILITY DRAFT TABLE (if not exists)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.batch_traceability (
  id               BIGSERIAL PRIMARY KEY,
  date             TEXT NOT NULL UNIQUE,
  values           JSONB NOT NULL DEFAULT '{}',
  created_by       TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_batch_traceability_date
  ON public.batch_traceability(date);

-- ============================================================
-- CREATE SLURRY CONSUMPTION TABLE (if not exists)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.slurry_consumption (
  id               BIGSERIAL PRIMARY KEY,
  date             TEXT NOT NULL,
  rows             JSONB NOT NULL DEFAULT '{}',
  created_by       TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(date)
);

CREATE INDEX IF NOT EXISTS idx_slurry_consumption_date
  ON public.slurry_consumption(date);

