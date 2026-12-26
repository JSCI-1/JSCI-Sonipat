-- ============================================================
-- 010_activate_all_users.sql
-- Run this in Supabase SQL Editor to:
--   1. Activate every user so they can receive OTP (is_active = TRUE)
--   2. Fix Sagar's phone prefix  (+818999797000 → +918999797000)
--   3. Fix Sachin's phone prefix (+818053172500 → +918053172500)
--   4. Upsert any user that may be missing from the table
--
-- Safe to run multiple times (idempotent).
-- ============================================================

-- ── Step 1: Activate all existing users ─────────────────────
UPDATE public.users SET is_active = TRUE WHERE is_active = FALSE;

-- ── Step 2: Fix Sagar's phone number ────────────────────────
UPDATE public.users
  SET phone = '+918999797000'
WHERE phone = '+818999797000';

-- ── Step 3: Fix Sachin's phone number ───────────────────────
UPDATE public.users
  SET phone = '+918053172500'
WHERE phone = '+818053172500';

-- ── Step 4: Upsert the full user list (adds any missing rows) ──
INSERT INTO public.users (phone, name, department, designation, role, is_active, is_admin) VALUES
  -- ADMIN
  ('+918005011222', 'Rajesh Pandey',  'PRODUCTION',  'QUALITY CHEMIST',        'admin',               TRUE, TRUE),
  ('+919372835859', 'test_user1',     'PRODUCTION',  'QUALITY CHEMIST',        'quality_check',       TRUE, TRUE),
  -- Chemists
  ('+919034348588', 'Naveen',         'CHEMISTS',    'QC CHEMIST',             'quality_check',       TRUE, FALSE),
  ('+919568727782', 'Suraj Rana',     'CHEMISTS',    'CHEMIST',                'quality_check',       TRUE, FALSE),
  ('+918433155827', 'Ankur',          'CHEMISTS',    'CHEMIST',                'quality_check',       TRUE, FALSE),
  ('+919548901599', 'Shiv Om',        'CHEMISTS',    'CHEMIST',                'quality_check',       TRUE, FALSE),
  -- Dryer
  ('+919765545495', 'Sunil Rajak',    'DRYER',       'OPERATOR',               'dryer_operator',      TRUE, FALSE),
  ('+919923385196', 'Ramavadh',       'DRYER',       'OPERATOR',               'dryer_operator',      TRUE, FALSE),
  ('+918756419677', 'Umakant Verma',  'DRYER',       'OPERATOR',               'dryer_operator',      TRUE, FALSE),
  ('+918290170644', 'Arjun Kori',     'DRYER',       'OPERATOR',               'dryer_operator',      TRUE, FALSE),
  -- Thermopack
  ('+917056303507', 'Bipin',          'THERMOPACK',  'OPERATOR',               'thermopack_operator', TRUE, FALSE),
  ('+919973012732', 'Vivek',          'THERMOPACK',  'OPERATOR',               'thermopack_operator', TRUE, FALSE),
  -- Production
  ('+917689016440', 'Nishant Tyagi',  'PRODUCTION',  'PRODUCTION MANAGER',     'quality_check',       TRUE, FALSE),
  ('+917056967296', 'Sahil',          'PRODUCTION',  'SHIFT INCHARGE',         'batch_operator',      TRUE, FALSE),
  ('+919588585718', 'Raj Kumar',      'PRODUCTION',  'SHIFT INCHARGE',         'batch_operator',      TRUE, FALSE),
  ('+919728072988', 'Santosh',        'PRODUCTION',  'GRINDING MILL OPERATOR', 'batch_operator',      TRUE, FALSE),
  ('+919355880505', 'Vinod Yadav',    'PRODUCTION',  'GRINDING MILL OPERATOR', 'batch_operator',      TRUE, FALSE),
  ('+918571024732', 'Anand',          'PRODUCTION',  'BATCH OPERATOR',         'batch_operator',      TRUE, FALSE),
  ('+918950954653', 'Ram Lakhan',     'PRODUCTION',  'BATCH OPERATOR',         'batch_operator',      TRUE, FALSE),
  ('+919992072459', 'Surender',       'PRODUCTION',  'BEED MILL OPERATOR',     'batch_operator',      TRUE, FALSE),
  ('+918199887859', 'Arun Kumar',     'PRODUCTION',  'BEED MILL OPERATOR',     'batch_operator',      TRUE, FALSE),
  ('+917056121760', 'Mohit',          'PRODUCTION',  'PACKING INCHARGE',       'batch_operator',      TRUE, FALSE),
  ('+918168213415', 'Amit',           'PRODUCTION',  'PACKING SUPERVISOR',     'batch_operator',      TRUE, FALSE),
  ('+917522846263', 'Mahender',       'PRODUCTION',  'PACKING SUPERVISOR',     'batch_operator',      TRUE, FALSE),
  -- Mechanical
  ('+919910682189', 'Rajiv Dubey',    'MECHANICAL',  'MECHANICAL INCHARGE',    'batch_operator',      TRUE, FALSE),
  ('+919991300345', 'Deepak',         'MECHANICAL',  'JUNIOR ENGINEER',        'batch_operator',      TRUE, FALSE),
  ('+917027135364', 'Raju',           'MECHANICAL',  'FITTER',                 'batch_operator',      TRUE, FALSE),
  ('+917082639718', 'Chandan',        'MECHANICAL',  'HELPER',                 'batch_operator',      TRUE, FALSE),
  ('+918053415664', 'Rajesh',         'MECHANICAL',  'WELDER',                 'batch_operator',      TRUE, FALSE),
  ('+919060471272', 'Mukesh',         'MECHANICAL',  'HELPER',                 'batch_operator',      TRUE, FALSE),
  ('+918999797000', 'Sagar',          'MECHANICAL',  'FITTER',                 'batch_operator',      TRUE, FALSE),
  ('+916287615682', 'Virender',       'MECHANICAL',  'HELPER',                 'batch_operator',      TRUE, FALSE),
  -- Electrical
  ('+918708022881', 'Anil',           'ELECTRICAL',  'ELECTRICAL ENGINEER',    'batch_operator',      TRUE, FALSE),
  ('+918529975662', 'Sushil',         'ELECTRICAL',  'ELECTRICIAN',            'batch_operator',      TRUE, FALSE),
  ('+917056965807', 'Ashu',           'ELECTRICAL',  'ELECTRICIAN',            'batch_operator',      TRUE, FALSE),
  ('+918053172500', 'Sachin',         'ELECTRICAL',  'ELECTRICIAN',            'batch_operator',      TRUE, FALSE)

ON CONFLICT (phone) DO UPDATE SET
  name        = EXCLUDED.name,
  department  = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role        = EXCLUDED.role,
  is_active   = EXCLUDED.is_active,
  is_admin    = EXCLUDED.is_admin;
