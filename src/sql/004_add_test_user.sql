-- Add test user for OTP testing
-- Run this after 002_users_and_roles.sql

INSERT INTO users (phone, name, department, designation, role, is_active)
VALUES (
  '+919372835859',
  'test_user1',
  'PRODUCTION',
  'QUALITY CHEMIST',
  'quality_check',
  TRUE
)
ON CONFLICT (phone) DO UPDATE SET
  name = EXCLUDED.name,
  department = EXCLUDED.department,
  designation = EXCLUDED.designation,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;
