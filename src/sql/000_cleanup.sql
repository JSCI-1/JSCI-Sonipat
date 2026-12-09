-- ============================================================
-- 000_cleanup.sql
-- Run this FIRST to drop everything cleanly.
-- Then run 001, 002, 003 in order.
-- ============================================================

DROP TABLE IF EXISTS public.user_sessions      CASCADE;
DROP TABLE IF EXISTS public.otp_sessions       CASCADE;
DROP TABLE IF EXISTS public.users              CASCADE;
DROP TABLE IF EXISTS public.coa_batch_entry    CASCADE;
DROP TABLE IF EXISTS public.coa_issued         CASCADE;
DROP TABLE IF EXISTS public.coa_draft          CASCADE;
DROP TABLE IF EXISTS public.quality_control_records CASCADE;
DROP TABLE IF EXISTS public.dryer_records      CASCADE;
DROP TABLE IF EXISTS public.slurry_records     CASCADE;
DROP TABLE IF EXISTS public.batch_records      CASCADE;
DROP TABLE IF EXISTS public.thermopack_records CASCADE;

-- old table names from previous migrations (just in case)
DROP TABLE IF EXISTS public.dryer_operator_records   CASCADE;
DROP TABLE IF EXISTS public.slurry_operator_records  CASCADE;
DROP TABLE IF EXISTS public.batch_operator_records   CASCADE;
DROP TABLE IF EXISTS public.thermopack_operator_records CASCADE;
