-- ============================================================
-- 009_rm_shared_sync_setup.sql
-- Sets up / repairs the rm_ip_shared_draft table so that
-- Raw Materials real-time collaboration works correctly.
--
-- Safe to run multiple times (all statements are idempotent).
-- Run this in the Supabase SQL Editor (project dashboard →
-- SQL Editor → New query → paste → Run).
-- ============================================================

-- ─── 1. Create the table if it does not exist yet ───────────
CREATE TABLE IF NOT EXISTS public.rm_ip_shared_draft (
  id           BIGSERIAL PRIMARY KEY,
  tab          TEXT        NOT NULL,          -- 'rm' | 'ip'
  log_date     TEXT        NOT NULL,          -- YYYY-MM-DD  (Received Date for RM)
  batch_no     TEXT        NOT NULL DEFAULT '',
  material     TEXT        NOT NULL DEFAULT '',  -- RM material id  (e.g. 'sulphur')
  payload      JSONB       NOT NULL DEFAULT '{}',
  revision     INT         NOT NULL DEFAULT 0,
  finalized    BOOLEAN     NOT NULL DEFAULT FALSE,
  created_by   TEXT        NOT NULL DEFAULT '',
  updated_by   TEXT        NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- One active shared draft per (tab, date, batch, material).
  CONSTRAINT rm_ip_shared_draft_identity
    UNIQUE (tab, log_date, batch_no, material)
);

-- ─── 2. REPLICA IDENTITY FULL so Realtime can diff old vs new rows ──
ALTER TABLE public.rm_ip_shared_draft REPLICA IDENTITY FULL;

-- ─── 3. Add table to the Supabase Realtime publication ───────
-- supabase_realtime is the default publication used by all Supabase
-- Realtime subscriptions. Without this line the channel.subscribe()
-- call succeeds but no postgres_changes events are ever delivered.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
     WHERE pubname = 'supabase_realtime'
       AND schemaname = 'public'
       AND tablename  = 'rm_ip_shared_draft'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.rm_ip_shared_draft;
  END IF;
END;
$$;

-- ─── 4. Row-Level Security ────────────────────────────────────
-- Open policies: the anon key (browser) can read + write without
-- a Supabase Auth session. Matches fg_shared_draft and
-- quality_control_records.
ALTER TABLE public.rm_ip_shared_draft ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "rm_ip_shared_draft_select" ON public.rm_ip_shared_draft;
DROP POLICY IF EXISTS "rm_ip_shared_draft_insert" ON public.rm_ip_shared_draft;
DROP POLICY IF EXISTS "rm_ip_shared_draft_update" ON public.rm_ip_shared_draft;
DROP POLICY IF EXISTS "rm_ip_shared_draft_delete" ON public.rm_ip_shared_draft;

CREATE POLICY "rm_ip_shared_draft_select" ON public.rm_ip_shared_draft
  FOR SELECT USING (true);

CREATE POLICY "rm_ip_shared_draft_insert" ON public.rm_ip_shared_draft
  FOR INSERT WITH CHECK (true);

CREATE POLICY "rm_ip_shared_draft_update" ON public.rm_ip_shared_draft
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "rm_ip_shared_draft_delete" ON public.rm_ip_shared_draft
  FOR DELETE USING (true);

-- ─── 5. Performance indexes ──────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_rm_ip_shared_draft_tab_date
  ON public.rm_ip_shared_draft (tab, log_date);

CREATE INDEX IF NOT EXISTS idx_rm_ip_shared_draft_identity
  ON public.rm_ip_shared_draft (tab, log_date, batch_no, material);

CREATE INDEX IF NOT EXISTS idx_rm_ip_shared_draft_active
  ON public.rm_ip_shared_draft (finalized)
  WHERE finalized = FALSE;

-- ─── 6. Also ensure quality_control_records is in the Realtime
--        publication so "load from saved records" queries via
--        Realtime channels work if ever needed.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
     WHERE pubname = 'supabase_realtime'
       AND schemaname = 'public'
       AND tablename  = 'quality_control_records'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.quality_control_records;
  END IF;
END;
$$;

-- ─── 7. Index on quality_control_records for fast RM/IP lookups ──
CREATE INDEX IF NOT EXISTS idx_qcr_tab_date_batch_material
  ON public.quality_control_records (
    tab,
    ((values->>'date')),
    ((values->>'batch_no')),
    ((values->>'material'))
  )
  WHERE tab IN ('rm', 'ip');

-- Done.
