-- Add more users with their roles
-- Run this after 002_users_and_roles.sql

-- Quality Check Users (Chemists)
INSERT INTO users (phone, name, department, designation, role, is_active)
VALUES
  ('+919034348588', 'NAVEEN', 'CHEMISTS', 'QC CHEMIST', 'quality_check', TRUE),
  ('+919567277782', 'SURAJ RANA', 'CHEMISTS', 'CHEMIST', 'quality_check', TRUE),
  ('+918433155827', 'ANKUR', 'CHEMISTS', 'CHEMIST', 'quality_check', TRUE),
  ('+919548901599', 'SHIV OM', 'CHEMISTS', 'CHEMIST', 'quality_check', TRUE)
ON CONFLICT (phone) DO UPDATE SET
  name = EXCLUDED.name,
  department = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;

-- Dryer Operators
INSERT INTO users (phone, name, department, designation, role, is_active)
VALUES
  ('+919765545495', 'SUNIL RAJAK', 'DRYER', 'OPERATOR', 'dryer_operator', TRUE),
  ('+919923385196', 'RAMAVADH', 'DRYER', 'OPERATOR', 'dryer_operator', TRUE),
  ('+918756419677', 'UMAKANT VERMA', 'DRYER', 'OPERATOR', 'dryer_operator', TRUE),
  ('+918290170644', 'ARJUN KORI', 'DRYER', 'OPERATOR', 'dryer_operator', TRUE)
ON CONFLICT (phone) DO UPDATE SET
  name = EXCLUDED.name,
  department = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;

-- Thermopack Operators
INSERT INTO users (phone, name, department, designation, role, is_active)
VALUES
  ('+917056303507', 'BIPIN', 'THERMOPACK', 'OPERATOR', 'thermopack_operator', TRUE),
  ('+919973012732', 'VIVEK', 'THERMOPACK', 'OPERATOR', 'thermopack_operator', TRUE)
ON CONFLICT (phone) DO UPDATE SET
  name = EXCLUDED.name,
  department = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;

-- Production Users (Batch, Grinding, Packing)
INSERT INTO users (phone, name, department, designation, role, is_active)
VALUES
  ('+917689016440', 'NISHANT TYAGI', 'PRODUCTION', 'PRODUCTION MANAGER', 'quality_check', TRUE),
  ('+917056967296', 'SAHIL', 'PRODUCTION', 'SHIFT INCHARGE', 'batch_operator', TRUE),
  ('+919588585718', 'RAJ KUMAR', 'PRODUCTION', 'SHIFT INCHARGE', 'batch_operator', TRUE),
  ('+919728072988', 'SANTOSH', 'PRODUCTION', 'GRINDING MILL OPERATOR', 'batch_operator', TRUE),
  ('+919355880505', 'VINOD YADAV', 'PRODUCTION', 'GRINDING MILL OPERATOR', 'batch_operator', TRUE),
  ('+918571024732', 'ANAND', 'PRODUCTION', 'BATCH OPERATOR', 'batch_operator', TRUE),
  ('+918350954653', 'RAM LAKHAN', 'PRODUCTION', 'BATCH OPERATOR', 'batch_operator', TRUE),
  ('+919992072459', 'SURENDER', 'PRODUCTION', 'BEED MILL OPERATOR', 'batch_operator', TRUE),
  ('+918199887859', 'ARUN KUMAR', 'PRODUCTION', 'BEED MILL OPERATOR', 'batch_operator', TRUE),
  ('+917056121760', 'MOHIT', 'PRODUCTION', 'PACKING INCHARGE', 'batch_operator', TRUE),
  ('+918168213415', 'AMIT', 'PRODUCTION', 'PACKING SUPERVISOR', 'batch_operator', TRUE),
  ('+917522846263', 'MAHENDER', 'PRODUCTION', 'PACKING SUPERVISOR', 'batch_operator', TRUE)
ON CONFLICT (phone) DO UPDATE SET
  name = EXCLUDED.name,
  department = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;

-- Mechanical Users
INSERT INTO users (phone, name, department, designation, role, is_active)
VALUES
  ('+919910682189', 'RAJIV DUBEY', 'MECHANICAL', 'MECHANICAL INCHARGE', 'batch_operator', TRUE),
  ('+919991300345', 'DEEPAK', 'MECHANICAL', 'JUNIOR ENGINEER', 'batch_operator', TRUE),
  ('+917027135364', 'RAJU', 'MECHANICAL', 'FITTER', 'batch_operator', TRUE),
  ('+917082639718', 'CHANDAN', 'MECHANICAL', 'HELPER', 'batch_operator', TRUE),
  ('+918053415664', 'RAJESH', 'MECHANICAL', 'WELDER', 'batch_operator', TRUE),
  ('+919060471272', 'MUKESH', 'MECHANICAL', 'HELPER', 'batch_operator', TRUE),
  ('+918999797000', 'SAGAR', 'MECHANICAL', 'FITTER', 'batch_operator', TRUE),
  ('+916287615682', 'VIRENDER', 'MECHANICAL', 'HELPER', 'batch_operator', TRUE)
ON CONFLICT (phone) DO UPDATE SET
  name = EXCLUDED.name,
  department = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;

-- Electrical Users
INSERT INTO users (phone, name, department, designation, role, is_active)
VALUES
  ('+918708022881', 'ANIL', 'ELECTRICAL', 'ELECTRICAL ENGINEER', 'batch_operator', TRUE),
  ('+918529975662', 'SUSHIL', 'ELECTRICAL', 'ELECTRICIAN', 'batch_operator', TRUE),
  ('+917056965807', 'ASHU', 'ELECTRICAL', 'ELECTRICIAN', 'batch_operator', TRUE),
  ('+918053172500', 'SACHIN', 'ELECTRICAL', 'ELECTRICIAN', 'batch_operator', TRUE)
ON CONFLICT (phone) DO UPDATE SET
  name = EXCLUDED.name,
  department = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;
