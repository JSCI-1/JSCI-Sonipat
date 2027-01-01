-- ============================================================
-- 013_thermopack_add_missing_columns.sql
-- Adds missing columns to thermopack_hourly_draft table
-- Run if you get "saved_at column not found" error
-- ============================================================

ALTER TABLE public.thermopack_hourly_draft
ADD COLUMN IF NOT EXISTS saved_at TIMESTAMPTZ;
