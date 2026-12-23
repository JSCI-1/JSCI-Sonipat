-- ============================================================
-- 006_rm_ip_shared_draft.sql
-- Shared draft table for Raw Materials and In-Process QC tabs.
-- Mirrors fg_shared_draft (used by the Finished Goods tab) so
-- multiple QC operators can collaborate on the same date's RM
-- and IP entries in real time.
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- Shared draft for Raw Materials and In-Process tabs.
-- One row per (tab, log_date, batch_no, material).
-- • tab      = 'rm' | 'ip'
-- • material = RM material id (e.g. 'sulphur'); NULL for IP
-- • batch_no = may be empty string '' (not NULL) so the
--              unique index is stable across all callers
-- • payload  = full rmDraft / ipDraft JSON (same shape as
--              fgDraft in fg_shared_draft)
-- • revision = optimistic concurrency counter (matches FG
--              pattern to prevent lost-update races)
-- • finalized = TRUE once the operator clicks Save and the
--               row is written to quality_control_records
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.rm_ip_shared_draft (
  id           BIGSERIAL PRIMARY KEY,
  tab          TEXT        NOT NULL,          -- 'rm' | 'ip'
  log_date     TEXT        NOT NULL,          -- YYYY-MM-DD
  batch_no     TEXT        NOT NULL DEFAULT '',
  material     TEXT        NOT NULL DEFAULT '',  -- RM material id; '' for IP
  payload      JSONB       NOT NULL DEFAULT '{}',
  revision     INT         NOT NULL DEFAULT 0,
  finalized    BOOLEAN     NOT NULL DEFAULT FALSE,
  created_by   TEXT        NOT NULL DEFAULT '',
  updated_by   TEXT        NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- One active shared draft per (tab, date, batch, material).
  UNIQUE (tab, log_date, batch_no, material)
);

-- Enable Supabase Realtime so changes are broadcast to all subscribers.
ALTER TABLE public.rm_ip_shared_draft REPLICA IDENTITY FULL;

-- Row-Level Security — open policies so the anon key (used by the
-- browser client) can read and write without Supabase Auth sessions.
-- This matches the approach used by quality_control_draft and fg_shared_draft.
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

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_rm_ip_shared_draft_tab_date
  ON public.rm_ip_shared_draft (tab, log_date);

CREATE INDEX IF NOT EXISTS idx_rm_ip_shared_draft_finalized
  ON public.rm_ip_shared_draft (finalized)
  WHERE finalized = FALSE;

-- ─────────────────────────────────────────────────────────────
-- Also add a date index to quality_control_records for the
-- new RM/IP "restore from DB on date change" queries. The
-- existing idx_qc_tab only covers the tab column; adding a
-- composite (tab, (values->>'date')) index speeds up the
-- per-date restore lookups significantly.
-- ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_qcr_tab_date
  ON public.quality_control_records (tab, ((values->>'date')));
