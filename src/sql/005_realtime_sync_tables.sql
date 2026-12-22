-- ============================================================
-- 005_realtime_sync_tables.sql
-- Creates real-time synchronization tables for all 6 sections
-- Enables Supabase Realtime for multi-user collaboration
-- ============================================================

-- ============================================================
-- Quality Control Draft Table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.quality_control_draft (
  id BIGSERIAL PRIMARY KEY,
  sample_id TEXT NOT NULL,
  log_date TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT 'quality_control',
  operator_id TEXT NOT NULL,
  operator_name TEXT,
  
  values JSONB NOT NULL DEFAULT '{}',
  
  last_modified_by TEXT,
  last_modified_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE (sample_id, log_date)
);

-- ============================================================
-- Batch Operator Draft Table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.batch_operator_draft (
  id BIGSERIAL PRIMARY KEY,
  batch_id TEXT NOT NULL,
  log_date TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT 'batch_operator',
  operator_id TEXT NOT NULL,
  operator_name TEXT,
  
  values JSONB NOT NULL DEFAULT '{}',
  
  last_modified_by TEXT,
  last_modified_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE (batch_id, log_date)
);

-- ============================================================
-- Slurry Operator Draft Table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.slurry_operator_draft (
  id BIGSERIAL PRIMARY KEY,
  batch_id TEXT NOT NULL,
  log_date TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT 'slurry_operator',
  operator_id TEXT NOT NULL,
  operator_name TEXT,
  
  values JSONB NOT NULL DEFAULT '{}',
  
  last_modified_by TEXT,
  last_modified_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE (batch_id, log_date)
);

-- ============================================================
-- Thermopack Operator Draft Table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.thermopack_operator_draft (
  id BIGSERIAL PRIMARY KEY,
  batch_id TEXT NOT NULL,
  log_date TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT 'thermopack_operator',
  operator_id TEXT NOT NULL,
  operator_name TEXT,
  
  values JSONB NOT NULL DEFAULT '{}',
  
  last_modified_by TEXT,
  last_modified_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE (batch_id, log_date)
);

-- ============================================================
-- Stores Draft Table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.stores_draft (
  id BIGSERIAL PRIMARY KEY,
  store_id TEXT NOT NULL,
  log_date TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT 'stores',
  operator_id TEXT NOT NULL,
  operator_name TEXT,
  
  values JSONB NOT NULL DEFAULT '{}',
  
  last_modified_by TEXT,
  last_modified_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE (store_id, log_date)
);

-- ============================================================
-- Enable Realtime on All Tables
-- ============================================================
ALTER TABLE public.quality_control_draft REPLICA IDENTITY FULL;
ALTER TABLE public.batch_operator_draft REPLICA IDENTITY FULL;
ALTER TABLE public.slurry_operator_draft REPLICA IDENTITY FULL;
ALTER TABLE public.thermopack_operator_draft REPLICA IDENTITY FULL;
ALTER TABLE public.stores_draft REPLICA IDENTITY FULL;

-- ============================================================
-- Enable RLS on All Tables
-- ============================================================
ALTER TABLE public.quality_control_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batch_operator_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slurry_operator_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.thermopack_operator_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores_draft ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS Policies - Quality Control Draft
-- ============================================================
DROP POLICY IF EXISTS "quality_control_draft_read" ON public.quality_control_draft;
DROP POLICY IF EXISTS "quality_control_draft_insert" ON public.quality_control_draft;
DROP POLICY IF EXISTS "quality_control_draft_update" ON public.quality_control_draft;
DROP POLICY IF EXISTS "quality_control_draft_delete" ON public.quality_control_draft;

CREATE POLICY "quality_control_draft_read" ON public.quality_control_draft
  FOR SELECT USING (true);

CREATE POLICY "quality_control_draft_insert" ON public.quality_control_draft
  FOR INSERT WITH CHECK (true);

CREATE POLICY "quality_control_draft_update" ON public.quality_control_draft
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "quality_control_draft_delete" ON public.quality_control_draft
  FOR DELETE USING (true);

-- ============================================================
-- RLS Policies - Batch Operator Draft
-- ============================================================
DROP POLICY IF EXISTS "batch_operator_draft_read" ON public.batch_operator_draft;
DROP POLICY IF EXISTS "batch_operator_draft_insert" ON public.batch_operator_draft;
DROP POLICY IF EXISTS "batch_operator_draft_update" ON public.batch_operator_draft;
DROP POLICY IF EXISTS "batch_operator_draft_delete" ON public.batch_operator_draft;

CREATE POLICY "batch_operator_draft_read" ON public.batch_operator_draft
  FOR SELECT USING (true);

CREATE POLICY "batch_operator_draft_insert" ON public.batch_operator_draft
  FOR INSERT WITH CHECK (true);

CREATE POLICY "batch_operator_draft_update" ON public.batch_operator_draft
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "batch_operator_draft_delete" ON public.batch_operator_draft
  FOR DELETE USING (true);

-- ============================================================
-- RLS Policies - Slurry Operator Draft
-- ============================================================
DROP POLICY IF EXISTS "slurry_operator_draft_read" ON public.slurry_operator_draft;
DROP POLICY IF EXISTS "slurry_operator_draft_insert" ON public.slurry_operator_draft;
DROP POLICY IF EXISTS "slurry_operator_draft_update" ON public.slurry_operator_draft;
DROP POLICY IF EXISTS "slurry_operator_draft_delete" ON public.slurry_operator_draft;

CREATE POLICY "slurry_operator_draft_read" ON public.slurry_operator_draft
  FOR SELECT USING (true);

CREATE POLICY "slurry_operator_draft_insert" ON public.slurry_operator_draft
  FOR INSERT WITH CHECK (true);

CREATE POLICY "slurry_operator_draft_update" ON public.slurry_operator_draft
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "slurry_operator_draft_delete" ON public.slurry_operator_draft
  FOR DELETE USING (true);

-- ============================================================
-- RLS Policies - Thermopack Operator Draft
-- ============================================================
DROP POLICY IF EXISTS "thermopack_operator_draft_read" ON public.thermopack_operator_draft;
DROP POLICY IF EXISTS "thermopack_operator_draft_insert" ON public.thermopack_operator_draft;
DROP POLICY IF EXISTS "thermopack_operator_draft_update" ON public.thermopack_operator_draft;
DROP POLICY IF EXISTS "thermopack_operator_draft_delete" ON public.thermopack_operator_draft;

CREATE POLICY "thermopack_operator_draft_read" ON public.thermopack_operator_draft
  FOR SELECT USING (true);

CREATE POLICY "thermopack_operator_draft_insert" ON public.thermopack_operator_draft
  FOR INSERT WITH CHECK (true);

CREATE POLICY "thermopack_operator_draft_update" ON public.thermopack_operator_draft
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "thermopack_operator_draft_delete" ON public.thermopack_operator_draft
  FOR DELETE USING (true);

-- ============================================================
-- RLS Policies - Stores Draft
-- ============================================================
DROP POLICY IF EXISTS "stores_draft_read" ON public.stores_draft;
DROP POLICY IF EXISTS "stores_draft_insert" ON public.stores_draft;
DROP POLICY IF EXISTS "stores_draft_update" ON public.stores_draft;
DROP POLICY IF EXISTS "stores_draft_delete" ON public.stores_draft;

CREATE POLICY "stores_draft_read" ON public.stores_draft
  FOR SELECT USING (true);

CREATE POLICY "stores_draft_insert" ON public.stores_draft
  FOR INSERT WITH CHECK (true);

CREATE POLICY "stores_draft_update" ON public.stores_draft
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "stores_draft_delete" ON public.stores_draft
  FOR DELETE USING (true);

-- ============================================================
-- Indexes for Performance
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_quality_control_draft_date 
  ON public.quality_control_draft(log_date);

CREATE INDEX IF NOT EXISTS idx_quality_control_draft_operator 
  ON public.quality_control_draft(operator_id);

CREATE INDEX IF NOT EXISTS idx_batch_operator_draft_date 
  ON public.batch_operator_draft(log_date);

CREATE INDEX IF NOT EXISTS idx_batch_operator_draft_operator 
  ON public.batch_operator_draft(operator_id);

CREATE INDEX IF NOT EXISTS idx_slurry_operator_draft_date 
  ON public.slurry_operator_draft(log_date);

CREATE INDEX IF NOT EXISTS idx_slurry_operator_draft_operator 
  ON public.slurry_operator_draft(operator_id);

CREATE INDEX IF NOT EXISTS idx_thermopack_operator_draft_date 
  ON public.thermopack_operator_draft(log_date);

CREATE INDEX IF NOT EXISTS idx_thermopack_operator_draft_operator 
  ON public.thermopack_operator_draft(operator_id);

CREATE INDEX IF NOT EXISTS idx_stores_draft_date 
  ON public.stores_draft(log_date);

CREATE INDEX IF NOT EXISTS idx_stores_draft_operator 
  ON public.stores_draft(operator_id);
