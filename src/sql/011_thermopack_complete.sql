-- ============================================================
-- 011_thermopack_complete.sql - COMPLETE THERMOPACK SCHEMA
-- Creates ALL 5 tables required by ThermpackJobCard.jsx
-- ============================================================

-- TABLE 1: thermopack_jobcard_draft
-- Working draft for job card header (shared between operators)
CREATE TABLE IF NOT EXISTS public.thermopack_jobcard_draft (
  id BIGSERIAL PRIMARY KEY,
  log_date TEXT NOT NULL,
  variant TEXT NOT NULL,
  header JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(log_date, variant)
);

-- TABLE 2: thermopack_hourly_draft
-- Working draft for hourly log rows (shared between operators)
CREATE TABLE IF NOT EXISTS public.thermopack_hourly_draft (
  id BIGSERIAL PRIMARY KEY,
  draft_key TEXT,
  log_date TEXT NOT NULL,
  variant TEXT NOT NULL,
  hour TEXT NOT NULL,
  values JSONB,
  operator TEXT,
  saved_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(log_date, variant, hour)
);

-- TABLE 3: thermopack_motor_draft
-- Working draft for motor status (shared between operators)
CREATE TABLE IF NOT EXISTS public.thermopack_motor_draft (
  id BIGSERIAL PRIMARY KEY,
  running_date TEXT NOT NULL,
  variant TEXT NOT NULL,
  form JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(running_date, variant)
);

-- TABLE 4: thermopack_job_cards
-- Permanent storage for submitted job cards
DROP TABLE IF EXISTS public.thermopack_job_cards;
CREATE TABLE public.thermopack_job_cards (
  id BIGSERIAL PRIMARY KEY,
  date TEXT,
  shift TEXT,
  operator TEXT,
  helper1 TEXT,
  helper2 TEXT,
  helper3 TEXT,
  time_in TEXT,
  time_out TEXT,
  coal_date TEXT,
  coal_qty NUMERIC,
  bugass_date TEXT,
  bugass_qty NUMERIC,
  coal_charged NUMERIC,
  bugass_charged NUMERIC,
  diesel_charged NUMERIC,
  outlet_set_temp NUMERIC,
  expansion_tank_level TEXT,
  type_of_fuel TEXT,
  qty_fuel_used TEXT,
  date_of_last_boiler_cleaning TEXT,
  total_running_hrs NUMERIC,
  consumption_per_hr NUMERIC,
  total_consumption NUMERIC,
  total_clinker_wt NUMERIC,
  dryer_in_use TEXT,
  summary_15l JSONB,
  summary_10l JSONB,
  log_variant TEXT,
  log_rows_15l JSONB,
  log_rows_10l JSONB,
  remarks TEXT,
  field_ts JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- TABLE 5: motor_amp_status
-- Permanent storage for motor amp readings
DROP TABLE IF EXISTS public.motor_amp_status;
CREATE TABLE public.motor_amp_status (
  id BIGSERIAL PRIMARY KEY,
  running_date TEXT,
  checked_by TEXT,
  remark TEXT,
  motor_variant TEXT,
  motors_15l JSONB,
  motors_10l JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
