-- ═══════════════════════════════════════════════════════════════════════════
-- Sonipat Factory Site — Supabase Database Schema
-- Migration 001: COA (Certificate of Analysis) & Quality Control Tables
-- ═══════════════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────────────────
-- quality_control_records — Authoritative FG (Finished Goods) test results
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quality_control_records (
  id BIGSERIAL PRIMARY KEY,
  tab TEXT NOT NULL,                    -- 'fg', 'upl', 'rm', 'ip', etc.
  values JSONB NOT NULL DEFAULT '{}',   -- { batch_no, date, product, grade, dryer, ... }
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_qc_tab ON quality_control_records(tab);
CREATE INDEX idx_qc_created ON quality_control_records(created_at DESC);

-- ─────────────────────────────────────────────────────────────────────────
-- coa_draft — Working COA drafts (not finalized)
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS coa_draft (
  id BIGSERIAL PRIMARY KEY,
  party_key TEXT NOT NULL,
  template_version INT DEFAULT 1,
  product TEXT,
  header JSONB DEFAULT '{}',            -- { coa_parameters: [...], mfg_date, expiry_date, ... }
  edited_values JSONB DEFAULT '{}',     -- { [entryId]: { [fieldId]: value } }
  spec_snapshot JSONB DEFAULT '{}',
  batch_order TEXT[] DEFAULT ARRAY[]::TEXT[], -- [entryId, ...] — column order
  revision INT DEFAULT 0,
  status TEXT DEFAULT 'draft',
  finalized BOOLEAN DEFAULT FALSE,
  created_by TEXT DEFAULT '',
  updated_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_saved_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_coa_draft_party ON coa_draft(party_key);
CREATE INDEX idx_coa_draft_finalized ON coa_draft(finalized);
CREATE INDEX idx_coa_draft_updated ON coa_draft(updated_at DESC);

-- ─────────────────────────────────────────────────────────────────────────
-- coa_batch_entry — Batch columns in an active COA draft
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS coa_batch_entry (
  id BIGSERIAL PRIMARY KEY,
  coa_draft_id BIGINT NOT NULL REFERENCES coa_draft(id) ON DELETE CASCADE,
  source_record_id BIGINT,              -- ID in quality_control_records (nullable if manual)
  batch_no TEXT,
  log_date TEXT,                        -- YYYY-MM-DD
  product TEXT,
  grade TEXT,
  dryer TEXT,
  loaded_values JSONB DEFAULT '{}',     -- Immutable snapshot from FG record
  position INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(coa_draft_id, batch_no, log_date, grade, dryer)
);

CREATE INDEX idx_coa_entry_draft ON coa_batch_entry(coa_draft_id);
CREATE INDEX idx_coa_entry_source ON coa_batch_entry(source_record_id);

-- ─────────────────────────────────────────────────────────────────────────
-- coa_issued — Finalized, immutable COA certificates
-- ─────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS coa_issued (
  id BIGSERIAL PRIMARY KEY,
  coa_draft_id BIGINT REFERENCES coa_draft(id) ON DELETE SET NULL,
  certificate_no TEXT NOT NULL UNIQUE, -- Certificate identifier (business key)
  party_key TEXT NOT NULL,
  template_version INT DEFAULT 1,
  snapshot JSONB DEFAULT '{}',          -- { header, entries, html, ... } — immutable
  supersedes BIGINT REFERENCES coa_issued(id) ON DELETE SET NULL,
  issued_by TEXT DEFAULT '',
  issued_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_coa_issued_party ON coa_issued(party_key);
CREATE INDEX idx_coa_issued_cert_no ON coa_issued(certificate_no);
CREATE INDEX idx_coa_issued_issued_at ON coa_issued(issued_at DESC);

-- ═══════════════════════════════════════════════════════════════════════════
-- Enable RLS (Row-Level Security) if you use Supabase Auth
-- Uncomment and customize per your auth setup
-- ═══════════════════════════════════════════════════════════════════════════

-- ALTER TABLE quality_control_records ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE coa_draft ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE coa_batch_entry ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE coa_issued ENABLE ROW LEVEL SECURITY;

-- Example policy: allow authenticated users to read their own drafts
-- CREATE POLICY "users_can_read_own_drafts" ON coa_draft
--   FOR SELECT
--   USING (created_by = auth.email());

-- ═══════════════════════════════════════════════════════════════════════════
-- Additional tables for other operator forms (Dryer, Slurry, etc.)
-- These store the form data for each operator role
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS dryer_operator_records (
  id BIGSERIAL PRIMARY KEY,
  created_by TEXT DEFAULT '',
  record_date TEXT NOT NULL,            -- YYYY-MM-DD
  shift TEXT,                           -- 'morning', 'evening', etc.
  values JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_dryer_date ON dryer_operator_records(record_date DESC);

CREATE TABLE IF NOT EXISTS slurry_operator_records (
  id BIGSERIAL PRIMARY KEY,
  created_by TEXT DEFAULT '',
  record_date TEXT NOT NULL,
  shift TEXT,
  values JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_slurry_date ON slurry_operator_records(record_date DESC);

CREATE TABLE IF NOT EXISTS batch_operator_records (
  id BIGSERIAL PRIMARY KEY,
  created_by TEXT DEFAULT '',
  record_date TEXT NOT NULL,
  shift TEXT,
  values JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_batch_date ON batch_operator_records(record_date DESC);

CREATE TABLE IF NOT EXISTS thermopack_operator_records (
  id BIGSERIAL PRIMARY KEY,
  created_by TEXT DEFAULT '',
  record_date TEXT NOT NULL,
  shift TEXT,
  values JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_thermopack_date ON thermopack_operator_records(record_date DESC);
