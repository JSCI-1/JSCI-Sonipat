-- ============================================================
-- 002_indexes.sql
-- Run SECOND. Creates indexes.
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_users_phone      ON public.users(phone);
CREATE INDEX IF NOT EXISTS idx_users_role       ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_otp_phone        ON public.otp_sessions(phone);
CREATE INDEX IF NOT EXISTS idx_otp_expires      ON public.otp_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_session_token    ON public.user_sessions(token);
CREATE INDEX IF NOT EXISTS idx_session_user     ON public.user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_qc_tab           ON public.quality_control_records(tab);
CREATE INDEX IF NOT EXISTS idx_coa_draft_party  ON public.coa_draft(party_key);
CREATE INDEX IF NOT EXISTS idx_coa_entry_draft  ON public.coa_batch_entry(coa_draft_id);
CREATE INDEX IF NOT EXISTS idx_coa_issued_party ON public.coa_issued(party_key);
CREATE INDEX IF NOT EXISTS idx_dryer_date       ON public.dryer_records(record_date);
CREATE INDEX IF NOT EXISTS idx_slurry_date      ON public.slurry_records(record_date);
CREATE INDEX IF NOT EXISTS idx_batch_date       ON public.batch_records(record_date);
CREATE INDEX IF NOT EXISTS idx_thermopack_date  ON public.thermopack_records(record_date);
