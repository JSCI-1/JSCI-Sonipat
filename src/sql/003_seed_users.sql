-- ============================================================
-- 003_seed_users.sql
-- Run THIRD. Inserts all users with roles and admin flags.
--
-- Roles (from roleConfig.js):
--   chemist            → /quality-control
--   dryer_operator     → /dryer-operator
--   slurry_operator    → /slurry-operator (Beed Mill Operators)
--   batch_operator     → /batch-operator
--   thermopack_operator → /thermopack-operator
--   shift_incharge     → batch + slurry (readonly on others)
--   packing_incharge   → batch + slurry (readonly on others)
--   production_manager → all production (readonly)
--   mechanical         → no dedicated page (see "No access assigned")
--   electrical         → no dedicated page (see "No access assigned")
--
-- is_admin = TRUE only for Ramesh + 3 test users, identified by explicit flag
-- ============================================================

INSERT INTO public.users (phone, name, department, designation, role, is_active, is_admin) VALUES
  -- ── ADMIN / TEST USERS (is_admin = TRUE) ──────────────────
  ('+918005011222', 'Rajesh Pandey',  'PRODUCTION',  'QUALITY CHEMIST',       'admin', TRUE, TRUE),    -- ADMIN
  ('+919372835859', 'test_user1',     'PRODUCTION',  'QUALITY CHEMIST',       'chemist', TRUE, TRUE),    -- TEST (can be changed)
  ('+919034348588', 'Naveen',         'CHEMISTS',    'QC CHEMIST',            'chemist', TRUE, TRUE),    -- TEST
  ('+919568727782', 'Suraj Rana',     'CHEMISTS',    'CHEMIST',               'chemist', TRUE, TRUE),    -- TEST

  -- ── CHEMISTS (regular) ────────────────────────────────────
  ('+918433155827', 'Ankur',          'CHEMISTS',    'CHEMIST',               'chemist', FALSE, FALSE),
  ('+919548901599', 'Shiv Om',        'CHEMISTS',    'CHEMIST',               'chemist', FALSE, FALSE),

  -- ── DRYER OPERATORS ───────────────────────────────────────
  ('+919765545495', 'Sunil Rajak',    'DRYER',       'OPERATOR',              'dryer_operator', FALSE, FALSE),
  ('+919923385196', 'Ramavadh',       'DRYER',       'OPERATOR',              'dryer_operator', FALSE, FALSE),
  ('+918756419677', 'Umakant Verma',  'DRYER',       'OPERATOR',              'dryer_operator', FALSE, FALSE),
  ('+918290170644', 'Arjun Kori',     'DRYER',       'OPERATOR',              'dryer_operator', FALSE, FALSE),

  -- ── THERMOPACK OPERATORS ──────────────────────────────────
  ('+917056303507', 'Bipin',          'THERMOPACK',  'OPERATOR',              'thermopack_operator', FALSE, FALSE),
  ('+919973012732', 'Vivek',          'THERMOPACK',  'OPERATOR',              'thermopack_operator', FALSE, FALSE),

  -- ── PRODUCTION MANAGEMENT ─────────────────────────────────
  ('+917689016440', 'Nishant Tyagi',  'PRODUCTION',  'PRODUCTION MANAGER',    'production_manager',  FALSE, FALSE),
  ('+917056967296', 'Sahil',          'PRODUCTION',  'SHIFT INCHARGE',        'shift_incharge', FALSE, FALSE),
  ('+919588585718', 'Raj Kumar',      'PRODUCTION',  'SHIFT INCHARGE',        'shift_incharge', FALSE, FALSE),

  -- ── PRODUCTION OPERATORS ──────────────────────────────────
  ('+919728072988', 'Santosh',        'PRODUCTION',  'GRINDING MILL OPERATOR','batch_operator', FALSE, FALSE),
  ('+919355880505', 'Vinod Yadav',    'PRODUCTION',  'GRINDING MILL OPERATOR','batch_operator', FALSE, FALSE),
  ('+918571024732', 'Anand',          'PRODUCTION',  'BATCH OPERATOR',        'batch_operator', FALSE, FALSE),
  ('+918950954653', 'Ram Lakhan',     'PRODUCTION',  'BATCH OPERATOR',        'batch_operator', FALSE, FALSE),

  -- ── SLURRY / BEED MILL OPERATORS ──────────────────────────
  ('+919992072459', 'Surender',       'PRODUCTION',  'BEED MILL OPERATOR',    'slurry_operator', FALSE, FALSE),
  ('+918199887859', 'Arun Kumar',     'PRODUCTION',  'BEED MILL OPERATOR',    'slurry_operator', FALSE, FALSE),

  -- ── PACKING ───────────────────────────────────────────────
  ('+917056121760', 'Mohit',          'PRODUCTION',  'PACKING INCHARGE',      'packing_incharge', FALSE, FALSE),
  ('+918168213415', 'Amit',           'PRODUCTION',  'PACKING SUPERVISOR',    'batch_operator', FALSE, FALSE),
  ('+917522846263', 'Mahender',       'PRODUCTION',  'PACKING SUPERVISOR',    'batch_operator', FALSE, FALSE),

  -- ── MECHANICAL ─────────────────────────────────────────────
  ('+919910682189', 'Rajiv Dubey',    'MECHANICAL',  'MECHANICAL INCHARGE',   'mechanical', FALSE, FALSE),
  ('+919991300345', 'Deepak',         'MECHANICAL',  'JUNIOR ENGINEER',       'mechanical', FALSE, FALSE),
  ('+917027135364', 'Raju',           'MECHANICAL',  'FITTER',                'mechanical', FALSE, FALSE),
  ('+917082639718', 'Chandan',        'MECHANICAL',  'HELPER',                'mechanical', FALSE, FALSE),
  ('+918053415664', 'Rajesh',         'MECHANICAL',  'WELDER',                'mechanical', FALSE, FALSE),
  ('+919060471272', 'Mukesh',         'MECHANICAL',  'HELPER',                'mechanical', FALSE, FALSE),
  ('+918999797000', 'Sagar',          'MECHANICAL',  'FITTER',                'mechanical', FALSE, FALSE),
  ('+916287615682', 'Virender',       'MECHANICAL',  'HELPER',                'mechanical', FALSE, FALSE),

  -- ── ELECTRICAL ─────────────────────────────────────────────
  ('+918708022881', 'Anil',           'ELECTRICAL',  'ELECTRICAL ENGINEER',   'electrical', FALSE, FALSE),
  ('+918529975662', 'Sushil',         'ELECTRICAL',  'ELECTRICIAN',           'electrical', FALSE, FALSE),
  ('+917056965807', 'Ashu',           'ELECTRICAL',  'ELECTRICIAN',           'electrical', FALSE, FALSE),
  ('+918053172500', 'Sachin',         'ELECTRICAL',  'ELECTRICIAN',           'electrical', FALSE, FALSE)

ON CONFLICT (phone) DO UPDATE SET
  name        = EXCLUDED.name,
  department  = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role        = EXCLUDED.role,
  is_active   = EXCLUDED.is_active,
  is_admin    = EXCLUDED.is_admin;
