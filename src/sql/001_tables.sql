-- ============================================================
-- 001_tables.sql
-- Run FIRST. Creates all tables.
-- ============================================================

-- Users allowed to log in
CREATE TABLE IF NOT EXISTS public.users (
  id          BIGSERIAL PRIMARY KEY,
  phone       TEXT NOT NULL UNIQUE,   -- format: +91XXXXXXXXXX
  name        TEXT NOT NULL,
  department  TEXT,
  designation TEXT,
  role        TEXT NOT NULL,          -- see roles below
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- OTP sessions (one row per phone, upserted on each send)
CREATE TABLE IF NOT EXISTS public.otp_sessions (
  id          BIGSERIAL PRIMARY KEY,
  phone       TEXT NOT NULL UNIQUE,
  otp_code    TEXT NOT NULL,
  attempts    INT NOT NULL DEFAULT 0,
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '5 minutes',
  verified_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Active login sessions
CREATE TABLE IF NOT EXISTS public.user_sessions (
  id            BIGSERIAL PRIMARY KEY,
  user_id       BIGINT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token         TEXT NOT NULL UNIQUE,
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '24 hours',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Quality control records (FG test results)
CREATE TABLE IF NOT EXISTS public.quality_control_records (
  id         BIGSERIAL PRIMARY KEY,
  tab        TEXT NOT NULL,
  values     JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- COA drafts
CREATE TABLE IF NOT EXISTS public.coa_draft (
  id               BIGSERIAL PRIMARY KEY,
  party_key        TEXT NOT NULL,
  template_version INT NOT NULL DEFAULT 1,
  product          TEXT,
  header           JSONB NOT NULL DEFAULT '{}',
  edited_values    JSONB NOT NULL DEFAULT '{}',
  spec_snapshot    JSONB NOT NULL DEFAULT '{}',
  batch_order      TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  revision         INT NOT NULL DEFAULT 0,
  status           TEXT NOT NULL DEFAULT 'draft',
  finalized        BOOLEAN NOT NULL DEFAULT FALSE,
  created_by       TEXT NOT NULL DEFAULT '',
  updated_by       TEXT NOT NULL DEFAULT '',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_saved_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- COA batch entries
CREATE TABLE IF NOT EXISTS public.coa_batch_entry (
  id               BIGSERIAL PRIMARY KEY,
  coa_draft_id     BIGINT NOT NULL REFERENCES public.coa_draft(id) ON DELETE CASCADE,
  source_record_id BIGINT,
  batch_no         TEXT,
  log_date         TEXT,
  product          TEXT,
  grade            TEXT,
  dryer            TEXT,
  loaded_values    JSONB NOT NULL DEFAULT '{}',
  position         INT NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (coa_draft_id, batch_no, log_date, grade, dryer)
);

-- COA issued certificates
CREATE TABLE IF NOT EXISTS public.coa_issued (
  id               BIGSERIAL PRIMARY KEY,
  coa_draft_id     BIGINT REFERENCES public.coa_draft(id) ON DELETE SET NULL,
  certificate_no   TEXT NOT NULL UNIQUE,
  party_key        TEXT NOT NULL,
  template_version INT NOT NULL DEFAULT 1,
  snapshot         JSONB NOT NULL DEFAULT '{}',
  supersedes       BIGINT REFERENCES public.coa_issued(id) ON DELETE SET NULL,
  issued_by        TEXT NOT NULL DEFAULT '',
  issued_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Operator logs
CREATE TABLE IF NOT EXISTS public.dryer_records (
  id          BIGSERIAL PRIMARY KEY,
  created_by  TEXT NOT NULL DEFAULT '',
  record_date TEXT NOT NULL,
  shift       TEXT,
  values      JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.slurry_records (
  id          BIGSERIAL PRIMARY KEY,
  created_by  TEXT NOT NULL DEFAULT '',
  record_date TEXT NOT NULL,
  shift       TEXT,
  values      JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.batch_records (
  id          BIGSERIAL PRIMARY KEY,
  created_by  TEXT NOT NULL DEFAULT '',
  record_date TEXT NOT NULL,
  shift       TEXT,
  values      JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.thermopack_records (
  id          BIGSERIAL PRIMARY KEY,
  created_by  TEXT NOT NULL DEFAULT '',
  record_date TEXT NOT NULL,
  shift       TEXT,
  values      JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
