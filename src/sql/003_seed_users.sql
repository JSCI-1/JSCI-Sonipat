-- ============================================================
-- 003_seed_users.sql
-- Run THIRD. Inserts all users.
--
-- Roles:
--   quality_check       → /quality-control
--   dryer_operator      → /dryer-operator
--   slurry_operator     → /slurry-operator
--   batch_operator      → /batch-operator
--   thermopack_operator → /thermopack-operator
-- ============================================================

INSERT INTO public.users (phone, name, department, designation, role, is_active) VALUES
  -- ── Active users ─────────────────────────────────────────
  ('+918005011222', 'Rajesh Pandey',  'PRODUCTION',  'QUALITY CHEMIST',       'quality_check', TRUE),
  ('+919372835859', 'test_user1',     'PRODUCTION',  'QUALITY CHEMIST',       'quality_check', TRUE),

  -- ── Chemists ─────────────────────────────────────────────
  ('+919034348588', 'Naveen',         'CHEMISTS',    'QC CHEMIST',            'quality_check', FALSE),
  ('+919568727782', 'Suraj Rana',     'CHEMISTS',    'CHEMIST',               'quality_check', FALSE),
  ('+918433155827', 'Ankur',          'CHEMISTS',    'CHEMIST',               'quality_check', FALSE),
  ('+919548901599', 'Shiv Om',        'CHEMISTS',    'CHEMIST',               'quality_check', FALSE),

  -- ── Dryer Operators ──────────────────────────────────────
  ('+919765545495', 'Sunil Rajak',    'DRYER',       'OPERATOR',              'dryer_operator', FALSE),
  ('+919923385196', 'Ramavadh',       'DRYER',       'OPERATOR',              'dryer_operator', FALSE),
  ('+918756419677', 'Umakant Verma',  'DRYER',       'OPERATOR',              'dryer_operator', FALSE),
  ('+918290170644', 'Arjun Kori',     'DRYER',       'OPERATOR',              'dryer_operator', FALSE),

  -- ── Thermopack Operators ─────────────────────────────────
  ('+917056303507', 'Bipin',          'THERMOPACK',  'OPERATOR',              'thermopack_operator', FALSE),
  ('+919973012732', 'Vivek',          'THERMOPACK',  'OPERATOR',              'thermopack_operator', FALSE),

  -- ── Production ───────────────────────────────────────────
  ('+917689016440', 'Nishant Tyagi',  'PRODUCTION',  'PRODUCTION MANAGER',    'quality_check',  FALSE),
  ('+917056967296', 'Sahil',          'PRODUCTION',  'SHIFT INCHARGE',        'batch_operator', FALSE),
  ('+919588585718', 'Raj Kumar',      'PRODUCTION',  'SHIFT INCHARGE',        'batch_operator', FALSE),
  ('+919728072988', 'Santosh',        'PRODUCTION',  'GRINDING MILL OPERATOR','batch_operator', FALSE),
  ('+919355880505', 'Vinod Yadav',    'PRODUCTION',  'GRINDING MILL OPERATOR','batch_operator', FALSE),
  ('+918571024732', 'Anand',          'PRODUCTION',  'BATCH OPERATOR',        'batch_operator', FALSE),
  ('+918950954653', 'Ram Lakhan',     'PRODUCTION',  'BATCH OPERATOR',        'batch_operator', FALSE),
  ('+919992072459', 'Surender',       'PRODUCTION',  'BEED MILL OPERATOR',    'batch_operator', FALSE),
  ('+918199887859', 'Arun Kumar',     'PRODUCTION',  'BEED MILL OPERATOR',    'batch_operator', FALSE),
  ('+917056121760', 'Mohit',          'PRODUCTION',  'PACKING INCHARGE',      'batch_operator', FALSE),
  ('+918168213415', 'Amit',           'PRODUCTION',  'PACKING SUPERVISOR',    'batch_operator', FALSE),
  ('+917522846263', 'Mahender',       'PRODUCTION',  'PACKING SUPERVISOR',    'batch_operator', FALSE),

  -- ── Mechanical ───────────────────────────────────────────
  ('+919910682189', 'Rajiv Dubey',    'MECHANICAL',  'MECHANICAL INCHARGE',   'batch_operator', FALSE),
  ('+919991300345', 'Deepak',         'MECHANICAL',  'JUNIOR ENGINEER',       'batch_operator', FALSE),
  ('+917027135364', 'Raju',           'MECHANICAL',  'FITTER',                'batch_operator', FALSE),
  ('+917082639718', 'Chandan',        'MECHANICAL',  'HELPER',                'batch_operator', FALSE),
  ('+918053415664', 'Rajesh',         'MECHANICAL',  'WELDER',                'batch_operator', FALSE),
  ('+919060471272', 'Mukesh',         'MECHANICAL',  'HELPER',                'batch_operator', FALSE),
  ('+918999797000', 'Sagar',          'MECHANICAL',  'FITTER',                'batch_operator', FALSE),
  ('+916287615682', 'Virender',       'MECHANICAL',  'HELPER',                'batch_operator', FALSE),

  -- ── Electrical ───────────────────────────────────────────
  ('+918708022881', 'Anil',           'ELECTRICAL',  'ELECTRICAL ENGINEER',   'batch_operator', FALSE),
  ('+918529975662', 'Sushil',         'ELECTRICAL',  'ELECTRICIAN',           'batch_operator', FALSE),
  ('+917056965807', 'Ashu',           'ELECTRICAL',  'ELECTRICIAN',           'batch_operator', FALSE),
  ('+918053172500', 'Sachin',         'ELECTRICAL',  'ELECTRICIAN',           'batch_operator', FALSE)

ON CONFLICT (phone) DO UPDATE SET
  name        = EXCLUDED.name,
  department  = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role        = EXCLUDED.role,
  is_active   = EXCLUDED.is_active;
